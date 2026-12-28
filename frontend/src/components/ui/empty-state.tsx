import { type ReactNode } from 'react'

export function EmptyState({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div className="panel grid justify-items-center gap-2 px-6 py-12 text-center">
      <strong className="font-display text-lg font-semibold">{title}</strong>
      {children}
    </div>
  )
}
