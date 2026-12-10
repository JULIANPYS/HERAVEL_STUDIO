import { useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { usePublic } from '../content/hooks'
import { tr } from '../content/types'
import { useReducedMotion } from '../useScrollFx'

export default function Testimonials() {
  const { t, i18n } = useTranslation()
  const lang = i18n.resolvedLanguage === 'es' ? 'es' : 'en'
  const { rows: items } = usePublic('testimonials')
  const track = useRef<HTMLUListElement>(null)
  const [i, setI] = useState(0)
  const [paused, setPaused] = useState(false)
  const reduced = useReducedMotion()

  const goTo = (k: number) => {
    const el = track.current; if (!el) return
    const n = items.length; const idx = (k + n) % n
    el.scrollTo({ left: idx * el.clientWidth, behavior: reduced ? 'auto' : 'smooth' })
  }
  useEffect(() => {
    const el = track.current; if (!el) return
    const on = () => setI(Math.round(el.scrollLeft / Math.max(1, el.clientWidth)))
    el.addEventListener('scroll', on, { passive: true })
    return () => el.removeEventListener('scroll', on)
  }, [])
  useEffect(() => {
    if (paused || reduced || items.length < 2) return
    const id = setInterval(() => goTo(i + 1), 7000)
    return () => clearInterval(id)
  })

  if (!items.length) return null
  return (
    <section aria-roledescription="carousel" aria-label={t('testimonials.title')} className="paper px-[max(5vw,16px)] py-[clamp(72px,10vw,130px)]"
      onMouseEnter={() => setPaused(true)} onMouseLeave={() => setPaused(false)} onFocus={() => setPaused(true)} onBlur={() => setPaused(false)}>
      <div className="mx-auto max-w-[900px] text-center">
        <div className="rule mx-auto mb-6 w-28" aria-hidden><i /></div>
        <h2 className="text-[clamp(30px,3.6vw,44px)]">{t('testimonials.title')}</h2>
        <ul ref={track} tabIndex={0} onKeyDown={(e) => { if (e.key === 'ArrowRight') goTo(i + 1); if (e.key === 'ArrowLeft') goTo(i - 1) }}
          className="no-scrollbar mt-8 flex snap-x snap-mandatory overflow-x-auto">
          {items.map((x, k) => (
            <li key={x.id} aria-roledescription="slide" aria-label={`${k + 1} / ${items.length}`} className="w-full flex-none snap-center px-2">
              <figure>
                <span aria-hidden className="block font-serif text-[80px] leading-[.6] text-gold">“</span>
                <blockquote className="mx-auto mt-4 max-w-[30ch] font-serif text-[clamp(24px,3vw,36px)] italic leading-snug text-carbon">{tr(x, 'quote', lang)}</blockquote>
                <figcaption className="mt-6">
                  <span className="block font-script text-[34px] leading-none text-gold-deep">{x.author}</span>
                  <span className="mt-2 block text-[13px] text-carbon/55">{tr(x, 'event_label', lang)}</span>
                </figcaption>
              </figure>
            </li>
          ))}
        </ul>
        <div className="mt-8 flex items-center justify-center gap-4">
          <button type="button" onClick={() => goTo(i - 1)} aria-label={t('gallery.prev')} className="grid size-11 place-items-center rounded-full border border-carbon/20 transition-colors hover:border-gold">←</button>
          <div className="flex gap-1">
            {items.map((x, k) => (
              <button key={x.id} type="button" onClick={() => goTo(k)} aria-label={`${k + 1}`} aria-current={k === i} className="grid size-8 place-items-center">
                <span className={`block size-[7px] rotate-45 border border-gold transition-colors ${k === i ? 'bg-gold' : ''}`} />
              </button>
            ))}
          </div>
          <button type="button" onClick={() => goTo(i + 1)} aria-label={t('gallery.next')} className="grid size-11 place-items-center rounded-full border border-carbon/20 transition-colors hover:border-gold">→</button>
        </div>
        {items.some((x) => x.sample) && <p className="mt-6 text-[12.5px] text-carbon/45">{t('testimonials.sampleNote')}</p>}
      </div>
    </section>
  )
}
