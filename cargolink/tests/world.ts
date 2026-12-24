/** Builds a private set of companies per test file, so files run in parallel without touching each other. */
import { randomUUID } from 'node:crypto'
import type { SupabaseClient } from '@supabase/supabase-js'
import { ok, serviceClient, signIn } from '../scripts/env'

export { ok }
export const day = (n: number) => new Date(Date.now() + n * 864e5).toISOString().slice(0, 10)
export const at = (n: number) => new Date(Date.now() + n * 864e5).toISOString()
export type User = { db: SupabaseClient; company: string; email: string; id: string }
type Kind = 'importer' | 'supplier' | 'forwarder' | 'agent'

export async function account(): Promise<Omit<User, 'company'>> {
  const email = `t-${randomUUID()}@test.example`, password = randomUUID()
  const { data, error } = await serviceClient().auth.admin.createUser({ email, password, email_confirm: true, user_metadata: { full_name: 'Test' } })
  if (error) throw error
  return { email, id: data.user.id, db: await signIn(email, password) }
}
export async function newCompany(type: Kind): Promise<User> {
  const a = await account()
  const company = (await ok(a.db.rpc('create_company', { p_name: `Test ${type}`, p_type: type, p_country: type === 'importer' || type === 'agent' ? 'UG' : 'CN' }))) as string
  return { ...a, company }
}
export async function link(importer: User, partner: User, partner_type: Kind) {
  await ok(importer.db.from('invitations').insert({ company_id: importer.company, email: partner.email, kind: 'partner', partner_type }).select())
  const inv = (await ok(partner.db.rpc('my_invitations'))) as { id: string }[]
  await ok(partner.db.rpc('accept_invitation', { p_id: inv[0]!.id, p_company: partner.company }))
}
export async function rates(imp: User, cny = 500, usd = 3700) {
  await ok(imp.db.from('exchange_rates').insert([{ importer_id: imp.company, currency: 'CNY', rate_to_ugx: cny, effective_date: day(-200) }, { importer_id: imp.company, currency: 'USD', rate_to_ugx: usd, effective_date: day(-200) }]).select())
}
export async function world() {
  const [imp, sup, sup2, fwd, agt] = await Promise.all([newCompany('importer'), newCompany('supplier'), newCompany('supplier'), newCompany('forwarder'), newCompany('agent')])
  await rates(imp)
  await link(imp, sup, 'supplier'); await link(imp, sup2, 'supplier'); await link(imp, fwd, 'forwarder'); await link(imp, agt, 'agent')
  return { imp, sup, sup2, fwd, agt }
}
export async function makePo(imp: User, sup: User) {
  return ((await ok(imp.db.from('purchase_orders').insert({ importer_id: imp.company, supplier_id: sup.company, currency: 'CNY' }).select('id').single())) as { id: string }).id
}
export async function makeProduct(imp: User, sup: User, po_id: string | null, over: object = {}) {
  return (await ok(sup.db.from('products').insert({ importer_id: imp.company, supplier_id: sup.company, po_id, name_en: 'Lamp', name_zh: '灯', currency: 'CNY', unit_price: 10, quantity_ordered: 100, units_per_carton: 10, cartons: 10,
    carton_length_cm: 50, carton_width_cm: 40, carton_height_cm: 50, carton_gross_kg: 5, ...over }).select().single())) as Record<string, any> & { id: string }
}
export async function approved(imp: User, sup: User, over: object = {}) {
  const po = await makePo(imp, sup); const p = await makeProduct(imp, sup, po, over)
  await ok(sup.db.rpc('submit_order', { p_id: po })); await ok(imp.db.rpc('review_order', { p_id: po, p_decision: 'approved' }))
  return { po, product: p.id }
}
export const makeContainer = async (fwd: User, importers: User[]) =>
  (await ok(fwd.db.rpc('create_container', { p_company: fwd.company, p_importers: importers.map((i) => i.company), p: { container_type: '40HC', route_code: 'mombasa_port' } }))) as string
export const loadItem = async (fwd: User, container_id: string, product_id: string, quantity: number) =>
  (await ok(fwd.db.from('container_items').insert({ container_id, product_id, quantity }).select().single())) as { id: string; cartons: number }
export async function invoice(imp: User, sup: User, amount: number, over: object = {}) {
  const i = (await ok(sup.db.from('invoices').insert({ importer_id: imp.company, supplier_id: sup.company, invoice_number: randomUUID().slice(0, 8), currency: 'CNY', amount, ...over }).select('id').single())) as { id: string }
  await ok(imp.db.rpc('review_invoice', { p_id: i.id, p_decision: 'approved' }))
  return i.id
}
export const pay = (by: User, imp: User, sup: User, amount: number, allocations: object[] = [], over: object = {}) =>
  by.db.rpc('record_payment', { p_company: by.company, p_importer: imp.company, p_supplier: sup.company, p_type: 'partial', p_currency: 'CNY', p_amount: amount, p_method: 'bank_transfer', p_paid_on: day(-1), p_allocations: allocations, ...over })
export const upload = async (by: User, imp: User, doc_type: string, links: object = {}) => {
  const storage_path = `${by.company}/${randomUUID()}.pdf`
  const up = await by.db.storage.from('documents').upload(storage_path, Buffer.from('%PDF-1.4 test'), { contentType: 'application/pdf' })
  if (up.error) throw up.error
  return (await ok(by.db.from('documents').insert({ doc_type, title: doc_type, storage_path, importer_id: imp.company, uploaded_by_company: by.company, ...links }).select().single())) as { id: string; storage_path: string }
}
