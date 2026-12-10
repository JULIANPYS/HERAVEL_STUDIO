import { useMemo, useRef, useState, type FormEvent } from 'react'
import { Link } from 'react-router'
import { Trans, useTranslation } from 'react-i18next'
import PageIntro from '../components/PageIntro'
import { estimate, services as serviceKeys, styles as styleKeys, eventKeys, type EventKey, type ServiceKey, type StyleKey } from '../data/pricing'
import { usePricing } from '../usePricing'

const events: readonly EventKey[] = eventKeys
const PREVIEW = import.meta.env.VITE_PREVIEW === '1'

function Choice<T extends string>({ name, value, options, onChange, label, desc }: {
  name: string; value: T; options: readonly T[]; onChange: (v: T) => void; label: (v: T) => string; desc?: (v: T) => string
}) {
  return (
    <div className={`grid gap-2 ${desc ? 'sm:grid-cols-3' : 'grid-cols-2 sm:grid-cols-3'}`}>
      {options.map((o) => (
        <label key={o} className={`relative cursor-pointer border px-4 py-3 transition-colors has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-gold-deep ${value === o ? 'border-gold bg-gold/10' : 'border-carbon/15 hover:border-gold/60'}`}>
          <input type="radio" name={name} value={o} checked={value === o} onChange={() => onChange(o)} className="sr-only" />
          <span className="block text-[15px] font-medium">{label(o)}</span>
          {desc && <span className="mt-1 block text-[13px] leading-snug text-carbon/60">{desc(o)}</span>}
          {value === o && <span aria-hidden className="absolute right-3 top-3 size-[7px] rotate-45 bg-gold" />}
        </label>
      ))}
    </div>
  )
}

