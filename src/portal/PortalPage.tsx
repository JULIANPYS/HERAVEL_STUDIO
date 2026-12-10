import { useEffect, useMemo, useState, type FormEvent, type ReactNode } from 'react'
import { Link, Navigate, useSearchParams } from 'react-router'
import { useTranslation } from 'react-i18next'
import { signOut, useAuth, useNoIndex } from '../auth/useAuth'
import { errText, eventEditable, listEvents, loadPayments, loadSummary, updateEvent, type Money, type PRow, type Rsvp } from './data'
import RowsEditor from './RowsEditor'
import { guestsCfg, songsCfg, timelineCfg } from './configs'
import { areaCls, Badge, Btn, Card, labelCls, Status } from '../admin/ui'

const tabs = ['overview', 'event', 'guests', 'timeline', 'music', 'payments'] as const
type Tab = (typeof tabs)[number]
const TAB_KEY = 'heravel-portal-tab'

/** /portal — the client's private space for their event. Admins can open it to see what a client sees. */
export default function PortalPage() {
  const { t, i18n } = useTranslation()
  const auth = useAuth()
  const [params, setParams] = useSearchParams()
  const [events, setEvents] = useState<PRow[] | null>(null)
  const [err, setErr] = useState('')
  const [tab, setTab] = useState<Tab>(() => { const s = sessionStorage.getItem(TAB_KEY) as Tab | null; return s && tabs.includes(s) ? s : 'overview' })
  const [tick, setTick] = useState(0) // refreshes the overview after edits
  useNoIndex()

  useEffect(() => {
    if (auth.role !== 'client' && auth.role !== 'admin') return
    listEvents(auth.role === 'admin').then(setEvents).catch((e) => { setEvents([]); setErr(errText(e, t)) })
  }, [auth.role]) // eslint-disable-line react-hooks/exhaustive-deps

  const ev = useMemo(() => events?.find((e) => e.id === params.get('event')) ?? events?.[0], [events, params])
  const pick = (k: Tab) => { setTab(k); sessionStorage.setItem(TAB_KEY, k) }
  const lng = i18n.resolvedLanguage === 'es' ? 'es' : 'en'

  if (auth.role === 'loading') return <Shell><p className="text-center text-carbon/60">…</p></Shell>
  if (auth.role === 'none') return <Navigate to="/login?next=/portal" replace />

  if (events === null) return <Shell><p className="text-center text-carbon/60">…</p></Shell>

  if (!ev) return (
    <Shell>
      <div className="relative mx-auto max-w-[560px] bg-ivory p-10 text-center shadow-[0_30px_80px_-40px_rgba(0,0,0,.45)]">
        <div aria-hidden className="pointer-events-none absolute inset-[8px] border border-gold/50" />
        <p className="font-script text-[34px] leading-none text-gold-deep">Héravel</p>
        <h1 className="mt-2 text-[34px]">{t('portal.noEventTitle')}</h1>
        <p className="mt-4 text-carbon/70">{err || t('portal.noEvent')}</p>
        <div className="mt-6 flex justify-center gap-4">
          <Link to="/contact" className="text-[14px] font-medium text-gold-deep underline underline-offset-4">{t('auth.contactUs')}</Link>
          <button type="button" onClick={() => signOut()} className="text-[14px] text-carbon/60 underline underline-offset-4">{t('admin.signOut')}</button>
        </div>
      </div>
    </Shell>
  )

  const body: Record<Tab, ReactNode> = {
    overview: <Overview ev={ev} tick={tick} go={pick} lng={lng} />,
    event: <EventForm ev={ev} onSaved={(e) => { setEvents((l) => l!.map((x) => (x.id === e.id ? e : x))); setTick((n) => n + 1) }} />,
    guests: <RowsEditor cfg={guestsCfg(t)} eventId={ev.id} onChange={() => setTick((n) => n + 1)} />,
    timeline: <RowsEditor cfg={timelineCfg(t)} eventId={ev.id} />,
    music: <RowsEditor cfg={songsCfg(t)} eventId={ev.id} />,
    payments: <Payments ev={ev} lng={lng} />,
  }

  return (
    <Shell>
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="font-script text-[30px] leading-none text-gold-deep">{t('portal.kicker')}</p>
          <h1 className="text-[clamp(32px,4vw,48px)]">{ev.title}</h1>
          <p className="mt-1 text-[14.5px] text-carbon/60">
            {ev.event_date ? fmtDate(ev.event_date, lng) : t('portal.dateTbd')}
            {(ev.venue_custom_name || ev.city) && ` · ${[ev.venue_custom_name, ev.city].filter(Boolean).join(', ')}`}
          </p>
          {auth.role === 'admin' && <p className="mt-2 text-[13.5px] text-gold-deep">{t('portal.adminView')} <Link to="/admin" className="underline underline-offset-4">{t('portal.backToAdmin')}</Link></p>}
          {auth.demo && <p className="mt-2 text-[13.5px] text-carbon/55">{t('portal.demoBanner')}</p>}
        </div>
        <div className="flex flex-wrap items-center gap-4">
          {events.length > 1 && (
            <label className="text-[13px] text-carbon/60">
              <span className="sr-only">{t('portal.pickEvent')}</span>
              <select value={ev.id} onChange={(e) => setParams({ event: e.target.value })} className="field min-w-[220px]">
                {events.map((e) => <option key={e.id} value={e.id}>{e.title}{e.event_date ? ` · ${e.event_date}` : ''}</option>)}
              </select>
            </label>
          )}
          {!auth.demo && <Link to="/portal/password" className="min-h-11 content-center text-[14px] text-carbon/60 underline underline-offset-4">{t('portal.changePassword')}</Link>}
          <button type="button" onClick={() => signOut()} className="min-h-11 text-[14px] text-carbon/60 underline underline-offset-4">{t('admin.signOut')}</button>
        </div>
      </header>

      <nav aria-label={t('portal.kicker')} className="no-scrollbar -mx-[max(4vw,14px)] mt-6 overflow-x-auto px-[max(4vw,14px)]">
        <ul className="flex min-w-max gap-1 border-b border-gold/40">
          {tabs.map((k) => (
            <li key={k}>
              <button type="button" aria-current={tab === k ? 'page' : undefined} onClick={() => pick(k)}
                className={`relative -mb-px inline-flex min-h-12 items-center border-b-2 px-4 text-[14.5px] transition-colors ${tab === k ? 'border-gold-deep font-medium text-carbon' : 'border-transparent text-carbon/60 hover:text-carbon'}`}>
                {t(`portal.tabs.${k}`)}
              </button>
            </li>
          ))}
        </ul>
      </nav>

      <div className="mt-8">{body[tab]}</div>
    </Shell>
  )
}

