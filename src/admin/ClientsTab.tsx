import { useEffect, useState, type FormEvent } from 'react'
import { Link } from 'react-router'
import { useTranslation } from 'react-i18next'
import { supabase } from '../supabase'
import { DEMO } from '../content/store'
import { listEvents, type PRow } from '../portal/data'
import { Badge, Btn, Card, labelCls, Status } from './ui'

type Client = { event_id: string; user_id: string; email: string; full_name: string | null; member_role: string; added_at: string; last_sign_in_at: string | null; has_password: boolean }
type Msg = { kind: 'ok' | 'err'; text: string } | null

const TYPES = ['wedding', '50th_anniversary', 'quinceanera', 'kids_birthday', 'baby_shower', 'custom']
const STATUSES = ['draft', 'contracted', 'active', 'completed', 'cancelled']
const demoClients: Client[] = [{ event_id: 'demo-event', user_id: 'u1', email: 'sofia@example.com', full_name: 'Sofía Herrera', member_role: 'owner', added_at: new Date().toISOString(), last_sign_in_at: null, has_password: false }]

/** Messages from the database (0001 triggers, 0006 functions) in plain words. */
function dbErr(e: unknown, t: (k: string) => string) {
  const m = String((e as { message?: string })?.message ?? e)
  const map: [RegExp, string][] = [
    [/HERAVEL_NO_ACCOUNT/, 'adm.cl.errNoAccount'], [/LUMA_EVENT_DATE_REQUIRED/, 'adm.cl.errDate'], [/LUMA_CONTRACT_REQUIRED/, 'adm.cl.errContract'],
    [/LUMA_WEDDING_PARTNERS_REQUIRED/, 'adm.cl.errPartners'], [/LUMA_HONOREE_REQUIRED/, 'adm.cl.errHonoree'], [/LUMA_MINOR_GUARDIAN_REQUIRED/, 'adm.cl.errGuardian'],
    [/LUMA_DEPOSIT_REQUIRED/, 'adm.cl.errDeposit'], [/admin_event_clients|portal_events|function .* does not exist/, 'adm.cl.errMigration'],
  ]
  const hit = map.find(([re]) => re.test(m))
  return hit ? t(hit[1]) : `${t('adm.saveError')} (${m})`
}

