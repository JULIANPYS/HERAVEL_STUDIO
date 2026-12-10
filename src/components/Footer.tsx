import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'
import LangToggle from './LangToggle'
import { routes, navKeys } from '../routes'
import { openCookieSettings } from '../consent'
import { company } from '../legal/company'
import { asset } from '../asset'
import { useSettings } from '../content/hooks'
import { contactLinks, socialLinks } from '../content/links'

const legalLinks = [['privacy', '/privacy'], ['terms', '/terms'], ['cookies', '/cookies'], ['accessibility', '/accessibility'], ['notice', '/legal-notice']] as const

export default function Footer() {
  const { t } = useTranslation()
  const s = useSettings()
  const contact = contactLinks(s)
  const social = socialLinks(s)
  return (
    <footer className="bg-carbon px-[max(5vw,16px)] pb-10 pt-[clamp(56px,7vw,88px)] text-ivory">
      <div className="mx-auto grid max-w-[1240px] gap-12 md:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
        <div>
          <img src={asset('brand/heravel-logo-horizontal-inverso.webp')} alt="Héravel Event Studio" width={640} height={260} loading="lazy" className="h-[84px] w-auto" />
          <p className="mt-5 max-w-[38ch] font-serif text-[21px] italic text-ivory/80">{t('footer.tagline')}</p>
          {(contact.length > 0 || social.length > 0) && (
            <ul className="mt-6 flex flex-wrap gap-x-6 gap-y-1 text-[14.5px] text-ivory/80">
              {[...contact, ...social].map((l) => (
                <li key={l.key}><a href={l.href} className="inline-block py-2 hover:text-gold" {...(l.href.startsWith('http') ? { target: '_blank', rel: 'noopener noreferrer' } : {})}>{l.label}</a></li>
              ))}
            </ul>
          )}
        </div>
        <div className="flex flex-col gap-6 md:items-end">
          <nav aria-label={t('footer.explore')} className="flex flex-wrap gap-x-7 gap-y-2 text-[14.5px] text-ivory/80 md:justify-end">
            {navKeys.map((l) => <Link key={l} to={routes[l]} className="py-2 hover:text-gold">{t(`nav.${l}`)}</Link>)}
            <Link to="/blog" className="py-2 hover:text-gold">{t('nav.blog')}</Link>
            <Link to="/faq" className="py-2 hover:text-gold">{t('nav.faq')}</Link>
          </nav>
          <LangToggle className="text-ivory" />
        </div>
      </div>
      <div className="mx-auto mt-12 flex max-w-[1240px] flex-wrap justify-between gap-3 border-t border-ivory/15 pt-6 text-[13px] text-ivory/55">
        <span>© {new Date().getFullYear()} {s.legalName || company.brand}. {t('footer.rights')}{s.address ? ` · ${s.address}` : ` · ${s.city || `${company.state}, USA`}`}</span>
        <nav aria-label={t('footer.legal')} className="flex flex-wrap gap-x-5 gap-y-1">
          {legalLinks.map(([k, to]) => (
            <Link key={k} to={to} className="py-1.5 hover:text-gold">{t(`footer.links.${k}`)}</Link>
          ))}
          <button type="button" onClick={openCookieSettings} className="py-1.5 text-left hover:text-gold">{t('footer.cookieSettings')}</button>
          <Link to="/privacy" className="py-1.5 hover:text-gold">{t('footer.doNotSell')}</Link>
        </nav>
      </div>
    </footer>
  )
}
