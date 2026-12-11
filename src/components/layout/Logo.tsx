import { Link } from 'react-router-dom'
import { useI18n } from '@/i18n/useI18n'
import { studio } from '@/lib/config'
import { cn } from '@/utils/cn'
import { logoFiles } from './logoFiles'

/**
 * Header/footer logo. `mark` is NR.5 alone (small sizes), `full` adds STUDIOS.
 * Gold on the dark website; olive on the light dashboard, where gold is too faint.
 */
export function Logo({ className, variant = 'mark', tone = 'gold' }: { className?: string; variant?: 'mark' | 'full'; tone?: 'gold' | 'olive' }) {
  const { t } = useI18n()
  const src = variant === 'full' ? logoFiles.fullSmall : tone === 'olive' ? logoFiles.markOlive : logoFiles.markGold
  return (
    <Link to="/" className={cn('inline-flex shrink-0 items-center', className)}>
      <img
        src={src}
        alt={studio.name}
        className={cn('w-auto', variant === 'full' ? 'h-16' : 'h-8 sm:h-9')}
        width={variant === 'full' ? 480 : 400}
        height={variant === 'full' ? 204 : 138}
      />
      <span className="sr-only"> – {t.common.toFrontPage}</span>
    </Link>
  )
}
