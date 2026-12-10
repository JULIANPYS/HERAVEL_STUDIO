import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import PageIntro from '../components/PageIntro'
import Lightbox from '../components/Lightbox'
import { usePublic, useLang } from '../content/hooks'
import { imageUrl } from '../content/image'
import { tr } from '../content/types'
import { SHOW_SAMPLES } from '../sample'

export default function GalleryPage() {
  const { t } = useTranslation()
  const [open, setOpen] = useState<number | null>(null)
  const lang = useLang()
  const { rows } = usePublic('gallery_photos')
  const gallery = rows.map((p) => ({ id: p.id, src: imageUrl(p.image_path), w: p.width, h: p.height, caption: tr(p, 'caption', lang) }))
  return (
    <>
      <PageIntro title={t('gallery.title')} lead={t('gallery.lead')} />
      <section className="px-[max(5vw,16px)] pb-[clamp(64px,9vw,120px)]">
        <div className="mx-auto max-w-[1240px]">
          {SHOW_SAMPLES && <p className="mb-6 text-center text-[13px] text-carbon/50">{t('gallery.sampleNote')}</p>}
          <ul className="columns-2 gap-3 sm:gap-5 md:columns-3">
            {gallery.map((p, i) => (
              <li key={p.id} className="reveal mb-3 break-inside-avoid sm:mb-5" style={{ transitionDelay: `${(i % 3) * 80}ms` }}>
                <button type="button" onClick={() => setOpen(i)} className="group relative block w-full overflow-hidden bg-linen" aria-label={`${t('gallery.open')}: ${p.caption}`}>
                  <img src={p.src} alt="" loading="lazy" width={p.w} height={p.h} className="h-auto w-full transition-transform duration-[1.4s] ease-out group-hover:scale-[1.04]" />
                  <span className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-carbon/60 to-transparent p-4 pt-10 text-left font-serif text-[18px] italic text-ivory opacity-0 transition-opacity duration-500 group-hover:opacity-100 group-focus-visible:opacity-100">
                    {p.caption}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </div>
      </section>
      {open !== null && <Lightbox photos={gallery} index={open} onIndex={setOpen} onClose={() => setOpen(null)} />}
    </>
  )
}
