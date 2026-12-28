import { cn } from '../../lib/utils'

export type ButtonVariant = 'default' | 'destructive' | 'ghost' | 'outline' | 'outline-destructive'
export type ButtonSize = 'default' | 'sm'

const variants: Record<ButtonVariant, string> = {
  default: 'bg-primary text-primary-foreground hover:bg-secondary-foreground',
  destructive: 'bg-destructive text-destructive-foreground hover:bg-destructive/90',
  ghost: 'text-foreground hover:bg-muted',
  outline: 'border border-input bg-card text-foreground hover:border-primary hover:bg-accent',
  'outline-destructive': 'border border-destructive bg-card text-destructive hover:bg-destructive-soft',
}

// 44px touch targets on phones, slightly denser on larger screens.
const sizes: Record<ButtonSize, string> = {
  default: 'min-h-11 px-4 py-2',
  sm: 'min-h-11 px-3 py-1.5 sm:min-h-9',
}

/** Button look for links; use the Button component for actions. */
export function buttonClass(variant: ButtonVariant = 'default', size: ButtonSize = 'default'): string {
  return cn(
    'inline-flex shrink-0 items-center justify-center gap-2 rounded-md text-sm font-semibold transition-colors disabled:pointer-events-none disabled:opacity-50',
    variants[variant],
    sizes[size],
  )
}
