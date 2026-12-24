-- Purchase orders, products, supplier invoices, payments and reconciliation.

create table public.purchase_orders (
  id uuid primary key default gen_random_uuid(),
  po_number text not null,
  importer_id uuid not null references public.companies,
  supplier_id uuid not null references public.companies,
  currency public.currency_code not null,
  status text not null default 'draft' check (status in ('draft','submitted','approved','changes_requested','rejected','cancelled')),
  order_date date not null default (now() at time zone 'Africa/Kampala')::date,
  expected_dispatch_date date,
  notes text,
  review_note text,
  submitted_at timestamptz,
  reviewed_by uuid references auth.users on delete set null,
  reviewed_at timestamptz,
  created_by uuid default auth.uid() references auth.users on delete set null,
  created_at timestamptz not null default now(),
  unique (importer_id, po_number)
);
create index on public.purchase_orders (supplier_id);

create table public.products (
  id uuid primary key default gen_random_uuid(),
  importer_id uuid not null references public.companies,
  supplier_id uuid not null references public.companies,
  po_id uuid references public.purchase_orders,
  sku text,
  name_en text not null check (length(trim(name_en)) > 0),
  name_zh text,
  description_en text,
  description_zh text,
  description_translated_by text check (description_translated_by in ('human','machine')),
  currency public.currency_code not null,
  fx_rate_ugx numeric(18,6) not null,
  unit_price numeric(18,4) not null check (unit_price >= 0),
  quantity_ordered int not null check (quantity_ordered > 0),
  quantity_packed int not null default 0 check (quantity_packed >= 0),
  quantity_dispatched int not null default 0 check (quantity_dispatched >= 0),
  units_per_carton int not null default 1 check (units_per_carton > 0),
  cartons int not null check (cartons > 0),
  carton_length_cm numeric(8,2) check (carton_length_cm > 0),
  carton_width_cm numeric(8,2) check (carton_width_cm > 0),
  carton_height_cm numeric(8,2) check (carton_height_cm > 0),
  carton_gross_kg numeric(10,3) check (carton_gross_kg >= 0),
  carton_net_kg numeric(10,3) check (carton_net_kg >= 0),
  country_of_origin text not null default 'CN',
  hs_code text check (hs_code ~ '^[0-9]{4,10}$'),
  hs_verified boolean not null default false,
  expected_dispatch_date date,
  remarks text,
  status text not null default 'draft' check (status in ('draft','submitted','approved','changes_requested','rejected')),
  review_note text,
  reviewed_by uuid references auth.users on delete set null,
  reviewed_at timestamptz,
  created_by uuid default auth.uid() references auth.users on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  total_price numeric(20,2) generated always as (round(quantity_ordered * unit_price, 2)) stored,
  carton_cbm numeric(14,6) generated always as (round(carton_length_cm * carton_width_cm * carton_height_cm / 1000000, 6)) stored,
  total_cbm numeric(16,6) generated always as (cartons * round(carton_length_cm * carton_width_cm * carton_height_cm / 1000000, 6)) stored,
  total_gross_kg numeric(16,3) generated always as (cartons * carton_gross_kg) stored,
  total_net_kg numeric(16,3) generated always as (cartons * carton_net_kg) stored,
  constraint "Packed quantity cannot exceed the ordered quantity." check (quantity_packed <= quantity_ordered),
  constraint "Dispatched quantity cannot exceed the packed quantity." check (quantity_dispatched <= quantity_packed),
  constraint "Net weight cannot exceed gross weight." check (carton_net_kg is null or carton_gross_kg is null or carton_net_kg <= carton_gross_kg)
);
create index on public.products (importer_id);
create index on public.products (supplier_id);
create index on public.products (po_id);

create table public.product_images (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products on delete cascade,
  path text not null unique,
  thumb_path text not null unique,
  created_at timestamptz not null default now()
);
create index on public.product_images (product_id);

-- Importer-only: suppliers must never see the resale price.
create table public.product_pricing (
  product_id uuid primary key references public.products on delete cascade,
  importer_id uuid not null references public.companies,
  selling_price_ugx numeric(18,2) not null check (selling_price_ugx >= 0)
);