export default function QuotePage() {
  const { t, i18n } = useTranslation()
  const lang = i18n.resolvedLanguage === 'es' ? 'es' : 'en'
  const { pricing } = usePricing()
  const [event, setEvent] = useState<EventKey>('wedding')
  const [service, setService] = useState<ServiceKey>('partial')
  const [style, setStyle] = useState<StyleKey>('classic')
  const [guests, setGuests] = useState(pricing.guests.default)
  const [month, setMonth] = useState('')
  const [status, setStatus] = useState<'idle' | 'sending' | 'sent'>('idle')
  const [error, setError] = useState('')
  const startedAt = useRef(Date.now())

  const m = month ? Number(month.split('-')[1]) : null
  const g = Math.min(pricing.guests.max, Math.max(pricing.guests.min, guests))
  const est = useMemo(() => estimate(pricing, event, service, style, g, m), [pricing, event, service, style, g, m])
  const fmt = (n: number) => new Intl.NumberFormat(lang === 'es' ? 'es-US' : 'en-US', { style: 'currency', currency: pricing.currency, maximumFractionDigits: 0 }).format(n)
  const pct = ((g - pricing.guests.min) / Math.max(1, pricing.guests.max - pricing.guests.min)) * 100
  const contactType = { wedding: 'wedding', anniversary: 'anniversary', quinceanera: 'quinceanera', babyshower: 'babyshower', kids: 'kids' }[event]

  const summary = [
    `${t('quote.event')}: ${t(`contact.types.${contactType}`)}`,
    `${t('quote.service')}: ${t(`quote.services.${service}.name`)}`,
    `${t('quote.style')}: ${t(`quote.styles.${style}`)}`,
    `${t('quote.guests')}: ${guests}`,
    `${t('quote.month')}: ${month || '—'}`,
    `${t('quote.estimate')}: ${fmt(est.low)} – ${fmt(est.high)}`,
  ].join('\n')

  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const form = e.currentTarget
    const f = new FormData(form)
    const get = (k: string) => String(f.get(k) ?? '').trim()
    if (!get('name') || !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(get('email')) || !f.get('consent')) { setError(t('contact.required')); return }
    setError(''); setStatus('sending')
    const payload = {
      source: 'quote', name: get('name'), email: get('email'), phone: get('phone'), type: contactType, date: month, guests: String(guests),
      message: `${t('quote.mailIntro')}\n\n${summary}${get('notes') ? `\n\n${get('notes')}` : ''}`,
      estimate: { low: est.low, high: est.high, currency: pricing.currency, service, style, guests, month, summary },
      consent: true, website: get('website'), locale: lang, startedAt: startedAt.current,
    }
    try {
      if (PREVIEW) await new Promise((r) => setTimeout(r, 700))
      else { const r = await fetch('/api/contact', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(payload) }); if (!r.ok) throw new Error() }
      setStatus('sent'); form.reset()
    } catch { setStatus('idle'); setError(t('contact.sendError')) }
  }

  const h = 'font-serif text-[22px]'
  return (
    <>
      <PageIntro title={t('quote.title')} lead={t('quote.lead')} />
      <section className="bg-linen px-[max(5vw,16px)] py-[clamp(48px,7vw,96px)]">
        <div className="mx-auto grid max-w-[1180px] items-start gap-[clamp(28px,4vw,56px)] lg:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)]">
          <div className="space-y-10">
            <fieldset><legend className={h}>{t('quote.event')}</legend>
              <div className="mt-4"><Choice name="event" value={event} options={events} onChange={setEvent} label={(v) => t(`contact.types.${({ wedding: 'wedding', anniversary: 'anniversary', quinceanera: 'quinceanera', babyshower: 'babyshower', kids: 'kids' })[v]}`)} /></div>
            </fieldset>
            <fieldset><legend className={h}>{t('quote.service')}</legend>
              <div className="mt-4"><Choice name="service" value={service} options={serviceKeys} onChange={setService} label={(v) => t(`quote.services.${v}.name`)} desc={(v) => t(`quote.services.${v}.desc`)} /></div>
            </fieldset>
            <fieldset><legend className={h}>{t('quote.style')}</legend>
              <div className="mt-4"><Choice name="style" value={style} options={styleKeys} onChange={setStyle} label={(v) => t(`quote.styles.${v}`)} /></div>
            </fieldset>
            <div className="grid gap-8 sm:grid-cols-2">
              <div>
                <label htmlFor="q-guests" className={h}>{t('quote.guests')}</label>
                <div className="mt-2 flex items-baseline justify-between"><output htmlFor="q-guests" className="font-serif text-[40px] leading-none text-gold-deep">{guests}</output><span className="text-[13px] text-carbon/50">{pricing.guests.min}–{pricing.guests.max}</span></div>
                <input id="q-guests" type="range" className="range" min={pricing.guests.min} max={pricing.guests.max} step={pricing.guests.step} value={guests}
                  onChange={(e) => setGuests(Number(e.target.value))} style={{ ['--p' as string]: `${pct}%` }} />
              </div>
              <div>
                <label htmlFor="q-month" className={h}>{t('quote.month')}</label>
                <input id="q-month" type="month" value={month} onChange={(e) => setMonth(e.target.value)} className="field mt-3" />
                {est.peak && <p className="mt-2 text-[13px] text-sage-deep">{t('quote.peak')}</p>}
              </div>
            </div>
          </div>

          <aside id="estimate" className="relative bg-ivory p-[clamp(24px,4vw,44px)] shadow-[0_30px_80px_-40px_rgba(0,0,0,.45)] lg:sticky lg:top-24">
            <div aria-hidden className="pointer-events-none absolute inset-[10px] border border-gold/50" />
            <div className="relative">
              <p className="text-[13px] font-medium text-sage-deep">{t('quote.estimate')}</p>
              <p aria-live="polite" className="mt-2 whitespace-nowrap font-serif text-[clamp(34px,4.2vw,50px)] leading-none">{fmt(est.low)} <span className="text-gold">–</span> {fmt(est.high)}</p>
              <p className="mt-3 text-[13.5px] text-carbon/60">{t('quote.disclaimer')}</p>
              
              <div className="rule my-7" aria-hidden><i /></div>
              {status === 'sent' ? (
                <div role="status" className="py-4 text-center">
                  <h2 className="text-[30px]">{t('quote.sentTitle')}</h2>
                  <p className="mt-2 text-carbon/75">{t('quote.sentText')}</p>
                  <button type="button" onClick={() => { startedAt.current = Date.now(); setStatus('idle') }} className="mt-5 min-h-11 text-[14px] font-medium text-gold-deep underline underline-offset-4">{t('contact.again')}</button>
                </div>
              ) : (
                <form noValidate onSubmit={submit} className="grid gap-5">
                  <h2 className="text-[24px]">{t('quote.sendTitle')}</h2>
                  <div aria-hidden className="absolute -left-[9999px] h-px w-px overflow-hidden"><input name="website" tabIndex={-1} autoComplete="off" /></div>
                  <div><label htmlFor="q-name" className="block text-[13px] font-medium text-carbon/70">{t('contact.name')} *</label><input id="q-name" name="name" autoComplete="name" required className="field" /></div>
                  <div><label htmlFor="q-email" className="block text-[13px] font-medium text-carbon/70">{t('contact.email')} *</label><input id="q-email" name="email" type="email" autoComplete="email" required className="field" /></div>
                  <div><label htmlFor="q-phone" className="block text-[13px] font-medium text-carbon/70">{t('contact.phone')}</label><input id="q-phone" name="phone" type="tel" autoComplete="tel" className="field" /></div>
                  <div><label htmlFor="q-notes" className="block text-[13px] font-medium text-carbon/70">{t('quote.notes')}</label><textarea id="q-notes" name="notes" rows={2} className="field resize-y" /></div>
                  <label className="flex cursor-pointer items-start gap-3 text-[13.5px] text-carbon/80">
                    <input type="checkbox" name="consent" className="mt-1 size-[18px] shrink-0 accent-sage-deep" />
                    <span><Trans i18nKey="contact.consentLong" components={{ privacy: <Link to="/privacy" className="text-gold-deep underline underline-offset-2" /> }} /> *</span>
                  </label>
                  {error && <p role="alert" className="text-[14px] text-[#9a3b2f]">{error}</p>}
                  <button type="submit" disabled={status === 'sending'} className="min-h-12 rounded-full bg-gold px-8 text-[15px] font-medium text-carbon transition-colors hover:bg-carbon hover:text-ivory disabled:opacity-60">
                    {status === 'sending' ? t('contact.sending') : t('quote.send')}
                  </button>
                </form>
              )}
            </div>
          </aside>
        </div>
      </section>
      {/* Mobile: live estimate always visible */}
      <a href="#estimate" onClick={(e) => { e.preventDefault(); document.getElementById('estimate')?.scrollIntoView({ behavior: 'smooth' }) }}
        className="fixed inset-x-3 bottom-3 z-40 flex items-center justify-between gap-3 bg-carbon px-5 py-3 text-ivory shadow-xl lg:hidden">
        <span className="whitespace-nowrap font-serif text-[22px]">{fmt(est.low)} – {fmt(est.high)}</span>
        <span className="text-[13px] text-gold">{t('quote.send')} ↓</span>
      </a>
    </>
  )
}
