import { beforeAll, describe, expect, it } from 'vitest'
import { serviceClient } from '../scripts/env'
import { approved, at, day, invoice, loadItem, makeContainer, ok, pay, upload, world, type User } from './world'

let imp: User, sup: User, sup2: User, fwd: User, agt: User
beforeAll(async () => { ({ imp, sup, sup2, fwd, agt } = await world())
  await ok(serviceClient().from('company_subscriptions').update({ plan_code: 'growth' }).eq('company_id', fwd.company).select())
})
const mark = (u: User, p_container: string, p_milestone: string, days: number, p_kind = 'confirmed') => u.db.rpc('record_milestone', { p_container, p_milestone, p_kind, p_at: at(days) })
const early = ['po_created', 'supplier_preparing', 'goods_packed', 'dispatched_to_warehouse', 'received_at_warehouse', 'container_loading']
const expense = async (u: User, container_id: string, category: string, amount: number, over: object = {}) =>
  ((await ok(u.db.from('expenses').insert({ importer_id: imp.company, recorded_by_company: u.company, container_id, category, currency: 'UGX', amount, recoverable: null, allocation_method: null, ...over }).select('id').single())) as { id: string }).id
const settle = async (expense_id: string, amount: number) => {
  const p = (await ok(imp.db.rpc('record_expense_payment', { p_company: imp.company, p_expense: expense_id, p_amount: amount, p_method: 'bank_transfer', p_paid_on: day(-1), p_reference: 'R1' }))) as string
  await imp.db.rpc('review_expense_payment', { p_id: p, p_decision: 'confirmed' })
}

describe('containers', () => {
  it('enforces the plan limit on active containers', async () => {
    for (let i = 0; i < 5; i++) await ok(imp.db.rpc('create_container', { p_company: imp.company, p_importers: [], p: { container_type: '20GP', route_code: 'mombasa_port' } }))
    expect((await imp.db.rpc('create_container', { p_company: imp.company, p_importers: [], p: { container_type: '20GP', route_code: 'mombasa_port' } })).error?.message).toMatch(/plan/)
  })
  it('splits one product over containers without exceeding the order, even in a race', async () => {
    const { product } = await approved(imp, sup)
    const cs = await Promise.all([1, 2, 3].map(() => makeContainer(fwd, [imp])))
    expect((await loadItem(fwd, cs[0]!, product, 45)).cartons).toBe(5)
    const r = await Promise.all([cs[1]!, cs[2]!].map((container_id) => fwd.db.from('container_items').insert({ container_id, product_id: product, quantity: 55 })))
    expect(r.filter((x) => !x.error).length).toBe(1)
    const m = (await ok(imp.db.rpc('manifest'))) as any[]
    expect(m.filter((x) => x.product_id === product).reduce((s, x) => s + x.value, 0)).toBe(1000)
  })
  it('follows the milestone order of the route and locks contents at departure', async () => {
    const { product } = await approved(imp, sup); const c = await makeContainer(fwd, [imp])
    expect((await mark(fwd, c, 'goods_packed', -9)).error?.message).toMatch(/earlier milestones/)
    for (const [i, m] of early.entries()) expect((await mark(fwd, c, m, -20 + i)).error).toBeNull()
    expect((await mark(fwd, c, 'departed_china', -10)).error?.message).toMatch(/Add goods/)
    const item = await loadItem(fwd, c, product, 10)
    expect((await mark(fwd, c, 'departed_china', 3)).error?.message).toMatch(/future/)
    expect((await mark(fwd, c, 'departed_china', -19)).error?.message).toMatch(/before the previous/)
    expect((await mark(sup, c, 'departed_china', -10)).error).toBeTruthy()
    expect((await mark(fwd, c, 'departed_china', -10)).error).toBeNull()
    expect((await fwd.db.from('container_items').update({ quantity: 5 }).eq('id', item.id)).error?.message).toMatch(/locked/)
    await mark(fwd, c, 'arrived_port', 5, 'estimated')
    const k = (await ok(imp.db.from('containers').select('*').eq('id', c).single())) as any
    expect(k).toMatchObject({ current_milestone: 'departed_china', eta: day(5), ata: null }) // an estimate is never an arrival
  })
  it('attributes supplier payments to manifest lines', async () => {
    const { po, product } = await approved(imp, sup); const c = await makeContainer(fwd, [imp]); await loadItem(fwd, c, product, 50)
    const i = await invoice(imp, sup, 1000, { po_id: po }); const p = (await ok(pay(imp, imp, sup, 250, [{ invoice_id: i, amount: 250 }]))) as string
    await sup.db.rpc('review_payment', { p_id: p, p_decision: 'confirmed' })
    expect(((await ok(imp.db.rpc('manifest', { p_container: c }))) as any[])[0]).toMatchObject({ value: 500, paid: 125, outstanding: 375, cbm: 0.5, weight_kg: 25 })
  })
})

