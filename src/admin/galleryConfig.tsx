// Gallery tab: bulk upload on top, then the list and the editor of each photo or video.
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import type { CrudConfig } from './CrudTab'
import { imageUrl } from '../content/image'
import { canPublishMedia, MEDIA_CATEGORIES, type PhotoRow, type Row } from '../content/types'
import MediaUploader from './MediaUploader'
import FaceEditor from './FaceEditor'
import { drop, PRIVATE_BUCKET, PUBLIC_BUCKET } from './media'
import { Badge, Btn, labelCls, Toggle } from './ui'

const caption = (r: Row) => String(r.caption_es || r.caption_en || '')

export const galleryCfg: CrudConfig = {
  table: 'gallery_photos', title: 'adm.tabs.gallery', hint: 'adm.hints.gallery', sortable: true,
  top: (reload) => <MediaUploader onDone={reload} />,
  rowTitle: (r) => caption(r) || String(r.source_name || '—'),
  rowSub: (r, t) => [
    r.media_type === 'video' ? `▶ ${t('media.video')}` : null,
    t(`media.cat.${r.category ?? 'other'}`),
    r.has_minors && !r.minors_consent ? (r.faces_reviewed ? t('media.badgeBlurred') : `⚠ ${t('media.badgeReview')}`) : null,
  ].filter(Boolean).join(' · '),
  rowImage: (r) => String(r.thumb_path || r.poster_path || r.image_path || ''),
  validate: (r) => (r.is_published && !canPublishMedia(r as PhotoRow)
    ? (r.media_type === 'video' ? 'media.ruleVideo' : 'media.rulePhoto') : ''),
  onDelete: async (r) => {
    await drop(PUBLIC_BUCKET, [r.image_path as string, r.thumb_path as string, r.poster_path as string])
    await drop(PRIVATE_BUCKET, [r.original_path as string])
  },
  fields: [
    { name: 'preview', label: 'adm.f.photo', kind: 'custom', render: (p) => <Preview {...p} /> },
    { name: 'category', label: 'media.category', kind: 'select', options: MEDIA_CATEGORIES.map((c) => ({ value: c, label: `media.cat.${c}` })) },
    { name: 'caption', label: 'adm.f.caption', kind: 'text', i18n: true, max: 160, hint: 'adm.hints.caption' },
    { name: 'privacy', label: 'media.privacy', kind: 'custom', render: (p) => <Privacy {...p} /> },
  ],
}

type P = { draft: Partial<Row>; set: (k: string, v: unknown) => void; dirty: boolean; reload: () => void }

function Preview({ draft }: P) {
  const { t } = useTranslation()
  const r = draft as Partial<PhotoRow>
  const kb = r.bytes ? ` · ${Math.round(r.bytes / 1024)} KB` : ''
  return (
    <div>
      <span className={labelCls}>{t(r.media_type === 'video' ? 'media.video' : 'adm.f.photo')}</span>
      <div className="mt-2 max-w-[420px] bg-linen">
        {r.media_type === 'video'
          ? <video src={imageUrl(r.image_path ?? '')} poster={imageUrl(r.poster_path ?? '')} controls playsInline preload="none" className="max-h-[420px] w-full object-contain" />
          : r.image_path && <img src={imageUrl(r.image_path)} alt="" className="max-h-[420px] w-full object-contain" />}
      </div>
      <p className="mt-2 text-[13px] text-carbon/55">{r.source_name ? `${r.source_name} · ` : ''}{r.width}×{r.height}{kb}{r.duration_s ? ` · ${Math.round(r.duration_s)} s` : ''}</p>
    </div>
  )
}

function Privacy({ draft, set, dirty, reload }: P) {
  const { t } = useTranslation()
  const [editing, setEditing] = useState(false)
  const r = draft as Partial<PhotoRow>
  const isVideo = r.media_type === 'video'
  // Changing the minors' data can make the item non-publishable: hide it at once instead of failing on save.
  const change = (k: 'has_minors' | 'minors_consent', v: boolean) => {
    const next = { ...r, [k]: v, ...(k === 'has_minors' && !v ? { minors_consent: false } : {}) }
    set(k, v); if (k === 'has_minors' && !v) set('minors_consent', false)
    if (next.is_published && !canPublishMedia(next)) set('is_published', false)
  }
  const needBlur = !!r.has_minors && !r.minors_consent
  return (
    <fieldset className="border border-carbon/15 p-4">
      <legend className="px-1 text-[13px] font-medium text-carbon/70">{t('media.privacy')}</legend>
      <div className="grid gap-1">
        <Toggle on={!!r.has_minors} onChange={(v) => change('has_minors', v)} label={t('media.hasMinors')} />
        {r.has_minors && <Toggle on={!!r.minors_consent} onChange={(v) => change('minors_consent', v)} label={t('media.consent')} />}
      </div>
      {needBlur && isVideo && <p className="mt-3 border-l-2 border-[#9a3b2f] pl-3 text-[13.5px] text-[#9a3b2f]">{t('media.ruleVideo')}</p>}
      {!isVideo && r.id && (
        <div className="mt-4 flex flex-wrap items-center gap-3">
          {needBlur && (
            <Badge tone={r.faces_reviewed ? 'ok' : 'new'}>
              {r.faces_reviewed ? t('media.badgeBlurred') : t('media.badgeReview')}
            </Badge>
          )}
          <Btn disabled={dirty} onClick={() => setEditing(true)}>{t('faces.open')}</Btn>
          {dirty && <span className="text-[13px] text-carbon/55">{t('faces.saveFirst')}</span>}
        </div>
      )}
      <p className="mt-3 text-[13px] text-carbon/55">{t(isVideo ? 'media.privacyHintVideo' : 'media.privacyHint')}</p>
      {editing && <FaceEditor row={r as PhotoRow} onClose={() => setEditing(false)} onSaved={() => { setEditing(false); reload() }} />}
    </fieldset>
  )
}
