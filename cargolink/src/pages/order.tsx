import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { Plus } from 'lucide-react'
import { useI18n } from '@/lib/i18n'
import { useCompany } from '@/lib/session'
import { useAct, useData, useRows } from '@/lib/data'
import { ok, rpc, supabase } from '@/lib/supabase'
import { date, money, num, sum } from '@/lib/format'
import type { Row } from '@/lib/types'
import { Badge, Button, Card, ErrorNote, Facts, Loading, Note, Page } from '@/components/ui'
import { Table } from '@/components/table'
import { ProductForm } from '@/components/product-form'
import { Documents, Review, Thread } from '@/components/shared'
import { InvoiceForm } from '@/components/finance-forms'
import { ProductName } from './products'

export default function Order() {
  const { id } = useParams(), { t } = useI18n(), s = useCompany(), nav = useNavigate(), { act, busy } = useAct(), [add, setAdd] = useState(false), [inv, setInv] = useState(false)
  const q = useData<Row>(['order', id], async () => (await ok(supabase.from('purchase_orders').select('*, importer:companies!importer_id(name), supplier:companies!supplier_id(name), products(*, product_images(thumb_path))').eq('id', id!).single())) as Row), invoices = useRows('v_invoices', { eq: { po_id: id! } })
  if (q.error) return <ErrorNote error={q.error} retry={() => q.refetch()} />
  if (!q.data) return <Loading />
  const o = q.data, items: Row[] = o.products, live = items.filter((p) => p.status !== 'rejected'), total = sum(live.map((p) => p.total_price)), mine = s.cid === o.supplier_id, imp = s.cid === o.importer_id, billed = sum((invoices.data ?? []).filter((i) => !['void', 'rejected'].includes(i.status)).map((i) => i.amount)), open = !['rejected', 'cancelled'].includes(o.status)
  return <Page title={o.po_number} sub={`${o.supplier?.name ?? ''} → ${o.importer?.name ?? ''}`} actions={<>
    {mine && s.can('staff') && ['draft', 'changes_requested'].includes(o.status) && <Button variant="primary" busy={busy} disabled={!live.length} onClick={() => act(() => rpc('submit_order', { p_id: o.id }), 'Sent for approval.')}>{t('Send order for approval')}</Button>}
    {imp && s.can('manager') && o.status === 'submitted' && <Review onDecide={(d, n) => rpc('review_order', { p_id: o.id, p_decision: d, p_note: n })} />}
    {imp && s.can('manager') && ['draft', 'approved', 'changes_requested'].includes(o.status) && <Review decisions={['cancelled']} onDecide={(d, n) => rpc('review_order', { p_id: o.id, p_decision: d, p_note: n })} />}</>}>
    {o.review_note && <Note tone="warn"><b>{t('Reviewer note')}:</b> {o.review_note}</Note>}
    {imp && o.status === 'draft' && <Note>{t('The supplier adds products to this order and sends it to you for approval.')}</Note>}
    <Card title={t('Order details')} action={<Badge code={o.status} />}><Facts cols={4} items={[[t('Order date'), date(o.order_date)], [t('Expected dispatch'), date(o.expected_dispatch_date)], [t('Order total'), money(total, o.currency)], [t('Invoiced'), money(billed, o.currency)], [t('Cartons'), num(sum(live.map((p) => p.cartons)), 0)], [t('Volume'), `${num(sum(live.map((p) => p.total_cbm)), 2)} CBM`], [t('Gross weight'), `${num(sum(live.map((p) => p.total_gross_kg)), 0)} kg`], [t('Notes'), o.notes]]} /></Card>
    {billed > total && total > 0 && <Note tone="warn">{t('Invoices for this order add up to more than the order total.')}</Note>}
    <Card title={t('Products')} pad={false} action={mine && open && s.can('staff') && <Button small variant="primary" onClick={() => setAdd(true)}><Plus size={16} />{t('Add product')}</Button>}><Table search={items.length > 8} rows={items} onRow={(r) => nav(`/products/${r.id}`)} empty={t('No products in this order yet')} cols={[{ key: 'name_en', label: t('Product'), main: true, render: (r) => <ProductName p={r} /> }, { key: 'quantity_ordered', label: t('Quantity'), right: true, render: (r) => num(r.quantity_ordered, 0) }, { key: 'quantity_packed', label: t('Packed'), right: true, render: (r) => num(r.quantity_packed, 0) }, { key: 'quantity_dispatched', label: t('Dispatched'), right: true, render: (r) => num(r.quantity_dispatched, 0) }, { key: 'unit_price', label: t('Unit price'), right: true, render: (r) => money(r.unit_price, r.currency) }, { key: 'total_price', label: t('Total'), right: true, render: (r) => money(r.total_price, r.currency) }, { key: 'status', label: t('Status'), render: (r) => <Badge code={r.status} /> }]} /></Card>
    <Card title={t('Invoices')} action={open && s.can('staff') && <Button small onClick={() => setInv(true)}><Plus size={16} />{t('Add invoice')}</Button>}>{!invoices.data?.length ? <p className="text-mute">{t('No invoices for this order yet.')}</p> : <ul className="divide-y divide-line">{invoices.data.map((i) => <li key={i.id} className="py-2.5 flex flex-wrap items-center justify-between gap-2"><Link to="/finance" className="font-semibold text-navy-2 underline">{i.invoice_number}</Link><span className="num">{money(i.amount, i.currency)}</span><span className="num text-mute">{t('{amount} outstanding', { amount: money(i.outstanding, i.currency) })}</span><Badge code={i.status === 'submitted' ? 'submitted' : i.payment_status} /></li>)}</ul>}</Card>
    <div className="grid lg:grid-cols-2 gap-4 items-start"><Card title={t('Documents')}><Documents filter={{ po_id: o.id }} links={{ po_id: o.id, importer_id: o.importer_id, supplier_id: o.supplier_id }} /></Card><Card title={t('Messages about this order')}><Thread importer={o.importer_id} partner={o.supplier_id} link={{ po_id: o.id }} /></Card></div>
    {add && <ProductForm open onClose={(pid) => { setAdd(false); if (pid) void q.refetch() }} preset={{ importer_id: o.importer_id, po_id: o.id, currency: o.currency }} />}
    {inv && <InvoiceForm open onClose={() => setInv(false)} preset={{ other: imp ? o.supplier_id : o.importer_id, po_id: o.id, currency: o.currency, amount: Math.max(0, sum([total, -billed])) || null }} />}
  </Page>
}
