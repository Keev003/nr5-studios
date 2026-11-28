import { useEffect, useRef, useState } from 'react'
import { Pause, Play } from 'lucide-react'
import { heroVideo } from '@/data/images'
import { usePrefersStill } from '@/hooks/useReducedData'
import { useI18n } from '@/i18n/useI18n'
import { cn } from '@/utils/cn'

/**
 * Silent looping hero video. Full-bleed behind the text on small screens; an
 * upright framed clip beside the text on large screens (the footage is 9:16).
 * Shows the poster still for reduced motion / data saving, pauses off-screen,
 * and has a pause button (WCAG 2.2.2: moving content over 5 s must be stoppable).
 */
export function HeroVideo({ className, backdrop = false }: { className?: string; backdrop?: boolean }) {
  const { t } = useI18n()
  const still = usePrefersStill()
  const ref = useRef<HTMLVideoElement>(null)
  const [paused, setPaused] = useState(false)
  const userPaused = useRef(false)

  // React does not reliably render the `muted` attribute, which mobile Safari needs for autoplay.
  useEffect(() => {
    const video = ref.current
    if (!video || still) return
    video.muted = true
    video.play().catch(() => setPaused(true))

    // Save battery and CPU: stop decoding while the hero is scrolled out of view.
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry) return
      if (entry.isIntersecting && !userPaused.current) void video.play().catch(() => {})
      else if (!entry.isIntersecting) video.pause()
    })
    observer.observe(video)
    return () => observer.disconnect()
  }, [still])

  const toggle = () => {
    const video = ref.current
    if (!video) return
    if (video.paused) {
      userPaused.current = false
      void video.play()
      setPaused(false)
    } else {
      userPaused.current = true
      video.pause()
      setPaused(true)
    }
  }

  return (
    <div className={cn('overflow-hidden bg-ink', !className?.includes('absolute') && 'relative', className)}>
      {still ? (
        <>
          <img src={heroVideo.poster} alt="" className={cn('size-full object-cover', backdrop && 'opacity-60')} />
          {backdrop && <div aria-hidden className="absolute inset-0 bg-gradient-to-t from-ink via-ink/40 to-ink/20" />}
        </>
      ) : (
        <>
          <video
            ref={ref}
            className={cn('size-full object-cover', backdrop && 'opacity-60')}
            poster={heroVideo.poster}
            autoPlay
            muted
            loop
            playsInline
            preload="auto"
            aria-hidden
            tabIndex={-1}
            disablePictureInPicture
          >
            <source src={heroVideo.webm} type="video/webm" />
            <source src={heroVideo.mp4} type="video/mp4" />
          </video>
          {/* As a backdrop the text sits on top, so darken it for contrast. */}
          {backdrop && <div aria-hidden className="absolute inset-0 bg-gradient-to-t from-ink via-ink/40 to-ink/20" />}
          <button
            type="button"
            onClick={toggle}
            aria-label={paused ? t.home.playVideo : t.home.pauseVideo}
            title={paused ? t.home.playVideo : t.home.pauseVideo}
            className="absolute bottom-4 right-4 z-20 flex size-11 items-center justify-center rounded-full bg-ink/60 text-paper backdrop-blur transition-colors hover:bg-ink/80"
          >
            {paused ? <Play className="size-4" aria-hidden /> : <Pause className="size-4" aria-hidden />}
          </button>
        </>
      )}
    </div>
  )
}
