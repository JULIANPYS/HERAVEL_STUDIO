// One small data layer for every editable table.
// Production: Supabase (RLS lets the public read published rows; admins read and write all).
// Preview build: a demo copy in sessionStorage, so the admin can be tried without a database.
// No database configured or a failed request: the built-in content in defaults.ts.
import { supabase } from '../supabase'
import { defaults, defaultSettings } from './defaults'
import type { Row, Settings, Tables, TableName } from './types'

export const DEMO = import.meta.env.VITE_PREVIEW === '1'
const today = () => new Date().toISOString().slice(0, 10)

/** Tables ordered by publication date instead of manual order. */
const byDate: Partial<Record<TableName, string>> = { blog_posts: 'published_at', contact_messages: 'created_at' }

function sortRows<T extends Row>(table: TableName, rows: T[]): T[] {
  const col = byDate[table]
  return [...rows].sort((a, b) => col
    ? String(b[col] ?? '').localeCompare(String(a[col] ?? ''))
    : (a.sort_order ?? 0) - (b.sort_order ?? 0))
}
/** Columns the public may read, where the table hides some (gallery_photos, migration 0005). */
const publicCols: Partial<Record<TableName, string>> = {
  gallery_photos: 'id,image_path,thumb_path,poster_path,media_type,category,caption_en,caption_es,width,height,duration_s,is_published,sort_order,updated_at',
}

const isPublic = (table: TableName, r: Row) =>
  table === 'contact_messages' ? false
    : r.is_published !== false && (table !== 'blog_posts' || String(r.published_at ?? '') <= today())

// ---------- demo storage ----------
const demoKey = (t: string) => `heravel-demo-${t}`
function demoRead<T>(t: string, fallback: T): T {
  try { const s = sessionStorage.getItem(demoKey(t)); return s ? JSON.parse(s) as T : structuredClone(fallback) } catch { return structuredClone(fallback) }
}
function demoWrite(t: string, v: unknown) {
  try { sessionStorage.setItem(demoKey(t), JSON.stringify(v)) } catch { throw new Error('quota') }
}

// ---------- change notifications (public pages refresh after an admin save) ----------
const listeners = new Set<() => void>()
export const onContentChange = (fn: () => void) => { listeners.add(fn); return () => { listeners.delete(fn) } }
const cache = new Map<string, unknown>()
function changed() { cache.clear(); listeners.forEach((fn) => fn()) }

// ---------- public reads ----------
export function cachedPublic<K extends TableName>(table: K): Tables[K][] | undefined {
  return cache.get(table) as Tables[K][] | undefined
}
/** Built-in rows to show while loading when there is no database at all. */
export function fallbackPublic<K extends TableName>(table: K): Tables[K][] {
  return sortRows(table, (defaults[table] as Tables[K][]).filter((r) => isPublic(table, r)))
}

export async function fetchPublic<K extends TableName>(table: K): Promise<Tables[K][]> {
  const hit = cache.get(table); if (hit) return hit as Tables[K][]
  let rows: Tables[K][]
  if (DEMO) rows = sortRows(table, demoRead(table, defaults[table] as Tables[K][]).filter((r) => isPublic(table, r)))
  else if (!supabase) rows = fallbackPublic(table)
  else {
    let q = supabase.from(table).select(publicCols[table] ?? '*').eq('is_published', true)
    q = byDate[table] ? q.order(byDate[table]!, { ascending: false }) : q.order('sort_order')
    const { data, error } = await q
    if (error) { console.warn(`${table}: using built-in content`, error.message); rows = fallbackPublic(table) }
    else rows = data as Tables[K][]
  }
  cache.set(table, rows)
  return rows
}

