-- Derived figures. Balances, statuses and landed costs are always computed from stored rows, never saved.
-- Views run with the caller's permissions, so RLS decides what each role can total.

create view public.v_invoices with (security_invoker = true) as
select i.*, s.name supplier_name, m.name importer_name, o.po_number,
  coalesce(a.confirmed,0) paid_confirmed, coalesce(a.pending,0) paid_pending, coalesce(a.disputed,0) paid_disputed,
  case when i.status in ('approved','disputed') then i.amount - coalesce(a.confirmed,0) else 0 end outstanding,
  case when i.status in ('void','rejected') then i.status when i.status = 'disputed' or coalesce(a.disputed,0) > 0 then 'disputed'
       when coalesce(a.confirmed,0) >= i.amount then 'fully_paid' when coalesce(a.pending,0) > 0 then 'awaiting_confirmation'
       when coalesce(a.confirmed,0) > 0 then 'partially_paid' else 'unpaid' end payment_status
from invoices i
left join companies s on s.id = i.supplier_id left join companies m on m.id = i.importer_id left join purchase_orders o on o.id = i.po_id
left join lateral (select sum(x.invoice_amount) filter (where p.status = 'confirmed') confirmed,
    sum(x.invoice_amount) filter (where p.status = 'awaiting_confirmation') pending, sum(x.invoice_amount) filter (where p.status = 'disputed') disputed
  from payment_allocations x join payments p on p.id = x.payment_id where x.invoice_id = i.id) a on true;

create view public.v_payments with (security_invoker = true) as
select p.*, s.name supplier_name, m.name importer_name, round(p.amount * p.fx_rate_ugx, 2) amount_ugx,
  coalesce(a.used,0) allocated, p.amount - coalesce(a.used,0) unallocated, coalesce(a.refs,'') invoice_refs
from payments p left join companies s on s.id = p.supplier_id left join companies m on m.id = p.importer_id
left join lateral (select sum(x.amount) used, string_agg(i.invoice_number, ', ') refs from payment_allocations x join invoices i on i.id = x.invoice_id where x.payment_id = p.id) a on true;

-- One row per supplier and currency. Credit is confirmed money not yet tied to an invoice.
create view public.v_supplier_balances with (security_invoker = true) as
with inv as (select importer_id, supplier_id, currency::text currency, sum(amount) filter (where status in ('approved','disputed')) invoiced,
    sum(amount) filter (where status = 'submitted') awaiting_approval, sum(paid_confirmed) paid, sum(paid_pending) pending, sum(outstanding) outstanding,
    sum(outstanding * fx_rate_ugx) outstanding_ugx, sum(outstanding) filter (where due_date < current_date) overdue
  from v_invoices where status not in ('void','rejected') group by 1,2,3),
pay as (select importer_id, supplier_id, currency::text currency, sum(unallocated) filter (where status = 'confirmed') credit,
    sum(unallocated) filter (where status = 'awaiting_confirmation') pending_unallocated,
    sum(amount) filter (where status = 'confirmed') confirmed_payments, sum(amount) filter (where status = 'awaiting_confirmation') unconfirmed_payments
  from v_payments group by 1,2,3)
select importer_id, supplier_id, currency, s.name supplier_name, m.name importer_name,
  coalesce(invoiced,0) invoiced, coalesce(awaiting_approval,0) awaiting_approval, coalesce(paid,0) paid_confirmed, coalesce(pending,0) paid_pending,
  coalesce(outstanding,0) outstanding, round(coalesce(outstanding_ugx,0),2) outstanding_ugx, coalesce(overdue,0) overdue, coalesce(credit,0) credit,
  coalesce(confirmed_payments,0) confirmed_payments, coalesce(unconfirmed_payments,0) unconfirmed_payments
from inv full join pay using (importer_id, supplier_id, currency)
left join companies s on s.id = supplier_id left join companies m on m.id = importer_id;

-- Dated ledger behind the supplier statement: invoices owed, confirmed payments received.
create view public.v_supplier_ledger with (security_invoker = true) as
select importer_id, supplier_id, currency::text currency, issue_date entry_date, created_at, 'invoice' kind, invoice_number ref, amount debit, 0::numeric credit from invoices where status in ('approved','disputed')
union all select importer_id, supplier_id, currency::text, paid_on, created_at, 'payment', coalesce(reference, payment_type), 0, amount from payments where status = 'confirmed';