describe('customs clearance', () => {
  it('never turns payment into release', async () => {
    const { product } = await approved(imp, sup); const c = await makeContainer(fwd, [imp]); const item = await loadItem(fwd, c, product, 100)
    await ok(imp.db.rpc('assign_agent', { p_container: c, p_importer: imp.company, p_agent: agt.company }).then((r) => ({ ...r, data: true })))
    const k = ((await ok(agt.db.from('clearances').select('id').eq('container_id', c).single())) as any).id
    const st = (p_status: string, u = agt) => u.db.rpc('set_clearance_status', { p_id: k, p_status })
    expect((await st('declaration_submitted')).error?.message).toMatch(/declaration reference/)
    await ok(agt.db.from('clearances').update({ declaration_ref: 'T-1' }).eq('id', k).select())
    expect((await st('declaration_submitted', sup)).error).toBeTruthy()
    expect((await st('declaration_submitted')).error).toBeNull()
    expect((await st('assessment_received')).error).toBeTruthy()
    const e = await expense(agt, c, 'import_duty', 1000); expect((await st('assessment_received')).error).toBeNull()
    await settle(e, 400); expect((await st('taxes_partially_paid')).error).toBeNull(); expect((await st('taxes_fully_paid')).error).toBeTruthy()
    await settle(e, 600); expect((await st('taxes_fully_paid')).error).toBeNull()
    // Fully paid, but still not released.
    expect((await st('customs_released')).error?.message).toMatch(/release document/)
    expect((await st('clearance_completed')).error).toBeTruthy()
    const rel = (document_id: string, quantity: number) => agt.db.from('clearance_releases').insert({ clearance_id: k, container_item_id: item.id, quantity, release_reference: 'R', document_id, released_on: day(-1) })
    const wrong = await upload(agt, imp, 'customs_declaration', { clearance_id: k }); expect((await rel(wrong.id, 10)).error).toBeTruthy()
    const good = await upload(agt, imp, 'customs_release', { clearance_id: k })
    expect((await rel(good.id, 30)).error).toBeNull(); expect((await rel(good.id, 80)).error).toBeTruthy()
    expect(((await ok(imp.db.rpc('manifest', { p_container: c }))) as any[])[0]).toMatchObject({ customs_status: 'partially_released', released_qty: 30 })
    await ok(agt.db.from('clearances').update({ release_reference: 'REL-1' }).eq('id', k).select())
    expect((await st('customs_released')).error).toBeNull(); expect((await st('clearance_completed')).error).toBeNull()
    expect((await agt.db.rpc('archive_document', { p_id: good.id })).error).toBeTruthy()
  })
  it('keeps the release milestone closed until the customs module records a release', async () => {
    const { product } = await approved(imp, sup); const c = await makeContainer(fwd, [imp]); await loadItem(fwd, c, product, 10)
    for (const [i, m] of [...early, 'departed_china', 'in_transit', 'arrived_port', 'customs_in_progress'].entries()) expect((await mark(fwd, c, m, -20 + i)).error).toBeNull()
    expect((await mark(fwd, c, 'customs_released', -1)).error?.message).toMatch(/clearance section/)
  })
  it('does not let the agent confirm its own expense payments', async () => {
    const c = await makeContainer(fwd, [imp]); await ok(imp.db.rpc('assign_agent', { p_container: c, p_importer: imp.company, p_agent: agt.company }).then((r) => ({ ...r, data: true })))
    const e = await expense(agt, c, 'clearing_agent_fee', 100)
    const p = (await ok(agt.db.rpc('record_expense_payment', { p_company: agt.company, p_expense: e, p_amount: 100, p_method: 'cash', p_paid_on: day(0) }))) as string
    expect((await agt.db.rpc('review_expense_payment', { p_id: p, p_decision: 'confirmed', p_note: 'x' })).error).toBeTruthy()
    expect((await imp.db.rpc('review_expense_payment', { p_id: p, p_decision: 'confirmed' })).error?.message).toMatch(/reference/)
  })
})

describe('landed cost', () => {
  it('spreads each expense by its own basis, adds up exactly and leaves recoverable VAT out', async () => {
    const a = (await approved(imp, sup)).product // value 1,000 CNY = 500,000 UGX; 1 CBM; 50 kg
    const b = (await approved(imp, sup2, { unit_price: 30, carton_length_cm: 100, carton_height_cm: 75, carton_gross_kg: 15 })).product // 1,500,000 UGX; 3 CBM; 150 kg
    const c = await makeContainer(fwd, [imp]); const ia = await loadItem(fwd, c, a, 100); const ib = await loadItem(fwd, c, b, 100)
    await expense(fwd, c, 'international_freight', 1000000) // importer default: CBM, 1:3
    await expense(imp, c, 'import_duty', 200000)            // value, 1:3
    await expense(imp, c, 'import_vat', 360000)             // recoverable by default
    const other = await expense(imp, c, 'other', 100000, { allocation_method: 'manual' })
    await ok(imp.db.from('expense_shares').insert([{ expense_id: other, container_item_id: ia.id, importer_id: imp.company, share: 80 }, { expense_id: other, container_item_id: ib.id, importer_id: imp.company, share: 20 }]).select())
    await ok(imp.db.from('product_pricing').insert({ product_id: a, importer_id: imp.company, selling_price_ugx: 10000 }).select())
    const rows = (await ok(imp.db.rpc('landed_costs', { p_importer: imp.company, p_container: c }))) as any[]
    const ra = rows.find((r) => r.product_id === a), rb = rows.find((r) => r.product_id === b)
    expect(ra).toMatchObject({ purchase_ugx: 500000, freight_ugx: 250000, customs_ugx: 50000, other_ugx: 80000, recoverable_ugx: 90000, total_ugx: 880000, unit_ugx: 8800, unit_profit_ugx: 1200, margin_pct: 12, is_final: false })
    expect(ra.total_ugx + rb.total_ugx).toBe(2000000 + 1000000 + 200000 + 100000)
    // Treat VAT as a cost and it moves into landed cost.
    await ok(imp.db.from('expenses').update({ recoverable: false }).eq('container_id', c).eq('category', 'import_vat').select())
    const after = (await ok(imp.db.rpc('landed_costs', { p_importer: imp.company, p_container: c }))) as any[]
    expect(after.find((r) => r.product_id === a).total_ugx).toBe(970000)
  })
})
