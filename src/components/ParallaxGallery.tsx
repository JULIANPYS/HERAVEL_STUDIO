import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'
import Parallax from './Parallax'
import { asset } from '../asset'

/** Three photographs at three depths around a quiet paragraph. */
export default function ParallaxGallery() {
  const { t } = useTranslation()
  return (
    <section className="relative overflow-hidden bg-ivory px-[max(5vw,16px)] py-[clamp(80px,12vw,170px)]">
      <div className="relative mx-auto grid max-w-[1240px] items-center gap-10 md:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)_minmax(0,1fr)]">
        <div className="relative">
          <Parallax depth={-0.12}>
            <div className="arch-line mx-auto w-[78%] md:w-full"><div className="arch aspect-[4/5.4]"><img src={asset('img/aniversarios.webp')} alt="" loading="lazy" className="h-full w-full object-cover" /></div></div>
          </Parallax>
        </div>
        <div className="reveal relative z-10 text-center md:py-24">
          <div className="rule mx-auto mb-6 w-28" aria-hidden><i /></div>
          <h2 className="text-[clamp(32px,4vw,50px)]">{t('home.galleryTitle')}</h2>
          <p className="mx-auto mt-5 max-w-[42ch] text-[16.5px] text-carbon/75">{t('home.galleryText')}</p>
          <div className="mt-7 flex flex-wrap justify-center gap-x-6">
            <Link to="/gallery" className="inline-flex min-h-11 items-center gap-2 text-[14px] font-medium text-gold-deep">{t('gallery.viewAll')} <span aria-hidden>→</span></Link>
            <Link to="/about" className="inline-flex min-h-11 items-center gap-2 text-[14px] font-medium text-gold-deep">{t('home.aboutLink')} <span aria-hidden>→</span></Link>
          </div>
        </div>
        <div className="relative hidden md:block">
          <Parallax depth={0.16}>
            <div className="mx-auto w-full translate-y-16"><div className="arch aspect-[4/5.4] shadow-[0_30px_60px_-35px_rgba(31,36,33,.5)]"><img src={asset('img/baby-shower.webp')} alt="" loading="lazy" className="h-full w-full object-cover" /></div></div>
          </Parallax>
          <Parallax depth={-0.3} className="absolute -left-14 -top-10 w-[46%]">
            <div className="arch aspect-[4/5] border-[6px] border-ivory shadow-[0_20px_40px_-25px_rgba(31,36,33,.55)]"><img src={asset('img/infantiles.webp')} alt="" loading="lazy" className="h-full w-full object-cover" /></div>
          </Parallax>
        </div>
      </div>
    </section>
  )
}
