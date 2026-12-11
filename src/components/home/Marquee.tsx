import { Spark } from '@/components/ui'
import { useI18n } from '@/i18n/useI18n'

/** Slightly tilted champagne band with the signature words scrolling past. Decorative only. */
export function Marquee() {
  const { t } = useI18n()
  const words = t.home.marquee
  // Two identical halves so the loop (translate -50%) is seamless.
  const half = [...words, ...words]
  return (
    <div aria-hidden className="relative z-10 -my-3 overflow-hidden py-3">
      <div className="-mx-6 -rotate-[1.4deg] bg-gold py-4 text-brand-black shadow-[0_20px_40px_-24px_rgb(201_174_106/0.6)] sm:py-5">
        <div className="flex w-max animate-marquee motion-reduce:animate-none">
          {[0, 1].map((copy) => (
            <div key={copy} className="flex shrink-0">
              {half.map((w, i) => (
                <span key={`${copy}-${i}`} className="flex items-center gap-8 px-4 font-display text-2xl font-bold uppercase tracking-tight sm:gap-10 sm:px-5 sm:text-4xl">
                  {w}
                  <Spark className={i % 3 === 2 ? 'size-5 text-orange sm:size-6' : 'size-5 sm:size-6'} />
                </span>
              ))}
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
