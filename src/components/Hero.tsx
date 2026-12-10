import { useTranslation } from 'react-i18next'
import { asset } from '../asset'

export default function Hero() {
  const { t } = useTranslation()
  return (
    <section id="top" className="paper relative px-[max(5vw,16px)] pb-[clamp(48px,7vw,96px)] pt-[clamp(104px,10vw,128px)]">
      <div className="mx-auto max-w-[1240px] text-center">
        <img src={asset('brand/heravel-simbolo.webp')} alt="" aria-hidden width={86} height={92} className="reveal mx-auto h-[clamp(64px,6vw,80px)] w-auto" />
        <h1 className="reveal mx-auto mt-5 max-w-[22ch] text-[clamp(40px,5.2vw,66px)] text-carbon [transition-delay:120ms]">
          {t('hero.title')}
        </h1>
        <p className="reveal mx-auto mt-5 max-w-[58ch] text-[clamp(16px,1.4vw,17.5px)] text-carbon/75 [transition-delay:220ms]">
          {t('hero.lead')}
        </p>
        <div className="reveal mt-8 flex flex-wrap items-center justify-center gap-3 [transition-delay:320ms]">
          <a href="#contact" className="rounded-full bg-carbon px-7 py-3.5 text-[14.5px] font-medium text-ivory transition-colors hover:bg-sage-deep">
            {t('hero.primary')}
          </a>
          <a href="#services" className="rounded-full border border-carbon/25 px-7 py-3.5 text-[14.5px] font-medium transition-colors hover:border-gold hover:text-gold-deep">
            {t('hero.secondary')}
          </a>
        </div>
        <div className="reveal arch-wide-line mx-auto mt-[clamp(40px,4.5vw,60px)] max-w-[1120px] [transition-delay:380ms]">
          <div className="arch-wide aspect-[3/2] sm:aspect-[16/8] lg:aspect-[16/7]">
            <img
              src={asset('img/hero.webp')}
              alt=""
              width={1536} height={1024}
              className="h-full w-full object-cover object-[50%_62%]"
              fetchPriority="high"
            />
          </div>
        </div>
      </div>
    </section>
  )
}
