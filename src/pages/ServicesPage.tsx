import { useEffect } from 'react'
import { Link, useLocation } from 'react-router'
import { useTranslation } from 'react-i18next'
import PageIntro from '../components/PageIntro'
import Parallax from '../components/Parallax'
import { usePublic, useLang } from '../content/hooks'
import { imageUrl } from '../content/image'
import { tr, trList } from '../content/types'

export default function ServicesPage() {
  const { t } = useTranslation()
  const lang = useLang()
  const { rows: services } = usePublic('site_services')
  const loc = useLocation()
  const focus = (loc.state as { focus?: string } | null)?.focus

  useEffect(() => {
    if (!focus) return
    const id = setTimeout(() => document.getElementById(`svc-${focus}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 350)
    return () => clearTimeout(id)
  }, [focus, services.length])

  return (
    <>
      <PageIntro title={t('servicesPage.title')} lead={t('servicesPage.lead')} />
      <div className="px-[max(5vw,16px)] pb-[clamp(64px,9vw,120px)]">
        {services.map((s, i) => {
          const items = trList(s, 'includes', lang)
          const flip = i % 2 === 1
          return (
            <article id={`svc-${s.slug}`} key={s.id} className="mx-auto grid max-w-[1120px] scroll-mt-28 items-center gap-[clamp(32px,6vw,88px)] py-[clamp(40px,6vw,80px)] md:grid-cols-2">
              <div className={`relative ${flip ? 'md:order-2' : ''}`}>
                <Parallax depth={-0.06}>
                  <div className="reveal arch-line mx-auto w-full max-w-[420px]">
                    <div className="arch aspect-[4/5] bg-linen"><img src={imageUrl(s.image_path)} alt="" loading="lazy" className="h-full w-full object-cover" /></div>
                  </div>
                </Parallax>
              </div>
              <div className="reveal [transition-delay:120ms]">
                <h2 className="text-[clamp(34px,4vw,48px)]">{tr(s, 'title', lang)}</h2>
                <p className="mt-4 max-w-[48ch] text-[17px] text-carbon/75">{tr(s, 'summary', lang)}</p>
                {items.length > 0 && <h3 className="mt-8 font-sans text-[13px] font-semibold text-sage-deep">{t('servicesPage.includes')}</h3>}
                {items.length > 0 && <ul className="mt-3 divide-y divide-gold/30 border-y border-gold/30">
                  {items.map((it) => (
                    <li key={it} className="flex items-center gap-3 py-3 text-[15.5px]">
                      <span aria-hidden className="size-[7px] shrink-0 rotate-45 border border-gold" />{it}
                    </li>
                  ))}
                </ul>}
                <Link to="/contact" state={{ type: s.contact_type }} className="mt-8 inline-flex min-h-11 items-center gap-2 rounded-full bg-carbon px-7 text-[14.5px] font-medium text-ivory transition-colors hover:bg-sage-deep">
                  {t('services.more')} <span aria-hidden>→</span>
                </Link>
              </div>
            </article>
          )
        })}
      </div>
    </>
  )
}
