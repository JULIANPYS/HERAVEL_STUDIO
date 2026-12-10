import type React from 'react'
import { Link } from 'react-router'
import { useTranslation } from 'react-i18next'
import ParallaxHero from '../components/ParallaxHero'
import ParallaxGallery from '../components/ParallaxGallery'
import SectionTitle from '../components/SectionTitle'
import Approach from '../components/Approach'
import Testimonials from '../components/Testimonials'
import { usePublic, useLang } from '../content/hooks'
import { imageUrl } from '../content/image'
import { tr } from '../content/types'
import { asset } from '../asset'

export default function Home() {
  const { t } = useTranslation()
  const lang = useLang()
  const { rows: services } = usePublic('site_services')
  return (
    <>
      <ParallaxHero />
      <ParallaxGallery />

      <section className="bg-linen px-[max(5vw,16px)] py-[clamp(64px,9vw,120px)]">
        <div className="mx-auto max-w-[1240px]">
          <SectionTitle title={t('home.servicesTeaser')} lead={t('services.lead')} />
          <ul className="no-scrollbar -mx-[max(5vw,16px)] mt-12 flex snap-x snap-mandatory gap-5 overflow-x-auto px-[max(5vw,16px)] pb-2 pt-3 lg:mx-0 lg:grid lg:[grid-template-columns:repeat(var(--n),minmax(0,1fr))] lg:overflow-visible lg:px-0" style={{ '--n': Math.max(1, Math.min(services.length, 5)) } as React.CSSProperties}>
            {services.map((s, i) => (
              <li key={s.id} className="reveal w-[56%] flex-none snap-center sm:w-[34%] lg:w-auto" style={{ transitionDelay: `${i * 90}ms` }}>
                <Link to="/services" state={{ focus: s.slug }} className="group block text-center">
                  <div className="arch-line"><div className="arch aspect-[4/5.2] bg-ivory">
                    <img src={imageUrl(s.image_path)} alt="" loading="lazy" className="h-full w-full object-cover transition-transform duration-[1.6s] ease-out group-hover:scale-[1.05]" />
                  </div></div>
                  <h3 className="mt-6 text-[23px] transition-colors group-hover:text-gold-deep">{tr(s, 'title', lang)}</h3>
                </Link>
              </li>
            ))}
          </ul>
          <div className="mt-10 text-center">
            <Link to="/services" className="inline-flex min-h-11 items-center rounded-full border border-carbon/25 px-7 text-[14.5px] font-medium transition-colors hover:border-gold hover:text-gold-deep">{t('home.viewAll')}</Link>
          </div>
        </div>
      </section>

      <Approach />

      <Testimonials />

      <section className="bg-ivory px-[max(5vw,16px)] pb-[clamp(64px,8vw,110px)]">
        <div className="reveal relative mx-auto flex max-w-[1000px] flex-col items-center gap-6 border border-gold/50 px-[clamp(24px,5vw,64px)] py-[clamp(36px,5vw,56px)] text-center md:flex-row md:text-left">
          <div className="flex-1">
            <h2 className="text-[clamp(28px,3.2vw,40px)]">{t('home.quoteTeaser')}</h2>
            <p className="mt-2 text-[16px] text-carbon/70">{t('home.quoteTeaserText')}</p>
          </div>
          <Link to="/quote" className="shrink-0 rounded-full bg-carbon px-7 py-3.5 text-[14.5px] font-medium text-ivory transition-colors hover:bg-sage-deep">{t('home.quoteCta')}</Link>
        </div>
      </section>

      <section className="relative overflow-hidden bg-sage-deep px-[max(5vw,16px)] py-[clamp(72px,10vw,130px)] text-center text-ivory">
        <img src={asset('brand/heravel-simbolo-dorado.webp')} alt="" aria-hidden className="pointer-events-none absolute -right-24 -top-16 w-[min(460px,60vw)] opacity-[.12]" />
        <div className="reveal relative mx-auto max-w-[640px]">
          <h2 className="text-[clamp(34px,4.4vw,54px)] text-ivory">{t('home.ctaTitle')}</h2>
          <p className="mt-4 text-[17px] text-ivory/80">{t('home.ctaText')}</p>
          <Link to="/contact" className="mt-8 inline-block rounded-full bg-gold px-8 py-3.5 text-[15px] font-medium text-carbon transition-colors hover:bg-ivory">{t('hero.primary')}</Link>
        </div>
      </section>
    </>
  )
}
