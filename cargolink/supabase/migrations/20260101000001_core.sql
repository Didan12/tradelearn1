-- CargoLink core: identities, companies, partnerships, exchange rates, audit, notifications.
-- Conventions
--   * public.*  is what the API exposes. Every table has RLS on and explicit grants.
--   * app.*     holds helpers. It is not exposed through the API.
--   * Column-level grants decide which fields a client may write. Status fields are
--     never client-writable: they change only through the functions that check who is asking.

create schema if not exists app;
grant usage on schema app to authenticated;

-- Nothing is reachable unless a later statement grants it.
alter default privileges in schema public revoke all on tables from anon, authenticated;
alter default privileges in schema public revoke all on sequences from anon, authenticated;
alter default privileges in schema public revoke execute on functions from anon, authenticated;
alter default privileges revoke execute on functions from public;

create domain public.currency_code as text check (value in ('UGX','CNY','USD'));
create domain public.phone_e164 as text check (value ~ '^\+(256[0-9]{9}|86[0-9]{10,11})$');
create type public.company_type as enum ('importer','supplier','forwarder','agent');
create type public.member_role as enum ('viewer','staff','manager','owner');

create table public.profiles (
  id uuid primary key references auth.users on delete cascade,
  email text not null,
  full_name text not null default '',
  phone public.phone_e164,
  locale text not null default 'en' check (locale in ('en','zh','lg')),
  suspended boolean not null default false,
  created_at timestamptz not null default now()
);

create table app.platform_admins (user_id uuid primary key references auth.users on delete cascade);

create table public.companies (
  id uuid primary key default gen_random_uuid(),
  type public.company_type not null,
  name text not null check (length(trim(name)) between 2 and 160),
  name_zh text,
  country text not null check (country in ('UG','CN')),
  city text,
  address text,
  phone public.phone_e164,
  email text,
  tax_id text,
  is_demo boolean not null default false,
  status text not null default 'active' check (status in ('active','suspended')),
  created_by uuid references auth.users on delete set null,
  created_at timestamptz not null default now()
);

create table public.memberships (
  company_id uuid not null references public.companies on delete cascade,
  user_id uuid not null references public.profiles on delete cascade,
  role public.member_role not null default 'staff',
  created_at timestamptz not null default now(),
  primary key (company_id, user_id)
);
create index on public.memberships (user_id);

-- Every permission decision starts here: companies the caller belongs to, at or above a role.
-- Suspended users and suspended companies drop out, which cuts all access in one place.
create function app.my_ids(p_min public.member_role default 'viewer') returns uuid[]
language sql stable security definer set search_path = public, app, pg_temp as $$
  select coalesce(array_agg(m.company_id), '{}')
  from memberships m
  join companies c on c.id = m.company_id and c.status = 'active'
  join profiles p on p.id = m.user_id and not p.suspended
  where m.user_id = auth.uid() and m.role >= p_min
$$;

create function app.is_admin() returns boolean
language sql stable security definer set search_path = public, app, pg_temp as $$
  select exists (select 1 from app.platform_admins a join profiles p on p.id = a.user_id
                 where a.user_id = auth.uid() and not p.suspended)
$$;

create function public.is_platform_admin() returns boolean
language sql stable security definer set search_path = public, app, pg_temp as $$ select app.is_admin() $$;

create table public.importer_settings (
  company_id uuid primary key references public.companies on delete cascade,
  vat_recoverable boolean not null default true,
  default_allocation text not null default 'cbm' check (default_allocation in ('value','weight','cbm','quantity')),
  updated_at timestamptz not null default now()
);

create table public.plans (
  code text primary key,
  name text not null,
  max_users int not null check (max_users > 0),
  max_active_containers int not null check (max_active_containers >= 0),
  price_usd_month numeric(10,2) not null default 0
);
insert into public.plans values
  ('starter','Starter',5,5,0), ('growth','Growth',15,30,0), ('enterprise','Enterprise',200,1000,0);

create table public.company_subscriptions (
  company_id uuid primary key references public.companies on delete cascade,
  plan_code text not null default 'starter' references public.plans,
  status text not null default 'trial' check (status in ('trial','active','past_due','cancelled')),
  renews_on date
);

