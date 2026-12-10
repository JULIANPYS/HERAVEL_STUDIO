import { useEffect, useState } from 'react'
import { Link, NavLink, useLocation } from 'react-router'
import { useTranslation } from 'react-i18next'
import LangToggle from './LangToggle'
import { asset } from '../asset'
import { useAuth } from '../auth/useAuth'

import { routes, navKeys } from '../routes'

export default function Header() {
  const { t } = useTranslation()
  const [scrolled, setScrolled] = useState(false)
  const [open, setOpen] = useState(false)
  const { pathname } = useLocation()
  useEffect(() => setOpen(false), [pathname])
  // "Sign in" for visitors; once signed in it becomes "My portal" (clients) or "Admin" (Héravel team).
  const { role } = useAuth()
  const account = role === 'admin' ? { to: '/admin', label: t('nav.panel') } : role === 'client' ? { to: '/portal', label: t('nav.portal') } : { to: '/login', label: t('nav.login') }

  useEffect(() => {
    const on = () => setScrolled(window.scrollY > 24)
    on(); window.addEventListener('scroll', on, { passive: true })
    return () => window.removeEventListener('scroll', on)
  }, [])

  useEffect(() => {
    if (!open) return
    const esc = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false)
    window.addEventListener('keydown', esc)
    return () => window.removeEventListener('keydown', esc)
  }, [open])

  return (
    <header className={`fixed inset-x-0 top-0 z-50 transition-all duration-500 ${scrolled || open ? 'bg-ivory/92 shadow-[0_1px_0_rgba(197,160,89,.35)] backdrop-blur-md' : 'bg-transparent'}`}>
      <div className="mx-auto flex h-[76px] max-w-[1240px] items-center justify-between gap-6 px-[max(5vw,16px)]">
        <Link to="/" aria-label="Héravel Event Studio" className="shrink-0">
          <img src={asset('brand/heravel-logo-horizontal.webp')} alt="Héravel Event Studio" width={640} height={260} className="h-[46px] w-auto sm:h-[50px]" />
        </Link>
        <nav aria-label="Main" className="hidden items-center gap-7 text-[14px] 2xl:gap-9 xl:flex">
          {/* "Get a quote" is already the gold button on the right */}
          {navKeys.filter((l) => l !== 'quote').map((l) => (
            <NavLink key={l} to={routes[l]} end className={({ isActive }) => `relative py-2 after:absolute after:inset-x-0 after:bottom-1 after:h-px after:origin-left after:bg-gold after:transition-transform after:duration-500 hover:after:scale-x-100 ${isActive ? 'text-gold-deep after:scale-x-100' : 'after:scale-x-0'}`}>
              {t(`nav.${l}`)}
            </NavLink>
          ))}
        </nav>
        <div className="flex items-center gap-3">
          <LangToggle className="hidden sm:flex" />
          <Link to={account.to} aria-label={account.label} className="flex min-h-11 items-center gap-2 px-1 text-[14px] transition-colors hover:text-gold-deep">
            <UserIcon />
            <span className="hidden xl:inline">{account.label}</span>
          </Link>
          <Link to="/quote" className="hidden rounded-full border border-gold bg-gold px-5 py-2.5 text-[13.5px] font-medium text-carbon transition-colors hover:bg-transparent md:inline-block">
            {t('nav.cta')}
          </Link>
          <button type="button" onClick={() => setOpen((o) => !o)} aria-expanded={open} aria-controls="mobile-nav" className="flex min-h-11 items-center gap-2 px-1 text-[14px] xl:hidden">
            <span className="relative block h-3 w-6" aria-hidden>
              <span className={`absolute left-0 h-px w-6 bg-carbon transition-transform duration-300 ${open ? 'top-1.5 rotate-45' : 'top-0'}`} />
              <span className={`absolute left-0 h-px w-6 bg-carbon transition-transform duration-300 ${open ? 'top-1.5 -rotate-45' : 'top-3'}`} />
            </span>
            <span className="sr-only">{open ? t('nav.close') : t('nav.menu')}</span>
          </button>
        </div>
      </div>
      <div id="mobile-nav" hidden={!open} className="border-t border-gold/30 px-[max(5vw,16px)] pb-8 pt-4 xl:hidden">
        <nav aria-label="Mobile" className="flex flex-col">
          {navKeys.map((l) => (
            <NavLink key={l} to={routes[l]} end className={({ isActive }) => `border-b border-carbon/10 py-4 font-serif text-[26px] ${isActive ? 'text-gold-deep' : ''}`}>
              {t(`nav.${l}`)}
            </NavLink>
          ))}
        </nav>
        <div className="mt-6 flex items-center justify-between">
          <LangToggle />
          <Link to={account.to} className="flex min-h-11 items-center gap-2 text-[15px]"><UserIcon />{account.label}</Link>
          <Link to="/quote" className="rounded-full bg-gold px-5 py-3 text-[14px] font-medium text-carbon">{t('nav.cta')}</Link>
        </div>
      </div>
    </header>
  )
}

/** Fine-line person icon, drawn with the same hairline weight as the brand rules. */
function UserIcon() {
  return (
    <svg aria-hidden width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round">
      <circle cx="12" cy="8.5" r="3.8" />
      <path d="M4.5 20c1.2-3.8 4-5.6 7.5-5.6s6.3 1.8 7.5 5.6" />
    </svg>
  )
}
