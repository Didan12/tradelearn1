/**
 * Fictional demonstration data. Every company, person, container, bank reference and customs
 * reference below is invented and labelled "Demo".
 *
 * The script signs in as each demo user and works through the same API as the app, so the seed
 * also proves that each role can do its job. Only account creation uses the service key.
 */
import { readFileSync } from 'node:fs'
import { randomUUID } from 'node:crypto'
import type { SupabaseClient } from '@supabase/supabase-js'
import { jsPDF } from 'jspdf'
import { isLocal, ok, serviceClient, signIn } from './env'

const PASSWORD = process.env.SEED_DEMO_PASSWORD ?? (isLocal ? 'CargoDemo2026!' : '')
if (!PASSWORD) throw new Error('Set SEED_DEMO_PASSWORD before seeding a hosted project.')

const day = (n: number) => new Date(Date.now() + n * 864e5).toISOString().slice(0, 10)
const at = (n: number, h = 6) => `${day(n)}T${String(h).padStart(2, '0')}:00:00Z`
const admin = serviceClient()

const people = {
  owner: ['owner@nakawa.example', 'Sarah Namukasa', 'en'],
  staff: ['stores@nakawa.example', 'Brian Okello', 'lg'],
  gz: ['sales@liwan-lighting.example', '陈丽 Chen Li', 'zh'],
  yw: ['sales@futian-home.example', '王伟 Wang Wei', 'zh'],
  fwd: ['ops@pearlriver-freight.example', 'Zhang Min', 'en'],
  agent: ['desk@kampala-clearing.example', 'Peter Mugisha', 'en'],
  other: ['owner@mbarara-agro.example', 'Grace Tumwine', 'en'],
  admin: ['admin@cargolink.example', 'Platform Admin', 'en'],
} as const
type Who = keyof typeof people

const { data: existing } = await admin.from('profiles').select('id').eq('email', people.owner[0]).maybeSingle()
if (existing) { console.log('Demo data already exists. Nothing changed.'); process.exit(0) }

const ids = {} as Record<Who, string>
for (const [k, [email, full_name, locale]] of Object.entries(people) as [Who, readonly [string, string, string]][]) {
  const { data, error } = await admin.auth.admin.createUser({ email, password: PASSWORD, email_confirm: true, user_metadata: { full_name, locale } })
  if (error) throw error
  ids[k] = data.user.id
}
const c = {} as Record<Who, SupabaseClient>
await Promise.all((Object.keys(people) as Who[]).map(async (k) => { c[k] = await signIn(people[k][0], PASSWORD) }))
const rpc = (who: Who, fn: string, args: object) => ok(c[who].rpc(fn, args))

// ---- companies
const company = (who: Who, p_name: string, p_type: string, p_country: string, p_city: string, p_phone: string, p_name_zh?: string) =>
  rpc(who, 'create_company', { p_name, p_type, p_country, p_city, p_phone, p_name_zh }) as Promise<string>
const nak = await company('owner', 'Nakawa Home & Living Ltd (Demo)', 'importer', 'UG', 'Kampala', '+256700000101')
const mba = await company('other', 'Mbarara Agro Tools Ltd (Demo)', 'importer', 'UG', 'Mbarara', '+256700000102')
const gz = await company('gz', 'Guangzhou Liwan Lighting Co. (Demo)', 'supplier', 'CN', 'Guangzhou', '+8613800000101', '广州荔湾照明有限公司(演示)')
const yw = await company('yw', 'Yiwu Futian Homeware Co. (Demo)', 'supplier', 'CN', 'Yiwu', '+8613800000102', '义乌福田家居用品有限公司(演示)')
const fwd = await company('fwd', 'Pearl River Freight (Demo)', 'forwarder', 'CN', 'Guangzhou', '+8613800000103', '珠江货运(演示)')
const agt = await company('agent', 'Kampala Clearing Partners (Demo)', 'agent', 'UG', 'Kampala', '+256700000103')
await ok(admin.from('companies').update({ is_demo: true }).in('id', [nak, mba, gz, yw, fwd, agt]).select())
await ok(admin.from('company_subscriptions').update({ plan_code: 'growth', status: 'active', renews_on: day(200) }).in('company_id', [nak, fwd]).select())

