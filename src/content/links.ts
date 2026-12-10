import type { Settings } from './types'

const handle = (v: string) => v.trim().replace(/^@/, '')
const url = (v: string, base: string) => (/^https?:\/\//.test(v.trim()) ? v.trim() : `${base}${handle(v)}`)

/** Contact and social links built from "Datos del sitio"; empty fields are left out. */
export function contactLinks(s: Settings) {
  const digits = s.whatsapp.replace(/\D/g, '')
  return [
    s.email && { key: 'email', label: s.email, href: `mailto:${s.email}` },
    s.phone && { key: 'phone', label: s.phone, href: `tel:${s.phone.replace(/[^\d+]/g, '')}` },
    digits && { key: 'whatsapp', label: 'WhatsApp', href: `https://wa.me/${digits}`, external: true },
  ].filter(Boolean) as { key: string; label: string; href: string; external?: boolean }[]
}
export function socialLinks(s: Settings) {
  return [
    s.instagram && { key: 'instagram', label: 'Instagram', href: url(s.instagram, 'https://instagram.com/') },
    s.facebook && { key: 'facebook', label: 'Facebook', href: url(s.facebook, 'https://facebook.com/') },
    s.tiktok && { key: 'tiktok', label: 'TikTok', href: url(s.tiktok, 'https://www.tiktok.com/@') },
  ].filter(Boolean) as { key: string; label: string; href: string }[]
}
