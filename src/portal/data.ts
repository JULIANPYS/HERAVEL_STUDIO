// Data for the client portal. Production: Supabase, where RLS (migration 0001) lets each client
// read and write only the events they are linked to (event_members). Preview: a demo wedding in sessionStorage.
import { supabase } from '../supabase'
import { DEMO } from '../content/store'

export type PRow = Record<string, any> // eslint-disable-line @typescript-eslint/no-explicit-any
export type PTable = 'guests' | 'timeline_items' | 'event_songs'

const order: Record<PTable, { col: string; asc: boolean }[]> = {
  guests: [{ col: 'full_name', asc: true }],
  timeline_items: [{ col: 'day_offset', asc: true }, { col: 'starts_at', asc: true }, { col: 'sort_order', asc: true }],
  event_songs: [{ col: 'moment', asc: true }, { col: 'sort_order', asc: true }],
}
/** Columns the database fills in; never sent back. */
const readOnly = ['created_at', 'updated_at', 'rsvp_code', 'responded_at', 'invitation_sent_at', 'total']

/** Columns of events the client may change (the rest is protected by a trigger in 0001). */
export const eventEditable = [
  'title', 'partner_one_full_name', 'partner_two_full_name', 'honoree_full_name', 'theme', 'public_display_name',
  'venue_custom_name', 'venue_address', 'city', 'guest_estimate', 'officiant_name', 'officiant_notes', 'rsvp_deadline',
] as const

const need = () => { if (!supabase) throw new Error('Supabase is not configured'); return supabase }
const clean = (r: PRow) => { const o: PRow = {}; for (const [k, v] of Object.entries(r)) if (!readOnly.includes(k)) o[k] = v === '' ? null : v; return o }

// ---------- demo ----------
const DKEY = 'heravel-demo-portal'
type Demo = { events: PRow[]; guests: PRow[]; timeline_items: PRow[]; event_songs: PRow[]; budget_items: PRow[]; payment_installments: PRow[] }
const uid = () => crypto.randomUUID()
const inDays = (n: number) => new Date(Date.now() + n * 864e5).toISOString().slice(0, 10)
function seed(): Demo {
  const id = 'demo-event'
  const g = (full_name: string, adult_seats: number, kid_seats: number, rsvp_status: string, extra: PRow = {}) =>
    ({ id: uid(), event_id: id, full_name, email: null, phone: null, adult_seats, kid_seats, dietary_restrictions: null, invitation_type: 'virtual', invitation_channel: 'whatsapp', rsvp_status, confirmed_adults: rsvp_status === 'attending' ? adult_seats : 0, confirmed_kids: rsvp_status === 'attending' ? kid_seats : 0, rsvp_code: Math.random().toString(36).slice(2, 10).toUpperCase(), ...extra })
  const tl = (starts_at: string, title: string, category: string, extra: PRow = {}) => ({ id: uid(), event_id: id, starts_at, ends_at: null, day_offset: 0, category, title, description: null, responsible: null, sort_order: 0, ...extra })
  return {
    events: [{ id, event_type: 'wedding', status: 'active', title: 'Boda de Sofía & Mateo', event_date: inDays(146), start_time: '17:00', end_time: '23:30', city: 'Fort Lauderdale', venue_custom_name: 'Jardín Las Olas', venue_address: '', partner_one_full_name: 'Mateo Rivas', partner_two_full_name: 'Sofía Herrera', theme: 'Jardín romántico, marfil y salvia', public_display_name: 'Sofía & Mateo', guest_estimate: 120, currency: 'USD', officiant_name: '', officiant_notes: '', rsvp_deadline: inDays(100) }],
    guests: [
      g('Ana Herrera', 2, 0, 'attending', { dietary_restrictions: 'Vegetariana' }),
      g('Carlos Rivas', 2, 2, 'pending', { invitation_type: 'physical', invitation_channel: null }),
      g('Lucía Gómez', 1, 0, 'declined', { invitation_channel: 'email', email: 'lucia@example.com' }),
      g('Familia Pérez', 2, 1, 'attending'),
    ],
    timeline_items: [
      tl('14:00', 'Montaje de flores y decoración', 'vendor_setup', { responsible: 'Florería' }),
      tl('17:00', 'Ceremonia en el jardín', 'ceremony'),
      tl('18:00', 'Cóctel y fotos', 'reception'),
      tl('19:30', 'Primer baile', 'entertainment'),
    ],
    event_songs: [
      { id: uid(), event_id: id, moment: 'entrance', title: 'Canon in D', artist: 'Pachelbel', link_url: null, notes: null, sort_order: 0 },
      { id: uid(), event_id: id, moment: 'first_dance', title: 'Perfect', artist: 'Ed Sheeran', link_url: null, notes: null, sort_order: 0 },
    ],
    budget_items: [
      { id: 'b1', event_id: id, category: 'venue', description: 'Salón y jardín', quantity: 1, unit_price: 6500, total: 6500 },
      { id: 'b2', event_id: id, category: 'flowers_decor', description: 'Decoración y flores', quantity: 1, unit_price: 4200, total: 4200 },
    ],
    payment_installments: [{ id: uid(), event_id: id, concept: 'Anticipo 50 %', amount: 5350, paid_on: inDays(-20), method: 'bank_transfer', is_deposit: true, voided_at: null }],
  }
}
function dRead(): Demo { try { const s = sessionStorage.getItem(DKEY); if (s) return JSON.parse(s) } catch { /* fall through */ } const d = seed(); dWrite(d); return d }
function dWrite(d: Demo) { sessionStorage.setItem(DKEY, JSON.stringify(d)) }
function sortLocal(table: PTable, rows: PRow[]) {
  return [...rows].sort((a, b) => {
    for (const o of order[table]) {
      const x = a[o.col] ?? '', y = b[o.col] ?? ''
      const c = typeof x === 'number' && typeof y === 'number' ? x - y : String(x).localeCompare(String(y))
      if (c) return o.asc ? c : -c
    }
    return 0
  })
}

