import { useNavigate } from 'react-router-dom'
import { useI18n } from '@/lib/i18n'
import { useCompany } from '@/lib/session'
import { useAct, useData } from '@/lib/data'
import { ok, supabase } from '@/lib/supabase'
import { date, time } from '@/lib/format'
import { notifyText } from '@/lib/notify-text'
import type { Row } from '@/lib/types'
import { Button, Card, cx, Empty, Loading, Page } from '@/components/ui'
export default function Notifications() {
  const { t, tl } = useI18n(), s = useCompany(), nav = useNavigate(), { act } = useAct(), q = useData<Row[]>(['notifications'], async () => (await ok(supabase.from('notifications').select('*').eq('company_id', s.cid).order('created_at', { ascending: false }).limit(200))) as Row[]), read = (ids: string[]) => ok(supabase.from('notifications').update({ read_at: new Date().toISOString() }).in('id', ids)), unread = (q.data ?? []).filter((n) => !n.read_at)
  return <Page title={t('Notifications')} actions={unread.length > 0 && <Button onClick={() => act(() => read(unread.map((n) => n.id)))}>{t('Mark all as read')}</Button>}><Card pad={false}>{!q.data ? <Loading /> : !q.data.length ? <Empty title={t('No notifications yet')} /> : <ul className="divide-y divide-line">{q.data.map((n) => <li key={n.id}><button className={cx('w-full text-left px-4 py-3 flex gap-3 hover:bg-[#f7f9fc]', !n.read_at && 'bg-peach/50')} onClick={() => { if (!n.read_at) void act(() => read([n.id])); if (n.link) nav(n.link) }}><span aria-hidden className={cx('mt-2 size-2 rounded-full shrink-0', n.read_at ? 'bg-transparent' : 'bg-orange')} /><span><span className={cx('block break-words', !n.read_at && 'font-semibold')}>{notifyText(n, t, tl)}</span><span className="text-[13.5px] text-mute">{date(n.created_at)}, {time(n.created_at, 'Africa/Kampala')}</span></span></button></li>)}</ul>}</Card></Page>
}
