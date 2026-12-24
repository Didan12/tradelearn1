import { useId, useState, type FormEvent, type ReactNode } from 'react'
import { useI18n } from '@/lib/i18n'
import { ACCEPT } from '@/lib/files'
import type { Row } from '@/lib/types'
import { Button, cx, Dialog, Note } from './ui'

export type Option = { value: string; label: string }
export type Field = {
  name: string; label: string; type?: 'text' | 'number' | 'date' | 'datetime-local' | 'email' | 'password' | 'textarea' | 'select' | 'checkbox' | 'phone' | 'file' | 'photos' | 'checks' | 'heading'
  required?: boolean; options?: Option[]; hint?: ReactNode; full?: boolean; min?: number; max?: number | string; step?: string; placeholder?: string; show?: (v: Row) => boolean; disabled?: boolean; pattern?: string; autoComplete?: string; minLength?: number
}
const DIAL = [{ v: '+256', n: 'UG +256' }, { v: '+86', n: 'CN +86' }]
const validPhone = (v: string) => /^\+(256\d{9}|86\d{10,11})$/.test(v)

export function Input({ f, value, set }: { f: Field; value: any; set: (v: any) => void }) { // eslint-disable-line
  const { t } = useI18n(); const id = useId()
  if (f.type === 'heading') return <h3 className="sm:col-span-2 font-semibold text-navy border-b border-line pb-1 mt-2">{f.label}</h3>
  const common = { id, required: f.required, disabled: f.disabled, className: 'field' }
  const label = <label htmlFor={id} className="block text-[14px] font-medium mb-1">{f.label}{f.required && <span className="text-bad" aria-hidden> *</span>}</label>
  const hint = f.hint && <div className="text-[13px] text-mute mt-1">{f.hint}</div>
  if (f.type === 'checkbox') return <div className="sm:col-span-2"><label className="flex items-start gap-2.5 min-h-9 pt-1.5"><input type="checkbox" checked={Boolean(value)} disabled={f.disabled} onChange={(e) => set(e.target.checked)} className="size-5 mt-0.5 accent-navy" /><span>{f.label}</span></label>{hint}</div>
  let el: ReactNode
  switch (f.type) {
    case 'textarea': el = <textarea {...common} rows={3} value={value ?? ''} placeholder={f.placeholder} onChange={(e) => set(e.target.value)} />; break
    case 'select': el = <select {...common} value={value ?? ''} onChange={(e) => set(e.target.value)}>{(!f.required || !value) && <option value="">{f.required ? t('Choose…') : '–'}</option>}{f.options?.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}</select>; break
    case 'checks': el = <fieldset className="space-y-1">{f.options?.map((o) => <label key={o.value} className="flex items-center gap-2.5 min-h-9"><input type="checkbox" className="size-5 accent-navy" checked={(value ?? []).includes(o.value)} onChange={(e) => set(e.target.checked ? [...(value ?? []), o.value] : (value ?? []).filter((x: string) => x !== o.value))} />{o.label}</label>)}</fieldset>; break
    case 'phone': {
      const v = String(value ?? ''), dial = v.startsWith('+86') ? '+86' : '+256', rest = v.replace(/^\+(256|86)/, '')
      el = <><div className="flex gap-2"><select aria-label={t('Country code')} className="field !w-28 shrink-0" value={dial} disabled={f.disabled} onChange={(e) => set(rest ? e.target.value + rest : e.target.value)}>{DIAL.map((d) => <option key={d.v} value={d.v}>{d.n}</option>)}</select>
        <input {...common} type="tel" inputMode="tel" value={rest} placeholder={dial === '+86' ? '138 0000 0000' : '7XX XXX XXX'} onChange={(e) => { const d = e.target.value.replace(/\D/g, '').replace(/^0+/, ''); set(d ? dial + d : dial === '+86' ? '+86' : '') }} /></div>
        {rest && !validPhone(v) && <div className="text-[13px] text-bad mt-1">{dial === '+86' ? t('Enter a Chinese number with 10 or 11 digits.') : t('Enter a Ugandan number with 9 digits after +256.')}</div>}</>; break
    }
    case 'file': el = <input {...common} type="file" accept={ACCEPT} className="field !py-1.5 file:mr-3 file:rounded file:border-0 file:bg-tint file:px-3 file:py-1.5 file:font-medium file:text-navy" onChange={(e) => set(e.target.files?.[0] ?? null)} />; break
    case 'photos': el = <input {...common} type="file" accept="image/jpeg,image/png,image/webp" multiple className="field !py-1.5 file:mr-3 file:rounded file:border-0 file:bg-tint file:px-3 file:py-1.5 file:font-medium file:text-navy" onChange={(e) => set([...(e.target.files ?? [])])} />; break
    case 'number': el = <input {...common} type="number" inputMode="decimal" step={f.step ?? 'any'} min={f.min} max={f.max} value={value ?? ''} placeholder={f.placeholder} onChange={(e) => set(e.target.value === '' ? null : Number(e.target.value))} />; break
    default: el = <input {...common} type={f.type ?? 'text'} max={f.max} pattern={f.pattern} minLength={f.minLength} autoComplete={f.autoComplete} value={value ?? ''} placeholder={f.placeholder} onChange={(e) => set(e.target.value)} />
  }
  return <div className={cx('min-w-0', (f.full || ['textarea', 'file', 'photos', 'checks'].includes(f.type ?? '')) && 'sm:col-span-2')}>{label}{el}{hint}</div>
}
/** Turns blanks into null and drops half-typed phone numbers so the API gets clean values. */
export function clean(fields: Field[], v: Row): Row {
  const o: Row = {}
  for (const f of fields) if (f.type !== 'heading' && (!f.show || f.show(v))) { const x = v[f.name]; o[f.name] = typeof x === 'string' ? (f.type === 'phone' && x.length < 5 ? null : x.trim() || null) : f.type === 'checkbox' ? Boolean(x) : x ?? null }
  return o
}
export function Form({ fields, initial, submit, onSubmit, note, extra, cancel }: { fields: Field[] | ((v: Row) => Field[]); initial?: Row; submit: string; onSubmit: (v: Row) => Promise<unknown>; note?: ReactNode; extra?: (v: Row, set: (patch: Row) => void) => ReactNode; cancel?: () => void }) {
  const { t } = useI18n()
  const [v, setV] = useState<Row>(initial ?? {}); const [busy, setBusy] = useState(false); const [err, setErr] = useState('')
  const list = (typeof fields === 'function' ? fields(v) : fields).filter((f) => !f.show || f.show(v))
  const go = async (e: FormEvent) => {
    e.preventDefault(); setErr('')
    const bad = list.find((f) => f.type === 'phone' && String(v[f.name] ?? '').length > 4 && !validPhone(v[f.name])); if (bad) return setErr(t('Check the phone number.'))
    setBusy(true)
    try { await onSubmit({ ...v, ...clean(list, v) }) } catch (x) { setErr(t((x as Error).message)) } finally { setBusy(false) }
  }
  return <form onSubmit={go} className="space-y-4">
    {note}
    <div className="grid sm:grid-cols-2 gap-x-4 gap-y-3.5">{list.map((f) => <Input key={f.name} f={f} value={v[f.name]} set={(x) => setV((p) => ({ ...p, [f.name]: x }))} />)}</div>
    {extra?.(v, (patch) => setV((p) => ({ ...p, ...patch })))}
    {err && <div role="alert"><Note tone="bad">{err}</Note></div>}
    <div className="flex flex-wrap gap-2 pt-1"><Button type="submit" variant="primary" busy={busy}>{submit}</Button>{cancel && <Button onClick={cancel}>{t('Cancel')}</Button>}</div>
  </form>
}
/** Closes after a successful submit, unless onSubmit returns false because it moved to another page. */
export function FormDialog({ open, onClose, title, wide, ...p }: { open: boolean; onClose: () => void; title: string; wide?: boolean } & Parameters<typeof Form>[0]) {
  return <Dialog open={open} onClose={onClose} title={title} wide={wide}><Form {...p} cancel={onClose} onSubmit={async (v) => { if ((await p.onSubmit(v)) !== false) onClose() }} /></Dialog>
}
