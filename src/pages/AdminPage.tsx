import { useEffect, useMemo, useState, type FormEvent, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import type { Session } from '@supabase/supabase-js'
import { supabase } from '../supabase'
import { defaultPricing, estimate, eventKeys, normalize, services, styles, type PricingConfig } from '../data/pricing'
import { clearPricingCache, fetchPricing, writeDemoPricing } from '../usePricing'

const PREVIEW = import.meta.env.VITE_PREVIEW === '1'
type Gate = 'loading' | 'signedOut' | 'notAdmin' | 'admin' | 'demo'
const eventToType = { wedding: 'wedding', anniversary: 'anniversary', quinceanera: 'quinceanera', babyshower: 'babyshower', kids: 'kids' } as const

function Card({ title, hint, children }: { title: string; hint?: string; children: ReactNode }) {
  return (
    <section className="bg-ivory p-[clamp(20px,3vw,32px)] shadow-[0_20px_60px_-40px_rgba(0,0,0,.4)]">
      <h2 className="text-[26px]">{title}</h2>
      {hint && <p className="mt-1 text-[14px] text-carbon/60">{hint}</p>}
      <div className="mt-5">{children}</div>
    </section>
  )
}

function Money({ id, value, onChange, label, prefix = '$', suffix, step = 50 }: { id: string; value: number; onChange: (n: number) => void; label: string; prefix?: string; suffix?: string; step?: number }) {
  return (
    <div className="flex items-center gap-1 border-b border-carbon/25 focus-within:border-gold-deep">
      {prefix && <span aria-hidden className="text-carbon/45">{prefix}</span>}
      <input id={id} aria-label={label} type="number" inputMode="decimal" min={0} step={step} value={Number.isFinite(value) ? value : ''}
        onChange={(e) => onChange(e.target.value === '' ? NaN : Number(e.target.value))}
        className="w-full min-w-0 bg-transparent py-2 text-right text-[16px] tabular-nums outline-none" />
      {suffix && <span aria-hidden className="text-carbon/45">{suffix}</span>}
    </div>
  )
}

export default function AdminPage() {
  const { t, i18n } = useTranslation()
  const lang = i18n.resolvedLanguage === 'es' ? 'es' : 'en'
  const [gate, setGate] = useState<Gate>('loading')
  const [session, setSession] = useState<Session | null>(null)
  const [saved, setSaved] = useState<PricingConfig>(defaultPricing)
  const [p, setP] = useState<PricingConfig>(defaultPricing)
  const [updatedAt, setUpdatedAt] = useState<string | null>(null)
  const [msg, setMsg] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null)
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    const meta = document.createElement('meta'); meta.name = 'robots'; meta.content = 'noindex, nofollow'
    document.head.appendChild(meta)
    return () => meta.remove()
  }, [])

  // Auth state
  useEffect(() => {
    if (!supabase) { setGate(PREVIEW ? 'signedOut' : 'signedOut'); return }
    supabase.auth.getSession().then(({ data }) => setSession(data.session))
    const { data: sub } = supabase.auth.onAuthStateChange((_e, s) => setSession(s))
    return () => sub.subscription.unsubscribe()
  }, [])

  useEffect(() => {
    if (!supabase) return
    if (!session) { setGate('signedOut'); return }
    supabase.rpc('is_admin').then(({ data, error }) => setGate(!error && data === true ? 'admin' : 'notAdmin'))
  }, [session])

  // Load prices once allowed
  useEffect(() => {
    if (gate !== 'admin' && gate !== 'demo') return
    if (gate === 'admin' && supabase) {
      supabase.from('quote_pricing').select('config, updated_at').eq('id', 1).maybeSingle().then(({ data }) => {
        const c = data ? normalize(data.config) : defaultPricing
        setSaved(c); setP(c); setUpdatedAt(data?.updated_at ?? null)
      })
    } else fetchPricing().then((c) => { setSaved(c); setP(c) })
  }, [gate])

  const dirty = useMemo(() => JSON.stringify(p) !== JSON.stringify(saved), [p, saved])
  const invalid = useMemo(() => {
    const nums = [...services.flatMap((s) => eventKeys.map((e) => p.base[s][e])), ...services.map((s) => p.perGuest[s]), ...styles.map((s) => p.style[s]), p.range, p.peakFactor, p.guests.min, p.guests.max, p.guests.step, p.guests.default]
    if (nums.some((n) => !Number.isFinite(n) || n < 0)) return t('admin.errNumbers')
    if (p.range > 0.5) return t('admin.errRange')
    if (p.peakFactor < 1 || p.peakFactor > 2) return t('admin.errPeak')
    if (p.guests.min >= p.guests.max || p.guests.default < p.guests.min || p.guests.default > p.guests.max || p.guests.step <= 0) return t('admin.errGuests')
    return ''
  }, [p, t])

  useEffect(() => {
    if (!dirty) return
    const warn = (e: BeforeUnloadEvent) => { e.preventDefault() }
    window.addEventListener('beforeunload', warn)
    return () => window.removeEventListener('beforeunload', warn)
  }, [dirty])

  const set = (fn: (d: PricingConfig) => void) => setP((prev) => { const d = structuredClone(prev); fn(d); return d })
  const fmt = (n: number) => new Intl.NumberFormat(lang === 'es' ? 'es-US' : 'en-US', { style: 'currency', currency: p.currency, maximumFractionDigits: 0 }).format(n)

  const signIn = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const f = new FormData(e.currentTarget)
    if (!supabase) { setMsg({ kind: 'err', text: t('admin.noSupabase') }); return }
    setBusy(true); setMsg(null)
    const { error } = await supabase.auth.signInWithPassword({ email: String(f.get('email')), password: String(f.get('password')) })
    setBusy(false)
    if (error) setMsg({ kind: 'err', text: t('admin.loginError') })
  }

  const save = async () => {
    if (invalid) { setMsg({ kind: 'err', text: invalid }); return }
    setBusy(true); setMsg(null)
    if (gate === 'demo') {
      writeDemoPricing(p); clearPricingCache(); setSaved(p); setBusy(false)
      setMsg({ kind: 'ok', text: t('admin.savedDemo') }); return
    }
    const { data, error } = await supabase!.from('quote_pricing').upsert({ id: 1, config: p }).select('updated_at').single()
    setBusy(false)
    if (error) { setMsg({ kind: 'err', text: `${t('admin.saveError')} (${error.message})` }); return }
    clearPricingCache(); setSaved(p); setUpdatedAt(data.updated_at)
    setMsg({ kind: 'ok', text: t('admin.saved') })
  }

  const shell = (children: ReactNode) => (
    <section className="paper min-h-[80svh] px-[max(5vw,16px)] pb-24 pt-[clamp(110px,12vw,140px)]">
      <div className="mx-auto max-w-[1100px]">{children}</div>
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
            <button type="button" onClick={() => supabase?.auth.signOut()} className="mx-auto mt-6 block min-h-11 text-[14px] font-medium text-gold-deep underline underline-offset-4">{t('admin.signOut')}</button>
          </>
        ) : (
          <form onSubmit={signIn} className="mt-6 grid gap-5">
            <div><label htmlFor="a-email" className="block text-[13px] font-medium text-carbon/70">{t('contact.email')}</label><input id="a-email" name="email" type="email" autoComplete="username" required className="field" /></div>
            <div><label htmlFor="a-pass" className="block text-[13px] font-medium text-carbon/70">{t('admin.password')}</label><input id="a-pass" name="password" type="password" autoComplete="current-password" required className="field" /></div>
            {msg && <p role="alert" className="text-[14px] text-[#9a3b2f]">{msg.text}</p>}
            <button type="submit" disabled={busy} className="min-h-12 rounded-full bg-carbon text-[15px] font-medium text-ivory transition-colors hover:bg-sage-deep disabled:opacity-60">{t('admin.signIn')}</button>
            {PREVIEW && (
              <button type="button" onClick={() => setGate('demo')} className="min-h-11 rounded-full border border-gold text-[14px] font-medium text-gold-deep">{t('admin.demo')}</button>
            )}
          </form>
        )}
      </div>
    </div>,
  )

  const ex = estimate(p, 'wedding', 'partial', 'classic', p.guests.default, null)
  const cell = 'px-2 py-2'
  return shell(
    <>
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-[clamp(36px,4.4vw,52px)]">{t('admin.pricesTitle')}</h1>
          <p className="mt-2 text-[14.5px] text-carbon/60">
            {gate === 'demo' ? t('admin.demoNote') : updatedAt ? `${t('admin.lastSaved')}: ${new Date(updatedAt).toLocaleString(lang === 'es' ? 'es-US' : 'en-US')}` : ''}
          </p>
        </div>
        {gate === 'admin' && <button type="button" onClick={() => supabase?.auth.signOut()} className="min-h-11 text-[14px] text-carbon/60 underline underline-offset-4">{t('admin.signOut')}</button>}
      </header>

      <div className="mt-8 grid gap-6">
        <Card title={t('admin.baseTitle')} hint={t('admin.baseHint')}>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[560px] border-collapse text-[15px]">
              <thead><tr className="text-left text-[13px] text-sage-deep"><th className={cell} scope="col">{t('quote.event')}</th>{services.map((s) => <th key={s} scope="col" className={`${cell} text-right`}>{t(`quote.services.${s}.name`)}</th>)}</tr></thead>
              <tbody>
                {eventKeys.map((e) => (
                  <tr key={e} className="border-t border-gold/25">
                    <th scope="row" className={`${cell} text-left font-normal`}>{t(`contact.types.${eventToType[e]}`)}</th>
                    {services.map((s) => <td key={s} className={cell}><Money id={`b-${s}-${e}`} label={`${t(`contact.types.${eventToType[e]}`)} · ${t(`quote.services.${s}.name`)}`} value={p.base[s][e]} onChange={(n) => set((d) => { d.base[s][e] = n })} /></td>)}
                  </tr>
                ))}
                <tr className="border-t-2 border-gold/50">
                  <th scope="row" className={`${cell} text-left font-medium`}>{t('admin.perGuest')}</th>
                  {services.map((s) => <td key={s} className={cell}><Money id={`g-${s}`} step={1} label={`${t('admin.perGuest')} · ${t(`quote.services.${s}.name`)}`} value={p.perGuest[s]} onChange={(n) => set((d) => { d.perGuest[s] = n })} /></td>)}
                </tr>
              </tbody>
            </table>
          </div>
        </Card>

        <div className="grid gap-6 md:grid-cols-2">
          <Card title={t('quote.style')} hint={t('admin.styleHint')}>
            <div className="grid grid-cols-3 gap-4">
              {styles.map((s) => (
                <div key={s}><label htmlFor={`s-${s}`} className="block text-[13px] text-carbon/70">{t(`quote.styles.${s}`)}</label>
                  <Money id={`s-${s}`} label={t(`quote.styles.${s}`)} prefix="" suffix="%" step={5} value={Math.round(p.style[s] * 100)} onChange={(n) => set((d) => { d.style[s] = n / 100 })} /></div>
              ))}
            </div>
          </Card>
          <Card title={t('admin.rangeTitle')} hint={t('admin.rangeHint')}>
            <div className="grid grid-cols-2 gap-4">
              <div><label htmlFor="r-range" className="block text-[13px] text-carbon/70">± {t('admin.range')}</label><Money id="r-range" label={t('admin.range')} prefix="" suffix="%" step={1} value={Math.round(p.range * 100)} onChange={(n) => set((d) => { d.range = n / 100 })} /></div>
              <div><label htmlFor="r-cur" className="block text-[13px] text-carbon/70">{t('admin.currency')}</label>
                <select id="r-cur" value={p.currency} onChange={(e) => set((d) => { d.currency = e.target.value })} className="field">{['USD', 'EUR', 'COP', 'MXN'].map((c) => <option key={c}>{c}</option>)}</select></div>
            </div>
          </Card>
        </div>

        <div className="grid gap-6 md:grid-cols-2">
          <Card title={t('admin.seasonTitle')} hint={t('admin.seasonHint')}>
            <div className="grid grid-cols-4 gap-2 sm:grid-cols-6">
              {Array.from({ length: 12 }, (_, i) => i + 1).map((m) => {
                const on = p.peakMonths.includes(m)
                const name = new Date(2026, m - 1, 1).toLocaleString(lang === 'es' ? 'es' : 'en', { month: 'short' })
                return (
                  <button key={m} type="button" aria-pressed={on} onClick={() => set((d) => { d.peakMonths = on ? d.peakMonths.filter((x) => x !== m) : [...d.peakMonths, m].sort((a, b) => a - b) })}
                    className={`min-h-11 border text-[14px] capitalize transition-colors ${on ? 'border-gold bg-gold/15 font-medium' : 'border-carbon/15 hover:border-gold/60'}`}>{name}</button>
                )
              })}
            </div>
            <div className="mt-5 max-w-[200px]"><label htmlFor="pk" className="block text-[13px] text-carbon/70">{t('admin.peakFactor')}</label>
              <Money id="pk" label={t('admin.peakFactor')} prefix="+" suffix="%" step={1} value={Math.round((p.peakFactor - 1) * 100)} onChange={(n) => set((d) => { d.peakFactor = 1 + n / 100 })} /></div>
          </Card>
          <Card title={t('quote.guests')} hint={t('admin.guestsHint')}>
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
              {(['min', 'max', 'step', 'default'] as const).map((k) => (
                <div key={k}><label htmlFor={`gu-${k}`} className="block text-[13px] text-carbon/70">{t(`admin.g.${k}`)}</label>
                  <Money id={`gu-${k}`} label={t(`admin.g.${k}`)} prefix="" step={1} value={p.guests[k]} onChange={(n) => set((d) => { d.guests[k] = n })} /></div>
              ))}
            </div>
          </Card>
        </div>
      </div>

      {/* Save bar */}
      <div className="sticky bottom-3 z-30 mt-8 flex flex-wrap items-center justify-between gap-4 bg-carbon px-5 py-4 text-ivory shadow-2xl sm:px-7">
        <div className="text-[14px]">
          <span className="text-ivory/60">{t('admin.example')}: </span>
          <span className="whitespace-nowrap font-serif text-[22px]">{invalid ? '—' : `${fmt(ex.low)} – ${fmt(ex.high)}`}</span>
          <span role="status" className={`ml-3 text-[13px] ${msg?.kind === 'err' || invalid ? 'text-[#f0b4a8]' : 'text-gold'}`}>{invalid || msg?.text || (dirty ? t('admin.unsaved') : '')}</span>
        </div>
        <div className="flex gap-3">
          <button type="button" disabled={!dirty || busy} onClick={() => { setP(saved); setMsg(null) }} className="min-h-11 rounded-full border border-ivory/30 px-5 text-[14px] disabled:opacity-40">{t('admin.discard')}</button>
          <button type="button" disabled={!dirty || busy || !!invalid} onClick={save} className="min-h-11 rounded-full bg-gold px-6 text-[14px] font-medium text-carbon disabled:opacity-40">{busy ? t('contact.sending') : t('admin.save')}</button>
        </div>
      </div>
    </>,
  )
}