// ---- partners and staff join by invitation
async function invite(importer: string, by: Who, who: Who, partner: string, type: string) {
  await ok(c[by].from('invitations').insert({ company_id: importer, email: people[who][0], kind: 'partner', partner_type: type }).select())
  const [inv] = (await ok(c[who].rpc('my_invitations'))) as { id: string }[]
  await rpc(who, 'accept_invitation', { p_id: inv!.id, p_company: partner })
}
await invite(nak, 'owner', 'gz', gz, 'supplier'); await invite(nak, 'owner', 'yw', yw, 'supplier')
await invite(nak, 'owner', 'fwd', fwd, 'forwarder'); await invite(nak, 'owner', 'agent', agt, 'agent')
await invite(mba, 'other', 'yw', yw, 'supplier'); await invite(mba, 'other', 'fwd', fwd, 'forwarder')
await ok(c.owner.from('invitations').insert({ company_id: nak, email: people.staff[0], kind: 'member', role: 'staff' }).select())
const [si] = (await ok(c.staff.rpc('my_invitations'))) as { id: string }[]
await rpc('staff', 'accept_invitation', { p_id: si!.id })

// ---- exchange rates (invented, entered by hand like any other rate)
for (const [who, imp] of [['owner', nak], ['other', mba]] as const)
  await ok(c[who].from('exchange_rates').insert([
    { importer_id: imp, currency: 'CNY', rate_to_ugx: 512, effective_date: day(-150), source: 'Demo rate' },
    { importer_id: imp, currency: 'USD', rate_to_ugx: 3690, effective_date: day(-150), source: 'Demo rate' },
    { importer_id: imp, currency: 'CNY', rate_to_ugx: 518.5, effective_date: day(-30), source: 'Demo rate' },
    { importer_id: imp, currency: 'USD', rate_to_ugx: 3715, effective_date: day(-30), source: 'Demo rate' },
  ]).select())

