-- Containers, milestones, customs clearance, expenses and documents.

create table public.containers (
  id uuid primary key default gen_random_uuid(),
  shipment_ref text not null,
  container_number text check (container_number ~ '^[A-Z]{4}[0-9]{7}$'),
  mode text not null default 'sea' check (mode in ('sea','air')),
  container_type text not null check (container_type in ('20GP','40GP','40HC','45HC','20RF','40RF','LCL','AIR')),
  route_code text not null,
  shipping_line text,
  vessel_name text,
  voyage text,
  bl_reference text,
  port_of_loading text,
  port_of_discharge text,
  final_destination text,
  etd date, eta date,        -- estimates
  atd date, ata date,        -- written only by confirmed milestones
  current_milestone text,
  notes text,
  tracking_provider text,    -- reserved for a future carrier integration
  tracking_external_id text,
  forwarder_id uuid references public.companies,
  created_by_company uuid not null references public.companies,
  created_by uuid default auth.uid() references auth.users on delete set null,
  created_at timestamptz not null default now(),
  unique (created_by_company, shipment_ref)
);
create index on public.containers (forwarder_id);

-- Which importers have goods in a container, and who clears each importer's share.
create table public.container_consignees (
  container_id uuid not null references public.containers on delete cascade,
  importer_id uuid not null references public.companies,
  agent_id uuid references public.companies,
  primary key (container_id, importer_id)
);
create index on public.container_consignees (importer_id);
create index on public.container_consignees (agent_id);

create table public.container_items (
  id uuid primary key default gen_random_uuid(),
  container_id uuid not null references public.containers on delete cascade,
  product_id uuid not null references public.products,
  importer_id uuid not null references public.companies,
  supplier_id uuid not null references public.companies,
  quantity int not null check (quantity > 0),
  cartons int not null check (cartons > 0),
  received_qty int check (received_qty >= 0),
  damaged_qty int check (damaged_qty >= 0),
  receipt_note text,
  received_at timestamptz,
  created_at timestamptz not null default now(),
  unique (container_id, product_id),
  constraint "Damaged quantity cannot exceed the received quantity." check (damaged_qty is null or damaged_qty <= received_qty)
);
create index on public.container_items (product_id);
create index on public.container_items (importer_id);

alter table public.comments add foreign key (container_id) references public.containers on delete cascade;

create table public.shipment_routes (code text primary key, name text not null, mode text not null);
create table public.route_milestones (
  route_code text references public.shipment_routes, position int, milestone text not null,
  primary key (route_code, position), unique (route_code, milestone));
alter table public.containers add foreign key (route_code) references public.shipment_routes;

insert into public.shipment_routes values
  ('mombasa_port','Mombasa, customs cleared at port, then road to Uganda','sea'),
  ('mombasa_bonded','Mombasa, bonded transit, then customs clearance in Uganda','sea'),
  ('dar_bonded','Dar es Salaam, bonded transit, then customs clearance in Uganda','sea'),
  ('air_entebbe','Air freight to Entebbe','air');
insert into public.route_milestones
select r, o, m from (values
  ('mombasa_port', array['po_created','supplier_preparing','goods_packed','dispatched_to_warehouse','received_at_warehouse','container_loading','departed_china','in_transit','arrived_port','customs_in_progress','customs_released','inland_transport','delivered']),
  ('mombasa_bonded', array['po_created','supplier_preparing','goods_packed','dispatched_to_warehouse','received_at_warehouse','container_loading','departed_china','in_transit','arrived_port','inland_transport','customs_in_progress','customs_released','delivered']),
  ('dar_bonded', array['po_created','supplier_preparing','goods_packed','dispatched_to_warehouse','received_at_warehouse','container_loading','departed_china','in_transit','arrived_port','inland_transport','customs_in_progress','customs_released','delivered']),
  ('air_entebbe', array['po_created','supplier_preparing','goods_packed','dispatched_to_warehouse','received_at_warehouse','container_loading','departed_china','in_transit','arrived_port','customs_in_progress','customs_released','delivered'])
) t(r, ms), unnest(ms) with ordinality u(m, o);

create table public.tracking_events (
  id uuid primary key default gen_random_uuid(),
  container_id uuid not null references public.containers on delete cascade,
  milestone text not null,
  kind text not null check (kind in ('estimated','confirmed')),
  occurred_at timestamptz not null,
  location text,
  note text,
  source text not null default 'manual' check (source in ('manual','carrier')),
  recorded_by uuid default auth.uid() references auth.users on delete set null,
  recorded_by_name text,
  recorded_by_company uuid references public.companies,
  voided_at timestamptz,
  void_reason text,
  created_at timestamptz not null default now()
);
create index on public.tracking_events (container_id, created_at);
create unique index on public.tracking_events (container_id, milestone) where kind = 'confirmed' and voided_at is null;

create table public.clearances (
  id uuid primary key default gen_random_uuid(),
  container_id uuid not null references public.containers,
  importer_id uuid not null references public.companies,
  agent_id uuid references public.companies,
  status text not null default 'awaiting_documentation' check (status in ('awaiting_documentation','declaration_submitted','assessment_received',
    'taxes_partially_paid','taxes_fully_paid','inspection_pending','customs_released','clearance_completed')),
  declaration_ref text,
  declared_value numeric(18,2) check (declared_value >= 0),
  declared_currency public.currency_code not null default 'USD',
  release_reference text,
  released_on date,
  completed_on date,
  notes text,
  created_at timestamptz not null default now(),
  unique (container_id, importer_id)
);
create index on public.clearances (importer_id);
create index on public.clearances (agent_id);

create table public.clearance_events (
  id bigint generated always as identity primary key,
  clearance_id uuid not null references public.clearances on delete cascade,
  status text not null,
  note text,
  occurred_on date not null,
  recorded_by_name text,
  created_at timestamptz not null default now()
);
create index on public.clearance_events (clearance_id);

