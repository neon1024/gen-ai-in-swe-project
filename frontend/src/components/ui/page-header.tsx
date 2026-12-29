import { type ReactNode } from 'react'
import { categoryKey } from '../../lib/category'

/** Full-width masthead: title, optional line above it, description, actions and extra content. */
export function PageHeader({ title, above, lede, actions, category, children }: {
  title: ReactNode; above?: ReactNode; lede?: ReactNode; actions?: ReactNode; category?: string; children?: ReactNode
}) {
  return (
    <header className="masthead" data-category={category && categoryKey(category)}>
      <div className="masthead-row">
        <div className="min-w-0">
          {above && <div className="mb-4 flex flex-wrap items-center gap-x-5 gap-y-2">{above}</div>}
          <h1>{title}</h1>
          {lede && <p className="masthead-lede">{lede}</p>}
        </div>
        {actions && <div className="flex flex-wrap gap-2 text-foreground">{actions}</div>}
      </div>
      {children}
    </header>
  )
}
