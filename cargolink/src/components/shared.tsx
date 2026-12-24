/** Pieces used by several pages: documents, conversations, review buttons, progress rail. */
import { useState, type ReactNode } from 'react'
import { Download, FileUp, Trash2 } from 'lucide-react'
import { useI18n } from '@/lib/i18n'
import { useCompany } from '@/lib/session'
import { useAct, useData, usePartners, useRows } from '@/lib/data'
import { ok, rpc, supabase } from '@/lib/supabase'
import { openDocument, uploadDocument } from '@/lib/files'
import { bytes, date, time } from '@/lib/format'
import { DOC_TYPES, TOPICS } from '@/lib/labels'
import type { Row } from '@/lib/types'
import { Badge, Button, cx, Empty, ErrorNote, Loading, Note } from './ui'
import { FormDialog, type Field } from './form'

export const opts = (codes: string[], tl: (c: string) => string) => codes.map((value) => ({ value, label: tl(value) }))
const HIDDEN: Record<string, string[]> = { supplier: ['customs_declaration', 'tax_receipt', 'customs_release', 'freight_invoice', 'insurance_certificate'], forwarder: ['customs_release', 'supplier_receipt', 'proforma_invoice'], agent: ['proforma_invoice', 'supplier_receipt'], importer: [] }
export const docTypesFor = (type: string) => DOC_TYPES.filter((d) => !HIDDEN[type]!.includes(d))

export function UploadDialog({ open, onClose, links, types, importers, extraFields = [], onDone }: { open: boolean; onClose: () => void; links: Row; types?: string[]; importers?: { id: string; name: string }[]; extraFields?: Field[]; onDone?: (doc: { id: string }, v: Row) => Promise<unknown> }) {
  const { t, tl } = useI18n(), s = useCompany(), { act } = useAct(), partners = usePartners()
  const choices = importers ?? partners.data.map((p) => ({ id: p.id, name: p.name })), ask = !s.isImporter && !links.importer_id && choices.length > 1
  const list = types ?? docTypesFor(s.type)
  return <FormDialog open={open} onClose={onClose} title={t('Upload document')} submit={t('Upload')} initial={{ doc_type: list.length === 1 ? list[0] : '', importer_id: links.importer_id ?? (s.isImporter ? s.cid : choices[0]?.id) }}
    fields={[{ name: 'doc_type', label: t('Document type'), type: 'select', required: true, options: opts(list, tl) }, { name: 'title', label: t('Title'), hint: t('Leave blank to use the file name.') }, { name: 'importer_id', label: t('Importer'), type: 'select', required: true, options: choices.map((c) => ({ value: c.id, label: c.name })), show: () => ask, full: true }, ...extraFields,
      { name: 'file', label: t('File'), type: 'file', required: true, hint: t('PDF, photo, Word or Excel, up to 15 MB.') }]}
    onSubmit={async (v) => { const row: Row = { ...links, doc_type: v.doc_type, importer_id: v.importer_id }; if (v.title) row.title = v.title; for (const f of extraFields) if (['container_id', 'po_id', 'supplier_id', 'invoice_id'].includes(f.name) && v[f.name]) row[f.name] = v[f.name]
      const d = await uploadDocument(s.cid, v.file, row); if (onDone) await onDone(d, v); await act(async () => {}, 'Document uploaded.') }} />
}
export function DocumentList({ docs, showLink }: { docs: Row[]; showLink?: (d: Row) => ReactNode }) {
  const { t, tl } = useI18n(), s = useCompany(), { act, busy } = useAct()
  if (!docs.length) return <Empty title={t('No documents yet')} />
  return <ul className="divide-y divide-line">{docs.map((d) => <li key={d.id} className="py-2.5 flex flex-wrap items-center gap-x-4 gap-y-1"><div className="min-w-0 flex-1 basis-52"><div className="font-medium break-words">{d.title}</div><div className="text-[13.5px] text-mute">{tl(d.doc_type)} · {date(d.created_at)} · {bytes(d.size_bytes ?? 0)}{showLink && <> · {showLink(d)}</>}</div></div>
    <div className="flex gap-1"><Button small onClick={() => act(() => openDocument(d.storage_path, d.title))} aria-label={`${t('Download')}: ${d.title}`}><Download size={15} />{t('Download')}</Button>{d.uploaded_by_company === s.cid && s.can('staff') && <Button small variant="ghost" disabled={busy} aria-label={`${t('Remove')}: ${d.title}`} onClick={() => confirm(t('Remove this document?')) && act(() => rpc('archive_document', { p_id: d.id }), 'Document removed.')}><Trash2 size={15} /></Button>}</div></li>)}</ul>
}
export function Documents({ filter, links, types, importers }: { filter: Record<string, string>; links: Row; types?: string[]; importers?: { id: string; name: string }[] }) {
  const { t } = useI18n(), s = useCompany(), [open, setOpen] = useState(false), q = useRows('documents', { eq: filter, order: 'created_at' })
  return <div>{s.can('staff') && <div className="mb-1"><Button small onClick={() => setOpen(true)}><FileUp size={16} />{t('Upload document')}</Button></div>}
    {q.error ? <ErrorNote error={q.error} retry={() => q.refetch()} /> : !q.data ? <Loading /> : <DocumentList docs={q.data} />}
    <UploadDialog open={open} onClose={() => setOpen(false)} links={links} types={types} importers={importers} /></div>
}