function Shell({ children }: { children: ReactNode }) {
  return (
    <section className="paper min-h-[80svh] px-[max(4vw,14px)] pb-24 pt-[clamp(104px,11vw,130px)]">
      <div className="mx-auto max-w-[1180px]">{children}</div>
    </section>
  )
}

const fmtDate = (d: string, lng: string) => new Date(`${d}T12:00:00`).toLocaleDateString(lng === 'es' ? 'es-US' : 'en-US', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })
const fmtMoney = (n: number, cur: string, lng: string) => new Intl.NumberFormat(lng === 'es' ? 'es-US' : 'en-US', { style: 'currency', currency: cur || 'USD', maximumFractionDigits: 0 }).format(n || 0)

// ---------- Overview ----------
function Overview({ ev, tick, go, lng }: { ev: PRow; tick: number; go: (k: Tab) => void; lng: string }) {
  const { t } = useTranslation()
  const [s, setS] = useState<{ rsvp: Rsvp; money: Money | null } | null>(null)
  useEffect(() => { loadSummary(ev).then(setS).catch(() => setS(null)) }, [ev, tick])
  const days = ev.event_date ? Math.ceil((Date.parse(`${ev.event_date}T12:00:00`) - Date.now()) / 864e5) : null

  return (
    <div className="grid gap-6 lg:grid-cols-3">
      <div className="relative bg-carbon p-8 text-ivory lg:col-span-1">
        <div aria-hidden className="pointer-events-none absolute inset-[8px] border border-gold/40" />
        <p className="text-[12px] font-semibold uppercase tracking-[.16em] text-gold">{t('portal.ov.countdown')}</p>
        {days !== null ? (
          <p className="mt-3 font-serif text-[64px] leading-none">{days > 0 ? days : days === 0 ? t('portal.ov.today') : '—'}{days > 0 && <span className="ml-2 font-sans text-[16px] text-ivory/70">{t('portal.ov.days')}</span>}</p>
        ) : <p className="mt-3 font-serif text-[30px]">{t('portal.dateTbd')}</p>}
        <p className="mt-4 text-[14px] text-ivory/70">{ev.event_date ? fmtDate(ev.event_date, lng) : ''}{ev.start_time ? ` · ${String(ev.start_time).slice(0, 5)}` : ''}</p>
        <p className="mt-4"><Badge tone="gold">{t(`portal.status.${ev.status}`)}</Badge></p>
      </div>

      <Card title={t('portal.tabs.guests')}>
        {s ? (
          <>
            <p className="font-serif text-[44px] leading-none">{s.rsvp.confirmed_adults + s.rsvp.confirmed_kids}<span className="ml-2 font-sans text-[15px] text-carbon/60">/ {s.rsvp.invited_adults + s.rsvp.invited_kids} {t('portal.ov.seats')}</span></p>
            <p className="mt-3 text-[14px] text-carbon/65">{t('portal.ov.rsvpLine', { a: s.rsvp.attending, p: s.rsvp.pending, d: s.rsvp.declined })}</p>
          </>
        ) : <p className="text-carbon/50">…</p>}
        <Btn className="mt-5" onClick={() => go('guests')}>{t('portal.ov.manageGuests')}</Btn>
      </Card>

      <Card title={t('portal.tabs.payments')}>
        {s?.money ? (
          <>
            <p className="font-serif text-[44px] leading-none">{fmtMoney(s.money.balance_due, s.money.currency, lng)}</p>
            <p className="mt-1 text-[14px] text-carbon/60">{t('portal.pay.balance')}{s.money.balance_due_date ? ` · ${t('portal.pay.dueBy', { d: s.money.balance_due_date })}` : ''}</p>
            <p className="mt-3 text-[14px] text-carbon/65">{t('portal.pay.paidOf', { p: fmtMoney(s.money.total_paid, s.money.currency, lng), t: fmtMoney(s.money.total_cost, s.money.currency, lng) })}</p>
          </>
        ) : <p className="text-carbon/55">{s ? t('portal.pay.none') : '…'}</p>}
        <Btn className="mt-5" onClick={() => go('payments')}>{t('portal.ov.seePayments')}</Btn>
      </Card>

      <div className="lg:col-span-3">
        <Card title={t('portal.ov.nextTitle')} hint={t('portal.ov.nextHint')}>
          <ol className="grid gap-3 sm:grid-cols-3">
            {(['event', 'guests', 'timeline'] as Tab[]).map((k, i) => (
              <li key={k}>
                <button type="button" onClick={() => go(k)} className="h-full w-full border border-gold/40 p-5 text-left transition-colors hover:bg-gold/10">
                  <span className="font-serif text-[30px] text-gold-deep">{i + 1}</span>
                  <span className="mt-1 block font-medium">{t(`portal.ov.step.${k}`)}</span>
                  <span className="mt-1 block text-[13.5px] text-carbon/60">{t(`portal.ov.stepHint.${k}`)}</span>
                </button>
              </li>
            ))}
          </ol>
        </Card>
      </div>
    </div>
  )
}

