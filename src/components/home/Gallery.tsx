import { useState } from 'react'
import { Lightbox, Section } from '@/components/ui'
import { galleryImages } from '@/data/images'
import { useI18n } from '@/i18n/useI18n'
import { cn } from '@/utils/cn'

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
      tone="ink"
      eyebrow={t.home.galleryEyebrow}
      title={t.home.galleryTitle}
      intro={t.home.galleryIntro}
    >
      <ul className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-3">
        {galleryImages.map((img, i) => (
          <li key={img.src} className={cn(i === 0 && 'lg:col-span-2 lg:row-span-2')}>
            <button
              type="button"
              onClick={() => setActive(i)}
              className="group relative block size-full overflow-hidden rounded-xl"
              aria-label={t.home.viewLarger(img.alt[lang])}
            >
              <img
                src={i === 0 ? img.src : img.thumb}
                alt=""
                loading="lazy"
                className="aspect-square size-full object-cover transition duration-700 group-hover:scale-105"
              />
              <span className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-ink/80 to-transparent p-4 text-left text-sm opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100">
                {t.home.by(img.artist)}
              </span>
            </button>
          </li>
        ))}
      </ul>

      <Lightbox images={slides} index={active} onChange={setActive} />
    </Section>
  )
}
