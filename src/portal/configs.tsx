import type { PConfig } from './RowsEditor'
import type { TFunction } from 'i18next'
import type { PRow } from './data'

const opts = (prefix: string, values: string[]) => values.map((v) => ({ value: v, label: `${prefix}.${v}` }))
const hhmm = (s: unknown) => String(s ?? '').slice(0, 5)

export const guestsCfg = (t: TFunction): PConfig => ({
  table: 'guests', title: 'portal.tabs.guests', hint: 'portal.guests.hint', addLabel: 'portal.guests.add', empty: 'portal.guests.empty',
  newRow: () => ({ full_name: '', email: '', phone: '', adult_seats: 1, kid_seats: 0, dietary_restrictions: '', invitation_type: 'virtual', invitation_channel: 'whatsapp', rsvp_status: 'pending', confirmed_adults: 0, confirmed_kids: 0 }),
  fields: [
    { name: 'full_name', label: 'portal.guests.name', kind: 'text', required: true, wide: true },
    { name: 'phone', label: 'portal.guests.phone', kind: 'tel' },
    { name: 'email', label: 'portal.guests.email', kind: 'email' },
    { name: 'adult_seats', label: 'portal.guests.adults', kind: 'number', min: 0, max: 30, required: true },
    { name: 'kid_seats', label: 'portal.guests.kids', kind: 'number', min: 0, max: 30, required: true },
    { name: 'invitation_type', label: 'portal.guests.invitation', kind: 'select', options: opts('portal.inv', ['virtual', 'physical']) },
    { name: 'invitation_channel', label: 'portal.guests.channel', kind: 'select', options: opts('portal.ch', ['whatsapp', 'email']), showIf: (d) => d.invitation_type === 'virtual' },
    { name: 'rsvp_status', label: 'portal.guests.rsvp', kind: 'select', options: opts('portal.rsvp', ['pending', 'attending', 'declined']) },
    { name: 'confirmed_adults', label: 'portal.guests.confAdults', kind: 'number', min: 0, max: 30, showIf: (d) => d.rsvp_status === 'attending' },
    { name: 'confirmed_kids', label: 'portal.guests.confKids', kind: 'number', min: 0, max: 30, showIf: (d) => d.rsvp_status === 'attending' },
    { name: 'dietary_restrictions', label: 'portal.guests.diet', kind: 'textarea', wide: true },
  ],
  normalize: (d: PRow) => {
    const r: PRow = { ...d, adult_seats: Number(d.adult_seats || 0), kid_seats: Number(d.kid_seats || 0) }
    if (r.invitation_type === 'physical') r.invitation_channel = null
    else if (!r.invitation_channel) r.invitation_channel = 'whatsapp'
    if (r.rsvp_status !== 'attending') { r.confirmed_adults = 0; r.confirmed_kids = 0 }
    else { r.confirmed_adults = Math.min(Number(r.confirmed_adults || 0), r.adult_seats); r.confirmed_kids = Math.min(Number(r.confirmed_kids || 0), r.kid_seats) }
    return r
  },
  rowTitle: (r) => r.full_name,
  rowSub: (r) => [
    t('portal.guests.seats', { a: r.adult_seats, k: r.kid_seats }),
    t(`portal.rsvp.${r.rsvp_status}`),
    r.invitation_type === 'physical' ? t('portal.inv.physical') : t(`portal.ch.${r.invitation_channel ?? 'whatsapp'}`),
    r.rsvp_code && `${t('portal.guests.code')} ${r.rsvp_code}`,
  ].filter(Boolean).join(' · '),
  search: (r, q) => `${r.full_name} ${r.email ?? ''} ${r.phone ?? ''}`.toLowerCase().includes(q),
  top: (rows) => {
    const n = (f: (r: PRow) => boolean) => rows.filter(f).length
    const seats = rows.reduce((s, r) => s + Number(r.adult_seats) + Number(r.kid_seats), 0)
    const conf = rows.reduce((s, r) => s + Number(r.confirmed_adults) + Number(r.confirmed_kids), 0)
    const stats: [string, number][] = [
      [t('portal.guests.invitations'), rows.length], [t('portal.guests.totalSeats'), seats],
      [t('portal.rsvp.attending'), n((r) => r.rsvp_status === 'attending')], [t('portal.guests.confirmedSeats'), conf],
      [t('portal.rsvp.pending'), n((r) => r.rsvp_status === 'pending')], [t('portal.rsvp.declined'), n((r) => r.rsvp_status === 'declined')],
    ]
    return (
      <dl className="mb-6 grid grid-cols-2 gap-px overflow-hidden border border-gold/30 bg-gold/30 sm:grid-cols-3 lg:grid-cols-6">
        {stats.map(([k, v]) => <div key={k} className="bg-ivory px-4 py-3"><dt className="text-[12px] text-carbon/60">{k}</dt><dd className="font-serif text-[28px] leading-tight">{v}</dd></div>)}
      </dl>
    )
  },
})