// ---------- Event details ----------
function EventForm({ ev, onSaved }: { ev: PRow; onSaved: (e: PRow) => void }) {
  const { t } = useTranslation()
  const pick = (e: PRow) => Object.fromEntries(eventEditable.map((k) => [k, e[k] ?? '']))
  const [d, setD] = useState<PRow>(() => pick(ev))
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null)
  useEffect(() => { setD(pick(ev)) }, [ev.id]) // eslint-disable-line react-hooks/exhaustive-deps
  const wedding = ev.event_type === 'wedding'

  const f = (name: string, kind: 'text' | 'number' | 'date' | 'textarea' = 'text', wide = false) => (
    <div className={wide ? 'sm:col-span-2' : ''}>
      <label htmlFor={`ev-${name}`} className={labelCls}>{t(`portal.ev.${name}`)}</label>
      {kind === 'textarea'
        ? <textarea id={`ev-${name}`} rows={3} value={d[name]} onChange={(e) => setD({ ...d, [name]: e.target.value })} className={areaCls} />
        : <input id={`ev-${name}`} type={kind} min={kind === 'number' ? 0 : undefined} value={d[name]} onChange={(e) => setD({ ...d, [name]: kind === 'number' && e.target.value !== '' ? Number(e.target.value) : e.target.value })} className="field" />}
    </div>
  )

  const save = async (e: FormEvent) => {
    e.preventDefault()
    if (!String(d.title).trim()) { setMsg({ kind: 'err', text: t('portal.err.title') }); return }
    setBusy(true); setMsg(null)
    try { const saved = await updateEvent(ev.id, d); onSaved(saved); setMsg({ kind: 'ok', text: t('portal.saved') }) }
    catch (err) { setMsg({ kind: 'err', text: errText(err, t) }) }
    setBusy(false)
  }

  return (
    <Card title={t('portal.tabs.event')} hint={t('portal.ev.hint')}>
      <dl className="mb-7 grid gap-px overflow-hidden border border-gold/30 bg-gold/30 sm:grid-cols-4">
        {[
          [t('portal.ev.type'), t(`portal.type.${ev.event_type}`)],
          [t('portal.ev.date'), ev.event_date ?? t('portal.dateTbd')],
          [t('portal.ev.time'), ev.start_time ? `${String(ev.start_time).slice(0, 5)}${ev.end_time ? `–${String(ev.end_time).slice(0, 5)}` : ''}` : '—'],
          [t('portal.ev.status'), t(`portal.status.${ev.status}`)],
        ].map(([k, v]) => <div key={k} className="bg-ivory px-4 py-3"><dt className="text-[12px] text-carbon/60">{k}</dt><dd className="font-medium">{v}</dd></div>)}
      </dl>
      <p className="-mt-4 mb-6 text-[13px] text-carbon/55">{t('portal.ev.fixedNote')}</p>
      <form onSubmit={save} className="grid gap-5 sm:grid-cols-2">
        {f('title', 'text', true)}
        {wedding ? <>{f('partner_one_full_name')}{f('partner_two_full_name')}</> : f('honoree_full_name', 'text', true)}
        {f('public_display_name')}
        {f('guest_estimate', 'number')}
        {f('venue_custom_name')}
        {f('city')}
        {f('venue_address', 'text', true)}
        {f('theme', 'textarea', true)}
        {wedding && <>{f('officiant_name')}<div />{f('officiant_notes', 'textarea', true)}</>}
        {f('rsvp_deadline', 'date')}
        <div className="flex flex-wrap items-center gap-4 sm:col-span-2">
          <Btn kind="primary" type="submit" disabled={busy}>{t('portal.save')}</Btn>
          <Status msg={msg} />
        </div>
      </form>
    </Card>
  )
}

