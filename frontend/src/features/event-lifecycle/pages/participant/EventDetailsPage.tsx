import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router'
import { Button } from '../../../../components/ui/button'
import { buttonClass } from '../../../../components/ui/button-class'
import { Notice } from '../../../../components/ui/notice'
import { PageHeader } from '../../../../components/ui/page-header'
import { Badge, type BadgeVariant } from '../../../../components/ui/badge'
import { ApiError } from '../../../../lib/api/client'
import { getEventDetails, signup } from '../../api/participant'
import type { EventActivity, EventDetail } from '../../api/types'

const status: Record<EventActivity['registrationStatus'], string> = { NOT_YET_OPEN: 'Not yet open', OPEN: 'Open', FULL: 'Full', CLOSED: 'Closed' }
const badges: Record<EventActivity['registrationStatus'], BadgeVariant> = { NOT_YET_OPEN: 'default', OPEN: 'success', FULL: 'warning', CLOSED: 'destructive' }
function date(value: string) { return new Date(value).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' }) }

export function EventDetailsPage() {
  const { eventId = '' } = useParams()
  const [event, setEvent] = useState<EventDetail | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState<string | null>(null)
  useEffect(() => { getEventDetails(eventId).then(setEvent).catch((e: unknown) => setError(e instanceof ApiError ? e.message : 'Event details could not be loaded.')) }, [eventId])
  async function register(activity: EventActivity) {
    setBusy(activity.id)
    try { const result = await signup(activity.id); setEvent((current) => current && ({ ...current, activities: current.activities.map((item) => item.id === activity.id ? { ...item, signup: result } : item) })) } catch (e) { setError(e instanceof ApiError ? e.message : 'Registration could not be completed.') } finally { setBusy(null) }
  }
  return <main className="page">{error && <Notice tone="error">{error}</Notice>}{!event && !error && <p className="meta">Loading event…</p>}{event && <><PageHeader title={event.title} category={event.category} above={<p className="font-semibold">{event.organizationName} · {event.category}</p>} lede={event.description} /><section><h2 className="mb-4">Choose your activities</h2>{event.activities.map((activity) => <article className="panel detail-card" key={activity.id}><div><Badge variant={badges[activity.registrationStatus]}>{status[activity.registrationStatus]}</Badge><h3 className="mt-2">{activity.title}</h3><p>{date(activity.startsAt)} – {date(activity.endsAt)}</p><p>{activity.location ?? 'Online activity'}</p>{activity.description && <p className="meta">{activity.description}</p>}{activity.agenda.length > 0 && <details><summary>View agenda</summary><ul>{activity.agenda.map((item) => <li key={item.id}>{new Date(item.time).toLocaleTimeString(undefined, { timeStyle: 'short' })} · {item.title}{item.speaker ? ` — ${item.speaker}` : ''}</li>)}</ul></details>}</div><div>{activity.signup ? <Link className={buttonClass('outline')} to="/my-activities">View signup</Link> : activity.registrationStatus === 'OPEN' && <Button disabled={busy === activity.id} onClick={() => register(activity)}>{busy === activity.id ? 'Joining…' : 'Join activity'}</Button>}</div></article>)}</section></>}</main>
}