create view public.v_expenses with (security_invoker = true) as
select e.*, round(e.amount * e.fx_rate_ugx, 2) amount_ugx, coalesce(p.confirmed,0) paid_confirmed, coalesce(p.pending,0) paid_pending,
  e.amount - coalesce(p.confirmed,0) outstanding, round(coalesce(p.confirmed_ugx,0),2) paid_confirmed_ugx, round((e.amount - coalesce(p.confirmed,0)) * e.fx_rate_ugx,2) outstanding_ugx,
  case when coalesce(p.disputed,0) > 0 then 'disputed' when coalesce(p.confirmed,0) >= e.amount then 'fully_paid' when coalesce(p.pending,0) > 0 then 'awaiting_confirmation'
       when coalesce(p.confirmed,0) > 0 then 'partially_paid' else 'unpaid' end payment_status,
  coalesce(c.container_number, c.shipment_ref) container_label, m.name importer_name
from expenses e left join containers c on c.id = e.container_id left join companies m on m.id = e.importer_id
left join lateral (select sum(amount) filter (where status = 'confirmed') confirmed, sum(amount * fx_rate_ugx) filter (where status = 'confirmed') confirmed_ugx,
    sum(amount) filter (where status = 'awaiting_confirmation') pending, sum(amount) filter (where status = 'disputed') disputed
  from expense_payments where expense_id = e.id) p on true
where e.voided_at is null;

create view public.v_clearances with (security_invoker = true) as
select c.*, coalesce(k.container_number, k.shipment_ref) container_label, k.current_milestone, k.eta, k.ata, m.name importer_name,
  coalesce(x.duty,0) duty_ugx, coalesce(x.vat,0) vat_ugx, coalesce(x.other,0) other_taxes_ugx, coalesce(x.agent,0) agent_fees_ugx, coalesce(x.port,0) port_ugx, coalesce(x.storage,0) storage_ugx,
  coalesce(x.total,0) total_ugx, coalesce(x.paid,0) paid_ugx, coalesce(x.owing,0) outstanding_ugx,
  exists (select 1 from documents d where d.clearance_id = c.id and d.doc_type = 'customs_release' and d.archived_at is null) has_release_document,
  exists (select 1 from clearance_releases r where r.clearance_id = c.id) has_partial_release
from clearances c left join containers k on k.id = c.container_id left join companies m on m.id = c.importer_id
left join lateral (select sum(amount_ugx) filter (where category = 'import_duty') duty, sum(amount_ugx) filter (where category = 'import_vat') vat, sum(amount_ugx) filter (where category = 'other_taxes') other,
    sum(amount_ugx) filter (where category = 'clearing_agent_fee') agent, sum(amount_ugx) filter (where category = 'port_charges') port, sum(amount_ugx) filter (where category = 'storage_demurrage') storage,
    sum(amount_ugx) total, sum(paid_confirmed_ugx) paid, sum(outstanding_ugx) owing
  from v_expenses e where e.clearance_id = c.id or (e.container_id = c.container_id and e.importer_id = c.importer_id and e.category in ('port_charges','storage_demurrage'))) x on true;

------------------------------------------------------------------------------- manifest
-- Runs with elevated rights so a forwarder or agent can read the goods they handle. What each
-- role may not see comes back null: forwarders get no prices, agents get cargo value but no
-- payment position. Suppliers and importers get only their own lines.
create function public.manifest(p_container uuid default null) returns table (
  item_id uuid, container_id uuid, container_label text, current_milestone text, product_id uuid, name_en text, name_zh text, sku text, thumb_path text,
  supplier_id uuid, supplier_name text, importer_id uuid, importer_name text, po_id uuid, po_number text,
  quantity int, cartons int, cbm numeric, weight_kg numeric, currency text, value numeric, value_ugx numeric, paid numeric, outstanding numeric,
  packing_status text, customs_status text, released_qty int, delivery_status text, received_qty int, damaged_qty int, receipt_note text, hs_code text, hs_verified boolean, created_at timestamptz)
