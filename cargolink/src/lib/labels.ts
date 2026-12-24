/** Database codes to English text. The text is then translated like any other string. */
export const LABELS: Record<string, string> = {
  importer: 'Importer', supplier: 'Supplier', forwarder: 'Freight forwarder', agent: 'Clearing agent',
  viewer: 'Viewer', staff: 'Staff', manager: 'Manager', owner: 'Owner',
  draft: 'Draft', submitted: 'Waiting for approval', approved: 'Approved', changes_requested: 'Changes requested', rejected: 'Rejected', cancelled: 'Cancelled', void: 'Cancelled', matched: 'Matched',
  unpaid: 'Unpaid', partially_paid: 'Partially paid', fully_paid: 'Fully paid', awaiting_confirmation: 'Awaiting confirmation', disputed: 'Disputed', confirmed: 'Confirmed',
  deposit: 'Deposit', advance: 'Advance payment', partial: 'Partial payment', final: 'Final payment',
  bank_transfer: 'Bank transfer', mobile_money: 'Mobile money', alipay: 'Alipay', wechat_pay: 'WeChat Pay', cash: 'Cash', letter_of_credit: 'Letter of credit', other: 'Other',
  po_created: 'Purchase order created', supplier_preparing: 'Supplier preparing goods', goods_packed: 'Goods packed', dispatched_to_warehouse: 'Sent to consolidation warehouse', received_at_warehouse: 'Received at warehouse',
  container_loading: 'Container loading', departed_china: 'Departed China', in_transit: 'In transit', arrived_port: 'Arrived at destination port', customs_in_progress: 'Customs clearance in progress', customs_released: 'Customs released',
  inland_transport: 'Inland transport to Uganda', delivered: 'Delivered',
  awaiting_documentation: 'Awaiting documentation', declaration_submitted: 'Declaration submitted', assessment_received: 'Assessment received', taxes_partially_paid: 'Taxes partially paid', taxes_fully_paid: 'Taxes fully paid',
  inspection_pending: 'Inspection pending', clearance_completed: 'Clearance completed',
  released: 'Released', partially_released: 'Partially released', not_released: 'Not released', packed: 'Packed', partially_packed: 'Partly packed', not_packed: 'Not packed', dispatched: 'Dispatched',
  not_delivered: 'Not delivered', received: 'Received and counted', short_received: 'Received short',
  china_warehouse: 'China warehouse charges', china_transport: 'Transport in China', international_freight: 'International freight', cargo_insurance: 'Cargo insurance', port_charges: 'Port charges',
  import_duty: 'Import duty', import_vat: 'Import VAT', other_taxes: 'Other taxes and levies', clearing_agent_fee: 'Clearing agent fee', storage_demurrage: 'Storage and demurrage',
  value: 'Purchase value', weight: 'Weight', cbm: 'CBM', quantity: 'Quantity', manual: 'Manual',
  proforma_invoice: 'Proforma invoice', commercial_invoice: 'Commercial invoice', supplier_receipt: 'Supplier receipt', packing_list: 'Packing list', bill_of_lading: 'Bill of lading', certificate_of_origin: 'Certificate of origin',
  insurance_certificate: 'Insurance certificate', customs_declaration: 'Customs declaration', tax_receipt: 'Tax payment receipt', customs_release: 'Customs release document', delivery_note: 'Delivery note', photo: 'Photograph', freight_invoice: 'Freight invoice',
  general: 'General', price_change: 'Price change', approval: 'Approval', missing_damaged: 'Missing or damaged goods', delay: 'Shipping delay', documents: 'Documents',
  mombasa_port: 'Mombasa, cleared at port, then road', mombasa_bonded: 'Mombasa, bonded transit, cleared in Uganda', dar_bonded: 'Dar es Salaam, bonded transit, cleared in Uganda', air_entebbe: 'Air freight to Entebbe',
  active: 'Active', suspended: 'Suspended', trial: 'Trial', past_due: 'Past due', ended: 'Ended', pending: 'Pending', accepted: 'Accepted', revoked: 'Withdrawn', estimated: 'Estimated',
}
export type Tone = 'ok' | 'warn' | 'bad' | 'info' | 'mute' | 'accent'
const tones: [Tone, string][] = [
  ['ok', 'approved confirmed fully_paid delivered received released customs_released clearance_completed active accepted packed dispatched'],
  ['warn', 'submitted awaiting_confirmation partially_paid partially_released partially_packed taxes_partially_paid inspection_pending assessment_received awaiting_documentation changes_requested past_due pending trial'],
  ['bad', 'rejected disputed unpaid short_received suspended'],
  ['info', 'in_transit departed_china arrived_port customs_in_progress inland_transport declaration_submitted taxes_fully_paid container_loading matched'],
  ['accent', 'estimated'],
]
export const toneOf = (code: string): Tone => tones.find(([, s]) => s.split(' ').includes(code))?.[0] ?? 'mute'

export const METHODS = ['bank_transfer', 'mobile_money', 'alipay', 'wechat_pay', 'cash', 'letter_of_credit', 'other']
export const EXPENSE_CATEGORIES = ['china_warehouse', 'china_transport', 'container_loading', 'international_freight', 'cargo_insurance', 'port_charges', 'import_duty', 'import_vat', 'other_taxes', 'clearing_agent_fee', 'inland_transport', 'storage_demurrage', 'other']
export const CUSTOMS_CATEGORIES = ['import_duty', 'import_vat', 'other_taxes', 'clearing_agent_fee', 'port_charges', 'storage_demurrage']
export const DOC_TYPES = ['proforma_invoice', 'commercial_invoice', 'supplier_receipt', 'packing_list', 'bill_of_lading', 'certificate_of_origin', 'insurance_certificate', 'customs_declaration', 'tax_receipt', 'customs_release', 'delivery_note', 'photo', 'freight_invoice', 'other']
export const CLEARANCE_STATUSES = ['awaiting_documentation', 'declaration_submitted', 'assessment_received', 'taxes_partially_paid', 'taxes_fully_paid', 'inspection_pending', 'customs_released', 'clearance_completed']
export const TOPICS = ['general', 'price_change', 'approval', 'missing_damaged', 'delay', 'documents']
export const CONTAINER_TYPES = ['20GP', '40GP', '40HC', '45HC', '20RF', '40RF', 'LCL', 'AIR']
/** Usable volume in cubic metres, for the fill gauge. */
export const CAPACITY: Record<string, number> = { '20GP': 28, '40GP': 58, '40HC': 68, '45HC': 78, '20RF': 25, '40RF': 56 }
export const ROUTES = ['mombasa_port', 'mombasa_bonded', 'dar_bonded', 'air_entebbe']
