import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { LABELS } from './labels'

export type Locale = 'en' | 'zh' | 'lg'
export const LOCALES: { code: Locale; name: string; short: string }[] = [
  { code: 'en', name: 'English', short: 'EN' }, { code: 'zh', name: '简体中文', short: '中文' }, { code: 'lg', name: 'Luganda', short: 'LG' }]
type Dict = Record<string, string>
/** English text is the key. Other languages are separate chunks, so English users never download them. */
const load: Record<Exclude<Locale, 'en'>, () => Promise<{ default: Dict }>> = { zh: () => import('../i18n/zh'), lg: () => import('../i18n/lg') }
type Vars = Record<string, string | number>
export type T = (text: string, vars?: Vars) => string
const Ctx = createContext<{ locale: Locale; setLocale: (l: Locale) => void; t: T; tl: (code: string | null | undefined) => string }>(null!)

export function I18nProvider({ children }: { children: ReactNode }) {
  const [locale, set] = useState<Locale>(() => {
    const s = localStorage.getItem('locale'); if (s === 'en' || s === 'zh' || s === 'lg') return s
    return navigator.language.startsWith('zh') ? 'zh' : 'en'
  })
  const [dict, setDict] = useState<Dict>({})
  useEffect(() => {
    let live = true
    if (locale === 'en') { setDict({}); document.documentElement.lang = 'en' }
    else load[locale]().then((m) => { if (live) { document.documentElement.lang = locale; setDict(m.default) } })
    return () => { live = false }
  }, [locale])
  const setLocale = useCallback((l: Locale) => { localStorage.setItem('locale', l); set(l) }, [])
  const t = useCallback<T>((text, vars) => {
    const s = dict[text] ?? text
    return vars ? s.replace(/\{(\w+)\}/g, (_, k: string) => String(vars[k] ?? '')) : s
  }, [dict])
  const tl = useCallback((code: string | null | undefined) => (code ? t(LABELS[code] ?? code) : '–'), [t])
  const value = useMemo(() => ({ locale, setLocale, t, tl }), [locale, setLocale, t, tl])
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}
export const useI18n = () => useContext(Ctx)
