import type { CSSProperties } from 'react'
import { Section } from '@/components/ui'
import { portfolios } from '@/data/portfolio'
import { useI18n } from '@/i18n/useI18n'
import { studio } from '@/lib/config'

// Two of the studio's own pieces (real work, per the brand book's photo direction).
const photos = [portfolios.shmoky?.[0], portfolios.shmoky?.[1]].filter((p) => p !== undefined)

export function About() {
  const { t, lang } = useI18n()
  return (
    <Section id="om-oss" className="overflow-hidden">
      <div className="grid items-center gap-14 lg:grid-cols-[1.05fr_1fr] lg:gap-20">
        <div className="reveal relative mx-auto w-full max-w-md lg:max-w-none">
          <span aria-hidden className="checker absolute -left-4 -top-4 size-20 rounded-md text-brand-olive sm:size-24" />
          {photos[0] && (
            <img src={photos[0].src} alt={photos[0].alt[lang]} loading="lazy" className="relative aspect-[4/5] w-[78%] rounded-card object-cover shadow-card" />
          )}
          {photos[1] && (
            <img
              src={photos[1].thumb}
              alt={photos[1].alt[lang]}
              loading="lazy"
              className="absolute -bottom-8 right-0 aspect-square w-[48%] rounded-card border-[6px] border-cream object-cover shadow-card"
            />
          )}
        </div>
        <div>
          <p className="eyebrow reveal mb-5">{t.home.aboutEyebrow}</p>
          <h2 id="om-oss-heading" className="reveal text-4xl font-bold uppercase leading-[0.95] sm:text-5xl lg:text-6xl">
            {t.home.aboutTitle}
          </h2>
          <div className="reveal mt-7 max-w-xl space-y-4 text-base leading-relaxed text-muted sm:text-lg">
            <p>{t.home.aboutP1(studio.name)}</p>
            <p>{t.home.aboutP2}</p>
          </div>
          <dl className="mt-12 grid gap-px overflow-hidden rounded-card border border-line bg-line sm:grid-cols-3">
            {t.home.values.map((v, i) => (
              <div key={v.title} className="reveal bg-cream p-5" style={{ '--reveal-delay': `${i * 0.1}s` } as CSSProperties}>
                <dt className="font-display text-sm font-bold uppercase tracking-[0.12em] text-gold">{v.title}</dt>
                <dd className="mt-2 text-sm leading-relaxed text-muted">{v.text}</dd>
              </div>
            ))}
          </dl>
        </div>
      </div>
    </Section>
  )
}
