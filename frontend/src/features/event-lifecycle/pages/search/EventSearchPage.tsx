import { useEffect, useState, type FormEvent } from 'react'
import { Link, useSearchParams } from 'react-router'
import { ChevronRight } from 'lucide-react'
import { ApiError } from '../../../../lib/api/client'
import { searchEvents } from '../../api/discovery'
import type { EventCategory, EventSearchResult } from '../../api/types'
import { CATEGORY_LABELS } from '../../lib/categories'
import { Button } from '../../../../components/ui/button'
import { Input } from '../../../../components/ui/input'
import { Notice } from '../../../../components/ui/notice'
import { EmptyState } from '../../../../components/ui/empty-state'
import { PageHeader } from '../../../../components/ui/page-header'
import { CategoryLabel, DateBlock } from '../../../../components/DateBlock'

const CATEGORIES = Object.keys(CATEGORY_LABELS) as EventCategory[]

function parseDate(value: string, endOfDay: boolean): string | undefined {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value)
  if (!match) {
    return undefined
  }
  const [, year, month, day] = match.map(Number)
  const date = endOfDay
    ? new Date(year, month - 1, day, 23, 59, 59, 999)
    : new Date(year, month - 1, day, 0, 0, 0, 0)
  return date.toISOString()
}

function formatStart(iso: string | null): string {
  if (iso === null) {
    return 'Not scheduled'
  }
  return new Date(iso).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' })
}

export function EventSearchPage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const q = searchParams.get('q') ?? ''
  const from = searchParams.get('from') ?? ''
  const to = searchParams.get('to') ?? ''
  const organizationId = searchParams.get('organizationId') ?? ''
  const category = searchParams.get('category') ?? ''
  const parsedPage = Number.parseInt(searchParams.get('page') ?? '0', 10)
  const page = Number.isInteger(parsedPage) && parsedPage > 0 ? parsedPage : 0

  const [form, setForm] = useState({ q, from, to, organizationId, category })
  const filtered = Boolean(q || from || to || organizationId || category)
  const [result, setResult] = useState<EventSearchResult | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let current = true
    searchEvents({
      q: q.trim(),
      from: parseDate(from, false),
      to: parseDate(to, true),
      organizationId,
      category: (CATEGORIES as string[]).includes(category) ? (category as EventCategory) : undefined,
      page: page > 0 ? page : undefined,
    })
      .then((data) => {
        if (current) {
          setResult(data)
          setError(null)
        }
      })
      .catch((e: unknown) => {
        if (current) {
          setError(e instanceof ApiError ? e.message : 'Something went wrong. Please try again.')
        }
      })
    return () => {
      current = false
    }
  }, [q, from, to, organizationId, category, page])

  function submit(e: FormEvent) {
    e.preventDefault()
    const next = new URLSearchParams()
    const values = { ...form, q: form.q.trim() }
    for (const [key, value] of Object.entries(values)) {
      if (value) {
        next.set(key, value)
      }
    }
    setSearchParams(next)
  }

  function goToPage(target: number) {
    const next = new URLSearchParams(searchParams)
    if (target > 0) {
      next.set('page', String(target))
    } else {
      next.delete('page')
    }
    setSearchParams(next)
  }

  return (
    <main className="page">
      <PageHeader title="Events" lede="Browse workshops, talks, and gatherings across campus." />
      <form onSubmit={submit} className="panel search-form">
        <label className="field-label search-keyword">
          Keyword
          <Input value={form.q} onChange={(e) => setForm({ ...form, q: e.target.value })} placeholder="Try “design”, “music”, or “career”" />
        </label>
        <label className="field-label">
          From
          <Input type="date" value={form.from} onChange={(e) => setForm({ ...form, from: e.target.value })} />
        </label>
        <label className="field-label">
          To
          <Input type="date" value={form.to} onChange={(e) => setForm({ ...form, to: e.target.value })} />
        </label>
        <label className="field-label">
          Organization
          <select
            className="control"
            value={form.organizationId}
            onChange={(e) => setForm({ ...form, organizationId: e.target.value })}
          >
            <option value="">All organizations</option>
            {result?.organizations.map((o) => (
              <option key={o.id} value={o.id}>
                {o.name}
              </option>
            ))}
          </select>
        </label>
        <label className="field-label">
          Category
          <select className="control" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}>
            <option value="">All categories</option>
            {CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {CATEGORY_LABELS[c]}
              </option>
            ))}
          </select>
        </label>
        <Button type="submit" className="search-submit">
          Search
        </Button>
      </form>

      {error && (
        <Notice tone="error">{error}</Notice>
      )}

      {!error && result && result.items.length === 0 && (
        filtered ? (
          <EmptyState title="No events match your search."><p>Try a broader keyword or remove a filter.</p></EmptyState>
        ) : (
          <EmptyState title="No upcoming events yet."><p>Published events appear here as soon as they are scheduled.</p></EmptyState>
        )
      )}

      {!error && result && result.items.length > 0 && (
        <h2 className="mb-3">{filtered ? 'Search results' : 'Upcoming events'}</h2>
      )}

      {!error && result && result.items.length > 0 && (
        <ul className="row-list">
          {result.items.map((event) => (
            <li key={event.id} className="event-row">
              <DateBlock category={event.category} date={event.nextActivityStartsAt} />
              <div className="event-row-body">
                {/* shortcut: links to the lifecycle view until the participant event-details API (US-26) exists. */}
                <h3><Link className="event-row-link" to={`/events/${event.id}/lifecycle`}>{event.title}</Link></h3>
                <p>{event.organizationName}</p>
                <p className="meta mt-1 flex flex-wrap gap-x-4 gap-y-1">
                  <CategoryLabel category={event.category}>{CATEGORY_LABELS[event.category]}</CategoryLabel>
                  {event.nextActivityStartsAt === null ? (
                    <span>{formatStart(null)}</span>
                  ) : (
                    <time dateTime={event.nextActivityStartsAt}>{formatStart(event.nextActivityStartsAt)}</time>
                  )}
                </p>
              </div>
              <ChevronRight size={20} className="text-muted-foreground" aria-hidden="true" />
            </li>
          ))}
        </ul>
      )}

      {!error && result && result.items.length > 0 && (
        <nav aria-label="Pagination" className="pagination">
          <Button
            type="button"
            disabled={page <= 0}
            onClick={() => goToPage(page - 1)}
            variant="outline"
          >
            Previous
          </Button>
          <span className="meta">
            Page {page + 1} of {Math.max(1, Math.ceil(result.totalItems / result.size))}
          </span>
          <Button
            type="button"
            disabled={(page + 1) * result.size >= result.totalItems}
            onClick={() => goToPage(page + 1)}
            variant="outline"
          >
            Next
          </Button>
        </nav>
      )}
    </main>
  )
}
