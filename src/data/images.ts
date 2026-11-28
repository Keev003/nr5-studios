import type { Localized } from '@/i18n/localized'
import { portfolios } from './portfolio'

/**
 * Placeholder photography from Unsplash (free licence), now only the About
 * section. Replace it with a studio photo when one arrives.
 */
const unsplash = (id: string, width: number) =>
  `https://images.unsplash.com/photo-${id}?auto=format&fit=crop&w=${width}&q=75`

/** Hero loop from the studio's own event footage (public/videos, encoded with ffmpeg, no audio). */
export const heroVideo = {
  webm: '/videos/hero.webm',
  mp4: '/videos/hero.mp4',
  poster: '/videos/hero-poster.jpg',
} as const

export const images = {
  about: unsplash('1565058379802-bbe93b2f703a', 1200),
  // The studio's own artist photos (public/artists).
  shmoky: '/artists/shmoky.jpg',
  aj: '/artists/aj.jpg',
} as const

export interface GalleryImage {
  src: string
  thumb: string
  alt: Localized
  artist: string
}

/**
 * Homepage "Utvalgte tatoveringer": a hand-picked mix from the artists'
 * galleries (src/data/portfolio.ts). Numbers are the photo numbers there;
 * the first one is shown large on desktop.
 */
const featured: { artist: string; slug: string; pieces: number[] }[] = [
  { artist: 'Shmoky', slug: 'shmoky', pieces: [3, 6, 4, 9, 7, 5] },
]

export const galleryImages: GalleryImage[] = featured.flatMap(({ artist, slug, pieces }) =>
  pieces.map((n) => {
    const piece = portfolios[slug]?.[n - 1]
    if (!piece) throw new Error(`Missing gallery photo ${slug} #${n}`)
    return { ...piece, artist }
  }),
)
