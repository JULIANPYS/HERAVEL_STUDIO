import { useEffect, useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { adminList, adminSave, DEMO } from '../content/store'
import type { MessageRow } from '../content/types'
import { areaCls, Badge, Btn, Card, labelCls, Status } from './ui'

const typeKey: Record<string, string> = { wedding: 'wedding', '50th_anniversary': 'anniversary', quinceanera: 'quinceanera', baby_shower: 'babyshower', kids_birthday: 'kids', custom: 'other' }
const statuses = ['new', 'read', 'replied', 'archived'] as const
type Filter = 'open' | 'all' | (typeof statuses)[number]

export default function MessagesTab({ onCount }: { onCount?: (n: number) => void }) {
  const { t, i18n } = useTranslation()
  const lang = i18n.resolvedLanguage === 'es' ? 'es' : 'en'
  const [rows, setRows] = useState<MessageRow[] | null>(null)
  const [source, setSource] = useState<'all' | 'contact' | 'quote'>('all')
  const [filter, setFilter] = useState<Filter>('open')
  const [sel, setSel] = useState<string | null>(null)
  const [notes, setNotes] = useState('')
  const [msg, setMsg] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null)
  const [busy, setBusy] = useState(false)

  const load = async () => {
    try { const r = await adminList('contact_messages'); setRows(r); onCount?.(r.filter((x) => x.status === 'new').length) }
    catch (e) { setRows([]); setMsg({ kind: 'err', text: `${t('adm.loadError')} (${(e as Error).message})` }) }
  }
  useEffect(() => { load() }, []) // eslint-disable-line react-hooks/exhaustive-deps

  const list = useMemo(() => (rows ?? []).filter((m) =>
    (source === 'all' || m.source === source) &&
    (filter === 'all' || (filter === 'open' ? m.status === 'new' || m.status === 'read' : m.status === filter))), [rows, source, filter])
  const cur = rows?.find((m) => m.id === sel) ?? null

  const update = async (patch: Partial<MessageRow>) => {
    if (!cur) return
    setBusy(true); setMsg(null)
    try { await adminSave('contact_messages', { id: cur.id, ...patch }); await load(); setMsg({ kind: 'ok', text: DEMO ? t('adm.savedDemo') : t('adm.saved') }) }
    catch (e) { setMsg({ kind: 'err', text: `${t('adm.saveError')} (${(e as Error).message})` }) }
    setBusy(false)
  }

  const openMsg = (m: MessageRow) => {
    setSel(m.id); setNotes(m.admin_notes ?? ''); setMsg(null)
    if (m.status === 'new') adminSave('contact_messages', { id: m.id, status: 'read' }).then(load).catch(() => {})
  }

  const when = (iso: string) => new Date(iso).toLocaleString(lang === 'es' ? 'es-US' : 'en-US', { dateStyle: 'medium', timeStyle: 'short' })
  const money = (n: unknown, cur = 'USD') => typeof n === 'number' ? new Intl.NumberFormat(lang === 'es' ? 'es-US' : 'en-US', { style: 'currency', currency: cur, maximumFractionDigits: 0 }).format(n) : '—'
  const chip = (on: boolean) => `min-h-9 rounded-full px-4 text-[13.5px] transition-colors ${on ? 'bg-carbon text-ivory' : 'border border-carbon/15 hover:border-gold'}`
  const tone = { new: 'new', read: 'gold', replied: 'ok', archived: 'muted' } as const

  return (
    <div className="grid items-start gap-6 lg:grid-cols-[minmax(320px,420px)_minmax(0,1fr)]">
      <Card title={t('adm.tabs.messages')} hint={t('adm.hints.messages')}>
        <div className="flex flex-wrap gap-2">
          {(['all', 'contact', 'quote'] as const).map((k) => <button key={k} type="button" aria-pressed={source === k} onClick={() => setSource(k)} className={chip(source === k)}>{t(`adm.src.${k}`)}</button>)}
        </div>
        <div className="mt-2 flex flex-wrap gap-2">
          {(['open', ...statuses, 'all'] as Filter[]).map((k) => <button key={k} type="button" aria-pressed={filter === k} onClick={() => setFilter(k)} className={chip(filter === k)}>{t(`adm.st.${k}`)}</button>)}
        </div>
        {rows === null ? <p className="mt-5 text-carbon/50">…</p> : list.length === 0 ? <p className="mt-5 text-[14.5px] text-carbon/55">{t('adm.noMessages')}</p> : (
          <ul className="-mx-2 mt-4 max-h-[66vh] overflow-y-auto">
            {list.map((m) => (
              <li key={m.id}>
                <button type="button" onClick={() => openMsg(m)} className={`block w-full rounded px-3 py-3 text-left ${m.id === sel ? 'bg-gold/15' : 'hover:bg-linen'}`}>
                  <span className="flex items-center justify-between gap-3">
                    <span className={`truncate text-[15px] ${m.status === 'new' ? 'font-semibold' : 'font-medium'}`}>{m.full_name}</span>
                    <span className="shrink-0 text-[12px] text-carbon/50">{when(m.created_at)}</span>
                  </span>
                  <span className="mt-1 flex items-center gap-2 text-[12.5px] text-carbon/60">
                    <Badge tone={tone[m.status]}>{t(`adm.st.${m.status}`)}</Badge>
                    <Badge tone={m.source === 'quote' ? 'gold' : 'muted'}>{t(`adm.src.${m.source}`)}</Badge>
                    <span className="truncate">{m.event_type ? t(`contact.types.${typeKey[m.event_type] ?? 'other'}`) : ''}</span>
                  </span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </Card>

      {!cur ? (
        <Card><p className="py-10 text-center font-serif text-[20px] italic text-carbon/50">{t('adm.pickMessage')}</p></Card>
      ) : (
        <Card title={cur.full_name} hint={`${when(cur.created_at)} · ${cur.locale.toUpperCase()}`}
          actions={<Badge tone={tone[cur.status]}>{t(`adm.st.${cur.status}`)}</Badge>}>
          <dl className="grid gap-x-8 gap-y-3 text-[15px] sm:grid-cols-2">
            <div><dt className={labelCls}>{t('contact.email')}</dt><dd><a href={`mailto:${cur.email}`} className="text-gold-deep underline underline-offset-4">{cur.email}</a></dd></div>
            <div><dt className={labelCls}>{t('adm.phone')}</dt><dd>{cur.phone ? <><a href={`tel:${cur.phone.replace(/[^\d+]/g, '')}`} className="underline underline-offset-4">{cur.phone}</a> · <a href={`https://wa.me/${cur.phone.replace(/\D/g, '')}`} target="_blank" rel="noopener noreferrer" className="text-gold-deep underline underline-offset-4">WhatsApp</a></> : '—'}</dd></div>
            <div><dt className={labelCls}>{t('contact.type')}</dt><dd>{cur.event_type ? t(`contact.types.${typeKey[cur.event_type] ?? 'other'}`) : '—'}</dd></div>
            <div><dt className={labelCls}>{t('contact.date')}</dt><dd>{String(cur.details?.date ?? '') || '—'}</dd></div>
            <div><dt className={labelCls}>{t('contact.guests')}</dt><dd>{String(cur.details?.guests ?? '') || '—'}</dd></div>
          </dl>

          {cur.source === 'quote' && cur.details && (
            <div className="mt-6 border border-gold/50 bg-gold/5 p-4">
              <p className="text-[13px] font-medium text-sage-deep">{t('quote.estimate')}</p>
              <p className="mt-1 font-serif text-[26px]">{money(cur.details.low, String(cur.details.currency || 'USD'))} – {money(cur.details.high, String(cur.details.currency || 'USD'))}</p>
              <p className="mt-1 text-[14px] text-carbon/70">
                {[cur.details.service && t(`quote.services.${cur.details.service}.name`), cur.details.style && t(`quote.styles.${cur.details.style}`),
                  typeof cur.details.month === 'number' && new Date(2026, (cur.details.month as number) - 1, 1).toLocaleString(lang, { month: 'long' })].filter(Boolean).join(' · ')}
              </p>
            </div>
          )}

          <div className="mt-6">
            <p className={labelCls}>{t('contact.message')}</p>
            <p className="mt-2 whitespace-pre-wrap border-l-2 border-gold/60 pl-4 text-[15.5px] leading-relaxed">{cur.message}</p>
          </div>

          <div className="mt-6">
            <label htmlFor="m-notes" className={labelCls}>{t('adm.notes')}</label>
            <textarea id="m-notes" rows={3} value={notes} maxLength={4000} onChange={(e) => setNotes(e.target.value)} className={areaCls} placeholder={t('adm.notesHint')} />
          </div>

          <div className="mt-6 flex flex-wrap items-center gap-2">
            <a href={`mailto:${cur.email}?subject=${encodeURIComponent(`Héravel Event Studio · ${cur.full_name}`)}`} onClick={() => cur.status !== 'replied' && update({ status: 'replied', admin_notes: notes || null })}
              className="inline-flex min-h-10 items-center rounded-full bg-carbon px-5 text-[14px] font-medium text-ivory hover:bg-sage-deep">{t('adm.reply')}</a>
            <label className="sr-only" htmlFor="m-status">{t('adm.status')}</label>
            <select id="m-status" value={cur.status} disabled={busy} onChange={(e) => update({ status: e.target.value as MessageRow['status'], admin_notes: notes || null })} className="min-h-10 rounded-full border border-carbon/20 bg-transparent px-4 text-[14px]">
              {statuses.map((s) => <option key={s} value={s}>{t(`adm.st.${s}`)}</option>)}
            </select>
            <Btn disabled={busy || notes === (cur.admin_notes ?? '')} onClick={() => update({ admin_notes: notes || null })}>{t('adm.saveNotes')}</Btn>
            <Status msg={msg} />
          </div>
        </Card>
      )}
    </div>
  )
}
