import { useEffect, useMemo, useState, type FormEvent, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { deleteRow, errText, listRows, saveRow, type PRow, type PTable } from './data'
import { areaCls, Btn, Card, labelCls, Status } from '../admin/ui'

export type PField = {
  name: string
  label: string                       // i18n key
  kind: 'text' | 'email' | 'tel' | 'url' | 'number' | 'time' | 'textarea' | 'select'
  options?: { value: string; label: string }[] // labels are i18n keys
  required?: boolean
  min?: number
  max?: number
  wide?: boolean
  showIf?: (d: PRow) => boolean
}

export type PConfig = {
  table: PTable
  title: string
  hint: string
  addLabel: string
  empty: string
  fields: PField[]
  newRow: () => PRow
  /** Fixes values the database rules depend on before saving. */
  normalize?: (d: PRow) => PRow
  rowTitle: (r: PRow) => ReactNode
  rowSub?: (r: PRow) => ReactNode
  /** Optional block above the list (counters, search). Gets all rows. */
  top?: (rows: PRow[]) => ReactNode
  search?: (r: PRow, q: string) => boolean
  group?: (r: PRow) => string          // i18n key of the group heading
}

/** List + form for one of the client's tables (guests, timeline, songs). */
export default function RowsEditor({ cfg, eventId, onChange }: { cfg: PConfig; eventId: string; onChange?: () => void }) {
  const { t } = useTranslation()
  const [rows, setRows] = useState<PRow[] | null>(null)
  const [draft, setDraft] = useState<PRow | null>(null)
  const [busy, setBusy] = useState(false)
  const [q, setQ] = useState('')
  const [msg, setMsg] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null)

  const load = () => listRows(cfg.table, eventId).then(setRows).catch((e) => { setRows([]); setMsg({ kind: 'err', text: errText(e, t) }) })
  useEffect(() => { setRows(null); setDraft(null); load() }, [cfg.table, eventId]) // eslint-disable-line react-hooks/exhaustive-deps

  const shown = useMemo(() => {
    const list = rows ?? []
    const s = q.trim().toLowerCase()
    return s && cfg.search ? list.filter((r) => cfg.search!(r, s)) : list
  }, [rows, q, cfg])

  const set = (k: string, v: unknown) => setDraft((d) => ({ ...d!, [k]: v }))

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    if (!draft) return
    setBusy(true); setMsg(null)
    try {
      const row = { ...draft, event_id: eventId }
      await saveRow(cfg.table, cfg.normalize ? cfg.normalize(row) : row)
      setDraft(null); await load(); onChange?.()
      setMsg({ kind: 'ok', text: t('portal.saved') })
    } catch (err) { setMsg({ kind: 'err', text: errText(err, t) }) }
    setBusy(false)
  }

  const remove = async (r: PRow) => {
    if (!confirm(t('portal.deleteConfirm'))) return
    setBusy(true); setMsg(null)
    try { await deleteRow(cfg.table, r.id); if (draft?.id === r.id) setDraft(null); await load(); onChange?.(); setMsg({ kind: 'ok', text: t('portal.deleted') }) }
    catch (err) { setMsg({ kind: 'err', text: errText(err, t) }) }
    setBusy(false)
  }

  const input = (f: PField) => {
    const v = draft?.[f.name] ?? ''
    const id = `pf-${f.name}`
    const common = { id, name: f.name, required: f.required }
    let el: ReactNode
    if (f.kind === 'textarea') el = <textarea {...common} rows={3} value={v} onChange={(e) => set(f.name, e.target.value)} className={areaCls} />
    else if (f.kind === 'select') el = (
      <select {...common} value={v} onChange={(e) => set(f.name, e.target.value)} className="field">
        {f.options!.map((o) => <option key={o.value} value={o.value}>{t(o.label)}</option>)}
      </select>
    )
    else el = (
      <input {...common} type={f.kind} value={v} min={f.min} max={f.max} step={f.kind === 'time' ? 300 : undefined}
        onChange={(e) => set(f.name, f.kind === 'number' ? (e.target.value === '' ? '' : Number(e.target.value)) : e.target.value)} className="field" />
    )
    return <div key={f.name} className={f.wide ? 'sm:col-span-2' : ''}><label htmlFor={id} className={labelCls}>{t(f.label)}{f.required && ' *'}</label>{el}</div>
  }

  const groups = useMemo(() => {
    if (!cfg.group) return [['', shown]] as [string, PRow[]][]
    const m = new Map<string, PRow[]>()
    for (const r of shown) { const k = cfg.group(r); m.set(k, [...(m.get(k) ?? []), r]) }
    return [...m.entries()]
  }, [shown, cfg])

  return (
    <div className="grid gap-6">
      <Card title={t(cfg.title)} hint={t(cfg.hint)} actions={!draft && <Btn kind="gold" onClick={() => { setDraft(cfg.newRow()); setMsg(null) }}>+ {t(cfg.addLabel)}</Btn>}>
        {rows && cfg.top?.(rows)}
        {draft && (
          <form onSubmit={submit} className="mb-6 border border-gold/40 bg-white/50 p-5">
            <h3 className="text-[22px]">{draft.id ? t('portal.edit') : t(cfg.addLabel)}</h3>
            <div className="mt-4 grid gap-5 sm:grid-cols-2">{cfg.fields.filter((f) => !f.showIf || f.showIf(draft)).map(input)}</div>
            <div className="mt-6 flex flex-wrap gap-3">
              <Btn kind="primary" type="submit" disabled={busy}>{t('portal.save')}</Btn>
              <Btn onClick={() => setDraft(null)} disabled={busy}>{t('portal.cancel')}</Btn>
            </div>
          </form>
        )}
        <Status msg={msg} />
        {cfg.search && (rows?.length ?? 0) > 6 && (
          <div className="mb-4 max-w-sm"><label htmlFor={`q-${cfg.table}`} className="sr-only">{t('portal.search')}</label>
            <input id={`q-${cfg.table}`} type="search" placeholder={t('portal.search')} value={q} onChange={(e) => setQ(e.target.value)} className="field" /></div>
        )}
        {rows === null ? <p className="text-carbon/50">…</p> : shown.length === 0 ? <p className="py-6 text-center text-carbon/55">{t(cfg.empty)}</p> : (
          <div className="grid gap-6">
            {groups.map(([g, list]) => (
              <div key={g}>
                {g && <h3 className="mb-2 font-sans text-[12px] font-semibold uppercase tracking-[.14em] text-gold-deep">{t(g)}</h3>}
                <ul className="divide-y divide-carbon/10 border-y border-carbon/10">
                  {list.map((r) => (
                    <li key={r.id} className={`flex flex-wrap items-center justify-between gap-3 py-3 ${draft?.id === r.id ? 'bg-gold/8' : ''}`}>
                      <div className="min-w-0 flex-1">
                        <p className="text-[15.5px] font-medium">{cfg.rowTitle(r)}</p>
                        {cfg.rowSub && <p className="text-[13.5px] text-carbon/60">{cfg.rowSub(r)}</p>}
                      </div>
                      <div className="flex gap-2">
                        <Btn onClick={() => { setDraft({ ...r }); setMsg(null); window.scrollTo({ top: 0, behavior: 'smooth' }) }} disabled={busy}>{t('portal.edit')}</Btn>
                        <Btn kind="danger" onClick={() => remove(r)} disabled={busy} aria-label={`${t('portal.delete')}: ${typeof cfg.rowTitle(r) === 'string' ? cfg.rowTitle(r) : ''}`}>{t('portal.delete')}</Btn>
                      </div>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        )}
      </Card>
    </div>
  )
}
