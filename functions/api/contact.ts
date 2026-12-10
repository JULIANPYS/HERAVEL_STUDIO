/**
 * Cloudflare Pages Function: POST /api/contact
 *
 * 1. Validates the form and drops obvious spam (honeypot field + minimum fill time).
 * 2. Saves the message in Supabase (table public.contact_messages) when SUPABASE_URL is set.
 * 3. Emails it to CONTACT_TO_EMAIL through Resend, with Reply-To set to the visitor.
 *
 * Environment variables (Cloudflare Pages > Settings > Variables and Secrets):
 *   RESEND_API_KEY      required  Resend API key (secret)
 *   CONTACT_TO_EMAIL    required  inbox that receives the enquiries (your Gmail)
 *   CONTACT_FROM_EMAIL  optional  sender; default "Héravel Web <onboarding@resend.dev>"
 *   SUPABASE_URL        optional  https://xxxx.supabase.co
 *   SUPABASE_ANON_KEY   optional  public anon key (RLS only allows INSERT into contact_messages)
 *   SEND_CLIENT_COPY    optional  "1" to also email the visitor a copy of their estimate.
 *                                 Needs a domain verified in Resend and CONTACT_FROM_EMAIL on that domain.
 */

interface Env {
  RESEND_API_KEY?: string
  CONTACT_TO_EMAIL?: string
  CONTACT_FROM_EMAIL?: string
  SUPABASE_URL?: string
  SUPABASE_ANON_KEY?: string
  SEND_CLIENT_COPY?: string
}
type Ctx = { request: Request; env: Env }

const TYPES: Record<string, { db: string; en: string; es: string }> = {
  wedding: { db: 'wedding', en: 'Wedding', es: 'Boda' },
  anniversary: { db: '50th_anniversary', en: 'Golden anniversary', es: 'Bodas de oro' },
  quinceanera: { db: 'quinceanera', en: 'Quinceañera', es: 'Quinceañera' },
  babyshower: { db: 'baby_shower', en: 'Baby shower', es: 'Baby shower' },
  kids: { db: 'kids_birthday', en: "Children's birthday", es: 'Cumpleaños infantil' },
  other: { db: 'custom', en: 'Something else', es: 'Otro' },
}

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' } })

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!)
const str = (v: unknown, max: number) => (typeof v === 'string' ? v.trim().slice(0, max) : '')
const num = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) ? Math.round(v) : null)