create table public.expenses (
  id uuid primary key default gen_random_uuid(),
  importer_id uuid not null references public.companies,
  container_id uuid references public.containers,
  clearance_id uuid references public.clearances,
  po_id uuid references public.purchase_orders,
  category text not null check (category in ('china_warehouse','china_transport','container_loading','international_freight','cargo_insurance',
    'port_charges','import_duty','import_vat','other_taxes','clearing_agent_fee','storage_demurrage','inland_transport','other')),
  description text,
  payee text,
  currency public.currency_code not null,
  amount numeric(18,2) not null check (amount > 0),
  fx_rate_ugx numeric(18,6) not null,
  is_estimate boolean not null default false,
  recoverable boolean not null, -- null on insert means: use the company's accounting setting
  allocation_method text not null check (allocation_method in ('value','weight','cbm','quantity','manual')),
  incurred_on date not null default current_date,
  due_date date,
  recorded_by_company uuid not null references public.companies,
  voided_at timestamptz,
  created_by uuid default auth.uid() references auth.users on delete set null,
  created_at timestamptz not null default now()
);
create index on public.expenses (importer_id);
create index on public.expenses (container_id);
create index on public.expenses (clearance_id);

create table public.expense_shares ( -- manual allocation, as relative weights
  expense_id uuid not null references public.expenses on delete cascade,
  container_item_id uuid not null references public.container_items on delete cascade,
  importer_id uuid not null references public.companies,
  share numeric(18,4) not null check (share >= 0),
  primary key (expense_id, container_item_id)
);

create table public.expense_payments (
  id uuid primary key default gen_random_uuid(),
  expense_id uuid not null references public.expenses,
  importer_id uuid not null references public.companies,
  currency public.currency_code not null,
  amount numeric(18,2) not null check (amount > 0),
  fx_rate_ugx numeric(18,6) not null,
  method text not null check (method in ('bank_transfer','mobile_money','alipay','wechat_pay','cash','letter_of_credit','other')),
  reference text,
  paid_on date not null default current_date,
  status text not null default 'awaiting_confirmation' check (status in ('awaiting_confirmation','confirmed','disputed','void')),
  status_note text,
  recorded_by_company uuid not null references public.companies,
  confirmed_by uuid references auth.users on delete set null,
  confirmed_at timestamptz,
  created_by uuid default auth.uid() references auth.users on delete set null,
  created_at timestamptz not null default now()
);
create index on public.expense_payments (expense_id);

create table public.documents (
  id uuid primary key default gen_random_uuid(),
  doc_type text not null check (doc_type in ('proforma_invoice','commercial_invoice','supplier_receipt','packing_list','bill_of_lading','certificate_of_origin',
    'insurance_certificate','customs_declaration','tax_receipt','customs_release','delivery_note','photo','freight_invoice','other')),
  title text not null,
  storage_path text not null unique,
  mime_type text,
  size_bytes bigint,
  importer_id uuid not null references public.companies,
  supplier_id uuid references public.companies,
  product_id uuid references public.products on delete set null,
  po_id uuid references public.purchase_orders,
  invoice_id uuid references public.invoices,
  payment_id uuid references public.payments,
  container_id uuid references public.containers,
  clearance_id uuid references public.clearances,
  expense_id uuid references public.expenses,
  uploaded_by_company uuid not null references public.companies,
  uploaded_by uuid default auth.uid() references auth.users on delete set null,
  archived_at timestamptz,
  created_at timestamptz not null default now()
);
create index on public.documents (importer_id);
create index on public.documents (container_id);

-- Partial release: only with a quantity and the official release document behind it.
create table public.clearance_releases (
  id uuid primary key default gen_random_uuid(),
  clearance_id uuid not null references public.clearances,
  importer_id uuid not null references public.companies,
  container_item_id uuid not null references public.container_items,
  quantity int not null check (quantity > 0),
  release_reference text not null check (length(trim(release_reference)) > 0),
  document_id uuid not null references public.documents,
  released_on date not null,
  recorded_by uuid default auth.uid() references auth.users on delete set null,
  created_at timestamptz not null default now()
);
create index on public.clearance_releases (container_item_id);

------------------------------------------------------------------------------- who can see and manage a container

create function app.manages_container(p uuid, p_min public.member_role default 'staff') returns boolean
language sql stable security definer set search_path = public, app, pg_temp as $$
  select exists (select 1 from containers where id = p and (forwarder_id = any(app.my_ids(p_min)) or created_by_company = any(app.my_ids(p_min))))
$$;
create function app.company_sees_container(p_company uuid, p uuid) returns boolean
language sql stable security definer set search_path = public, app, pg_temp as $$
  select exists (select 1 from containers where id = p and p_company in (forwarder_id, created_by_company))
      or exists (select 1 from container_consignees where container_id = p and p_company in (importer_id, agent_id))
      or exists (select 1 from container_items where container_id = p and supplier_id = p_company)
$$;
create function app.sees_container(p uuid) returns boolean
language sql stable security definer set search_path = public, app, pg_temp as $$
  select exists (select 1 from unnest(app.my_ids()) c where app.company_sees_container(c, p))
$$;
create function app.is_agent_for(p_container uuid, p_importer uuid) returns boolean
language sql stable security definer set search_path = public, app, pg_temp as $$
  select exists (select 1 from container_consignees where container_id = p_container and importer_id = p_importer and agent_id = any(app.my_ids()))
$$;
create function app.sees_product(p uuid) returns boolean
language sql stable security definer set search_path = public, app, pg_temp as $$
  select exists (select 1 from products where id = p and (importer_id = any(app.my_ids()) or supplier_id = any(app.my_ids())
      or (status = 'approved' and exists (select 1 from partnerships s where s.importer_id = products.importer_id and s.partner_id = any(app.my_ids()) and s.partner_type = 'forwarder' and s.status = 'active'))))
    or exists (select 1 from container_items ci where ci.product_id = p and (app.manages_container(ci.container_id, 'viewer') or app.is_agent_for(ci.container_id, ci.importer_id)))