create table public.invoices (
  id uuid primary key default gen_random_uuid(),
  importer_id uuid not null references public.companies,
  supplier_id uuid not null references public.companies,
  po_id uuid references public.purchase_orders,
  invoice_number text not null check (length(trim(invoice_number)) > 0),
  currency public.currency_code not null,
  amount numeric(18,2) not null check (amount > 0),
  fx_rate_ugx numeric(18,6) not null,
  issue_date date not null default current_date,
  due_date date,
  status text not null default 'submitted' check (status in ('submitted','approved','rejected','disputed','void')),
  notes text,
  review_note text,
  reviewed_by uuid references auth.users on delete set null,
  reviewed_at timestamptz,
  created_by uuid default auth.uid() references auth.users on delete set null,
  created_at timestamptz not null default now(),
  unique (importer_id, supplier_id, invoice_number)
);
create index on public.invoices (supplier_id);
create index on public.invoices (po_id);

-- A payment row is a claim until the other side confirms it. Uploading a receipt changes nothing here.
create table public.payments (
  id uuid primary key default gen_random_uuid(),
  importer_id uuid not null references public.companies,
  supplier_id uuid not null references public.companies,
  payment_type text not null check (payment_type in ('deposit','advance','partial','final')),
  currency public.currency_code not null,
  amount numeric(18,2) not null check (amount > 0),
  fx_rate_ugx numeric(18,6) not null,
  method text not null check (method in ('bank_transfer','mobile_money','alipay','wechat_pay','cash','letter_of_credit','other')),
  reference text,
  paid_on date not null default current_date,
  notes text,
  recorded_by_company uuid not null references public.companies,
  status text not null default 'awaiting_confirmation' check (status in ('awaiting_confirmation','confirmed','disputed','void','matched')),
  matched_to uuid references public.payments,
  status_note text,
  confirmed_by uuid references auth.users on delete set null,
  confirmed_at timestamptz,
  created_by uuid default auth.uid() references auth.users on delete set null,
  created_at timestamptz not null default now(),
  check (recorded_by_company in (importer_id, supplier_id))
);
create index on public.payments (importer_id);
create index on public.payments (supplier_id);

create table public.payment_allocations (
  id uuid primary key default gen_random_uuid(),
  payment_id uuid not null references public.payments,
  invoice_id uuid not null references public.invoices,
  importer_id uuid not null references public.companies,
  supplier_id uuid not null references public.companies,
  amount numeric(18,2) not null check (amount > 0),          -- in the payment's currency
  invoice_amount numeric(18,2) not null check (invoice_amount > 0), -- in the invoice's currency
  created_at timestamptz not null default now(),
  unique (payment_id, invoice_id)
);
create index on public.payment_allocations (invoice_id);

create table public.comments (
  id uuid primary key default gen_random_uuid(),
  importer_id uuid not null references public.companies,
  partner_id uuid not null references public.companies,
  product_id uuid references public.products on delete cascade,
  po_id uuid references public.purchase_orders on delete cascade,
  invoice_id uuid references public.invoices on delete cascade,
  container_id uuid, -- foreign key added with containers
  topic text not null default 'general' check (topic in ('general','price_change','approval','missing_damaged','delay','documents')),
  body text not null check (length(trim(body)) between 1 and 4000),
  body_lang text not null default 'en' check (body_lang in ('en','zh','lg')),
  translation text check (length(translation) <= 4000),
  translation_source text check (translation_source in ('human','machine')),
  author_id uuid default auth.uid() references auth.users on delete set null,
  author_name text not null default '',
  author_company_id uuid not null references public.companies,
  created_at timestamptz not null default now(),
  check (author_company_id in (importer_id, partner_id))
);
create index on public.comments (importer_id, partner_id, created_at desc);

------------------------------------------------------------------------------- triggers

create function app.po_before() returns trigger
language plpgsql security definer set search_path = public, app, pg_temp as $$
begin
  if not app.partnered(new.importer_id, new.supplier_id) or (select type from companies where id = new.supplier_id) <> 'supplier' then
    raise exception 'These companies are not active partners.'; end if;
  if coalesce(trim(new.po_number),'') = '' then new.po_number := app.next_ref(new.importer_id, 'PO'); end if;
  if new.importer_id = any(app.my_ids()) then
    perform app.notify(new.supplier_id, 'order_created', jsonb_build_object('ref', new.po_number), '/orders/' || new.id); end if;
  return new;
end $$;
create trigger before_insert before insert on public.purchase_orders for each row execute function app.po_before();

