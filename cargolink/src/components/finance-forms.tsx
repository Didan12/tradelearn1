import { useI18n } from '@/lib/i18n'
import { useCompany } from '@/lib/session'
import { useAct, usePartners, useRates, useRows } from '@/lib/data'
import { ok, rpc, supabase } from '@/lib/supabase'
import { uploadDocument } from '@/lib/files'
import { money, num, sum, today } from '@/lib/format'
import { METHODS } from '@/lib/labels'
import type { Row } from '@/lib/types'
import { FormDialog, type Field } from './form'
import { DemoWarning, opts } from './shared'

const CUR = ['CNY', 'USD', 'UGX'].map((x) => ({ value: x, label: x }))
export function InvoiceForm({ open, onClose, preset }: { open: boolean; onClose: () => void; preset?: Row }) {
  const { t } = useI18n(), s = useCompany(), { act } = useAct(), partners = usePartners(s.isImporter ? 'supplier' : 'importer'), orders = useRows('purchase_orders', { order: 'created_at', enabled: open }), other = s.isImporter ? 'supplier_id' : 'importer_id'
  if (partners.isPending) return null
  return <FormDialog open={open} onClose={onClose} title={t('Add supplier invoice')} submit={t('Save invoice')} initial={{ currency: 'CNY', issue_date: today(), other: partners.active.length === 1 ? partners.active[0]!.id : '', ...preset }} fields={(v) => [
    { name: 'other', label: s.isImporter ? t('Supplier') : t('Customer'), type: 'select', required: true, disabled: Boolean(preset?.other), options: partners.active.map((p) => ({ value: p.id, label: p.name })) },
    { name: 'po_id', label: t('Purchase order'), type: 'select', disabled: Boolean(preset?.po_id), options: (orders.data ?? []).filter((o) => o[other] === v.other && o.currency === v.currency).map((o) => ({ value: o.id, label: o.po_number })) },
    { name: 'invoice_number', label: t('Invoice number'), required: true }, { name: 'currency', label: t('Currency'), type: 'select', required: true, disabled: Boolean(preset?.currency), options: CUR }, { name: 'amount', label: t('Total invoice amount'), type: 'number', required: true, min: 0.01, step: '0.01' },
    { name: 'issue_date', label: t('Invoice date'), type: 'date', required: true }, { name: 'due_date', label: t('Due date'), type: 'date' }, { name: 'notes', label: t('Notes'), type: 'textarea' }, { name: 'file', label: t('Invoice file'), type: 'file' }]}
    onSubmit={async (v) => { const importer_id = s.isImporter ? s.cid : v.other, supplier_id = s.isImporter ? v.other : s.cid
      const i = (await ok(supabase.from('invoices').insert({ importer_id, supplier_id, po_id: v.po_id, invoice_number: v.invoice_number, currency: v.currency, amount: v.amount, issue_date: v.issue_date, due_date: v.due_date, notes: v.notes }).select('id').single())) as Row
      await act(async () => { if (v.file) await uploadDocument(s.cid, v.file, { doc_type: 'commercial_invoice', importer_id, supplier_id, invoice_id: i.id, po_id: v.po_id }) }, 'Invoice saved.') }} />
}
export function PaymentForm({ open, onClose, preset }: { open: boolean; onClose: () => void; preset?: Row }) {
  const { t, tl } = useI18n(), s = useCompany(), { act } = useAct(), partners = usePartners(s.isImporter ? 'supplier' : 'importer'), rates = useRates(), invoices = useRows('v_invoices', { order: 'issue_date', asc: true, enabled: open }), other = s.isImporter ? 'supplier_id' : 'importer_id'
  if (partners.isPending || !invoices.data) return null
  const due = (v: Row) => (invoices.data ?? []).filter((i) => i[other] === v.other && ['approved', 'disputed'].includes(i.status) && i.outstanding - i.paid_pending - i.paid_disputed > 0)
  const left = (i: Row) => sum([i.outstanding, -i.paid_pending, -i.paid_disputed])
  return <FormDialog wide open={open} onClose={onClose} title={s.isImporter ? t('Record a payment to a supplier') : t('Record a payment you received')} submit={t('Save payment')} note={<DemoWarning />} initial={{ currency: 'CNY', paid_on: today(), method: 'bank_transfer', other: partners.active.length === 1 ? partners.active[0]!.id : '', alloc: {}, ...preset }} fields={(v): Field[] => [
    { name: 'other', label: s.isImporter ? t('Supplier') : t('Customer'), type: 'select', required: true, options: partners.data.map((p) => ({ value: p.id, label: p.name })) }, { name: 'type', label: t('Payment type'), type: 'select', required: true, options: opts(['deposit', 'advance', 'partial', 'final'], tl) },
    { name: 'currency', label: t('Currency paid'), type: 'select', required: true, options: CUR }, { name: 'amount', label: t('Amount'), type: 'number', required: true, min: 0.01, step: '0.01' }, { name: 'paid_on', label: t('Payment date'), type: 'date', required: true, max: today() }, { name: 'method', label: t('Payment method'), type: 'select', required: true, options: opts(METHODS, tl) },
    { name: 'reference', label: t('Transaction reference') }, { name: 'fx', label: t('Rate used by the bank (UGX per {cur})', { cur: v.currency }), type: 'number', min: 0.000001, show: (x) => s.isImporter && x.currency !== 'UGX', placeholder: String(rates.latest[v.currency] ?? ''), hint: t('Leave blank to use your configured rate for that date.') },
    { name: 'file', label: t('Receipt or bank confirmation'), type: 'file' }, { name: 'notes', label: t('Notes'), type: 'textarea' }]}
    extra={(v, set) => { const list = due(v), used = sum(Object.values(v.alloc as Record<string, number>)); return <fieldset className="border border-line rounded-lg p-3"><legend className="px-1 font-semibold">{t('Which invoices does this pay?')}</legend>
      {!v.other ? <p className="text-mute">{t('Choose a company first.')}</p> : !list.length ? <p className="text-mute">{t('No approved invoices are waiting for payment. The money will be kept as credit.')}</p> : <ul className="space-y-2.5">{list.map((i) => <li key={i.id} className="flex flex-wrap items-center justify-between gap-2"><label htmlFor={i.id} className="min-w-0"><b>{i.invoice_number}</b> <span className="text-mute">{t('{amount} left to pay', { amount: money(left(i), i.currency) })}</span></label>
        <span className="flex items-center gap-2"><input id={i.id} type="number" min={0} step="0.01" className="field !w-36 text-right" value={v.alloc[i.id] ?? ''} onChange={(e) => set({ alloc: { ...v.alloc, [i.id]: e.target.value === '' ? null : Number(e.target.value) } })} /><span className="text-mute w-9">{v.currency}</span>{i.currency === v.currency && <button type="button" className="text-navy-3 underline min-h-9" onClick={() => set({ alloc: { ...v.alloc, [i.id]: Math.max(0, Math.min(left(i), sum([v.amount ?? 0, -used, v.alloc[i.id] ?? 0]))) } })}>{t('Fill')}</button>}</span></li>)}</ul>}
      {v.amount > 0 && <p className="mt-3 text-[14.5px]">{t('Not allocated')}: <b className="num">{money(sum([v.amount, -used]), v.currency)}</b> <span className="text-mute">{t('This stays as supplier credit once confirmed.')}</span></p>}
      {list.some((i) => i.currency !== v.currency && v.alloc[i.id]) && <p className="text-[14px] text-mute mt-1">{t('Invoices in another currency are converted with the rates stored for the payment date.')}</p>}</fieldset> }}
    onSubmit={async (v) => { const importer = s.isImporter ? s.cid : v.other, supplier = s.isImporter ? v.other : s.cid, allowed = new Set(due(v).map((i) => i.id))
      const id = await rpc<string>('record_payment', { p_company: s.cid, p_importer: importer, p_supplier: supplier, p_type: v.type, p_currency: v.currency, p_amount: v.amount, p_method: v.method, p_paid_on: v.paid_on, p_reference: v.reference, p_notes: v.notes, p_fx: v.currency === 'UGX' ? null : v.fx ?? null, p_allocations: Object.entries(v.alloc).filter(([k, x]) => Number(x) > 0 && allowed.has(k)).map(([invoice_id, amount]) => ({ invoice_id, amount })) })
      await act(async () => { if (v.file) await uploadDocument(s.cid, v.file, { doc_type: 'supplier_receipt', importer_id: importer, supplier_id: supplier, payment_id: id }) }, 'Payment recorded. It is waiting for confirmation.') }} />
}
export const rateNote = (r: Row) => (r.currency === 'UGX' ? '' : `1 ${r.currency} = ${num(r.fx_rate_ugx, 4)} UGX`)
