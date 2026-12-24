export type CompanyType = 'importer' | 'supplier' | 'forwarder' | 'agent'
export type Role = 'viewer' | 'staff' | 'manager' | 'owner'
export type Currency = 'UGX' | 'CNY' | 'USD'
/** Rows come straight from the API; the database is the source of truth for their shape. */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type Row = Record<string, any>
export type Company = { id: string; type: CompanyType; name: string; name_zh: string | null; country: string; city: string | null; address: string | null; phone: string | null; email: string | null; tax_id: string | null; is_demo: boolean; status: string }
