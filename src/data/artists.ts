import type { Localized } from '@/i18n/localized'
import { images } from './images'

/**
 * Static artist content for the homepage. The booking flow reads artists
 * from Supabase; `slug` matches the `artists.slug` column so links like
 * `/booking?artist=shmoky` keep working.
 */
export interface ArtistProfile {
  slug: string
  name: string
  role: Localized
  bio: Localized
  specialties: string[]
  image: string
}

export const artists: ArtistProfile[] = [
  {
    slug: 'shmoky',
    name: 'Shmoky',
    role: { nb: 'Grunnlegger og tatovør', en: 'Founder and tattoo artist' },
    bio: {
      nb: 'Shmoky jobber med fine line, script og realisme – fra tynne, presise linjer og personlig lettering til detaljerte motiver med dybde og myke skygger. Tar seg god tid til å finne riktig størrelse og plassering, så tatoveringen ser like skarp ut om mange år.',
      en: 'Shmoky works in fine line, script and realism – from thin, precise lines and personal lettering to detailed pieces with depth and soft shading. Takes the time to find the right size and placement, so your tattoo stays just as sharp for years to come.',
    },
    specialties: ['Fine line', 'Script', 'Realism'],
    image: images.shmoky,
  },
  {
    slug: 'aj',
    name: 'AJ',
    role: { nb: 'Tatovør', en: 'Tattoo artist' },
    bio: {
      nb: 'AJ har bakgrunn fra illustrasjon og lager detaljerte, finlinjede motiver med mye bevegelse. Perfekt for deg som vil ha noe delikat, personlig og tidløst – stort eller lite.',
      en: 'AJ comes from an illustration background and creates detailed fine-line designs full of movement. Perfect if you want something delicate, personal and timeless – big or small.',
    },
    specialties: ['Fine line', 'Botanical', 'Lettering'],
    image: images.aj,
  },
]

export const bookingLinkFor = (slug: string) => `/booking?artist=${encodeURIComponent(slug)}`
