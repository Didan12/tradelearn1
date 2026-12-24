import { useMemo } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { Plus } from 'lucide-react'
import { useI18n } from '@/lib/i18n'
import { useCompany } from '@/lib/session'
import { useData, useManifest, usePartners } from '@/lib/data'
import { ok, rpc, supabase } from '@/lib/supabase'
import { containerCheck, date, daysUntil, num, sum } from '@/lib/format'
import { CAPACITY, CONTAINER_TYPES, ROUTES } from '@/lib/labels'
import type { Row } from '@/lib/types'
import { FormDialog, type Field } from '@/components/form'
import { opts, Rail, useRoutes } from '@/components/shared'
import { Table } from '@/components/table'
import { Button, Card, cx, Empty, ErrorNote, Loading, Page } from '@/components/ui'

export function containerFields(t: (s: string) => string, tl: (s: string) => string, v: Row, creating: boolean): Field[] {
  return [
    ...(creating ? [{ name: 'route_code', label: t('Route'), type: 'select', required: true, full: true, options: opts(ROUTES, tl) } as Field, { name: 'shipment_ref', label: t('Shipment reference'), hint: t('Leave blank to number it automatically.') } as Field] : []),
    { name: 'container_number', label: t('Container number'), placeholder: 'ABCD1234567', pattern: '[A-Za-z]{4} ?[0-9]{7}', hint: /^[A-Za-z]{4} ?\d{7}$/.test(v.container_number ?? '') && !containerCheck(v.container_number.replace(' ', '').toUpperCase()) ? <span className="text-warn font-medium">{t('The check digit does not match. Check the number for typing errors.')}</span> : undefined },
    { name: 'container_type', label: t('Type and size'), type: 'select', required: true, options: CONTAINER_TYPES.map((x) => ({ value: x, label: x })) }, { name: 'shipping_line', label: t('Shipping line') }, { name: 'vessel_name', label: t('Vessel') }, { name: 'voyage', label: t('Voyage') }, { name: 'bl_reference', label: t('Bill of lading reference') },
    { name: 'port_of_loading', label: t('Port of loading') }, { name: 'port_of_discharge', label: t('Port of discharge') }, { name: 'final_destination', label: t('Final destination') }, { name: 'etd', label: t('Estimated departure'), type: 'date' }, { name: 'eta', label: t('Estimated arrival'), type: 'date' }, { name: 'notes', label: t('Notes'), type: 'textarea' }]
}
export const FillGauge = ({ cbm, type }: { cbm: number; type: string }) => { const { t } = useI18n(), cap = CAPACITY[type]; if (!cap) return <span className="num">{num(cbm, 1)} CBM</span>; const p = cbm / cap
  return <div><div className="flex justify-between text-[14px]"><span className="num">{t('{a} of about {b} CBM', { a: num(cbm, 1), b: cap })}</span><b className={cx('num', p > 1 && 'text-bad')}>{Math.round(p * 100)}%</b></div><div className="h-2.5 rounded bg-tint mt-1 overflow-hidden"><div className={cx('h-full', p > 1 ? 'bg-bad' : 'bg-navy-3')} style={{ width: `${Math.min(100, p * 100)}%` }} /></div></div> }