create function app.product_before() returns trigger
language plpgsql security definer set search_path = public, app, pg_temp as $$
declare po purchase_orders;
begin
  if tg_op = 'INSERT' and not app.partnered(new.importer_id, new.supplier_id) then
    raise exception 'These companies are not active partners.'; end if;
  if new.po_id is not null and (tg_op = 'INSERT' or new.po_id is distinct from old.po_id) then
    select * into po from purchase_orders where id = new.po_id;
    if po.importer_id is distinct from new.importer_id or po.supplier_id is distinct from new.supplier_id then
      raise exception 'This purchase order belongs to a different business or supplier.'; end if;
    if po.currency <> new.currency then raise exception 'The product and purchase order must use the same currency.'; end if;
    if po.status in ('rejected','cancelled') then raise exception 'This purchase order is closed.'; end if;
  end if;
  new.updated_at := now();
  return new;
end $$;
create trigger a_check before insert or update on public.products for each row execute function app.product_before();
create trigger b_fx before insert on public.products for each row execute function app.stamp_fx('created_at');

-- Commercial terms that were approved cannot drift silently.
create function app.product_change() returns trigger
language plpgsql security definer set search_path = public, app, pg_temp as $$
declare allocated int;
begin
  if new.quantity_ordered < old.quantity_ordered then
    select coalesce(sum(quantity),0) into allocated from container_items where product_id = new.id;
    if new.quantity_ordered < allocated then raise exception 'The ordered quantity cannot be lower than the quantity already assigned to containers.'; end if;
  end if;
  if new.quantity_dispatched > old.quantity_dispatched and new.status <> 'approved' then
    raise exception 'Products must be approved before dispatch.'; end if;
  if (new.unit_price, new.quantity_ordered, new.po_id, new.name_en, new.name_zh, new.sku)
     is distinct from (old.unit_price, old.quantity_ordered, old.po_id, old.name_en, old.name_zh, old.sku)
     and old.status = 'approved' and new.status = 'approved' then
    new.status := 'submitted'; new.reviewed_at := null; new.reviewed_by := null;
    if new.po_id is not null then
      update purchase_orders set status = 'submitted', reviewed_at = null, reviewed_by = null where id = new.po_id and status = 'approved'; end if;
    perform app.notify(new.importer_id, 'terms_changed', jsonb_build_object('name', new.name_en,
      'old_price', old.unit_price, 'new_price', new.unit_price, 'old_qty', old.quantity_ordered, 'new_qty', new.quantity_ordered, 'currency', new.currency),
      '/products/' || new.id);
  end if;
  if new.hs_code is distinct from old.hs_code then new.hs_verified := false; end if;
  return new;
end $$;
create trigger c_change before update of unit_price, quantity_ordered, po_id, name_en, name_zh, sku, quantity_dispatched, hs_code on public.products
  for each row execute function app.product_change();

create function app.invoice_before() returns trigger
language plpgsql security definer set search_path = public, app, pg_temp as $$
declare po purchase_orders;
begin
  if tg_op = 'UPDATE' then
    if old.status not in ('submitted','rejected') then raise exception 'An approved invoice cannot be edited.'; end if;
    new.status := 'submitted'; return new;
  end if;
  if not app.partnered(new.importer_id, new.supplier_id) or (select type from companies where id = new.supplier_id) <> 'supplier' then
    raise exception 'These companies are not active partners.'; end if;
  if new.po_id is not null then
    select * into po from purchase_orders where id = new.po_id;
    if po.importer_id is distinct from new.importer_id or po.supplier_id is distinct from new.supplier_id then
      raise exception 'This purchase order belongs to a different business or supplier.'; end if;
    if po.currency <> new.currency then raise exception 'The invoice and purchase order must use the same currency.'; end if;
  end if;
  return new;
end $$;
create trigger a_check before insert or update of invoice_number, amount, issue_date, due_date, notes on public.invoices for each row execute function app.invoice_before();
create trigger b_fx before insert on public.invoices for each row execute function app.stamp_fx('issue_date');

create function app.invoice_after() returns trigger
language plpgsql security definer set search_path = public, app, pg_temp as $$
begin
  perform app.notify(new.importer_id, 'invoice_submitted', jsonb_build_object('ref', new.invoice_number, 'amount', new.amount, 'currency', new.currency), '/finance');
  return null;
end $$;
create trigger after_insert after insert on public.invoices for each row execute function app.invoice_after();