// ---- orders and products
async function order(by: Who, importer_id: string, supplier_id: string, po_number: string, offset: number) {
  const [po] = await ok(c[by].from('purchase_orders').insert({ importer_id, supplier_id, currency: 'CNY', po_number, order_date: day(offset), expected_dispatch_date: day(offset + 25) }).select('id')) as { id: string }[]
  return po!.id
}
type P = { sku: string; en: string; zh: string; d: string; dz: string; price: number; qty: number; upc: number; dim: [number, number, number]; kg: [number, number]; hs?: string; img: string }
async function product(by: Who, importer_id: string, supplier_id: string, po_id: string, p: P) {
  const [row] = await ok(c[by].from('products').insert({
    importer_id, supplier_id, po_id, sku: p.sku, name_en: p.en, name_zh: p.zh, description_en: p.d, description_zh: p.dz, description_translated_by: 'human', currency: 'CNY',
    unit_price: p.price, quantity_ordered: p.qty, units_per_carton: p.upc, cartons: Math.ceil(p.qty / p.upc),
    carton_length_cm: p.dim[0], carton_width_cm: p.dim[1], carton_height_cm: p.dim[2], carton_gross_kg: p.kg[0], carton_net_kg: p.kg[1], hs_code: p.hs,
  }).select('id')) as { id: string }[]
  const path = `${supplier_id}/${row!.id}/${randomUUID()}.jpg`, thumb = `${supplier_id}/${row!.id}/${randomUUID()}-thumb.jpg`
  const file = readFileSync(new URL(`./demo-images/${p.img}.jpg`, import.meta.url))
  for (const f of [path, thumb]) await ok(c[by].storage.from('product-images').upload(f, file, { contentType: 'image/jpeg' }) as never)
  await ok(c[by].from('product_images').insert({ product_id: row!.id, path, thumb_path: thumb }).select())
  return row!.id
}
const po1 = await order('owner', nak, gz, 'PO-NHL-0101', -120)
const panel = await product('gz', nak, gz, po1, { sku: 'LW-P18', en: 'LED panel light 18W', zh: 'LED面板灯 18W', d: 'Square surface panel, 6500K, 220–240V.', dz: '方形明装面板灯,6500K,220–240V。', price: 21.5, qty: 3000, upc: 20, dim: [52, 32, 30], kg: [9.8, 8.6], hs: '940511', img: 'led-panel' })
const street = await product('gz', nak, gz, po1, { sku: 'LW-S100', en: 'Solar street light 100W', zh: '太阳能路灯 100W', d: 'Integrated panel, remote control, bracket included.', dz: '一体化太阳能板,含遥控器和支架。', price: 138, qty: 600, upc: 4, dim: [68, 38, 42], kg: [17.5, 15.2], hs: '940541', img: 'street-light' })
const po2 = await order('owner', nak, yw, 'PO-NHL-0102', -115)
const cook = await product('yw', nak, yw, po2, { sku: 'FT-C08', en: 'Stainless cookware set, 8 pieces', zh: '不锈钢锅具 8件套', d: 'Encapsulated base, glass lids.', dz: '复合底,玻璃盖。', price: 96, qty: 800, upc: 4, dim: [60, 40, 38], kg: [16.4, 14.8], hs: '732393', img: 'cookware' })
const flask = await product('yw', nak, yw, po2, { sku: 'FT-F10', en: 'Vacuum flask 1 L', zh: '真空保温壶 1升', d: 'Double-wall steel, 12 hours hot.', dz: '双层不锈钢,保温12小时。', price: 23.8, qty: 2400, upc: 24, dim: [58, 40, 32], kg: [13.2, 11.9], hs: '961700', img: 'flask' })
const po3 = await order('gz', nak, gz, 'PO-NHL-0118', -48)
const chand = await product('gz', nak, gz, po3, { sku: 'LW-CH5', en: 'Five-arm chandelier', zh: '五头吊灯', d: 'E14 holders, brass finish.', dz: 'E14灯头,黄铜饰面。', price: 175, qty: 240, upc: 2, dim: [66, 66, 34], kg: [11.5, 9.4], img: 'chandelier' })
const reel = await product('gz', nak, gz, po3, { sku: 'LW-R30', en: 'Extension cable reel 30 m', zh: '电缆卷盘 30米', d: 'Four sockets, thermal cut-out.', dz: '四位插座,过热保护。', price: 64, qty: 500, upc: 4, dim: [48, 40, 36], kg: [18, 16.4], hs: '854442', img: 'cable-reel' })
const po4 = await order('yw', mba, yw, 'PO-MAT-0007', -45)
const hoe = await product('yw', mba, yw, po4, { sku: 'FT-H2', en: 'Forged garden hoe', zh: '锻造锄头', d: 'Forged steel head with handle.', dz: '锻钢锄头带木柄。', price: 17.2, qty: 2000, upc: 20, dim: [110, 28, 24], kg: [27, 25], hs: '820130', img: 'hoe' })
const po5 = await order('owner', nak, yw, 'PO-NHL-0125', -6)
await product('yw', nak, yw, po5, { sku: 'FT-B45', en: 'Storage box with lid 45 L', zh: '带盖收纳箱 45升', d: 'Stackable, clip lid.', dz: '可叠放,卡扣盖。', price: 18.9, qty: 1500, upc: 10, dim: [62, 44, 58], kg: [14, 12.5], img: 'storage-box' })
await product('yw', nak, yw, po5, { sku: 'FT-U60', en: 'Windproof umbrella', zh: '防风雨伞', d: 'Eight fibreglass ribs.', dz: '八根玻璃纤维伞骨。', price: 12.4, qty: 3600, upc: 60, dim: [64, 30, 30], kg: [21, 19.5], img: 'umbrella' })

for (const [sup, imp, po] of [['gz', 'owner', po1], ['yw', 'owner', po2], ['gz', 'owner', po3], ['yw', 'other', po4]] as const) {
  await rpc(sup, 'submit_order', { p_id: po }); await rpc(imp, 'review_order', { p_id: po, p_decision: 'approved' })
}
await rpc('yw', 'submit_order', { p_id: po5 }) // left waiting for the importer
const packed = async (who: Who, id: string, quantity_packed: number, quantity_dispatched: number) => ok(c[who].from('products').update({ quantity_packed, quantity_dispatched }).eq('id', id).select())
await packed('gz', panel, 3000, 3000); await packed('gz', street, 600, 600); await packed('yw', cook, 800, 800); await packed('yw', flask, 2400, 2400)
await packed('gz', chand, 240, 240); await packed('gz', reel, 300, 0); await packed('yw', hoe, 2000, 2000)
await ok(c.owner.from('product_pricing').insert([[panel, 24000], [street, 142000], [cook, 118000], [flask, 27500], [chand, 165000], [reel, 62000]].map(([product_id, selling_price_ugx]) => ({ product_id, importer_id: nak, selling_price_ugx }))).select())

