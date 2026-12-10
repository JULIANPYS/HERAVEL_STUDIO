import { useTranslation } from 'react-i18next'
import { asset } from '../asset'

type Value = { title: string; text: string }

export default function About() {
  const { t } = useTranslation()
  const values = t('about.values', { returnObjects: true }) as Value[]
  return (
    <section className="paper px-[max(5vw,16px)] pb-[clamp(64px,9vw,128px)] pt-[clamp(24px,4vw,48px)]">
      <div className="mx-auto grid max-w-[1240px] items-center gap-[clamp(40px,7vw,96px)] md:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]">
        <div className="reveal arch-line mx-auto w-full max-w-[440px]">
          <div className="arch aspect-[4/5] bg-linen">
            <img src={asset('img/nosotros.webp')} alt="" loading="lazy" width={880} height={1100} className="h-full w-full object-cover" />
          </div>
        </div>
        <div className="reveal [transition-delay:150ms]">
          <div className="rule mb-6 w-28" aria-hidden><i /></div>
          <h2 className="max-w-[18ch] text-[clamp(32px,4vw,48px)]">{t('about.title')}</h2>
          <p className="mt-6 max-w-[60ch] text-[16.5px] text-carbon/80">{t('about.p1')}</p>
          <p className="mt-4 max-w-[60ch] text-[16.5px] text-carbon/80">{t('about.p2')}</p>
          <dl className="mt-10 grid gap-6 border-t border-gold/40 pt-8 sm:grid-cols-3">
            {values.map((v) => (
              <div key={v.title}>
                <dt className="font-serif text-[23px] italic text-sage-deep">{v.title}</dt>
                <dd className="mt-1 text-[14.5px] text-carbon/70">{v.text}</dd>
              </div>
            ))}
          </dl>
          <p className="mt-10 font-script text-[clamp(34px,4vw,44px)] leading-none text-gold-deep" aria-hidden>{t('hero.signature')}</p>
        </div>
      </div>
    </section>
  )
}