create table public.platform_settings (
  id boolean primary key default true check (id),
  signups_enabled boolean not null default true,
  support_email text not null default '',
  announcement text not null default ''
);
insert into public.platform_settings default values;

-- An importing company and the outside companies it works with.
create table public.partnerships (
  id uuid primary key default gen_random_uuid(),
  importer_id uuid not null references public.companies on delete cascade,
  partner_id uuid not null references public.companies on delete cascade,
  partner_type public.company_type not null check (partner_type <> 'importer'),
  status text not null default 'active' check (status in ('active','ended')),
  created_at timestamptz not null default now(),
  unique (importer_id, partner_id)
);
create index on public.partnerships (partner_id);

create function app.partnered(p_importer uuid, p_partner uuid) returns boolean
language sql stable security definer set search_path = public, app, pg_temp as $$
  select exists (select 1 from partnerships where importer_id = p_importer and partner_id = p_partner and status = 'active')
$$;

create table public.invitations (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies on delete cascade,
  email text not null check (email = lower(trim(email)) and email like '%_@_%'),
  kind text not null check (kind in ('member','partner')),
  partner_type public.company_type,
  role public.member_role,
  status text not null default 'pending' check (status in ('pending','accepted','revoked')),
  expires_at timestamptz not null default now() + interval '30 days',
  created_by uuid default auth.uid() references auth.users on delete set null,
  created_at timestamptz not null default now(),
  check ((kind = 'member' and role is not null and role <> 'owner' and partner_type is null)
      or (kind = 'partner' and partner_type is not null and partner_type <> 'importer' and role is null))
);
create unique index on public.invitations (company_id, email, kind) where status = 'pending';

-- Exchange rates are entered by the importing company. Rows are never edited: a new
-- row supersedes the old one, and each transaction keeps the rate it was recorded at.
create table public.exchange_rates (
  id uuid primary key default gen_random_uuid(),
  importer_id uuid not null references public.companies on delete cascade,
  currency public.currency_code not null check (currency <> 'UGX'),
  rate_to_ugx numeric(18,6) not null check (rate_to_ugx > 0),
  effective_date date not null default (now() at time zone 'Africa/Kampala')::date,
  source text,
  created_by uuid default auth.uid() references auth.users on delete set null,
  created_at timestamptz not null default now()
);
create index on public.exchange_rates (importer_id, currency, effective_date desc, created_at desc);

create function app.rate(p_importer uuid, p_currency text, p_date date) returns numeric
language plpgsql stable security definer set search_path = public, app, pg_temp as $$
declare r numeric;
begin
  if p_currency = 'UGX' then return 1; end if;
  select rate_to_ugx into r from exchange_rates
   where importer_id = p_importer and currency = p_currency and effective_date <= p_date
   order by effective_date desc, created_at desc limit 1;
  if r is null then
    raise exception 'The importer has not set an exchange rate for this currency and date.' using errcode = 'P0001';
  end if;
  return r;
end $$;

-- Stamps fx_rate_ugx on new money rows. Only the importer's own staff may override the
-- configured rate (for example with the rate printed on a bank advice).
create function app.stamp_fx() returns trigger
language plpgsql security definer set search_path = public, app, pg_temp as $$
begin
  if new.currency = 'UGX' then new.fx_rate_ugx := 1;
  elsif new.fx_rate_ugx is null or (auth.uid() is not null and not new.importer_id = any(app.my_ids('staff'))) then
    new.fx_rate_ugx := app.rate(new.importer_id, new.currency, coalesce((to_jsonb(new) ->> tg_argv[0])::date, current_date));
  end if;
  return new;
end $$;

-- Append-only audit trail.
create table public.audit_log (
  id bigint generated always as identity primary key,
  at timestamptz not null default now(),
  actor_id uuid,
  actor_name text,
  importer_id uuid,
  table_name text not null,
  record_id text not null,
  action text not null,
  changes jsonb not null
);
create index on public.audit_log (importer_id, at desc);
create index on public.audit_log (table_name, record_id);

