import { useEffect, useRef } from 'react'
import { useTranslation } from 'react-i18next'
export type LightboxPhoto = { src: string; caption: string; video?: boolean; poster?: string }

export default function Lightbox({ photos, index, onClose, onIndex }: { photos: LightboxPhoto[]; index: number; onClose: () => void; onIndex: (i: number) => void }) {
  const { t } = useTranslation()
  const closeBtn = useRef<HTMLButtonElement>(null)
  const touchX = useRef<number | null>(null)
  const n = photos.length
  const go = (d: number) => onIndex((index + d + n) % n)
  const p = photos[index]

  useEffect(() => {
    const prev = document.activeElement as HTMLElement | null
    closeBtn.current?.focus()
    document.body.style.overflow = 'hidden'
    return () => { document.body.style.overflow = ''; prev?.focus() }
  }, [])

  useEffect(() => {
    const on = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
      if (e.key === 'ArrowRight') go(1)
      if (e.key === 'ArrowLeft') go(-1)
    }
    window.addEventListener('keydown', on)
    return () => window.removeEventListener('keydown', on)
  })

  const btn = 'grid size-12 place-items-center rounded-full border border-ivory/30 text-ivory transition-colors hover:border-gold hover:text-gold'
  return (
    <div role="dialog" aria-modal="true" aria-label={t('gallery.viewer')} className="fixed inset-0 z-[80] flex flex-col bg-carbon/95 backdrop-blur-sm"
      onTouchStart={(e) => { touchX.current = e.touches[0].clientX }}
      onTouchEnd={(e) => { if (touchX.current === null) return; const dx = e.changedTouches[0].clientX - touchX.current; if (Math.abs(dx) > 50) go(dx < 0 ? 1 : -1); touchX.current = null }}>
      <div className="flex items-center justify-between px-4 py-3 text-[13px] text-ivory/70 sm:px-6">
        <span aria-live="polite">{index + 1} / {n}</span>
        <button ref={closeBtn} type="button" onClick={onClose} className={btn} aria-label={t('gallery.close')}><span aria-hidden className="text-[22px] leading-none">×</span></button>
      </div>
      <figure className="flex min-h-0 flex-1 flex-col items-center justify-center px-3 pb-4 sm:px-20" onClick={(e) => { if (e.target === e.currentTarget) onClose() }}>
        {p.video
          ? <video key={p.src} src={p.src} poster={p.poster} controls autoPlay playsInline className="lb-in max-h-[calc(100%-48px)] max-w-full bg-black object-contain shadow-2xl" aria-label={p.caption || undefined} />
          : <img key={p.src} src={p.src} alt={p.caption} className="lb-in max-h-[calc(100%-48px)] max-w-full object-contain shadow-2xl" />}
        <figcaption className="mt-4 text-center font-serif text-[20px] italic text-ivory/85">{p.caption}</figcaption>
      </figure>
      <button type="button" onClick={() => go(-1)} aria-label={t('gallery.prev')} className={`${btn} absolute left-3 top-1/2 hidden -translate-y-1/2 sm:grid`}>←</button>
      <button type="button" onClick={() => go(1)} aria-label={t('gallery.next')} className={`${btn} absolute right-3 top-1/2 hidden -translate-y-1/2 sm:grid`}>→</button>
    </div>
  )
}
