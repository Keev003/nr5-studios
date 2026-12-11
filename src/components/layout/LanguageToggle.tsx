import { useI18n } from '@/i18n/useI18n'
import { cn } from '@/utils/cn'

/** NO ⇄ EN switch. Shows the language you'll switch *to*. */
export function LanguageToggle({ className }: { className?: string }) {
  const { t, toggle } = useI18n()
  return (
    <button
      type="button"
      onClick={toggle}
      title={t.meta.switchTo}
      className={cn(
        'inline-flex h-11 min-w-11 items-center justify-center rounded-full px-3 font-display text-xs font-semibold uppercase tracking-[0.2em] text-ink transition-colors hover:text-gold',
        className,
      )}
    >
      <span lang={t.meta.switchLabel === 'EN' ? 'en' : 'nb'}>{t.meta.switchLabel}</span>
      <span className="sr-only"> – {t.meta.switchTo}</span>
    </button>
  )
}
