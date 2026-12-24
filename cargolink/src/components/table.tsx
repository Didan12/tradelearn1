import { useMemo, useState, type ReactNode } from 'react'
import { ArrowDown, ArrowUp, Download, Search } from 'lucide-react'
import { useI18n } from '@/lib/i18n'
import type { ExportDoc } from '@/lib/export'
import type { Row } from '@/lib/types'
import { useAct } from '@/lib/data'
import { Button, cx, Empty, ErrorNote, Loading } from './ui'

export type Col = { key: string; label: string; render?: (r: Row) => ReactNode; value?: (r: Row) => string | number | null | undefined; right?: boolean; main?: boolean; nosort?: boolean; hideCard?: boolean }
type Props = { cols: Col[]; rows: Row[] | undefined; query?: { isPending: boolean; error: unknown; refetch: () => void }; onRow?: (r: Row) => void; search?: boolean; filters?: ReactNode; empty: string; emptyHint?: ReactNode; rowKey?: string; foot?: ReactNode[]; actions?: ReactNode }

/** One table for the whole app: search, sort and paging on desktop, stacked cards on phones. */
export function Table({ cols, rows, query, onRow, search = true, filters, empty, emptyHint, rowKey = 'id', foot, actions }: Props) {
  const { t } = useI18n()
  const [q, setQ] = useState(''), [sort, setSort] = useState<{ key: string; asc: boolean } | null>(null), [shown, setShown] = useState(50)
  const get = (c: Col, r: Row) => (c.value ? c.value(r) : r[c.key])
  const list = useMemo(() => {
    let l = rows ?? []
    const words = q.toLowerCase().split(/\s+/).filter(Boolean)
    if (words.length) l = l.filter((r) => { const s = [...cols.map((c) => get(c, r)), r.name_zh, r.sku].join(' ').toLowerCase(); return words.every((w) => s.includes(w)) })
    const c = sort && cols.find((x) => x.key === sort.key)
    if (c) l = [...l].sort((a, b) => { const x = get(c, a) ?? '', y = get(c, b) ?? ''; return (typeof x === 'number' && typeof y === 'number' ? x - y : String(x).localeCompare(String(y))) * (sort!.asc ? 1 : -1) })
    return l
  }, [rows, q, sort, cols]) // eslint-disable-line
  if (query?.error) return <div className="p-4"><ErrorNote error={query.error} retry={query.refetch} /></div>
  if (!rows) return <Loading />
  const main = cols.find((c) => c.main) ?? cols[0]!, page = list.slice(0, shown), cell = (c: Col, r: Row) => { const x = c.render ? c.render(r) : (r[c.key] ?? '–'); return typeof x === 'string' && x.length <= 16 ? <span className="whitespace-nowrap">{x}</span> : x }
  return <div>
    {(search || filters || actions) && <div className="flex flex-wrap gap-2 p-3 border-b border-line">
      {search && <label className="relative flex-1 min-w-44 max-w-sm"><span className="sr-only">{t('Search')}</span><Search size={17} className="absolute left-3 top-1/2 -translate-y-1/2 text-mute" /><input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder={t('Search')} className="field !pl-9" /></label>}
      {filters}{actions && <div className="ml-auto flex flex-wrap gap-2">{actions}</div>}</div>}
    {!list.length ? <Empty title={rows.length ? t('Nothing matches your search.') : empty}>{!rows.length && emptyHint}</Empty> : <>
      <div className="hidden md:block overflow-x-auto"><table className="w-full text-[14.5px]">
        <thead><tr className="bg-[#f7f9fc] text-left text-[13px] text-mute">{cols.map((c) => <th key={c.key} scope="col" aria-sort={sort?.key === c.key ? (sort.asc ? 'ascending' : 'descending') : undefined} className={cx('font-medium px-3 py-2 border-b border-line whitespace-nowrap', c.right && 'text-right')}>
          {c.nosort || !c.label ? c.label : <button className="inline-flex items-center gap-1 hover:text-navy" onClick={() => setSort((s) => ({ key: c.key, asc: s?.key === c.key ? !s.asc : true }))}>{c.label}{sort?.key === c.key && (sort.asc ? <ArrowUp size={13} /> : <ArrowDown size={13} />)}</button>}</th>)}</tr></thead>
        <tbody>{page.map((r) => <tr key={r[rowKey]} onClick={onRow && ((e) => { if (!(e.target as HTMLElement).closest('a,button,input,select')) onRow(r) })} className={cx('border-b border-line last:border-0', onRow && 'cursor-pointer hover:bg-[#f7f9fc]')}>{cols.map((c) => <td key={c.key} className={cx('px-3 py-2.5 align-middle', c.right && 'text-right num whitespace-nowrap')}>
          {c === main && onRow ? <button className="text-left font-semibold text-navy-2 hover:underline" onClick={() => onRow(r)}>{cell(c, r)}</button> : cell(c, r)}</td>)}</tr>)}</tbody>
        {foot && <tfoot><tr className="bg-tint font-semibold">{foot.map((x, i) => <td key={i} className={cx('px-3 py-2.5', cols[i]?.right && 'text-right num whitespace-nowrap')}>{x}</td>)}</tr></tfoot>}
      </table></div>
      <ul className="md:hidden divide-y divide-line">{page.map((r) => <li key={r[rowKey]} className="p-4">
        {onRow ? <button className="text-left font-semibold text-navy-2 w-full min-h-9" onClick={() => onRow(r)}>{cell(main, r)}</button> : <div className="font-semibold">{cell(main, r)}</div>}
        <dl className="mt-2 grid grid-cols-[minmax(0,auto)_minmax(0,1fr)] gap-x-4 gap-y-1.5 text-[14.5px]">{cols.filter((c) => c !== main && !c.hideCard).map((c) => c.label ? <div key={c.key} className="contents"><dt className="text-mute">{c.label}</dt><dd className="text-right num break-words">{cell(c, r)}</dd></div> : <div key={c.key} className="col-span-2 mt-1">{cell(c, r)}</div>)}</dl></li>)}
        {foot && <li className="p-4 bg-tint"><dl className="grid grid-cols-2 gap-1.5 font-semibold">{foot.map((x, i) => x != null && x !== '' && cols[i] && <div key={i} className="contents"><dt>{i ? cols[i]!.label : ''}</dt><dd className="text-right num">{x}</dd></div>)}</dl></li>}</ul>
      {list.length > shown && <div className="p-3 text-center"><Button small onClick={() => setShown((n) => n + 100)}>{t('Show more')} ({list.length - shown})</Button></div>}</>}
  </div>
}
export function ExportButtons({ doc, csv = true }: { doc: () => ExportDoc; csv?: boolean }) {
  const { act, busy } = useAct(); const { t } = useI18n()
  const run = (kind: 'pdf' | 'xlsx' | 'csv') => act(async () => { const m = await import('@/lib/export'); if (kind === 'pdf') await m.toPDF(doc()); else if (kind === 'xlsx') await m.toExcel(doc()); else m.toCSV(doc()) })
  return <div className="flex gap-1.5" role="group" aria-label={t('Download')}><Button small busy={busy} onClick={() => run('pdf')}>{!busy && <Download size={15} />}PDF</Button><Button small disabled={busy} onClick={() => run('xlsx')}>Excel</Button>{csv && <Button small disabled={busy} onClick={() => run('csv')}>CSV</Button>}</div>
}
export const Filter = ({ label, value, set, options }: { label: string; value: string; set: (v: string) => void; options: { value: string; label: string }[] }) =>
  <select aria-label={label} value={value} onChange={(e) => set(e.target.value)} className="field sm:!w-auto max-w-full max-md:flex-1 min-w-0"><option value="">{label}</option>{options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}</select>
