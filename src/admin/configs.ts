import type { CrudConfig } from './CrudTab'
import type { Row } from '../content/types'

const s = (r: Row, k: string) => String(r[`${k}_es`] || r[`${k}_en`] || '')
const today = () => new Date().toISOString().slice(0, 10)

const contactTypes = ['wedding', 'anniversary', 'quinceanera', 'babyshower', 'kids', 'other'].map((v) => ({ value: v, label: `contact.types.${v}` }))

export const servicesCfg: CrudConfig = {
  table: 'site_services', title: 'adm.tabs.services', hint: 'adm.hints.services', sortable: true,
  rowTitle: (r) => s(r, 'title'), rowSub: (r) => `/${r.slug}`, rowImage: (r) => String(r.image_path ?? ''),
  newRow: () => ({ slug: '', contact_type: 'other', title_en: '', title_es: '', summary_en: '', summary_es: '', includes_en: [], includes_es: [], image_path: '', is_published: false, sort_order: 999 }),
  fields: [
    { name: 'title', label: 'adm.f.title', kind: 'text', i18n: true, required: true, max: 80 },
    { name: 'summary', label: 'adm.f.summary', kind: 'textarea', i18n: true, max: 600 },
    { name: 'includes', label: 'adm.f.includes', kind: 'lines', i18n: true, hint: 'adm.hints.lines' },
    { name: 'image_path', label: 'adm.f.image', kind: 'image', folder: 'services', hint: 'adm.hints.imageArch' },
    { name: 'slug', label: 'adm.f.slug', kind: 'slug', required: true, hint: 'adm.hints.slug' },
    { name: 'contact_type', label: 'adm.f.contactType', kind: 'select', options: contactTypes, hint: 'adm.hints.contactType' },
  ],
}

export const galleryCfg: CrudConfig = {
  table: 'gallery_photos', title: 'adm.tabs.gallery', hint: 'adm.hints.gallery', sortable: true,
  rowTitle: (r) => s(r, 'caption') || '—', rowSub: (r) => `${r.width}×${r.height}`, rowImage: (r) => String(r.image_path ?? ''),
  bulkUpload: { folder: 'gallery', toRow: (path, w, h) => ({ image_path: path, width: w, height: h, caption_en: '', caption_es: '', is_published: true }) },
  fields: [
    { name: 'image_path', label: 'adm.f.photo', kind: 'image', folder: 'gallery', required: true },
    { name: 'caption', label: 'adm.f.caption', kind: 'text', i18n: true, max: 160, hint: 'adm.hints.caption' },
  ],
}

export const testimonialsCfg: CrudConfig = {
  table: 'testimonials', title: 'adm.tabs.testimonials', hint: 'adm.hints.testimonials', sortable: true,
  rowTitle: (r) => String(r.author ?? ''), rowSub: (r) => s(r, 'event_label'),
  newRow: () => ({ author: '', event_label_en: '', event_label_es: '', quote_en: '', quote_es: '', is_published: false, sort_order: 999 }),
  fields: [
    { name: 'author', label: 'adm.f.author', kind: 'text', required: true, max: 80 },
    { name: 'event_label', label: 'adm.f.eventLabel', kind: 'text', i18n: true, max: 80 },
    { name: 'quote', label: 'adm.f.quote', kind: 'textarea', i18n: true, required: true, max: 600 },
  ],
}

export const blogCfg: CrudConfig = {
  table: 'blog_posts', title: 'adm.tabs.blog', hint: 'adm.hints.blog', publishLabel: ['adm.published', 'adm.draft'],
  rowTitle: (r) => s(r, 'title'), rowSub: (r) => String(r.published_at ?? ''), rowImage: (r) => String(r.cover_path ?? ''),
  newRow: () => ({ slug: '', title_en: '', title_es: '', excerpt_en: '', excerpt_es: '', body_en: '', body_es: '', cover_path: '', published_at: today(), is_published: false, sort_order: 0 }),
  fields: [
    { name: 'title', label: 'adm.f.title', kind: 'text', i18n: true, required: true, max: 140 },
    { name: 'slug', label: 'adm.f.slugPost', kind: 'slug', required: true, hint: 'adm.hints.slugPost' },
    { name: 'excerpt', label: 'adm.f.excerpt', kind: 'textarea', i18n: true, max: 400 },
    { name: 'body', label: 'adm.f.body', kind: 'longtext', i18n: true, max: 40000, hint: 'adm.hints.format' },
    { name: 'cover_path', label: 'adm.f.cover', kind: 'image', folder: 'blog' },
    { name: 'published_at', label: 'adm.f.publishedAt', kind: 'date', required: true, hint: 'adm.hints.publishedAt' },
  ],
}

export const faqCfg: CrudConfig = {
  table: 'faqs', title: 'adm.tabs.faq', hint: 'adm.hints.faq', sortable: true,
  rowTitle: (r) => s(r, 'question'),
  newRow: () => ({ question_en: '', question_es: '', answer_en: '', answer_es: '', is_published: false, sort_order: 999 }),
  fields: [
    { name: 'question', label: 'adm.f.question', kind: 'text', i18n: true, required: true, max: 240 },
    { name: 'answer', label: 'adm.f.answer', kind: 'textarea', i18n: true, required: true, max: 3000, hint: 'adm.hints.formatShort' },
  ],
}

export const legalCfg: CrudConfig = {
  table: 'legal_pages', title: 'adm.tabs.legal', hint: 'adm.hints.legal', canDelete: false, noPublish: true,
  rowTitle: (r) => s(r, 'title'), rowSub: (r) => String(r.effective_date ?? ''),
  fields: [
    { name: 'title', label: 'adm.f.title', kind: 'text', i18n: true, required: true, max: 120 },
    { name: 'effective_date', label: 'adm.f.effectiveDate', kind: 'date', required: true, hint: 'adm.hints.effectiveDate' },
    { name: 'body', label: 'adm.f.body', kind: 'longtext', i18n: true, max: 60000, wide: true, hint: 'adm.hints.legalFormat' },
  ],
}
