import { createClient } from '@supabase/supabase-js'

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined
const key = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined
export const configured = Boolean(url && key)
export const supabase = createClient(url || 'http://localhost', key || 'missing')

type Result<T> = PromiseLike<{ data: T; error: { message: string; code?: string } | null }>
/** Unwraps a Supabase result, turning its error into a thrown one. */
export async function ok<T>(p: Result<T>): Promise<NonNullable<T>> {
  const { data, error } = await p
  if (error) throw new Error(readable(error))
  return data as NonNullable<T>
}
export async function rpc<T = unknown>(fn: string, args: object = {}): Promise<T> {
  return (await ok(supabase.rpc(fn, args))) as T
}
/** Database rule names and messages are written as sentences, so most can be shown as they are. */
function readable(e: { message: string; code?: string }): string {
  if (e.code === '23514') { const m = /constraint "([^"]+)"/.exec(e.message); return m?.[1]?.includes(' ') ? m[1] : 'One of the values is not allowed.' }
  if (e.code === '23505') return 'This record already exists.'
  if (e.code === '23502') return 'A required value is missing.'
  if (e.code === '23503') return 'This record is still in use.'
  if (e.code === '42501') return 'You do not have permission to do this.'
  if (/fetch|network/i.test(e.message)) return 'No connection. Check your internet and try again.'
  return e.message
}
