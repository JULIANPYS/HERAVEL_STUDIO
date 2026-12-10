import { useTranslation } from 'react-i18next'
import PageIntro from '../components/PageIntro'
import Contact from '../components/Contact'
import { useSettings } from '../content/hooks'
import { contactLinks, socialLinks } from '../content/links'

export default function ContactPage() {
  const { t } = useTranslation()
  const s = useSettings()
  const links = [...contactLinks(s), ...socialLinks(s)]
  return (
    <>
      <PageIntro title={t('contact.title')} lead={t('contact.lead')} />
      <Contact />
      {links.length > 0 && (
        <section className="bg-ivory px-[max(5vw,16px)] py-[clamp(48px,6vw,80px)] text-center">
          <h2 className="text-[clamp(26px,3vw,34px)]">{t('contact.other')}</h2>
          <ul className="mt-5 flex flex-wrap justify-center gap-x-8 gap-y-2 text-[16px]">
            {links.map((l) => (
              <li key={l.key}><a href={l.href} className="inline-flex min-h-11 items-center gap-2 text-gold-deep underline decoration-gold/50 underline-offset-4 hover:text-carbon" {...(l.href.startsWith('http') ? { target: '_blank', rel: 'noopener noreferrer' } : {})}>{l.label}</a></li>
            ))}
          </ul>
        </section>
      )}
    </>
  )
}
