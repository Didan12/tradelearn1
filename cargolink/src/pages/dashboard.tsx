import { useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useI18n } from '@/lib/i18n'
import { useCompany } from '@/lib/session'
import { useData, useManifest, usePartners, useRates, useRows } from '@/lib/data'
import { rpc } from '@/lib/supabase'
import { compact, currencies, date, daysUntil, money, natives, num } from '@/lib/format'
import type { Row } from '@/lib/types'
import { BalanceBars, MonthColumns } from '@/components/chart'
import { Filter } from '@/components/table'
import { Rail, useRoutes } from '@/components/shared'
import { InvitesForMe } from './onboarding'
import { Badge, Button, Card, Empty, ErrorNote, LinkButton, Loading, Page, Stat, cx } from '@/components/ui'

export default function Dashboard() {
  const { t, tl } = useI18n(), s = useCompany(), nav = useNavigate(), routes = useRoutes(), rates = useRates()
  const [f, setF] = useState<Record<string, string>>({}), [show, setShow] = useState('UGX'), set = (k: string) => (v: string) => setF((p) => ({ ...p, [k]: v }))
  const partners = usePartners(), manifest = useManifest()
  const containers = useMemo(() => [...new Map((manifest.data ?? []).map((m) => [m.container_id, m.container_label])).entries()].map(([value, label]) => ({ value, label })), [manifest.data])
  const suppliers = useMemo(() => s.isImporter ? partners.data.filter((p) => p.type === 'supplier').map((p) => ({ value: p.id, label: p.name })) : [], [partners.data, s.isImporter])
  const q = useData<Row>(['dashboard', f], () => rpc<Row>('dashboard', { p_company: s.cid, p_supplier: f.supplier || null, p_container: f.container || null, p_from: f.from || null, p_to: f.to || null, p_currency: f.currency || null }))
  const d = q.data, rate = rates.latest[show] ?? 0, conv = (v: number) => (show === 'UGX' ? v : rate ? v / rate : 0), big = (v: number) => compact(conv(v), show), full = (v: number) => money(conv(v), show)
  const setup = s.isImporter && rates.data && !rates.data.length
  const filtered = Object.values(f).some(Boolean)
  return <Page title={t('Dashboard')} actions={s.isImporter && s.can('staff') ? <><LinkButton to="/orders?new=1" variant="primary">{t('New purchase order')}</LinkButton><LinkButton to="/finance?tab=payments&new=1">{t('Record payment')}</LinkButton></> : s.isSupplier && s.can('staff') ? <LinkButton to="/products?new=1" variant="primary">{t('Add product')}</LinkButton> : undefined}>
    <InvitesForMe />
    {setup && <Card title={t('Set your exchange rates first')}><p className="mb-3">{t('Suppliers cannot enter prices in CNY or USD until you set a rate to UGX. Each transaction keeps the rate it was recorded at.')}</p><LinkButton to="/settings?tab=rates" variant="primary">{t('Set exchange rates')}</LinkButton></Card>}
    <div className="max-sm:grid max-sm:grid-cols-2 flex flex-wrap gap-2 items-center max-sm:items-end">
      {s.isImporter && <Filter label={t('All suppliers')} value={f.supplier ?? ''} set={set('supplier')} options={suppliers} />}
      <Filter label={t('All containers')} value={f.container ?? ''} set={set('container')} options={containers} />
      <Filter label={t('All currencies')} value={f.currency ?? ''} set={set('currency')} options={currencies.map((c) => ({ value: c, label: c }))} />
      <label className="flex max-sm:flex-col max-sm:items-start items-center gap-x-2 gap-y-0.5 text-[14px] text-mute">{t('From')}<input type="date" className="field sm:!w-auto" value={f.from ?? ''} onChange={(e) => set('from')(e.target.value)} /></label>
      <label className="flex max-sm:flex-col max-sm:items-start items-center gap-x-2 gap-y-0.5 text-[14px] text-mute">{t('To')}<input type="date" className="field sm:!w-auto" value={f.to ?? ''} onChange={(e) => set('to')(e.target.value)} /></label>
      {filtered && <Button variant="ghost" small onClick={() => setF({})}>{t('Clear filters')}</Button>}
      {s.isImporter && <label className="flex max-sm:flex-col max-sm:items-start items-center gap-x-2 gap-y-0.5 text-[14px] text-mute md:ml-auto">{t('Show totals in')}<select className="field sm:!w-auto" value={show} onChange={(e) => setShow(e.target.value)}>{currencies.filter((c) => rates.latest[c]).map((c) => <option key={c}>{c}</option>)}</select></label>}
    </div>
    {s.isImporter && <Approvals onOpen={nav} />}
    {q.error ? <ErrorNote error={q.error} retry={() => q.refetch()} /> : !d ? <Loading /> : <>
      {(s.isImporter || s.isSupplier) && <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        {s.isImporter ? <>
          <Stat label={t('Goods loaded into containers')} value={big(d.goods_ugx)} title={full(d.goods_ugx)} sub={natives(d.goods_native)} to="/reports" />
          <Stat label={t('Supplier payments, confirmed')} value={big(d.payments_ugx)} title={full(d.payments_ugx)} sub={natives(d.unconfirmed_native) ? t('{amount} waiting for confirmation', { amount: natives(d.unconfirmed_native) }) : natives(d.payments_native)} to="/finance?tab=payments" />
          <Stat label={t('Outstanding to suppliers')} value={big(d.outstanding_ugx)} title={full(d.outstanding_ugx)} sub={natives(d.outstanding_native) || t('Nothing owed')} to="/finance?tab=statements" />
        </> : <>
          <Stat label={t('Goods loaded into containers')} value={natives(d.goods_native) || '0'} />
          <Stat label={t('Payments received, confirmed')} value={natives(d.payments_native) || '0'} sub={natives(d.unconfirmed_native) && t('{amount} waiting for confirmation', { amount: natives(d.unconfirmed_native) })} to="/finance?tab=payments" />
          <Stat label={t('Customers still owe')} value={natives(d.outstanding_native) || '0'} to="/finance" />
        </>}
      </div>}
      <div className={cx('grid grid-cols-2 gap-3', s.isSupplier ? 'lg:grid-cols-4' : 'lg:grid-cols-3')}>
        <Stat label={t('Active containers')} value={d.active_containers} to="/containers" />
        <Stat label={t('In transit')} value={d.in_transit} to="/containers" />
        <Stat label={t('Awaiting customs clearance')} value={d.awaiting_clearance} to={s.isImporter || s.type === 'agent' ? '/clearance' : '/containers'} />
        <Stat label={t('Goods cleared and delivered')} value={num(d.delivered_units, 0)} sub={t('{n} units released by customs', { n: num(d.cleared_units, 0) })} />
        {!s.isSupplier && <><Stat label={t('Shipping expenses')} value={big(d.shipping_ugx)} title={full(d.shipping_ugx)} to="/expenses" /><Stat label={t('Customs and clearance expenses')} value={big(d.customs_ugx)} title={full(d.customs_ugx)} sub={t('{amount} unpaid', { amount: big(d.customs_outstanding_ugx) })} to="/expenses" /></>}
      </div>
      {s.isImporter && show !== 'UGX' && <p className="text-[13.5px] text-mute">{t('Converted from UGX at your latest rate: 1 {cur} = {rate} UGX. Records keep their original rate.', { cur: show, rate: num(rate, 2) })}</p>}
      <div className="grid lg:grid-cols-[1.35fr_1fr] gap-4 items-start">
        <Card title={t('Containers on the way')} pad={false}>
          {!d.containers.length ? <Empty title={t('No active containers')}>{s.type === 'forwarder' || s.isImporter ? <LinkButton to="/containers?new=1">{t('Create container')}</LinkButton> : null}</Empty> : <ul className="divide-y divide-line">{d.containers.map((c: Row) => { const left = c.eta && !c.ata ? daysUntil(c.eta) : null; return <li key={c.id}><Link to={`/containers/${c.id}`} className="block px-4 py-3 hover:bg-[#f7f9fc]">
            <div className="flex flex-wrap justify-between gap-x-3 gap-y-1 mb-2"><span className="font-semibold text-navy-2">{c.label}</span><span className="text-[14.5px]">{c.ata ? <>{t('Arrived')} {date(c.ata)}</> : c.eta ? <><span className="text-mute">{t('Estimated arrival')}</span> {date(c.eta)} {left !== null && <b className={cx(left < 0 && 'text-bad')}>{left < 0 ? t('{n} days late', { n: -left }) : left === 0 ? t('today') : t('in {n} days', { n: left })}</b>}</> : t('No arrival date')}</span></div>
            <Rail route={c.route_code} current={c.current_milestone} steps={routes.data} /><div className="text-[14px] text-mute mt-1.5">{c.current_milestone ? tl(c.current_milestone) : t('Not started')}</div></Link></li> })}</ul>}</Card>
        <Card title={t('Recent activity')} pad={false}>{!d.activity.length ? <Empty title={t('Nothing has happened yet')} /> : <ul className="divide-y divide-line">{d.activity.map((a: Row, i: number) => { const live = a.kind !== 'payment' && a.kind !== 'product' || s.isImporter || s.isSupplier; const body = <><div className="min-w-0"><div className="font-medium truncate">{a.ref}</div><div className="text-[13.5px] text-mute">{a.kind === 'payment' ? `${t('Payment')} ${a.detail}` : tl(a.detail)} · {date(a.at)}</div></div>{a.extra && <Badge code={a.extra} />}</>
          return <li key={i}>{live ? <Link className="flex items-center justify-between gap-3 px-4 py-2.5 hover:bg-[#f7f9fc]" to={a.link}>{body}</Link> : <div className="flex items-center justify-between gap-3 px-4 py-2.5">{body}</div>}</li> })}</ul>}</Card>
        {(s.isImporter || s.isSupplier) && <Card title={s.isImporter ? t('Balance by supplier') : t('Balance by customer')}>{d.by_partner.length ? <BalanceBars rows={d.by_partner} /> : <Empty title={t('No approved invoices yet')} />}</Card>}
        {s.isImporter && <Card title={t('Money out by month')}>{d.by_month.length ? <MonthColumns rows={d.by_month} conv={conv} cur={show} /> : <Empty title={t('No confirmed payments yet')} />}</Card>}
      </div>
    </>}
  </Page>
}
function Approvals({ onOpen }: { onOpen: (to: string) => void }) {
  const { t } = useI18n(), orders = useRows('purchase_orders', { eq: { status: 'submitted' } }), pays = useRows('v_payments', { eq: { status: 'awaiting_confirmation' } }), inv = useRows('v_invoices', { eq: { status: 'submitted' } }), { cid } = useCompany()
  const list: [string, string, string][] = [...(orders.data ?? []).map((o): [string, string, string] => [t('Order {ref} needs your approval', { ref: o.po_number }), t('Review order'), `/orders/${o.id}`]), ...(inv.data ?? []).map((i): [string, string, string] => [t('Invoice {ref} for {amount} needs your approval', { ref: i.invoice_number, amount: money(i.amount, i.currency) }), t('Review invoice'), '/finance']),
    ...(pays.data ?? []).filter((p) => p.recorded_by_company !== cid).map((p): [string, string, string] => [t('{name} says you paid {amount}', { name: p.supplier_name, amount: money(p.amount, p.currency) }), t('Check payment'), '/finance?tab=payments'])]
  if (!list.length) return null
  return <Card title={t('Waiting for you')} pad={false}><ul className="divide-y divide-line">{list.map(([a, b, to], i) => <li key={i} className="px-4 py-2.5 flex flex-wrap items-center justify-between gap-2"><span>{a}</span><Button small onClick={() => onOpen(to)}>{b}</Button></li>)}</ul></Card>
}