$$;

------------------------------------------------------------------------------- containers

create function public.create_container(p_company uuid, p_importers uuid[], p jsonb) returns uuid
language plpgsql security definer set search_path = public, app, pg_temp as $$
declare v uuid := gen_random_uuid(); t company_type; fwd uuid; imp uuid; lim int;
begin
  if not p_company = any(app.my_ids('staff')) then raise exception 'Not allowed.'; end if;
  select type into t from companies where id = p_company;
  if t = 'forwarder' then fwd := p_company;
  elsif t = 'importer' then
    fwd := nullif(p ->> 'forwarder_id','')::uuid; p_importers := array[p_company];
    if fwd is not null and not exists (select 1 from partnerships where importer_id = p_company and partner_id = fwd and partner_type = 'forwarder' and status = 'active')
    then raise exception 'These companies are not active partners.'; end if;
  else raise exception 'Only freight forwarders and importers can create containers.'; end if;
  if coalesce(array_length(p_importers,1),0) = 0 then raise exception 'Choose at least one importer.'; end if;
  select pl.max_active_containers into lim from company_subscriptions s join plans pl on pl.code = s.plan_code where s.company_id = p_company;
  if (select count(*) from containers where created_by_company = p_company and current_milestone is distinct from 'delivered') >= lim
  then raise exception 'Your plan has reached its limit of active containers.'; end if;
  insert into containers (id, shipment_ref, container_number, mode, container_type, route_code, shipping_line, vessel_name, voyage, bl_reference,
    port_of_loading, port_of_discharge, final_destination, etd, eta, notes, forwarder_id, created_by_company)
  values (v, coalesce(nullif(trim(p ->> 'shipment_ref'),''), app.next_ref(p_company, 'SHP')), nullif(upper(replace(p ->> 'container_number',' ','')),''),
    (select mode from shipment_routes where code = p ->> 'route_code'), p ->> 'container_type', p ->> 'route_code', p ->> 'shipping_line', p ->> 'vessel_name', p ->> 'voyage',
    p ->> 'bl_reference', p ->> 'port_of_loading', p ->> 'port_of_discharge', p ->> 'final_destination', nullif(p ->> 'etd','')::date, nullif(p ->> 'eta','')::date, p ->> 'notes', fwd, p_company);
  foreach imp in array p_importers loop
    if t = 'forwarder' and not app.partnered(imp, p_company) then raise exception 'These companies are not active partners.'; end if;
    insert into container_consignees (container_id, importer_id) values (v, imp) on conflict do nothing;
    insert into clearances (container_id, importer_id) values (v, imp) on conflict do nothing;
  end loop;
  return v;
end $$;

create function public.add_consignee(p_container uuid, p_importer uuid) returns void
language plpgsql security definer set search_path = public, app, pg_temp as $$
begin
  if not app.manages_container(p_container) or not exists (select 1 from containers c where c.id = p_container and c.created_by_company = c.forwarder_id and app.partnered(p_importer, c.forwarder_id))
  then raise exception 'Not allowed.'; end if;
  if (select atd from containers where id = p_container) is not null then raise exception 'The container has departed, so its contents are locked.'; end if;
  insert into container_consignees (container_id, importer_id) values (p_container, p_importer) on conflict do nothing;
  insert into clearances (container_id, importer_id) values (p_container, p_importer) on conflict do nothing;
end $$;

-- The importer decides who clears its goods. A forwarder managing the container may also assign one of the importer's partners.
create function public.assign_agent(p_container uuid, p_importer uuid, p_agent uuid) returns void
language plpgsql security definer set search_path = public, app, pg_temp as $$
begin
  if not (p_importer = any(app.my_ids('staff')) or app.manages_container(p_container)) then raise exception 'Not allowed.'; end if;
  if p_agent is not null and not exists (select 1 from partnerships where importer_id = p_importer and partner_id = p_agent and partner_type = 'agent' and status = 'active')
  then raise exception 'These companies are not active partners.'; end if;
  update container_consignees set agent_id = p_agent where container_id = p_container and importer_id = p_importer;
  if not found then raise exception 'Not allowed.'; end if;
  update clearances set agent_id = p_agent where container_id = p_container and importer_id = p_importer;
  if p_agent is not null then
    perform app.notify(p_agent, 'clearance_assigned', jsonb_build_object('ref', (select coalesce(container_number, shipment_ref) from containers where id = p_container)), '/containers/' || p_container || '?tab=clearance');
  end if;
end $$;

-- Splitting a product over containers can never add up to more than was ordered.
create function app.item_before() returns trigger
language plpgsql security definer set search_path = public, app, pg_temp as $$
declare p products; used int;
begin
  if tg_op = 'DELETE' then
    if (select atd from containers where id = old.container_id) is not null then raise exception 'The container has departed, so its contents are locked.'; end if;
    return old;
  end if;
  if tg_op = 'UPDATE' and (new.quantity, new.cartons) is not distinct from (old.quantity, old.cartons) then return new; end if;
  if (select atd from containers where id = new.container_id) is not null then raise exception 'The container has departed, so its contents are locked.'; end if;
  select * into p from products where id = new.product_id for update;
  if p.id is null or not exists (select 1 from container_consignees where container_id = new.container_id and importer_id = p.importer_id) then
    raise exception 'This product belongs to a business that is not part of this container.'; end if;
  if p.status <> 'approved' then raise exception 'Only approved products can be loaded.'; end if;
  select coalesce(sum(quantity),0) into used from container_items where product_id = p.id and id <> new.id;
  if used + new.quantity > p.quantity_ordered then raise exception 'This is more than the quantity left to assign.'; end if;
  new.importer_id := p.importer_id; new.supplier_id := p.supplier_id;
  if new.cartons is null then new.cartons := ceil(new.quantity::numeric / p.units_per_carton); end if;
  return new;
end $$;
create trigger before_write before insert or update or delete on public.container_items for each row execute function app.item_before();

