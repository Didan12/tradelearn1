import { useQuery } from '@tanstack/react-query'
import { Link, useNavigate } from 'react-router-dom'
import { useI18n } from '@/lib/i18n'
import { useSession } from '@/lib/session'
import { rpc } from '@/lib/supabase'
import { useAct } from '@/lib/data'
import type { Row } from '@/lib/types'
import { Form } from '@/components/form'
import { LanguagePicker, Logo } from '@/components/shell'
import { Button, Card, Note } from '@/components/ui'

const useMyInvites = () => useQuery({ queryKey: ['my_invitations'], queryFn: () => rpc<Row[]>('my_invitations') })
/** Invitations addressed to the signed-in user. Also shown on the dashboard, where newly registered partners land. */
export function InvitesForMe() {
  const { t, tl } = useI18n(), s = useSession(), nav = useNavigate(), { act, busy } = useAct(), invites = useMyInvites().data ?? []
  const accept = (id: string, company?: string) => act(async () => { await rpc('accept_invitation', { p_id: id, p_company: company ?? null }); nav('/') }, 'Invitation accepted.')
  if (!invites.length) return null
  return <div className="space-y-4">
    {invites.map((i) => { const match = s.companies.filter((c) => c.company.type === i.partner_type); return <Card key={i.id} title={i.kind === 'member' ? t('{name} invited you to join their team', { name: i.company_name }) : t('{name} wants to work with you', { name: i.company_name })}>
      <p className="text-mute mb-3">{i.kind === 'member' ? `${t('Role')}: ${tl(i.role)}` : t('You would work with them as: {type}', { type: tl(i.partner_type) })}</p>
      {i.kind === 'member' ? <Button variant="primary" busy={busy} onClick={() => accept(i.id)}>{t('Join team')}</Button> : match.length ? <div className="flex flex-wrap gap-2">{match.map((c) => <Button key={c.company.id} variant="primary" busy={busy} onClick={() => accept(i.id, c.company.id)}>{t('Accept as {name}', { name: c.company.name })}</Button>)}</div> : <Note>{t('Register a company of this type first. You can then accept this invitation.')}{s.company && <> <Link to="/start" className="underline font-medium">{t('Register your company')}</Link></>}</Note>}</Card> })}
  </div>
}

export default function Onboarding() {
  const { t } = useI18n(), s = useSession(), nav = useNavigate(), { act } = useAct(), inv = useMyInvites()
  const invites = inv.data ?? [], partner = invites.find((i) => i.kind === 'partner')
  const body = <div className="space-y-4 max-w-2xl mx-auto w-full">
    <InvitesForMe />
    <Card title={t('Register your company')}><Form key={partner?.id ?? 'x'} submit={t('Create company')} initial={{ type: partner?.partner_type ?? '', country: partner ? (partner.partner_type === 'agent' ? 'UG' : 'CN') : '' }} fields={(v) => [
      { name: 'type', label: t('What does your company do?'), type: 'select', required: true, full: true, options: [{ value: 'importer', label: t('Imports goods into Uganda') }, { value: 'supplier', label: t('Supplies goods from China') }, { value: 'forwarder', label: t('Ships freight') }, { value: 'agent', label: t('Clears customs') }] },
      { name: 'name', label: t('Company name'), required: true }, { name: 'name_zh', label: t('Company name in Chinese') },
      { name: 'country', label: t('Country'), type: 'select', required: true, options: [{ value: 'UG', label: t('Uganda') }, { value: 'CN', label: t('China') }] }, { name: 'city', label: t('City') },
      { name: 'phone', label: t('Phone'), type: 'phone', hint: v.country === 'CN' ? '+86' : undefined }]}
      onSubmit={async (v) => { const id = await rpc<string>('create_company', { p_name: v.name, p_type: v.type, p_country: v.country, p_city: v.city, p_phone: v.phone, p_name_zh: v.name_zh }); s.setCompany(id); await act(async () => {}, 'Company created.'); nav('/') }} /></Card>
  </div>
  if (s.company) return body
  return <div className="min-h-dvh"><header className="bg-white border-b border-line px-4 py-3 flex flex-wrap gap-3 items-center justify-between"><Logo /><div className="flex items-center gap-3"><LanguagePicker /><Button small onClick={() => void s.signOut()}>{t('Sign out')}</Button></div></header><main className="p-4 md:p-8">{body}</main></div>
}
