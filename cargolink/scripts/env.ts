import { createClient, type SupabaseClient } from '@supabase/supabase-js'
import dotenv from 'dotenv'

dotenv.config({ path: ['.env.local', '.env'], quiet: true })

function need(name: string): string {
  const v = process.env[name]
  if (!v) throw new Error(`${name} is not set. Copy .env.example to .env.local and fill it in.`)
  return v
}
export const url = need('VITE_SUPABASE_URL')
export const anonKey = need('VITE_SUPABASE_ANON_KEY')
export const isLocal = /^http:\/\/(127\.0\.0\.1|localhost)/.test(url)
const opts = { auth: { persistSession: false, autoRefreshToken: false } }
/** Bypasses row security. Scripts only; never ship this key to a browser. */
export const serviceClient = () => createClient(url, need('SUPABASE_SERVICE_ROLE_KEY'), opts)
export const anonClient = () => createClient(url, anonKey, opts)
export async function signIn(email: string, password: string): Promise<SupabaseClient> {
  const c = anonClient()
  const { error } = await c.auth.signInWithPassword({ email, password })
  if (error) throw new Error(`${email}: ${error.message}`)
  return c
}
/** Unwraps a Supabase result or throws. */
export async function ok<T>(p: PromiseLike<{ data: T; error: { message: string } | null }>): Promise<NonNullable<T>> {
  const { data, error } = await p
  if (error) throw new Error(error.message)
  return data as NonNullable<T>
}
