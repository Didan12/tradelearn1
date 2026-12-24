import { useState } from 'react'
import { useI18n } from '@/lib/i18n'
import { compact, money } from '@/lib/format'
import { cx } from './ui'

/** Validated in this order for colour-vision separation; amber relies on the visible labels and table. */
export const SERIES = { paid: '#1f5fa8', pending: '#f2a600', due: '#e8590c' }
export const Legend = ({ items }: { items: [string, string][] }) => <div className="flex flex-wrap gap-x-4 gap-y-1 text-[13.5px] text-mute">{items.map(([c, l]) => <span key={l} className="inline-flex items-center gap-1.5"><i className="size-3 rounded-[3px]" style={{ background: c }} />{l}</span>)}</div>

/** Paid, unconfirmed and outstanding as parts of each supplier's invoiced total. */
export function BalanceBars({ rows }: { rows: { name: string; currency: string; paid: number; pending: number; outstanding: number }[] }) {
  const { t } = useI18n()
  return <div className="space-y-4">
    <Legend items={[[SERIES.paid, t('Paid, confirmed')], [SERIES.pending, t('Paid, not confirmed')], [SERIES.due, t('Still owed')]]} />
    {rows.map((r) => {
      const waiting = Math.min(r.pending, r.outstanding), due = r.outstanding - waiting, total = r.paid + r.outstanding || 1
      const parts: [string, number, string][] = [[SERIES.paid, r.paid, t('Paid, confirmed')], [SERIES.pending, waiting, t('Paid, not confirmed')], [SERIES.due, due, t('Still owed')]]
      return <div key={r.name + r.currency}><div className="flex flex-wrap justify-between gap-x-3 text-[14.5px]"><span className="font-medium">{r.name}</span><span className="num">{t('{amount} outstanding', { amount: money(r.outstanding, r.currency) })}</span></div>
        <div className="flex gap-0.5 h-3.5 mt-1.5">{parts.filter((p) => p[1] > 0).map(([c, v, l]) => <span key={l} tabIndex={0} title={`${l}: ${money(v, r.currency)}`} aria-label={`${l}: ${money(v, r.currency)}`} className="rounded-[3px] min-w-1" style={{ background: c, width: `${(v / total) * 100}%` }} />)}</div></div>
    })}
  </div>
}
export function MonthColumns({ rows, conv, cur }: { rows: { month: string; payments_ugx: number; expenses_ugx: number }[]; conv: (v: number) => number; cur: string }) {
  const { t } = useI18n(); const [hover, setHover] = useState<number | null>(null), [table, setTable] = useState(false)
  const data = rows.slice(-8).map((r) => ({ m: r.month, a: conv(r.payments_ugx), b: conv(r.expenses_ugx) }))
  const max = Math.max(1, ...data.flatMap((d) => [d.a, d.b])), pow = 10 ** Math.floor(Math.log10(max)), top = [1, 2, 2.5, 5, 10].map((k) => k * pow).find((x) => x >= max)!
  const W = 560, H = 200, L = 52, B = 24, band = (W - L) / data.length, y = (v: number) => (H - B) * (1 - v / top) + 6, bw = Math.min(24, band / 3)
  const bar = (x: number, v: number) => { const h = H - B + 6 - y(v), r = Math.min(4, h); return h <= 0 ? '' : `M${x} ${H - B + 6}v${-(h - r)}q0 ${-r} ${r} ${-r}h${bw - 2 * r}q${r} 0 ${r} ${r}v${h - r}z` }
  return <div><div className="flex flex-wrap justify-between gap-2 mb-2"><Legend items={[[SERIES.paid, t('Supplier payments')], [SERIES.due, t('Import expenses')]]} /><button className="text-[13.5px] text-navy-3 underline" onClick={() => setTable(!table)}>{table ? t('Show chart') : t('Show table')}</button></div>
    {table ? <table className="w-full text-[14.5px]"><thead><tr className="text-left text-mute text-[13px]"><th className="py-1 font-medium">{t('Month')}</th><th className="text-right font-medium">{t('Supplier payments')}</th><th className="text-right font-medium">{t('Import expenses')}</th></tr></thead><tbody>{data.map((d) => <tr key={d.m} className="border-t border-line"><td className="py-1.5">{d.m}</td><td className="text-right num">{money(d.a, cur)}</td><td className="text-right num">{money(d.b, cur)}</td></tr>)}</tbody></table>
      : <div className="relative"><svg viewBox={`0 0 ${W} ${H + 8}`} className="w-full" role="img" aria-label={t('Supplier payments and import expenses by month')} onMouseLeave={() => setHover(null)}>
        {[0, 0.5, 1].map((k) => <g key={k}><line x1={L} x2={W} y1={y(top * k)} y2={y(top * k)} stroke={k ? '#e4e9f0' : '#b9c5d4'} /><text x={L - 6} y={y(top * k) + 4} textAnchor="end" fontSize="11" fill="#56667c">{k ? compact(top * k, '').trim() : 0}</text></g>)}
        {data.map((d, i) => { const x = L + band * i + band / 2; return <g key={d.m} onMouseEnter={() => setHover(i)} onFocus={() => setHover(i)} onBlur={() => setHover(null)} tabIndex={0} aria-label={`${d.m}: ${money(d.a, cur)}, ${money(d.b, cur)}`}><rect x={x - band / 2} y={0} width={band} height={H - B + 6} fill={hover === i ? '#f3f6fa' : 'transparent'} /><path d={bar(x - bw - 1, d.a)} fill={SERIES.paid} /><path d={bar(x + 1, d.b)} fill={SERIES.due} /><text x={x} y={H} textAnchor="middle" fontSize="11.5" fill="#56667c">{d.m}</text></g> })}
      </svg>{hover !== null && data[hover] && <div className={cx('absolute top-0 pointer-events-none bg-navy text-white rounded-lg px-3 py-2 text-[13px]', hover > data.length / 2 - 1 ? 'left-14' : 'right-2')}><b>{data[hover]!.m}</b><div className="num">{t('Supplier payments')}: {money(data[hover]!.a, cur)}</div><div className="num">{t('Import expenses')}: {money(data[hover]!.b, cur)}</div></div>}</div>}
  </div>
}
