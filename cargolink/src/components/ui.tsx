import { createContext, useCallback, useContext, useEffect, useRef, useState, type ButtonHTMLAttributes, type ReactNode } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { AlertTriangle, CheckCircle2, Image as ImageIcon, Loader2, X } from 'lucide-react'
import { useI18n } from '@/lib/i18n'
import { useImage } from '@/lib/files'
import { toneOf, type Tone } from '@/lib/labels'

export const cx = (...c: (string | false | null | undefined)[]) => c.filter(Boolean).join(' ')

const variants = {
  primary: 'bg-orange-dark text-white hover:bg-[#a33a05] disabled:bg-[#d9a78f]',
  navy: 'bg-navy text-white hover:bg-navy-2 disabled:bg-[#8796ab]',
  plain: 'bg-white text-navy border border-[#b9c5d4] hover:bg-tint disabled:text-mute',
  ghost: 'text-navy-3 hover:bg-tint',
  danger: 'bg-white text-bad border border-[#e3b4b4] hover:bg-badbg',
}
type BtnProps = ButtonHTMLAttributes<HTMLButtonElement> & { variant?: keyof typeof variants; small?: boolean; busy?: boolean }
const btn = (variant: keyof typeof variants, small?: boolean) => cx('inline-flex items-center justify-center gap-2 rounded-lg font-semibold whitespace-nowrap transition-colors', small ? 'min-h-9 px-3 text-sm' : 'min-h-11 md:min-h-10 px-4', variants[variant])
export function Button({ variant = 'plain', small, busy, className, children, ...p }: BtnProps) {
  return <button type="button" {...p} disabled={p.disabled || busy} className={cx(btn(variant, small), className)}>{busy && <Loader2 size={16} className="animate-spin" />}{children}</button>
}
export const LinkButton = ({ to, variant = 'plain', small, children }: { to: string; variant?: keyof typeof variants; small?: boolean; children: ReactNode }) => <Link to={to} className={btn(variant, small)}>{children}</Link>

