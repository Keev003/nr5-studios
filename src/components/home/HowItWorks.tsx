import type { CSSProperties } from 'react'
import { ArrowRight } from 'lucide-react'
import { ButtonLink, Section } from '@/components/ui'
import { useI18n } from '@/i18n/useI18n'

/** Olive section (the brand's secondary base) with four numbered steps. */
export function HowItWorks() {
  const { t } = useI18n()
  return (
    <Section
      id="slik-booker-du"
      tone="olive"
      eyebrow={t.home.howEyebrow}
      title={t.home.howTitle}
      intro={t.home.howIntro}
      aside={
        <ButtonLink to="/booking" size="lg">
          {t.home.startBooking} <ArrowRight className="size-5" aria-hidden />
        </ButtonLink>
      }
    >
      <ol className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {t.home.howSteps.map(({ title, text }, i) => (
          <li
            key={title}
            className="reveal group relative flex flex-col rounded-card bg-brand-black/30 p-6 ring-1 ring-offwhite/10 transition-colors duration-300 hover:bg-brand-black/45 sm:p-7"
            style={{ '--reveal-delay': `${i * 0.1}s` } as CSSProperties}
          >
            {/* Decorative step number drawn with CSS so it is not read out or treated as body text. */}
            <span
              aria-hidden
              data-step={`0${i + 1}`}
              className="block font-display text-6xl font-bold leading-none tracking-tight text-gold before:content-[attr(data-step)]"
            />
            <h3 className="mt-10 font-display text-xl font-bold uppercase tracking-tight">{title}</h3>
            <p className="mt-2 text-sm leading-relaxed text-muted">{text}</p>
          </li>
        ))}
      </ol>
    </Section>
  )
}
