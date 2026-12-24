import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useMemo, useState } from 'react'
import { ok, rpc, supabase } from './supabase'
import { useCompany } from './session'
import { useToast } from '@/components/ui'
import { useI18n } from './i18n'
import type { Row } from './types'

export const useData = <T = Row[]>(key: unknown[], fn: () => Promise<T>, enabled = true) => {
  const { cid } = useCompany()
  return useQuery({ queryKey: [cid, ...key], queryFn: fn, enabled })
}
/** Lists rows of a table or view that belong to the company currently in use. */
export function useRows(table: string, o: { select?: string; order?: string; asc?: boolean; eq?: Record<string, string>; enabled?: boolean } = {}) {
  const { cid, type } = useCompany()
  return useData([table, o], async () => {
    let q = supabase.from(table).select(o.select ?? '*').limit(1000)
    if (type === 'importer') q = q.eq('importer_id', cid)
    if (type === 'supplier' && !['v_expenses', 'v_clearances', 'documents'].includes(table)) q = q.eq(table === 'comments' ? 'partner_id' : 'supplier_id', cid)
    for (const [k, v] of Object.entries(o.eq ?? {})) q = q.eq(k, v)
    if (o.order) q = q.order(o.order, { ascending: o.asc ?? false })
    return (await ok(q)) as unknown as Row[]
  }, o.enabled ?? true)
}
export type Partner = { id: string; partnership: string; type: string; name: string; name_zh: string | null; status: string; phone: string | null; email: string | null; city: string | null }
/** The companies on the other side of this company's partnerships. */
export function usePartners(kind?: string) {
  const { cid, isImporter } = useCompany()
  const q = useData(['partners'], async () => {
    const rows = (await ok(supabase.from('partnerships').select('*, importer:companies!importer_id(*), partner:companies!partner_id(*)').eq(isImporter ? 'importer_id' : 'partner_id', cid))) as Row[]
    return rows.filter((r) => r.importer && r.partner).map((r): Partner => { const c = isImporter ? r.partner : r.importer; return { id: c.id, partnership: r.id, type: isImporter ? r.partner_type : 'importer', name: c.name, name_zh: c.name_zh, status: r.status, phone: c.phone, email: c.email, city: c.city } })
  })
  const data = useMemo(() => (q.data ?? []).filter((p) => !kind || p.type === kind), [q.data, kind])
  return { ...q, data, active: data.filter((p) => p.status === 'active') }
}
export function useManifest(container?: string, enabled = true) {
  return useData<Row[]>(['manifest', container ?? null], () => rpc<Row[]>('manifest', { p_container: container ?? null }), enabled)
}
/** Latest configured rates, used only for showing totals in another currency. */
export function useRates() {
  const { isImporter, cid } = useCompany()
  const q = useData(['exchange_rates'], async () => (await ok(supabase.from('exchange_rates').select('*').eq('importer_id', cid).order('effective_date', { ascending: false }).order('created_at', { ascending: false }))) as Row[], isImporter)
  const latest = useMemo(() => { const now = new Date(Date.now() + 3 * 36e5).toISOString().slice(0, 10); const m: Record<string, number> = { UGX: 1 }; for (const r of q.data ?? []) if (r.effective_date <= now) m[r.currency] ??= r.rate_to_ugx; return m }, [q.data])
  return { ...q, latest }
}
/** Runs a change, reports the outcome and refreshes everything on screen. */
export function useAct() {
  const qc = useQueryClient(), toast = useToast(), { t } = useI18n()
  const [busy, setBusy] = useState(false)
  const act = async (fn: () => Promise<unknown>, done?: string): Promise<boolean> => {
    setBusy(true)
    try { await fn(); if (done) toast(t(done)); void qc.invalidateQueries(); return true }
    catch (e) { toast(t((e as Error).message), 'bad'); return false }
    finally { setBusy(false) }
  }
  return { act, busy }
}
