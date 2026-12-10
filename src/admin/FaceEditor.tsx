// Review and fix the pixelated faces of one photo. Works on the private original, so it can be redone at any time.
import { useEffect, useRef, useState, type PointerEvent } from 'react'
import { createPortal } from 'react-dom'
import { useTranslation } from 'react-i18next'
import { adminSave } from '../content/store'
import { imageUrl } from '../content/image'
import type { FaceBox, PhotoRow } from '../content/types'
import { detectFaces } from './faces'
import { drop, encode, loadImage, PRIVATE_BUCKET, PUBLIC_BUCKET, put } from './media'
import { Btn } from './ui'

export default function FaceEditor({ row, onClose, onSaved }: { row: PhotoRow; onClose: () => void; onSaved: () => void }) {
  const { t } = useTranslation()
  const [src, setSrc] = useState<ImageBitmap | null>(null)
  const [url, setUrl] = useState('')
  const [boxes, setBoxes] = useState<FaceBox[]>(row.face_boxes ?? [])
  const [busy, setBusy] = useState('')
  const [err, setErr] = useState('')
  const [draw, setDraw] = useState<{ x0: number; y0: number; x: number; y: number } | null>(null)
  const area = useRef<HTMLDivElement>(null)

  // Load the unblurred original (private) or, the first time, the current public photo.
  useEffect(() => {
    let alive = true; let made = ''
    ;(async () => {
      try {
        setBusy(t('faces.loading'))
        const bmp = row.original_path
          ? await loadImage(PRIVATE_BUCKET, row.original_path, imageUrl(row.original_path))
          : await loadImage(PUBLIC_BUCKET, row.image_path, imageUrl(row.image_path))
        if (!alive) { bmp.close(); return }
        const c = document.createElement('canvas'); c.width = bmp.width; c.height = bmp.height
        c.getContext('2d')!.drawImage(bmp, 0, 0)
        const blob = await new Promise<Blob | null>((r) => c.toBlob(r, 'image/jpeg', 0.9))
        made = blob ? URL.createObjectURL(blob) : ''
        setUrl(made); setSrc(bmp)
        if (!(row.face_boxes ?? []).length) { setBusy(t('faces.detecting')); setBoxes(await detectFaces(bmp)) }
        setBusy('')
      } catch (e) { setBusy(''); setErr(`${t('faces.loadError')} (${(e as Error).message})`) }
    })()
    return () => { alive = false; if (made) URL.revokeObjectURL(made) }
  }, [row.id]) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    const on = (e: KeyboardEvent) => { if (e.key === 'Escape' && !busy) onClose() }
    window.addEventListener('keydown', on); return () => window.removeEventListener('keydown', on)
  }, [busy, onClose])

  const redetect = async () => {
    if (!src) return
    setBusy(t('faces.detecting')); setErr('')
    try {
      const found = await detectFaces(src)
      // keep the boxes drawn by hand, add the new ones that do not overlap them
      setBoxes((cur) => [...cur, ...found.filter((f) => !cur.some((c) => Math.abs(c.x - f.x) < f.w / 2 && Math.abs(c.y - f.y) < f.h / 2))])
    } catch (e) { setErr(`${t('faces.detectError')} (${(e as Error).message})`) }
    setBusy('')
  }

  const rel = (e: PointerEvent) => {
    const r = area.current!.getBoundingClientRect()
    return { x: Math.min(1, Math.max(0, (e.clientX - r.left) / r.width)), y: Math.min(1, Math.max(0, (e.clientY - r.top) / r.height)) }
  }
  const down = (e: PointerEvent<HTMLDivElement>) => {
    if (e.target !== e.currentTarget || busy) return
    const p = rel(e); area.current!.setPointerCapture(e.pointerId); setDraw({ x0: p.x, y0: p.y, x: p.x, y: p.y })
  }
  const move = (e: PointerEvent<HTMLDivElement>) => { if (draw) { const p = rel(e); setDraw({ ...draw, x: p.x, y: p.y }) } }
  const up = () => {
    if (!draw) return
    const b = { x: Math.min(draw.x0, draw.x), y: Math.min(draw.y0, draw.y), w: Math.abs(draw.x - draw.x0), h: Math.abs(draw.y - draw.y0), blur: true }
    if (b.w > 0.01 && b.h > 0.01) setBoxes((cur) => [...cur, b])
    setDraw(null)
  }

  const save = async () => {
    if (!src) return
    setBusy(t('faces.saving')); setErr('')
    try {
      const id = crypto.randomUUID()
      let original_path = row.original_path ?? null
      if (!original_path) {
        const orig = await encode(src, 2000, 0.9)
        original_path = await put(PRIVATE_BUCKET, `gallery/${id}.webp`, orig.blob, 'image/webp')
      }
      const full = await encode(src, 2000, 0.84, boxes)
      const thumb = await encode(src, 720, 0.8, boxes)
      const image_path = await put(PUBLIC_BUCKET, `site/gallery/${id}.webp`, full.blob, 'image/webp')
      const thumb_path = await put(PUBLIC_BUCKET, `site/gallery/thumbs/${id}.webp`, thumb.blob, 'image/webp')
      await adminSave('gallery_photos', {
        id: row.id, image_path, thumb_path, original_path, width: full.width, height: full.height, bytes: full.blob.size,
        face_boxes: boxes, faces_blurred: boxes.some((b) => b.blur), faces_reviewed: true,
      })
      // the old public files may show faces: delete them
      await drop(PUBLIC_BUCKET, [row.image_path, row.thumb_path].filter((p) => p !== image_path && p !== thumb_path))
      setBusy(''); onSaved()
    } catch (e) { setBusy(''); setErr(`${t('adm.saveError')} (${(e as Error).message})`) }
  }

  const marked = boxes.filter((b) => b.blur).length
  return createPortal(
    <div role="dialog" aria-modal="true" aria-label={t('faces.title')} className="fixed inset-0 z-[200] flex flex-col bg-carbon text-ivory">
      <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
        <div>
          <h2 className="font-serif text-[24px]">{t('faces.title')}</h2>
          <p className="max-w-[90ch] text-[13px] text-ivory/70">{t('faces.help')}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Btn className="border-ivory/30 text-ivory" disabled={!!busy || !src} onClick={redetect}>{t('faces.detect')}</Btn>
          <Btn className="border-ivory/30 text-ivory" disabled={!!busy || !boxes.length} onClick={() => setBoxes((c) => c.map((b) => ({ ...b, blur: true })))}>{t('faces.all')}</Btn>
          <Btn className="border-ivory/30 text-ivory" disabled={!!busy} onClick={onClose}>{t('admin.discard')}</Btn>
          <Btn kind="gold" disabled={!!busy || !src} onClick={save}>{t('faces.save', { count: marked })}</Btn>
        </div>
      </div>
      <div className="flex min-h-0 flex-1 items-center justify-center overflow-auto p-3">
        {url && (
          <div ref={area} onPointerDown={down} onPointerMove={move} onPointerUp={up}
            className="relative inline-block max-h-full cursor-crosshair touch-none select-none"
            style={{ aspectRatio: src ? `${src.width} / ${src.height}` : undefined, height: 'min(100%, calc(100svh - 150px))' }}>
            <img src={url} alt="" draggable={false} className="pointer-events-none h-full w-full" />
            {boxes.map((b, i) => (
              <div key={i} className={`group absolute border-2 ${b.blur ? 'border-[#e0604c] bg-[#e0604c]/25' : 'border-dashed border-[#9fd3a8] bg-transparent'}`}
                style={{ left: `${b.x * 100}%`, top: `${b.y * 100}%`, width: `${b.w * 100}%`, height: `${b.h * 100}%` }}>
                <button type="button" onClick={() => setBoxes((c) => c.map((x, j) => (j === i ? { ...x, blur: !x.blur } : x)))}
                  className="absolute inset-0" aria-label={t(b.blur ? 'faces.unmark' : 'faces.mark', { n: i + 1 })} title={t(b.blur ? 'faces.unmark' : 'faces.mark', { n: i + 1 })} />
                <button type="button" onClick={() => setBoxes((c) => c.filter((_, j) => j !== i))} aria-label={t('faces.remove', { n: i + 1 })}
                  className="absolute -right-3 -top-3 grid size-6 place-items-center rounded-full bg-ivory text-[13px] text-carbon shadow">×</button>
              </div>
            ))}
            {draw && <div className="pointer-events-none absolute border-2 border-gold" style={{ left: `${Math.min(draw.x0, draw.x) * 100}%`, top: `${Math.min(draw.y0, draw.y) * 100}%`, width: `${Math.abs(draw.x - draw.x0) * 100}%`, height: `${Math.abs(draw.y - draw.y0) * 100}%` }} />}
          </div>
        )}
      </div>
      <div className="flex flex-wrap items-center justify-between gap-3 px-4 pb-4 text-[13.5px] sm:px-6" role="status">
        <span className="text-ivory/75">
          <span className="mr-4"><i className="mr-1.5 inline-block size-3 border-2 border-[#e0604c] bg-[#e0604c]/25 align-middle" />{t('faces.legendBlur')}</span>
          <span><i className="mr-1.5 inline-block size-3 border-2 border-dashed border-[#9fd3a8] align-middle" />{t('faces.legendKeep')}</span>
        </span>
        <span className={err ? 'text-[#f0b4a8]' : 'text-gold'}>{err || busy || t('faces.count', { count: boxes.length, marked })}</span>
      </div>
    </div>,
    document.body,
  )
}