language sql stable security definer set search_path = public, app, pg_temp as $$
  with me as (select app.my_ids() ids),
  po_paid as (select o.id, least(1, coalesce(sum(v.confirmed),0) / nullif((select sum(total_price) from products where po_id = o.id and status <> 'rejected'),0)) ratio
    from purchase_orders o left join lateral (select sum(a.invoice_amount) confirmed from invoices i join payment_allocations a on a.invoice_id = i.id join payments p on p.id = a.payment_id
      where i.po_id = o.id and i.status in ('approved','disputed') and p.status = 'confirmed') v on true group by o.id),
  x as (select ci.*, c.container_number, c.shipment_ref, c.current_milestone ms, p.name_en, p.name_zh, p.sku, p.po_id, p.currency cur, p.unit_price, p.fx_rate_ugx, p.carton_cbm, p.carton_gross_kg,
      p.quantity_ordered, p.quantity_packed, p.quantity_dispatched, p.hs_code, p.hs_verified, cl.status cs,
      (ci.importer_id = any(me.ids) or ci.supplier_id = any(me.ids)) party,
      coalesce(cc.agent_id = any(me.ids), false) agent, coalesce(c.forwarder_id = any(me.ids), false) fwd
    from me, container_items ci join containers c on c.id = ci.container_id join products p on p.id = ci.product_id
    join container_consignees cc on cc.container_id = ci.container_id and cc.importer_id = ci.importer_id
    left join clearances cl on cl.container_id = ci.container_id and cl.importer_id = ci.importer_id
    where (p_container is null or ci.container_id = p_container))
  select x.id, x.container_id, coalesce(x.container_number, x.shipment_ref), x.ms, x.product_id, x.name_en, x.name_zh, x.sku,
    (select thumb_path from product_images where product_id = x.product_id order by created_at limit 1),
    x.supplier_id, s.name, x.importer_id, m.name, x.po_id, o.po_number, x.quantity, x.cartons,
    round(x.cartons * x.carton_cbm, 4), round(x.cartons * x.carton_gross_kg, 2),
    case when party or agent then x.cur::text end, case when party or agent then round(x.quantity * x.unit_price, 2) end, case when party or agent then round(x.quantity * x.unit_price * x.fx_rate_ugx, 2) end,
    case when party then round(x.quantity * x.unit_price * coalesce(pp.ratio,0), 2) end, case when party then round(x.quantity * x.unit_price * (1 - coalesce(pp.ratio,0)), 2) end,
    case when x.quantity_dispatched >= x.quantity_ordered then 'dispatched' when x.quantity_packed >= x.quantity_ordered then 'packed' when x.quantity_packed > 0 then 'partially_packed' else 'not_packed' end,
    case when x.cs in ('customs_released','clearance_completed') then 'released' when coalesce(rel.q,0) >= x.quantity then 'released' when coalesce(rel.q,0) > 0 then 'partially_released' else 'not_released' end,
    case when x.cs in ('customs_released','clearance_completed') then x.quantity else coalesce(rel.q,0)::int end,
    case when x.received_at is not null and x.received_qty < x.quantity then 'short_received' when x.received_at is not null then 'received' when x.ms = 'delivered' then 'delivered' else 'not_delivered' end,
    x.received_qty, x.damaged_qty, x.receipt_note, x.hs_code, x.hs_verified, x.created_at
  from x left join po_paid pp on pp.id = x.po_id left join purchase_orders o on o.id = x.po_id
  join companies s on s.id = x.supplier_id join companies m on m.id = x.importer_id
  left join lateral (select sum(quantity) q from clearance_releases r where r.container_item_id = x.id) rel on true
  where party or agent or fwd order by s.name, x.name_en
$$;

-- Names of the companies attached to a container, limited to what the caller's role should know.
create function public.container_parties(p_container uuid) returns table (importer_id uuid, importer_name text, agent_id uuid, agent_name text, agent_phone text, forwarder_name text)
language sql stable security definer set search_path = public, app, pg_temp as $$
  select cc.importer_id, m.name, cc.agent_id, a.name, a.phone, f.name from container_consignees cc join containers c on c.id = cc.container_id
  join companies m on m.id = cc.importer_id left join companies a on a.id = cc.agent_id left join companies f on f.id = c.forwarder_id
  where cc.container_id = p_container and (cc.importer_id = any(app.my_ids()) or cc.agent_id = any(app.my_ids()) or app.manages_container(p_container, 'viewer')
    or exists (select 1 from container_items i where i.container_id = p_container and i.importer_id = cc.importer_id and i.supplier_id = any(app.my_ids())))
$$;

