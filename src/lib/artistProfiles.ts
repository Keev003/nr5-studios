import { artists as staticArtists, type ArtistProfile } from '@/data/artists'
import type { Artist } from '@/types/booking'

const GENERIC_ROLE = { nb: 'Tatovør', en: 'Tattoo artist' }

/**
 * Live artists (edited in the dashboard) win; the static profiles are the
 * fallback until data arrives, and supply the role line.
 */
export function toArtistProfiles(live: Artist[] | null): ArtistProfile[] {
  if (!live) return staticArtists
  return live.map((a) => {
    const fallback = staticArtists.find((s) => s.slug === a.slug)
    return {
      slug: a.slug,
      name: a.name,
      role: fallback?.role ?? GENERIC_ROLE,
      bio: { nb: a.bio || fallback?.bio.nb || '', en: a.bioEn || a.bio || fallback?.bio.en || '' },
      specialties: a.specialties,
      image: a.imageUrl || fallback?.image || '',
    }
  })
}