// ---------- events ----------
/** Clients: their own events. Admins: every open event (to see the portal as the client sees it). */
export async function listEvents(asAdmin: boolean): Promise<PRow[]> {
  if (DEMO) return dRead().events
  const sb = need()
  const { data, error } = asAdmin
    ? await sb.from('events').select('*').neq('status', 'cancelled').order('event_date', { ascending: true, nullsFirst: false })
    : await sb.rpc('portal_events')
  if (error) throw error
  return (data ?? []) as PRow[]
}

export async function updateEvent(id: string, patch: PRow): Promise<PRow> {
  const body: PRow = {}
  for (const k of eventEditable) if (k in patch) body[k] = patch[k] === '' ? null : patch[k]
  if (DEMO) {
    const d = dRead(); const i = d.events.findIndex((e) => e.id === id)
    d.events[i] = { ...d.events[i], ...body }; dWrite(d); return d.events[i]
  }
  const { data, error } = await need().from('events').update(body).eq('id', id).select('*').single()
  if (error) throw error
  return data as PRow
}

// ---------- lists ----------
export async function listRows(table: PTable, eventId: string): Promise<PRow[]> {
  if (DEMO) return sortLocal(table, dRead()[table].filter((r) => r.event_id === eventId))
  let q = need().from(table).select('*').eq('event_id', eventId)
  for (const o of order[table]) q = q.order(o.col, { ascending: o.asc })
  const { data, error } = await q
  if (error) throw error
  return (data ?? []) as PRow[]
}

export async function saveRow(table: PTable, row: PRow): Promise<PRow> {
  const body = clean(row)
  if (DEMO) {
    const d = dRead(); const list = d[table]
    if (body.id) { const i = list.findIndex((r) => r.id === body.id); list[i] = { ...list[i], ...body } }
    else { body.id = uid(); if (table === 'guests') body.rsvp_code = Math.random().toString(36).slice(2, 10).toUpperCase(); list.push(body) }
    dWrite(d); return list.find((r) => r.id === body.id)!
  }
  const sb = need()
  const { id, ...rest } = body
  const { data, error } = id
    ? await sb.from(table).update(rest).eq('id', id).select('*').single()
    : await sb.from(table).insert(rest).select('*').single()
  if (error) throw error
  return data as PRow
}

