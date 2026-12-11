import { useEffect, useRef, useState, type CSSProperties } from 'react'
import { NavLink, useLocation } from 'react-router-dom'
import { ArrowRight, Menu, X } from 'lucide-react'
import { ButtonLink, Container, InstagramIcon } from '@/components/ui'
import { useI18n } from '@/i18n/useI18n'
import { studio } from '@/lib/config'
import { cn } from '@/utils/cn'
import { LanguageToggle } from './LanguageToggle'
import { Logo } from './Logo'
import { mainNav } from './navigation'

export function Header() {
  const [open, setOpen] = useState(false)
  const [scrolled, setScrolled] = useState(false)
  const [hidden, setHidden] = useState(false)
  const lastY = useRef(0)
  const location = useLocation()
  const { t } = useI18n()

  // Close the mobile menu whenever the route (or hash) changes, without an effect.
  const routeKey = location.pathname + location.hash
  const [lastRouteKey, setLastRouteKey] = useState(routeKey)
  if (routeKey !== lastRouteKey) {
    setLastRouteKey(routeKey)
    setOpen(false)
  }

  // Solid once scrolled; slides away while scrolling down and returns on the way up.
  useEffect(() => {
    const onScroll = () => {
      const y = window.scrollY
      setScrolled(y > 12)
      if (Math.abs(y - lastY.current) > 6) {
        setHidden(y > lastY.current && y > 480)
        lastY.current = y
      }
    }
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false)
    document.addEventListener('keydown', onKey)
    // The full-screen menu owns the page while open.
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.removeEventListener('keydown', onKey)
      document.body.style.overflow = prev
    }
  }, [open])

  // Hash links (/#artister) count as current only when that section was navigated to.
  const isCurrent = (to: string) => {
    const [path, hash] = to.split('#')
    return location.pathname === path && location.hash === (hash ? `#${hash}` : '')
  }

  // On the homepage the header floats transparently over the hero until the user scrolls.
  const overlay = location.pathname === '/' && !scrolled && !open

  return (
    <header
      className={cn(
        'sticky top-0 z-40 transition-[transform,background-color,box-shadow] duration-500 ease-out-soft',
        // A blur would trap the full-screen menu inside the header (backdrop-filter makes a containing block), so the open menu gets a solid bar.
        open ? 'bg-cream shadow-[0_1px_0_var(--color-line)]' : overlay ? 'bg-transparent' : 'bg-cream/85 shadow-[0_1px_0_var(--color-line)] backdrop-blur-xl backdrop-saturate-150',
        hidden && !open && '-translate-y-full',
      )}
    >
      <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:rounded-full focus:bg-gold focus:px-4 focus:py-2 focus:text-brand-black">
        {t.common.skipToContent}
      </a>
      <Container className="flex h-16 items-center justify-between gap-6 sm:h-20">
        <Logo />
        <nav aria-label={t.nav.mainMenu} className="hidden md:block">
          <ul className="flex items-center gap-9">
            {mainNav.map((item) => (
              <li key={item.to}>
                <NavLink
                  to={item.to}
                  end
                  aria-current={isCurrent(item.to) ? 'page' : undefined}
                  className={cn(
                    'relative font-display text-xs font-semibold uppercase tracking-[0.2em] transition-colors hover:text-gold',
                    'after:absolute after:-bottom-1.5 after:left-0 after:h-px after:w-full after:origin-left after:scale-x-0 after:bg-orange after:transition-transform after:duration-300 hover:after:scale-x-100',
                    isCurrent(item.to) ? 'text-gold after:scale-x-100' : 'text-ink',
                  )}
                >
                  {t.nav[item.label]}
                </NavLink>
              </li>
            ))}
          </ul>
        </nav>
        <div className="flex items-center gap-1 sm:gap-2">
          <LanguageToggle />
          <ButtonLink to="/booking" size="sm" className="hidden h-10 px-5 sm:inline-flex">
            {t.common.bookTime}
          </ButtonLink>
          <button
            type="button"
            className="flex size-11 items-center justify-center rounded-full border border-ink/20 transition-colors hover:border-gold hover:text-gold md:hidden"
            aria-expanded={open}
            aria-controls="mobile-menu"
            aria-label={open ? t.nav.closeMenu : t.nav.openMenu}
            onClick={() => setOpen((v) => !v)}
          >
            {open ? <X className="size-5" aria-hidden /> : <Menu className="size-5" aria-hidden />}
          </button>
        </div>
      </Container>

      {open && (
        <nav id="mobile-menu" aria-label={t.nav.mobileMenu} className="grain animate-fade-in fixed inset-x-0 top-16 bottom-0 overflow-y-auto bg-cream sm:top-20 md:hidden">
          <Container className="flex min-h-full flex-col py-8">
            <ul className="space-y-1">
              {mainNav.map((item, i) => (
                <li key={item.to} className="line-mask" style={{ '--line-delay': `${0.05 + i * 0.06}s` } as CSSProperties}>
                  <NavLink
                    to={item.to}
                    className="flex items-center justify-between border-b border-line py-5 font-display text-4xl font-bold uppercase tracking-tight hover:text-gold"
                  >
                    <span>{t.nav[item.label]}</span>
                    <ArrowRight className="size-6 text-gold" aria-hidden />
                  </NavLink>
                </li>
              ))}
            </ul>
            <ButtonLink to="/booking" size="lg" className="mt-10 w-full">
              {t.common.bookTime} <ArrowRight className="size-5" aria-hidden />
            </ButtonLink>
            <div className="mt-auto flex items-center justify-between pt-10 text-sm text-muted">
              <p className="font-display text-xs uppercase tracking-[0.24em] text-gold">{studio.tagline}</p>
              {studio.social.instagram && (
                <a href={studio.social.instagram} target="_blank" rel="noreferrer" aria-label="Instagram" className="flex size-11 items-center justify-center rounded-full border border-line hover:border-gold hover:text-gold">
                  <InstagramIcon className="size-5" aria-hidden />
                </a>
              )}
            </div>
          </Container>
        </nav>
      )}
    </header>
  )
}
