import { Section } from '@/components/ui'
import { usePublicArtists, usePublicGalleries } from '@/hooks/usePublicCatalog'
import { useI18n } from '@/i18n/useI18n'
import { toArtistProfiles } from '@/lib/artistProfiles'
import { ArtistCard } from './ArtistCard'

export function ArtistsSection() {
  const { t } = useI18n()
  const artists = toArtistProfiles(usePublicArtists())
  const galleries = usePublicGalleries()

  return (
    <Section id="artister" eyebrow={t.home.artistsEyebrow} title={t.home.artistsTitle} intro={t.home.artistsIntro}>
      <div className="grid gap-8 md:grid-cols-2">
        {artists.map((a) => (
          <ArtistCard key={a.slug} artist={a} hasGallery={Boolean(galleries[a.slug]?.length)} />
        ))}
      </div>
    </Section>
  )
}
