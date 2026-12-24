import type { T } from './i18n'
import type { Row } from './types'
import { date, money, num } from './format'
/** Notifications store a type and values, so each reader sees them in their own language. */
export function notifyText(n: Row, t: T, tl: (c: string) => string): string {
  const p = n.params ?? {}, amount = p.amount != null ? money(p.amount, p.currency) : '', note = p.note ? ` ${p.note}` : ''
  switch (n.type) {
    case 'product_submitted': return t('New product to review: {name}', p)
    case 'order_created': return t('New purchase order {ref}. Add your products.', p)
    case 'order_submitted': return t('Order {ref} is waiting for your approval', p)
    case 'product_reviewed': return t('{name}: {decision}', { name: p.name, decision: tl(p.decision) }) + note
    case 'order_reviewed': return t('{name}: {decision}', { name: p.ref, decision: tl(p.decision) }) + note
    case 'invoice_reviewed': return t('{name}: {decision}', { name: `${t('Invoice')} ${p.ref}`, decision: tl(p.decision) }) + note
    case 'terms_changed': return t('{name} changed: price {a} to {b}, quantity {c} to {d}. Please approve again.', { name: p.name, a: money(p.old_price, p.currency), b: money(p.new_price, p.currency), c: num(p.old_qty, 0), d: num(p.new_qty, 0) })
    case 'invoice_submitted': return t('New invoice {ref} for {amount}', { ref: p.ref, amount })
    case 'invoice_due': return t('Invoice {ref}: {amount} due {date}', { ref: p.ref, amount, date: date(p.date) })
    case 'payment_recorded': case 'expense_payment_recorded': return t('Payment of {amount} recorded. Please check and confirm it.', { amount })
    case 'payment_confirmed': return t('Payment of {amount} confirmed', { amount })
    case 'payment_disputed': return t('Payment of {amount} disputed:', { amount }) + note
    case 'payment_void': return t('Payment record of {amount} was cancelled', { amount })
    case 'container_departed': return t('Container {ref} has departed China', p)
    case 'goods_delivered': return t('Container {ref} was delivered', p)
    case 'milestone': return t('{name}: {decision}', { name: p.ref, decision: tl(p.milestone) })
    case 'eta_approaching': return t('Container {ref} should arrive on {date} (estimate)', { ref: p.ref, date: date(p.date) })
    case 'missing_documents': return t('Container {ref} is missing: {docs}', { ref: p.ref, docs: (p.docs ?? []).map(tl).join(', ') })
    case 'customs_payment_required': return t('Customs charge to pay: {name}, {amount}', { name: tl(p.category), amount })
    case 'clearance_assigned': return t('You were assigned to clear container {ref}', p)
    case 'clearance_completed': return t('Clearance completed for container {ref}', p)
    case 'clearance_status': return t('Customs, container {name}: {decision}', { name: p.ref, decision: tl(p.status) })
    case 'invitation_accepted': return t('{name} accepted your invitation', p)
    case 'comment': return `${p.name}: ${p.body}`
    default: return n.type
  }
}