// ---------- Payments (read only) ----------
function Payments({ ev, lng }: { ev: PRow; lng: string }) {
  const { t } = useTranslation()
  const [data, setData] = useState<{ items: PRow[]; payments: PRow[] } | null>(null)
  const [money, setMoney] = useState<Money | null>(null)
  const [err, setErr] = useState('')
  useEffect(() => {
    loadPayments(ev.id).then(setData).catch((e) => { setData({ items: [], payments: [] }); setErr(errText(e, t)) })
    loadSummary(ev).then((s) => setMoney(s.money)).catch(() => {})
  }, [ev]) // eslint-disable-line react-hooks/exhaustive-deps
  const cur = ev.currency || 'USD'
  const m = (n: number) => fmtMoney(Number(n), cur, lng)

  return (
    <div className="grid gap-6">
      {money && (
        <dl className="grid gap-px overflow-hidden border border-gold/30 bg-gold/30 sm:grid-cols-4">
          {[[t('portal.pay.total'), m(money.total_cost)], [t('portal.pay.paid'), m(money.total_paid)], [t('portal.pay.balance'), m(money.balance_due)], [t('portal.pay.deposit'), `${m(money.deposit_required)} · ${money.deposit_met ? t('portal.pay.met') : t('portal.pay.pending')}`]]
            .map(([k, v]) => <div key={k} className="bg-ivory px-5 py-4"><dt className="text-[12px] text-carbon/60">{k}</dt><dd className="font-serif text-[26px] leading-tight">{v}</dd></div>)}
        </dl>
      )}
      <Card title={t('portal.pay.itemsTitle')} hint={t('portal.pay.hint')}>
        {err && <p role="alert" className="text-[14px] text-[#9a3b2f]">{err}</p>}
        {!data ? <p className="text-carbon/50">…</p> : data.items.length === 0 ? <p className="text-carbon/55">{t('portal.pay.none')}</p> : (
          <ul className="divide-y divide-carbon/10 border-y border-carbon/10">
            {data.items.map((b) => (
              <li key={b.id} className="flex justify-between gap-4 py-3">
                <span><span className="font-medium">{b.custom_label || t(`portal.budget.${b.category}`)}</span>{b.description && <span className="block text-[13.5px] text-carbon/60">{b.description}</span>}</span>
                <span className="whitespace-nowrap font-medium">{m(b.total)}</span>
              </li>
            ))}
          </ul>
        )}
      </Card>
      <Card title={t('portal.pay.paymentsTitle')}>
        {!data ? <p className="text-carbon/50">…</p> : data.payments.length === 0 ? <p className="text-carbon/55">{t('portal.pay.noPayments')}</p> : (
          <ul className="divide-y divide-carbon/10 border-y border-carbon/10">
            {data.payments.map((p) => (
              <li key={p.id} className="flex justify-between gap-4 py-3">
                <span><span className="font-medium">{p.concept}</span> {p.is_deposit && <Badge tone="ok">{t('portal.pay.depositBadge')}</Badge>}<span className="block text-[13.5px] text-carbon/60">{p.paid_on} · {t(`portal.method.${p.method}`)}</span></span>
                <span className="whitespace-nowrap font-medium">{m(p.amount)}</span>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </div>
  )
}
