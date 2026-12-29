import { type HTMLAttributes } from 'react'
import { cn } from '../../lib/utils'

export type BadgeVariant = 'default' | 'success' | 'warning' | 'destructive'

const variants: Record<BadgeVariant, string> = {
  default: 'text-muted-foreground',
  success: 'text-success',
  warning: 'text-warning',
  destructive: 'text-destructive',
}

export function Badge({ className, variant = 'default', ...props }: HTMLAttributes<HTMLSpanElement> & { variant?: BadgeVariant }) {
  return <span className={cn('inline-flex w-fit items-center rounded-sm border border-current bg-card px-2 py-0.5 text-sm font-semibold', variants[variant], className)} {...props} />
}