------------------------------------------------------------------------------- landed cost
-- Each expense is spread over the goods it relates to: the container's items for that importer,
-- or (without a container) all loaded items of the purchase order. Expenses tied to neither are
-- overhead and are left out. Recoverable tax is reported but kept out of cost.
create function public.landed_costs(p_importer uuid, p_container uuid default null) returns table (
  item_id uuid, container_id uuid, container_label text, product_id uuid, name_en text, name_zh text, supplier_name text, po_number text, quantity int,
  purchase_ugx numeric, freight_ugx numeric, insurance_ugx numeric, customs_ugx numeric, clearing_ugx numeric, transport_ugx numeric, other_ugx numeric, recoverable_ugx numeric,
  total_ugx numeric, unit_ugx numeric, is_final boolean, selling_price_ugx numeric, unit_profit_ugx numeric, margin_pct numeric, missing_basis boolean)
language sql stable security invoker set search_path = public, app, pg_temp as $$
  with items as (select ci.id, ci.container_id, ci.product_id, ci.quantity::numeric qty, ci.cartons, p.po_id, p.name_en, p.name_zh, p.supplier_id,
      ci.quantity * p.unit_price * p.fx_rate_ugx value, coalesce(ci.cartons * p.carton_gross_kg,0) weight, coalesce(ci.cartons * p.carton_cbm,0) cbm,
      coalesce(c.container_number, c.shipment_ref) label, c.current_milestone
    from container_items ci join products p on p.id = ci.product_id join containers c on c.id = ci.container_id where ci.importer_id = p_importer),
  e as (select e.*, e.amount * e.fx_rate_ugx ugx from expenses e where e.importer_id = p_importer and e.voided_at is null),
  t as (select e.id eid, e.category, e.recoverable, e.is_estimate, e.ugx, e.allocation_method, i.id iid, i.value,
      case e.allocation_method when 'value' then i.value when 'weight' then i.weight when 'cbm' then i.cbm when 'quantity' then i.qty else coalesce(s.share,0) end basis
    from e join items i on (e.container_id = i.container_id and (e.po_id is null or e.po_id = i.po_id)) or (e.container_id is null and e.po_id = i.po_id)
    left join expense_shares s on s.expense_id = e.id and s.container_item_id = i.id),
  -- If the chosen basis is missing everywhere (say, no weights entered) fall back to value, and flag it.
  a as (select t.*, case when sum(basis) over w > 0 then ugx * basis / sum(basis) over w when sum(value) over w > 0 then ugx * value / sum(value) over w else ugx / count(*) over w end part,
      sum(basis) over w = 0 or (allocation_method in ('weight','cbm') and min(basis) over w = 0) weak from t window w as (partition by eid)),
  g as (select iid, sum(part) filter (where not recoverable and category = 'international_freight') freight, sum(part) filter (where not recoverable and category = 'cargo_insurance') insurance,
      sum(part) filter (where not recoverable and category in ('import_duty','import_vat','other_taxes')) customs, sum(part) filter (where not recoverable and category = 'clearing_agent_fee') clearing,
      sum(part) filter (where not recoverable and category in ('china_transport','inland_transport')) transport,
      sum(part) filter (where not recoverable and category in ('china_warehouse','container_loading','port_charges','storage_demurrage','other')) other,
      sum(part) filter (where recoverable) recoverable, sum(part) filter (where not recoverable) costs, bool_or(is_estimate) est, bool_or(weak) weak from a group by iid),
  r as (select i.*, coalesce(g.costs,0) + i.value total, g.freight, g.insurance, g.customs, g.clearing, g.transport, g.other, g.recoverable, coalesce(g.est,false) est, coalesce(g.weak,false) weak, g.iid from items i left join g on g.iid = i.id)
  select r.id, r.container_id, r.label, r.product_id, r.name_en, r.name_zh, s.name, o.po_number, r.qty::int, round(r.value,2), round(coalesce(r.freight,0),2), round(coalesce(r.insurance,0),2), round(coalesce(r.customs,0),2),
    round(coalesce(r.clearing,0),2), round(coalesce(r.transport,0),2), round(coalesce(r.other,0),2), round(coalesce(r.recoverable,0),2), round(r.total,2), round(r.total / r.qty,2),
    -- Final only once goods are delivered, clearance is complete and no estimate remains.
    r.current_milestone = 'delivered' and not r.est and r.iid is not null and exists (select 1 from clearances c where c.container_id = r.container_id and c.importer_id = p_importer and c.status = 'clearance_completed'),
    pr.selling_price_ugx, round(pr.selling_price_ugx - r.total / r.qty, 2), case when pr.selling_price_ugx > 0 then round((pr.selling_price_ugx - r.total / r.qty) / pr.selling_price_ugx * 100, 1) end, r.weak
  from r left join companies s on s.id = r.supplier_id left join purchase_orders o on o.id = r.po_id left join product_pricing pr on pr.product_id = r.product_id
  where p_container is null or r.container_id = p_container order by r.label, r.name_en