-- Approved goods with quantity still free, without prices.
create function public.loadable_products(p_container uuid) returns table (product_id uuid, name_en text, name_zh text, sku text, supplier_name text, importer_name text,
  po_number text, quantity_left int, units_per_carton int, carton_cbm numeric, carton_gross_kg numeric, quantity_packed int, thumb_path text)
language sql stable security definer set search_path = public, app, pg_temp as $$
  select p.id, p.name_en, p.name_zh, p.sku, s.name, i.name, o.po_number, (p.quantity_ordered - coalesce(l.q,0))::int, p.units_per_carton, p.carton_cbm, p.carton_gross_kg, p.quantity_packed,
    (select thumb_path from product_images where product_id = p.id order by created_at limit 1)
  from products p join container_consignees cc on cc.container_id = p_container and cc.importer_id = p.importer_id
  join companies s on s.id = p.supplier_id join companies i on i.id = p.importer_id left join purchase_orders o on o.id = p.po_id
  left join lateral (select sum(quantity) q from container_items where product_id = p.id) l on true
  where app.manages_container(p_container) and p.status = 'approved' and p.quantity_ordered > coalesce(l.q,0)
    and not exists (select 1 from container_items where container_id = p_container and product_id = p.id)
  order by s.name, p.name_en
$$;

create function public.record_receipt(p_item uuid, p_received int, p_damaged int default 0, p_note text default null) returns void
language plpgsql security definer set search_path = public, app, pg_temp as $$
begin
  update container_items ci set received_qty = p_received, damaged_qty = coalesce(p_damaged,0), receipt_note = nullif(trim(p_note),''), received_at = now()
   where ci.id = p_item and ci.importer_id = any(app.my_ids('staff'))
     and exists (select 1 from containers c where c.id = ci.container_id and c.current_milestone = 'delivered');
  if not found then raise exception 'Goods can be counted after delivery is confirmed.'; end if;
end $$;

------------------------------------------------------------------------------- milestones

create function app.refresh_container(p uuid) returns void
language sql security definer set search_path = public, app, pg_temp as $$
  update containers c set
    current_milestone = (select e.milestone from tracking_events e join route_milestones r on r.route_code = c.route_code and r.milestone = e.milestone
                          where e.container_id = p and e.kind = 'confirmed' and e.voided_at is null order by r.position desc limit 1),
    atd = (select (occurred_at at time zone 'Asia/Shanghai')::date from tracking_events where container_id = p and milestone = 'departed_china' and kind = 'confirmed' and voided_at is null),
    ata = (select (occurred_at at time zone 'Africa/Kampala')::date from tracking_events where container_id = p and milestone = 'arrived_port' and kind = 'confirmed' and voided_at is null)
  where id = p
$$;

create function public.record_milestone(p_container uuid, p_milestone text, p_kind text, p_at timestamptz, p_location text default null, p_note text default null) returns void
language plpgsql security definer set search_path = public, app, pg_temp as $$
declare c containers; pos int; prev_at timestamptz; comp uuid; r record; lbl text;
begin
  select * into c from containers where id = p_container for update;
  select position into pos from route_milestones where route_code = c.route_code and milestone = p_milestone;
  if pos is null then raise exception 'That milestone is not part of this route.'; end if;
  if app.manages_container(p_container) then null;
  elsif p_milestone in ('customs_in_progress','customs_released','inland_transport') and exists
    (select 1 from container_consignees where container_id = p_container and agent_id = any(app.my_ids('staff'))) then null;
  elsif p_milestone = 'delivered' and exists (select 1 from container_consignees where container_id = p_container and importer_id = any(app.my_ids('staff'))) then null;
  else raise exception 'You cannot update this milestone.'; end if;
  if p_kind = 'confirmed' then
    if p_at > now() + interval '5 minutes' then raise exception 'A confirmed event cannot be in the future. Record it as an estimate.'; end if;
    if exists (select 1 from route_milestones m where m.route_code = c.route_code and m.position < pos and not exists
      (select 1 from tracking_events e where e.container_id = p_container and e.milestone = m.milestone and e.kind = 'confirmed' and e.voided_at is null))
    then raise exception 'Confirm the earlier milestones first.'; end if;
    select max(occurred_at) into prev_at from tracking_events where container_id = p_container and kind = 'confirmed' and voided_at is null;
    if p_at < prev_at then raise exception 'This date is before the previous confirmed milestone.'; end if;
    if p_milestone = 'departed_china' and not exists (select 1 from container_items where container_id = p_container) then raise exception 'Add goods to the container before confirming departure.'; end if;
    -- Release is taken from the customs module, never asserted here.
    if p_milestone = 'customs_released' and exists (select 1 from clearances where container_id = p_container and status not in ('customs_released','clearance_completed'))
    then raise exception 'Record the customs release and its document in the clearance section first.'; end if;
  end if;
  select company_id into comp from memberships where user_id = auth.uid() and app.company_sees_container(company_id, p_container) order by role desc limit 1;
  insert into tracking_events (container_id, milestone, kind, occurred_at, location, note, recorded_by_name, recorded_by_company)
  values (p_container, p_milestone, p_kind, p_at, nullif(trim(p_location),''), nullif(trim(p_note),''), (select coalesce(nullif(full_name,''), email) from profiles where id = auth.uid()), comp);
  if p_kind = 'estimated' then
    if p_milestone = 'departed_china' then update containers set etd = (p_at at time zone 'Asia/Shanghai')::date where id = p_container; end if;
    if p_milestone = 'arrived_port' then update containers set eta = (p_at at time zone 'Africa/Kampala')::date where id = p_container; end if;
    return;
  end if;
  perform app.refresh_container(p_container);
  lbl := coalesce(c.container_number, c.shipment_ref);
  for r in select importer_id co from container_consignees where container_id = p_container union select supplier_id from container_items where container_id = p_container loop
    perform app.notify(r.co, case p_milestone when 'departed_china' then 'container_departed' when 'delivered' then 'goods_delivered' else 'milestone' end,
      jsonb_build_object('ref', lbl, 'milestone', p_milestone), '/containers/' || p_container);
  end loop;
