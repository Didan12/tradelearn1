import { beforeAll, describe, expect, it } from 'vitest'
import { approved, day, invoice, makePo, makeProduct, ok, pay, world, type User } from './world'

let imp: User, sup: User
beforeAll(async () => { ({ imp, sup } = await world()) })
const inv = async (id: string) => (await ok(imp.db.from('v_invoices').select('*').eq('id', id).single())) as Record<string, any>
const review = (u: User, p_id: string, p_decision: string, p_note?: string) => u.db.rpc('review_payment', { p_id, p_decision, p_note })

describe('invoices and payments', () => {
  it('moves through every payment status, counting only confirmed money', async () => {
    const i = await invoice(imp, sup, 1000)
    expect(await inv(i)).toMatchObject({ payment_status: 'unpaid', outstanding: 1000 })
    const p1 = (await ok(pay(imp, imp, sup, 400, [{ invoice_id: i, amount: 400 }]))) as string
    expect(await inv(i)).toMatchObject({ payment_status: 'awaiting_confirmation', outstanding: 1000, paid_pending: 400 })
    expect((await review(imp, p1, 'confirmed')).error).toBeTruthy() // the side that recorded it cannot confirm it
    await ok(review(sup, p1, 'confirmed').then((r) => ({ ...r, data: r.data ?? true })))
    expect(await inv(i)).toMatchObject({ payment_status: 'partially_paid', outstanding: 600 })
    const p2 = (await ok(pay(sup, imp, sup, 600, [{ invoice_id: i, amount: 600 }]))) as string
    expect((await review(sup, p2, 'confirmed')).error).toBeTruthy()
    await review(imp, p2, 'disputed', 'Not sent yet'); expect((await inv(i)).payment_status).toBe('disputed')
    await review(imp, p2, 'confirmed'); expect(await inv(i)).toMatchObject({ payment_status: 'fully_paid', outstanding: 0 })
    expect((await review(sup, p2, 'void')).error).toBeTruthy()
  })
  it('refuses to over-allocate a payment or an invoice, and shows the excess as credit', async () => {
    const i = await invoice(imp, sup, 100)
    expect((await pay(imp, imp, sup, 50, [{ invoice_id: i, amount: 60 }])).error?.message).toMatch(/more than the payment/)
    expect((await pay(imp, imp, sup, 150, [{ invoice_id: i, amount: 150 }])).error?.message).toMatch(/still owes/)
    const p = (await ok(pay(imp, imp, sup, 150, [{ invoice_id: i, amount: 100 }]))) as string; await review(sup, p, 'confirmed')
    const [b] = (await ok(imp.db.from('v_supplier_balances').select('*').eq('currency', 'CNY'))) as any[]
    expect(b.credit).toBe(50); expect(b.outstanding).toBe(0)
  })
  it('does not lose or double money under simultaneous allocation', async () => {
    const i = await invoice(imp, sup, 100)
    const res = await Promise.all([1, 2, 3, 4].map(() => pay(imp, imp, sup, 60, [{ invoice_id: i, amount: 60 }])))
    expect(res.filter((r) => !r.error).length).toBe(1); expect((await inv(i)).paid_pending).toBe(60)
  })
  it('keeps the rate of the day on each transaction and converts across currencies', async () => {
    const i = await invoice(imp, sup, 7400, { issue_date: day(-10) }) // CNY at 500
    await ok(imp.db.from('exchange_rates').insert({ importer_id: imp.company, currency: 'CNY', rate_to_ugx: 520, effective_date: day(0) }).select())
    expect((await inv(i)).fx_rate_ugx).toBe(500)
    const p = (await ok(pay(imp, imp, sup, 1000, [{ invoice_id: i, amount: 1000 }], { p_currency: 'USD', p_paid_on: day(-5) }))) as string; await review(sup, p, 'confirmed')
    expect(await inv(i)).toMatchObject({ paid_confirmed: 7400, payment_status: 'fully_paid' }) // 1000 × 3700 ÷ 500
    // A supplier cannot choose the importer's rate.
    const s = (await ok(pay(sup, imp, sup, 10, [], { p_fx: 1 }))) as string
    expect(((await ok(imp.db.from('payments').select('fx_rate_ugx').eq('id', s).single())) as any).fx_rate_ugx).toBe(500)
  })
  it('reconciles two records of one transfer into one', async () => {
    const i = await invoice(imp, sup, 321)
    const a = (await ok(pay(imp, imp, sup, 321, [{ invoice_id: i, amount: 321 }]))) as string, b = (await ok(pay(sup, imp, sup, 321))) as string
    expect((await imp.db.rpc('reconcile_payments', { p_keep: a, p_duplicate: b })).error).toBeNull()
    expect((await inv(i)).paid_confirmed).toBe(321)
    expect(((await ok(imp.db.from('payments').select('status,matched_to').eq('id', b).single())) as any)).toEqual({ status: 'matched', matched_to: a })
  })
  it('blocks paying unapproved invoices and voiding paid ones, and records an audit trail', async () => {
    const raw = (await ok(sup.db.from('invoices').insert({ importer_id: imp.company, supplier_id: sup.company, invoice_number: 'RAW', currency: 'CNY', amount: 5 }).select('id').single())) as { id: string }
    expect((await pay(imp, imp, sup, 5, [{ invoice_id: raw.id, amount: 5 }])).error?.message).toMatch(/approved/)
    const i = await invoice(imp, sup, 5); await ok(pay(imp, imp, sup, 5, [{ invoice_id: i, amount: 5 }]))
    expect((await sup.db.rpc('review_invoice', { p_id: i, p_decision: 'void' })).error).toBeTruthy()
    const log = (await ok(imp.db.from('audit_log').select('*').eq('record_id', i))) as any[]
    expect(log.map((l) => l.action).sort()).toEqual(['insert', 'update'])
  })
})

describe('orders and products', () => {
  it('computes totals in the database', async () => {
    const p = await makeProduct(imp, sup, null, { unit_price: 12.3456, quantity_ordered: 1000, cartons: 100, carton_length_cm: 60, carton_width_cm: 40, carton_height_cm: 35 })
    expect(p).toMatchObject({ total_price: 12345.6, carton_cbm: 0.084, total_cbm: 8.4, total_gross_kg: 500 })
  })
  it('sends an approved product back for approval when price or quantity changes', async () => {
    const { po, product } = await approved(imp, sup)
    await ok(sup.db.from('products').update({ unit_price: 11 }).eq('id', product).select())
    expect(((await ok(imp.db.from('products').select('status').eq('id', product).single())) as any).status).toBe('submitted')
    expect(((await ok(imp.db.from('purchase_orders').select('status').eq('id', po).single())) as any).status).toBe('submitted')
    const n = (await ok(imp.db.from('notifications').select('params').eq('type', 'terms_changed'))) as any[]
    expect(n[0].params).toMatchObject({ old_price: 10, new_price: 11 })
  })
  it('stops dispatch before approval and requires a reason for change requests', async () => {
    const po = await makePo(imp, sup), p = await makeProduct(imp, sup, po, { quantity_packed: 50 })
    expect((await sup.db.from('products').update({ quantity_dispatched: 10 }).eq('id', p.id)).error?.message).toMatch(/approved before dispatch/)
    await ok(sup.db.rpc('submit_order', { p_id: po }).then((r) => ({ ...r, data: r.data ?? true })))
    expect((await imp.db.rpc('review_order', { p_id: po, p_decision: 'changes_requested' })).error).toBeTruthy()
    expect((await imp.db.rpc('review_order', { p_id: po, p_decision: 'changes_requested', p_note: 'Lower price' })).error).toBeNull()
  })
})
