import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import PageIntro from '../components/PageIntro'
import Lightbox from '../components/Lightbox'
import { usePublic, useLang } from '../content/hooks'
import { imageUrl } from '../content/image'
import { MEDIA_CATEGORIES, tr } from '../content/types'
import { SHOW_SAMPLES } from '../sample'

export default function GalleryPage() {
  const { t } = useTranslation()
  const [open, setOpen] = useState<number | null>(null)
  const [cat, setCat] = useState<string>('all')
  const lang = useLang()
  const { rows } = usePublic('gallery_photos')
  const all = rows.map((p) => {
    const video = p.media_type === 'video'
    return {
      id: p.id, video, category: p.category ?? 'other', w: p.width, h: p.height, caption: tr(p, 'caption', lang),
      src: imageUrl(p.image_path),
      thumb: imageUrl((video ? p.thumb_path || p.poster_path : p.thumb_path) || p.image_path),
      poster: video ? imageUrl(p.poster_path || p.thumb_path || '') : undefined,
    }
  })
  const cats = MEDIA_CATEGORIES.filter((c) => all.some((p) => p.category === c))
  const gallery = cat === 'all' ? all : all.filter((p) => p.category === cat)
  const chip = (key: string, label: string) => (
    <button key={key} type="button" aria-pressed={cat === key} onClick={() => { setCat(key); setOpen(null) }}
      className={`min-h-10 rounded-full border px-4 text-[14px] transition-colors ${cat === key ? 'border-carbon bg-carbon text-ivory' : 'border-carbon/20 hover:border-gold'}`}>{label}</button>
  )
  return (
    <>
      <PageIntro title={t('gallery.title')} lead={t('gallery.lead')} />
      <section className="px-[max(5vw,16px)] pb-[clamp(64px,9vw,120px)]">
        <div className="mx-auto max-w-[1240px]">
          {SHOW_SAMPLES && <p className="mb-6 text-center text-[13px] text-carbon/50">{t('gallery.sampleNote')}</p>}
          {cats.length > 1 && (
            <div className="mb-8 flex flex-wrap justify-center gap-2" role="group" aria-label={t('gallery.filter')}>
              {chip('all', t('gallery.all'))}
              {cats.map((c) => chip(c, t(`media.cat.${c}`)))}
            </div>
          )}
          <ul className="columns-2 gap-3 sm:gap-5 md:columns-3">
            {gallery.map((p, i) => (
              <li key={p.id} className="reveal mb-3 break-inside-avoid sm:mb-5" style={{ transitionDelay: `${(i % 3) * 80}ms` }}>
                <button type="button" onClick={() => setOpen(i)} className="group relative block w-full overflow-hidden bg-linen" aria-label={`${t(p.video ? 'gallery.play' : 'gallery.open')}: ${p.caption || t(`media.cat.${p.category}`)}`}>
                  <img src={p.thumb} alt="" loading="lazy" decoding="async" width={p.w} height={p.h} className="h-auto w-full transition-transform duration-[1.4s] ease-out group-hover:scale-[1.04]" />
                  {p.video && (
                    <span aria-hidden className="pointer-events-none absolute left-1/2 top-1/2 grid size-16 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full border border-ivory/70 bg-carbon/35 pl-1 text-[22px] text-ivory backdrop-blur-[2px] transition-transform duration-500 group-hover:scale-110">▶</span>
                  )}
                  {p.caption && (
                    <span className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-carbon/60 to-transparent p-4 pt-10 text-left font-serif text-[18px] italic text-ivory opacity-0 transition-opacity duration-500 group-hover:opacity-100 group-focus-visible:opacity-100">
                      {p.caption}
                    </span>
                  )}
                </button>
              </li>
            ))}
          </ul>
        </div>
      </section>
      {open !== null && gallery[open] && <Lightbox photos={gallery} index={open} onIndex={setOpen} onClose={() => setOpen(null)} />}
    </>
  )
}