export async function fetchSettings(): Promise<Settings> {
  const hit = cache.get('settings'); if (hit) return hit as Settings
  let s = defaultSettings
  if (DEMO) s = { ...defaultSettings, ...demoRead<Partial<Settings>>('settings', {}) }
  else if (supabase) {
    const { data, error } = await supabase.from('site_settings').select('data').eq('id', 1).maybeSingle()
    if (error) console.warn('settings: using defaults', error.message)
    else if (data?.data) s = { ...defaultSettings, ...pickStrings(data.data) }
  }
  cache.set('settings', s)
  return s
}
const pickStrings = (o: Record<string, unknown>) => Object.fromEntries(Object.entries(o).filter(([, v]) => typeof v === 'string')) as Partial<Settings>
export const cachedSettings = () => cache.get('settings') as Settings | undefined

// ---------- admin ----------
export async function adminList<K extends TableName>(table: K): Promise<Tables[K][]> {
  if (DEMO) return sortRows(table, demoRead(table, defaults[table] as Tables[K][]))
  let q = supabase!.from(table).select('*')
  q = byDate[table] ? q.order(byDate[table]!, { ascending: false }) : q.order('sort_order')
  const { data, error } = await q
  if (error) throw error
  return data as Tables[K][]
}

/** Insert (no id or a new local id) or update a row; returns the stored row. */
export async function adminSave<K extends TableName>(table: K, row: Partial<Tables[K]>): Promise<Tables[K]> {
  const clean = Object.fromEntries(Object.entries(row).filter(([k]) => !['created_at', 'updated_at', 'sample'].includes(k)))
  if (DEMO) {
    const all = demoRead(table, defaults[table] as Tables[K][])
    const stamped = { ...clean, id: (row.id as string) || crypto.randomUUID(), updated_at: new Date().toISOString() } as Tables[K]
    const i = all.findIndex((r) => r.id === stamped.id)
    if (i >= 0) all[i] = { ...all[i], ...stamped }; else all.push({ ...stamped, created_at: new Date().toISOString() } as Tables[K])
    demoWrite(table, all); changed()
    return i >= 0 ? all[i] : all[all.length - 1]
  }
  const isNew = !row.id
  if (isNew) delete (clean as Record<string, unknown>).id
  const { data, error } = isNew
    ? await supabase!.from(table).insert(clean).select('*').single()
    : await supabase!.from(table).update(clean).eq('id', row.id as string).select('*').single()
  if (error) throw error
  changed()
  return data as Tables[K]
}

export async function adminDelete(table: TableName, id: string) {
  if (DEMO) {
    demoWrite(table, demoRead<Row[]>(table, defaults[table] as Row[]).filter((r) => r.id !== id)); changed(); return
  }
  const { error } = await supabase!.from(table).delete().eq('id', id)
  if (error) throw error
  changed()
}

/** Saves a new manual order (ids from first to last). */
export async function adminReorder(table: TableName, ids: string[]) {
  if (DEMO) {
    const all = demoRead<Row[]>(table, defaults[table] as Row[])
    ids.forEach((id, i) => { const r = all.find((x) => x.id === id); if (r) r.sort_order = (i + 1) * 10 })
    demoWrite(table, all); changed(); return
  }
  const results = await Promise.all(ids.map((id, i) => supabase!.from(table).update({ sort_order: (i + 1) * 10 }).eq('id', id)))
  const err = results.find((r) => r.error)?.error
  if (err) throw err
  changed()
}

export async function adminLoadSettings(): Promise<Settings> {
  if (DEMO) return { ...defaultSettings, ...demoRead<Partial<Settings>>('settings', {}) }
  const { data, error } = await supabase!.from('site_settings').select('data').eq('id', 1).maybeSingle()
  if (error) throw error
  return { ...defaultSettings, ...pickStrings(data?.data ?? {}) }
}
export async function adminSaveSettings(s: Settings) {
  if (DEMO) { demoWrite('settings', s); changed(); return }
  const { error } = await supabase!.from('site_settings').upsert({ id: 1, data: s })
  if (error) throw error
  changed()
}