end $$;

-- A wrong entry is voided with a reason and stays in the history.
create function public.void_milestone(p_event uuid, p_reason text) returns void
language plpgsql security definer set search_path = public, app, pg_temp as $$
declare e tracking_events;
begin
  select * into e from tracking_events where id = p_event for update;
  if e.id is null or not coalesce(app.manages_container(e.container_id) or e.recorded_by_company = any(app.my_ids('staff')), false) then raise exception 'Not allowed.'; end if;
  if e.voided_at is not null then return; end if;
  if coalesce(trim(p_reason),'') = '' then raise exception 'Explain why this entry is wrong.'; end if;
  if e.kind = 'confirmed' and e.milestone <> (select current_milestone from containers where id = e.container_id) then raise exception 'Only the latest confirmed milestone can be undone.'; end if;
  if e.milestone = 'delivered' and exists (select 1 from container_items where container_id = e.container_id and received_at is not null) then raise exception 'Goods from this delivery have already been counted.'; end if;
  update tracking_events set voided_at = now(), void_reason = p_reason where id = p_event;
  perform app.refresh_container(e.container_id);
end $$;

------------------------------------------------------------------------------- expenses

create function app.expense_before() returns trigger
language plpgsql security definer set search_path = public, app, pg_temp as $$
declare paid numeric; mine boolean := new.importer_id = any(app.my_ids('staff')); cl clearances;
begin
  if tg_op = 'UPDATE' then
    if auth.uid() is not null and not mine and (new.recoverable, new.allocation_method) is distinct from (old.recoverable, old.allocation_method) then raise exception 'Only the importer can change accounting settings.'; end if;
    if new.amount <> old.amount then
      select coalesce(sum(amount),0) into paid from expense_payments where expense_id = new.id and status <> 'void';
      if new.amount < paid then raise exception 'The amount cannot be lower than what has already been paid.'; end if;
    end if;
    return new;
  end if;
  if not new.recorded_by_company = any(app.my_ids('staff')) then raise exception 'Not allowed.'; end if;
  if new.clearance_id is not null then
    select * into cl from clearances where id = new.clearance_id;
    if cl.importer_id is distinct from new.importer_id then raise exception 'Not allowed.'; end if;
    new.container_id := cl.container_id;
  elsif new.category in ('import_duty','import_vat','other_taxes','clearing_agent_fee') and new.container_id is not null then
    select id into new.clearance_id from clearances where container_id = new.container_id and importer_id = new.importer_id;
  end if;
  if new.container_id is not null and not exists (select 1 from container_consignees where container_id = new.container_id and importer_id = new.importer_id) then
    raise exception 'This business is not part of this container.'; end if;
  if new.po_id is not null and not exists (select 1 from purchase_orders where id = new.po_id and importer_id = new.importer_id) then raise exception 'Not allowed.'; end if;
  if not mine then
    if new.recorded_by_company = new.importer_id
       or not ((new.container_id is not null and app.manages_container(new.container_id)) or (new.container_id is not null and app.is_agent_for(new.container_id, new.importer_id)))
    then raise exception 'Not allowed.'; end if;
    new.recoverable := false; new.allocation_method := null;
  end if;
  if not mine or new.recoverable is null then
    new.recoverable := new.category = 'import_vat' and (select vat_recoverable from importer_settings where company_id = new.importer_id); end if;
  if new.allocation_method is null then
    new.allocation_method := case when new.category in ('import_duty','import_vat','other_taxes','cargo_insurance') then 'value'
      else (select default_allocation from importer_settings where company_id = new.importer_id) end; end if;
  if new.category in ('import_duty','import_vat','other_taxes') then
    perform app.notify(new.importer_id, 'customs_payment_required', jsonb_build_object('category', new.category, 'amount', new.amount, 'currency', new.currency),
      case when new.container_id is null then '/expenses' else '/containers/' || new.container_id || '?tab=clearance' end);
  end if;
  return new;
end $$;
create trigger a_check before insert or update on public.expenses for each row execute function app.expense_before();
create trigger b_fx before insert on public.expenses for each row execute function app.stamp_fx('incurred_on');

create function public.void_expense(p_id uuid) returns void
language plpgsql security definer set search_path = public, app, pg_temp as $$
begin
  if exists (select 1 from expense_payments where expense_id = p_id and status <> 'void') then raise exception 'Payments are recorded against this expense. Cancel them first.'; end if;
  update expenses set voided_at = now() where id = p_id and voided_at is null and (recorded_by_company = any(app.my_ids('staff')) or importer_id = any(app.my_ids('manager')));
  if not found then raise exception 'Not allowed.'; end if;
end $$;

create function app.can_use_expense(p uuid, p_min public.member_role default 'viewer') returns boolean
language sql stable security definer set search_path = public, app, pg_temp as $$
  select exists (select 1 from expenses e where e.id = p and (e.importer_id = any(app.my_ids(p_min)) or e.recorded_by_company = any(app.my_ids(p_min))
    or (e.clearance_id is not null and exists (select 1 from clearances c where c.id = e.clearance_id and c.agent_id = any(app.my_ids(p_min))))))
$$;

