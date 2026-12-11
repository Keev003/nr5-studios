import type { ReactNode } from 'react'
import { cn } from '@/utils/cn'
import { Container } from './Container'

interface SectionProps {
  id?: string
  eyebrow?: string
  title?: string
  intro?: ReactNode
  /** Header actions shown to the right of the title on wide screens. */
  aside?: ReactNode
  /** dark = black base · surface = raised black · light = off-white · olive = brand olive. */
  tone?: 'dark' | 'surface' | 'light' | 'olive'
  className?: string
  children: ReactNode
}

const tones = {
  dark: 'bg-cream text-ink',
  surface: 'bg-paper text-ink',
  light: 'theme-light bg-cream text-ink',
  olive: 'theme-olive bg-brand-olive text-offwhite',
}

/** Page section with the brand heading block (eyebrow, big headline, short intro) and generous rhythm. */
export function Section({ id, eyebrow, title, intro, aside, tone = 'dark', className, children }: SectionProps) {
  const headingId = id ? `${id}-heading` : undefined
  return (
    <section id={id} aria-labelledby={title ? headingId : undefined} className={cn('relative py-20 sm:py-28 lg:py-32', tones[tone], className)}>
      <Container>
        {(eyebrow || title || intro) && (
          <header className="reveal mb-12 flex flex-col gap-6 sm:mb-16 lg:flex-row lg:items-end lg:justify-between">
            <div className="max-w-3xl">
              {eyebrow && <p className="eyebrow mb-5">{eyebrow}</p>}
              {title && (
                <h2 id={headingId} className="text-4xl font-bold uppercase leading-[0.95] sm:text-5xl lg:text-6xl">
                  {title}
                </h2>
              )}
              {intro && <div className="mt-5 max-w-xl text-base leading-relaxed text-muted sm:text-lg">{intro}</div>}
            </div>
            {aside && <div className="shrink-0">{aside}</div>}
          </header>
        )}
        {children}
      </Container>
    </section>
  )
}
