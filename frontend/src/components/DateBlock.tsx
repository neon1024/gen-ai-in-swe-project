import type { ReactNode } from 'react'

const CATEGORIES = ['workshop', 'conference', 'training', 'social', 'competition']

/** Accepts both API spellings ("Workshop" and "WORKSHOP"). */
function categoryKey(category: string): string {
  const key = category.toLowerCase()
  return CATEGORIES.includes(key) ? key : 'other'
}

/** Day and month on the category color. Decorative: the row must also state the full date as text. */
export function DateBlock({ category, date }: { category: string; date: string | null }) {
  const start = date === null ? null : new Date(date)
  return (
    <div className="date-block category-fill" data-category={categoryKey(category)} aria-hidden="true">
      {start ? (
        <>
          <span className="date-block-day">{start.getDate()}</span>
          <span className="date-block-month">{start.toLocaleDateString(undefined, { month: 'short' })}</span>
        </>
      ) : (
        <span className="date-block-month">TBA</span>
      )}
    </div>
  )
}

export function CategoryLabel({ category, children }: { category: string; children: ReactNode }) {
  return <span className="category-label" data-category={categoryKey(category)}>{children}</span>
}