create function public.record_expense_payment(p_company uuid, p_expense uuid, p_amount numeric, p_method text, p_paid_on date, p_reference text default null, p_fx numeric default null) returns uuid
language plpgsql security definer set search_path = public, app, pg_temp as $$
declare e expenses; paid numeric; v uuid;
begin
  select * into e from expenses where id = p_expense for update;
  if e.id is null or not app.can_use_expense(p_expense, 'staff') or not p_company = any(app.my_ids('staff')) then raise exception 'Not allowed.'; end if;
  if e.voided_at is not null then raise exception 'This expense was cancelled.'; end if;
  if p_paid_on > (now() at time zone 'Asia/Shanghai')::date then raise exception 'The payment date cannot be in the future.'; end if;
  select coalesce(sum(amount),0) into paid from expense_payments where expense_id = p_expense and status <> 'void';
  if paid + p_amount > e.amount then raise exception 'This is more than the expense still owes.'; end if;
  insert into expense_payments (expense_id, importer_id, currency, amount, fx_rate_ugx, method, reference, paid_on, recorded_by_company)
  values (p_expense, e.importer_id, e.currency, p_amount, p_fx, p_method, nullif(trim(p_reference),''), p_paid_on, p_company) returning id into v;
  if p_company <> e.importer_id then
    perform app.notify(e.importer_id, 'expense_payment_recorded', jsonb_build_object('amount', p_amount, 'currency', e.currency, 'ref', p_reference), '/expenses'); end if;
  return v;
end $$;
create trigger b_fx before insert on public.expense_payments for each row execute function app.stamp_fx('paid_on');

-- Tax offices and carriers have no account here, so the importer's manager confirms against a bank or receipt reference.
create function public.review_expense_payment(p_id uuid, p_decision text, p_note text default null) returns void
language plpgsql security definer set search_path = public, app, pg_temp as $$
declare p expense_payments;
begin
  select * into p from expense_payments where id = p_id for update;
  if p.id is null then raise exception 'Not allowed.'; end if;
  if p.status not in ('awaiting_confirmation','disputed') then raise exception 'This payment is closed.'; end if;
  if p_decision = 'void' then
    if not (p.recorded_by_company = any(app.my_ids('manager')) or p.importer_id = any(app.my_ids('manager'))) then raise exception 'Not allowed.'; end if;
  elsif p_decision in ('confirmed','disputed') then
    if not p.importer_id = any(app.my_ids('manager')) then raise exception 'Only a manager at the importing company can confirm this payment.'; end if;
    if p_decision = 'confirmed' and p.reference is null and coalesce(trim(p_note),'') = '' then raise exception 'Enter the bank or receipt reference that proves this payment settled.'; end if;
    if p_decision = 'disputed' and coalesce(trim(p_note),'') = '' then raise exception 'Explain what needs to change.'; end if;
  else raise exception 'Unknown decision.'; end if;
  update expense_payments set status = p_decision, status_note = nullif(trim(p_note),''), confirmed_by = case when p_decision = 'confirmed' then auth.uid() end,
    confirmed_at = case when p_decision = 'confirmed' then now() end where id = p_id;
  if p.recorded_by_company <> p.importer_id then
    perform app.notify(p.recorded_by_company, 'payment_' || p_decision, jsonb_build_object('amount', p.amount, 'currency', p.currency, 'ref', p.reference, 'note', p_note), '/expenses'); end if;
end $$;

------------------------------------------------------------------------------- customs clearance

create function public.set_clearance_status(p_id uuid, p_status text, p_on date default null, p_note text default null) returns void
language plpgsql security definer set search_path = public, app, pg_temp as $$
declare c clearances; d date := coalesce(p_on, (now() at time zone 'Africa/Kampala')::date); taxes numeric; settled numeric; lbl text;
begin
  select * into c from clearances where id = p_id for update;
  if c.id is null or not coalesce(c.agent_id = any(app.my_ids('staff')) or c.importer_id = any(app.my_ids('staff')), false) then raise exception 'Not allowed.'; end if;
  if d > (now() at time zone 'Africa/Kampala')::date then raise exception 'This date cannot be in the future.'; end if;
  if c.status = 'clearance_completed' then raise exception 'This clearance is already completed.'; end if;
  if p_status <> 'awaiting_documentation' and c.declaration_ref is null then raise exception 'Enter the customs declaration reference first.'; end if;
  select coalesce(sum(e.amount * e.fx_rate_ugx),0), coalesce(sum(p.ugx),0) into taxes, settled from expenses e
    left join lateral (select sum(amount) * e.fx_rate_ugx ugx from expense_payments where expense_id = e.id and status = 'confirmed') p on true
   where e.clearance_id = p_id and e.voided_at is null and e.category in ('import_duty','import_vat','other_taxes');
  if p_status = 'assessment_received' and taxes = 0 then raise exception 'Enter the assessed taxes first.'; end if;
  if p_status = 'taxes_partially_paid' and settled = 0 then raise exception 'No tax payment has been confirmed yet.'; end if;
  if p_status = 'taxes_fully_paid' and (taxes = 0 or settled < taxes) then raise exception 'Confirmed tax payments do not cover the assessed taxes yet.'; end if;
  -- Paying is not release. Release needs the authority's reference and its document.
  if p_status in ('customs_released','clearance_completed') and (c.release_reference is null or not exists
    (select 1 from documents where clearance_id = p_id and doc_type = 'customs_release' and archived_at is null)) then
    raise exception 'Upload the customs release document and enter its reference first.'; end if;
  if p_status = 'clearance_completed' and c.status <> 'customs_released' then raise exception 'Goods must be released by customs before clearance is completed.'; end if;
  if c.status = 'customs_released' and p_status <> 'clearance_completed' then raise exception 'Customs release has already been recorded.'; end if;
  update clearances set status = p_status, released_on = case when p_status = 'customs_released' then d else released_on end,
    completed_on = case when p_status = 'clearance_completed' then d end where id = p_id;
  insert into clearance_events (clearance_id, status, note, occurred_on, recorded_by_name)
  values (p_id, p_status, nullif(trim(p_note),''), d, (select coalesce(nullif(full_name,''), email) from profiles where id = auth.uid()));
  lbl := (select coalesce(container_number, shipment_ref) from containers where id = c.container_id);
  perform app.notify(co, case when p_status = 'clearance_completed' then 'clearance_completed' else 'clearance_status' end,
    jsonb_build_object('ref', lbl, 'status', p_status), '/containers/' || c.container_id || '?tab=clearance')
  from (select c.importer_id co union select c.agent_id) x where co is not null;
end $$;