$$;

------------------------------------------------------------------------------- dashboard
-- Security invoker: the same call gives each role only the money it may see. UGX figures use the
-- rate stored on each transaction. p_currency keeps only transactions made in that currency.
create function public.dashboard(p_company uuid, p_supplier uuid default null, p_container uuid default null, p_from date default null, p_to date default null, p_currency text default null) returns jsonb
language sql stable security invoker set search_path = public, app, pg_temp as $$
  with cont as (select c.* from containers c where (p_container is null or c.id = p_container)
      and (p_supplier is null or exists (select 1 from container_items i where i.container_id = c.id and i.supplier_id = p_supplier))
      and (c.forwarder_id = p_company or c.created_by_company = p_company or exists (select 1 from container_consignees k where k.container_id = c.id and p_company in (k.importer_id, k.agent_id))
           or exists (select 1 from container_items i where i.container_id = c.id and i.supplier_id = p_company))),
  pos as (select distinct p.po_id from container_items i join products p on p.id = i.product_id where i.container_id = p_container),
  goods as (select m.* from manifest(p_container) m where p_company in (m.importer_id, m.supplier_id) or m.container_id in (select id from cont)),
  g as (select * from goods where (p_supplier is null or supplier_id = p_supplier) and (p_currency is null or currency = p_currency)
      and (p_from is null or created_at::date >= p_from) and (p_to is null or created_at::date <= p_to)),
  inv as (select * from v_invoices where p_company in (importer_id, supplier_id) and status in ('approved','disputed') and (p_supplier is null or supplier_id = p_supplier) and (p_currency is null or currency = p_currency)
      and (p_container is null or po_id in (select po_id from pos)) and (p_from is null or issue_date >= p_from) and (p_to is null or issue_date <= p_to)),
  pay as (select p.* from v_payments p where p_company in (importer_id, supplier_id) and (p_supplier is null or supplier_id = p_supplier) and (p_currency is null or currency = p_currency)
      and (p_container is null or exists (select 1 from payment_allocations a join invoices i on i.id = a.invoice_id where a.payment_id = p.id and i.po_id in (select po_id from pos)))
      and (p_from is null or paid_on >= p_from) and (p_to is null or paid_on <= p_to)),
  ex as (select * from v_expenses e where (e.importer_id = p_company or e.recorded_by_company = p_company or e.clearance_id in (select id from clearances where agent_id = p_company)) and (p_container is null or container_id = p_container) and (p_currency is null or currency = p_currency)
      and (p_supplier is null or container_id in (select id from cont)) and (p_from is null or incurred_on >= p_from) and (p_to is null or incurred_on <= p_to)),
  uncleared as (select distinct c.id from cont c join clearances k on k.container_id = c.id where c.ata is not null and c.current_milestone is distinct from 'delivered' and k.status not in ('customs_released','clearance_completed'))
  select jsonb_build_object(
    'goods_ugx', (select coalesce(sum(value_ugx),0) from g),
    'goods_native', (select coalesce(jsonb_object_agg(currency, v),'{}') from (select currency, sum(value) v from g where currency is not null group by 1) q),
    'payments_ugx', (select coalesce(sum(amount_ugx),0) from pay where status = 'confirmed'),
    'payments_native', (select coalesce(jsonb_object_agg(currency, v),'{}') from (select currency, sum(amount) v from pay where status = 'confirmed' group by 1) q),
    'unconfirmed_native', (select coalesce(jsonb_object_agg(currency, v),'{}') from (select currency, sum(amount) v from pay where status = 'awaiting_confirmation' group by 1) q),
    'outstanding_ugx', (select coalesce(sum(round(outstanding * fx_rate_ugx,2)),0) from inv),
    'outstanding_native', (select coalesce(jsonb_object_agg(currency, v),'{}') from (select currency, sum(outstanding) v from inv group by 1 having sum(outstanding) <> 0) q),
    'active_containers', (select count(*) from cont where current_milestone is distinct from 'delivered'),
    'in_transit', (select count(*) from cont where current_milestone in ('departed_china','in_transit')),
    'awaiting_clearance', (select count(*) from uncleared),
    'delivered', (select count(*) from cont where current_milestone = 'delivered'),
    'cleared_units', (select coalesce(sum(released_qty),0) from g), 'delivered_units', (select coalesce(sum(quantity),0) from g where current_milestone = 'delivered'),
    'cleared_ugx', (select coalesce(sum(round(value_ugx * released_qty / quantity,2)),0) from g), 'delivered_ugx', (select coalesce(sum(value_ugx),0) from g where current_milestone = 'delivered'),
    'shipping_ugx', (select coalesce(sum(amount_ugx),0) from ex where category in ('china_warehouse','china_transport','container_loading','international_freight','cargo_insurance','inland_transport')),
    'customs_ugx', (select coalesce(sum(amount_ugx),0) from ex where category in ('port_charges','import_duty','import_vat','other_taxes','clearing_agent_fee','storage_demurrage')),
    'customs_outstanding_ugx', (select coalesce(sum(outstanding_ugx),0) from ex where category in ('port_charges','import_duty','import_vat','other_taxes','clearing_agent_fee','storage_demurrage')),
    'by_partner', (select coalesce(jsonb_agg(q order by (q.outstanding_ugx) desc),'[]') from (select case when supplier_id = p_company then importer_name else supplier_name end name, currency::text currency,
        sum(paid_confirmed) paid, sum(paid_pending) pending, sum(outstanding) outstanding, sum(round(paid_confirmed * fx_rate_ugx,2)) paid_ugx, sum(round(outstanding * fx_rate_ugx,2)) outstanding_ugx from inv group by 1,2) q),
    'by_month', (select coalesce(jsonb_agg(q order by q.month),'[]') from (select month, sum(p) payments_ugx, sum(e) expenses_ugx from
        (select to_char(paid_on,'YYYY-MM') as month, amount_ugx as p, 0 as e from pay where status = 'confirmed' union all select to_char(incurred_on,'YYYY-MM'), 0, amount_ugx from ex) z group by 1) q),
    'containers', (select coalesce(jsonb_agg(q),'[]') from (select id, coalesce(container_number, shipment_ref) label, current_milestone, route_code, etd, eta, atd, ata, final_destination from cont
        where current_milestone is distinct from 'delivered' order by eta nulls last limit 8) q),
    'activity', (select coalesce(jsonb_agg(q),'[]') from (select * from (
        select 'milestone' kind, case when e.kind = 'confirmed' then e.occurred_at else e.created_at end at, coalesce(c.container_number, c.shipment_ref) ref, e.milestone detail, e.kind extra, '/containers/' || c.id link from tracking_events e join cont c on c.id = e.container_id where e.voided_at is null
        union all select 'payment', paid_on::timestamptz, coalesce(reference, supplier_name), amount::text || ' ' || currency, status, '/finance?tab=payments' from pay where status <> 'matched'
        union all select 'product', updated_at, name_en, status, null, '/products/' || id from products where p_company in (importer_id, supplier_id) and p_container is null and (p_supplier is null or supplier_id = p_supplier)) z order by at desc limit 8) q))