/** Conversation between one importer and one partner, optionally about a single record. */
export function Thread({ importer, partner, link = {}, topics = TOPICS }: { importer: string; partner: string; link?: Record<string, string>; topics?: string[] }) {
  const { t, tl, locale } = useI18n(), s = useCompany(), { act, busy } = useAct()
  const [body, setBody] = useState(''), [tr, setTr] = useState(''), [topic, setTopic] = useState('general'), [more, setMore] = useState(false)
  const q = useData(['comments', importer, partner, link], async () => { let x = supabase.from('comments').select('*').eq('importer_id', importer).eq('partner_id', partner).order('created_at').limit(300); for (const [k, v] of Object.entries(link)) x = x.eq(k, v); return (await ok(x)) as Row[] })
  const send = async () => { if (!body.trim()) return; if (await act(() => ok(supabase.from('comments').insert({ importer_id: importer, partner_id: partner, author_company_id: s.cid, body: body.trim(), body_lang: /[\u4e00-\u9fff]/.test(body) ? 'zh' : locale === 'lg' ? 'lg' : 'en', translation: tr.trim() || null, translation_source: tr.trim() ? 'human' : null, topic, ...link })), 'Message sent.')) { setBody(''); setTr(''); setMore(false) } }
  if (q.error) return <ErrorNote error={q.error} retry={() => q.refetch()} />
  if (!q.data) return <Loading />
  return <div className="space-y-4">{!q.data.length && <p className="text-mute">{t('No messages yet.')}</p>}
    <ul className="space-y-3">{q.data.map((m) => { const mine = m.author_company_id === s.cid; return <li key={m.id} className={cx('max-w-[85%] md:max-w-[70%] w-fit rounded-xl px-3.5 py-2.5', mine ? 'ml-auto bg-tint' : 'bg-[#f0f2f5]')}>
      <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[13px] text-mute"><b className="text-ink">{m.author_name}</b><span>{date(m.created_at)}, {time(m.created_at, 'Africa/Kampala')}</span>{m.topic !== 'general' && <Badge tone={m.topic === 'missing_damaged' ? 'bad' : 'info'}>{tl(m.topic)}</Badge>}</div>
      <p className="whitespace-pre-wrap break-words mt-1" lang={m.body_lang}>{m.body}</p>
      {m.translation && <div className="mt-1.5 border-t border-[#c9d3df] pt-1.5"><p className="whitespace-pre-wrap break-words text-[14.5px]">{m.translation}</p><p className="text-[13px] text-mute">{m.translation_source === 'machine' ? t('Machine translation. It may contain mistakes.') : t('Translated by the sender')}</p></div>}</li> })}</ul>
    {s.can('staff') && <form onSubmit={(e) => { e.preventDefault(); void send() }} className="space-y-2 border-t border-line pt-3"><label className="sr-only" htmlFor="msg">{t('Message')}</label><textarea id="msg" className="field" rows={2} maxLength={4000} value={body} onChange={(e) => setBody(e.target.value)} placeholder={t('Write a message in English or Chinese')} />
      {more && <><label className="block text-[14px] font-medium" htmlFor="tr">{t('Your translation')}</label><textarea id="tr" className="field" rows={2} maxLength={4000} value={tr} onChange={(e) => setTr(e.target.value)} /></>}
      <div className="flex flex-wrap gap-2"><Button type="submit" variant="primary" busy={busy} disabled={!body.trim()}>{t('Send')}</Button><select aria-label={t('Topic')} className="field !w-auto" value={topic} onChange={(e) => setTopic(e.target.value)}>{topics.map((x) => <option key={x} value={x}>{tl(x)}</option>)}</select>{!more && <Button variant="ghost" onClick={() => setMore(true)}>{t('Add a translation')}</Button>}</div></form>}</div>
}