create function app.release_before() returns trigger
language plpgsql security definer set search_path = public, app, pg_temp as $$
declare c clearances; it container_items; used int;
begin
  select * into c from clearances where id = new.clearance_id;
  select * into it from container_items where id = new.container_item_id for update;
  if c.id is null or it.container_id is distinct from c.container_id or it.importer_id is distinct from c.importer_id then raise exception 'Not allowed.'; end if;
  if c.declaration_ref is null then raise exception 'Enter the customs declaration reference first.'; end if;
  if not exists (select 1 from documents where id = new.document_id and clearance_id = c.id and doc_type = 'customs_release' and archived_at is null)
  then raise exception 'A partial release needs a customs release document for this clearance.'; end if;
  if new.released_on > (now() at time zone 'Africa/Kampala')::date then raise exception 'This date cannot be in the future.'; end if;
  select coalesce(sum(quantity),0) into used from clearance_releases where container_item_id = it.id;
  if used + new.quantity > it.quantity then raise exception 'This is more than the quantity in the container.'; end if;
  new.importer_id := c.importer_id;
  return new;
end $$;
create trigger a_check before insert on public.clearance_releases for each row execute function app.release_before();

------------------------------------------------------------------------------- documents

create function app.document_before() returns trigger
language plpgsql security definer set search_path = public, app, pg_temp as $$
declare cl clearances; ok boolean;
begin
  if new.clearance_id is not null then
    select * into cl from clearances where id = new.clearance_id;
    if cl.importer_id is distinct from new.importer_id then raise exception 'Not allowed.'; end if;
    new.container_id := cl.container_id;
  end if;
  -- The uploader must be a party, and every linked record must belong to the same importer.
  ok := new.uploaded_by_company = new.importer_id or exists (select 1 from partnerships where importer_id = new.importer_id and partner_id = new.uploaded_by_company);
  if new.uploaded_by_company <> new.importer_id and (select type from companies where id = new.uploaded_by_company) = 'supplier' then new.supplier_id := new.uploaded_by_company; end if;
  if ok and new.supplier_id is not null then ok := exists (select 1 from partnerships where importer_id = new.importer_id and partner_id = new.supplier_id); end if;
  if ok and new.product_id is not null then ok := exists (select 1 from products where id = new.product_id and importer_id = new.importer_id and (new.supplier_id is null or supplier_id = new.supplier_id)); end if;
  if ok and new.po_id is not null then ok := exists (select 1 from purchase_orders where id = new.po_id and importer_id = new.importer_id and (new.supplier_id is null or supplier_id = new.supplier_id)); end if;
  if ok and new.invoice_id is not null then ok := exists (select 1 from invoices where id = new.invoice_id and importer_id = new.importer_id and (new.supplier_id is null or supplier_id = new.supplier_id)); end if;
  if ok and new.payment_id is not null then ok := exists (select 1 from payments where id = new.payment_id and importer_id = new.importer_id and (new.supplier_id is null or supplier_id = new.supplier_id)); end if;
  if ok and new.expense_id is not null then ok := exists (select 1 from expenses where id = new.expense_id and importer_id = new.importer_id); end if;
  if ok and new.container_id is not null then ok := exists (select 1 from container_consignees where container_id = new.container_id and importer_id = new.importer_id)
    and app.company_sees_container(new.uploaded_by_company, new.container_id); end if;
  if not ok then raise exception 'That record belongs to a different business or supplier.'; end if;
  if new.doc_type = 'customs_release' and new.uploaded_by_company <> new.importer_id and not app.is_agent_for(new.container_id, new.importer_id) then
    raise exception 'Only the importer or its clearing agent can upload customs documents.'; end if;
  return new;
end $$;
create trigger a_check before insert on public.documents for each row execute function app.document_before();

create function public.archive_document(p_id uuid) returns void
language plpgsql security definer set search_path = public, app, pg_temp as $$
begin
  if exists (select 1 from clearance_releases where document_id = p_id) or exists (select 1 from documents d join clearances c on c.id = d.clearance_id
    where d.id = p_id and d.doc_type = 'customs_release' and c.status in ('customs_released','clearance_completed')) then raise exception 'This document supports a recorded customs release and cannot be removed.'; end if;
  update documents set archived_at = now() where id = p_id and uploaded_by_company = any(app.my_ids('staff'));
  if not found then raise exception 'Not allowed.'; end if;
end $$;

------------------------------------------------------------------------------- RLS

alter table public.containers enable row level security;
alter table public.container_consignees enable row level security;
alter table public.container_items enable row level security;
alter table public.shipment_routes enable row level security;
alter table public.route_milestones enable row level security;
alter table public.tracking_events enable row level security;
alter table public.clearances enable row level security;
alter table public.clearance_events enable row level security;
alter table public.clearance_releases enable row level security;
alter table public.expenses enable row level security;
alter table public.expense_shares enable row level security;
alter table public.expense_payments enable row level security;
alter table public.documents enable row level security;

create policy read on public.product_images for select to authenticated using (app.sees_product(product_id));
create policy add on public.product_images for insert to authenticated with check (exists (select 1 from public.products p
  where p.id = product_id and p.supplier_id = any((select app.my_ids('staff'))::uuid[])
    and split_part(path,'/',1) = p.supplier_id::text and split_part(thumb_path,'/',1) = p.supplier_id::text));
create policy remove on public.product_images for delete to authenticated using (exists (select 1 from public.products p
  where p.id = product_id and p.supplier_id = any((select app.my_ids('staff'))::uuid[])));

create policy read on public.containers for select to authenticated using (app.sees_container(id));
create policy edit on public.containers for update to authenticated using (app.manages_container(id));
create policy read on public.container_consignees for select to authenticated
  using (importer_id = any((select app.my_ids())::uuid[]) or agent_id = any((select app.my_ids())::uuid[]) or app.manages_container(container_id, 'viewer'));