// ---- documents: plain PDFs that say they are not real
function pdf(title: string, lines: string[]) {
  const d = new jsPDF()
  d.setFontSize(18).text(title, 20, 30); d.setFontSize(11).setTextColor(180, 60, 0).text('FICTIONAL DEMONSTRATION DOCUMENT. NOT ISSUED BY ANY AUTHORITY OR BANK.', 20, 40)
  d.setTextColor(40).text(lines, 20, 54)
  return Buffer.from(d.output('arraybuffer'))
}
async function doc(who: Who, comp: string, doc_type: string, title: string, links: object) {
  const storage_path = `${comp}/${randomUUID()}.pdf`, body = pdf(title, ['CargoLink Uganda demo workspace', 'Use this file only to see how documents are attached.'])
  await ok(c[who].storage.from('documents').upload(storage_path, body, { contentType: 'application/pdf' }) as never)
  const [r] = await ok(c[who].from('documents').insert({ doc_type, title, storage_path, mime_type: 'application/pdf', size_bytes: body.length, importer_id: nak, uploaded_by_company: comp, ...links }).select('id')) as { id: string }[]
  return r!.id
}

// ---- invoices and payments
async function invoice(who: Who, importer_id: string, supplier_id: string, po_id: string, invoice_number: string, amount: number, issued: number, due: number, approver?: Who) {
  const [i] = await ok(c[who].from('invoices').insert({ importer_id, supplier_id, po_id, invoice_number, currency: 'CNY', amount, issue_date: day(issued), due_date: day(due) }).select('id')) as { id: string }[]
  if (approver) await rpc(approver, 'review_invoice', { p_id: i!.id, p_decision: 'approved' })
  return i!.id
}
const i1 = await invoice('gz', nak, gz, po1, 'LW-INV-2201', 147300, -112, -60, 'owner')
const i2 = await invoice('yw', nak, yw, po2, 'FT-INV-0871', 133920, -108, -50, 'owner')
const i3 = await invoice('gz', nak, gz, po3, 'LW-INV-2260', 74000, -40, 5, 'owner')
await invoice('yw', nak, yw, po5, 'FT-INV-0912', 72990, -2, 40)
const i4 = await invoice('yw', mba, yw, po4, 'FT-INV-0899', 34400, -38, 10, 'other')
const pay = (who: Who, company: string, importer: string, supplier: string, type: string, currency: string, amount: number, on: number, ref: string, allocations: object[], fx?: number) =>
  rpc(who, 'record_payment', { p_company: company, p_importer: importer, p_supplier: supplier, p_type: type, p_currency: currency, p_amount: amount, p_method: 'bank_transfer', p_paid_on: day(on), p_reference: ref, p_allocations: allocations, p_fx: fx }) as Promise<string>
const yes = (who: Who, p_id: string) => rpc(who, 'review_payment', { p_id, p_decision: 'confirmed' })
const a = await pay('owner', nak, nak, gz, 'deposit', 'CNY', 44190, -110, 'DEMO-TT-1001', [{ invoice_id: i1, amount: 44190 }], 511); await yes('gz', a)
const b = await pay('owner', nak, nak, gz, 'final', 'CNY', 103110, -70, 'DEMO-TT-1009', [{ invoice_id: i1, amount: 103110 }]); await yes('gz', b)
const d1 = await pay('owner', nak, nak, yw, 'partial', 'CNY', 80000, -95, 'DEMO-TT-1004', [{ invoice_id: i2, amount: 80000 }]); await yes('yw', d1)
await doc('owner', nak, 'supplier_receipt', 'Transfer advice DEMO-TT-1004', { supplier_id: yw, payment_id: d1 })
await pay('owner', nak, nak, yw, 'partial', 'CNY', 30000, -4, 'DEMO-TT-1031', [{ invoice_id: i2, amount: 30000 }]) // still waiting for the supplier
const u = await pay('owner', nak, nak, gz, 'deposit', 'USD', 3200, -35, 'DEMO-TT-1022', [{ invoice_id: i3, amount: 3200 }]); await yes('gz', u)
await pay('gz', gz, nak, gz, 'partial', 'CNY', 15000, -3, 'LW-RCV-318', [{ invoice_id: i3, amount: 15000 }]) // recorded by the supplier, waiting for the importer
await pay('owner', nak, nak, gz, 'partial', 'CNY', 15000, -3, 'DEMO-TT-1033', []) // the same transfer seen from the other side: ready to reconcile
const g = await pay('other', mba, mba, yw, 'deposit', 'CNY', 10320, -36, 'DEMO-TT-7001', [{ invoice_id: i4, amount: 10320 }]); await yes('yw', g)

