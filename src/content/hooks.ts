import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { supabase } from '../supabase'
import { cachedPublic, cachedSettings, DEMO, fallbackPublic, fetchPublic, fetchSettings, onContentChange } from './store'
import { defaultSettings } from './defaults'
import type { Lang, Settings, Tables, TableName } from './types'

/** Published rows of a table. With a database, starts empty while loading (no flash of built-in content). */
export function usePublic<K extends TableName>(table: K) {
  const initial = cachedPublic(table) ?? (supabase && !DEMO ? null : fallbackPublic(table))
  const [rows, setRows] = useState<Tables[K][] | null>(initial)
  useEffect(() => {
    let alive = true
    const load = () => fetchPublic(table).then((r) => { if (alive) setRows(r) })
    load()
    const off = onContentChange(load)
    return () => { alive = false; off() }
  }, [table])
  return { rows: rows ?? [], loading: rows === null }
}

export function useSettings(): Settings {
  const [s, setS] = useState<Settings>(cachedSettings() ?? defaultSettings)
  useEffect(() => {
    let alive = true
    const load = () => fetchSettings().then((r) => { if (alive) setS(r) })
    load()
    const off = onContentChange(load)
    return () => { alive = false; off() }
  }, [])
  return s
}

export function useLang(): Lang {
  const { i18n } = useTranslation()
  return i18n.resolvedLanguage === 'es' ? 'es' : 'en'
}
