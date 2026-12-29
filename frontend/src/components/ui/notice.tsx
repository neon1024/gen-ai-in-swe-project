import { type ComponentProps } from 'react'
import { CircleAlert, CircleCheck, Info } from 'lucide-react'
import { cn } from '../../lib/utils'

const tones = {
  error: { icon: CircleAlert, className: 'bg-destructive-soft text-destructive', role: 'alert' },
  success: { icon: CircleCheck, className: 'bg-success-soft text-success', role: 'status' },
  info: { icon: Info, className: 'bg-muted text-foreground', role: undefined },
}

export function Notice({ tone, className, children, ...props }: ComponentProps<'div'> & { tone: keyof typeof tones }) {
  const { icon: Icon, className: toneClass, role } = tones[tone]
  return (
    <div role={role} className={cn('my-4 flex items-start gap-2.5 border-l-4 border-current px-4 py-3 font-medium', toneClass, className)} {...props}>
      <Icon size={18} className="mt-0.5 shrink-0" aria-hidden="true" />
      <div className="min-w-0">{children}</div>
    </div>
  )
}