/** Admin › Clients: the events and who can enter each one's portal. */
export default function ClientsTab() {
  const { t, i18n } = useTranslation()
  const [events, setEvents] = useState<PRow[] | null>(null)
  const [sel, setSel] = useState<string | null>(null)
  const [creating, setCreating] = useState(false)
  const [msg, setMsg] = useState<Msg>(null)
  const [busy, setBusy] = useState(false)

  const load = async (keep?: string) => {
    try {
      let list: PRow[]
      if (DEMO || !supabase) list = await listEvents(true)
      else {
        const { data, error } = await supabase.from('events').select('id,title,event_type,status,event_date,partner_one_full_name,partner_two_full_name,honoree_full_name,city').order('event_date', { ascending: true, nullsFirst: false })
        if (error) throw error
        list = data ?? []
      }
      setEvents(list)
      setSel((s) => keep ?? s ?? list[0]?.id ?? null)
    } catch (e) { setEvents([]); setMsg({ kind: 'err', text: dbErr(e, t) }) }
  }
  useEffect(() => { load() }, []) // eslint-disable-line react-hooks/exhaustive-deps

  const create = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const f = Object.fromEntries(new FormData(e.currentTarget)) as Record<string, string>
    if (DEMO || !supabase) { setMsg({ kind: 'ok', text: t('adm.cl.demoOnly') }); setCreating(false); return }
    setBusy(true); setMsg(null)
    const row: PRow = { title: f.title.trim(), event_type: f.event_type, event_date: f.event_date || null, city: f.city || null, status: 'draft' }
    if (f.event_type === 'wedding') { row.partner_one_full_name = f.p1 || null; row.partner_two_full_name = f.p2 || null }
    else row.honoree_full_name = f.p1 || null
    const { data, error } = await supabase.from('events').insert(row).select('id').single()
    setBusy(false)
    if (error) { setMsg({ kind: 'err', text: dbErr(error, t) }); return }
    setCreating(false); setMsg({ kind: 'ok', text: t('adm.cl.created') }); load(data.id)
  }

  const setStatus = async (id: string, status: string) => {
    if (DEMO || !supabase) { setMsg({ kind: 'ok', text: t('adm.cl.demoOnly') }); return }
    setMsg(null)
    const { error } = await supabase.from('events').update({ status }).eq('id', id)
    if (error) setMsg({ kind: 'err', text: dbErr(error, t) })
    else setMsg({ kind: 'ok', text: t('adm.saved') })
    load(id)
  }

  const ev = events?.find((e) => e.id === sel)

  return (
    <div className="grid gap-6 lg:grid-cols-[340px_1fr]">
      <Card title={t('adm.cl.events')} hint={t('adm.cl.eventsHint')} actions={<Btn kind="gold" onClick={() => setCreating((c) => !c)}>{creating ? t('portal.cancel') : `+ ${t('adm.cl.newEvent')}`}</Btn>}>
        {creating && <NewEvent onSubmit={create} busy={busy} />}
        {events === null ? <p className="text-carbon/50">…</p> : events.length === 0 ? <p className="text-carbon/55">{t('adm.cl.noEvents')}</p> : (
          <ul className="grid gap-1">
            {events.map((e) => (
              <li key={e.id}>
                <button type="button" onClick={() => setSel(e.id)} aria-current={sel === e.id}
                  className={`w-full border-l-2 px-3 py-2.5 text-left transition-colors ${sel === e.id ? 'border-gold-deep bg-gold/10' : 'border-transparent hover:bg-carbon/5'}`}>
                  <span className="block font-medium">{e.title}</span>
                  <span className="text-[13px] text-carbon/60">{t(`portal.type.${e.event_type}`)} · {e.event_date ?? t('portal.dateTbd')} · {t(`portal.status.${e.status}`)}</span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </Card>

      <div className="grid content-start gap-6">
        <Status msg={msg} />
        {ev && (
          <>
            <Card title={ev.title} hint={t('adm.cl.statusHint')}
              actions={<Link to={`/portal?event=${ev.id}`} className="inline-flex min-h-10 items-center rounded-full border border-carbon/20 px-5 text-[14px] font-medium hover:border-gold">{t('adm.cl.viewPortal')}</Link>}>
              <label htmlFor="ev-status" className={labelCls}>{t('portal.ev.status')}</label>
              <select id="ev-status" value={ev.status} onChange={(e) => setStatus(ev.id, e.target.value)} className="field max-w-xs">
                {STATUSES.map((s) => <option key={s} value={s}>{t(`portal.status.${s}`)}</option>)}
              </select>
            </Card>
            <Access ev={ev} lng={i18n.resolvedLanguage === 'es' ? 'es' : 'en'} />
          </>
        )}
      </div>
    </div>
  )
}

function NewEvent({ onSubmit, busy }: { onSubmit: (e: FormEvent<HTMLFormElement>) => void; busy: boolean }) {
  const { t } = useTranslation()
  const [type, setType] = useState('wedding')
  return (
    <form onSubmit={onSubmit} className="mb-6 grid gap-4 border border-gold/40 bg-white/50 p-4">
      <div><label htmlFor="ne-title" className={labelCls}>{t('portal.ev.title')} *</label><input id="ne-title" name="title" required className="field" placeholder={t('adm.cl.titlePh')} /></div>
      <div><label htmlFor="ne-type" className={labelCls}>{t('portal.ev.type')}</label>
        <select id="ne-type" name="event_type" value={type} onChange={(e) => setType(e.target.value)} className="field">{TYPES.map((x) => <option key={x} value={x}>{t(`portal.type.${x}`)}</option>)}</select></div>
      {type === 'wedding' ? (
        <>
          <div><label htmlFor="ne-p1" className={labelCls}>{t('portal.ev.partner_one_full_name')}</label><input id="ne-p1" name="p1" className="field" /></div>
          <div><label htmlFor="ne-p2" className={labelCls}>{t('portal.ev.partner_two_full_name')}</label><input id="ne-p2" name="p2" className="field" /></div>
        </>
      ) : <div><label htmlFor="ne-p1" className={labelCls}>{t('portal.ev.honoree_full_name')}</label><input id="ne-p1" name="p1" className="field" /></div>}
      <div className="grid grid-cols-2 gap-4">
        <div><label htmlFor="ne-date" className={labelCls}>{t('portal.ev.date')}</label><input id="ne-date" name="event_date" type="date" className="field" /></div>
        <div><label htmlFor="ne-city" className={labelCls}>{t('portal.ev.city')}</label><input id="ne-city" name="city" className="field" /></div>
      </div>
      <p className="text-[13px] text-carbon/55">{t('adm.cl.draftNote')}</p>
      <Btn kind="primary" type="submit" disabled={busy}>{t('adm.cl.create')}</Btn>
    </form>
  )
}

/** Who can enter this event's portal, and the invitation form. */
function Access({ ev, lng }: { ev: PRow; lng: 'en' | 'es' }) {
  const { t } = useTranslation()
  const [clients, setClients] = useState<Client[] | null>(null)
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState<Msg>(null)
  const [link, setLink] = useState<{ url: string; emailed: boolean; existing: boolean; email: string } | null>(null)

  const load = async () => {
    if (DEMO || !supabase) { setClients(ev.id === 'demo-event' ? demoClients : []); return }
    const { data, error } = await supabase.rpc('admin_event_clients', { p_event_id: ev.id })
    if (error) { setClients([]); setMsg({ kind: 'err', text: dbErr(error, t) }) } else setClients(data as Client[])
  }
  useEffect(() => { setLink(null); setMsg(null); setClients(null); load() }, [ev.id]) // eslint-disable-line react-hooks/exhaustive-deps

  const invite = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const form = e.currentTarget
    const f = Object.fromEntries(new FormData(form)) as Record<string, string>
    const email = f.email.trim().toLowerCase()
    setBusy(true); setMsg(null); setLink(null)
    if (DEMO || !supabase) {
      setLink({ url: `${location.origin}/portal/password#demo`, emailed: false, existing: false, email }); setBusy(false); return
    }
    try {
      // 1. Account + link (Worker, uses the secret key kept in Cloudflare). Missing on `npm run dev`.
      const { data: s } = await supabase.auth.getSession()
      let made: { ok: boolean; link?: string; existing?: boolean; emailed?: boolean; error?: string } | null = null
      const r = await fetch('/api/admin/invite', {
        method: 'POST',
        headers: { 'content-type': 'application/json', authorization: `Bearer ${s.session?.access_token ?? ''}` },
        body: JSON.stringify({ email, fullName: f.full_name, locale: f.locale, eventTitle: ev.title }),
      }).catch(() => null)
      if (r && r.headers.get('content-type')?.includes('json')) made = await r.json()
      if (made && !made.ok && made.error !== 'not_configured') throw new Error(made.error)

      // 2. Access to this event (works without the Worker if the account already exists).
      const { error } = await supabase.rpc('admin_link_client', { p_event_id: ev.id, p_email: email, p_role: f.member_role, p_full_name: f.full_name || null })
      if (error) throw error
      if (made?.ok && made.link) setLink({ url: made.link, emailed: !!made.emailed, existing: !!made.existing, email })
      else setMsg({ kind: 'ok', text: t('adm.cl.linkedNoInvite') })
      form.reset()
      load()
    } catch (err) {
      const m = String((err as Error).message)
      setMsg({ kind: 'err', text: /HERAVEL_NO_ACCOUNT/.test(m) ? t('adm.cl.errNoAccount') : dbErr(err, t) })
    }
    setBusy(false)
  }

  const unlink = async (c: Client) => {
    if (!confirm(t('adm.cl.removeConfirm', { email: c.email }))) return
    if (DEMO || !supabase) { setClients([]); return }
    const { error } = await supabase.rpc('admin_unlink_client', { p_event_id: ev.id, p_user_id: c.user_id })
    if (error) setMsg({ kind: 'err', text: dbErr(error, t) }); else load()
  }

  const waText = (url: string) => encodeURIComponent(`${t('adm.cl.waText', { lng })} ${url}`)

  return (
    <Card title={t('adm.cl.access')} hint={t('adm.cl.accessHint')}>
      {clients === null ? <p className="text-carbon/50">…</p> : clients.length === 0 ? <p className="mb-4 text-carbon/55">{t('adm.cl.noClients')}</p> : (
        <ul className="mb-6 divide-y divide-carbon/10 border-y border-carbon/10">
          {clients.map((c) => (
            <li key={c.user_id} className="flex flex-wrap items-center justify-between gap-3 py-3">
              <div>
                <p className="font-medium">{c.full_name || c.email} <span className="ml-1 text-[13px] font-normal text-carbon/55">{c.full_name ? c.email : ''}</span></p>
                <p className="mt-0.5 flex flex-wrap gap-2 text-[13px] text-carbon/60">
                  <Badge tone="muted">{t(`adm.cl.role.${c.member_role}`)}</Badge>
                  {c.last_sign_in_at ? <Badge tone="ok">{t('adm.cl.lastIn', { d: c.last_sign_in_at.slice(0, 10) })}</Badge> : <Badge tone="gold">{c.has_password ? t('adm.cl.neverIn') : t('adm.cl.pending')}</Badge>}
                </p>
              </div>
              <Btn kind="danger" onClick={() => unlink(c)}>{t('adm.cl.remove')}</Btn>
            </li>
          ))}
        </ul>
      )}

      <form onSubmit={invite} className="grid gap-4 border border-gold/40 bg-white/50 p-5 sm:grid-cols-2">
        <h3 className="text-[22px] sm:col-span-2">{t('adm.cl.invite')}</h3>
        <div><label htmlFor="in-name" className={labelCls}>{t('adm.cl.name')}</label><input id="in-name" name="full_name" className="field" autoComplete="off" /></div>
        <div><label htmlFor="in-email" className={labelCls}>{t('contact.email')} *</label><input id="in-email" name="email" type="email" required className="field" autoComplete="off" /></div>
        <div><label htmlFor="in-locale" className={labelCls}>{t('adm.cl.language')}</label>
          <select id="in-locale" name="locale" defaultValue={lng} className="field"><option value="es">Español</option><option value="en">English</option></select></div>
        <div><label htmlFor="in-role" className={labelCls}>{t('adm.cl.roleLabel')}</label>
          <select id="in-role" name="member_role" defaultValue="owner" className="field"><option value="owner">{t('adm.cl.role.owner')}</option><option value="collaborator">{t('adm.cl.role.collaborator')}</option></select></div>
        <div className="flex flex-wrap items-center gap-4 sm:col-span-2">
          <Btn kind="primary" type="submit" disabled={busy}>{busy ? '…' : t('adm.cl.inviteBtn')}</Btn>
          <p className="text-[13px] text-carbon/55">{t('adm.cl.inviteNote')}</p>
        </div>
      </form>

      <div className="mt-4"><Status msg={msg} /></div>
      {link && (
        <div className="mt-4 border border-sage-deep/40 bg-sage-deep/5 p-5">
          <p className="font-medium text-sage-deep">{link.existing ? t('adm.cl.readyExisting', { email: link.email }) : t('adm.cl.ready', { email: link.email })}</p>
          <p className="mt-1 text-[14px] text-carbon/70">{link.emailed ? t('adm.cl.emailed') : t('adm.cl.sendYourself')}</p>
          <input readOnly value={link.url} onFocus={(e) => e.currentTarget.select()} aria-label={t('adm.cl.link')} className="field mt-3 font-mono text-[12.5px]" />
          <div className="mt-3 flex flex-wrap gap-3">
            <Btn onClick={() => navigator.clipboard?.writeText(link.url).then(() => setMsg({ kind: 'ok', text: t('adm.cl.copied') }))}>{t('adm.cl.copy')}</Btn>
            <a href={`https://wa.me/?text=${waText(link.url)}`} target="_blank" rel="noreferrer" className="inline-flex min-h-10 items-center rounded-full bg-sage-deep px-5 text-[14px] font-medium text-ivory">WhatsApp</a>
          </div>
          <p className="mt-3 text-[12.5px] text-carbon/55">{t('adm.cl.linkNote')}</p>
        </div>
      )}
    </Card>
  )
}
