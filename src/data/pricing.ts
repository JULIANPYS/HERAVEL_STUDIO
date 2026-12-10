// Quote calculator pricing.
// Real prices live in Supabase (table public.quote_pricing) and are edited at /admin.
// `defaultPricing` is only the fallback used when Supabase is not configured or unreachable.
export const services = ['coordination', 'partial', 'full'] as const
export const styles = ['intimate', 'classic', 'luxury'] as const
export const eventKeys = ['wedding', 'anniversary', 'quinceanera', 'babyshower', 'kids'] as const
export type ServiceKey = (typeof services)[number]
export type StyleKey = (typeof styles)[number]
export type EventKey = (typeof eventKeys)[number]

export type PricingConfig = {
  currency: string
  range: number
  base: Record<ServiceKey, Record<EventKey, number>>
  perGuest: Record<ServiceKey, number>
  style: Record<StyleKey, number>
  peakMonths: number[]
  peakFactor: number
  guests: { min: number; max: number; step: number; default: number }
}

export const defaultPricing: PricingConfig = {
  currency: 'USD',
  range: 0.15,
  base: {
    coordination: { wedding: 1800, anniversary: 900, quinceanera: 1200, babyshower: 500, kids: 450 },
    partial: { wedding: 3800, anniversary: 1800, quinceanera: 2600, babyshower: 1000, kids: 900 },
    full: { wedding: 6500, anniversary: 3200, quinceanera: 4500, babyshower: 1800, kids: 1600 },
  },
  perGuest: { coordination: 6, partial: 14, full: 25 },
  style: { intimate: 0.85, classic: 1, luxury: 1.45 },
  peakMonths: [3, 4, 5, 10, 11, 12],
  peakFactor: 1.1,
  guests: { min: 10, max: 400, step: 5, default: 80 },
}

/** Merges a stored config over the defaults so a missing key never breaks the calculator. */
export function normalize(raw: unknown): PricingConfig {
  const r = (raw ?? {}) as Partial<PricingConfig>
  const d = defaultPricing
  const num = (v: unknown, f: number) => (typeof v === 'number' && Number.isFinite(v) ? v : f)
  const base = Object.fromEntries(services.map((s) => [s, Object.fromEntries(eventKeys.map((e) => [e, num(r.base?.[s]?.[e], d.base[s][e])]))])) as PricingConfig['base']
  return {
    currency: typeof r.currency === 'string' ? r.currency : d.currency,
    range: num(r.range, d.range),
    base,
    perGuest: Object.fromEntries(services.map((s) => [s, num(r.perGuest?.[s], d.perGuest[s])])) as PricingConfig['perGuest'],
    style: Object.fromEntries(styles.map((s) => [s, num(r.style?.[s], d.style[s])])) as PricingConfig['style'],
    peakMonths: Array.isArray(r.peakMonths) ? r.peakMonths.filter((m) => Number.isInteger(m) && m >= 1 && m <= 12) : d.peakMonths,
    peakFactor: num(r.peakFactor, d.peakFactor),
    guests: {
      min: num(r.guests?.min, d.guests.min), max: num(r.guests?.max, d.guests.max),
      step: num(r.guests?.step, d.guests.step), default: num(r.guests?.default, d.guests.default),
    },
  }
}

export function estimate(p: PricingConfig, event: EventKey, service: ServiceKey, style: StyleKey, guests: number, month: number | null) {
  const season = month && p.peakMonths.includes(month) ? p.peakFactor : 1
  const mid = (p.base[service][event] + p.perGuest[service] * guests) * p.style[style] * season
  const round = (n: number) => Math.round(n / 50) * 50
  return { low: round(mid * (1 - p.range)), high: round(mid * (1 + p.range)), peak: season > 1 }
}