const toneCls: Record<Tone, string> = { ok: 'bg-okbg text-ok', warn: 'bg-warnbg text-warn', bad: 'bg-badbg text-bad', info: 'bg-tint text-navy-2', mute: 'bg-[#e9edf2] text-[#44546a]', accent: 'bg-peach text-orange-dark' }
export function Badge({ code, tone, children }: { code?: string | null; tone?: Tone; children?: ReactNode }) {
  const { tl } = useI18n(); if (!code && !children) return null
  return <span className={cx('inline-block rounded px-2 py-0.5 text-[13px] font-medium max-md:text-left md:whitespace-nowrap', toneCls[tone ?? toneOf(code ?? '')])}>{children ?? tl(code)}</span>
}
export const Card = ({ title, action, children, className, pad = true }: { title?: ReactNode; action?: ReactNode; children: ReactNode; className?: string; pad?: boolean }) => (
  <section className={cx('bg-white border border-line rounded-xl min-w-0', className)}>
    {(title || action) && <header className="flex flex-wrap items-center justify-between gap-2 px-4 pt-3.5 pb-2"><h2 className="font-semibold text-[17px]">{title}</h2>{action}</header>}
    <div className={cx(pad && 'px-4 pb-4', pad && !title && 'pt-4')}>{children}</div>
  </section>
)
export const Page = ({ title, sub, actions, children }: { title: ReactNode; sub?: ReactNode; actions?: ReactNode; children: ReactNode }) => (
  <div className="space-y-4">
    <div className="flex flex-wrap items-end justify-between gap-3"><div className="min-w-0"><h1 className="text-2xl font-bold text-navy break-words">{title}</h1>{sub && <div className="text-mute mt-1 max-w-3xl">{sub}</div>}</div>{actions && <div className="flex flex-wrap gap-2">{actions}</div>}</div>
    {children}
  </div>
)
export const Empty = ({ title, children }: { title: string; children?: ReactNode }) => <div className="px-4 py-10 text-center"><p className="font-semibold">{title}</p>{children && <div className="text-mute mt-1 max-w-md mx-auto">{children}</div>}</div>
export const Note = ({ tone = 'info', children }: { tone?: Tone; children: ReactNode }) => <div className={cx('rounded-lg px-3.5 py-2.5 text-[14.5px]', toneCls[tone])}>{children}</div>
export const Loading = () => <div className="py-14 grid place-items-center text-mute" role="status" aria-label="Loading"><Loader2 className="animate-spin" /></div>
export function ErrorNote({ error, retry }: { error: unknown; retry?: () => void }) {
  const { t } = useI18n()
  return <Note tone="bad"><div className="flex flex-wrap items-center gap-3">{t((error as Error)?.message || 'Something went wrong.')}{retry && <Button small onClick={retry}>{t('Try again')}</Button>}</div></Note>
}
export const Facts = ({ items, cols = 3 }: { items: [string, ReactNode][]; cols?: 2 | 3 | 4 }) => (
  <dl className={cx('grid gap-x-6 gap-y-3 grid-cols-2', cols === 3 && 'md:grid-cols-3', cols === 4 && 'md:grid-cols-4')}>{items.map(([k, v]) => <div key={k} className="min-w-0"><dt className="text-[13px] text-mute">{k}</dt><dd className="font-medium break-words">{v || v === 0 ? v : '–'}</dd></div>)}</dl>
)
export const Stat = ({ label, value, sub, title, to }: { label: string; value: ReactNode; sub?: ReactNode; title?: string; to?: string }) => {
  const body = <><div className="text-[13.5px] text-mute">{label}</div><div className="text-[21px] font-semibold text-navy leading-tight mt-0.5" title={title}>{value}</div>{sub && <div className="text-[13px] text-mute mt-1">{sub}</div>}</>
  const cls = 'bg-white border border-line rounded-xl px-4 py-3 block min-w-0'
  return to ? <Link to={to} className={cx(cls, 'hover:border-navy-3')}>{body}</Link> : <div className={cls}>{body}</div>
}
export function Tabs({ tabs, param = 'tab' }: { tabs: { id: string; label: string; count?: number; body: () => ReactNode }[]; param?: string }) {
  const [sp, set] = useSearchParams(); const cur = tabs.find((x) => x.id === sp.get(param)) ?? tabs[0]!
  return <div className="space-y-4">
    <div role="tablist" className="flex gap-1 overflow-x-auto border-b border-line -mx-4 px-4 md:mx-0 md:px-0">
      {tabs.map((x) => <button key={x.id} role="tab" aria-selected={x === cur} onClick={() => set((p) => { p.set(param, x.id); return p }, { replace: true })}
        className={cx('min-h-11 px-3 -mb-px border-b-[3px] font-semibold whitespace-nowrap', x === cur ? 'border-orange text-navy' : 'border-transparent text-mute hover:text-navy')}>{x.label}{x.count ? <span className="ml-1.5 text-[13px] num font-medium">{x.count}</span> : null}</button>)}
    </div>
    <div role="tabpanel">{cur.body()}</div>
  </div>
}
export function Dialog({ open, onClose, title, children, wide }: { open: boolean; onClose: () => void; title: string; children: ReactNode; wide?: boolean }) {
  const ref = useRef<HTMLDialogElement>(null); const { t } = useI18n()
  useEffect(() => { const d = ref.current; if (open && d && !d.open) d.showModal(); if (!open && d?.open) d.close() }, [open])
  if (!open) return null
  return <dialog ref={ref} onCancel={(e) => { e.preventDefault(); onClose() }} className={cx('m-auto w-full rounded-xl p-0 text-ink bg-white max-md:max-w-none max-md:max-h-none max-md:h-dvh max-md:rounded-none', wide ? 'md:max-w-3xl' : 'md:max-w-xl')}>
    <div className="sticky top-0 z-10 bg-white border-b border-line flex items-center justify-between gap-3 pl-5 pr-3 py-2.5"><h2 className="text-lg font-bold">{title}</h2><button type="button" onClick={onClose} aria-label={t('Close')} className="size-11 grid place-items-center rounded-lg hover:bg-tint"><X size={20} /></button></div>
    <div className="p-5">{children}</div>
  </dialog>
}
export function Thumb({ path, size = 44, alt = '' }: { path?: string | null; size?: number; alt?: string }) {
  const url = useImage(path)
  return <span className="inline-grid place-items-center shrink-0 rounded bg-tint text-[#8fa3bd] overflow-hidden" style={{ width: size, height: size }}>{url ? <img src={url} alt={alt} loading="lazy" decoding="async" width={size} height={size} className="size-full object-cover" /> : <ImageIcon size={18} aria-hidden />}</span>
}

type Toast = { id: number; text: string; tone: 'ok' | 'bad' }
const ToastCtx = createContext<(text: string, tone?: 'ok' | 'bad') => void>(() => {})
export const useToast = () => useContext(ToastCtx)
export function ToastProvider({ children }: { children: ReactNode }) {
  const [list, set] = useState<Toast[]>([]); const { t } = useI18n(); const host = useRef<HTMLDivElement>(null)
  const push = useCallback((text: string, tone: 'ok' | 'bad' = 'ok') => { const id = Date.now() + Math.random(); set((l) => [...l.slice(-2), { id, text, tone }]); setTimeout(() => set((l) => l.filter((x) => x.id !== id)), tone === 'bad' ? 9000 : 4000) }, [])
  // The popover layer keeps messages above an open dialog.
  useEffect(() => { const h = host.current; if (!h) return; if (h.matches(':popover-open')) h.hidePopover(); if (list.length) h.showPopover() }, [list])
  return <ToastCtx.Provider value={push}>{children}
    <div ref={host} popover="manual" aria-live="polite" className="fixed inset-auto bottom-20 md:bottom-4 left-1/2 -translate-x-1/2 w-[min(94vw,460px)] bg-transparent p-0 m-0 space-y-2 overflow-visible">
      {list.map((x) => <div key={x.id} role={x.tone === 'bad' ? 'alert' : 'status'} className={cx('flex items-start gap-2.5 rounded-lg px-4 py-3 text-white shadow-lg', x.tone === 'bad' ? 'bg-bad' : 'bg-navy')}>
        {x.tone === 'bad' ? <AlertTriangle size={19} className="shrink-0 mt-px" /> : <CheckCircle2 size={19} className="shrink-0 mt-px" />}<span className="flex-1">{x.text}</span>
        <button onClick={() => set((l) => l.filter((y) => y.id !== x.id))} aria-label={t('Close')}><X size={18} /></button></div>)}
    </div></ToastCtx.Provider>
}