export const timelineCfg = (t: TFunction): PConfig => ({
  table: 'timeline_items', title: 'portal.tabs.timeline', hint: 'portal.timeline.hint', addLabel: 'portal.timeline.add', empty: 'portal.timeline.empty',
  newRow: () => ({ day_offset: 0, starts_at: '', ends_at: '', category: 'other', title: '', description: '', responsible: '', sort_order: 0 }),
  fields: [
    { name: 'title', label: 'portal.timeline.what', kind: 'text', required: true, wide: true },
    { name: 'day_offset', label: 'portal.timeline.day', kind: 'select', options: [{ value: '-1', label: 'portal.day.-1' }, { value: '0', label: 'portal.day.0' }, { value: '1', label: 'portal.day.1' }] },
    { name: 'category', label: 'portal.timeline.category', kind: 'select', options: opts('portal.cat', ['vendor_setup', 'ceremony', 'reception', 'entertainment', 'teardown', 'other']) },
    { name: 'starts_at', label: 'portal.timeline.start', kind: 'time', required: true },
    { name: 'ends_at', label: 'portal.timeline.end', kind: 'time' },
    { name: 'responsible', label: 'portal.timeline.responsible', kind: 'text', wide: true },
    { name: 'description', label: 'portal.timeline.notes', kind: 'textarea', wide: true },
  ],
  normalize: (d) => ({ ...d, day_offset: Number(d.day_offset ?? 0) }),
  rowTitle: (r) => <><span className="mr-3 font-serif text-[19px] text-gold-deep">{hhmm(r.starts_at)}{r.ends_at ? `–${hhmm(r.ends_at)}` : ''}</span>{r.title}</>,
  rowSub: (r) => [t(`portal.cat.${r.category}`), r.responsible].filter(Boolean).join(' · '),
  group: (r) => `portal.day.${r.day_offset ?? 0}`,
})

export const songsCfg = (t: TFunction): PConfig => ({
  table: 'event_songs', title: 'portal.tabs.music', hint: 'portal.music.hint', addLabel: 'portal.music.add', empty: 'portal.music.empty',
  newRow: () => ({ moment: 'entrance', title: '', artist: '', link_url: '', notes: '', sort_order: 0 }),
  fields: [
    { name: 'moment', label: 'portal.music.moment', kind: 'select', options: opts('portal.moment', ['entrance', 'toast', 'birthday_song', 'dinner', 'first_dance', 'waltz', 'cake', 'closing', 'other']) },
    { name: 'title', label: 'portal.music.song', kind: 'text', required: true },
    { name: 'artist', label: 'portal.music.artist', kind: 'text' },
    { name: 'link_url', label: 'portal.music.link', kind: 'url' },
    { name: 'notes', label: 'portal.music.notes', kind: 'textarea', wide: true },
  ],
  rowTitle: (r) => r.title,
  rowSub: (r) => [r.artist, r.link_url && <a key="l" href={r.link_url} target="_blank" rel="noreferrer" className="text-gold-deep underline">{t('portal.music.listen')}</a>].filter(Boolean).map((x, i) => <span key={i}>{i > 0 && ' · '}{x}</span>),
  group: (r) => `portal.moment.${r.moment}`,
})
