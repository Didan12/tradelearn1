import type { Currency } from './types'

const nf = (d: number) => new Intl.NumberFormat('en-US', { minimumFractionDigits: d, maximumFractionDigits: d })
const [n0, n2] = [nf(0), nf(2)]
export const num = (v: number | null | undefined, max = 2) => (v == null ? '–' : new Intl.NumberFormat('en-US', { maximumFractionDigits: max }).format(v))
/** Codes, not symbols: "$" and "¥" are ambiguous across these three markets. */
export const money = (v: number | null | undefined, c: string = 'UGX') => (v == null ? '–' : `${c} ${(c === 'UGX' ? n0 : n2).format(v)}`)
export const compact = (v: number, c: string = 'UGX') =>
  Math.abs(v) < 100000 ? money(v, c).replace(/\.00$/, '') : `${c} ${new Intl.NumberFormat('en-US', { notation: 'compact', maximumFractionDigits: 1 }).format(v)}`
export const natives = (o: Record<string, number> | null | undefined) => Object.entries(o ?? {}).map(([c, v]) => money(v, c)).join(' · ')
/** Adds money without floating-point drift. */
export const sum = (xs: (number | null | undefined)[]) => xs.reduce<number>((a, x) => a + Math.round((x ?? 0) * 10000), 0) / 10000

const locale = () => (document.documentElement.lang === 'zh' ? 'zh-CN' : 'en-GB')
export const date = (d: string | null | undefined) =>
  !d ? '–' : new Intl.DateTimeFormat(locale(), { day: 'numeric', month: 'short', year: 'numeric', timeZone: d.length > 10 ? 'Africa/Kampala' : 'UTC' }).format(new Date(d))
export const time = (d: string | Date, tz: 'Africa/Kampala' | 'Asia/Shanghai', withDate = false) =>
  new Intl.DateTimeFormat(locale(), { hour: '2-digit', minute: '2-digit', hour12: false, timeZone: tz, ...(withDate ? { day: 'numeric', month: 'short' } : {}) }).format(new Date(d))
export const today = () => new Date(Date.now() + 3 * 36e5).toISOString().slice(0, 10)
export const daysUntil = (d: string) => Math.round((Date.parse(d) - Date.parse(today())) / 864e5)
export const bytes = (n: number) => (n > 1e6 ? `${(n / 1048576).toFixed(1)} MB` : `${Math.ceil(n / 1024)} KB`)

/** ISO 6346 check digit. A mismatch is a warning, since typing errors are common and demo numbers are not real. */
export function containerCheck(no: string): boolean {
  if (!/^[A-Z]{4}\d{7}$/.test(no)) return false
  const val = (ch: string) => { if (/\d/.test(ch)) return +ch; const n = ch.charCodeAt(0) - 55; return n + Math.floor((n - 1) / 10) }
  const s = [...no.slice(0, 10)].reduce((a, ch, i) => a + val(ch) * 2 ** i, 0)
  return (s % 11) % 10 === +no[10]!
}
export const currencies: Currency[] = ['UGX', 'CNY', 'USD']
