import { useEffect, useRef } from 'react'
import { ChevronLeft, ChevronRight, X } from 'lucide-react'
import { useI18n } from '@/i18n/useI18n'

export interface LightboxImage {
  src: string
  alt: string
  caption?: string
}

interface LightboxProps {
  images: LightboxImage[]
  /** Index of the open image, or null when closed. */
  index: number | null
  onChange: (index: number | null) => void
}

/** Native <dialog> image viewer: focus trap, Escape to close, arrow keys to step. */
export function Lightbox({ images, index, onChange }: LightboxProps) {
  const { t } = useI18n()
  const dialogRef = useRef<HTMLDialogElement>(null)
  const count = images.length
  const current = index === null ? null : images[index]

  useEffect(() => {
    const dialog = dialogRef.current
    if (!dialog || typeof dialog.showModal !== 'function') return
    if (index !== null && !dialog.open) dialog.showModal()
    if (index === null && dialog.open) dialog.close()
  }, [index])

  const step = (delta: number) => index !== null && onChange((index + delta + count) % count)
  const button = 'flex size-12 items-center justify-center rounded-full bg-offwhite/10 text-offwhite hover:bg-offwhite/20'

  return (
    <dialog
      ref={dialogRef}
      onClose={() => onChange(null)}
      onKeyDown={(e) => {
        if (e.key === 'ArrowRight') step(1)
        if (e.key === 'ArrowLeft') step(-1)
      }}
      onClick={(e) => e.target === e.currentTarget && onChange(null)}
      aria-label={t.home.lightbox}
      className="m-auto max-h-none max-w-none bg-transparent p-0 backdrop:bg-brand-black/95"
    >
      {current && (
        <figure className="relative flex max-h-[92svh] w-[min(92vw,1100px)] flex-col items-center">
          <img src={current.src} alt={current.alt} className="max-h-[78svh] w-auto rounded-xl object-contain" />
          <figcaption className="mt-3 text-center text-sm text-offwhite/80">
            {current.caption ?? current.alt} ({(index ?? 0) + 1}/{count})
          </figcaption>
          <div className="mt-4 flex gap-3">
            {count > 1 && (
              <button type="button" onClick={() => step(-1)} aria-label={t.home.previousImage} className={button}>
                <ChevronLeft className="size-6" aria-hidden />
              </button>
            )}
            <button type="button" onClick={() => onChange(null)} aria-label={t.common.close} className={button}>
              <X className="size-6" aria-hidden />
            </button>
            {count > 1 && (
              <button type="button" onClick={() => step(1)} aria-label={t.home.nextImage} className={button}>
                <ChevronRight className="size-6" aria-hidden />
              </button>
            )}
          </div>
        </figure>
      )}
    </dialog>
  )
}
