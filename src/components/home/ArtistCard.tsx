import type { CSSProperties } from 'react'
import { ArrowRight, Images } from 'lucide-react'
import { ButtonLink } from '@/components/ui'
import { bookingLinkFor, type ArtistProfile } from '@/data/artists'
import { galleryLinkFor, portfolios } from '@/data/portfolio'
import { useI18n } from '@/i18n/useI18n'

/** `hasGallery` comes from the live galleries; it defaults to the photos that ship with the site. */
export function ArtistCard({ artist, hasGallery, index = 0 }: { artist: ArtistProfile; hasGallery?: boolean; index?: number }) {
  const { t, lang } = useI18n()
  return (
    <article
      className="reveal group relative flex flex-col overflow-hidden rounded-card border border-line bg-cream"
      style={{ '--reveal-delay': `${index * 0.12}s` } as CSSProperties}
    >
      <div className="relative overflow-hidden">
        <img
          src={artist.image}
          alt={t.home.portraitOf(artist.name)}
          loading="lazy"
          className="aspect-[4/5] w-full object-cover object-[50%_25%] grayscale transition duration-[1.2s] ease-out-soft group-hover:scale-[1.04] group-hover:grayscale-0 sm:aspect-[4/3]"
        />
        <div aria-hidden className="absolute inset-x-0 bottom-0 h-2/3 bg-gradient-to-t from-brand-black via-brand-black/50 to-transparent" />
        <div className="absolute inset-x-0 bottom-0 p-6 sm:p-8">
          <p className="font-display text-xs font-semibold uppercase tracking-[0.24em] text-gold">{artist.role[lang]}</p>
          <h3 className="mt-2 font-display text-5xl font-bold uppercase leading-none tracking-tight text-offwhite sm:text-6xl">{artist.name}</h3>
        </div>
        <span aria-hidden className="absolute right-5 top-5 rounded-full bg-brand-black/70 px-2.5 py-1 font-display text-xs font-bold tracking-[0.2em] text-orange backdrop-blur">
          {String(index + 1).padStart(2, '0')}
        </span>
      </div>
      <div className="flex flex-1 flex-col p-6 sm:p-8">
        <p className="flex-1 leading-relaxed text-muted">{artist.bio[lang]}</p>
        <ul className="mt-6 flex flex-wrap gap-2" aria-label={t.home.stylesOf(artist.name)}>
          {artist.specialties.map((s) => (
            <li key={s} className="rounded-full border border-line px-3 py-1 font-display text-xs font-medium uppercase tracking-[0.12em] text-ink/85">{s}</li>
          ))}
        </ul>
        <div className="mt-8 flex flex-wrap gap-3">
          <ButtonLink to={bookingLinkFor(artist.slug)}>
            {t.home.bookWith(artist.name)} <ArrowRight className="size-4" aria-hidden />
          </ButtonLink>
          {(hasGallery ?? Boolean(portfolios[artist.slug]?.length)) ? (
            <ButtonLink to={galleryLinkFor(artist.slug)} variant="outline">
              <Images className="size-4" aria-hidden /> {t.home.seeGallery}
            </ButtonLink>
          ) : null}
        </div>
      </div>
    </article>
  )
}
