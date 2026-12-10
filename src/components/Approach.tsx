import { useTranslation } from 'react-i18next'
import SectionTitle from './SectionTitle'

type Step = { title: string; text: string }

export default function Approach() {
  const { t } = useTranslation()
  const steps = t('approach.steps', { returnObjects: true }) as Step[]
  return (
    <section className="bg-linen px-[max(5vw,16px)] py-[clamp(64px,8vw,110px)]">
      <div className="mx-auto max-w-[1240px]">
        <SectionTitle title={t('approach.title')} />
        <ol className="relative mt-14 grid gap-10 sm:grid-cols-2 lg:grid-cols-4 lg:gap-8">
          <span aria-hidden className="absolute left-[12.5%] right-[12.5%] top-[7px] hidden h-px bg-gold/50 lg:block" />
          {steps.map((s, i) => (
            <li key={s.title} className="reveal relative text-center" style={{ transitionDelay: `${i * 110}ms` }}>
              <span aria-hidden className="relative mx-auto block size-[15px] rotate-45 border border-gold bg-linen">
                <span className="absolute inset-[4px] bg-gold" />
              </span>
              <h3 className="mt-6 text-[26px]">{s.title}</h3>
              <p className="mx-auto mt-2 max-w-[30ch] text-[15px] leading-relaxed text-carbon/70">{s.text}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  )
}