$$;

------------------------------------------------------------------------------- reminders
-- Date-driven notices. Called when a user opens the app; safe to also run from pg_cron.
create function public.refresh_reminders() returns void
language plpgsql security definer set search_path = public, app, pg_temp as $$
declare r record; today date := (now() at time zone 'Africa/Kampala')::date;
begin
  for r in select i.id, i.importer_id, i.invoice_number, i.due_date, i.currency, i.amount - coalesce((select sum(a.invoice_amount) from payment_allocations a join payments p on p.id = a.payment_id where a.invoice_id = i.id and p.status = 'confirmed'),0) due
    from invoices i where i.importer_id = any(app.my_ids()) and i.status = 'approved' and i.due_date <= today + 7 loop
    if r.due > 0 then perform app.notify(r.importer_id, 'invoice_due', jsonb_build_object('ref', r.invoice_number, 'date', r.due_date, 'amount', r.due, 'currency', r.currency), '/finance', 'due:' || r.id || case when r.due_date < today then ':late' else '' end); end if;
  end loop;
  for r in select c.id, cc.importer_id, coalesce(c.container_number, c.shipment_ref) ref, c.eta, c.atd, c.ata from containers c join container_consignees cc on cc.container_id = c.id
    where cc.importer_id = any(app.my_ids()) and c.current_milestone is distinct from 'delivered' loop
    if r.ata is null and r.eta between today and today + 7 then perform app.notify(r.importer_id, 'eta_approaching', jsonb_build_object('ref', r.ref, 'date', r.eta), '/containers/' || r.id, 'eta:' || r.id || r.eta); end if;
    if r.atd is not null and exists (select 1 from unnest(array['bill_of_lading','packing_list','commercial_invoice']) t where not exists
        (select 1 from documents d where d.container_id = r.id and d.importer_id = r.importer_id and d.doc_type = t and d.archived_at is null)) then
      perform app.notify(r.importer_id, 'missing_documents', jsonb_build_object('ref', r.ref, 'docs', (select jsonb_agg(t) from unnest(array['bill_of_lading','packing_list','commercial_invoice']) t where not exists
        (select 1 from documents d where d.container_id = r.id and d.importer_id = r.importer_id and d.doc_type = t and d.archived_at is null))), '/containers/' || r.id || '?tab=documents', 'docs:' || r.id); end if;
  end loop;
