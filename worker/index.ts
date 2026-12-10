/**
 * Cloudflare Worker (Workers + static assets).
 * - /api/contact → the contact/quote handler in functions/api/contact.ts
 * - /api/admin/invite → client invitations for the portal (functions/api/invite.ts, admin only)
 * - everything else → files from dist/; unknown paths fall back to index.html
 *   (not_found_handling: "single-page-application" in wrangler.jsonc), so /services, /blog/... work on reload.
 * Variables: see the header of functions/api/contact.ts.
 */
import { onRequest, onRequestPost } from '../functions/api/contact'
import { onRequest as inviteOther, onRequestPost as invitePost } from '../functions/api/invite'

type Env = Parameters<typeof onRequestPost>[0]['env'] & Parameters<typeof invitePost>[0]['env'] & { ASSETS: { fetch: (r: Request) => Promise<Response> } }

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const { pathname } = new URL(request.url)
    if (pathname === '/api/contact' || pathname === '/api/contact/') {
      return request.method === 'POST' ? onRequestPost({ request, env }) : onRequest({ request, env })
    }
    if (pathname === '/api/admin/invite') {
      return request.method === 'POST' ? invitePost({ request, env }) : inviteOther()
    }
    return env.ASSETS.fetch(request)
  },
}
