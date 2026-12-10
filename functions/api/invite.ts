/**
 * POST /api/admin/invite — creates a client's account and returns a one-time link to enter the portal.
 * Only the Héravel admin can call it (checked with the admin's own session token).
 *
 *  1. Verifies the caller: valid Supabase session + profiles.role = 'admin'.
 *  2. New email  → Supabase "invite" link (the client chooses a password at /portal/password).
 *     Known email → a one-time sign-in link to /portal.
 *  3. Emails the link through Resend when SEND_CLIENT_COPY=1 (needs a domain verified in Resend);
 *     the link is always returned too, so the admin can send it by WhatsApp.
 * The browser then calls rpc admin_link_client (migration 0006) to give the account access to the event.
 *
 * Environment (Cloudflare > Workers > heraveleventstudio > Settings > Variables and Secrets):
 *   SUPABASE_URL         required  https://xxxx.supabase.co
 *   SUPABASE_SECRET_KEY  required  sb_secret_... — type "Secret", NEVER in code or in git
 *   RESEND_API_KEY, CONTACT_FROM_EMAIL, SEND_CLIENT_COPY  optional, for the email (see contact.ts)
 */
import { createClient } from '@supabase/supabase-js'

interface Env {
  SUPABASE_URL?: string
  SUPABASE_SECRET_KEY?: string
  RESEND_API_KEY?: string
  CONTACT_FROM_EMAIL?: string
  SEND_CLIENT_COPY?: string
}
type Ctx = { request: Request; env: Env }

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' } })
const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!)
const str = (v: unknown, max: number) => (typeof v === 'string' ? v.trim().slice(0, max) : '')

export const onRequestPost = async ({ request, env }: Ctx): Promise<Response> => {
  const url = new URL(request.url)
  const origin = request.headers.get('origin')
  if (origin && new URL(origin).host !== url.host) return json({ ok: false, error: 'origin' }, 403)
  if (!env.SUPABASE_URL || !env.SUPABASE_SECRET_KEY) return json({ ok: false, error: 'not_configured' }, 501)

  const token = (request.headers.get('authorization') ?? '').replace(/^Bearer\s+/i, '')
  if (!token) return json({ ok: false, error: 'auth' }, 401)

  let body: Record<string, unknown>
  try { body = await request.json() } catch { return json({ ok: false, error: 'bad_json' }, 400) }
  const email = str(body.email, 254).toLowerCase()
  const fullName = str(body.fullName, 120)
  const locale = body.locale === 'es' ? 'es' : 'en'
  const eventTitle = str(body.eventTitle, 160)
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) return json({ ok: false, error: 'email' }, 422)

  const sb = createClient(env.SUPABASE_URL, env.SUPABASE_SECRET_KEY, { auth: { persistSession: false, autoRefreshToken: false } })

  // 1. Only admins
  const { data: who, error: whoErr } = await sb.auth.getUser(token)
  if (whoErr || !who.user) return json({ ok: false, error: 'auth' }, 401)
  const { data: prof } = await sb.from('profiles').select('role').eq('id', who.user.id).maybeSingle()
  if (prof?.role !== 'admin') return json({ ok: false, error: 'forbidden' }, 403)

  // 2. Invitation link, or a sign-in link when the account already exists
  const base = `${url.protocol}//${url.host}`
  let existing = false
  let res = await sb.auth.admin.generateLink({ type: 'invite', email, options: { data: { full_name: fullName, locale }, redirectTo: `${base}/portal/password` } })
  if (res.error && (res.error.code === 'email_exists' || res.error.status === 422)) {
    existing = true
    res = await sb.auth.admin.generateLink({ type: 'magiclink', email, options: { redirectTo: `${base}/portal` } })
  }
  if (res.error || !res.data.properties?.action_link) return json({ ok: false, error: 'link', detail: res.error?.message }, 502)
  const link = res.data.properties.action_link

  // 3. Optional email
  let emailed = false
  if (env.SEND_CLIENT_COPY === '1' && env.RESEND_API_KEY && env.CONTACT_FROM_EMAIL) {
    const es = locale === 'es'
    const hi = fullName ? (es ? `Hola ${esc(fullName)},` : `Hello ${esc(fullName)},`) : (es ? 'Hola,' : 'Hello,')
    const lead = existing
      ? (es ? 'Ya puedes entrar a tu portal de Héravel con este enlace:' : 'You can now enter your Héravel portal with this link:')
      : (es ? `Te damos la bienvenida a tu portal de Héravel${eventTitle ? ` para <b>${esc(eventTitle)}</b>` : ''}. Allí podrás cargar tus invitados, el cronograma y la música. Crea tu contraseña aquí:` : `Welcome to your Héravel portal${eventTitle ? ` for <b>${esc(eventTitle)}</b>` : ''}. There you can add your guests, timeline and music. Create your password here:`)
    const cta = existing ? (es ? 'Entrar al portal' : 'Enter the portal') : (es ? 'Crear mi contraseña' : 'Create my password')
    const note = es ? 'El enlace es personal y vence en 24 horas. Si vence, usa “¿Olvidaste tu contraseña?” en la página de ingreso.' : 'This link is personal and expires in 24 hours. If it expires, use “Forgot password?” on the sign-in page.'
    const html = `<div style="font-family:Georgia,serif;background:#FAF8F5;padding:32px;color:#1F2421">
      <p style="font-size:28px;color:#8A6A2E;margin:0">Héravel</p><p style="font-size:16px">${hi}</p><p style="font-size:16px;line-height:1.6">${lead}</p>
      <p style="margin:28px 0"><a href="${esc(link)}" style="background:#1F2421;color:#FAF8F5;padding:14px 26px;border-radius:999px;text-decoration:none;font-family:Arial,sans-serif;font-size:15px">${cta}</a></p>
      <p style="font-size:13px;color:#555">${note}</p></div>`
    const r = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { authorization: `Bearer ${env.RESEND_API_KEY}`, 'content-type': 'application/json' },
      body: JSON.stringify({ from: env.CONTACT_FROM_EMAIL, to: [email], subject: es ? 'Tu portal Héravel' : 'Your Héravel portal', html }),
    }).catch(() => null)
    emailed = !!r?.ok
  }

  return json({ ok: true, link, existing, emailed })
}

export const onRequest = async (): Promise<Response> => json({ ok: false, error: 'method' }, 405)
