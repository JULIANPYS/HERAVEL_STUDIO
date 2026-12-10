import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router'
import { useTranslation } from 'react-i18next'
import { gpc, readConsent, saveConsent } from '../consent'

export default function CookieBanner() {
  const { t } = useTranslation()
  const [show, setShow] = useState(false)
  const [custom, setCustom] = useState(false)
  const [analytics, setAnalytics] = useState(false)
  const [marketing, setMarketing] = useState(false)
  const dialog = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const c = readConsent()
    if (!c) {
      if (gpc()) saveConsent(false, false) // GPC = reject optional, no banner needed
      else setShow(true)
    }
    const open = () => {
      const cur = readConsent()
      setAnalytics(!!cur?.analytics); setMarketing(!!cur?.marketing)
      setCustom(true); setShow(true)
    }
    window.addEventListener('heravel:cookie-settings', open)
    return () => window.removeEventListener('heravel:cookie-settings', open)
  }, [])

  useEffect(() => { if (show && custom) dialog.current?.focus() }, [show, custom])

  if (!show) return null
  const done = (a: boolean, m: boolean) => { saveConsent(a, m); setShow(false); setCustom(false) }
  const btn = 'min-h-11 rounded-full px-5 text-[14px] font-medium transition-colors'

  return (
    <div className="fixed inset-x-0 bottom-0 z-[70] p-3 sm:p-5" role="region" aria-label={t('cookies.title')}>
      <div ref={dialog} tabIndex={-1} role={custom ? 'dialog' : undefined} aria-modal={custom || undefined} aria-labelledby="ck-title"
        className="relative mx-auto max-w-[880px] bg-ivory p-6 text-carbon shadow-[0_20px_60px_-20px_rgba(31,36,33,.45)] outline-none sm:p-8">
        <div aria-hidden className="pointer-events-none absolute inset-[7px] border border-gold/45" />
        <div className="relative">
          <h2 id="ck-title" className="text-[26px]">{t('cookies.title')}</h2>
          <p className="mt-2 max-w-[68ch] text-[14.5px] text-carbon/75">
            {t('cookies.text')} <Link to="/cookies" className="text-gold-deep underline underline-offset-2">{t('cookies.more')}</Link>
          </p>

          {custom && (
            <fieldset className="mt-5 divide-y divide-gold/30 border-y border-gold/30">
              <legend className="sr-only">{t('cookies.customize')}</legend>
              {([
                ['necessary', true, null],
                ['analytics', analytics, setAnalytics],
                ['marketing', marketing, setMarketing],
              ] as const).map(([k, val, set]) => (
                <label key={k} className="flex items-start justify-between gap-6 py-4">
                  <span>
                    <span className="block font-serif text-[20px]">{t(`cookies.cat.${k}.name`)}</span>
                    <span className="block text-[13.5px] text-carbon/65">{t(`cookies.cat.${k}.desc`)}</span>
                  </span>
                  <input type="checkbox" checked={val} disabled={!set} onChange={(e) => set?.(e.target.checked)}
                    className="mt-1.5 size-5 shrink-0 accent-sage-deep disabled:opacity-60" />
                </label>
              ))}
            </fieldset>
          )}

          <div className="mt-6 flex flex-wrap gap-3">
            <button type="button" onClick={() => done(true, true)} className={`${btn} bg-carbon text-ivory hover:bg-sage-deep`}>{t('cookies.accept')}</button>
            <button type="button" onClick={() => done(false, false)} className={`${btn} bg-carbon text-ivory hover:bg-sage-deep`}>{t('cookies.reject')}</button>
            {custom
              ? <button type="button" onClick={() => done(analytics, marketing)} className={`${btn} border border-carbon/25 hover:border-gold`}>{t('cookies.save')}</button>
              : <button type="button" onClick={() => setCustom(true)} className={`${btn} border border-carbon/25 hover:border-gold`}>{t('cookies.customize')}</button>}
          </div>
        </div>
      </div>
    </div>
  )
}