create policy read on public.container_items for select to authenticated using (importer_id = any((select app.my_ids())::uuid[])
  or supplier_id = any((select app.my_ids())::uuid[]) or app.is_agent_for(container_id, importer_id) 
  or exists (select 1 from public.containers c where c.id = container_id and c.forwarder_id = any((select app.my_ids())::uuid[])));
create policy add on public.container_items for insert to authenticated with check (app.manages_container(container_id));
create policy edit on public.container_items for update to authenticated using (app.manages_container(container_id));
create policy remove on public.container_items for delete to authenticated using (app.manages_container(container_id));
create policy read on public.shipment_routes for select to authenticated using (true);
create policy read on public.route_milestones for select to authenticated using (true);
create policy read on public.tracking_events for select to authenticated using (app.sees_container(container_id));

create policy read on public.clearances for select to authenticated
  using (importer_id = any((select app.my_ids())::uuid[]) or agent_id = any((select app.my_ids())::uuid[]));
create policy edit on public.clearances for update to authenticated
  using ((importer_id = any((select app.my_ids('staff'))::uuid[]) or agent_id = any((select app.my_ids('staff'))::uuid[])) and status not in ('customs_released','clearance_completed'));
create policy read on public.clearance_events for select to authenticated using (exists (select 1 from public.clearances c where c.id = clearance_id));
create policy read on public.clearance_releases for select to authenticated using (exists (select 1 from public.clearances c where c.id = clearance_id));
create policy add on public.clearance_releases for insert to authenticated with check (exists (select 1 from public.clearances c where c.id = clearance_id
  and (c.importer_id = any((select app.my_ids('staff'))::uuid[]) or c.agent_id = any((select app.my_ids('staff'))::uuid[]))));

create policy read on public.expenses for select to authenticated
  using (importer_id = any((select app.my_ids())::uuid[]) or recorded_by_company = any((select app.my_ids())::uuid[])
    or exists (select 1 from public.clearances c where c.id = clearance_id and c.agent_id = any((select app.my_ids())::uuid[])));
create policy add on public.expenses for insert to authenticated with check (recorded_by_company = any((select app.my_ids('staff'))::uuid[]));
create policy edit on public.expenses for update to authenticated
  using (voided_at is null and (importer_id = any((select app.my_ids('staff'))::uuid[]) or recorded_by_company = any((select app.my_ids('staff'))::uuid[])));
create policy own on public.expense_shares for all to authenticated using (importer_id = any((select app.my_ids('staff'))::uuid[]))
  with check (importer_id = any((select app.my_ids('staff'))::uuid[])
    and exists (select 1 from public.expenses e where e.id = expense_id and e.importer_id = expense_shares.importer_id)
    and exists (select 1 from public.container_items i where i.id = container_item_id and i.importer_id = expense_shares.importer_id));
create policy read on public.expense_payments for select to authenticated using (app.can_use_expense(expense_id));

-- Commercial papers stay between importer and supplier; customs papers between importer and agent;
-- transport papers are shared with whoever moves or clears the goods.
create policy read on public.documents for select to authenticated using (archived_at is null and (
  importer_id = any((select app.my_ids())::uuid[])
  or uploaded_by_company = any((select app.my_ids())::uuid[])
  or (supplier_id = any((select app.my_ids())::uuid[]) and doc_type not in ('customs_declaration','tax_receipt','customs_release','freight_invoice','insurance_certificate'))
  or (doc_type in ('commercial_invoice','packing_list','bill_of_lading','certificate_of_origin','insurance_certificate','customs_declaration','tax_receipt','customs_release','delivery_note','photo')
      and container_id is not null and app.is_agent_for(container_id, importer_id))
  or (doc_type in ('packing_list','bill_of_lading','certificate_of_origin','customs_release','delivery_note','photo')
      and container_id is not null and app.manages_container(container_id, 'viewer'))));
create policy add on public.documents for insert to authenticated with check (
  uploaded_by_company = any((select app.my_ids('staff'))::uuid[]) and split_part(storage_path,'/',1) = uploaded_by_company::text);

grant select on public.containers, public.container_consignees, public.container_items, public.shipment_routes, public.route_milestones, public.tracking_events,
  public.clearances, public.clearance_events, public.clearance_releases, public.expenses, public.expense_shares, public.expense_payments, public.documents to authenticated;
grant update (container_number, container_type, shipping_line, vessel_name, voyage, bl_reference, port_of_loading, port_of_discharge, final_destination, etd, eta, notes) on public.containers to authenticated;
grant insert (container_id, product_id, quantity, cartons), update (quantity, cartons), delete on public.container_items to authenticated;
grant update (declaration_ref, declared_value, declared_currency, release_reference, notes) on public.clearances to authenticated;
grant insert (clearance_id, container_item_id, quantity, release_reference, document_id, released_on) on public.clearance_releases to authenticated;
grant insert (importer_id, container_id, clearance_id, po_id, category, description, payee, currency, amount, fx_rate_ugx, is_estimate, recoverable, allocation_method, incurred_on, due_date, recorded_by_company),
  update (description, payee, amount, is_estimate, recoverable, allocation_method, due_date) on public.expenses to authenticated;
grant insert, update, delete on public.expense_shares to authenticated;
grant insert (doc_type, title, storage_path, mime_type, size_bytes, importer_id, supplier_id, product_id, po_id, invoice_id, payment_id, container_id, clearance_id, expense_id, uploaded_by_company) on public.documents to authenticated;

create trigger audit after insert or update or delete on public.containers for each row execute function app.audit();
create trigger audit after insert or update or delete on public.container_items for each row execute function app.audit();
create trigger audit after insert or update or delete on public.clearances for each row execute function app.audit();
create trigger audit after insert or update or delete on public.clearance_releases for each row execute function app.audit();
create trigger audit after insert or update or delete on public.expenses for each row execute function app.audit();
create trigger audit after insert or update or delete on public.expense_payments for each row execute function app.audit();
create trigger audit after insert or update or delete on public.documents for each row execute function app.audit();