end $$;

------------------------------------------------------------------------------- platform administration
-- Administrators run the platform. They see accounts, usage and who did what, not tenants' prices or payments.
create function app.require_admin() returns void language plpgsql stable security definer set search_path = public, app, pg_temp as $$
begin if not app.is_admin() then raise exception 'Not allowed.'; end if; end $$;

create function public.admin_companies() returns table (id uuid, name text, type public.company_type, country text, status text, is_demo boolean, plan_code text, subscription_status text, renews_on date,
  users bigint, containers bigint, products bigint, documents bigint, storage_bytes numeric, last_activity timestamptz, created_at timestamptz)
language plpgsql stable security definer set search_path = public, app, pg_temp as $$
begin perform app.require_admin();
  return query select c.id, c.name, c.type, c.country, c.status, c.is_demo, s.plan_code, s.status, s.renews_on, (select count(*) from memberships m where m.company_id = c.id),
    (select count(*) from containers k where k.created_by_company = c.id), (select count(*) from products p where c.id in (p.importer_id, p.supplier_id)), (select count(*) from documents d where d.uploaded_by_company = c.id),
    (select coalesce(sum(d.size_bytes),0) from documents d where d.uploaded_by_company = c.id), (select max(a.at) from audit_log a join memberships m on m.user_id = a.actor_id where m.company_id = c.id), c.created_at
  from companies c left join company_subscriptions s on s.company_id = c.id order by c.created_at desc; end $$;

create function public.admin_update_company(p_id uuid, p_status text, p_plan text, p_subscription text, p_renews date) returns void
language plpgsql security definer set search_path = public, app, pg_temp as $$
begin perform app.require_admin();
  update companies set status = p_status where id = p_id;
  update company_subscriptions set plan_code = p_plan, status = p_subscription, renews_on = p_renews where company_id = p_id; end $$;

create function public.admin_users() returns table (id uuid, email text, full_name text, suspended boolean, companies text, last_sign_in timestamptz, created_at timestamptz)
language plpgsql stable security definer set search_path = public, app, pg_temp as $$
begin perform app.require_admin();
  return query select p.id, p.email, p.full_name, p.suspended, (select string_agg(c.name || ' (' || m.role || ')', ', ') from memberships m join companies c on c.id = m.company_id where m.user_id = p.id), u.last_sign_in_at, p.created_at
  from profiles p join auth.users u on u.id = p.id order by p.created_at desc; end $$;

create function public.admin_set_user_suspended(p_id uuid, p_suspended boolean) returns void
language plpgsql security definer set search_path = public, app, pg_temp as $$
begin perform app.require_admin();
  if p_id = auth.uid() then raise exception 'You cannot suspend your own account.'; end if;
  update profiles set suspended = p_suspended where id = p_id;
  insert into audit_log (actor_id, actor_name, table_name, record_id, action, changes) values (auth.uid(), (select email from profiles where id = auth.uid()), 'profiles', p_id::text, 'update', jsonb_build_object('suspended', p_suspended)); end $$;

