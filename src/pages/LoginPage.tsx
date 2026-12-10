import { useEffect, useState, type FormEvent } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router'
import { useTranslation } from 'react-i18next'
import { supabase } from '../supabase'
import { DEMO } from '../content/store'
import AuthCard, { labelCls, linkBtn, primaryBtn } from '../auth/AuthCard'
import { demoSignIn, homeFor, roleFor, useAuth, useNoIndex } from '../auth/useAuth'

/** /login — one door for clients and for the Héravel team. Clients get their account from the planner. */
export default function LoginPage() {
  const { t } = useTranslation()
  const nav = useNavigate()
  const [params] = useSearchParams()
  const auth = useAuth()
  const [mode, setMode] = useState<'signin' | 'forgot'>(params.get('forgot') ? 'forgot' : 'signin')
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null)
  useNoIndex()

  // Already signed in: go straight to the right place.
  useEffect(() => {
    if (auth.role === 'admin' || auth.role === 'client') nav(params.get('next') || homeFor(auth.role), { replace: true })
  }, [auth.role]) // eslint-disable-line react-hooks/exhaustive-deps

  const signIn = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const f = new FormData(e.currentTarget)
    if (!supabase) { setMsg({ kind: 'err', text: t('admin.noSupabase') }); return }
    setBusy(true); setMsg(null)
    const { data, error } = await supabase.auth.signInWithPassword({ email: String(f.get('email')).trim(), password: String(f.get('password')) })
    if (error) {
      setBusy(false)
      const code = (error as { code?: string }).code
      setMsg({ kind: 'err', text: code === 'email_not_confirmed' ? t('auth.notConfirmed') : error.status === 429 ? t('auth.tooMany') : t('admin.loginError') })
      return
    }
    const role = await roleFor(data.session)
    nav(params.get('next') || homeFor(role), { replace: true })
  }

  const forgot = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const email = String(new FormData(e.currentTarget).get('email')).trim()
    setBusy(true); setMsg(null)
    if (supabase) {
      const { error } = await supabase.auth.resetPasswordForEmail(email, { redirectTo: `${location.origin}/portal/password` })
      if (error && error.status === 429) { setBusy(false); setMsg({ kind: 'err', text: t('auth.tooMany') }); return }
    }
    setBusy(false)
    // Same answer whether or not the address has an account (does not reveal who is a client).
    setMsg({ kind: 'ok', text: t('auth.resetSent') })
  }

  const status = msg && <p role={msg.kind === 'err' ? 'alert' : 'status'} className={`text-[14px] ${msg.kind === 'err' ? 'text-[#9a3b2f]' : 'text-sage-deep'}`}>{msg.text}</p>

  if (mode === 'forgot') return (
    <AuthCard kicker="Héravel" title={t('auth.forgotTitle')} intro={t('auth.forgotIntro')}>
      <form onSubmit={forgot} className="grid gap-5">
        <div><label htmlFor="f-email" className={labelCls}>{t('contact.email')}</label><input id="f-email" name="email" type="email" autoComplete="email" required className="field" /></div>
        {status}
        <button type="submit" disabled={busy} className={primaryBtn}>{t('auth.sendLink')}</button>
        <button type="button" onClick={() => { setMode('signin'); setMsg(null) }} className={linkBtn}>{t('auth.backToSignIn')}</button>
      </form>
    </AuthCard>
  )

  return (
    <AuthCard kicker="Héravel" title={t('auth.title')} intro={t('auth.intro')}>
      <form onSubmit={signIn} className="grid gap-5">
        <div><label htmlFor="l-email" className={labelCls}>{t('contact.email')}</label><input id="l-email" name="email" type="email" autoComplete="username" required className="field" /></div>
        <div>
          <div className="flex items-baseline justify-between gap-3">
            <label htmlFor="l-pass" className={labelCls}>{t('admin.password')}</label>
            <button type="button" onClick={() => { setMode('forgot'); setMsg(null) }} className="text-[13px] text-gold-deep underline underline-offset-4">{t('auth.forgot')}</button>
          </div>
          <input id="l-pass" name="password" type="password" autoComplete="current-password" required className="field" />
        </div>
        {status}
        <button type="submit" disabled={busy || auth.role === 'loading'} className={primaryBtn}>{t('admin.signIn')}</button>
        {DEMO && (
          <button type="button" onClick={() => { demoSignIn('client'); nav('/portal') }} className="min-h-11 rounded-full border border-gold text-[14px] font-medium text-gold-deep">
            {t('auth.demoClient')}
          </button>
        )}
      </form>
      <p className="mt-7 border-t border-gold/30 pt-5 text-center text-[14px] text-carbon/65">
        {t('auth.noAccount')} <Link to="/contact" className="font-medium text-gold-deep underline underline-offset-4">{t('auth.contactUs')}</Link>
      </p>
    </AuthCard>
  )
}
