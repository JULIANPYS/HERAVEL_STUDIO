import { useEffect } from 'react'
import { Link, useParams } from 'react-router'
import { useTranslation } from 'react-i18next'
import RichText from '../components/RichText'
import { useLang, usePublic } from '../content/hooks'
import { imageUrl } from '../content/image'
import { tr } from '../content/types'
import { fmtDate } from './BlogPage'

export default function BlogPostPage() {
  const { slug } = useParams()
  const { t } = useTranslation()
  const lang = useLang()
  const { rows, loading } = usePublic('blog_posts')
  const p = rows.find((r) => r.slug === slug)
  const title = p ? tr(p, 'title', lang) : ''

  useEffect(() => {
    if (!title) return
    const prev = document.title
    document.title = `${title} · Héravel Event Studio`
    return () => { document.title = prev }
  }, [title])

  return (
    <article className="paper px-[max(5vw,16px)] pb-[clamp(64px,9vw,120px)] pt-[clamp(130px,14vw,170px)]">
      <div className="mx-auto max-w-[760px]">
        <Link to="/blog" className="inline-flex min-h-11 items-center gap-2 text-[14px] font-medium text-gold-deep"><span aria-hidden>←</span> {t('blog.back')}</Link>
        {!p && !loading && <p className="py-16 text-center font-serif text-[22px] italic text-carbon/60">{t('blog.notFound')}</p>}
        {p && (
          <>
            <p className="mt-6 text-[13px] text-sage-deep">{fmtDate(p.published_at, lang)}</p>
            <h1 className="mt-2 text-[clamp(40px,5vw,62px)] leading-[1.05]">{title}</h1>
            {tr(p, 'excerpt', lang) && <p className="mt-5 font-serif text-[22px] italic text-carbon/70">{tr(p, 'excerpt', lang)}</p>}
            {p.cover_path && (
              <div className="arch-line mx-auto mt-10 max-w-[560px]"><div className="arch aspect-[4/4.4] bg-linen"><img src={imageUrl(p.cover_path)} alt="" className="h-full w-full object-cover" /></div></div>
            )}
            <RichText text={tr(p, 'body', lang)} className="mt-6 text-[17px] leading-relaxed text-carbon/80" />
            <div className="mt-14 border-t border-gold/40 pt-8 text-center">
              <p className="font-serif text-[24px]">{t('blog.ctaTitle')}</p>
              <Link to="/contact" className="mt-5 inline-block rounded-full bg-carbon px-7 py-3.5 text-[14.5px] font-medium text-ivory transition-colors hover:bg-sage-deep">{t('hero.primary')}</Link>
            </div>
          </>
        )}
      </div>
    </article>
  )
}
