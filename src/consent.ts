/**
 * Cookie consent store. Nothing optional (analytics, marketing) may load until the visitor allows it.
 * To load a script later: onConsent('analytics', () => { ...inject script... })
 */
export type Category = 'analytics' | 'marketing'
export type Consent = { v: 1; analytics: boolean; marketing: boolean; date: string }

const KEY = 'heravel-consent'
const MAX_AGE_MS = 365 * 24 * 3600 * 1000

export function readConsent(): Consent | null {
  try {
    const raw = localStorage.getItem(KEY)
    if (!raw) return null
    const c = JSON.parse(raw) as Consent
    if (c.v !== 1 || Date.now() - new Date(c.date).getTime() > MAX_AGE_MS) return null
    return c
  } catch { return null }
}

export function saveConsent(analytics: boolean, marketing: boolean): Consent {
  const c: Consent = { v: 1, analytics, marketing, date: new Date().toISOString() }
  try { localStorage.setItem(KEY, JSON.stringify(c)) } catch { /* storage blocked: choice lasts for this visit */ }
  window.dispatchEvent(new CustomEvent('heravel:consent', { detail: c }))
  return c
}

/** True when the browser sends Global Privacy Control (treated as "reject optional"). */
export const gpc = () => (navigator as Navigator & { globalPrivacyControl?: boolean }).globalPrivacyControl === true

export function onConsent(cat: Category, run: () => void) {
  const c = readConsent()
  if (c?.[cat]) { run(); return }
  const on = (e: Event) => { if ((e as CustomEvent<Consent>).detail[cat]) { window.removeEventListener('heravel:consent', on); run() } }
  window.addEventListener('heravel:consent', on)
}

export const openCookieSettings = () => window.dispatchEvent(new Event('heravel:cookie-settings'))
