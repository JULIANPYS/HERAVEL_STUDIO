import { useRef } from 'react'
import { useTranslation } from 'react-i18next'
import SectionTitle from './SectionTitle'
import { asset } from '../asset'

const services = [
  { key: 'weddings', img: 'img/bodas.webp' },
  { key: 'anniversaries', img: 'img/aniversarios.webp' },
  { key: 'quinceaneras', img: 'img/quinceaneras.webp' },
  { key: 'babyshowers', img: 'img/baby-shower.webp' },
  { key: 'kids', img: 'img/infantiles.webp' },
] as const

const typeMap: Record<string, string> = { weddings: 'wedding', anniversaries: 'anniversary', quinceaneras: 'quinceanera', babyshowers: 'babyshower', kids: 'kids' }

export default function Services() {
  const { t } = useTranslation()
  const track = useRef<HTMLUListElement>(null)
  const step = (dir: 1 | -1) => {
    const el = track.current; if (!el) return
    const card = el.querySelector('li'); const w = card ? card.getBoundingClientRect().width + 20 : 300
    el.scrollBy({ left: dir * w, behavior: 'smooth' })
  }

  return (
    <section id="services" className="px-[max(5vw,16px)] py-[clamp(64px,9vw,120px)]">
      <div className="mx-auto max-w-[1240px]">
        <SectionTitle title={t('services.title')} lead={t('services.lead')} />
        <ul
          ref={track}
          tabIndex={0}
          aria-label={t('services.title')}
          onKeyDown={(e) => { if (e.key === 'ArrowRight') step(1); if (e.key === 'ArrowLeft') step(-1) }}
          className="no-scrollbar -mx-[max(5vw,16px)] mt-14 flex snap-x snap-mandatory gap-5 overflow-x-auto px-[max(5vw,16px)] pb-4 pt-3 lg:mx-0 lg:grid lg:grid-cols-5 lg:overflow-visible lg:px-0"
        >
          {services.map((s, i) => (
            <li key={s.key} className="reveal w-[72%] flex-none snap-center sm:w-[42%] lg:w-auto" style={{ transitionDelay: `${i * 90}ms` }}>
              <article className="group flex h-full flex-col">
                <div className="arch-line">
                  <div className="arch aspect-[4/5.4] bg-linen">
                    <img src={asset(s.img)} alt="" loading="lazy" width={880} height={1100} className="h-full w-full object-cover transition-transform duration-[1.6s] ease-out group-hover:scale-[1.04]" />
                  </div>
                </div>
                <h3 className="mt-7 text-center text-[25px]">{t(`services.items.${s.key}.title`)}</h3>
                <p className="mt-2 flex-1 text-center text-[15px] leading-relaxed text-carbon/70">{t(`services.items.${s.key}.text`)}</p>
                <a href="#contact" onClick={() => window.dispatchEvent(new CustomEvent('heravel:type', { detail: typeMap[s.key] }))} className="mx-auto mt-4 inline-flex min-h-11 items-center gap-2 text-[13.5px] font-medium text-gold-deep">
                  {t('services.more')} <span aria-hidden className="transition-transform group-hover:translate-x-1">→</span>
                </a>
              </article>
            </li>
          ))}
        </ul>
        <div className="mt-4 flex justify-center gap-3 lg:hidden">
          {([-1, 1] as const).map((d) => (
            <button key={d} type="button" onClick={() => step(d)} aria-label={d < 0 ? 'Previous' : 'Next'} className="grid size-11 place-items-center rounded-full border border-carbon/20 text-[18px] transition-colors hover:border-gold">
              <span aria-hidden>{d < 0 ? '←' : '→'}</span>
            </button>
          ))}
        </div>
      </div>
    </section>
  )
}
