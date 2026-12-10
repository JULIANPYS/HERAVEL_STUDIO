import { useEffect, useMemo, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { adminDelete, adminList, adminReorder, adminSave, DEMO } from '../content/store'
import { imageUrl, removeImage, uploadImage } from '../content/image'
import type { Row, TableName } from '../content/types'
import { areaCls, Badge, Btn, Card, inputCls, labelCls, Status, Toggle } from './ui'

export type FieldDef = {
  name: string                 // column, or base name when i18n (name_en / name_es)
  label: string                // i18n key
  kind: 'text' | 'textarea' | 'longtext' | 'lines' | 'image' | 'select' | 'date' | 'slug'
  i18n?: boolean
  required?: boolean
  max?: number
  hint?: string                // i18n key
  options?: { value: string; label: string }[]
  folder?: string              // storage folder for images
  wide?: boolean
}

export type CrudConfig = {
  table: TableName
  title: string
  hint?: string
  fields: FieldDef[]
  rowTitle: (r: Row) => string
  rowSub?: (r: Row) => string
  rowImage?: (r: Row) => string
  newRow?: () => Partial<Row>  // omit to disable creating
  canDelete?: boolean
  sortable?: boolean
  publishLabel?: [string, string] // i18n keys for on / off
  noPublish?: boolean            // hide the publish switch (legal pages are always public)
  bulkUpload?: { folder: string; toRow: (path: string, w: number, h: number) => Partial<Row> }
}

const cols = (f: FieldDef) => (f.i18n ? [`${f.name}_en`, `${f.name}_es`] : [f.name])
const isBlank = (v: unknown) => v === undefined || v === null || (typeof v === 'string' && !v.trim()) || (Array.isArray(v) && v.length === 0)

export default function CrudTab({ cfg }: { cfg: CrudConfig }) {
  const { t } = useTranslation()
  const [rows, setRows] = useState<Row[] | null>(null)
  const [sel, setSel] = useState<string | null>(null)
  const [draft, setDraft] = useState<Partial<Row> | null>(null)
  const [orig, setOrig] = useState<string>('')
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null)
  const editor = useRef<HTMLDivElement>(null)
  const bulkInput = useRef<HTMLInputElement>(null)

  const load = async (keep?: string | null) => {
    try {
      const r = await adminList(cfg.table)
      setRows(r)
      const pick = keep !== undefined ? keep : sel
      const row = r.find((x) => x.id === pick)
      if (row) open(row, false)
    } catch (e) { setRows([]); setMsg({ kind: 'err', text: `${t('adm.loadError')} (${(e as Error).message})` }) }
  }
  useEffect(() => { setSel(null); setDraft(null); setMsg(null); setRows(null); load(null) }, [cfg.table]) // eslint-disable-line react-hooks/exhaustive-deps

  const dirty = draft !== null && JSON.stringify(draft) !== orig
  useEffect(() => {
    if (!dirty) return
    const warn = (e: BeforeUnloadEvent) => { e.preventDefault() }
    window.addEventListener('beforeunload', warn)
    return () => window.removeEventListener('beforeunload', warn)
  }, [dirty])

  function open(row: Partial<Row>, scroll = true) {
    const d = structuredClone(row); setDraft(d); setOrig(JSON.stringify(d)); setSel((row.id as string) ?? null)
    if (scroll && window.innerWidth < 1024) setTimeout(() => editor.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 50)
  }
  const guard = () => !dirty || window.confirm(t('adm.discardConfirm'))

  const set = (k: string, v: unknown) => setDraft((d) => ({ ...d!, [k]: v }))

  const invalid = useMemo(() => {
    if (!draft) return ''
    for (const f of cfg.fields) {
      const cs = cols(f)
      if (f.required && cs.every((c) => isBlank(draft[c]))) return `${t(f.label)}: ${t('adm.required')}`
      if (f.kind === 'slug' && !/^[a-z0-9-]{2,80}$/.test(String(draft[f.name] ?? ''))) return `${t(f.label)}: ${t('adm.slugRule')}`
      for (const c of cs) if (f.max && typeof draft[c] === 'string' && (draft[c] as string).length > f.max) return `${t(f.label)}: ${t('adm.tooLong', { n: f.max })}`
    }
    return ''
  }, [draft, cfg.fields, t])

  const save = async () => {
    if (!draft || invalid) { if (invalid) setMsg({ kind: 'err', text: invalid }); return }
    setBusy(true); setMsg(null)
    try {
      const saved = await adminSave(cfg.table, draft)
      setMsg({ kind: 'ok', text: DEMO ? t('adm.savedDemo') : t('adm.saved') })
      await load(saved.id)
    } catch (e) { setMsg({ kind: 'err', text: `${t('adm.saveError')} (${(e as Error).message})` }) }
    setBusy(false)
  }

  const remove = async () => {
    if (!draft?.id || !window.confirm(t('adm.deleteConfirm'))) return
    setBusy(true)
    try {
      await adminDelete(cfg.table, draft.id as string)
      for (const f of cfg.fields) if (f.kind === 'image') await removeImage(String(draft[f.name] ?? ''))
      setDraft(null); setSel(null); setMsg({ kind: 'ok', text: t('adm.deleted') }); await load(null)
    } catch (e) { setMsg({ kind: 'err', text: `${t('adm.saveError')} (${(e as Error).message})` }) }
    setBusy(false)
  }

  const togglePublish = async (r: Row) => {
    setBusy(true)
    try { await adminSave(cfg.table, { id: r.id, is_published: !r.is_published }); await load() } catch (e) { setMsg({ kind: 'err', text: (e as Error).message }) }
    setBusy(false)
  }

  const move = async (i: number, d: -1 | 1) => {
    if (!rows) return
    const ids = rows.map((r) => r.id); const j = i + d
    if (j < 0 || j >= ids.length) return
    ;[ids[i], ids[j]] = [ids[j], ids[i]]
    setRows(ids.map((id) => rows.find((r) => r.id === id)!))
    setBusy(true)
    try { await adminReorder(cfg.table, ids); await load() } catch (e) { setMsg({ kind: 'err', text: (e as Error).message }) }
    setBusy(false)
  }

  const bulk = async (files: FileList | null) => {
    if (!files?.length || !cfg.bulkUpload) return
    setBusy(true); setMsg({ kind: 'ok', text: t('adm.uploading') })
    try {
      const max = Math.max(0, ...(rows ?? []).map((r) => r.sort_order ?? 0))
      let k = 0
      for (const f of Array.from(files)) {
        const up = await uploadImage(f, cfg.bulkUpload.folder)
        k += 1
        await adminSave(cfg.table, { ...cfg.bulkUpload.toRow(up.path, up.width, up.height), sort_order: max + k * 10 })
      }
      setMsg({ kind: 'ok', text: t('adm.uploaded', { count: k }) }); await load()
    } catch (e) { setMsg({ kind: 'err', text: `${t('adm.uploadError')} (${(e as Error).message})` }) }
    setBusy(false)
    if (bulkInput.current) bulkInput.current.value = ''
  }

  const [pubOn, pubOff] = cfg.publishLabel ?? ['adm.published', 'adm.hidden']
  const canPublish = !cfg.noPublish && (rows?.[0]?.is_published !== undefined || draft?.is_published !== undefined)

  return (
    <div className="grid items-start gap-6 lg:grid-cols-[minmax(300px,380px)_minmax(0,1fr)]">
      <Card title={t(cfg.title)} hint={cfg.hint && t(cfg.hint)}
        actions={
          <div className="flex flex-wrap gap-2">
            {cfg.bulkUpload && (
              <>
                <input ref={bulkInput} type="file" accept="image/jpeg,image/png,image/webp,image/avif" multiple className="sr-only" id={`bulk-${cfg.table}`} onChange={(e) => bulk(e.target.files)} />
                <label htmlFor={`bulk-${cfg.table}`} className="inline-flex min-h-10 cursor-pointer items-center rounded-full bg-gold px-5 text-[14px] font-medium text-carbon hover:bg-gold-deep hover:text-ivory">{t('adm.uploadPhotos')}</label>
              </>
            )}
            {cfg.newRow && <Btn kind="primary" onClick={() => guard() && open(cfg.newRow!())}>+ {t('adm.new')}</Btn>}
          </div>
        }>
        {rows === null ? <p className="text-carbon/50">…</p> : rows.length === 0 ? <p className="text-[14.5px] text-carbon/55">{t('adm.empty')}</p> : (
          <ul className="-mx-2 max-h-[70vh] overflow-y-auto">
            {rows.map((r, i) => {
              const img = cfg.rowImage?.(r)
              const active = r.id === sel
              return (
                <li key={r.id} className={`group flex items-center gap-3 rounded px-2 py-2 ${active ? 'bg-gold/15' : 'hover:bg-linen'}`}>
                  <button type="button" onClick={() => guard() && open(r)} className="flex min-w-0 flex-1 items-center gap-3 text-left">
                    {cfg.rowImage && <span className="size-12 shrink-0 overflow-hidden rounded-sm bg-linen">{img && <img src={imageUrl(img)} alt="" className="h-full w-full object-cover" loading="lazy" />}</span>}
                    <span className="min-w-0">
                      <span className="block truncate text-[15px] font-medium">{cfg.rowTitle(r) || '—'}</span>
                      <span className="mt-0.5 flex items-center gap-2 text-[12.5px] text-carbon/55">
                        {r.is_published !== undefined && !cfg.noPublish && <Badge tone={r.is_published ? 'ok' : 'muted'}>{t(r.is_published ? pubOn : pubOff)}</Badge>}
                        {cfg.rowSub && <span className="truncate">{cfg.rowSub(r)}</span>}
                      </span>
                    </span>
                  </button>
                  {cfg.sortable && (
                    <span className="flex shrink-0 flex-col">
                      <button type="button" disabled={busy || i === 0} onClick={() => move(i, -1)} aria-label={t('adm.up')} className="grid h-6 w-8 place-items-center text-carbon/50 hover:text-gold-deep disabled:opacity-20">▲</button>
                      <button type="button" disabled={busy || i === rows.length - 1} onClick={() => move(i, 1)} aria-label={t('adm.down')} className="grid h-6 w-8 place-items-center text-carbon/50 hover:text-gold-deep disabled:opacity-20">▼</button>
                    </span>
                  )}
                  {r.is_published !== undefined && !cfg.noPublish && (
                    <button type="button" disabled={busy} onClick={() => togglePublish(r)} title={t(r.is_published ? 'adm.hide' : 'adm.publish')} aria-label={`${t(r.is_published ? 'adm.hide' : 'adm.publish')}: ${cfg.rowTitle(r)}`}
                      className="grid size-9 shrink-0 place-items-center rounded-full border border-carbon/15 text-[15px] text-carbon/60 hover:border-gold">{r.is_published ? '◉' : '○'}</button>
                  )}
                </li>
              )
            })}
          </ul>
        )}
        {!draft && <div className="mt-4"><Status msg={msg} /></div>}
      </Card>

      <div ref={editor} className="scroll-mt-24">
        {!draft ? (
          <Card><p className="py-10 text-center font-serif text-[20px] italic text-carbon/50">{t('adm.pick')}</p></Card>
        ) : (
          <Card title={draft.id ? t('adm.edit') : t('adm.new')}
            actions={canPublish && <Toggle on={draft.is_published !== false} onChange={(v) => set('is_published', v)} label={t(draft.is_published !== false ? pubOn : pubOff)} />}>
            <div className="grid gap-6">
              {cfg.fields.map((f) => <FieldEditor key={f.name} f={f} draft={draft} set={set} />)}
            </div>
            <div className="sticky bottom-3 z-20 mt-8 flex flex-wrap items-center justify-between gap-3 bg-carbon px-4 py-3 text-ivory shadow-2xl">
              <span className={`text-[13.5px] ${msg?.kind === 'err' || invalid ? 'text-[#f0b4a8]' : 'text-gold'}`} role="status">{invalid || msg?.text || (dirty ? t('admin.unsaved') : '')}</span>
              <div className="flex flex-wrap gap-2">
                {draft.id && cfg.canDelete !== false && <button type="button" disabled={busy} onClick={remove} className="min-h-10 rounded-full px-4 text-[14px] text-[#f0b4a8] hover:underline">{t('adm.delete')}</button>}
                <button type="button" disabled={busy || (!dirty && !!draft.id)} onClick={() => { if (draft.id) open(JSON.parse(orig), false); else { setDraft(null); setSel(null) } setMsg(null) }} className="min-h-10 rounded-full border border-ivory/30 px-5 text-[14px] disabled:opacity-40">{t('admin.discard')}</button>
                <button type="button" disabled={busy || !!invalid || (!dirty && !!draft.id)} onClick={save} className="min-h-10 rounded-full bg-gold px-6 text-[14px] font-medium text-carbon disabled:opacity-40">{busy ? '…' : t('adm.save')}</button>
              </div>
            </div>
          </Card>
        )}
      </div>
    </div>
  )
}

