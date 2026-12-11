import type { ReactNode } from 'react'
import { ArrowRight, ArrowUpRight, CalendarCheck, MapPin } from 'lucide-react'
import { AccentEnd, ButtonLink, Container, FacebookIcon, InstagramIcon, Section } from '@/components/ui'
import { useI18n } from '@/i18n/useI18n'
import { studio } from '@/lib/config'

const mapsUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${studio.address.street}, ${studio.address.postalCode} ${studio.address.city}`)}`
const instagramHandle = studio.social.instagram?.match(/instagram\.com\/([^/?#]+)/)?.[1]

/** Contact is by email or Instagram; appointments are booked online. */
export function Contact() {
  const { t } = useI18n()
  return (
    <Section id="kontakt" eyebrow={t.home.contactEyebrow} title={t.home.contactTitle} intro={t.home.contactIntro}>
      <div className="grid gap-10 lg:grid-cols-[1.3fr_1fr] lg:gap-16">
        <div className="reveal">
          <p className="font-display text-xs font-semibold uppercase tracking-[0.24em] text-muted">{t.home.emailPhone}</p>
          <a
            href={`mailto:${studio.email}`}
            className="group mt-3 inline-flex max-w-full items-center gap-3 break-all font-display text-3xl font-bold tracking-tight transition-colors hover:text-gold sm:text-5xl"
          >
            {studio.email}
            <ArrowUpRight className="size-8 shrink-0 text-orange transition-transform duration-300 group-hover:-translate-y-1 group-hover:translate-x-1 sm:size-10" aria-hidden />
          </a>
        </div>
        <ul className="reveal divide-y divide-line border-y border-line">
          <InfoRow icon={<MapPin className="size-5" aria-hidden />} label={t.home.address} href={mapsUrl}>
            {studio.address.street}, {studio.address.postalCode} {studio.address.city}
          </InfoRow>
          {instagramHandle && (
            <InfoRow icon={<InstagramIcon className="size-5" aria-hidden />} label="Instagram" href={studio.social.instagram!}>
              @{instagramHandle}
            </InfoRow>
          )}
          {studio.social.facebook && (
            <InfoRow icon={<FacebookIcon className="size-5" aria-hidden />} label="Facebook" href={studio.social.facebook}>
              Facebook
            </InfoRow>
          )}
          <InfoRow icon={<CalendarCheck className="size-5" aria-hidden />} label={t.home.howEyebrow}>
            {t.home.appointmentsOnly}
          </InfoRow>
        </ul>
      </div>
    </Section>
  )
}

function InfoRow({ icon, label, href, children }: { icon: ReactNode; label: string; href?: string; children: ReactNode }) {
  const body = (
    <>
      <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-gold/15 text-gold">{icon}</span>
      <span className="min-w-0 flex-1">
        <span className="block font-display text-xs font-semibold uppercase tracking-[0.2em] text-muted">{label}</span>
        <span className="mt-0.5 block">{children}</span>
      </span>
      {href && <ArrowUpRight className="size-5 shrink-0 text-muted transition-colors group-hover:text-gold" aria-hidden />}
    </>
  )
  return (
    <li>
      {href ? (
        <a href={href} target="_blank" rel="noreferrer" className="group flex items-center gap-4 py-5 transition-colors hover:text-gold">
          {body}
        </a>
      ) : (
        <div className="flex items-center gap-4 py-5">{body}</div>
      )}
    </li>
  )
}

/** Closing call to action with a bounded checkerboard field (brand book 05). */
export function CtaBand() {
  const { t } = useI18n()
  return (
    <section aria-labelledby="cta-heading" className="grain relative overflow-hidden bg-paper py-20 sm:py-28">
      <span aria-hidden className="checker absolute inset-x-0 top-0 h-3.5 text-brand-olive" />
      <Container className="reveal flex flex-col items-start gap-8 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <p className="eyebrow mb-5">{studio.tagline}</p>
          <h2 id="cta-heading" className="max-w-3xl text-5xl font-bold uppercase leading-[0.92] sm:text-6xl lg:text-7xl">
            <AccentEnd text={t.home.ctaTitle} />
          </h2>
          <p className="mt-5 max-w-md text-lg text-muted">{t.home.ctaText}</p>
        </div>
        <ButtonLink to="/booking" size="lg" className="shrink-0">
          {t.common.bookTime} <ArrowRight className="size-5" aria-hidden />
        </ButtonLink>
      </Container>
    </section>
  )
}
