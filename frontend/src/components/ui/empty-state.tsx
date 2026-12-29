import { type ReactNode } from 'react'

export function EmptyState({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div className="panel grid justify-items-start gap-3 py-10">
      <strong className="max-w-xl text-2xl leading-tight font-bold [font-stretch:82%]">{title}</strong>
      {children}
    </div>
  )
}