function FieldEditor({ f, draft, set }: { f: FieldDef; draft: Partial<Row>; set: (k: string, v: unknown) => void }) {
  const { t } = useTranslation()
  const [upMsg, setUpMsg] = useState('')
  const id = (c: string) => `f-${c}`
  const one = (c: string, langLabel?: string) => {
    const v = draft[c]
    const lab = <label htmlFor={id(c)} className={labelCls}>{t(f.label)}{langLabel && <span className="ml-1.5 text-carbon/45">· {langLabel}</span>}{f.required && ' *'}</label>
    switch (f.kind) {
      case 'textarea':
        return <div key={c}>{lab}<textarea id={id(c)} rows={4} maxLength={f.max} value={String(v ?? '')} onChange={(e) => set(c, e.target.value)} className={areaCls} /></div>
      case 'longtext':
        return <div key={c}>{lab}<textarea id={id(c)} rows={16} maxLength={f.max} value={String(v ?? '')} onChange={(e) => set(c, e.target.value)} className={`${areaCls} text-[14.5px]`} /></div>
      case 'lines':
        return <div key={c}>{lab}<textarea id={id(c)} rows={5} value={((v as string[]) ?? []).join('\n')} onChange={(e) => set(c, e.target.value.split('\n'))} onBlur={(e) => set(c, e.target.value.split('\n').map((s) => s.trim()).filter(Boolean))} className={areaCls} /></div>
      case 'select':
        return <div key={c}>{lab}<select id={id(c)} value={String(v ?? '')} onChange={(e) => set(c, e.target.value)} className={inputCls}>{f.options!.map((o) => <option key={o.value} value={o.value}>{t(o.label)}</option>)}</select></div>
      case 'date':
        return <div key={c}>{lab}<input id={id(c)} type="date" value={String(v ?? '')} onChange={(e) => set(c, e.target.value)} className={inputCls} /></div>
      case 'slug':
        return <div key={c}>{lab}<input id={id(c)} value={String(v ?? '')} onChange={(e) => set(c, e.target.value.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9-]+/g, '-'))} className={`${inputCls} font-mono text-[14px]`} /></div>
      case 'image': {
        const path = String(v ?? '')
        return (
          <div key={c}>
            <span className={labelCls}>{t(f.label)}{f.required && ' *'}</span>
            <div className="mt-2 flex flex-wrap items-center gap-4">
              <span className="block h-28 w-24 overflow-hidden bg-linen">{path && <img src={imageUrl(path)} alt="" className="h-full w-full object-cover" />}</span>
              <div className="grid gap-2">
                <input id={id(c)} type="file" accept="image/jpeg,image/png,image/webp,image/avif" className="sr-only" onChange={async (e) => {
                  const file = e.target.files?.[0]; if (!file) return
                  setUpMsg(t('adm.uploading'))
                  try {
                    const up = await uploadImage(file, f.folder ?? 'misc')
                    set(c, up.path)
                    if ('width' in draft) { set('width', up.width); set('height', up.height) }
                    setUpMsg('')
                  } catch (err) { setUpMsg(`${t('adm.uploadError')} (${(err as Error).message})`) }
                  e.target.value = ''
                }} />
                <label htmlFor={id(c)} className="inline-flex min-h-10 w-fit cursor-pointer items-center rounded-full border border-carbon/20 px-5 text-[14px] font-medium hover:border-gold">{path ? t('adm.replaceImage') : t('adm.uploadImage')}</label>
                {upMsg && <span className="text-[13px] text-carbon/60" role="status">{upMsg}</span>}
              </div>
            </div>
          </div>
        )
      }
      default:
        return <div key={c}>{lab}<input id={id(c)} value={String(v ?? '')} maxLength={f.max} onChange={(e) => set(c, e.target.value)} className={inputCls} /></div>
    }
  }
  return (
    <div>
      {f.i18n ? <div className={`grid gap-5 ${f.wide ? '' : f.kind === 'longtext' ? 'xl:grid-cols-2' : 'md:grid-cols-2'}`}>{one(`${f.name}_en`, 'English')}{one(`${f.name}_es`, 'Español')}</div> : one(f.name)}
      {f.hint && <p className="mt-2 text-[13px] text-carbon/55">{t(f.hint)}</p>}
    </div>
  )
}
