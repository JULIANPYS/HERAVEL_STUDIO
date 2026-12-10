import { useEffect, useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router'
import { useTranslation } from 'react-i18next'
import { supabase } from '../supabase'
import AuthCard, { labelCls, linkBtn, primaryBtn } from '../auth/AuthCard'
import { homeFor, roleFor, useAuth, useNoIndex } from '../auth/useAuth'

/**
 * /portal/password — where the invitation email and the "forgot password" email land.
 * Supabase signs the person in from the link (tokens in the URL), then they choose a password.
 * Also reachable from the portal to change the password.
 */
export default function SetPasswordPage() {
  const { t } = useTranslation()
  const nav = useNavigate()
  const auth = useAuth()
  const [linkError] = useState(() => new URLSearchParams(location.hash.slice(1) || location.search).get('error_description'))
  const [waited, setWaited] = useState(false)
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null)
  useNoIndex()

  // The link's tokens take a moment to be read; only then decide that it was invalid.
  useEffect(() => { const id = setTimeout(() => setWaited(true), 2500); return () => clearTimeout(id) }, [])

  const save = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const f = new FormData(e.currentTarget)
    const p1 = String(f.get('password')), p2 = String(f.get('confirm'))
    if (p1.length < 8) { setMsg({ kind: 'err', text: t('auth.pwShort') }); return }
    if (p1 !== p2) { setMsg({ kind: 'err', text: t('auth.pwMismatch') }); return }
    if (auth.demo) { setMsg({ kind: 'ok', text: t('auth.pwSaved') }); setTimeout(() => nav('/portal'), 900); return }
    if (!supabase) return
    setBusy(true); setMsg(null)
    const { error } = await supabase.auth.updateUser({ password: p1 })
    setBusy(false)
    if (error) {
      const code = (error as { code?: string }).code
      setMsg({ kind: 'err', text: code === 'same_password' ? t('auth.pwSame') : code === 'weak_password' ? t('auth.pwWeak') : `${t('auth.pwError')} (${error.message})` })
      return
    }
    setMsg({ kind: 'ok', text: t('auth.pwSaved') })
    const { data } = await supabase.auth.getSession()
    const role = await roleFor(data.session)
    setTimeout(() => nav(homeFor(role), { replace: true }), 900)
  }

  const signedIn = auth.role === 'admin' || auth.role === 'client'

  if (!signedIn) {
    const invalid = linkError || (waited && auth.role === 'none')
    return (
      <AuthCard kicker="Héravel" title={t('auth.pwTitle')} intro={invalid ? t('auth.linkInvalid') : '…'}>
        {invalid && (
          <div className="grid gap-3 text-center">
            {linkError && <p className="text-[13px] text-carbon/50">{linkError}</p>}
            <Link to="/login?forgot=1" className={`${primaryBtn} grid place-items-center`}>{t('auth.newLink')}</Link>
            <Link to="/login" className={linkBtn}>{t('auth.backToSignIn')}</Link>
          </div>
        )}
      </AuthCard>
    )
  }

  return (
    <AuthCard kicker="Héravel" title={t('auth.pwTitle')} intro={<>{t('auth.pwIntro')}<br /><span className="font-medium text-carbon">{auth.email}</span></>}>
      <form onSubmit={save} className="grid gap-5">
        <div><label htmlFor="p1" className={labelCls}>{t('auth.pwNew')}</label><input id="p1" name="password" type="password" autoComplete="new-password" minLength={8} required className="field" /></div>
        <div><label htmlFor="p2" className={labelCls}>{t('auth.pwConfirm')}</label><input id="p2" name="confirm" type="password" autoComplete="new-password" minLength={8} required className="field" /></div>
        <p className="text-[13px] text-carbon/55">{t('auth.pwRule')}</p>
        {msg && <p role={msg.kind === 'err' ? 'alert' : 'status'} className={`text-[14px] ${msg.kind === 'err' ? 'text-[#9a3b2f]' : 'text-sage-deep'}`}>{msg.text}</p>}
        <button type="submit" disabled={busy} className={primaryBtn}>{t('auth.pwSave')}</button>
      </form>
    </AuthCard>
  )
}
