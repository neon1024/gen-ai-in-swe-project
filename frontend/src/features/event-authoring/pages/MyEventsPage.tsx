import { useEffect, useState } from 'react'
import { Link } from 'react-router'
import { ChevronRight } from 'lucide-react'
import { CategoryLabel, DateBlock } from '../../../components/DateBlock'
import { buttonClass } from '../../../components/ui/button-class'
import { EmptyState } from '../../../components/ui/empty-state'
import { PageHeader } from '../../../components/ui/page-header'
import { listEvents, type AuthoringEvent } from '../api/authoring'
import { useRun } from '../lib/helpers'
import { ErrorBox } from '../components/ErrorBox'
import { organizationMembershipApi } from '../../organization-membership/api/organizationMembershipService'

const fmt = (iso: string) => new Date(iso).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' })

function firstStart(event: AuthoringEvent): string | null {
  const starts = event.activities.filter((a) => !a.cancelled).map((a) => a.start).sort()
  return starts[0] ?? null
}

function EventList({ title, events, organizationNames }: {
  title: string; events: AuthoringEvent[]; organizationNames: Record<string, string>
}) {
  if (events.length === 0) return null
  return (
    <section aria-label={title}>
      <h2 className="mb-3">{title} ({events.length})</h2>
      <ul className="row-list">
        {events.map((event) => {
          const start = firstStart(event)
          return (
            <li key={event.id} className="event-row">
              <DateBlock category={event.category} date={start} />
              <Link to={`/authoring/events/${event.id}`} className="event-row-link event-row-body">
                <span className="font-display text-[1.0625rem] font-semibold">{event.title}</span>
                <span className="block">{organizationNames[event.organizationRef] ?? 'Organization'}</span>
                <span className="meta mt-1 flex flex-wrap gap-x-4 gap-y-1">
                  <CategoryLabel category={event.category}>{event.category}</CategoryLabel>
                  <span>{event.activities.length} {event.activities.length === 1 ? 'activity' : 'activities'}</span>
                  {start && <span>starts {fmt(start)}</span>}
                </span>
              </Link>
              <ChevronRight size={20} className="text-muted-foreground" aria-hidden="true" />
            </li>
          )
        })}
      </ul>
    </section>
  )
}

/** Drafts and published events the user may edit, so drafts can be finished before publishing. */
export function MyEventsPage() {
  const { error, run } = useRun()
  const [events, setEvents] = useState<AuthoringEvent[] | null>(null)
  const [organizationNames, setOrganizationNames] = useState<Record<string, string>>({})

  useEffect(() => {
    let current = true
    void run(async () => {
      const [list, organizations] = await Promise.all([listEvents(), organizationMembershipApi.listOrganizations()])
      if (!current) return
      setEvents(list)
      setOrganizationNames(Object.fromEntries(organizations.map((o) => [o.id, o.name])))
    })
    return () => { current = false }
    // run is recreated each render; load once on mount.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const drafts = events?.filter((e) => e.state === 'Draft') ?? []
  const published = events?.filter((e) => e.state === 'Published') ?? []

  return (
    <main className="page page-narrow space-y-8">
      <PageHeader
        title="My events"
        lede="Finish your drafts and publish them, or update published events."
        actions={<Link to="/authoring/events/new" className={buttonClass()}>New event</Link>}
      />
      <ErrorBox error={error} />
      {events === null && !error && <p role="status">Loading…</p>}
      {events?.length === 0 && (
        <EmptyState title="You have no events yet.">
          <Link to="/authoring/events/new" className="text-link">Create an event</Link>
        </EmptyState>
      )}
      <EventList title="Drafts" events={drafts} organizationNames={organizationNames} />
      <EventList title="Published" events={published} organizationNames={organizationNames} />
    </main>
  )
}
