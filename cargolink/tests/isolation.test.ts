import { beforeAll, describe, expect, it } from 'vitest'
import { anonClient } from '../scripts/env'
import { account, approved, invoice, link, loadItem, makeContainer, makeProduct, newCompany, ok, pay, rates, upload, world, type User } from './world'

let w: Awaited<ReturnType<typeof world>>, rival: User, stranger: User
let product: string, po: string, container: string
beforeAll(async () => {
  w = await world(); rival = await newCompany('importer'); stranger = await newCompany('supplier'); await rates(rival)
  // The rival shares a supplier and a forwarder with the importer: the hard case for separation.
  await link(rival, w.sup, 'supplier'); await link(rival, w.fwd, 'forwarder')
  ;({ po, product } = await approved(w.imp, w.sup)); container = await makeContainer(w.fwd, [w.imp, rival]); await loadItem(w.fwd, container, product, 40)
  await invoice(w.imp, w.sup, 1000, { po_id: po }); await ok(pay(w.imp, w.imp, w.sup, 100))
  await ok(w.fwd.db.from('expenses').insert({ importer_id: w.imp.company, recorded_by_company: w.fwd.company, container_id: container, category: 'international_freight', currency: 'USD', amount: 500, recoverable: null, allocation_method: null }).select())
  await ok(w.imp.db.from('product_pricing').insert({ product_id: product, importer_id: w.imp.company, selling_price_ugx: 9999 }).select())
  await ok(w.fwd.db.rpc('assign_agent', { p_container: container, p_importer: w.imp.company, p_agent: w.agt.company }))
})
const count = async (u: User, t: string) => ((await ok(u.db.from(t).select('*'))) as unknown[]).length

describe('tenant separation', () => {
  it('shows nothing to an unrelated company or a signed-out visitor', async () => {
    for (const t of ['products', 'purchase_orders', 'invoices', 'payments', 'containers', 'container_items', 'expenses', 'documents', 'partnerships', 'clearances', 'tracking_events', 'v_invoices', 'v_supplier_balances', 'v_expenses', 'v_clearances', 'v_supplier_ledger'])
      expect(await count(stranger, t), t).toBe(0)
    const anon = anonClient()
    for (const t of ['products', 'companies', 'profiles']) expect((await anon.from(t).select('*')).error, t).toBeTruthy()
    expect((await anon.rpc('manifest')).error).toBeTruthy()
  })
  it('keeps importers apart even inside a shared container', async () => {
    for (const t of ['products', 'purchase_orders', 'invoices', 'payments', 'container_items', 'expenses', 'product_pricing']) expect(await count(rival, t), t).toBe(0)
    expect(await count(rival, 'containers')).toBe(1)
    expect(await ok(rival.db.rpc('manifest', { p_container: container }))).toEqual([])
    const cons = (await ok(rival.db.from('container_consignees').select('*'))) as { importer_id: string }[]
    expect(cons.map((x) => x.importer_id)).toEqual([rival.company])
    expect(((await ok(rival.db.rpc('container_parties', { p_container: container }))) as unknown[]).length).toBe(1)
    expect(await ok(rival.db.rpc('landed_costs', { p_importer: w.imp.company }))).toEqual([])
  })
  it('keeps suppliers of the same importer apart, and hides importer-only figures', async () => {
    for (const t of ['products', 'purchase_orders', 'invoices', 'payments']) expect(await count(w.sup2, t), t).toBe(0)
    for (const t of ['product_pricing', 'expenses', 'exchange_rates', 'clearances']) expect(await count(w.sup, t), t).toBe(0)
    expect(await ok(w.sup.db.from('audit_log').select('id').eq('importer_id', w.imp.company))).toEqual([])
  })
  it('gives forwarders goods without prices and agents cargo value without payment position', async () => {
    const f = ((await ok(w.fwd.db.rpc('manifest', { p_container: container }))) as any[])[0]
    expect(f.quantity).toBe(40); expect(f.value).toBeNull(); expect(f.paid).toBeNull()
    const a = ((await ok(w.agt.db.rpc('manifest', { p_container: container }))) as any[])[0]
    expect(a.value).toBe(400); expect(a.outstanding).toBeNull()
    for (const u of [w.fwd, w.agt]) for (const t of ['products', 'invoices', 'payments']) expect(await count(u, t), t).toBe(0)
  })
  it('protects files the same way as their records', async () => {
    const d = await upload(w.sup, w.imp, 'proforma_invoice')
    const get = (u: User, p: string) => u.db.storage.from('documents').download(p)
    expect((await get(w.imp, d.storage_path)).error).toBeNull()
    for (const u of [stranger, rival, w.sup2, w.fwd, w.agt]) expect((await get(u, d.storage_path)).error).toBeTruthy()
    // Registering someone else's path must not unlock it, and uploads stay in your own folder.
    expect((await stranger.db.from('documents').insert({ doc_type: 'other', title: 'x', storage_path: d.storage_path + '?', importer_id: w.imp.company, uploaded_by_company: stranger.company })).error).toBeTruthy()
    expect((await stranger.db.storage.from('documents').upload(`${w.imp.company}/x.pdf`, Buffer.from('%PDF'), { contentType: 'application/pdf' })).error).toBeTruthy()
  })
})