// ---- containers
const container = (importers: string[], p: object) => rpc('fwd', 'create_container', { p_company: fwd, p_importers: importers, p }) as Promise<string>
const load = (container_id: string, items: [string, number][]) => ok(c.fwd.from('container_items').insert(items.map(([product_id, quantity]) => ({ container_id, product_id, quantity }))).select())
const base = { shipping_line: 'Demo Ocean Line', port_of_loading: 'Nansha, Guangzhou', port_of_discharge: 'Mombasa, Kenya', final_destination: 'Kampala, Uganda' }
const c1 = await container([nak], { ...base, shipment_ref: 'PRF-0051', container_number: 'DEMU1000018', container_type: '40HC', route_code: 'mombasa_port', vessel_name: 'MV Demo Pearl', voyage: '014W', bl_reference: 'DEMO-BL-5101', etd: day(-88), eta: day(-58) })
const c2 = await container([nak], { ...base, shipment_ref: 'PRF-0063', container_number: 'DEMU1000023', container_type: '40HC', route_code: 'mombasa_bonded', vessel_name: 'MV Demo Lotus', voyage: '021W', bl_reference: 'DEMO-BL-5127', etd: day(-52), eta: day(-20) })
const c3 = await container([nak, mba], { ...base, shipment_ref: 'PRF-0071', container_number: 'DEMU1000039', container_type: '40GP', route_code: 'mombasa_bonded', vessel_name: 'MV Demo Crane', voyage: '025W', bl_reference: 'DEMO-BL-5140', etd: day(-24), eta: day(6) })
const c4 = await container([nak], { ...base, shipment_ref: 'PRF-0078', container_type: '20GP', route_code: 'mombasa_port', etd: day(12), eta: day(44) })
await load(c1, [[panel, 3000], [cook, 500], [flask, 1200]])
await load(c2, [[street, 600], [cook, 300], [flask, 700]])
await load(c3, [[chand, 240], [flask, 500], [hoe, 2000]])
await load(c4, [[reel, 300]])
for (const k of [c1, c2, c3]) await rpc('owner', 'assign_agent', { p_container: k, p_importer: nak, p_agent: agt })

const route = ['po_created', 'supplier_preparing', 'goods_packed', 'dispatched_to_warehouse', 'received_at_warehouse', 'container_loading', 'departed_china', 'in_transit', 'arrived_port']
const mark = (who: Who, k: string, m: string, d: number, loc?: string, kind = 'confirmed') => rpc(who, 'record_milestone', { p_container: k, p_milestone: m, p_kind: kind, p_at: at(d), p_location: loc })
const where: Record<string, string> = { received_at_warehouse: 'Guangzhou warehouse', container_loading: 'Guangzhou warehouse', departed_china: 'Nansha', in_transit: 'Indian Ocean', arrived_port: 'Mombasa' }
async function run(k: string, days: number[]) { for (const [i, d] of days.entries()) await mark('fwd', k, route[i]!, d, where[route[i]!]) }
await run(c1, [-120, -114, -100, -98, -95, -91, -87, -80, -57])
await run(c2, [-115, -110, -72, -66, -62, -56, -51, -44, -17])
await run(c3, [-48, -42, -33, -31, -29, -27, -23, -15])
await run(c4, [-48, -42])
await mark('fwd', c3, 'arrived_port', 6, 'Mombasa', 'estimated')

