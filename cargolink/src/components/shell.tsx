import { useEffect, useState, type ReactNode } from 'react'
import { Link, NavLink, useLocation } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { Anchor, BarChart3, Bell, Boxes, Building2, Calculator, ClipboardList, Container as Box, FileText, LayoutDashboard, LogOut, Menu, MessageSquare, Receipt, Settings, ShieldCheck, Stamp, Wallet, X } from 'lucide-react'
import { LOCALES, useI18n, type Locale } from '@/lib/i18n'
import { useCompany } from '@/lib/session'
import { ok, rpc, supabase } from '@/lib/supabase'
import { time } from '@/lib/format'
import type { CompanyType, Row } from '@/lib/types'
import { cx, Note } from './ui'

export const Logo = ({ light }: { light?: boolean }) => <span className="inline-flex items-center gap-2.5"><img src="/icon.svg" alt="" width={34} height={34} className={light ? 'rounded-lg ring-1 ring-white/25' : ''} /><span className={cx('wide font-bold text-[19px] leading-none', light ? 'text-white' : 'text-navy')}>CargoLink<span className="block text-[12.5px] font-medium mt-1 opacity-80 tracking-normal">Uganda</span></span></span>
export function LanguagePicker({ dark }: { dark?: boolean }) {
  const { locale, setLocale, t } = useI18n()
  const change = (l: Locale) => { setLocale(l); void supabase.auth.getSession().then(({ data }) => data.session && supabase.from('profiles').update({ locale: l }).eq('id', data.session.user.id).then(() => {})) }
  return <div role="group" aria-label={t('Language')} className={cx('inline-flex rounded-lg p-0.5', dark ? 'bg-white/10' : 'bg-white border border-line')}>{LOCALES.map((l) => <button key={l.code} lang={l.code} title={l.name} aria-pressed={locale === l.code} onClick={() => change(l.code)}
    className={cx('min-h-9 px-2.5 rounded-md text-sm font-semibold whitespace-nowrap', locale === l.code ? (dark ? 'bg-white text-navy' : 'bg-navy text-white') : dark ? 'text-white/85 hover:text-white' : 'text-mute hover:text-navy')}>{l.short}</button>)}</div>
}
export function Clocks() {
  const { t } = useI18n(); const [now, set] = useState(() => new Date())
  useEffect(() => { const i = setInterval(() => set(new Date()), 15000); return () => clearInterval(i) }, [])
  return <div className="flex gap-4 text-[13.5px] num text-mute"><span>{t('Kampala')} <b className="text-ink">{time(now, 'Africa/Kampala')}</b></span><span>{t('China')} <b className="text-ink">{time(now, 'Asia/Shanghai')}</b></span></div>
}
type Item = [string, string, typeof Box, CompanyType[] | null]
const NAV: Item[] = [
  ['/', 'Dashboard', LayoutDashboard, null], ['/products', 'Products', Boxes, ['importer', 'supplier']], ['/orders', 'Purchase orders', ClipboardList, ['importer', 'supplier']], ['/finance', 'Invoices and payments', Wallet, ['importer', 'supplier']],
  ['/containers', 'Containers', Box, null], ['/clearance', 'Customs clearance', Stamp, ['importer', 'agent']], ['/expenses', 'Expenses', Receipt, ['importer', 'forwarder', 'agent']], ['/landed-cost', 'Landed cost', Calculator, ['importer']],
  ['/documents', 'Documents', FileText, null], ['/messages', 'Messages', MessageSquare, null], ['/reports', 'Reports', BarChart3, null], ['/partners', 'Partners', Building2, null], ['/settings', 'Settings', Settings, null],
]
export default function Shell({ children }: { children: ReactNode }) {
  const { t, tl } = useI18n(), s = useCompany(), loc = useLocation(); const [open, setOpen] = useState(false)
  useEffect(() => { setOpen(false); window.scrollTo(0, 0) }, [loc.pathname])
  useEffect(() => { void rpc('refresh_reminders').catch(() => {}) }, [s.cid])
  const unread = useQuery({ queryKey: [s.cid, 'unread'], refetchInterval: 90000, queryFn: async () => { const { count } = await supabase.from('notifications').select('id', { count: 'exact', head: true }).eq('company_id', s.cid).is('read_at', null); return count ?? 0 } })
  const settings = useQuery({ queryKey: ['platform'], staleTime: 6e5, queryFn: () => ok(supabase.from('platform_settings').select('*').single()) as Promise<Row> })
  const items = NAV.filter((i) => !i[3] || i[3].includes(s.type)), bottom = items.filter((i) => ['/', '/products', '/containers', '/finance', '/clearance', '/expenses'].includes(i[0])).slice(0, 4)
  const link = ([to, label, Icon]: Item) => <NavLink key={to} to={to} end={to === '/'} className={({ isActive }) => cx('flex items-center gap-3 rounded-lg px-3 min-h-11 md:min-h-10 font-medium text-[14.5px]', isActive ? 'bg-white text-navy' : 'text-white/85 hover:bg-white/10 hover:text-white')}><Icon size={18} aria-hidden />{t(label)}</NavLink>
  const side = <div className="corrugated h-full flex flex-col overflow-y-auto"><div className="px-4 pt-4 pb-3 flex items-center justify-between"><Link to="/"><Logo light /></Link><button className="md:hidden size-11 grid place-items-center text-white" onClick={() => setOpen(false)} aria-label={t('Close')}><X /></button></div>
    <nav aria-label={t('Main menu')} className="px-3 pb-4 space-y-0.5 flex-1">{items.map(link)}{s.isAdmin && link(['/admin', 'Administration', ShieldCheck, null])}</nav>
    <div className="border-t border-white/15 p-4 text-white/85 text-[14px]"><div className="font-semibold text-white truncate">{s.profile?.full_name || s.profile?.email}</div><div>{tl(s.role)}</div><div className="flex flex-wrap items-center gap-x-3 gap-y-1 mt-3"><LanguagePicker dark /><button onClick={() => void s.signOut()} className="inline-flex items-center gap-1.5 min-h-9 whitespace-nowrap hover:text-white"><LogOut size={16} />{t('Sign out')}</button></div></div></div>
  return <div className="md:grid md:grid-cols-[232px_minmax(0,1fr)] min-h-dvh">
    <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:z-50 focus:bg-white focus:p-3">{t('Skip to content')}</a>
    <aside className="hidden md:block bg-navy sticky top-0 h-dvh">{side}</aside>
    {open && <div className="md:hidden fixed inset-0 z-40 bg-navy/60" onClick={() => setOpen(false)}><aside className="bg-navy h-full w-[min(86vw,300px)]" onClick={(e) => e.stopPropagation()}>{side}</aside></div>}
    <div className="min-w-0 pb-20 md:pb-0">
      <header className="sticky top-0 z-30 bg-white border-b border-line px-4 h-14 flex items-center gap-3">
        <Anchor size={20} className="md:hidden text-orange shrink-0" aria-hidden />
        {s.companies.length > 1 ? <select aria-label={t('Company')} value={s.cid} onChange={(e) => s.setCompany(e.target.value)} className="field !w-auto max-w-[60vw] font-semibold">{s.companies.map((c) => <option key={c.company.id} value={c.company.id}>{c.company.name}</option>)}</select> : <div className="min-w-0"><div className="font-semibold truncate">{s.company.name}</div><div className="text-[13px] text-mute">{tl(s.type)}</div></div>}
        <div className="ml-auto hidden sm:block"><Clocks /></div>
        <Link to="/notifications" className="relative size-11 grid place-items-center rounded-lg hover:bg-tint max-sm:ml-auto" aria-label={t('{n} unread notifications', { n: unread.data ?? 0 })}><Bell size={21} />{Boolean(unread.data) && <span className="absolute top-1 right-0.5 bg-orange-dark text-white text-[12px] font-bold rounded-full min-w-5 h-5 px-1 grid place-items-center num">{unread.data! > 99 ? '99+' : unread.data}</span>}</Link>
      </header>
      <main id="main" className="p-4 md:p-6 max-w-[1320px] mx-auto space-y-4">
        {s.company.is_demo && <Note tone="accent"><b>{t('Demonstration workspace.')}</b> {t('Every company, person, payment and customs reference here is fictional.')}</Note>}
        {settings.data?.announcement && <Note tone="warn">{settings.data.announcement}</Note>}
        <div className="sm:hidden"><Clocks /></div>
        {children}
      </main>
    </div>
    <nav aria-label={t('Quick menu')} className="md:hidden fixed bottom-0 inset-x-0 z-30 bg-white border-t border-line grid grid-cols-5 pb-[env(safe-area-inset-bottom)]">{bottom.map(([to, label, Icon]) => <NavLink key={to} to={to} end={to === '/'} className={({ isActive }) => cx('min-h-15 flex flex-col items-center justify-center gap-0.5 text-[12px] font-medium px-1 text-center leading-tight', isActive ? 'text-orange-dark' : 'text-mute')}><Icon size={21} aria-hidden /><span className="line-clamp-1">{t(to === '/finance' ? 'Payments' : to === '/clearance' ? 'Customs' : label)}</span></NavLink>)}
      <button onClick={() => setOpen(true)} className="min-h-15 flex flex-col items-center justify-center gap-0.5 text-[12px] font-medium text-mute"><Menu size={21} />{t('Menu')}</button></nav>
  </div>
}