create function app.comment_before() returns trigger
language plpgsql security definer set search_path = public, app, pg_temp as $$
declare ok boolean := true;
begin
  if not app.partnered(new.importer_id, new.partner_id) then raise exception 'These companies are not active partners.'; end if;
  if new.product_id is not null then select exists (select 1 from products where id = new.product_id and importer_id = new.importer_id and supplier_id = new.partner_id) into ok; end if;
  if ok and new.po_id is not null then select exists (select 1 from purchase_orders where id = new.po_id and importer_id = new.importer_id and supplier_id = new.partner_id) into ok; end if;
  if ok and new.invoice_id is not null then select exists (select 1 from invoices where id = new.invoice_id and importer_id = new.importer_id and supplier_id = new.partner_id) into ok; end if;
  if ok and new.container_id is not null then ok := app.company_sees_container(new.partner_id, new.container_id) and app.company_sees_container(new.importer_id, new.container_id); end if;
  if not ok then raise exception 'That record belongs to a different business or supplier.'; end if;
  new.author_name := (select coalesce(nullif(full_name,''), email) from profiles where id = auth.uid());
  if new.translation is null then new.translation_source := null; else new.translation_source := coalesce(new.translation_source,'human'); end if;
  perform app.notify(case when new.author_company_id = new.importer_id then new.partner_id else new.importer_id end, 'comment',
    jsonb_build_object('name', new.author_name, 'body', left(new.body, 120), 'topic', new.topic),
    case when new.product_id is not null then '/products/' || new.product_id when new.po_id is not null then '/orders/' || new.po_id
         when new.container_id is not null then '/containers/' || new.container_id || '?tab=messages' else '/messages' end);
  return new;
end $$;
create trigger before_insert before insert on public.comments for each row execute function app.comment_before();

------------------------------------------------------------------------------- order and product review

create function public.submit_product(p_id uuid) returns void
language plpgsql security definer set search_path = public, app, pg_temp as $$
declare p products;
begin
  update products set status = 'submitted', review_note = null
   where id = p_id and supplier_id = any(app.my_ids('staff')) and status in ('draft','changes_requested','rejected') returning * into p;
  if not found then raise exception 'This product cannot be submitted.'; end if;
  perform app.notify(p.importer_id, 'product_submitted', jsonb_build_object('name', p.name_en), '/products/' || p.id);
end $$;

create function public.review_product(p_id uuid, p_decision text, p_note text default null) returns void
language plpgsql security definer set search_path = public, app, pg_temp as $$
declare p products;
begin
  if p_decision not in ('approved','rejected','changes_requested') then raise exception 'Unknown decision.'; end if;
  if p_decision <> 'approved' and coalesce(trim(p_note),'') = '' then raise exception 'Explain what needs to change.'; end if;
  update products set status = p_decision, review_note = nullif(trim(p_note),''), reviewed_by = auth.uid(), reviewed_at = now()
   where id = p_id and importer_id = any(app.my_ids('manager')) and status = 'submitted' returning * into p;
  if not found then raise exception 'This product is not waiting for your review.'; end if;
  perform app.notify(p.supplier_id, 'product_reviewed', jsonb_build_object('name', p.name_en, 'decision', p_decision, 'note', p_note), '/products/' || p.id);
end $$;

create function public.verify_hs_code(p_id uuid, p_code text) returns void
language plpgsql security definer set search_path = public, app, pg_temp as $$
begin
  update products set hs_code = p_code where id = p_id and importer_id = any(app.my_ids('staff'));
  update products set hs_verified = true where id = p_id and importer_id = any(app.my_ids('staff'));
  if not found then raise exception 'Not allowed.'; end if;
end $$;

create function public.submit_order(p_id uuid) returns void
language plpgsql security definer set search_path = public, app, pg_temp as $$
declare o purchase_orders;
begin
  select * into o from purchase_orders where id = p_id and supplier_id = any(app.my_ids('staff')) for update;
  if not found or o.status not in ('draft','changes_requested') then raise exception 'This order cannot be submitted.'; end if;
  if not exists (select 1 from products where po_id = p_id and status <> 'rejected') then raise exception 'Add at least one product before submitting the order.'; end if;
  update products set status = 'submitted', review_note = null where po_id = p_id and status in ('draft','changes_requested');
  update purchase_orders set status = 'submitted', submitted_at = now(), review_note = null where id = p_id;
  perform app.notify(o.importer_id, 'order_submitted', jsonb_build_object('ref', o.po_number), '/orders/' || o.id);