// ---- expenses. Duties are invented figures typed in as if from an assessment notice.
async function expense(who: Who, comp: string, container_id: string, category: string, currency: string, amount: number, on: number, payee: string, extra: object = {}) {
  const [e] = await ok(c[who].from('expenses').insert({ importer_id: nak, recorded_by_company: comp, container_id, category, currency, amount, incurred_on: day(on), payee, recoverable: null, allocation_method: null, ...extra }).select('id')) as { id: string }[]
  return e!.id
}
async function settle(e: string, amount: number, on: number, ref: string, confirm = true, who: Who = 'owner', comp = nak) {
  const p = await rpc(who, 'record_expense_payment', { p_company: comp, p_expense: e, p_amount: amount, p_method: 'bank_transfer', p_paid_on: day(on), p_reference: ref })
  if (confirm) await rpc('owner', 'review_expense_payment', { p_id: p, p_decision: 'confirmed' })
}
await settle(await expense('fwd', fwd, c1, 'international_freight', 'USD', 3850, -87, 'Pearl River Freight (Demo)'), 3850, -80, 'DEMO-EXP-1')
await settle(await expense('fwd', fwd, c1, 'container_loading', 'CNY', 2600, -91, 'Pearl River Freight (Demo)'), 2600, -80, 'DEMO-EXP-2')
await settle(await expense('owner', nak, c1, 'cargo_insurance', 'USD', 310, -88, 'Demo Insurance'), 310, -88, 'DEMO-EXP-3')
await settle(await expense('owner', nak, c1, 'inland_transport', 'USD', 2300, -40, 'Demo Haulage'), 2300, -36, 'DEMO-EXP-4')
await settle(await expense('fwd', fwd, c2, 'international_freight', 'USD', 3920, -51, 'Pearl River Freight (Demo)'), 2000, -40, 'DEMO-EXP-5')
await expense('owner', nak, c2, 'inland_transport', 'USD', 2350, -10, 'Demo Haulage', { is_estimate: true })
await expense('fwd', fwd, c3, 'international_freight', 'USD', 1750, -23, 'Pearl River Freight (Demo)', { is_estimate: true })

const clear = async (k: string) => (await ok(c.agent.from('clearances').select('id').eq('container_id', k).eq('importer_id', nak).single()) as { id: string }).id
const k1 = await clear(c1), k2 = await clear(c2)
const st = (id: string, p_status: string, d: number, p_note?: string) => rpc('agent', 'set_clearance_status', { p_id: id, p_status, p_on: day(d), p_note })
await ok(c.agent.from('clearances').update({ declaration_ref: 'DEMO-DECL-0001', declared_value: 31800, declared_currency: 'USD' }).eq('id', k1).select())
await st(k1, 'declaration_submitted', -55)
const tax = (k: string, category: string, amount: number, d: number) => expense('agent', agt, k, category, 'UGX', amount, d, category === 'clearing_agent_fee' ? 'Kampala Clearing Partners (Demo)' : 'Revenue authority')
const t1 = [await tax(c1, 'import_duty', 23400000, -53), await tax(c1, 'import_vat', 25600000, -53), await tax(c1, 'other_taxes', 2950000, -53)]
await st(k1, 'assessment_received', -53)
for (const [i, amt] of [23400000, 25600000, 2950000].entries()) await settle(t1[i]!, amt, -50, `DEMO-TAX-${i + 1}`)
await st(k1, 'taxes_fully_paid', -50)
await settle(await tax(c1, 'clearing_agent_fee', 1800000, -48), 1800000, -42, 'DEMO-EXP-6')
await settle(await expense('agent', agt, c1, 'port_charges', 'USD', 420, -50, 'Demo Port Services'), 420, -48, 'DEMO-EXP-7')
await mark('agent', c1, 'customs_in_progress', -55, 'Mombasa')
await doc('agent', agt, 'customs_declaration', 'Customs declaration DEMO-DECL-0001', { clearance_id: k1 })
await doc('agent', agt, 'customs_release', 'Release note DEMO-REL-0001', { clearance_id: k1 })
await ok(c.agent.from('clearances').update({ release_reference: 'DEMO-REL-0001' }).eq('id', k1).select())
await st(k1, 'customs_released', -46); await mark('agent', c1, 'customs_released', -46, 'Mombasa'); await st(k1, 'clearance_completed', -45)
await mark('fwd', c1, 'inland_transport', -44, 'Malaba border'); await mark('owner', c1, 'delivered', -38, 'Kampala warehouse')
const lines = await ok(c.owner.rpc('manifest', { p_container: c1 })) as { item_id: string; quantity: number; product_id: string }[]
for (const l of lines) await rpc('staff', 'record_receipt', l.product_id === flask ? { p_item: l.item_id, p_received: 1188, p_damaged: 6, p_note: 'One carton short, six dented.' } : { p_item: l.item_id, p_received: l.quantity, p_damaged: 0 })

