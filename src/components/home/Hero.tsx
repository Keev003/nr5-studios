import type { CSSProperties, ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, CalendarCheck, MapPin, Users } from 'lucide-react'
import { AccentEnd, ButtonLink, Container, InstagramIcon } from '@/components/ui'
import { logoFiles } from '@/components/layout/logoFiles'
import { useMediaQuery } from '@/hooks/useMediaQuery'
import { useI18n } from '@/i18n/useI18n'
import { studio } from '@/lib/config'
import { cn } from '@/utils/cn'
import { HeroVideo } from './HeroVideo'

const mapsUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${studio.address.street}, ${studio.address.postalCode} ${studio.address.city}`)}`
const instagramHandle = studio.social.instagram?.match(/instagram\.com\/([^/?#]+)/)?.[1]

export function Hero() {
  const { t } = useI18n()
  // Only one <video> is ever mounted, so the clip is downloaded once (Tailwind `lg` = 1024px).
  const large = useMediaQuery('(min-width: 1024px)')
  const lines = t.home.heroLines
  const facts: { icon: ReactNode; title: string; text: string; href?: string; external?: boolean }[] = [
    { icon: <MapPin className="size-5" aria-hidden />, title: studio.address.street, text: `${studio.address.postalCode} ${studio.address.city}`, href: mapsUrl, external: true },
    { icon: <CalendarCheck className="size-5" aria-hidden />, title: t.home.heroFacts.booking, text: t.home.heroFacts.bookingText, href: '/booking' },
    { icon: <Users className="size-5" aria-hidden />, title: t.home.heroFacts.artists, text: t.home.heroFacts.artistsText, href: '/#artister' },
    ...(instagramHandle
      ? [{ icon: <InstagramIcon className="size-5" aria-hidden />, title: `@${instagramHandle}`, text: t.home.heroFacts.followText, href: studio.social.instagram!, external: true }]
      : []),
  ]

  return (
    <section aria-labelledby="hero-heading" className="grain relative isolate -mt-16 overflow-hidden bg-cream sm:-mt-20">
      {/* Small screens: the video fills the hero behind the text. */}
      {!large && <HeroVideo backdrop className="absolute inset-0 -z-10" />}

      {/* Large screens: one big tone-in-tone NR.5 shape behind the text (brand book: «organisk linje»). */}
      {large && (
        <img
          src={logoFiles.markGold}
          alt=""
          aria-hidden
          className="pointer-events-none absolute -left-[8%] top-1/2 -z-10 w-[78%] max-w-none -translate-y-1/2 animate-kenburns opacity-[0.07]"
        />
      )}

      <Container className="relative flex min-h-[100svh] flex-col justify-end pb-8 pt-32 sm:pt-36 lg:pb-10">
        <div className="grid flex-1 items-center gap-12 lg:grid-cols-[1fr_auto]">
          <div>
            <p className="eyebrow animate-fade-in">{t.home.heroEyebrow}</p>
            <h1 id="hero-heading" className="mt-6 font-display text-[clamp(3.6rem,13vw,9.5rem)] font-bold uppercase leading-[0.86] tracking-[-0.035em]">
              {lines.map((line, i) => (
                <span key={line} className="line-mask" style={{ '--line-delay': `${0.1 + i * 0.12}s` } as CSSProperties}>
                  <span className={cn(i === lines.length - 1 && 'text-gold')}><AccentEnd text={line} /> </span>
                </span>
              ))}
            </h1>
            <p className="animate-rise mt-7 max-w-md text-base leading-relaxed text-ink/80 [animation-delay:0.5s] sm:text-lg">{t.home.heroText}</p>
            <div className="animate-rise mt-9 flex flex-col gap-3 [animation-delay:0.6s] sm:flex-row">
              <ButtonLink to="/booking" size="lg">
                {t.common.bookTime} <ArrowRight className="size-5" aria-hidden />
              </ButtonLink>
              <ButtonLink to="/#artister" size="lg" variant="outline" className="backdrop-blur-sm">
                {t.home.meetArtists}
              </ButtonLink>
            </div>
          </div>

          {/* Large screens: the upright clip in a frame beside the text. */}
          {large && (
            <HeroVideo className="animate-rise aspect-[9/16] h-[min(68svh,640px)] rounded-[1.75rem] shadow-2xl ring-1 ring-ink/10 [animation-delay:0.3s]" />
          )}
        </div>

        <ul className="mt-12 grid grid-cols-2 gap-2.5 sm:gap-3 lg:mt-14 lg:grid-cols-4">
          {facts.map((f, i) => (
            <li key={f.title} className="animate-rise" style={{ animationDelay: `${0.7 + i * 0.08}s` }}>
              <FactLink href={f.href} external={f.external}>
                <span className="hidden size-10 shrink-0 items-center justify-center rounded-full bg-gold/15 text-gold sm:flex">{f.icon}</span>
                <span className="min-w-0">
                  <span className="flex items-center gap-1.5 font-display text-[0.8rem] font-semibold leading-tight sm:block sm:truncate sm:text-sm">
                    <span className="text-gold sm:hidden [&>svg]:size-3.5">{f.icon}</span>
                    {f.title}
                  </span>
                  <span className="mt-0.5 block text-xs leading-snug text-muted sm:truncate">{f.text}</span>
                </span>
              </FactLink>
            </li>
          ))}
        </ul>
      </Container>
    </section>
  )
}

function FactLink({ href, external, children }: { href?: string; external?: boolean; children: ReactNode }) {
  const cls = 'flex h-full items-center gap-3 rounded-2xl border border-line bg-paper/70 px-3.5 py-3 backdrop-blur-md transition-colors hover:border-gold/60 sm:p-4'
  if (!href) return <div className={cls}>{children}</div>
  if (!external) return <Link to={href} className={cls}>{children}</Link>
  return (
    <a href={href} className={cls} target="_blank" rel="noreferrer">
      {children}
    </a>
  )
}
