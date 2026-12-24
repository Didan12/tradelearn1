import { Component, lazy, Suspense, type ReactNode } from 'react'
import { Navigate, Route, Routes, useLocation } from 'react-router-dom'
import { configured } from './lib/supabase'
import { useSession } from './lib/session'
import { useI18n } from './lib/i18n'
import { Button, Empty, Loading, Note } from './components/ui'
import Shell from './components/shell'
import Auth from './pages/auth'

const Onboarding = lazy(() => import('./pages/onboarding'))
const Dashboard = lazy(() => import('./pages/dashboard'))
const Products = lazy(() => import('./pages/products'))
const Product = lazy(() => import('./pages/product'))
const Orders = lazy(() => import('./pages/orders'))
const Order = lazy(() => import('./pages/order'))
const Finance = lazy(() => import('./pages/finance'))
const Containers = lazy(() => import('./pages/containers'))
const Container = lazy(() => import('./pages/container'))
const Clearance = lazy(() => import('./pages/clearance'))
const Expenses = lazy(() => import('./pages/expenses'))
const Landed = lazy(() => import('./pages/landed'))
const Documents = lazy(() => import('./pages/documents'))
const Messages = lazy(() => import('./pages/messages'))
const Reports = lazy(() => import('./pages/reports'))
const Partners = lazy(() => import('./pages/partners'))
const Settings = lazy(() => import('./pages/settings'))
const Notifications = lazy(() => import('./pages/notifications'))
const Admin = lazy(() => import('./pages/admin'))

class Boundary extends Component<{ children: ReactNode; label: string }, { failed: boolean }> {
  state = { failed: false }
  static getDerivedStateFromError() { return { failed: true } }
  render() { return this.state.failed ? <div className="p-8 text-center"><Button variant="primary" onClick={() => location.reload()}>{this.props.label}</Button></div> : this.props.children }
}
/** Pages a role has no use for redirect home. This is only navigation; the database enforces access. */
const Only = ({ to, children }: { to: string[]; children: ReactNode }) => { const { company } = useSession(); return to.includes(company!.type) ? children : <Navigate to="/" replace /> }

export default function App() {
  const s = useSession(), { t } = useI18n(), loc = useLocation()
  if (!configured) return <div className="max-w-xl mx-auto p-8"><Note tone="warn">Set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY, then rebuild. See the README.</Note></div>
  if (!s.ready) return <Loading />
  if (!s.session || loc.pathname === '/reset') return <Auth />
  const admin = <Route path="/admin" element={s.isAdmin ? <Admin /> : <Navigate to="/" replace />} />
  return <Boundary key={loc.pathname} label={t('Something went wrong. Reload the page.')}><Suspense fallback={<Loading />}>
    {!s.company ? <Routes>{admin}<Route path="*" element={s.isAdmin && loc.pathname !== '/start' ? <Navigate to="/admin" replace /> : <Onboarding />} /></Routes>
      : <Shell key={s.company.id}><Suspense fallback={<Loading />}><Routes>
        <Route path="/" element={<Dashboard />} />
        <Route path="/start" element={<Onboarding />} />
        <Route path="/products" element={<Only to={['importer', 'supplier']}><Products /></Only>} /><Route path="/products/:id" element={<Only to={['importer', 'supplier']}><Product /></Only>} />
        <Route path="/orders" element={<Only to={['importer', 'supplier']}><Orders /></Only>} /><Route path="/orders/:id" element={<Only to={['importer', 'supplier']}><Order /></Only>} />
        <Route path="/finance" element={<Only to={['importer', 'supplier']}><Finance /></Only>} />
        <Route path="/containers" element={<Containers />} /><Route path="/containers/:id" element={<Container />} />
        <Route path="/clearance" element={<Only to={['importer', 'agent']}><Clearance /></Only>} />
        <Route path="/expenses" element={<Only to={['importer', 'forwarder', 'agent']}><Expenses /></Only>} />
        <Route path="/landed-cost" element={<Only to={['importer']}><Landed /></Only>} />
        <Route path="/documents" element={<Documents />} /><Route path="/messages" element={<Messages />} /><Route path="/reports" element={<Reports />} />
        <Route path="/partners" element={<Partners />} /><Route path="/settings" element={<Settings />} /><Route path="/notifications" element={<Notifications />} />
        {admin}
        {['/login', '/signup', '/forgot'].map((p) => <Route key={p} path={p} element={<Navigate to="/start" replace />} />)}
        <Route path="*" element={<Empty title={t('Page not found')} />} />
      </Routes></Suspense></Shell>}
  </Suspense></Boundary>
}
