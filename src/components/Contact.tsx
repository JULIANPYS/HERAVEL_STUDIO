import { useRef, useState, type FormEvent } from 'react'
import { Link, useLocation } from 'react-router'
import { useTranslation, Trans } from 'react-i18next'

const types = ['wedding', 'anniversary', 'quinceanera', 'babyshower', 'kids', 'other'] as const
type Status = 'idle' | 'sending' | 'sent'
const emailOk = (v: string) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v)
const PREVIEW = import.meta.env.VITE_PREVIEW === '1'

/** Contact form. Sends to the Cloudflare Pages Function at /api/contact (see functions/api/contact.ts). */
export default function Contact() {
  const { t, i18n } = useTranslation()
  const [status, setStatus] = useState<Status>('idle')
  const [error, setError] = useState('')
  const initialType = (useLocation().state as { type?: string } | null)?.type ?? ''
  const [type, setType] = useState(initialType)
  const [name, setName] = useState('')
  const startedAt = useRef(Date.now())

  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const form = e.currentTarget
    const f = new FormData(form)
    const get = (k: string) => String(f.get(k) ?? '').trim()
    if (!get('name') || !get('email') || !get('type') || get('message').length < 5 || !f.get('consent')) { setError(t('contact.required')); return }
    if (!emailOk(get('email'))) { setError(t('contact.invalidEmail')); return }
    setError(''); setStatus('sending')
    const payload = {
      name: get('name'), email: get('email'), phone: get('phone'), type: get('type'), date: get('date'),
      guests: get('guests'), message: get('message'), consent: true, website: get('website'),
      locale: i18n.resolvedLanguage === 'es' ? 'es' : 'en', startedAt: startedAt.current,
    }
    try {
      if (PREVIEW) await new Promise((r) => setTimeout(r, 700))
      else {
        const res = await fetch('/api/contact', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(payload) })
        if (!res.ok) throw new Error(String(res.status))
      }
      setName(payload.name.split(' ')[0]); setStatus('sent'); form.reset(); setType('')
    } catch {
      setStatus('idle'); setError(t('contact.sendError'))
    }
  }

  const label = 'block text-[13px] font-medium text-carbon/70'
  return (
    <section className="relative bg-linen px-[max(5vw,16px)] py-[clamp(48px,7vw,96px)]">
      <div className="mx-auto max-w-[1240px]">
        <div className="reveal relative mx-auto max-w-[760px] bg-ivory p-[clamp(24px,5vw,56px)] shadow-[0_30px_80px_-40px_rgba(0,0,0,.45)]">
          <div aria-hidden className="pointer-events-none absolute inset-[10px] border border-gold/50" />
          {status === 'sent' ? (
            <div className="relative py-10 text-center" role="status">
              <h2 className="text-[36px]">{t('contact.thanksTitle', { name })}</h2>
              <p className="mx-auto mt-3 max-w-[44ch] text-carbon/75">{t('contact.thanksText')}</p>
              <button type="button" onClick={() => { startedAt.current = Date.now(); setStatus('idle') }} className="mt-8 min-h-11 text-[14px] font-medium text-gold-deep underline decoration-gold/60 underline-offset-4">
                {t('contact.again')}
              </button>
            </div>
          ) : (
            <form noValidate onSubmit={submit} className="relative grid gap-x-8 gap-y-7 sm:grid-cols-2">
              {/* Honeypot: hidden from people, bots fill it */}
              <div aria-hidden className="absolute -left-[9999px] h-px w-px overflow-hidden">
                <label htmlFor="c-website">Website</label>
                <input id="c-website" name="website" tabIndex={-1} autoComplete="off" />
              </div>
              <div className="sm:col-span-2">
                <label htmlFor="c-name" className={label}>{t('contact.name')} *</label>
                <input id="c-name" name="name" autoComplete="name" required maxLength={120} className="field" />
              </div>
              <div>
                <label htmlFor="c-email" className={label}>{t('contact.email')} *</label>
                <input id="c-email" name="email" type="email" autoComplete="email" required maxLength={254} className="field" />
              </div>
              <div>
                <label htmlFor="c-phone" className={label}>{t('contact.phone')}</label>
                <input id="c-phone" name="phone" type="tel" autoComplete="tel" maxLength={32} className="field" />
              </div>
              <div className="sm:col-span-2">
                <label htmlFor="c-type" className={label}>{t('contact.type')} *</label>
                <select id="c-type" name="type" required value={type} onChange={(e) => setType(e.target.value)} className="field">
                  <option value="" disabled>{t('contact.typePlaceholder')}</option>
                  {types.map((k) => <option key={k} value={k}>{t(`contact.types.${k}`)}</option>)}
                </select>
              </div>
              <div>
                <label htmlFor="c-date" className={label}>{t('contact.date')}</label>
                <input id="c-date" name="date" placeholder={t('contact.datePlaceholder')} maxLength={60} className="field" />
              </div>
              <div>
                <label htmlFor="c-guests" className={label}>{t('contact.guests')}</label>
                <input id="c-guests" name="guests" type="number" min={1} max={2000} inputMode="numeric" className="field" />
              </div>
              <div className="sm:col-span-2">
                <label htmlFor="c-msg" className={label}>{t('contact.message')} *</label>
                <textarea id="c-msg" name="message" rows={4} required minLength={5} maxLength={4000} className="field resize-y" />
              </div>
              <label className="flex cursor-pointer items-start gap-3 text-[14.5px] text-carbon/80 sm:col-span-2">
                <input type="checkbox" name="consent" required className="mt-1 size-[18px] shrink-0 accent-sage-deep" />
                <span>
                  <Trans i18nKey="contact.consentLong" components={{ privacy: <Link to="/privacy" className="text-gold-deep underline underline-offset-2" /> }} /> *
                </span>
              </label>
              <div className="flex flex-col items-center gap-3 sm:col-span-2">
                {error && <p role="alert" className="text-center text-[14px] text-[#9a3b2f]">{error}</p>}
                <button type="submit" disabled={status === 'sending'} className="min-h-12 rounded-full bg-gold px-10 text-[15px] font-medium text-carbon transition-colors hover:bg-carbon hover:text-ivory disabled:opacity-60">
                  {status === 'sending' ? t('contact.sending') : t('contact.submit')}
                </button>
                {PREVIEW && <p className="text-[13px] text-carbon/50">{t('contact.previewNote')}</p>}
              </div>
            </form>
          )}
        </div>
      </div>
    </section>
  )
}