describe('permissions', () => {
  it('refuses direct writes to status and money fields', async () => {
    expect((await w.sup.db.from('products').update({ status: 'approved' }).eq('id', product)).error).toBeTruthy()
    expect((await w.imp.db.from('invoices').update({ status: 'void' }).neq('status', 'void')).error).toBeTruthy()
    expect((await w.imp.db.from('payments').insert({ importer_id: w.imp.company })).error).toBeTruthy()
    expect((await w.imp.db.from('payments').update({ status: 'confirmed' }).neq('status', 'x')).error).toBeTruthy()
    expect((await w.fwd.db.from('containers').update({ atd: '2026-01-01' }).eq('id', container)).error).toBeTruthy()
    expect((await w.imp.db.from('audit_log').delete().gt('id', 0)).error).toBeTruthy()
    expect((await w.imp.db.from('memberships').insert({ company_id: w.sup.company, user_id: w.imp.id })).error).toBeTruthy()
  })
  it('refuses to create goods for a company that is not a partner', async () => {
    await expect(makeProduct(w.imp, stranger, null)).rejects.toThrow(/partners/)
  })
  it('blocks a supplier from approving its own order, and administrators’ tools from everyone else', async () => {
    expect((await w.sup.db.rpc('review_product', { p_id: product, p_decision: 'approved' })).error).toBeTruthy()
    for (const fn of ['admin_companies', 'admin_users', 'admin_usage', 'admin_audit']) expect((await w.imp.db.rpc(fn)).error, fn).toBeTruthy()
  })
  it('lets staff work but not approve, viewers read but not write, and only the invited email join', async () => {
    const [staff, viewer] = await Promise.all([account(), account()])
    for (const [u, role] of [[staff, 'staff'], [viewer, 'viewer']] as const) await ok(w.imp.db.from('invitations').insert({ company_id: w.imp.company, email: u.email, kind: 'member', role }).select())
    const [inv] = (await ok(staff.db.rpc('my_invitations'))) as { id: string }[]
    expect((await viewer.db.rpc('accept_invitation', { p_id: inv!.id })).error).toBeTruthy()
    await ok(staff.db.rpc('accept_invitation', { p_id: inv!.id }))
    await ok(viewer.db.rpc('accept_invitation', { p_id: ((await ok(viewer.db.rpc('my_invitations'))) as { id: string }[])[0]!.id }))
    const p2 = await makeProduct(w.imp, w.sup, null); await ok(w.sup.db.rpc('submit_product', { p_id: p2.id }))
    expect((await staff.db.rpc('review_product', { p_id: p2.id, p_decision: 'approved' })).error).toBeTruthy()
    expect((await viewer.db.from('products').select('id')).data!.length).toBeGreaterThan(0)
    expect((await viewer.db.from('purchase_orders').insert({ importer_id: w.imp.company, supplier_id: w.sup.company, currency: 'CNY' })).error).toBeTruthy()
  })
})
