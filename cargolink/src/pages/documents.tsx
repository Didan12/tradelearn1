import { useState } from 'react'
import { Link } from 'react-router-dom'
import { FileUp } from 'lucide-react'
import { useI18n } from '@/lib/i18n'
import { useCompany } from '@/lib/session'
import { useAct, useData, usePartners, useRows } from '@/lib/data'
import { ok, supabase } from '@/lib/supabase'
import { openDocument } from '@/lib/files'
import { bytes, date } from '@/lib/format'
import type { Row } from '@/lib/types'
import { Button, Card, Page } from '@/components/ui'
import type { Field } from '@/components/form'
import { Filter, Table } from '@/components/table'
import { docTypesFor, opts, UploadDialog } from '@/components/shared'
export default function Documents() {
  const { t, tl } = useI18n(), s = useCompany(), { act } = useAct(), [open, setOpen] = useState(false), [type, setType] = useState(''), [cont, setCont] = useState(''), suppliers = usePartners('supplier'), names = Object.fromEntries(suppliers.data.map((p) => [p.id, p.name])), trade = s.isImporter || s.isSupplier
  const q = useRows('documents', { select: '*, containers(container_number, shipment_ref), purchase_orders(po_number)', order: 'created_at' }), containers = useData<Row[]>(['containers'], async () => (await ok(supabase.from('containers').select('*').order('created_at', { ascending: false }).limit(500))) as Row[]), orders = useRows('purchase_orders', { enabled: trade }), label = (r: Row) => r.containers?.container_number ?? r.containers?.shipment_ref
  const extra: Field[] = [{ name: 'container_id', label: t('Container'), type: 'select', required: !trade, options: (containers.data ?? []).map((c) => ({ value: c.id, label: c.container_number ?? c.shipment_ref })) }, ...(trade ? [{ name: 'po_id', label: t('Purchase order'), type: 'select', options: (orders.data ?? []).map((o) => ({ value: o.id, label: o.po_number })) } as Field] : []), ...(s.isImporter ? [{ name: 'supplier_id', label: t('Supplier'), type: 'select', hint: t('The supplier will be able to see it, except customs papers.'), options: suppliers.data.map((p) => ({ value: p.id, label: p.name })) } as Field] : [])]
  return <Page title={t('Documents')} sub={t('Each file is visible only to the companies involved in that deal or shipment.')} actions={s.can('staff') && <Button variant="primary" onClick={() => setOpen(true)}><FileUp size={18} />{t('Upload document')}</Button>}>
    <Card pad={false}><Table rows={q.data?.filter((r) => (!type || r.doc_type === type) && (!cont || r.container_id === cont))} query={q} empty={t('No documents yet')} filters={<><Filter label={t('All types')} value={type} set={setType} options={opts(docTypesFor(s.type), tl)} /><Filter label={t('All containers')} value={cont} set={setCont} options={(containers.data ?? []).map((c) => ({ value: c.id, label: c.container_number ?? c.shipment_ref }))} /></>}
      cols={[{ key: 'title', label: t('Title'), main: true }, { key: 'doc_type', label: t('Type'), value: (r) => tl(r.doc_type), render: (r) => tl(r.doc_type) }, ...(s.isImporter ? [{ key: 'sup', label: t('Supplier'), value: (r: Row) => names[r.supplier_id], render: (r: Row) => names[r.supplier_id] ?? '–' }] : []), { key: 'cont', label: t('Container'), value: label, render: (r) => (r.container_id ? <Link className="underline text-navy-3" to={`/containers/${r.container_id}?tab=documents`}>{label(r)}</Link> : '–') }, ...(trade ? [{ key: 'po', label: t('Order'), value: (r: Row) => r.purchase_orders?.po_number, render: (r: Row) => (r.po_id && r.purchase_orders ? <Link className="underline text-navy-3" to={`/orders/${r.po_id}`}>{r.purchase_orders.po_number}</Link> : '–') }] : []), { key: 'created_at', label: t('Uploaded'), render: (r) => date(r.created_at) }, { key: 'size_bytes', label: t('Size'), right: true, render: (r) => bytes(r.size_bytes ?? 0) }, { key: 'dl', label: '', nosort: true, render: (r) => <Button small onClick={() => act(() => openDocument(r.storage_path, r.title))}>{t('Download')}</Button> }]} /></Card>
    <UploadDialog open={open} onClose={() => setOpen(false)} links={{}} extraFields={extra} /></Page>
}
