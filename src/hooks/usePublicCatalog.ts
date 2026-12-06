import { useEffect, useState } from 'react'
import { portfolios as staticPortfolios, type PortfolioImage } from '@/data/portfolio'
import type { Artist, StudioSettings } from '@/types/booking'

/**
 * Live artists/settings for public pages that render before the booking
 * code is loaded. The data layer is imported lazily to keep the homepage light;
 * callers fall back to static content until (or unless) data arrives.
 */
export function usePublicArtists(): Artist[] | null {
  const [artists, setArtists] = useState<Artist[] | null>(null)
  useEffect(() => {
    let active = true
    import('@/services/bookingRepository')
      .then(({ bookingRepository }) => bookingRepository.listArtists())
      .then((rows) => active && setArtists(rows))
      .catch(() => {})
    return () => {
      active = false
    }
  }, [])
  return artists
}

export function usePublicSettings(): StudioSettings | null {
  const [settings, setSettings] = useState<StudioSettings | null>(null)
  useEffect(() => {
    let active = true
    import('@/services/bookingRepository')
      .then(({ bookingRepository }) => bookingRepository.getSettings())
      .then((s) => active && setSettings(s))
      .catch(() => {})
    return () => {
      active = false
    }
  }, [])
  return settings
}

/**
 * Artists' galleries (edited in the dashboard), keyed by slug. Falls back to the
 * photos that ship with the site while loading, if the request fails, and in tests.
 */
export function usePublicGalleries(): Record<string, PortfolioImage[]> {
  const [galleries, setGalleries] = useState<Record<string, PortfolioImage[]>>(staticPortfolios)
  useEffect(() => {
    if (import.meta.env.MODE === 'test') return
    let active = true
    import('@/services/portfolioApi')
      .then(({ listPublicGalleries }) => listPublicGalleries())
      .then((rows) => active && setGalleries(rows))
      .catch(() => {})
    return () => {
      active = false
    }
  }, [])
  return galleries
}
