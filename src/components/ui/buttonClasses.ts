import { cn } from '@/utils/cn'

export type ButtonVariant = 'primary' | 'secondary' | 'outline' | 'ghost' | 'danger'
export type ButtonSize = 'sm' | 'md' | 'lg'

// Pill buttons that lift slightly on hover; a trailing arrow icon nudges forward.
const base =
  'group/btn inline-flex items-center justify-center gap-2 rounded-full font-display font-semibold tracking-wide select-none ' +
  'transition-[background-color,border-color,color,box-shadow,transform] duration-300 ease-out-soft ' +
  'disabled:cursor-not-allowed disabled:opacity-50 disabled:translate-y-0 disabled:shadow-none ' +
  '[&>svg:last-child:not(:first-child)]:transition-transform [&>svg:last-child:not(:first-child)]:duration-300 hover:[&>svg:last-child:not(:first-child)]:translate-x-0.5'

const lift = 'enabled:hover:-translate-y-0.5 [&:is(a)]:hover:-translate-y-0.5'

const variants: Record<ButtonVariant, string> = {
  primary: cn('bg-olive text-paper hover:bg-olive-dark hover:shadow-[0_14px_30px_-14px_var(--color-olive)]', lift),
  secondary: cn('bg-ink text-paper hover:bg-ink/85', lift),
  outline: 'border border-ink/25 bg-transparent text-ink hover:border-ink hover:bg-ink/5',
  ghost: 'bg-transparent text-ink hover:bg-ink/5',
  danger: 'bg-danger text-paper hover:bg-danger/90',
}

// Every size keeps a ≥44px touch target except `sm`, used only in dense desktop UI.
const sizes: Record<ButtonSize, string> = {
  sm: 'h-9 px-4 text-sm',
  md: 'h-11 px-6 text-sm',
  lg: 'h-14 px-8 text-base',
}

export function buttonClasses(variant: ButtonVariant = 'primary', size: ButtonSize = 'md', className?: string) {
  return cn(base, variants[variant], sizes[size], className)
}
