import { Link } from 'react-router-dom'
import { useI18n } from '@/lib/i18n'
import { useCompany } from '@/lib/session'
import { Card, Page } from '@/components/ui'
import { ExpenseList } from '@/components/expense-list'
import { CUSTOMS_CATEGORIES, EXPENSE_CATEGORIES } from '@/lib/labels'
export default function Expenses() {
  const { t } = useI18n(), s = useCompany()
  return <Page title={t('Expenses')} sub={s.isImporter ? <>{t('Shipping, customs and transport costs. Supplier purchase costs come from')} <Link className="underline text-navy-3" to="/finance">{t('Invoices and payments')}</Link>.</> : undefined}><Card pad={false}><ExpenseList categories={s.type === 'agent' ? [...CUSTOMS_CATEGORIES, 'inland_transport', 'other'] : EXPENSE_CATEGORIES} /></Card></Page>
}