export default function Containers() {
  const { t, tl } = useI18n(), s = useCompany(), nav = useNavigate(), [sp, setSp] = useSearchParams(), manifest = useManifest(), routes = useRoutes(), partners = usePartners(s.isImporter ? 'forwarder' : 'importer')
  const q = useData(['containers'], async () => (await ok(supabase.from('containers').select('*').order('created_at', { ascending: false }).limit(500))) as Row[])
  const load = useMemo(() => { const m = new Map<string, Row[]>(); for (const r of manifest.data ?? []) m.set(r.container_id, [...(m.get(r.container_id) ?? []), r]); return m }, [manifest.data])
  const create = (s.type === 'forwarder' || s.isImporter) && s.can('staff'), active = (q.data ?? []).filter((c) => c.current_milestone !== 'delivered'), done = (q.data ?? []).filter((c) => c.current_milestone === 'delivered')
  return <Page title={t('Containers')} actions={create && <Button variant="primary" onClick={() => setSp({ new: '1' })}><Plus size={18} />{t('Create container')}</Button>}>
    {q.error ? <ErrorNote error={q.error} retry={() => q.refetch()} /> : !q.data ? <Loading /> : !q.data.length ? <Card><Empty title={t('No containers yet')}>{create ? t('Create a container, add approved goods from any of the suppliers, then record each milestone.') : t('Containers appear here when your goods are loaded or a shipment is assigned to you.')}</Empty></Card> : <>
      {active.length > 0 && <div className="grid sm:grid-cols-2 xl:grid-cols-3 gap-4">{active.map((c) => { const items = load.get(c.id) ?? [], left = c.eta && !c.ata ? daysUntil(c.eta) : null
        return <Link key={c.id} to={`/containers/${c.id}`} className="bg-white border border-line rounded-xl overflow-hidden hover:border-navy-3 flex flex-col"><div className="corrugated bg-navy text-white px-4 py-3 flex justify-between gap-2"><div><div className="wide font-bold text-[18px] num">{c.container_number ?? c.shipment_ref}</div><div className="text-white/80 text-[14px]">{c.shipment_ref} · {c.container_type}</div></div><div className="text-right text-[14px]"><div className="text-white/80">{c.ata ? t('Arrived') : t('Estimated arrival')}</div><b>{date(c.ata ?? c.eta)}</b>{left !== null && <div className={left < 0 ? 'text-[#ffc9a6]' : 'text-white/80'}>{left < 0 ? t('{n} days late', { n: -left }) : left === 0 ? t('today') : t('in {n} days', { n: left })}</div>}</div></div>
          <div className="p-4 space-y-3 flex-1 flex flex-col"><div><Rail route={c.route_code} current={c.current_milestone} steps={routes.data} /><div className="font-medium mt-1.5">{c.current_milestone ? tl(c.current_milestone) : t('Not started')}</div></div><FillGauge cbm={sum(items.map((i) => i.cbm))} type={c.container_type} />
            <div className="text-[14px] text-mute mt-auto">{t('{n} products from {s} suppliers', { n: items.length, s: new Set(items.map((i) => i.supplier_id)).size })} · {t('{n} cartons', { n: num(sum(items.map((i) => i.cartons)), 0) })}</div></div></Link> })}</div>}
      {done.length > 0 && <Card title={t('Delivered')} pad={false}><Table search={done.length > 8} rows={done} onRow={(r) => nav(`/containers/${r.id}`)} empty="" cols={[{ key: 'label', label: t('Container'), main: true, value: (r) => r.container_number ?? r.shipment_ref, render: (r) => r.container_number ?? r.shipment_ref }, { key: 'shipment_ref', label: t('Shipment') }, { key: 'atd', label: t('Departed'), render: (r) => date(r.atd) }, { key: 'ata', label: t('Arrived'), render: (r) => date(r.ata) }, { key: 'final_destination', label: t('Destination') }]} /></Card>}</>}
    <FormDialog wide key={`${partners.active.length}`} open={sp.get('new') === '1' && create} onClose={() => setSp({})} title={t('Create container')} submit={t('Create container')} initial={{ container_type: '40HC', route_code: 'mombasa_port', port_of_discharge: 'Mombasa, Kenya', final_destination: 'Kampala, Uganda', importers: partners.active.length === 1 ? [partners.active[0]!.id] : [] }}
      fields={(v) => [s.isImporter ? { name: 'forwarder_id', label: t('Freight forwarder'), type: 'select', full: true, options: partners.active.map((p) => ({ value: p.id, label: p.name })) } : { name: 'importers', label: t('Importers sharing this container'), type: 'checks', options: partners.active.map((p) => ({ value: p.id, label: p.name })), hint: t('Each importer sees only its own goods.') }, ...containerFields(t, tl, v, true)]}
      onSubmit={async (v) => { const { importers, ...p } = v; const id = await rpc<string>('create_container', { p_company: s.cid, p_importers: s.isImporter ? [s.cid] : importers ?? [], p: Object.fromEntries(Object.entries(p).filter(([, x]) => x != null && x !== '')) }); nav(`/containers/${id}?tab=manifest`); return false }} />
  </Page>
}
