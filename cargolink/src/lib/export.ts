/** Table exports. Libraries and the Chinese-capable PDF font load only when someone exports. */
export type ExportCol = { label: string; value: (r: any) => string | number | null | undefined; num?: boolean; money?: boolean; width?: number } // eslint-disable-line
export type ExportDoc = { file: string; title: string; subtitle?: string; notes?: string[]; columns: ExportCol[]; rows: unknown[]; totals?: (string | number | null)[] }

function save(blob: Blob, name: string) {
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 10000)
}
const show = (v: unknown, c: ExportCol) => (v == null || v === '' ? '' : typeof v === 'number' ? v.toLocaleString('en-US', c.money ? { minimumFractionDigits: 2, maximumFractionDigits: 2 } : { maximumFractionDigits: 3 }) : String(v))

export function toCSV(d: ExportDoc) {
  // A leading =, +, - or @ would run as a formula when the file is opened in a spreadsheet.
  const cell = (v: unknown) => { let s = v == null ? '' : String(v); if (typeof v === 'string' && /^[=+\-@\t\r]/.test(s)) s = `'${s}`; return /[",\n]/.test(s) ? `"${s.replaceAll('"', '""')}"` : s }
  const lines = [d.columns.map((c) => cell(c.label)), ...d.rows.map((r) => d.columns.map((c) => cell(c.value(r)))), ...(d.totals ? [d.totals.map(cell)] : [])]
  save(new Blob(['\ufeff' + lines.map((l) => l.join(',')).join('\r\n')], { type: 'text/csv;charset=utf-8' }), `${d.file}.csv`)
}
export async function toExcel(d: ExportDoc) {
  const { default: write } = await import('write-excel-file/browser')
  const head = d.columns.map((c) => ({ value: c.label, fontWeight: 'bold' as const, backgroundColor: '#0B2545', textColor: '#FFFFFF', wrap: true }))
  const cell = (v: unknown, c: ExportCol, bold = false) => (v == null || v === '' ? null : typeof v === 'number' ? { value: v, type: Number, format: c.money ? '#,##0.00' : '#,##0.###', ...(bold ? { fontWeight: 'bold' as const } : {}) } : { value: String(v), type: String, ...(bold ? { fontWeight: 'bold' as const } : {}) })
  const data = [[{ value: d.title, fontWeight: 'bold' as const, fontSize: 14 }], ...[d.subtitle, ...(d.notes ?? [])].filter(Boolean).map((x) => [{ value: x as string, type: String }]), [],
    head, ...d.rows.map((r) => d.columns.map((c) => cell(c.value(r), c))), ...(d.totals ? [d.totals.map((v, i) => cell(v, d.columns[i]!, true))] : [])]
  await write(data as never, { columns: d.columns.map((c) => ({ width: c.width ?? (c.num || c.money ? 15 : 26) })) } as never).toFile(`${d.file}.xlsx`)
}
let font: Promise<string> | null = null
const loadFont = () => (font ??= fetch('/noto-sans-sc-subset.ttf').then((r) => { if (!r.ok) throw new Error('No connection. Check your internet and try again.'); return r.arrayBuffer() }).then((b) => {
  const u = new Uint8Array(b); let s = ''; for (let i = 0; i < u.length; i += 32768) s += String.fromCharCode(...u.subarray(i, i + 32768)); return btoa(s)
}).catch((e) => { font = null; throw e }))
export async function toPDF(d: ExportDoc) {
  const [{ jsPDF }, { default: autoTable }, data] = await Promise.all([import('jspdf'), import('jspdf-autotable'), loadFont()])
  const doc = new jsPDF({ orientation: d.columns.length > 6 ? 'landscape' : 'portrait', format: 'a4' }), w = doc.internal.pageSize.getWidth(), h = doc.internal.pageSize.getHeight()
  doc.addFileToVFS('noto.ttf', data); doc.addFont('noto.ttf', 'Noto', 'normal'); doc.setFont('Noto')
  doc.setFillColor('#0b2545').rect(0, 0, w, 20, 'F').setFillColor('#e8590c').rect(0, 20, w, 1.2, 'F')
  doc.setTextColor('#ffffff').setFontSize(14).text(d.title, 12, 13); doc.setFontSize(9).text('CargoLink Uganda', w - 12, 13, { align: 'right' })
  const lines = [d.subtitle, ...(d.notes ?? [])].filter(Boolean) as string[]
  doc.setTextColor('#13233a').setFontSize(9); const wrapped = doc.splitTextToSize(lines.join('\n'), w - 24) as string[]; if (lines.length) doc.text(wrapped, 12, 28)
  autoTable(doc, {
    startY: 28 + wrapped.length * 4.2, margin: { left: 12, right: 12, bottom: 14 }, head: [d.columns.map((c) => c.label)], body: d.rows.map((r) => d.columns.map((c) => show(c.value(r), c))),
    foot: d.totals ? [d.totals.map((v, i) => show(v, d.columns[i]!))] : undefined, showFoot: 'lastPage',
    styles: { font: 'Noto', fontStyle: 'normal', fontSize: d.columns.length > 10 ? 6.5 : 8, cellPadding: 1.6, lineColor: '#dbe2eb', lineWidth: 0.1, textColor: '#13233a' },
    headStyles: { fillColor: '#143766', textColor: '#ffffff', fontStyle: 'normal' }, footStyles: { fillColor: '#e6eef8', textColor: '#13233a', fontStyle: 'normal' }, alternateRowStyles: { fillColor: '#f7f9fc' },
    columnStyles: Object.fromEntries(d.columns.map((c, i) => [i, { halign: c.num || c.money ? 'right' : 'left' }])),
    didParseCell: (x) => { const c = d.columns[x.column.index]; if (c && (c.num || c.money)) x.cell.styles.halign = 'right' },
  })
  const n = doc.getNumberOfPages()
  for (let i = 1; i <= n; i++) { doc.setPage(i).setFontSize(8).setTextColor('#56667c').text(`${new Date().toISOString().slice(0, 10)}   ${i} / ${n}`, w - 12, h - 6, { align: 'right' }) }
  doc.save(`${d.file}.pdf`)
}