export const onRequestPost = async ({ request, env }: Ctx): Promise<Response> => {
  // Same-origin only
  const origin = request.headers.get('origin')
  if (origin && new URL(origin).host !== new URL(request.url).host) return json({ ok: false, error: 'origin' }, 403)

  let body: Record<string, unknown>
  try { body = await request.json() } catch { return json({ ok: false, error: 'bad_json' }, 400) }

  // Anti-spam: hidden field must stay empty, and a human needs more than 3 s to fill the form.
  const elapsed = Date.now() - Number(body.startedAt ?? 0)
  if (str(body.website, 200) || !Number.isFinite(elapsed) || elapsed < 3000) return json({ ok: true }) // pretend success to bots

  const name = str(body.name, 120)
  const email = str(body.email, 254)
  const phone = str(body.phone, 32)
  const typeKey = str(body.type, 20)
  const date = str(body.date, 60)
  const guests = str(body.guests, 6)
  const message = str(body.message, 4000)
  const locale = body.locale === 'es' ? 'es' : 'en'
  const consent = body.consent === true
  const isQuote = body.source === 'quote'
  const est = (isQuote && typeof body.estimate === 'object' && body.estimate) ? body.estimate as Record<string, unknown> : null
  const estText = est ? str(est.summary, 1000) : ''
  const money = (n: unknown) => typeof n === 'number' && Number.isFinite(n) ? `$${Math.round(n).toLocaleString('en-US')}` : '—'

  const errors: string[] = []
  if (name.length < 2) errors.push('name')
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) errors.push('email')
  if (!TYPES[typeKey]) errors.push('type')
  if (message.length < 5) errors.push('message')
  if (!consent) errors.push('consent')
  if (errors.length) return json({ ok: false, error: 'validation', fields: errors }, 422)

  const type = TYPES[typeKey]
  const extra = [date && `Date: ${date}`, guests && `Guests: ${guests}`].filter(Boolean).join('\n')

  // 1) Save to Supabase (optional)
  if (env.SUPABASE_URL && env.SUPABASE_ANON_KEY) {
    const r = await fetch(`${env.SUPABASE_URL}/rest/v1/contact_messages`, {
      method: 'POST',
      headers: {
        apikey: env.SUPABASE_ANON_KEY,
        authorization: `Bearer ${env.SUPABASE_ANON_KEY}`,
        'content-type': 'application/json',
        prefer: 'return=minimal',
        'cf-connecting-ip': request.headers.get('cf-connecting-ip') ?? '',
      },
      body: JSON.stringify({
        full_name: name, email, phone: phone || null, event_type: type.db,
        message: extra ? `${message}\n\n${extra}` : message, locale, privacy_consent: true,
        // 0003/0004: lets /admin filter quotes and show the estimate
        source: isQuote ? 'quote' : 'contact',
        details: {
          date: date || null, guests: guests || null,
          ...(est ? { low: num(est.low), high: num(est.high), currency: str(est.currency, 3), service: str(est.service, 20), style: str(est.style, 20), month: num(est.month), summary: estText } : {}),
        },
      }),
    })
    if (!r.ok) console.error('supabase insert failed', r.status, await r.text())
  }

  // 2) Email
  if (!env.RESEND_API_KEY || !env.CONTACT_TO_EMAIL) {
    console.error('missing RESEND_API_KEY or CONTACT_TO_EMAIL')
    return json({ ok: false, error: 'not_configured' }, 503)
  }
  const rows: [string, string][] = [
    ['Nombre', name], ['Correo', email], ['Teléfono', phone || '—'], ['Evento', type.es],
    ['Fecha aproximada', date || '—'], ['Invitados', guests || '—'], ['Idioma', locale.toUpperCase()],
    ...(est ? [['Presupuesto estimado', `${money(est.low)} – ${money(est.high)}`] as [string, string]] : []),
  ]
  const html = `<div style="font-family:Georgia,serif;color:#1F2421;max-width:560px">
<h2 style="font-weight:500;margin:0 0 12px">${isQuote ? 'Nueva solicitud de presupuesto' : 'Nueva solicitud desde la web'}</h2>
<table style="border-collapse:collapse;font-family:Arial,sans-serif;font-size:14px">${rows
    .map(([k, v]) => `<tr><td style="padding:6px 16px 6px 0;color:#566A5D">${k}</td><td style="padding:6px 0">${esc(v)}</td></tr>`)
    .join('')}</table>
<p style="font-family:Arial,sans-serif;font-size:14px;white-space:pre-wrap;border-top:1px solid #C5A059;padding-top:12px;margin-top:16px">${esc(message)}</p>
<p style="font-family:Arial,sans-serif;font-size:12px;color:#888">Responde a este correo para escribirle directamente a ${esc(name)}.</p></div>`

  const r = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { authorization: `Bearer ${env.RESEND_API_KEY}`, 'content-type': 'application/json' },
    body: JSON.stringify({
      from: env.CONTACT_FROM_EMAIL || 'Héravel Web <onboarding@resend.dev>',
      to: [env.CONTACT_TO_EMAIL],
      reply_to: email,
      subject: `${isQuote ? 'Presupuesto' : 'Nueva solicitud'}: ${type.es} · ${name}`,
      html,
      text: rows.map(([k, v]) => `${k}: ${v}`).join('\n') + `\n\n${message}`,
    }),
  })
  if (!r.ok) {
    console.error('resend failed', r.status, await r.text())
    return json({ ok: false, error: 'send_failed' }, 502)
  }

  // 3) Optional copy of the estimate to the visitor (requires a verified sending domain)
  if (est && env.SEND_CLIENT_COPY === '1' && env.CONTACT_FROM_EMAIL) {
    const es = locale === 'es'
    const hello = es ? `Hola ${esc(name)}, gracias por usar nuestro cotizador.` : `Hi ${esc(name)}, thank you for using our estimate calculator.`
    const note = es
      ? 'Es un rango aproximado de nuestros honorarios de planificación. Te responderemos pronto con una propuesta personal.'
      : 'This is an approximate range for our planning fee. We will reply soon with a personal proposal.'
    const c = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { authorization: `Bearer ${env.RESEND_API_KEY}`, 'content-type': 'application/json' },
      body: JSON.stringify({
        from: env.CONTACT_FROM_EMAIL, to: [email], reply_to: env.CONTACT_TO_EMAIL,
        subject: es ? 'Tu presupuesto estimado · Héravel Event Studio' : 'Your estimate · Héravel Event Studio',
        html: `<div style="font-family:Georgia,serif;color:#1F2421;max-width:560px"><p>${hello}</p>
<p style="font-size:30px;margin:16px 0">${money(est.low)} – ${money(est.high)}</p>
<pre style="font-family:Arial,sans-serif;font-size:14px;white-space:pre-wrap">${esc(estText)}</pre>
<p style="font-family:Arial,sans-serif;font-size:13px;color:#666">${note}</p></div>`,
      }),
    })
    if (!c.ok) console.error('client copy failed', c.status, await c.text())
  }
  return json({ ok: true })
}

export const onRequest = async ({ request }: Ctx) =>
  request.method === 'POST' ? json({ ok: false }, 500) : new Response(null, { status: 405, headers: { allow: 'POST' } })
