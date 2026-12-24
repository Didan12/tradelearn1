import { useState } from 'react'
import { useI18n } from '@/lib/i18n'
import { useCompany } from '@/lib/session'
import { useAct, useData, usePartners } from '@/lib/data'
import { ok, rpc, supabase } from '@/lib/supabase'
import { date } from '@/lib/format'
import type { Row } from '@/lib/types'
import { Badge, Button, Card, Note, Page } from '@/components/ui'
import { FormDialog } from '@/components/form'
import { Table } from '@/components/table'
import { InvitesForMe } from './onboarding'
import { opts } from '@/components/shared'
export function Invites({ kind }: { kind: 'partner' | 'member' }) {
  const { t, tl } = useI18n(), s = useCompany(), { act } = useAct(), q = useData<Row[]>(['invitations', kind], async () => (await ok(supabase.from('invitations').select('*').eq('company_id', s.cid).eq('kind', kind).eq('status', 'pending').order('created_at', { ascending: false }))) as Row[], s.can('manager'))
  if (!q.data?.length) return null
  return <Card title={t('Invitations waiting')} pad={false}><Table search={false} rows={q.data} empty="" cols={[{ key: 'email', label: t('Email'), main: true }, { key: 'as', label: t('Role'), render: (r) => tl(r.partner_type ?? r.role) }, { key: 'expires_at', label: t('Expires'), render: (r) => date(r.expires_at) }, { key: 'x', label: '', nosort: true, render: (r) => <span className="flex flex-wrap gap-1.5"><Button small onClick={() => act(() => navigator.clipboard.writeText(`${location.origin}/signup?email=${encodeURIComponent(r.email)}`), 'Link copied. Send it by WhatsApp, WeChat or email.')}>{t('Copy link')}</Button><Button small variant="danger" onClick={() => act(() => ok(supabase.from('invitations').update({ status: 'revoked' }).eq('id', r.id)), 'Invitation withdrawn.')}>{t('Withdraw')}</Button></span> }]} /></Card>
}
export default function Partners() {
  const { t, tl } = useI18n(), s = useCompany(), { act } = useAct(), q = usePartners(), [open, setOpen] = useState(false)
  return <Page title={t('Partners')} sub={s.isImporter ? t('Suppliers, freight forwarders and clearing agents you work with. They see only what involves them.') : t('Importers you work with. An importer must invite you before you can connect.')} actions={s.isImporter && s.can('manager') && <Button variant="primary" onClick={() => setOpen(true)}>{t('Invite partner')}</Button>}>
    <InvitesForMe />
    <Card pad={false}><Table rows={q.data} rowKey="partnership" empty={t('No partners yet')} emptyHint={s.isImporter ? t('Invite a supplier by email to begin.') : t('Give your customer the email you use here so they can invite you.')} cols={[{ key: 'name', label: t('Company'), main: true, render: (r) => <>{r.name}{r.name_zh && <span className="block text-[13.5px] text-mute font-normal" lang="zh">{r.name_zh}</span>}</> }, { key: 'type', label: t('Type'), value: (r) => tl(r.type), render: (r) => tl(r.type) }, { key: 'city', label: t('City') }, { key: 'phone', label: t('Phone'), render: (r) => (r.phone ? <a className="underline text-navy-3" href={`tel:${r.phone}`}>{r.phone}</a> : '–') }, { key: 'email', label: t('Email') }, { key: 'status', label: t('Status'), render: (r) => <Badge code={r.status} /> },
      ...(s.isImporter && s.can('manager') ? [{ key: 'x', label: '', nosort: true, render: (r: Row) => (r.status === 'active' ? <Button small variant="danger" onClick={() => confirm(t('Stop working with this partner? Past records stay visible to both sides.')) && act(() => rpc('set_partnership_status', { p_id: r.partnership, p_status: 'ended' }), 'Saved.')}>{t('End')}</Button> : <Button small onClick={() => act(() => rpc('set_partnership_status', { p_id: r.partnership, p_status: 'active' }), 'Saved.')}>{t('Restore')}</Button>) }] : [])]} /></Card>
    {s.isImporter && <Invites kind="partner" />}
    <FormDialog open={open} onClose={() => setOpen(false)} title={t('Invite partner')} submit={t('Create invitation')} note={<Note>{t('No email is sent yet. After saving, copy the link and send it yourself. Only the person who signs in with this email can accept.')}</Note>} fields={[{ name: 'partner_type', label: t('Type'), type: 'select', required: true, options: opts(['supplier', 'forwarder', 'agent'], tl) }, { name: 'email', label: t('Their email'), type: 'email', required: true }]} onSubmit={async (v) => { await ok(supabase.from('invitations').insert({ company_id: s.cid, email: v.email.toLowerCase(), kind: 'partner', partner_type: v.partner_type }).select()); await act(async () => {}, 'Invitation created.') }} /></Page>
}