end $$;

-- Approving an order approves every product still waiting in it.
create function public.review_order(p_id uuid, p_decision text, p_note text default null) returns void
language plpgsql security definer set search_path = public, app, pg_temp as $$
declare o purchase_orders;
begin
  select * into o from purchase_orders where id = p_id and importer_id = any(app.my_ids('manager')) for update;
  if not found then raise exception 'Not allowed.'; end if;
  if p_decision = 'cancelled' then
    if exists (select 1 from container_items ci join products p on p.id = ci.product_id where p.po_id = p_id) then raise exception 'Goods from this order are already in a container.'; end if;
  elsif p_decision not in ('approved','rejected','changes_requested') then raise exception 'Unknown decision.';
  elsif o.status <> 'submitted' then raise exception 'This order is not waiting for your review.'; end if;
  if p_decision <> 'approved' and coalesce(trim(p_note),'') = '' then raise exception 'Explain what needs to change.'; end if;
  if p_decision = 'approved' and exists (select 1 from products where po_id = p_id and status in ('draft','changes_requested')) then
    raise exception 'Some products in this order still need changes from the supplier.'; end if;
  update products set status = case p_decision when 'cancelled' then 'rejected' else p_decision end, review_note = nullif(trim(p_note),''), reviewed_by = auth.uid(), reviewed_at = now()
   where po_id = p_id and (status = 'submitted' or p_decision = 'cancelled');
  update purchase_orders set status = p_decision, review_note = nullif(trim(p_note),''), reviewed_by = auth.uid(), reviewed_at = now() where id = p_id;
  perform app.notify(o.supplier_id, 'order_reviewed', jsonb_build_object('ref', o.po_number, 'decision', p_decision, 'note', p_note), '/orders/' || o.id);
end $$;

------------------------------------------------------------------------------- invoices and payments

create function public.review_invoice(p_id uuid, p_decision text, p_note text default null) returns void
language plpgsql security definer set search_path = public, app, pg_temp as $$
declare i invoices; mine boolean; theirs boolean;
begin
  select * into i from invoices where id = p_id for update;
  mine := i.importer_id = any(app.my_ids('manager')); theirs := i.supplier_id = any(app.my_ids('manager'));
  if not coalesce(mine or theirs, false) then raise exception 'Not allowed.'; end if;
  if p_decision in ('rejected','disputed') and coalesce(trim(p_note),'') = '' then raise exception 'Explain what needs to change.'; end if;
  if p_decision = 'approved' and mine and i.status in ('submitted','disputed') then null;
  elsif p_decision = 'rejected' and mine and i.status = 'submitted' then null;
  elsif p_decision = 'disputed' and mine and i.status = 'approved' then null;
  elsif p_decision = 'void' and i.status in ('submitted','rejected','approved','disputed')
    and (theirs or i.created_by = auth.uid()) then
    if exists (select 1 from payment_allocations a join payments p on p.id = a.payment_id where a.invoice_id = p_id and p.status in ('confirmed','awaiting_confirmation','disputed'))
    then raise exception 'Payments are allocated to this invoice. Remove them first.'; end if;
  else raise exception 'That change is not possible for this invoice.'; end if;
  update invoices set status = p_decision, review_note = nullif(trim(p_note),''), reviewed_by = auth.uid(), reviewed_at = now() where id = p_id;
  perform app.notify(case when mine then i.supplier_id else i.importer_id end, 'invoice_reviewed',
    jsonb_build_object('ref', i.invoice_number, 'decision', p_decision, 'note', p_note), '/finance');
end $$;

