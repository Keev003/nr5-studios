/**
 * Studio-wide settings. Change the studio name, contact details and policy
 * defaults here — every page reads from this file.
 * Business rules that staff must be able to change at runtime (prices, fees,
 * age limits) live in Supabase; these are only display fallbacks.
 */
export const studio = {
  name: 'NR.5 Studios',
  shortName: 'NR.5 STUDIOS',
  /** Champagne-gold logo with transparent background (made from the brand master). Swap for an SVG when the vector file arrives. */
  logoUrl: '/brand/nr5-logo-gold-sm.webp' as string | null,
  tagline: 'Tattoo — Art — Culture',
  address: { street: 'Ammerudveien 22', postalCode: '0958', city: 'Oslo' },
  email: 'contact@nr5studios.no',
  /**
   * Opening hours in the footer – hidden while empty. Example:
   *   { days: 'weekdays', hours: '10:00–18:00' }, { days: 'saturday', hours: '11:00–16:00' }, { days: 'sunday', hours: null }
   * `days` is 'weekdays' | 'saturday' | 'sunday'; `hours: null` shows «Stengt».
   */
  openingHours: [] as { days: 'weekdays' | 'saturday' | 'sunday'; hours: string | null }[],
  /** Full profile links, e.g. 'https://www.instagram.com/nr5studios'. Icons only show for links that are set. */
  social: {
    instagram: 'https://www.instagram.com/nr5studios/' as string | null,
    facebook: null as string | null,
  },
  timeZone: 'Europe/Oslo',
} as const

export const bookingDefaults = {
  cancellationDeadlineHours: 48,
  lateCancellationHours: 24,
  lateCancellationPercent: 50,
  policyVersion: '2026-11-04',
  minimumAge: 18,
  /** Empty until the studio adds its consent form (Dashboard → Studio). Until then the studio sends it by email. */
  guardianConsentFormUrl: '',
} as const
