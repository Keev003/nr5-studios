import { useEffect, useState } from 'react'
import { useLocation } from 'react-router-dom'
import { ArrowRight } from 'lucide-react'
import { ButtonLink } from '@/components/ui'
import { useI18n } from '@/i18n/useI18n'
import { cn } from '@/utils/cn'

/** Phones: a «Book time» bar slides up from the bottom once the visitor has scrolled past the hero. */
export function MobileBookBar() {
  const { t } = useI18n()
  const { pathname } = useLocation()
  const [visible, setVisible] = useState(false)
  // Pages that are themselves about booking don't need the shortcut.
  const hidden = pathname.startsWith('/booking') || pathname.startsWith('/avbestill')

  useEffect(() => {
    const onScroll = () => setVisible(window.scrollY > window.innerHeight * 0.7)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  if (hidden) return null
  return (
    <div
      aria-hidden={!visible}
      inert={!visible}
      className={cn(
        'fixed inset-x-0 bottom-0 z-30 border-t border-line bg-cream/90 px-4 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-3 backdrop-blur-lg transition-transform duration-500 ease-out-soft md:hidden',
        visible ? 'translate-y-0' : 'translate-y-full',
      )}
    >
      <ButtonLink to="/booking" size="lg" className="w-full">
        {t.common.bookTime} <ArrowRight className="size-5" aria-hidden />
      </ButtonLink>
    </div>
  )
}
