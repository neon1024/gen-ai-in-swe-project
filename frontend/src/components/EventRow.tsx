import type { ReactNode } from 'react'
import { CategoryLabel, DateBlock } from './DateBlock'

/** One line of the programme. Pass a link with the `event-row-link` class as title to make the whole row clickable. */
export function EventRow({ as: Element = 'li', category, categoryLabel, date, title, organization, children }: {
  as?: 'li' | 'div'
  category: string
  categoryLabel: string
  date: string | null
  title: ReactNode
  organization: ReactNode
  children?: ReactNode
}) {
  return (
    <Element className="event-row">
      <DateBlock category={category} date={date} />
      <div className="event-row-body">
        <div>
          <div className="event-row-title">{title}</div>
          <p className="mt-1.5">{organization}</p>
        </div>
        <div className="event-row-facts">
          <CategoryLabel category={category}>{categoryLabel}</CategoryLabel>
          {children}
        </div>
      </div>
    </Element>
  )
}
