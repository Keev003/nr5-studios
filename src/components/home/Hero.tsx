import { ArrowDown } from 'lucide-react'
import { ButtonLink, Container } from '@/components/ui'
import { studio } from '@/lib/config'
import { useMediaQuery } from '@/hooks/useMediaQuery'
import { useI18n } from '@/i18n/useI18n'
import { HeroVideo } from './HeroVideo'

export function Hero() {
  const { t } = useI18n()
  // Only one <video> is ever mounted, so the clip is downloaded once (Tailwind `lg` = 1024px).
  const large = useMediaQuery('(min-width: 1024px)')
  return (
    <section aria-labelledby="hero-heading" className="relative isolate -mt-16 overflow-hidden bg-ink text-paper sm:-mt-20">
      {/* Small screens: the video fills the hero behind the text. */}
      {!large && <HeroVideo backdrop className="absolute inset-0" />}

      {/* Text layer lets clicks through its empty areas, so the video's pause button stays usable. */}
      <Container className="pointer-events-none relative z-10 grid min-h-[85svh] items-end gap-12 pb-16 pt-36 sm:pb-24 lg:grid-cols-[1fr_auto] lg:items-center lg:pt-32 lg:pb-20">
        <div className="pointer-events-auto">
          <p className="animate-fade-in mb-5 text-xs font-semibold uppercase tracking-[0.3em] text-olive-light">
            {studio.name} · {studio.address.city}
          </p>
          <h1 id="hero-heading" className="animate-fade-in max-w-4xl text-4xl font-light leading-[1.05] sm:text-6xl lg:text-7xl">
            {t.home.heroTitleStart}
            <em className="font-normal italic text-olive-light">{t.home.heroTitleEmphasis}</em>
          </h1>
          <p className="animate-fade-in mt-6 max-w-xl text-base leading-relaxed text-paper/75">{t.home.heroText}</p>
          <div className="animate-fade-in mt-10 flex flex-col gap-3 sm:flex-row">
            <ButtonLink to="/booking" size="lg">{t.common.bookTime}</ButtonLink>
            <ButtonLink to="/#artister" size="lg" variant="outline" className="border-paper/30 text-paper hover:border-paper hover:bg-paper/10">
              {t.home.meetArtists}
            </ButtonLink>
          </div>
          <a href="#om-oss" className="mt-16 hidden items-center gap-2 self-start text-sm text-paper/60 hover:text-paper sm:inline-flex">
            <ArrowDown className="size-4 animate-bounce" aria-hidden /> {t.home.scrollDown}
          </a>
        </div>

        {/* Large screens: the upright clip in a frame beside the text. */}
        {large && <HeroVideo className="pointer-events-auto aspect-[9/16] h-[min(76svh,720px)] rounded-card shadow-2xl ring-1 ring-paper/10" />}
      </Container>
    </section>
  )
}