/** Approve, ask for changes or reject, always with a reason for the last two. */
export function Review({ onDecide, decisions = ['approved', 'changes_requested', 'rejected'] }: { onDecide: (d: string, note: string | null) => Promise<unknown>; decisions?: string[] }) {
  const { t } = useI18n(), { act, busy } = useAct(), [ask, setAsk] = useState<string | null>(null)
  const label: Record<string, string> = { approved: t('Approve'), changes_requested: t('Request changes'), rejected: t('Reject'), confirmed: t('Confirm payment'), disputed: t('Dispute'), void: t('Cancel record'), cancelled: t('Cancel order') }
  return <><div className="flex flex-wrap gap-2">{decisions.map((d, i) => <Button key={d} busy={busy && i === 0} variant={i === 0 && !['void', 'cancelled'].includes(d) ? 'primary' : ['rejected', 'void', 'cancelled', 'disputed'].includes(d) ? 'danger' : 'plain'} onClick={() => (['approved', 'confirmed'].includes(d) ? act(() => onDecide(d, null), 'Saved.') : setAsk(d))}>{label[d]}</Button>)}</div>
    <FormDialog open={Boolean(ask)} onClose={() => setAsk(null)} title={ask ? label[ask]! : ''} submit={ask ? label[ask]! : ''} fields={[{ name: 'note', label: t('Reason'), type: 'textarea', required: true }]} onSubmit={async (v) => { await onDecide(ask!, v.note); await act(async () => {}, 'Saved.') }} /></>
}

export type RouteStep = { route_code: string; position: number; milestone: string }
export const useRoutes = () => useData<RouteStep[]>(['routes'], async () => (await ok(supabase.from('route_milestones').select('*').order('position'))) as RouteStep[])
/** One cell per milestone on this container's own route. */
export function Rail({ route, current, steps }: { route: string; current: string | null; steps: RouteStep[] | undefined }) {
  const { t, tl } = useI18n(), list = (steps ?? []).filter((x) => x.route_code === route), at = list.findIndex((x) => x.milestone === current)
  return <div><div className="flex gap-[3px]" role="img" aria-label={t('{n} of {total} milestones confirmed', { n: at + 1, total: list.length })}>{list.map((m, i) => <span key={m.milestone} title={tl(m.milestone)} className={cx('h-3 flex-1 rounded-[2px]', i < at ? 'bg-navy-3' : i === at ? 'bg-orange' : 'bg-[#dfe6ef]')} />)}</div></div>
}
export const DemoWarning = () => { const { t } = useI18n(); return <Note tone="warn">{t('A receipt is not proof that money arrived. The other company must confirm the payment before it counts.')}</Note> }
