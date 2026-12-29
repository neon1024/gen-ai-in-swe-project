import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { CategoryLabel, DateBlock } from './DateBlock'

const block = (ui: React.ReactElement) => render(ui).container.firstElementChild!

describe('DateBlock', () => {
  it('shows the day and month in the color of the category', () => {
    const element = block(<DateBlock category="SOCIAL" date="2027-01-04T12:00:00Z" />)
    expect(element).toHaveTextContent('4')
    expect(element).toHaveAttribute('data-category', 'social')
  })

  it('gives both spellings of a category the same color', () => {
    expect(block(<DateBlock category="Workshop" date={null} />)).toHaveAttribute('data-category', 'workshop')
  })

  it('falls back to "other" for a category it does not know', () => {
    expect(block(<DateBlock category="Hackathon" date={null} />)).toHaveAttribute('data-category', 'other')
  })

  it('shows no invented date when nothing is scheduled', () => {
    expect(block(<DateBlock category="SOCIAL" date={null} />)).toHaveTextContent(/^TBA$/)
  })

  it('is hidden from assistive technology, because the row states the full date', () => {
    expect(block(<DateBlock category="SOCIAL" date={null} />)).toHaveAttribute('aria-hidden', 'true')
  })
})

it('labels a category with text, not color alone', () => {
  render(<CategoryLabel category="SOCIAL">Social</CategoryLabel>)
  expect(screen.getByText('Social')).toBeInTheDocument()
})
