import { type ReactNode } from 'react'

/** Page title with an optional line above it, a description, and actions on the right. */
export function PageHeader({ title, above, lede, actions }: { title: ReactNode; above?: ReactNode; lede?: ReactNode; actions?: ReactNode }) {
  return (
    <header className="mb-7 flex flex-wrap items-end justify-between gap-4">
      <div className="min-w-0">
        {above && <div className="mb-3">{above}</div>}
        <h1>{title}</h1>
        {lede && <p className="lede">{lede}</p>}
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </header>
  )
}
