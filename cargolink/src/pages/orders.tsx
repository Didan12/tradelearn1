import { useMemo } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { Plus } from 'lucide-react'
import { useI18n } from '@/lib/i18n'
import { useCompany } from '@/lib/session'
import { usePartners, useRows } from '@/lib/data'
import { ok, supabase } from '@/lib/supabase'
import { date, money, sum, today } from '@/lib/format'
import type { Row } from '@/lib/types'
import { Badge, Button, Card, Page } from '@/components/ui'
import { Table } from '@/components/table'
import { FormDialog } from '@/components/form'

export default function Orders() {
  const { t, tl } = useI18n(), s = useCompany(), nav = useNavigate(), [sp, setSp] = useSearchParams(), partners = usePartners(s.isImporter ? 'supplier' : 'importer'), other = s.isImporter ? 'supplier_id' : 'importer_id'
  const q = useRows('purchase_orders', { select: '*, products(total_price, status)', order: 'created_at' }), names = useMemo(() => Object.fromEntries(partners.data.map((p) => [p.id, p.name])), [partners.data])
  const total = (r: Row) => sum(r.products.filter((p: Row) => p.status !== 'rejected').map((p: Row) => p.total_price))
  return <Page title={t('Purchase orders')} actions={s.can('staff') && <Button variant="primary" onClick={() => setSp({ new: '1' })}><Plus size={18} />{t('New purchase order')}</Button>}>
    <Card pad={false}><Table rows={q.data} query={q} onRow={(r) => nav(`/orders/${r.id}`)} empty={t('No purchase orders yet')} emptyHint={t('Create an order, then the supplier adds products and sends it for approval.')} cols={[{ key: 'po_number', label: t('Order'), main: true }, { key: 'who', label: s.isImporter ? t('Supplier') : t('Customer'), value: (r) => names[r[other]], render: (r) => names[r[other]] ?? '–' }, { key: 'order_date', label: t('Order date'), render: (r) => date(r.order_date) }, { key: 'expected_dispatch_date', label: t('Expected dispatch'), render: (r) => date(r.expected_dispatch_date) }, { key: 'n', label: t('Products'), right: true, value: (r) => r.products.length, render: (r) => r.products.length }, { key: 'total', label: t('Total'), right: true, value: total, render: (r) => money(total(r), r.currency) }, { key: 'status', label: t('Status'), value: (r) => tl(r.status), render: (r) => <Badge code={r.status} /> }]} /></Card>
    <FormDialog key={partners.active.length} open={sp.get('new') === '1'} onClose={() => setSp({})} title={t('New purchase order')} submit={t('Create order')} initial={{ currency: 'CNY', order_date: today(), other: partners.active.length === 1 ? partners.active[0]!.id : '' }} fields={[{ name: 'other', label: s.isImporter ? t('Supplier') : t('Customer'), type: 'select', required: true, options: partners.active.map((p) => ({ value: p.id, label: p.name })), hint: !partners.active.length && t('Add a partner first on the Partners page.') }, { name: 'currency', label: t('Currency'), type: 'select', required: true, options: ['CNY', 'USD', 'UGX'].map((x) => ({ value: x, label: x })) }, { name: 'po_number', label: t('Order number'), hint: t('Leave blank to number it automatically.') }, { name: 'order_date', label: t('Order date'), type: 'date', required: true }, { name: 'expected_dispatch_date', label: t('Expected dispatch date'), type: 'date' }, { name: 'notes', label: t('Notes'), type: 'textarea' }]}
      onSubmit={async (v) => { const o = (await ok(supabase.from('purchase_orders').insert({ importer_id: s.isImporter ? s.cid : v.other, supplier_id: s.isImporter ? v.other : s.cid, currency: v.currency, po_number: v.po_number ?? '', order_date: v.order_date, expected_dispatch_date: v.expected_dispatch_date, notes: v.notes }).select('id').single())) as Row; nav(`/orders/${o.id}`); return false }} />
  </Page>
}
