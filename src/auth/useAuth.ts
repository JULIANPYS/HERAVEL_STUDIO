// Who is signed in, and where they belong: the Héravel team goes to /admin, clients to /portal.
// Client accounts are created by the admin (no public sign-up); see README "Portal de clientes".
// Preview build: a demo client lives in sessionStorage so the portal can be tried without a database.
import { useEffect, useState } from 'react'
import type { Session } from '@supabase/supabase-js'
import { supabase } from '../supabase'
import { DEMO } from '../content/store'

export type Role = 'loading' | 'none' | 'admin' | 'client'
export type Auth = { role: Role; session: Session | null; email: string; demo: boolean }

const DEMO_KEY = 'heravel-demo-role'
const roleCache = new Map<string, Promise<Role>>()
const subs = new Set<() => void>()
const notify = () => subs.forEach((fn) => fn())

/** Asks the database once per account whether it is an admin. */
export function roleFor(session: Session | null): Promise<Role> {
  if (!session || !supabase) return Promise.resolve('none')
  const id = session.user.id
  if (!roleCache.has(id)) {
    roleCache.set(id, Promise.resolve(supabase.rpc('is_admin')).then(({ data, error }) => (!error && data === true ? 'admin' : 'client'), () => 'client'))
  }
  return roleCache.get(id)!
}

export const homeFor = (role: Role) => (role === 'admin' ? '/admin' : '/portal')

export function demoSignIn(role: 'client' | 'admin' = 'client') { sessionStorage.setItem(DEMO_KEY, role); notify() }

export async function signOut() {
  if (DEMO) { sessionStorage.removeItem(DEMO_KEY); notify(); return }
  roleCache.clear()
  await supabase?.auth.signOut()
}

export function useAuth(): Auth {
  const [session, setSession] = useState<Session | null>(null)
  const [role, setRole] = useState<Role>('loading')
  const [, bump] = useState(0)

  useEffect(() => {
    const on = () => bump((n) => n + 1)
    subs.add(on)
    return () => { subs.delete(on) }
  }, [])

  useEffect(() => {
    if (DEMO || !supabase) { setRole('none'); return }
    let alive = true
    const apply = (s: Session | null) => {
      setSession(s)
      roleFor(s).then((r) => alive && setRole(r))
    }
    supabase.auth.getSession().then(({ data }) => apply(data.session))
    const { data: sub } = supabase.auth.onAuthStateChange((_e, s) => apply(s))
    return () => { alive = false; sub.subscription.unsubscribe() }
  }, [])

  if (DEMO) {
    const r = sessionStorage.getItem(DEMO_KEY)
    const demoRole: Role = r === 'admin' || r === 'client' ? r : 'none'
    return { role: demoRole, session: null, email: demoRole === 'none' ? '' : 'demo@heravel.studio', demo: true }
  }
  return { role, session, email: session?.user.email ?? '', demo: false }
}

/** Keeps private pages (login, portal) out of search engines. */
export function useNoIndex() {
  useEffect(() => {
    const meta = document.createElement('meta'); meta.name = 'robots'; meta.content = 'noindex, nofollow'
    document.head.appendChild(meta)
    return () => meta.remove()
  }, [])
}