await mark('fwd', c2, 'inland_transport', -12, 'Malaba border'); await mark('agent', c2, 'customs_in_progress', -9, 'Kampala bonded warehouse')
await ok(c.agent.from('clearances').update({ declaration_ref: 'DEMO-DECL-0002', declared_value: 24100, declared_currency: 'USD' }).eq('id', k2).select())
await st(k2, 'declaration_submitted', -9)
const duty2 = await tax(c2, 'import_duty', 17900000, -7); await tax(c2, 'import_vat', 19300000, -7); await tax(c2, 'other_taxes', 2100000, -7)
await st(k2, 'assessment_received', -7); await settle(duty2, 10000000, -5, 'DEMO-TAX-9'); await st(k2, 'taxes_partially_paid', -5)
await tax(c2, 'clearing_agent_fee', 1800000, -5)
await settle(await expense('agent', agt, c2, 'storage_demurrage', 'USD', 260, -4, 'Demo Bonded Warehouse'), 260, -3, 'DEMO-EXP-9', false, 'agent', agt)

await doc('fwd', fwd, 'bill_of_lading', 'Bill of lading DEMO-BL-5127', { container_id: c2 })
await doc('gz', gz, 'commercial_invoice', 'Commercial invoice LW-INV-2201', { invoice_id: i1, po_id: po1, container_id: c2 })
await doc('gz', gz, 'packing_list', 'Packing list PO-NHL-0101', { po_id: po1, container_id: c2 })
await doc('fwd', fwd, 'bill_of_lading', 'Bill of lading DEMO-BL-5140', { container_id: c3 })

// ---- conversation
const say = (who: Who, author: string, partner: string, body: string, body_lang: string, translation: string | null, links: object, topic = 'general') =>
  ok(c[who].from('comments').insert({ importer_id: nak, partner_id: partner, author_company_id: author, body, body_lang, translation, translation_source: translation ? 'human' : null, topic, ...links }).select())
await say('owner', nak, gz, 'Can you do CNY 60 for the cable reel if we take 800?', 'en', '如果我们订800个,电缆卷盘可以做到60元吗?', { product_id: reel }, 'price_change')
await say('gz', gz, gz, '800个可以做62元,包装不变。', 'zh', 'For 800 we can offer 62 yuan with the same packing.', { product_id: reel }, 'price_change')
await say('staff', nak, yw, 'One carton of flasks was missing and six were dented. Photos to follow.', 'en', null, { po_id: po2 }, 'missing_damaged')
await say('owner', nak, fwd, 'Any news on the arrival date in Mombasa?', 'en', null, { container_id: c3 }, 'delay')

// The history above is old news, so only the most recent notices start unread.
await Promise.all([nak, mba, gz, yw, fwd, agt].map(async (id) => {
  const all = await ok(admin.from('notifications').select('id').eq('company_id', id).order('created_at', { ascending: false })) as { id: string }[]
  if (all.length > 6) await ok(admin.from('notifications').update({ read_at: new Date().toISOString() }).in('id', all.slice(6).map((n) => n.id)).select('id'))
}))

console.log(`\nDemo data ready. All companies and people are fictional.\nPassword for every account: ${isLocal ? PASSWORD : '(the SEED_DEMO_PASSWORD you set)'}\n`)
for (const [k, [email]] of Object.entries(people)) console.log(`  ${k.padEnd(6)} ${email}`)
console.log(`\nTo open the admin area: npm run make-admin -- ${people.admin[0]}`)
process.exit(0)
