import { useState, type CSSProperties } from 'react'
import { ArrowRight } from 'lucide-react'
import { ButtonLink, Lightbox, Section } from '@/components/ui'
import { galleryImages } from '@/data/images'
import { useI18n } from '@/i18n/useI18n'
import { cn } from '@/utils/cn'

/** Off-white section: real work on a calm, light surface (brand book: «lyse flater»). */
export function Gallery() {
  const { t, lang } = useI18n()
  const [active, setActive] = useState<number | null>(null)
  const slides = galleryImages.map((img) => ({
    src: img.src,
    alt: img.alt[lang],
    caption: `${img.alt[lang]} · ${t.home.by(img.artist)}`,
  }))

  return (
    <Section
      id="arbeid"
      tone="light"
      eyebrow={t.home.galleryEyebrow}
      title={t.home.galleryTitle}
      intro={t.home.galleryIntro}
      aside={
        <ButtonLink to="/#artister" variant="outline">
          {t.home.meetArtists} <ArrowRight className="size-4" aria-hidden />
        </ButtonLink>
      }
    >
      <ul className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-3">
        {galleryImages.map((img, i) => (
          <li key={img.src} className={cn('reveal', i === 0 && 'lg:col-span-2 lg:row-span-2')} style={{ '--reveal-delay': `${(i % 3) * 0.08}s` } as CSSProperties}>
            <button
              type="button"
              onClick={() => setActive(i)}
              className="group relative block size-full overflow-hidden rounded-2xl bg-ink/5"
              aria-label={t.home.viewLarger(img.alt[lang])}
            >
              <img
                src={i === 0 ? img.src : img.thumb}
                alt=""
                loading="lazy"
                className="aspect-square size-full object-cover transition duration-[1.2s] ease-out-soft group-hover:scale-105"
              />
              <span className="absolute inset-x-0 bottom-0 flex items-center justify-between bg-gradient-to-t from-brand-black/85 to-transparent p-4 text-left font-display text-xs font-semibold uppercase tracking-[0.18em] text-offwhite opacity-0 transition-opacity duration-300 group-hover:opacity-100 group-focus-visible:opacity-100">
                {t.home.by(img.artist)}
                <ArrowRight className="size-4" aria-hidden />
              </span>
            </button>
          </li>
        ))}
      </ul>

      <Lightbox images={slides} index={active} onChange={setActive} />
    </Section>
  )
}
