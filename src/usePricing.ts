import { useEffect, useState } from 'react'
import { supabase } from './supabase'
import { defaultPricing, normalize, type PricingConfig } from './data/pricing'

const DEMO_KEY = 'heravel-demo-pricing' // preview only: lets the demo admin show its edits in the calculator

let cache: PricingConfig | null = null

export function readDemoPricing(): PricingConfig | null {
  if (import.meta.env.VITE_PREVIEW !== '1') return null
  try { const s = sessionStorage.getItem(DEMO_KEY); return s ? normalize(JSON.parse(s)) : null } catch { return null }
}
export function writeDemoPricing(p: PricingConfig) {
  try { sessionStorage.setItem(DEMO_KEY, JSON.stringify(p)) } catch { /* ignore */ }
}

export async function fetchPricing(): Promise<PricingConfig> {
  const demo = readDemoPricing()
  if (demo) return demo
  if (!supabase) return defaultPricing
  const { data, error } = await supabase.from('quote_pricing').select('config').eq('id', 1).maybeSingle()
  if (error || !data) { if (error) console.warn('pricing fallback', error.message); return defaultPricing }
  return normalize(data.config)
}

/** Prices for the calculator: defaults immediately, then the stored ones. */
export function usePricing() {
  const [p, setP] = useState<PricingConfig>(cache ?? readDemoPricing() ?? defaultPricing)
  const [loading, setLoading] = useState(!cache)
  useEffect(() => {
    let alive = true
    fetchPricing().then((r) => { cache = r; if (alive) { setP(r); setLoading(false) } })
    return () => { alive = false }
  }, [])
  return { pricing: p, loading }
}
export const clearPricingCache = () => { cache = null }