create function app.audit() returns trigger
language plpgsql security definer set search_path = public, app, pg_temp as $$
declare o jsonb; n jsonb; d jsonb; r jsonb;
begin
  if tg_op <> 'INSERT' then o := to_jsonb(old); end if;
  if tg_op <> 'DELETE' then n := to_jsonb(new); end if;
  r := coalesce(n, o);
  if tg_op = 'UPDATE' then
    select jsonb_object_agg(k, jsonb_build_object('from', o -> k, 'to', n -> k)) into d
      from jsonb_object_keys(n) k where o -> k is distinct from n -> k and k <> 'updated_at';
    if d is null then return null; end if;
  else d := r; end if;
  insert into audit_log (actor_id, actor_name, importer_id, table_name, record_id, action, changes)
  values (auth.uid(), (select coalesce(nullif(full_name,''), email) from profiles where id = auth.uid()),
    case when tg_table_name = 'companies' then (r ->> 'id')::uuid
         when tg_table_name in ('memberships','importer_settings') then (r ->> 'company_id')::uuid
         when r ? 'importer_id' then (r ->> 'importer_id')::uuid end,
    tg_table_name, coalesce(r ->> 'id', r ->> 'product_id', r ->> 'company_id'), lower(tg_op), d);
  return null;
end $$;

create table public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles on delete cascade,
  company_id uuid not null references public.companies on delete cascade,
  type text not null,
  params jsonb not null default '{}',
  link text,
  dedupe_key text,
  read_at timestamptz,
  created_at timestamptz not null default now(),
  unique (user_id, dedupe_key)
);
create index on public.notifications (user_id, created_at desc);

create table public.notification_preferences (
  user_id uuid not null default auth.uid() references public.profiles on delete cascade,
  channel text not null check (channel in ('email','sms','wechat')),
  enabled boolean not null default false,
  primary key (user_id, channel)
);

-- Outbox for channels that do not exist yet. A future worker claims 'waiting_for_provider'
-- rows, sends them and records the outcome. Nothing here is ever marked sent by this app.
create table app.notification_outbox (
  id bigint generated always as identity primary key,
  notification_id uuid not null references public.notifications on delete cascade,
  channel text not null,
  status text not null default 'waiting_for_provider',
  created_at timestamptz not null default now()
);

create function app.notify(p_company uuid, p_type text, p_params jsonb, p_link text, p_dedupe text default null) returns void
language sql security definer set search_path = public, app, pg_temp as $$
  with n as (
    insert into notifications (user_id, company_id, type, params, link, dedupe_key)
    select m.user_id, p_company, p_type, p_params, p_link, p_dedupe
      from memberships m
     where m.company_id = p_company and m.user_id is distinct from auth.uid()
        or (m.company_id = p_company and p_dedupe is not null)
    on conflict do nothing returning id, user_id)
  insert into app.notification_outbox (notification_id, channel)
  select n.id, p.channel from n join notification_preferences p on p.user_id = n.user_id and p.enabled
$$;

create function app.sync_profile() returns trigger
language plpgsql security definer set search_path = public, app, pg_temp as $$
begin
  insert into profiles (id, email, full_name, locale)
  values (new.id, lower(new.email), left(coalesce(new.raw_user_meta_data ->> 'full_name',''), 120),
          case when new.raw_user_meta_data ->> 'locale' in ('en','zh','lg') then new.raw_user_meta_data ->> 'locale' else 'en' end)
  on conflict (id) do update set email = excluded.email;
  return new;
end $$;
create trigger sync_profile after insert or update of email on auth.users for each row execute function app.sync_profile();

create table app.counters (company_id uuid, kind text, year int, n int not null, primary key (company_id, kind, year));
create function app.next_ref(p_company uuid, p_kind text) returns text
language plpgsql security definer set search_path = public, app, pg_temp as $$
declare y int := extract(year from now()); v int;
begin
  insert into app.counters values (p_company, p_kind, y, 1)
  on conflict (company_id, kind, year) do update set n = app.counters.n + 1 returning n into v;
  return p_kind || '-' || y || '-' || lpad(v::text, 4, '0');
end $$;

------------------------------------------------------------------------------- onboarding

create function public.create_company(p_name text, p_type public.company_type, p_country text,
  p_city text default null, p_phone text default null, p_name_zh text default null) returns uuid
