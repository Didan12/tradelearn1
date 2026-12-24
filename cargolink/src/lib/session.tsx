import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import type { Session } from '@supabase/supabase-js'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { ok, rpc, supabase } from './supabase'
import type { Company, Role, Row } from './types'

const RANK: Role[] = ['viewer', 'staff', 'manager', 'owner']
type Ctx = {
  session: Session | null; ready: boolean; profile: Row | null; companies: { role: Role; company: Company }[]; company: Company | null; role: Role; isAdmin: boolean
  can: (min: Role) => boolean; setCompany: (id: string) => void; signOut: () => Promise<void>
}
const C = createContext<Ctx>(null!)

export function SessionProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null)
  const [loaded, setLoaded] = useState(false)
  const [chosen, setChosen] = useState(() => localStorage.getItem('company'))
  const qc = useQueryClient()
  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => { setSession(data.session); setLoaded(true) })
    const { data } = supabase.auth.onAuthStateChange((e, s) => { setSession(s); if (e === 'SIGNED_OUT') qc.clear() })
    return () => data.subscription.unsubscribe()
  }, [qc])
  const uid = session?.user.id
  const me = useQuery({
    queryKey: ['me', uid], enabled: Boolean(uid), staleTime: 60000,
    queryFn: async () => {
      const [profile, members, isAdmin] = await Promise.all([
        ok(supabase.from('profiles').select('*').eq('id', uid!).single()) as Promise<Row>,
        ok(supabase.from('memberships').select('role, company:companies(*)').eq('user_id', uid!)) as unknown as Promise<{ role: Role; company: Company }[]>,
        rpc<boolean>('is_platform_admin')])
      return { profile, members: members.filter((m) => m.company), isAdmin }
    },
  })
  const companies = me.data?.members ?? []
  const current = companies.find((c) => c.company.id === chosen) ?? companies[0]
  const setCompany = useCallback((id: string) => { localStorage.setItem('company', id); setChosen(id) }, [])
  const value = useMemo<Ctx>(() => ({
    session, ready: loaded && (!uid || !me.isPending), profile: me.data?.profile ?? null, companies, company: current?.company ?? null, role: current?.role ?? 'viewer', isAdmin: me.data?.isAdmin ?? false,
    can: (min) => RANK.indexOf(current?.role ?? 'viewer') >= RANK.indexOf(min), setCompany,
    signOut: async () => { await supabase.auth.signOut(); localStorage.removeItem('company') },
  }), [session, loaded, uid, me.isPending, me.data, current, setCompany]) // eslint-disable-line
  return <C.Provider value={value}>{children}</C.Provider>
}
export const useSession = () => useContext(C)
/** For pages that only render inside a company workspace. */
export function useCompany() {
  const s = useSession(); const company = s.company!
  return { ...s, company, cid: company.id, type: company.type, isImporter: company.type === 'importer', isSupplier: company.type === 'supplier' }
}
