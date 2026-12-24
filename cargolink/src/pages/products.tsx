import { useMemo, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { Plus } from 'lucide-react'
import { useI18n } from '@/lib/i18n'
import { useCompany } from '@/lib/session'
import { usePartners, useRows } from '@/lib/data'
import { money, num } from '@/lib/format'
import type { Row } from '@/lib/types'
import { Badge, Button, Card, Page, Thumb } from '@/components/ui'
import { Filter, Table, type Col } from '@/components/table'
import { ProductForm } from '@/components/product-form'
import { opts } from '@/components/shared'

export const thumbOf = (p: Row): string | undefined => p.product_images?.[0]?.thumb_path
export const ProductName = ({ p, thumb, size }: { p: Row; thumb?: string | null; size?: number }) => <span className="flex items-center gap-3 min-w-0"><Thumb path={thumb ?? thumbOf(p)} size={size} /><span className="min-w-0"><span className="block break-words">{p.name_en}</span>{p.name_zh && <span className="block text-[13.5px] text-mute font-normal" lang="zh">{p.name_zh}</span>}</span></span>
export default function Products() {
  const { t, tl } = useI18n(), s = useCompany(), nav = useNavigate(), [sp, setSp] = useSearchParams(), partners = usePartners(s.isImporter ? 'supplier' : 'importer')
  const [status, setStatus] = useState(''), [who, setWho] = useState(''), other = s.isImporter ? 'supplier_id' : 'importer_id'
  const q = useRows('products', { select: '*, product_images(thumb_path), purchase_orders(po_number)', order: 'created_at' }), names = useMemo(() => Object.fromEntries(partners.data.map((p) => [p.id, p.name])), [partners.data])
  const rows = q.data?.filter((r) => (!status || r.status === status) && (!who || r[other] === who))
  const cols: Col[] = [{ key: 'name_en', label: t('Product'), main: true, render: (r) => <ProductName p={r} />, value: (r) => `${r.name_en} ${r.name_zh ?? ''}` }, { key: 'who', label: s.isImporter ? t('Supplier') : t('Customer'), value: (r) => names[r[other]], render: (r) => names[r[other]] ?? '–' }, { key: 'po', label: t('Order'), value: (r) => r.purchase_orders?.po_number, render: (r) => r.purchase_orders?.po_number ?? '–' },
    { key: 'quantity_ordered', label: t('Quantity'), right: true, render: (r) => num(r.quantity_ordered, 0) }, { key: 'unit_price', label: t('Unit price'), right: true, render: (r) => money(r.unit_price, r.currency) }, { key: 'total_price', label: t('Total'), right: true, render: (r) => money(r.total_price, r.currency) },
    { key: 'total_cbm', label: 'CBM', right: true, render: (r) => num(r.total_cbm, 2) }, { key: 'status', label: t('Status'), value: (r) => tl(r.status), render: (r) => <Badge code={r.status} /> }]
  const adding = sp.get('new') === '1' && s.isSupplier
  return <Page title={t('Products')} actions={s.isSupplier && s.can('staff') && <Button variant="primary" onClick={() => setSp({ new: '1' })}><Plus size={18} />{t('Add product')}</Button>}>
    <Card pad={false}><Table cols={cols} rows={rows} query={q} onRow={(r) => nav(`/products/${r.id}`)} empty={t('No products yet')} emptyHint={s.isImporter ? t('Products appear here when your suppliers add them to an order.') : t('Add your first product with a photo, price and carton details.')}
      filters={<><Filter label={t('All statuses')} value={status} set={setStatus} options={opts(['draft', 'submitted', 'approved', 'changes_requested', 'rejected'], tl)} />{partners.data.length > 1 && <Filter label={s.isImporter ? t('All suppliers') : t('All customers')} value={who} set={setWho} options={partners.data.map((p) => ({ value: p.id, label: p.name }))} />}</>} /></Card>
    <ProductForm open={adding} onClose={(id) => (id ? nav(`/products/${id}`) : setSp({}))} />
  </Page>
}