language plpgsql security definer set search_path = public, app, pg_temp as $$
declare v uuid;
begin
  if auth.uid() is null or exists (select 1 from profiles where id = auth.uid() and suspended) then raise exception 'Not allowed.'; end if;
  if not (select signups_enabled from platform_settings) then raise exception 'New company registration is closed.'; end if;
  if (select count(*) from companies where created_by = auth.uid()) >= 5 then raise exception 'You have reached the company limit.'; end if;
  insert into companies (name, type, country, city, phone, name_zh, email, created_by)
  values (trim(p_name), p_type, p_country, nullif(trim(p_city),''), nullif(p_phone,''), nullif(trim(p_name_zh),''),
          (select email from profiles where id = auth.uid()), auth.uid()) returning id into v;
  insert into memberships values (v, auth.uid(), 'owner');
  insert into company_subscriptions (company_id) values (v);
  if p_type = 'importer' then insert into importer_settings (company_id) values (v); end if;
  return v;
end $$;

create function public.my_invitations() returns table (id uuid, company_name text, kind text, partner_type public.company_type, role public.member_role)
language sql stable security definer set search_path = public, app, pg_temp as $$
  select i.id, c.name, i.kind, i.partner_type, i.role
  from invitations i join companies c on c.id = i.company_id
  join auth.users u on u.id = auth.uid() and lower(u.email) = i.email and u.email_confirmed_at is not null
  where i.status = 'pending' and i.expires_at > now() and c.status = 'active'
$$;

-- p_company: for partner invitations, which of the caller's companies accepts.
create function public.accept_invitation(p_id uuid, p_company uuid default null) returns void
language plpgsql security definer set search_path = public, app, pg_temp as $$
declare i invitations;
begin
  select inv.* into i from invitations inv join auth.users u on u.id = auth.uid()
   where inv.id = p_id and lower(u.email) = inv.email and u.email_confirmed_at is not null
     and inv.status = 'pending' and inv.expires_at > now() for update of inv;
  if not found or exists (select 1 from profiles where id = auth.uid() and suspended) then raise exception 'This invitation is not valid for your account.'; end if;
  if i.kind = 'member' then
    if (select count(*) from memberships where company_id = i.company_id) >=
       (select p.max_users from company_subscriptions s join plans p on p.code = s.plan_code where s.company_id = i.company_id)
    then raise exception 'This company has reached the user limit of its plan.'; end if;
    insert into memberships values (i.company_id, auth.uid(), i.role) on conflict do nothing;
  else
    if p_company is null or not p_company = any(app.my_ids('manager'))
       or (select type from companies where id = p_company) <> i.partner_type
    then raise exception 'Choose one of your companies that matches the invitation.'; end if;
    insert into partnerships (importer_id, partner_id, partner_type) values (i.company_id, p_company, i.partner_type)
    on conflict (importer_id, partner_id) do update set status = 'active';
  end if;
  update invitations set status = 'accepted' where id = p_id;
  perform app.notify(i.company_id, 'invitation_accepted', jsonb_build_object('name', coalesce((select name from companies where id = p_company),(select full_name from profiles where id = auth.uid()))), '/partners');
end $$;

create function public.set_partnership_status(p_id uuid, p_status text) returns void
language plpgsql security definer set search_path = public, app, pg_temp as $$
begin
  update partnerships set status = p_status where id = p_id and importer_id = any(app.my_ids('manager'));
  if not found then raise exception 'Not allowed.'; end if;
end $$;

create function public.set_member(p_company uuid, p_user uuid, p_role public.member_role) returns void
language plpgsql security definer set search_path = public, app, pg_temp as $$
begin
  if not p_company = any(app.my_ids('owner')) then raise exception 'Only an owner can change team roles.'; end if;
  perform 1 from memberships where company_id = p_company for update;
  if p_role is null then delete from memberships where company_id = p_company and user_id = p_user;
  else update memberships set role = p_role where company_id = p_company and user_id = p_user; end if;
  if not exists (select 1 from memberships where company_id = p_company and role = 'owner') then
    raise exception 'A company must keep at least one owner.'; end if;
end $$;

create function app.is_colleague(p_user uuid) returns boolean
language sql stable security definer set search_path = public, app, pg_temp as $$
  select exists (select 1 from memberships where user_id = p_user and company_id = any(app.my_ids()))
$$;
create function app.is_partner(p_company uuid) returns boolean
language sql stable security definer set search_path = public, app, pg_temp as $$
  select exists (select 1 from partnerships where (importer_id = p_company and partner_id = any(app.my_ids()))
                                               or (partner_id = p_company and importer_id = any(app.my_ids())))
