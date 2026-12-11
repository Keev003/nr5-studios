import { Link } from 'react-router-dom'
import { Mail, MapPin } from 'lucide-react'
import { FacebookIcon, InstagramIcon } from '@/components/ui/SocialIcons'
import { Container } from '@/components/ui'
import { useI18n } from '@/i18n/useI18n'
import { studio } from '@/lib/config'
import { cn } from '@/utils/cn'
import { Logo } from './Logo'
import { mainNav } from './navigation'

const heading = 'mb-5 font-display text-xs font-semibold uppercase tracking-[0.24em] text-gold'
const social = 'flex size-11 items-center justify-center rounded-full border border-line transition-colors hover:border-gold hover:bg-gold hover:text-brand-black'

export function Footer() {
  const year = new Date().getFullYear()
  const { t } = useI18n()
  return (
    <footer className="border-t border-line bg-cream pb-24 md:pb-0">
      <Container className={cn('grid gap-12 py-16 sm:grid-cols-2 sm:py-20', studio.openingHours.length > 0 ? 'lg:grid-cols-[1.4fr_1fr_1fr_1fr]' : 'lg:grid-cols-[1.6fr_1fr_1fr]')}>
        <div className="space-y-6">
          {/* Full logo with room around it (brand book 03: «frisone»). */}
          <Logo variant="full" className="p-1" />
          <p className="max-w-xs text-sm leading-relaxed text-muted">{t.footer.tagline}</p>
          {(studio.social.instagram || studio.social.facebook) && (
            <div className="flex gap-2">
              {studio.social.instagram && (
                <a href={studio.social.instagram} target="_blank" rel="noreferrer" aria-label="Instagram" className={social}>
                  <InstagramIcon className="size-5" aria-hidden />
                </a>
              )}
              {studio.social.facebook && (
                <a href={studio.social.facebook} target="_blank" rel="noreferrer" aria-label="Facebook" className={social}>
                  <FacebookIcon className="size-5" aria-hidden />
                </a>
              )}
            </div>
          )}
        </div>
        <nav aria-label={t.footer.footerMenu}>
          <h2 className={heading}>{t.footer.navigation}</h2>
          <ul className="space-y-3 text-sm">
            {mainNav.map((item) => (
              <li key={item.to}>
                <Link to={item.to} className="text-ink/80 transition-colors hover:text-gold">{t.nav[item.label]}</Link>
              </li>
            ))}
            <li><Link to="/login" className="text-ink/80 transition-colors hover:text-gold">{t.nav.forArtists}</Link></li>
          </ul>
        </nav>
        <div>
          <h2 className={heading}>{t.footer.contact}</h2>
          <ul className="space-y-3 text-sm text-ink/80">
            <li className="flex gap-2.5"><MapPin className="size-4 shrink-0 translate-y-0.5 text-gold" aria-hidden />{studio.address.street}, {studio.address.postalCode} {studio.address.city}</li>
            <li><a href={`mailto:${studio.email}`} className="flex gap-2.5 transition-colors hover:text-gold"><Mail className="size-4 shrink-0 translate-y-0.5 text-gold" aria-hidden />{studio.email}</a></li>
          </ul>
        </div>
        {studio.openingHours.length > 0 && (
          <div>
            <h2 className={heading}>{t.footer.openingHours}</h2>
            <dl className="space-y-2 text-sm">
              {studio.openingHours.map((row) => (
                <div key={row.days} className="flex justify-between gap-4 text-ink/80">
                  <dt>{t.hours[row.days]}</dt>
                  <dd className="tabular-nums">{row.hours ?? t.hours.closed}</dd>
                </div>
              ))}
            </dl>
          </div>
        )}
      </Container>
      <div className="border-t border-line">
        <Container className="flex flex-col gap-3 py-6 text-xs text-muted sm:flex-row sm:items-center sm:justify-between">
          <p>© {year} {studio.name}. {t.footer.rights}</p>
          <p className="font-display uppercase tracking-[0.24em] text-gold/80">{studio.tagline}</p>
          <div className="flex gap-6">
            <Link to="/personvern" className="transition-colors hover:text-gold">{t.footer.privacy}</Link>
            <Link to="/vilkar" className="transition-colors hover:text-gold">{t.footer.terms}</Link>
          </div>
        </Container>
      </div>
    </footer>
  )
}
