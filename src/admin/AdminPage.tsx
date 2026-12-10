import { useEffect, useState, type FormEvent, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'
import type { Session } from '@supabase/supabase-js'
import { supabase } from '../supabase'
import { adminList, DEMO } from '../content/store'
import CrudTab from './CrudTab'
import MessagesTab from './MessagesTab'
import SettingsTab from './SettingsTab'
import PricingTab from './PricingTab'
import ClientsTab from './ClientsTab'
import { blogCfg, faqCfg, legalCfg, servicesCfg, testimonialsCfg } from './configs'
import { galleryCfg } from './galleryConfig'

type Gate = 'loading' | 'signedOut' | 'notAdmin' | 'admin' | 'demo'
const tabs = ['messages', 'clients', 'services', 'gallery', 'testimonials', 'blog', 'faq', 'legal', 'settings', 'prices'] as const
type Tab = (typeof tabs)[number]
const TAB_KEY = 'heravel-admin-tab'

export default function AdminPage() {
  const { t } = useTranslation()
  const [gate, setGate] = useState<Gate>('loading')
  const [session, setSession] = useState<Session | null>(null)
  const [msg, setMsg] = useState('')
  const [busy, setBusy] = useState(false)
  const [tab, setTab] = useState<Tab>(() => { const s = sessionStorage.getItem(TAB_KEY) as Tab | null; return s && tabs.includes(s) ? s : 'messages' })
  const [unread, setUnread] = useState(0)

  useEffect(() => {
    const meta = document.createElement('meta'); meta.name = 'robots'; meta.content = 'noindex, nofollow'
    document.head.appendChild(meta)
    return () => meta.remove()
  }, [])

  useEffect(() => {
    if (!supabase) { setGate('signedOut'); return }
    supabase.auth.getSession().then(({ data }) => setSession(data.session))
    const { data: sub } = supabase.auth.onAuthStateChange((_e, s) => setSession(s))
    return () => sub.subscription.unsubscribe()
  }, [])

  useEffect(() => {
    if (!supabase) return
    if (!session) { setGate('signedOut'); return }
    supabase.rpc('is_admin').then(({ data, error }) => setGate(!error && data === true ? 'admin' : 'notAdmin'))
  }, [session])

  useEffect(() => {
    if (gate !== 'admin' && gate !== 'demo') return
    adminList('contact_messages').then((r) => setUnread(r.filter((m) => m.status === 'new').length)).catch(() => {})
  }, [gate])

  const pick = (k: Tab) => { setTab(k); sessionStorage.setItem(TAB_KEY, k) }

  const signIn = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const f = new FormData(e.currentTarget)
    if (!supabase) { setMsg(t('admin.noSupabase')); return }
    setBusy(true); setMsg('')
    const { error } = await supabase.auth.signInWithPassword({ email: String(f.get('email')), password: String(f.get('password')) })
    setBusy(false)
    if (error) setMsg(t('admin.loginError'))
  }

  const resetDemo = () => {
    Object.keys(sessionStorage).filter((k) => k.startsWith('heravel-demo-')).forEach((k) => sessionStorage.removeItem(k))
    location.reload()
  }

  const shell = (children: ReactNode, wide = false) => (
    <section className="paper min-h-[80svh] px-[max(4vw,14px)] pb-24 pt-[clamp(104px,11vw,130px)]">
      <div className={`mx-auto ${wide ? 'max-w-[1320px]' : 'max-w-[1100px]'}`}>{children}</div>
    </section>
  )

  if (gate === 'loading') return shell(<p className="text-center text-carbon/60">…</p>)

  if (gate === 'signedOut' || gate === 'notAdmin') return shell(
    <div className="relative mx-auto max-w-[440px] bg-ivory p-8 shadow-[0_30px_80px_-40px_rgba(0,0,0,.45)] sm:p-10">
      <div aria-hidden className="pointer-events-none absolute inset-[8px] border border-gold/50" />
      <div className="relative">
        <h1 className="text-center text-[36px]">{t('admin.title')}</h1>
        {gate === 'notAdmin' ? (
          <>
            <p className="mt-4 text-center text-carbon/70">{t('admin.notAdmin')}</p>
            <Link to="/portal" className="mx-auto mt-6 grid min-h-12 max-w-[260px] place-items-center rounded-full bg-carbon text-[15px] font-medium text-ivory">{t('nav.portal')}</Link>
            <button type="button" onClick={() => supabase?.auth.signOut()} className="mx-auto mt-6 block min-h-11 text-[14px] font-medium text-gold-deep underline underline-offset-4">{t('admin.signOut')}</button>
          </>
        ) : (
          <form onSubmit={signIn} className="mt-6 grid gap-5">
            <div><label htmlFor="a-email" className="block text-[13px] font-medium text-carbon/70">{t('contact.email')}</label><input id="a-email" name="email" type="email" autoComplete="username" required className="field" /></div>
            <div><label htmlFor="a-pass" className="block text-[13px] font-medium text-carbon/70">{t('admin.password')}</label><input id="a-pass" name="password" type="password" autoComplete="current-password" required className="field" /></div>
            {msg && <p role="alert" className="text-[14px] text-[#9a3b2f]">{msg}</p>}
            <button type="submit" disabled={busy} className="min-h-12 rounded-full bg-carbon text-[15px] font-medium text-ivory transition-colors hover:bg-sage-deep disabled:opacity-60">{t('admin.signIn')}</button>
            <Link to="/login?forgot=1" className="text-center text-[13.5px] text-gold-deep underline underline-offset-4">{t('auth.forgot')}</Link>
            {DEMO && <button type="button" onClick={() => setGate('demo')} className="min-h-11 rounded-full border border-gold text-[14px] font-medium text-gold-deep">{t('admin.demo')}</button>}
          </form>
        )}
      </div>
    </div>,
  )

  const body: Record<Tab, ReactNode> = {
    messages: <MessagesTab onCount={setUnread} />,
    clients: <ClientsTab />,
    services: <CrudTab cfg={servicesCfg} />,
    gallery: <CrudTab cfg={galleryCfg} />,
    testimonials: <CrudTab cfg={testimonialsCfg} />,
    blog: <CrudTab cfg={blogCfg} />,
    faq: <CrudTab cfg={faqCfg} />,
    legal: <CrudTab cfg={legalCfg} />,
    settings: <SettingsTab />,
    prices: <PricingTab gate={gate} />,
  }

  return shell(
    <>
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="font-script text-[30px] leading-none text-gold-deep">Héravel</p>
          <h1 className="text-[clamp(34px,4vw,48px)]">{t('adm.panel')}</h1>
          {gate === 'demo' && <p className="mt-1 text-[14px] text-carbon/60">{t('adm.demoBanner')}</p>}
        </div>
        <div className="flex items-center gap-4">
          {gate === 'demo' && <button type="button" onClick={resetDemo} className="min-h-11 text-[14px] text-carbon/60 underline underline-offset-4">{t('adm.resetDemo')}</button>}
          {gate === 'admin' && <button type="button" onClick={() => supabase?.auth.signOut()} className="min-h-11 text-[14px] text-carbon/60 underline underline-offset-4">{t('admin.signOut')}</button>}
        </div>
      </header>

      <nav aria-label={t('adm.panel')} className="no-scrollbar -mx-[max(4vw,14px)] mt-6 overflow-x-auto px-[max(4vw,14px)]">
        <ul className="flex min-w-max gap-1 border-b border-gold/40">
          {tabs.map((k) => (
            <li key={k}>
              <button type="button" aria-current={tab === k ? 'page' : undefined} onClick={() => pick(k)}
                className={`relative -mb-px inline-flex min-h-12 items-center gap-2 border-b-2 px-4 text-[14.5px] transition-colors ${tab === k ? 'border-gold-deep font-medium text-carbon' : 'border-transparent text-carbon/60 hover:text-carbon'}`}>
                {t(`adm.tabs.${k}`)}
                {k === 'messages' && unread > 0 && <span className="grid min-w-5 place-items-center rounded-full bg-[#9a3b2f] px-1.5 text-[11.5px] font-semibold text-ivory">{unread}</span>}
              </button>
            </li>
          ))}
        </ul>
      </nav>

      <div className="mt-8">{body[tab]}</div>
    </>,
    true,
  )
}