-- Links part of a payment to an invoice. p_amount is in the payment's currency; for a
-- different invoice currency, p_rate is invoice units per payment unit (default: importer's rates).
create function app.allocate(p_payment uuid, p_invoice uuid, p_amount numeric, p_rate numeric) returns void
language plpgsql security definer set search_path = public, app, pg_temp as $$
declare p payments; i invoices; used numeric; due numeric; inv_amt numeric;
begin
  select * into p from payments where id = p_payment for update;
  select * into i from invoices where id = p_invoice for update;
  if i.id is null or p.importer_id <> i.importer_id or p.supplier_id <> i.supplier_id then raise exception 'The payment and invoice belong to different companies.'; end if;
  if i.status not in ('approved','disputed') then raise exception 'The invoice must be approved before payments are allocated to it.'; end if;
  if p.status in ('void','matched') then raise exception 'This payment is closed.'; end if;
  if coalesce(p_amount,0) <= 0 then raise exception 'Enter an amount greater than zero.'; end if;
  select coalesce(sum(amount),0) into used from payment_allocations where payment_id = p_payment;
  if used + p_amount > p.amount then raise exception 'You cannot allocate more than the payment amount.'; end if;
  inv_amt := case when p.currency = i.currency then p_amount
                  else round(p_amount * coalesce(p_rate, p.fx_rate_ugx / app.rate(p.importer_id, i.currency, p.paid_on)), 2) end;
  select i.amount - coalesce(sum(a.invoice_amount),0) into due from payment_allocations a join payments q on q.id = a.payment_id
   where a.invoice_id = p_invoice and q.status in ('awaiting_confirmation','confirmed','disputed');
  if inv_amt > due then raise exception 'This is more than the invoice still owes. Leave the extra unallocated and it will show as supplier credit.'; end if;
  insert into payment_allocations (payment_id, invoice_id, importer_id, supplier_id, amount, invoice_amount)
  values (p_payment, p_invoice, p.importer_id, p.supplier_id, p_amount, inv_amt)
  on conflict (payment_id, invoice_id) do update set amount = payment_allocations.amount + excluded.amount, invoice_amount = payment_allocations.invoice_amount + excluded.invoice_amount;
end $$;

-- p_allocations: [{"invoice_id": uuid, "amount": number, "rate": number|null}]
create function public.record_payment(p_company uuid, p_importer uuid, p_supplier uuid, p_type text, p_currency text, p_amount numeric,
  p_method text, p_paid_on date, p_reference text default null, p_notes text default null, p_fx numeric default null, p_allocations jsonb default '[]') returns uuid
language plpgsql security definer set search_path = public, app, pg_temp as $$
declare v uuid; a jsonb;
begin
  if not p_company = any(app.my_ids('staff')) or p_company not in (p_importer, p_supplier)
     or not exists (select 1 from partnerships where importer_id = p_importer and partner_id = p_supplier and partner_type = 'supplier')
  then raise exception 'Not allowed.'; end if;
  if p_paid_on > (now() at time zone 'Asia/Shanghai')::date then raise exception 'The payment date cannot be in the future.'; end if;
  insert into payments (importer_id, supplier_id, payment_type, currency, amount, method, paid_on, reference, notes, fx_rate_ugx, recorded_by_company)
  values (p_importer, p_supplier, p_type, p_currency, p_amount, p_method, p_paid_on, nullif(trim(p_reference),''), nullif(trim(p_notes),''), p_fx, p_company) returning id into v;
  for a in select * from jsonb_array_elements(p_allocations) loop
    perform app.allocate(v, (a ->> 'invoice_id')::uuid, (a ->> 'amount')::numeric, (a ->> 'rate')::numeric);
  end loop;
  perform app.notify(case when p_company = p_importer then p_supplier else p_importer end, 'payment_recorded',
    jsonb_build_object('amount', p_amount, 'currency', p_currency, 'ref', p_reference), '/finance?tab=payments');
  return v;
end $$;
create trigger b_fx before insert on public.payments for each row execute function app.stamp_fx('paid_on');

create function public.allocate_payment(p_payment uuid, p_invoice uuid, p_amount numeric, p_rate numeric default null) returns void
language plpgsql security definer set search_path = public, app, pg_temp as $$
begin
  if not exists (select 1 from payments where id = p_payment and (importer_id = any(app.my_ids('staff')) or recorded_by_company = any(app.my_ids('staff')))) then raise exception 'Not allowed.'; end if;
  perform app.allocate(p_payment, p_invoice, p_amount, p_rate);
end $$;

create function public.remove_allocation(p_id uuid) returns void
language plpgsql security definer set search_path = public, app, pg_temp as $$
begin
  delete from payment_allocations a using payments p where a.id = p_id and p.id = a.payment_id
    and (a.importer_id = any(app.my_ids('manager')) or (p.recorded_by_company = any(app.my_ids('manager')) and p.status <> 'confirmed'));
  if not found then raise exception 'Not allowed.'; end if;
end $$;

-- Only the company that did NOT record the payment can confirm it.
create function public.review_payment(p_id uuid, p_decision text, p_note text default null) returns void
language plpgsql security definer set search_path = public, app, pg_temp as $$
declare p payments; other uuid;
begin
  select * into p from payments where id = p_id for update;
  other := case when p.recorded_by_company = p.importer_id then p.supplier_id else p.importer_id end;
  if p_decision in ('confirmed','disputed') then
    if other is null or not other = any(app.my_ids('manager')) or p.created_by = auth.uid() then
      raise exception 'Only a manager at the other company can confirm or dispute this payment.'; end if;
    if p.status not in ('awaiting_confirmation','disputed') then raise exception 'This payment is closed.'; end if;
    if p_decision = 'disputed' and coalesce(trim(p_note),'') = '' then raise exception 'Explain what needs to change.'; end if;
  elsif p_decision = 'void' then
    if not coalesce(p.recorded_by_company = any(app.my_ids('manager')), false) then raise exception 'Not allowed.'; end if;
    if p.status not in ('awaiting_confirmation','disputed') then raise exception 'A confirmed payment cannot be cancelled.'; end if;
  else raise exception 'Unknown decision.'; end if;
  update payments set status = p_decision, status_note = nullif(trim(p_note),''),
    confirmed_by = case when p_decision = 'confirmed' then auth.uid() end, confirmed_at = case when p_decision = 'confirmed' then now() end where id = p_id;
  perform app.notify(case when p_decision = 'void' then other else p.recorded_by_company end, 'payment_' || p_decision,
    jsonb_build_object('amount', p.amount, 'currency', p.currency, 'ref', p.reference, 'note', p_note), '/finance?tab=payments');
end $$;

-- Both sides recorded the same transfer. One row is kept and confirmed, the other is closed as its match.
create function public.reconcile_payments(p_keep uuid, p_duplicate uuid) returns void
language plpgsql security definer set search_path = public, app, pg_temp as $$
declare k payments; d payments;
begin
  perform 1 from payments where id in (p_keep, p_duplicate) order by id for update;
  select * into k from payments where id = p_keep; select * into d from payments where id = p_duplicate;
  if not coalesce(k.importer_id = any(app.my_ids('manager')) or k.supplier_id = any(app.my_ids('manager')), false) then raise exception 'Not allowed.'; end if;
  if (k.importer_id, k.supplier_id, k.currency::text, k.amount) is distinct from (d.importer_id, d.supplier_id, d.currency::text, d.amount)
     or k.recorded_by_company = d.recorded_by_company then raise exception 'These payments do not match.'; end if;
  if k.status not in ('awaiting_confirmation','confirmed') or d.status <> 'awaiting_confirmation' then raise exception 'This payment is closed.'; end if;
  if exists (select 1 from payment_allocations where payment_id = p_keep) then
    delete from payment_allocations where payment_id = p_duplicate;
  else update payment_allocations set payment_id = p_keep where payment_id = p_duplicate; end if;
  update payments set status = 'matched', matched_to = p_keep where id = p_duplicate;
  update payments set status = 'confirmed', confirmed_by = coalesce(confirmed_by, auth.uid()), confirmed_at = coalesce(confirmed_at, now()) where id = p_keep;
  perform app.notify(k.importer_id, 'payment_confirmed', jsonb_build_object('amount', k.amount, 'currency', k.currency, 'ref', k.reference), '/finance?tab=payments');
  perform app.notify(k.supplier_id, 'payment_confirmed', jsonb_build_object('amount', k.amount, 'currency', k.currency, 'ref', k.reference), '/finance?tab=payments');
end $$;

------------------------------------------------------------------------------- RLS

alter table public.purchase_orders enable row level security;
alter table public.products enable row level security;
alter table public.product_images enable row level security;
alter table public.product_pricing enable row level security;
alter table public.invoices enable row level security;
alter table public.payments enable row level security;
alter table public.payment_allocations enable row level security;
alter table public.comments enable row level security;

create policy read on public.purchase_orders for select to authenticated
  using (importer_id = any((select app.my_ids())::uuid[]) or supplier_id = any((select app.my_ids())::uuid[]));
create policy add on public.purchase_orders for insert to authenticated
  with check (importer_id = any((select app.my_ids('staff'))::uuid[]) or supplier_id = any((select app.my_ids('staff'))::uuid[]));
create policy edit on public.purchase_orders for update to authenticated
  using (importer_id = any((select app.my_ids('staff'))::uuid[]) or supplier_id = any((select app.my_ids('staff'))::uuid[]));

create policy read on public.products for select to authenticated
  using (importer_id = any((select app.my_ids())::uuid[]) or supplier_id = any((select app.my_ids())::uuid[]));
create policy add on public.products for insert to authenticated with check (supplier_id = any((select app.my_ids('staff'))::uuid[]));
create policy edit on public.products for update to authenticated using (supplier_id = any((select app.my_ids('staff'))::uuid[]));
create policy remove on public.products for delete to authenticated
  using (supplier_id = any((select app.my_ids('staff'))::uuid[]) and status = 'draft');

create policy own on public.product_pricing for all to authenticated
  using (importer_id = any((select app.my_ids('staff'))::uuid[]))
  with check (importer_id = any((select app.my_ids('staff'))::uuid[])
    and importer_id = (select p.importer_id from public.products p where p.id = product_id));

create policy read on public.invoices for select to authenticated
  using (importer_id = any((select app.my_ids())::uuid[]) or supplier_id = any((select app.my_ids())::uuid[]));
create policy add on public.invoices for insert to authenticated
  with check (importer_id = any((select app.my_ids('staff'))::uuid[]) or supplier_id = any((select app.my_ids('staff'))::uuid[]));
create policy edit on public.invoices for update to authenticated using ((created_by = (select auth.uid()) and importer_id = any((select app.my_ids('staff'))::uuid[])) or supplier_id = any((select app.my_ids('staff'))::uuid[]));
create policy read on public.payments for select to authenticated
  using (importer_id = any((select app.my_ids())::uuid[]) or supplier_id = any((select app.my_ids())::uuid[]));
create policy read on public.payment_allocations for select to authenticated
  using (importer_id = any((select app.my_ids())::uuid[]) or supplier_id = any((select app.my_ids())::uuid[]));
create policy read on public.comments for select to authenticated
  using (importer_id = any((select app.my_ids())::uuid[]) or partner_id = any((select app.my_ids())::uuid[]));
create policy add on public.comments for insert to authenticated with check (author_company_id = any((select app.my_ids('staff'))::uuid[]));

grant select on public.purchase_orders, public.products, public.product_images, public.product_pricing, public.invoices,
  public.payments, public.payment_allocations, public.comments to authenticated;
grant insert (importer_id, supplier_id, po_number, currency, order_date, expected_dispatch_date, notes),
  update (expected_dispatch_date, notes) on public.purchase_orders to authenticated;
grant insert (importer_id, supplier_id, po_id, sku, name_en, name_zh, description_en, description_zh, description_translated_by, currency, fx_rate_ugx,
    unit_price, quantity_ordered, quantity_packed, units_per_carton, cartons, carton_length_cm, carton_width_cm, carton_height_cm,
    carton_gross_kg, carton_net_kg, country_of_origin, hs_code, expected_dispatch_date, remarks),
  update (po_id, sku, name_en, name_zh, description_en, description_zh, description_translated_by, unit_price, quantity_ordered, quantity_packed,
    quantity_dispatched, units_per_carton, cartons, carton_length_cm, carton_width_cm, carton_height_cm, carton_gross_kg, carton_net_kg,
    country_of_origin, hs_code, expected_dispatch_date, remarks), delete on public.products to authenticated;
grant insert (product_id, path, thumb_path), delete on public.product_images to authenticated;
grant insert, update on public.product_pricing to authenticated;
grant insert (importer_id, supplier_id, po_id, invoice_number, currency, amount, fx_rate_ugx, issue_date, due_date, notes),
  update (invoice_number, amount, issue_date, due_date, notes) on public.invoices to authenticated;
grant insert (importer_id, partner_id, product_id, po_id, invoice_id, container_id, topic, body, body_lang, translation, translation_source, author_company_id)
  on public.comments to authenticated;

create trigger audit after insert or update or delete on public.purchase_orders for each row execute function app.audit();
create trigger audit after insert or update or delete on public.products for each row execute function app.audit();
create trigger audit after insert or update or delete on public.invoices for each row execute function app.audit();
create trigger audit after insert or update or delete on public.payments for each row execute function app.audit();
create trigger audit after insert or update or delete on public.payment_allocations for each row execute function app.audit();
create trigger audit after insert or update or delete on public.product_pricing for each row execute function app.audit();
