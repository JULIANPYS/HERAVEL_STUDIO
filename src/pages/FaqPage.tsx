import { Link } from 'react-router'
import { useTranslation } from 'react-i18next'
import PageIntro from '../components/PageIntro'
import RichText from '../components/RichText'
import { useLang, usePublic } from '../content/hooks'
import { tr } from '../content/types'

export default function FaqPage() {
  const { t } = useTranslation()
  const lang = useLang()
  const { rows } = usePublic('faqs')
  return (
    <>
      <PageIntro title={t('faq.title')} lead={t('faq.lead')} />
      <section className="px-[max(5vw,16px)] pb-[clamp(64px,9vw,120px)]">
        <div className="mx-auto max-w-[780px]">
          <ul className="divide-y divide-gold/35 border-y border-gold/35">
            {rows.map((f) => (
              <li key={f.id}>
                <details className="group py-2">
                  <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-6 py-3 font-serif text-[clamp(21px,2.3vw,25px)] leading-snug [&::-webkit-details-marker]:hidden">
                    {tr(f, 'question', lang)}
                    <span aria-hidden className="grid size-9 shrink-0 place-items-center rounded-full border border-gold/60 text-[20px] text-gold-deep transition-transform duration-300 group-open:rotate-45">+</span>
                  </summary>
                  <RichText text={tr(f, 'answer', lang)} className="pb-5 pr-12 text-[16px] leading-relaxed text-carbon/75 [&>p:first-child]:mt-0" />
                </details>
              </li>
            ))}
          </ul>
          <div className="mt-12 text-center">
            <p className="text-[16px] text-carbon/70">{t('faq.more')}</p>
            <Link to="/contact" className="mt-4 inline-block rounded-full bg-carbon px-7 py-3.5 text-[14.5px] font-medium text-ivory transition-colors hover:bg-sage-deep">{t('hero.primary')}</Link>
          </div>
        </div>
      </section>
    </>
  )
}
