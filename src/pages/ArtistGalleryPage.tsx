import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { ArrowLeft, ArrowRight } from 'lucide-react'
import { ButtonLink, Container, Lightbox, Spinner } from '@/components/ui'
import { bookingLinkFor, type ArtistProfile } from '@/data/artists'
import { usePageTitle } from '@/hooks/usePageTitle'
import { usePublicArtists, usePublicGalleries } from '@/hooks/usePublicCatalog'
import { useI18n } from '@/i18n/useI18n'
import { toArtistProfiles } from '@/lib/artistProfiles'
import NotFoundPage from './NotFoundPage'

export default function ArtistGalleryPage() {
  const { slug = '' } = useParams()
  const live = usePublicArtists()
  const artist = toArtistProfiles(live).find((a) => a.slug === slug)
  if (!artist) {
    // A new artist only exists in the live data: wait for it before saying «not found».
    if (!live && import.meta.env.MODE !== 'test') {
      return (
        <Container className="flex justify-center py-24">
          <Spinner />
        </Container>
      )
    }
    return <NotFoundPage />
  }
  return <ArtistGallery key={artist.slug} artist={artist} />
}

function ArtistGallery({ artist }: { artist: ArtistProfile }) {
  const { t, lang } = useI18n()
  const pieces = usePublicGalleries()[artist.slug] ?? []
  const [active, setActive] = useState<number | null>(null)
  usePageTitle(t.home.galleryOf(artist.name))

  const altOf = (p: (typeof pieces)[number]) => p.alt[lang] || t.home.pieceBy(artist.name)
  const slides = pieces.map((p) => ({ src: p.src, alt: altOf(p), caption: `${altOf(p)} · ${t.home.by(artist.name)}` }))

  return (
    <Container className="py-12 sm:py-16">
      <Link to="/#artister" className="inline-flex items-center gap-2 text-sm text-muted hover:text-ink">
        <ArrowLeft className="size-4" aria-hidden /> {t.home.backToArtists}
      </Link>

      <header className="mt-8 flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
        <div className="max-w-2xl">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-olive">{artist.role[lang]}</p>
          <h1 className="mt-2 text-4xl font-bold uppercase leading-[0.95] sm:text-5xl">{artist.name}</h1>
          <p className="mt-4 leading-relaxed text-muted">{t.home.galleryPageIntro(artist.name)}</p>
          <ul className="mt-5 flex flex-wrap gap-2" aria-label={t.home.stylesOf(artist.name)}>
            {artist.specialties.map((s) => (
              <li key={s} className="rounded-full bg-olive-light px-3 py-1 text-xs font-medium text-olive-dark">{s}</li>
            ))}
          </ul>
        </div>
        <ButtonLink to={bookingLinkFor(artist.slug)} className="self-start sm:self-auto">
          {t.home.bookWith(artist.name)} <ArrowRight className="size-4" aria-hidden />
        </ButtonLink>
      </header>

      {pieces.length === 0 ? (
        <p className="mt-12 text-muted">{t.home.noGallery}</p>
      ) : (
        <ul className="mt-10 grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 lg:grid-cols-4">
          {pieces.map((p, i) => (
            <li key={p.src}>
              <button
                type="button"
                onClick={() => setActive(i)}
                className="group block w-full overflow-hidden rounded-xl bg-ink/5"
                aria-label={t.home.viewLarger(altOf(p))}
              >
                <img
                  src={p.thumb}
                  alt=""
                  loading={i < 8 ? 'eager' : 'lazy'}
                  width={600}
                  height={800}
                  className="aspect-[3/4] w-full object-cover transition duration-700 group-hover:scale-105"
                />
              </button>
            </li>
          ))}
        </ul>
      )}

      <Lightbox images={slides} index={active} onChange={setActive} />
    </Container>
  )
}
