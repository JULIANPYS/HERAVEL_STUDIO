import { Link } from 'react-router'
import { useTranslation } from 'react-i18next'
import PageIntro from '../components/PageIntro'
import { useLang, usePublic } from '../content/hooks'
import { imageUrl } from '../content/image'
import { tr } from '../content/types'

export const fmtDate = (d: string, lang: string) => {
  const [y, m, day] = d.split('-').map(Number)
  return new Date(y, (m || 1) - 1, day || 1).toLocaleDateString(lang === 'es' ? 'es-US' : 'en-US', { year: 'numeric', month: 'long', day: 'numeric' })
}

export default function BlogPage() {
  const { t } = useTranslation()
  const lang = useLang()
  const { rows, loading } = usePublic('blog_posts')
  return (
    <>
      <PageIntro title={t('blog.title')} lead={t('blog.lead')} />
      <section className="px-[max(5vw,16px)] pb-[clamp(64px,9vw,120px)]">
        <div className="mx-auto max-w-[1120px]">
          {!loading && rows.length === 0 && <p className="py-16 text-center font-serif text-[22px] italic text-carbon/60">{t('blog.empty')}</p>}
          <ul className="grid gap-x-8 gap-y-14 sm:grid-cols-2 lg:grid-cols-3">
            {rows.map((p, i) => (
              <li key={p.id} className="reveal" style={{ transitionDelay: `${(i % 3) * 90}ms` }}>
                <Link to={`/blog/${p.slug}`} className="group block">
                  <div className="arch-line"><div className="arch aspect-[4/4.6] bg-linen">
                    {p.cover_path && <img src={imageUrl(p.cover_path)} alt="" loading="lazy" className="h-full w-full object-cover transition-transform duration-[1.6s] ease-out group-hover:scale-[1.05]" />}
                  </div></div>
                  <p className="mt-6 text-[13px] text-sage-deep">{fmtDate(p.published_at, lang)}</p>
                  <h2 className="mt-2 text-[27px] leading-tight transition-colors group-hover:text-gold-deep">{tr(p, 'title', lang)}</h2>
                  <p className="mt-3 text-[15.5px] text-carbon/70">{tr(p, 'excerpt', lang)}</p>
                  <span className="mt-4 inline-flex items-center gap-2 text-[14px] font-medium text-gold-deep">{t('blog.read')} <span aria-hidden>→</span></span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </section>
    </>
  )
}