export async function deleteRow(table: PTable, id: string) {
  if (DEMO) { const d = dRead(); d[table] = d[table].filter((r) => r.id !== id); dWrite(d); return }
  const { error } = await need().from(table).delete().eq('id', id)
  if (error) throw error
}

// ---------- summaries and payments (read only for clients) ----------
export type Money = { total_cost: number; total_paid: number; balance_due: number; deposit_required: number; deposit_met: boolean; balance_due_date: string | null; currency: string }
export type Rsvp = { invitations: number; attending: number; pending: number; declined: number; invited_adults: number; invited_kids: number; confirmed_adults: number; confirmed_kids: number }

export async function loadSummary(ev: PRow): Promise<{ rsvp: Rsvp; money: Money | null }> {
  const empty: Rsvp = { invitations: 0, attending: 0, pending: 0, declined: 0, invited_adults: 0, invited_kids: 0, confirmed_adults: 0, confirmed_kids: 0 }
  if (DEMO) {
    const d = dRead(); const gs = d.guests.filter((g) => g.event_id === ev.id)
    const sum = (k: string) => gs.reduce((s, g) => s + Number(g[k] ?? 0), 0)
    const rsvp: Rsvp = { invitations: gs.length, attending: gs.filter((g) => g.rsvp_status === 'attending').length, pending: gs.filter((g) => g.rsvp_status === 'pending').length, declined: gs.filter((g) => g.rsvp_status === 'declined').length, invited_adults: sum('adult_seats'), invited_kids: sum('kid_seats'), confirmed_adults: sum('confirmed_adults'), confirmed_kids: sum('confirmed_kids') }
    const cost = d.budget_items.reduce((s, b) => s + b.total, 0), paid = d.payment_installments.reduce((s, p) => s + p.amount, 0)
    return { rsvp, money: { total_cost: cost, total_paid: paid, balance_due: cost - paid, deposit_required: cost / 2, deposit_met: paid >= cost / 2, balance_due_date: ev.event_date ? new Date(Date.parse(ev.event_date) - 30 * 864e5).toISOString().slice(0, 10) : null, currency: ev.currency } }
  }
  const sb = need()
  const [r, m] = await Promise.all([
    sb.from('guest_rsvp_summary').select('*').eq('event_id', ev.id).maybeSingle(),
    sb.from('event_financial_summary').select('*').eq('event_id', ev.id).maybeSingle(),
  ])
  return { rsvp: (r.data as Rsvp | null) ?? empty, money: (m.data as Money | null) ?? null }
}

export async function loadPayments(eventId: string): Promise<{ items: PRow[]; payments: PRow[] }> {
  if (DEMO) { const d = dRead(); return { items: d.budget_items.filter((b) => b.event_id === eventId), payments: d.payment_installments.filter((p) => p.event_id === eventId) } }
  const sb = need()
  const [b, p] = await Promise.all([
    sb.from('budget_items').select('id,category,custom_label,description,vendor_name,quantity,unit_price,total,sort_order').eq('event_id', eventId).order('sort_order'),
    sb.from('payment_installments').select('id,concept,amount,paid_on,method,is_deposit,voided_at').eq('event_id', eventId).is('voided_at', null).order('paid_on', { ascending: false }),
  ])
  if (b.error) throw b.error
  if (p.error) throw p.error
  return { items: b.data ?? [], payments: p.data ?? [] }
}

/** A readable message for database errors (constraint names from 0001). */
export function errText(e: unknown, t: (k: string) => string): string {
  const m = String((e as { message?: string })?.message ?? e)
  const known: [RegExp, string][] = [
    [/guests_confirmed_within_seats/, 'portal.err.seats'],
    [/guests_seats_positive/, 'portal.err.seatsPositive'],
    [/full_name/, 'portal.err.name'],
    [/email/, 'portal.err.email'],
    [/link_url/, 'portal.err.url'],
    [/row-level security|42501|FORBIDDEN/, 'portal.err.forbidden'],
  ]
  const hit = known.find(([re]) => re.test(m))
  return hit ? t(hit[1]) : `${t('portal.err.generic')} (${m})`
}
