// Bulk upload for the gallery: many photos and videos (or a whole folder) at once,
// with thumbnails, a category per file, progress, duplicate check and the minors' faces rule.
import { useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { adminList, adminSave } from '../content/store'
import { MEDIA_CATEGORIES, type MediaCategory, type PhotoRow } from '../content/types'
import { categoryFromPath, kindOf, MAX_VIDEO_BYTES, processImage, processVideo, sha256 } from './media'
import { Btn, Card, inputCls, labelCls, Toggle } from './ui'

type Status = 'waiting' | 'faces' | 'optimizing' | 'uploading' | 'done' | 'duplicate' | 'skipped' | 'error'
type Item = { key: string; file: File; kind: 'image' | 'video'; preview: string; category: MediaCategory; status: Status; note?: string }

const ACCEPT = 'image/jpeg,image/png,image/webp,image/avif,video/mp4,video/webm,video/quicktime'
const PARALLEL = 3

export default function MediaUploader({ onDone }: { onDone: () => void }) {
  const { t } = useTranslation()
  const [items, setItems] = useState<Item[]>([])
  const [category, setCategory] = useState<MediaCategory>('wedding')
  const [minors, setMinors] = useState(false)
  const [consent, setConsent] = useState(false)
  const [publish, setPublish] = useState(true)
  const [running, setRunning] = useState(false)
  const [rejected, setRejected] = useState(0)
  const [drag, setDrag] = useState(false)
  const filesInput = useRef<HTMLInputElement>(null)
  const folderInput = useRef<HTMLInputElement>(null)

  useEffect(() => () => items.forEach((i) => URL.revokeObjectURL(i.preview)), []) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { folderInput.current?.setAttribute('webkitdirectory', '') }, [])

  const add = (list: FileList | File[] | null) => {
    if (!list) return
    const next: Item[] = []; let bad = 0
    for (const file of Array.from(list)) {
      const kind = kindOf(file)
      if (!kind) { if (!file.name.startsWith('.')) bad += 1; continue }
      const rel = (file as File & { webkitRelativePath?: string }).webkitRelativePath || ''
      next.push({ key: `${rel || file.name}-${file.size}-${file.lastModified}`, file, kind, preview: URL.createObjectURL(file),
        category: (rel && categoryFromPath(rel)) || category, status: 'waiting' })
    }
    setRejected(bad)
    setItems((cur) => {
      const kept = cur.filter((i) => i.status !== 'done')
      const seen = new Set(kept.map((i) => i.key))
      return [...kept, ...next.filter((i) => !seen.has(i.key))]
    })
  }

  const patch = (key: string, p: Partial<Item>) => setItems((cur) => cur.map((i) => (i.key === key ? { ...i, ...p } : i)))
  const removeItem = (key: string) => setItems((cur) => { const it = cur.find((i) => i.key === key); if (it) URL.revokeObjectURL(it.preview); return cur.filter((i) => i.key !== key) })
  const clear = () => { items.forEach((i) => URL.revokeObjectURL(i.preview)); setItems([]); setRejected(0) }

  const blur = minors && !consent

  const start = async () => {
    const queue = items.filter((i) => i.status === 'waiting' || i.status === 'error')
    if (!queue.length) return
    setRunning(true)
    let existing: PhotoRow[] = []
    try { existing = await adminList('gallery_photos') } catch { /* list errors show up on insert */ }
    const hashes = new Set(existing.map((r) => r.source_hash).filter(Boolean))
    const base = Math.max(0, ...existing.map((r) => r.sort_order ?? 0))
    let next = 0

    const work = async (it: Item, idx: number) => {
      try {
        const hash = await sha256(it.file)
        if (hashes.has(hash)) { patch(it.key, { status: 'duplicate' }); return }
        hashes.add(hash)
        if (it.kind === 'video' && blur) { patch(it.key, { status: 'skipped', note: t('media.videoMinors') }); return }
        if (it.kind === 'video' && it.file.size > MAX_VIDEO_BYTES) { patch(it.key, { status: 'skipped', note: t('media.videoTooBig') }); return }
        const onStage = (s: string) => patch(it.key, { status: s as Status })
        const p = it.kind === 'image' ? await processImage(it.file, blur, onStage) : await processVideo(it.file, onStage)
        await adminSave('gallery_photos', {
          ...p, category: it.category, caption_en: '', caption_es: '',
          source_name: it.file.name.slice(0, 255), source_hash: hash,
          has_minors: minors, minors_consent: minors && consent,
          faces_reviewed: false,
          // A photo with blurred faces waits hidden until someone checks the pixelation.
          is_published: publish && !blur,
          sort_order: base + (idx + 1) * 10, // keeps the order in which the files were chosen
        })
        patch(it.key, { status: 'done', note: blur ? t('media.reviewFaces', { count: p.face_boxes.length }) : undefined })
      } catch (e) {
        const m = (e as Error).message || String(e)
        patch(it.key, { status: 'error', note: /duplicate key|gallery_photos_hash/.test(m) ? t('media.status.duplicate') : m })
      }
    }
    await Promise.all(Array.from({ length: PARALLEL }, async () => {
      while (next < queue.length) { const idx = next++; await work(queue[idx], idx) }
    }))
    setRunning(false)
    onDone()
  }

  const total = items.length
  const finished = items.filter((i) => ['done', 'duplicate', 'skipped', 'error'].includes(i.status)).length
  const pending = items.filter((i) => i.status === 'waiting' || i.status === 'error').length
  const count = (s: Status) => items.filter((i) => i.status === s).length

  return (
    <Card title={t('media.title')} hint={t('media.hint')}>
      <div
        onDragOver={(e) => { e.preventDefault(); setDrag(true) }} onDragLeave={() => setDrag(false)}
        onDrop={(e) => { e.preventDefault(); setDrag(false); if (!running) add(e.dataTransfer.files) }}
        className={`grid place-items-center gap-3 border-2 border-dashed px-4 py-8 text-center transition-colors ${drag ? 'border-gold bg-gold/10' : 'border-carbon/20 bg-white/40'}`}>
        <p className="font-serif text-[21px] italic text-carbon/70">{t('media.drop')}</p>
        <div className="flex flex-wrap justify-center gap-2">
          <input ref={filesInput} id="media-files" type="file" multiple accept={ACCEPT} className="sr-only" disabled={running} onChange={(e) => { add(e.target.files); e.target.value = '' }} />
          <label htmlFor="media-files" className="inline-flex min-h-10 cursor-pointer items-center rounded-full bg-gold px-5 text-[14px] font-medium text-carbon hover:bg-gold-deep hover:text-ivory">{t('media.pickFiles')}</label>
          <input ref={folderInput} id="media-folder" type="file" multiple className="sr-only" disabled={running} onChange={(e) => { add(e.target.files); e.target.value = '' }} />
          <label htmlFor="media-folder" className="inline-flex min-h-10 cursor-pointer items-center rounded-full border border-carbon/20 px-5 text-[14px] font-medium hover:border-gold">{t('media.pickFolder')}</label>
        </div>
        <p className="max-w-[62ch] text-[13px] text-carbon/55">{t('media.formats')}</p>
      </div>

      <div className="mt-6 grid gap-5 md:grid-cols-2">
        <div>
          <label htmlFor="media-cat" className={labelCls}>{t('media.category')}</label>
          <select id="media-cat" value={category} disabled={running} onChange={(e) => {
            const c = e.target.value as MediaCategory; setCategory(c)
            setItems((cur) => cur.map((i) => (i.status === 'waiting' ? { ...i, category: c } : i)))
          }} className={inputCls}>
            {MEDIA_CATEGORIES.map((c) => <option key={c} value={c}>{t(`media.cat.${c}`)}</option>)}
          </select>
          <p className="mt-2 text-[13px] text-carbon/55">{t('media.categoryHint')}</p>
        </div>
        <div className="grid content-start gap-1">
          <Toggle on={publish} onChange={setPublish} disabled={running} label={t('media.publishNow')} />
          <Toggle on={minors} onChange={(v) => { setMinors(v); if (!v) setConsent(false) }} disabled={running} label={t('media.hasMinors')} />
          {minors && <Toggle on={consent} onChange={setConsent} disabled={running} label={t('media.consent')} />}
          {blur && <p className="mt-1 border-l-2 border-gold pl-3 text-[13.5px] text-carbon/75">{t('media.blurExplain')}</p>}
        </div>
      </div>

      {rejected > 0 && <p className="mt-4 text-[13.5px] text-[#9a3b2f]">{t('media.rejected', { count: rejected })}</p>}

      {total > 0 && (
        <>
          <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
            <p className="text-[14px] text-carbon/70" role="status">
              {running || finished ? t('media.progress', { done: finished, total }) : t('media.selected', { count: total })}
              {count('duplicate') > 0 && ` · ${t('media.dupCount', { count: count('duplicate') })}`}
              {count('error') > 0 && ` · ${t('media.errCount', { count: count('error') })}`}
            </p>
            <div className="flex flex-wrap gap-2">
              <Btn onClick={clear} disabled={running}>{t('media.clear')}</Btn>
              <Btn kind="primary" onClick={start} disabled={running || pending === 0}>{running ? t('media.uploadingBtn') : t('media.upload', { count: pending })}</Btn>
            </div>
          </div>
          <div className="mt-3 h-2 overflow-hidden rounded-full bg-carbon/10" aria-hidden>
            <div className="h-full bg-sage-deep transition-[width] duration-300" style={{ width: `${total ? (finished / total) * 100 : 0}%` }} />
          </div>
          <ul className="mt-5 grid max-h-[60vh] grid-cols-2 gap-3 overflow-y-auto sm:grid-cols-3 xl:grid-cols-5">
            {items.map((it) => (
              <li key={it.key} className="relative bg-white/60 p-2 text-[12.5px]">
                <div className="relative aspect-[4/5] overflow-hidden bg-linen">
                  {it.kind === 'image'
                    ? <img src={it.preview} alt="" loading="lazy" decoding="async" className="h-full w-full object-cover" />
                    : <video src={it.preview} muted preload="metadata" className="h-full w-full object-cover" />}
                  {it.kind === 'video' && <span className="absolute left-1.5 top-1.5 rounded-full bg-carbon/75 px-2 py-0.5 text-[11px] text-ivory">▶ {t('media.video')}</span>}
                  {it.status === 'waiting' && !running && (
                    <button type="button" onClick={() => removeItem(it.key)} aria-label={`${t('adm.delete')}: ${it.file.name}`} className="absolute right-1.5 top-1.5 grid size-7 place-items-center rounded-full bg-ivory/90 text-[15px] shadow">×</button>
                  )}
                  <span className={`absolute inset-x-0 bottom-0 px-2 py-1 text-[11.5px] font-medium ${tone(it.status)}`}>{t(`media.status.${it.status}`)}</span>
                </div>
                <p className="mt-1.5 truncate text-carbon/60" title={it.file.name}>{it.file.name}</p>
                {it.status === 'waiting' ? (
                  <select aria-label={`${t('media.category')}: ${it.file.name}`} value={it.category} disabled={running} onChange={(e) => patch(it.key, { category: e.target.value as MediaCategory })}
                    className="mt-1 w-full border border-carbon/15 bg-white/70 px-1.5 py-1 text-[12.5px]">
                    {MEDIA_CATEGORIES.map((c) => <option key={c} value={c}>{t(`media.cat.${c}`)}</option>)}
                  </select>
                ) : <p className="mt-1 text-carbon/70">{t(`media.cat.${it.category}`)}</p>}
                {it.note && <p className={`mt-1 ${it.status === 'error' || it.status === 'skipped' ? 'text-[#9a3b2f]' : 'text-gold-deep'}`}>{it.note}</p>}
              </li>
            ))}
          </ul>
        </>
      )}
    </Card>
  )
}

const tone = (s: Status) => ({
  waiting: 'bg-ivory/90 text-carbon/70', faces: 'bg-gold/90 text-carbon', optimizing: 'bg-gold/90 text-carbon', uploading: 'bg-gold/90 text-carbon',
  done: 'bg-sage-deep/90 text-ivory', duplicate: 'bg-carbon/70 text-ivory', skipped: 'bg-[#9a3b2f]/85 text-ivory', error: 'bg-[#9a3b2f]/90 text-ivory',
}[s])
