// Row shapes of the content tables (migrations 0003 and 0004).
export type Lang = 'en' | 'es'
export type Row = { id: string; sort_order?: number; is_published?: boolean; updated_at?: string; [k: string]: unknown }

export type ServiceRow = Row & {
  slug: string; contact_type: string
  title_en: string; title_es: string; summary_en: string; summary_es: string
  includes_en: string[]; includes_es: string[]; image_path: string
}
export type TestimonialRow = Row & { author: string; event_label_en: string; event_label_es: string; quote_en: string; quote_es: string; sample?: boolean }
export type PhotoRow = Row & { image_path: string; caption_en: string; caption_es: string; width: number; height: number }
export type PostRow = Row & {
  slug: string; title_en: string; title_es: string; excerpt_en: string; excerpt_es: string
  body_en: string; body_es: string; cover_path: string; published_at: string
}
export type FaqRow = Row & { question_en: string; question_es: string; answer_en: string; answer_es: string }
export type LegalRow = Row & { key: string; title_en: string; title_es: string; body_en: string; body_es: string; effective_date: string }
export type MessageRow = Row & {
  full_name: string; email: string; phone: string | null; event_type: string | null; message: string
  locale: string; status: 'new' | 'read' | 'replied' | 'archived'; source: 'contact' | 'quote'
  details: Record<string, unknown> | null; admin_notes: string | null; created_at: string
}

export type Settings = {
  email: string; phone: string; whatsapp: string; instagram: string; facebook: string; tiktok: string
  legalName: string; address: string; city: string; website: string
  heroTitle_en: string; heroTitle_es: string; heroLead_en: string; heroLead_es: string
}

export type Tables = {
  site_services: ServiceRow
  testimonials: TestimonialRow
  gallery_photos: PhotoRow
  blog_posts: PostRow
  faqs: FaqRow
  legal_pages: LegalRow
  contact_messages: MessageRow
}
export type TableName = keyof Tables

/** Pick the column for the current language, falling back to the other one when empty. */
export const tr = (r: Record<string, unknown>, base: string, lang: Lang): string => {
  const a = r[`${base}_${lang}`]; const b = r[`${base}_${lang === 'es' ? 'en' : 'es'}`]
  return (typeof a === 'string' && a.trim() ? a : typeof b === 'string' ? b : '') as string
}
export const trList = (r: Record<string, unknown>, base: string, lang: Lang): string[] => {
  const a = r[`${base}_${lang}`] as string[] | undefined; const b = r[`${base}_${lang === 'es' ? 'en' : 'es'}`] as string[] | undefined
  return a?.length ? a : b ?? []
}