create function public.admin_audit(p_before bigint default null) returns table (id bigint, at timestamptz, actor_name text, company text, table_name text, action text, fields text)
language plpgsql stable security definer set search_path = public, app, pg_temp as $$
begin perform app.require_admin();
  return query select a.id, a.at, a.actor_name, c.name, a.table_name, a.action, case when a.action = 'update' then (select string_agg(k, ', ') from jsonb_object_keys(a.changes) k) end
  from audit_log a left join companies c on c.id = a.importer_id where p_before is null or a.id < p_before order by a.id desc limit 100; end $$;

create function public.admin_usage() returns jsonb
language plpgsql stable security definer set search_path = public, app, pg_temp as $$
begin perform app.require_admin();
  return jsonb_build_object('companies', (select count(*) from companies), 'users', (select count(*) from profiles), 'active_users_30d', (select count(*) from auth.users where last_sign_in_at > now() - interval '30 days'),
    'containers', (select count(*) from containers), 'products', (select count(*) from products), 'documents', (select count(*) from documents), 'storage_bytes', (select coalesce(sum(size_bytes),0) from documents),
    'changes_7d', (select count(*) from audit_log where at > now() - interval '7 days')); end $$;

create function public.admin_update_settings(p_signups boolean, p_support_email text, p_announcement text) returns void
language plpgsql security definer set search_path = public, app, pg_temp as $$
begin perform app.require_admin();
  update platform_settings set signups_enabled = p_signups, support_email = coalesce(p_support_email,''), announcement = coalesce(p_announcement,'') where id; end $$;

create function public.admin_update_plan(p_code text, p_name text, p_users int, p_containers int, p_price numeric) returns void
language plpgsql security definer set search_path = public, app, pg_temp as $$
begin perform app.require_admin();
  update plans set name = p_name, max_users = p_users, max_active_containers = p_containers, price_usd_month = p_price where code = p_code; end $$;

------------------------------------------------------------------------------- storage

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types) values
  ('documents','documents', false, 15728640, array['application/pdf','image/jpeg','image/png','image/webp','text/csv','application/vnd.ms-excel','application/vnd.openxmlformats-officedocument.spreadsheetml.sheet','application/msword','application/vnd.openxmlformats-officedocument.wordprocessingml.document']),
  ('product-images','product-images', false, 5242880, array['image/jpeg','image/png','image/webp']);

-- Files are stored under the uploading company's id. A file is readable exactly when its database row is.
create policy "cargolink upload" on storage.objects for insert to authenticated
  with check (bucket_id in ('documents','product-images') and (storage.foldername(name))[1] = any((select app.my_ids('staff'))::text[]));
create policy "cargolink read documents" on storage.objects for select to authenticated
  using (bucket_id = 'documents' and (exists (select 1 from public.documents d where d.storage_path = name)));
create policy "cargolink read images" on storage.objects for select to authenticated
  using (bucket_id = 'product-images' and exists (select 1 from public.product_images i where name in (i.path, i.thumb_path)));
create policy "cargolink remove unlinked" on storage.objects for delete to authenticated
  using (bucket_id = 'product-images' and (storage.foldername(name))[1] = any((select app.my_ids('staff'))::text[]));

------------------------------------------------------------------------------- function grants

revoke execute on all functions in schema public, app from public, anon, authenticated;
-- Helpers that RLS policies and invoker functions evaluate as the caller.
grant execute on function app.my_ids(public.member_role), app.is_colleague(uuid), app.is_partner(uuid), app.partnered(uuid, uuid), app.sees_product(uuid),
  app.manages_container(uuid, public.member_role), app.sees_container(uuid), app.company_sees_container(uuid, uuid), app.is_agent_for(uuid, uuid), app.can_use_expense(uuid, public.member_role) to authenticated;
-- Every remaining function in public checks the caller itself.
grant execute on all functions in schema public to authenticated;
grant usage on schema app to service_role;
grant all on all tables in schema public to service_role;
grant all on all sequences in schema public to service_role;
grant execute on all functions in schema public, app to service_role;
grant all on app.platform_admins to service_role;
grant select on public.v_invoices, public.v_payments, public.v_supplier_balances, public.v_supplier_ledger, public.v_expenses, public.v_clearances to authenticated;
