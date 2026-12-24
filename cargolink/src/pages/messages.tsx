import { useMemo } from 'react'
import { useSearchParams } from 'react-router-dom'
import { ArrowLeft } from 'lucide-react'
import { useI18n } from '@/lib/i18n'
import { useCompany } from '@/lib/session'
import { usePartners, useRows } from '@/lib/data'
import { date } from '@/lib/format'
import type { Row } from '@/lib/types'
import { Button, Card, cx, Empty, Loading, Page } from '@/components/ui'
import { Thread } from '@/components/shared'
export default function Messages() {
  const { t, tl } = useI18n(), s = useCompany(), [sp, setSp] = useSearchParams(), partners = usePartners(), eq = s.isImporter || s.isSupplier ? undefined : { partner_id: s.cid }, all = useRows('comments', { order: 'created_at', eq }), key = s.isImporter ? 'partner_id' : 'importer_id'
  const last = useMemo(() => { const m: Record<string, Row> = {}; for (const c of all.data ?? []) m[c[key]] ??= c; return m }, [all.data, key]), list = [...partners.data].sort((a, b) => (last[b.id]?.created_at ?? '').localeCompare(last[a.id]?.created_at ?? '')), pick = sp.get('with'), cur = list.find((p) => p.id === pick)
  if (partners.isPending) return <Loading />
  return <Page title={t('Messages')}>{!list.length ? <Card><Empty title={t('No partners yet')}>{t('Connect with a partner to start a conversation.')}</Empty></Card> : <div className="grid md:grid-cols-[300px_minmax(0,1fr)] gap-4 items-start">
    <Card pad={false} className={cx(cur && 'max-md:hidden')}><ul className="divide-y divide-line">{list.map((p) => <li key={p.id}><button onClick={() => setSp({ with: p.id })} className={cx('w-full text-left px-4 py-3', p.id === cur?.id ? 'bg-tint' : 'hover:bg-[#f7f9fc]')}><div className="font-semibold">{p.name}</div><div className="text-[14px] text-mute truncate">{last[p.id] ? `${date(last[p.id]!.created_at)}: ${last[p.id]!.body}` : tl(p.type)}</div></button></li>)}</ul></Card>
    {cur ? <Card title={<span className="flex items-center gap-2"><Button small variant="ghost" className="md:hidden" onClick={() => setSp({})} aria-label={t('Back')}><ArrowLeft size={18} /></Button>{cur.name}</span>}><Thread key={cur.id} importer={s.isImporter ? s.cid : cur.id} partner={s.isImporter ? cur.id : s.cid} /></Card> : <Card className="max-md:hidden"><Empty title={t('Choose a conversation')} /></Card>}</div>}</Page>
}
