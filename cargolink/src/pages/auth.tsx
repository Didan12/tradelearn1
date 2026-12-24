import { useState } from 'react'
import { useLocation, useNavigate, useSearchParams } from 'react-router-dom'
import { useI18n } from '@/lib/i18n'
import { supabase } from '@/lib/supabase'
import { Form } from '@/components/form'
import { LanguagePicker, Logo } from '@/components/shell'
import { Note } from '@/components/ui'

export default function Auth() {
  const { t, locale } = useI18n(), nav = useNavigate(), path = useLocation().pathname, [sp] = useSearchParams(); const [sent, setSent] = useState('')
  const mode = path === '/signup' ? 'signup' : path === '/forgot' ? 'forgot' : path === '/reset' ? 'reset' : 'login'
  const go = (to: string) => { setSent(''); nav(to) }
  const fail = (e: { message: string } | null) => { if (e) throw new Error(e.message) }
  const email = { name: 'email', label: t('Email'), type: 'email' as const, required: true, full: true, autoComplete: 'username' }
  const pass = (label: string, ac: string) => ({ name: 'password', label, type: 'password' as const, required: true, full: true, autoComplete: ac, minLength: mode === 'login' ? undefined : 10, hint: mode === 'login' ? undefined : t('At least 10 characters.') })
  const title = { login: t('Sign in'), signup: t('Create your account'), forgot: t('Reset your password'), reset: t('Choose a new password') }[mode]
  return <div className="min-h-dvh grid md:grid-cols-[1.1fr_1fr] bg-white">
    <div className="corrugated bg-navy text-white p-6 md:p-12 flex flex-col justify-between gap-8">
      <Logo light />
      <div className="max-w-lg"><p className="wide text-[27px] md:text-[42px] font-bold leading-[1.12] text-balance">{t('From the factory in China to your door in Uganda.')}</p>
        <p className="mt-4 text-white/85 text-[16px] md:text-[17px] max-md:hidden">{t('Orders, supplier payments, containers and customs in one shared record. Each company sees only its own business.')}</p>
        <div className="mt-8 hidden md:flex items-center gap-2" aria-hidden>{Array.from({ length: 9 }, (_, i) => <span key={i} className={i < 6 ? 'h-7 flex-1 rounded-[3px] bg-orange' : 'h-7 flex-1 rounded-[3px] border border-white/40'} />)}</div>
        <div className="mt-2 hidden md:flex justify-between text-[14px] text-white/80" aria-hidden><span>{t('Guangzhou')}</span><span>{t('Mombasa')}</span><span>{t('Kampala')}</span></div></div>
      <span className="max-md:hidden" />
    </div>
    <div className="p-6 md:p-12 flex flex-col"><div className="flex justify-end"><LanguagePicker /></div>
      <div className="w-full max-w-md m-auto py-8"><h1 className="text-2xl font-bold text-navy mb-5">{title}</h1>
        {sent ? <Note tone="ok">{sent}</Note> : mode === 'login' ? <Form key="login" submit={t('Sign in')} initial={{ email: sp.get('email') ?? '' }} fields={[email, pass(t('Password'), 'current-password')]} onSubmit={async (v) => { fail((await supabase.auth.signInWithPassword({ email: v.email, password: v.password })).error); if (path === '/login') nav('/') }} />
          : mode === 'signup' ? <Form key="signup" submit={t('Create account')} initial={{ email: sp.get('email') ?? '' }} fields={[{ name: 'full_name', label: t('Your name'), required: true, full: true, autoComplete: 'name' }, email, pass(t('Password'), 'new-password')]} onSubmit={async (v) => { const { data, error } = await supabase.auth.signUp({ email: v.email, password: v.password, options: { data: { full_name: v.full_name, locale }, emailRedirectTo: location.origin } }); fail(error); if (data.session) nav('/'); else setSent(t('Check your email and open the link to confirm your account.')) }} />
            : mode === 'forgot' ? <Form key="forgot" submit={t('Send reset link')} fields={[email]} onSubmit={async (v) => { fail((await supabase.auth.resetPasswordForEmail(v.email, { redirectTo: `${location.origin}/reset` })).error); setSent(t('If an account uses this email, a reset link is on its way.')) }} />
              : <Form key="reset" submit={t('Save password')} fields={[pass(t('New password'), 'new-password')]} onSubmit={async (v) => { fail((await supabase.auth.updateUser({ password: v.password })).error); nav('/') }} />}
        <div className="mt-6 flex flex-wrap gap-x-6 gap-y-3 text-[15px]">
          {mode !== 'login' && <button className="text-navy-3 underline min-h-9" onClick={() => go('/login')}>{t('Back to sign in')}</button>}
          {mode === 'login' && <><button className="text-navy-3 underline min-h-9" onClick={() => go('/signup')}>{t('Create an account')}</button><button className="text-navy-3 underline min-h-9" onClick={() => go('/forgot')}>{t('Forgot your password?')}</button></>}
        </div></div></div>
  </div>
}
