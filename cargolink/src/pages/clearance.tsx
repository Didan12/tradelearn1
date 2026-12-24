import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useI18n } from '@/lib/i18n'
import { useCompany } from '@/lib/session'
import { useRows } from '@/lib/data'
import { date, money } from '@/lib/format'
import type { Row } from '@/lib/types'
import { CLEARANCE_STATUSES } from '@/lib/labels'
import { Badge, Card, Page } from '@/components/ui'
import { Filter, Table } from '@/components/table'
import { opts } from '@/components/shared'
export default function Clearance() {
  const { t, tl } = useI18n(), s = useCompany(), nav = useNavigate(), [st, setSt] = useState(''), [open, setOpen] = useState(''), q = useRows('v_clearances', { order: 'created_at' }), isDone = (r: Row) => ['customs_released', 'clearance_completed'].includes(r.status)
  return <Page title={t('Customs clearance')} sub={t('Release is shown only when the official release document is on file.')}><Card pad={false}><Table rows={q.data?.filter((r) => (!st || r.status === st) && (!open || (open === 'cleared') === isDone(r)))} query={q} onRow={(r) => nav(`/containers/${r.container_id}?tab=clearance`)} empty={t('No clearances yet')} emptyHint={s.type === 'agent' ? t('Shipments appear here when an importer assigns them to you.') : t('Each container gets a clearance record when it is created.')}
    filters={<><Filter label={t('Cleared and uncleared')} value={open} set={setOpen} options={[{ value: 'uncleared', label: t('Uncleared') }, { value: 'cleared', label: t('Cleared') }]} /><Filter label={t('All statuses')} value={st} set={setSt} options={opts(CLEARANCE_STATUSES, tl)} /></>}
    cols={[{ key: 'container_label', label: t('Container'), main: true }, ...(s.isImporter ? [] : [{ key: 'importer_name', label: t('Importer') }]), { key: 'ata', label: t('Arrived'), render: (r) => date(r.ata) }, { key: 'declaration_ref', label: t('Declaration') }, { key: 'total_ugx', label: t('Total charges'), right: true, render: (r) => money(r.total_ugx) }, { key: 'paid_ugx', label: t('Paid, confirmed'), right: true, render: (r) => money(r.paid_ugx) }, { key: 'outstanding_ugx', label: t('Outstanding'), right: true, render: (r) => <b>{money(r.outstanding_ugx)}</b> }, { key: 'status', label: t('Status'), value: (r) => tl(r.status), render: (r) => <span className="inline-flex flex-wrap gap-1"><Badge code={r.status} />{r.has_partial_release && !isDone(r) && <Badge code="partially_released" />}</span> }]} /></Card></Page>
}
