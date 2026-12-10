// Built-in content: what the site shows when the database cannot be reached,
// and the starting data of the preview's demo admin. Same text as the seeds in 0003/0004.
import en from '../i18n/en.json'
import es from '../i18n/es.json'
import { services } from '../services'
import { gallery } from '../data/gallery'
import { testimonials } from '../data/testimonials'
import { en as legalEn } from '../legal/en'
import { es as legalEs } from '../legal/es'
import { legalKeys } from '../legal/types'
import { company } from '../legal/company'
import { SHOW_SAMPLES } from '../sample'
import { seedFaqs, seedPosts } from './seed'
import { legalToText } from './legalText'
import type { FaqRow, LegalRow, MediaCategory, MessageRow, PhotoRow, PostRow, ServiceRow, Settings, Tables, TableName, TestimonialRow } from './types'

const slugOf: Record<string, string> = { babyshowers: 'baby-showers' }
type SvcKey = keyof typeof en.services.items

const serviceRows: ServiceRow[] = services.map((s, i) => ({
  id: `svc-${s.key}`, slug: slugOf[s.key] ?? s.key, contact_type: s.type,
  title_en: en.services.items[s.key as SvcKey].title, title_es: es.services.items[s.key as SvcKey].title,
  summary_en: en.services.items[s.key as SvcKey].text, summary_es: es.services.items[s.key as SvcKey].text,
  includes_en: en.servicesPage.items[s.key as SvcKey], includes_es: es.servicesPage.items[s.key as SvcKey],
  image_path: s.img, is_published: true, sort_order: (i + 1) * 10,
}))

type GalKey = keyof typeof en.gallery.items
const catOf: Record<string, MediaCategory> = { anniversary: 'anniversary', quince: 'quinceanera', babyshower: 'babyshower', kids: 'kids', stationery: 'invitation' }
const photoRows: PhotoRow[] = gallery.map((p, i) => ({
  id: `ph-${p.key}`, image_path: p.src, width: p.w, height: p.h,
  caption_en: en.gallery.items[p.key as GalKey], caption_es: es.gallery.items[p.key as GalKey],
  media_type: 'image', category: catOf[p.key] ?? 'wedding', is_published: true, sort_order: (i + 1) * 10,
}))

// Sample testimonials exist only in development and preview, never as production fallback.
const testimonialRows: TestimonialRow[] = SHOW_SAMPLES ? testimonials.map((x, i) => ({
  id: `tm-${i}`, author: x.name, event_label_en: x.event.en, event_label_es: x.event.es,
  quote_en: x.quote.en, quote_es: x.quote.es, is_published: true, sort_order: (i + 1) * 10, sample: true,
})) : []

const faqRows: FaqRow[] = seedFaqs.map((f, i) => ({
  id: `faq-${i}`, question_en: f.q_en, question_es: f.q_es, answer_en: f.a_en, answer_es: f.a_es, is_published: true, sort_order: (i + 1) * 10,
}))

// Sample posts: visible in preview so the blog can be tried; in production they start as drafts in the database.
const postRows: PostRow[] = SHOW_SAMPLES ? seedPosts.map((p, i) => ({ id: `post-${i}`, ...p, is_published: true, sort_order: 0 })) : []

const legalRows: LegalRow[] = legalKeys.map((k, i) => ({
  id: `legal-${k}`, key: k, title_en: legalEn[k].title, title_es: legalEs[k].title,
  body_en: legalToText(legalEn[k]), body_es: legalToText(legalEs[k]),
  effective_date: company.effectiveDate, is_published: true, sort_order: (i + 1) * 10,
}))

// Demo inbox (preview only)
const ago = (h: number) => new Date(Date.now() - h * 3600e3).toISOString()
const demoMessages: MessageRow[] = SHOW_SAMPLES ? [
  { id: 'msg-1', full_name: 'Sofía Martínez', email: 'sofia@example.com', phone: '+1 954 555 0142', event_type: 'wedding', locale: 'es', status: 'new', source: 'quote', created_at: ago(3), admin_notes: null,
    message: 'Nos casamos en abril de 2027 y nos encantaría una boda en jardín, íntima y elegante.',
    details: { low: 14200, high: 17400, currency: 'USD', service: 'full', style: 'luxury', guests: '120', month: 4, date: 'April 2027' } },
  { id: 'msg-2', full_name: 'Michael Brooks', email: 'michael@example.com', phone: null, event_type: '50th_anniversary', locale: 'en', status: 'new', source: 'contact', created_at: ago(26), admin_notes: null,
    message: 'We would like to surprise my parents for their 50th anniversary next summer. Around 60 guests at home.', details: { date: 'July 2027', guests: '60' } },
  { id: 'msg-3', full_name: 'Daniela Ruiz', email: 'daniela@example.com', phone: '+1 305 555 0188', event_type: 'quinceanera', locale: 'es', status: 'replied', source: 'contact', created_at: ago(80), admin_notes: 'Llamada agendada para el jueves.',
    message: 'Quiero información para la fiesta de quince de mi hija en octubre.', details: { date: 'Octubre 2027', guests: '150' } },
] : []

export const defaults: { [K in TableName]: Tables[K][] } = {
  site_services: serviceRows,
  testimonials: testimonialRows,
  gallery_photos: photoRows,
  blog_posts: postRows,
  faqs: faqRows,
  legal_pages: legalRows,
  contact_messages: demoMessages,
}

export const defaultSettings: Settings = {
  email: company.email, phone: company.phone, whatsapp: '', instagram: '', facebook: '', tiktok: '',
  legalName: company.legalName, address: company.address, city: 'Florida, USA', website: company.website,
  heroTitle_en: '', heroTitle_es: '', heroLead_en: '', heroLead_es: '',
}