$$;

------------------------------------------------------------------------------- RLS

alter table public.profiles enable row level security;
alter table public.companies enable row level security;
alter table public.memberships enable row level security;
alter table public.importer_settings enable row level security;
alter table public.plans enable row level security;
alter table public.company_subscriptions enable row level security;
alter table public.platform_settings enable row level security;
alter table public.partnerships enable row level security;
alter table public.invitations enable row level security;
alter table public.exchange_rates enable row level security;
alter table public.audit_log enable row level security;
alter table public.notifications enable row level security;
alter table public.notification_preferences enable row level security;

create policy read on public.profiles for select to authenticated using (id = (select auth.uid()) or app.is_colleague(id));
create policy edit on public.profiles for update to authenticated using (id = (select auth.uid())) with check (id = (select auth.uid()));
create policy read on public.companies for select to authenticated using (id = any((select app.my_ids())::uuid[]) or app.is_partner(id));
create policy edit on public.companies for update to authenticated using (id = any((select app.my_ids('manager'))::uuid[]));
create policy read on public.memberships for select to authenticated using (company_id = any((select app.my_ids())::uuid[]));
create policy read on public.importer_settings for select to authenticated using (company_id = any((select app.my_ids())::uuid[]));
create policy edit on public.importer_settings for update to authenticated using (company_id = any((select app.my_ids('manager'))::uuid[]));
create policy read on public.plans for select to authenticated using (true);
create policy read on public.company_subscriptions for select to authenticated using (company_id = any((select app.my_ids())::uuid[]));
create policy read on public.platform_settings for select to authenticated using (true);
create policy read on public.partnerships for select to authenticated
  using (importer_id = any((select app.my_ids())::uuid[]) or partner_id = any((select app.my_ids())::uuid[]));
create policy read on public.invitations for select to authenticated using (company_id = any((select app.my_ids('manager'))::uuid[]));
create policy add on public.invitations for insert to authenticated with check (
  company_id = any((select app.my_ids('manager'))::uuid[])
  and (kind = 'member' or (select c.type from public.companies c where c.id = company_id) = 'importer'));
create policy revoke_own on public.invitations for update to authenticated
  using (company_id = any((select app.my_ids('manager'))::uuid[]) and status = 'pending') with check (status = 'revoked');
create policy read on public.exchange_rates for select to authenticated using (importer_id = any((select app.my_ids())::uuid[]));
create policy add on public.exchange_rates for insert to authenticated with check (importer_id = any((select app.my_ids('manager'))::uuid[]));
create policy read on public.audit_log for select to authenticated using (importer_id = any((select app.my_ids('manager'))::uuid[]));
create policy read on public.notifications for select to authenticated using (user_id = (select auth.uid()));
create policy edit on public.notifications for update to authenticated using (user_id = (select auth.uid()));
create policy own on public.notification_preferences for all to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

grant select on public.profiles, public.companies, public.memberships, public.importer_settings, public.plans,
  public.company_subscriptions, public.platform_settings, public.partnerships, public.invitations, public.exchange_rates,
  public.audit_log, public.notifications, public.notification_preferences to authenticated;
grant update (full_name, phone, locale) on public.profiles to authenticated;
grant update (name, name_zh, city, address, phone, email, tax_id) on public.companies to authenticated;
grant update (vat_recoverable, default_allocation) on public.importer_settings to authenticated;
grant insert (company_id, email, kind, partner_type, role), update (status) on public.invitations to authenticated;
grant insert (importer_id, currency, rate_to_ugx, effective_date, source) on public.exchange_rates to authenticated;
grant update (read_at) on public.notifications to authenticated;
grant insert (channel, enabled), update (enabled, channel) on public.notification_preferences to authenticated;

create trigger audit after insert or update or delete on public.companies for each row execute function app.audit();
create trigger audit after insert or update or delete on public.memberships for each row execute function app.audit();
create trigger audit after insert or update or delete on public.partnerships for each row execute function app.audit();
create trigger audit after insert or update or delete on public.exchange_rates for each row execute function app.audit();
create trigger audit after insert or update or delete on public.importer_settings for each row execute function app.audit();
