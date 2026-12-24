import { useMemo } from 'react'
import { useI18n } from '@/lib/i18n'
import { useCompany } from '@/lib/session'
import { useAct, usePartners, useRows } from '@/lib/data'
import { ok, rpc, supabase } from '@/lib/supabase'
import { uploadProductImage } from '@/lib/files'
import { money, num } from '@/lib/format'
import type { Row } from '@/lib/types'
import { FormDialog, type Field } from './form'
import { Facts, Note } from './ui'

const COLS = ['po_id', 'sku', 'name_en', 'name_zh', 'description_en', 'description_zh', 'unit_price', 'quantity_ordered', 'quantity_packed', 'units_per_carton', 'cartons', 'carton_length_cm', 'carton_width_cm', 'carton_height_cm', 'carton_gross_kg', 'carton_net_kg', 'country_of_origin', 'hs_code', 'expected_dispatch_date', 'remarks']
export function ProductForm({ open, onClose, product, preset }: { open: boolean; onClose: (id?: string) => void; product?: Row; preset?: Row }) {
  const { t } = useI18n(), { cid } = useCompany(), { act } = useAct(), partners = usePartners('importer'), orders = useRows('purchase_orders', { order: 'created_at', enabled: open })
  const initial = useMemo(() => product ?? { currency: 'CNY', units_per_carton: null, country_of_origin: 'CN', importer_id: partners.active.length === 1 ? partners.active[0]!.id : '', ...preset }, [product, partners.active.length, preset?.po_id]) // eslint-disable-line
  if (!open || (!product && partners.isPending)) return null
  const fields = (v: Row): Field[] => [
    { name: 'importer_id', label: t('Customer'), type: 'select', required: true, disabled: Boolean(product || preset?.importer_id), options: partners.active.map((p) => ({ value: p.id, label: p.name })) },
    { name: 'po_id', label: t('Purchase order'), type: 'select', disabled: Boolean(preset?.po_id), hint: t('You can also add it to an order later.'), options: (orders.data ?? []).filter((o) => o.importer_id === v.importer_id && o.currency === v.currency && !['rejected', 'cancelled'].includes(o.status)).map((o) => ({ value: o.id, label: o.po_number })) },
    { name: 'name_zh', label: t('Product name in Chinese') }, { name: 'name_en', label: t('Product name in English'), required: true },
    ...(!product ? [{ name: 'photos', label: t('Photos'), type: 'photos', hint: t('Photos are made smaller before upload to save data.') } as Field] : []),
    { name: 'sku', label: t('SKU or your reference') }, { name: 'currency', label: t('Currency'), type: 'select', required: true, disabled: Boolean(product || preset?.currency), options: ['CNY', 'USD', 'UGX'].map((x) => ({ value: x, label: x })) },
    { name: 'quantity_ordered', label: t('Quantity ordered'), type: 'number', required: true, min: 1, step: '1' }, { name: 'unit_price', label: t('Unit price'), type: 'number', required: true, min: 0, step: '0.0001' },
    { name: 'h1', label: t('Cartons'), type: 'heading' },
    { name: 'units_per_carton', label: t('Units per carton'), type: 'number', required: true, min: 1, step: '1' }, { name: 'cartons', label: t('Number of cartons'), type: 'number', min: 1, step: '1', placeholder: v.quantity_ordered && v.units_per_carton ? String(Math.ceil(v.quantity_ordered / v.units_per_carton)) : '', hint: t('Leave blank to calculate it.') },
    { name: 'carton_length_cm', label: t('Carton length (cm)'), type: 'number', min: 0.1 }, { name: 'carton_width_cm', label: t('Carton width (cm)'), type: 'number', min: 0.1 }, { name: 'carton_height_cm', label: t('Carton height (cm)'), type: 'number', min: 0.1 },
    { name: 'carton_gross_kg', label: t('Gross weight per carton (kg)'), type: 'number', min: 0 }, { name: 'carton_net_kg', label: t('Net weight per carton (kg)'), type: 'number', min: 0 },
    { name: 'h2', label: t('More details'), type: 'heading' },
    { name: 'description_zh', label: t('Description in Chinese'), type: 'textarea' }, { name: 'description_en', label: t('Description in English'), type: 'textarea' },
    { name: 'quantity_packed', label: t('Quantity packed'), type: 'number', min: 0, step: '1' }, { name: 'expected_dispatch_date', label: t('Expected dispatch date'), type: 'date' },
    { name: 'country_of_origin', label: t('Country of origin'), required: true, hint: t('Two-letter code, for example CN') }, { name: 'hs_code', label: t('HS code'), pattern: '[0-9]{4,10}', hint: t('Optional. The importer or clearing agent must check it.') }, { name: 'remarks', label: t('Remarks'), type: 'textarea' },
  ]
  return <FormDialog wide open={open} onClose={() => onClose()} title={product ? t('Edit product') : t('Add product')} submit={t('Save product')} initial={initial} fields={fields}
    note={product?.status === 'approved' && <Note tone="warn">{t('This product is approved. Changing its name, price or quantity sends it back to the importer for approval.')}</Note>}
    extra={(v, set) => { const ctn = v.cartons || (v.quantity_ordered && v.units_per_carton ? Math.ceil(v.quantity_ordered / v.units_per_carton) : 0), cbm = (v.carton_length_cm * v.carton_width_cm * v.carton_height_cm) / 1e6 || 0
      return <div className="space-y-3">{!product && !preset?.po_id && !v.po_id && v.importer_id && <button type="button" className="text-navy-3 underline" onClick={() => void act(async () => { const po = (await ok(supabase.from('purchase_orders').insert({ importer_id: v.importer_id, supplier_id: cid, currency: v.currency }).select('id').single())) as Row; await orders.refetch(); set({ po_id: po.id }) }, 'Order created.')}>{t('Create a new purchase order for this product')}</button>}
        <div className="bg-tint rounded-lg p-3"><Facts cols={4} items={[[t('Total price'), money(Math.round((v.quantity_ordered ?? 0) * (v.unit_price ?? 0) * 100) / 100, v.currency)], [t('Cartons'), num(ctn, 0)], [t('Volume'), `${num(ctn * cbm, 3)} CBM`], [t('Gross weight'), `${num(ctn * (v.carton_gross_kg ?? 0), 1)} kg`]]} /></div></div> }}
    onSubmit={async (v) => {
      const row: Row = Object.fromEntries(COLS.map((k) => [k, v[k] ?? null])); row.cartons = v.cartons || Math.ceil(v.quantity_ordered / v.units_per_carton); row.quantity_packed = v.quantity_packed ?? 0; row.country_of_origin = String(v.country_of_origin).toUpperCase()
      if (product) { await ok(supabase.from('products').update(row).eq('id', product.id).select('id').single()); await act(async () => {}, 'Product saved.'); return }
      const p = (await ok(supabase.from('products').insert({ ...row, description_translated_by: v.description_en && v.description_zh ? 'human' : null, importer_id: v.importer_id, supplier_id: cid, currency: v.currency }).select('id').single())) as Row
      let failed = false
      for (const f of v.photos ?? []) await uploadProductImage(cid, p.id, f).catch(() => { failed = true })
      await act(async () => { if (failed) throw new Error('The product was saved, but a photo failed to upload. Add it again from the product page.') }, 'Product saved.')
      onClose(p.id)
    }} />
}
export const submitProduct = (id: string) => rpc('submit_product', { p_id: id })
