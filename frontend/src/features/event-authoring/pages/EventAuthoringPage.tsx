import { useEffect, useState, type FormEvent } from 'react'
import { Link, useParams } from 'react-router'
import * as api from '../api/authoring'
import { CATEGORIES, type Activity, type AuthoringEvent, type Category } from '../api/authoring'
import { addMinutes, fromLocalInput, nextQuarterHour, toLocalInput, useRun } from '../lib/helpers'
import { DateTimeField } from '../components/DateTimeField'
import { Badge, type BadgeVariant } from '../../../components/ui/badge'
import { Button } from '../../../components/ui/button'
import { buttonClass } from '../../../components/ui/button-class'
import { Notice } from '../../../components/ui/notice'
import { PageHeader } from '../../../components/ui/page-header'
import { useConfirm } from '../../../components/ui/use-confirm'
import { ErrorBox } from '../components/ErrorBox'

const fmt = (iso: string) => new Date(iso).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' })

const STATE_BADGES: Record<AuthoringEvent['state'], BadgeVariant> = {
  Draft: 'warning', Published: 'success', Completed: 'default', Cancelled: 'destructive',
}

function ActivityForm({ initial, onSubmit, onCancel }: {
  initial?: Activity; onSubmit: (b: api.ActivityInput) => void; onCancel: () => void
}) {
  const [start, setStart] = useState(toLocalInput(initial?.start ?? null))
  const [end, setEnd] = useState(toLocalInput(initial?.end ?? null))
  const [registrationOpen, setRegistrationOpen] = useState(toLocalInput(initial?.registrationOpen ?? null))
  const [registrationClose, setRegistrationClose] = useState(toLocalInput(initial?.registrationClose ?? null))

  /** Choosing the start suggests an end one hour later and a registration window that closes at the start. */
  function changeStart(value: string) {
    setStart(value)
    if (!value) return
    if (!end || end <= value) setEnd(addMinutes(value, 60))
    if (!registrationClose || registrationClose > value) setRegistrationClose(value)
    if (!registrationOpen) {
      const now = nextQuarterHour()
      if (now < value) setRegistrationOpen(now)
    }
  }

  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const f = new FormData(e.currentTarget)
    const text = (k: string) => String(f.get(k) ?? '').trim() || null
    onSubmit({
      title: String(f.get('title')), description: String(f.get('description')),
      start: fromLocalInput(String(f.get('start')))!, end: fromLocalInput(String(f.get('end')))!,
      location: text('location'), onlineLink: text('onlineLink'), capacity: Number(f.get('capacity')),
      registrationOpen: fromLocalInput(String(f.get('registrationOpen'))),
      registrationClose: fromLocalInput(String(f.get('registrationClose'))),
      visibility: 'Public', // private visibility is a Final-milestone feature (#33)
    })
  }

  return (
    <form onSubmit={submit} className="my-4 space-y-6 rounded-lg border-2 border-primary p-4" aria-label="Activity form">
      <h3>{initial ? `Edit ${initial.title}` : 'New activity'}</h3>
      <section className="space-y-3">
        <h4>About</h4>
        <label className="field-label">Activity title<input name="title" required defaultValue={initial?.title} className="control" /></label>
        <label className="field-label">Activity description<textarea name="description" required rows={3} defaultValue={initial?.description} className="control" /></label>
      </section>
      <section className="space-y-3">
        <h4>When</h4>
        <div className="grid gap-3 sm:grid-cols-2">
          <DateTimeField label="Start" name="start" required value={start} onChange={changeStart} />
          <DateTimeField label="End" name="end" required value={end} onChange={setEnd} />
        </div>
      </section>
      <section className="space-y-3">
        <h4>Where</h4>
        <p className="meta">Give a location, an online link, or both.</p>
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="field-label">Location<input name="location" placeholder="Room, building" defaultValue={initial?.location ?? ''} className="control" /></label>
          <label className="field-label">Online link<input name="onlineLink" type="url" placeholder="https://" defaultValue={initial?.onlineLink ?? ''} className="control" /></label>
        </div>
      </section>
      <section className="space-y-3">
        <h4>Registration</h4>
        <p className="meta">Registration must close by the time the activity starts.</p>
        <label className="field-label sm:w-40">Capacity<input name="capacity" type="number" min={1} required defaultValue={initial?.capacity} className="control" /></label>
        <div className="grid gap-3 sm:grid-cols-2">
          <DateTimeField label="Registration opens" name="registrationOpen" value={registrationOpen} onChange={setRegistrationOpen} />
          <DateTimeField label="Registration closes" name="registrationClose" value={registrationClose} onChange={setRegistrationClose} />
        </div>
      </section>
      <div className="flex justify-end gap-2">
        <Button type="button" variant="outline" onClick={onCancel}>Discard</Button>
        <Button type="submit">Save activity</Button>
      </div>
    </form>
  )
}

function AgendaForm({ activity, onSubmit }: { activity: Activity; onSubmit: (b: api.AgendaInput) => void }) {
  const [round, setRound] = useState(0)
  const [withSpeaker, setWithSpeaker] = useState(false)
  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const f = new FormData(e.currentTarget)
    onSubmit({
      time: fromLocalInput(String(f.get('time')))!, title: String(f.get('title')),
      speaker: String(f.get('speaker') ?? '').trim() || null,
    })
    e.currentTarget.reset()
    setRound(round + 1)
    setWithSpeaker(false)
  }
  return (
    <form onSubmit={submit} className="mt-4 space-y-3 rounded-md bg-muted p-4" aria-label="Agenda form">
      <div className="grid items-end gap-2 sm:grid-cols-[auto_1fr_auto]">
        {/* The date starts on the activity's day; agenda items must fall within the activity. */}
        <DateTimeField key={round} label="Agenda time" name="time" required defaultDate={toLocalInput(activity.start).slice(0, 10)} />
        <label className="field-label">Agenda title<input name="title" required className="control" /></label>
        <Button type="submit" variant="outline">Add agenda item</Button>
      </div>
      {withSpeaker ? (
        <div className="flex items-end gap-2">
          <label className="field-label flex-1 sm:max-w-sm"><span>Speaker <span className="font-normal text-muted-foreground">(optional)</span></span>
            <input name="speaker" autoFocus className="control" />
          </label>
          <Button type="button" variant="ghost" onClick={() => setWithSpeaker(false)}>Remove speaker</Button>
        </div>
      ) : (
        <button type="button" className="text-link min-h-11 text-sm sm:min-h-6" onClick={() => setWithSpeaker(true)}>+ Add speaker (optional)</button>
      )}
    </form>
  )
}

export function EventAuthoringPage() {
  const { eventId = '' } = useParams()
  const { error, run } = useRun()
  const [event, setEvent] = useState<AuthoringEvent | null>(null)
  const [loading, setLoading] = useState(true)
  const [editing, setEditing] = useState<'new' | string | null>(null)
  const [done, setDone] = useState<string | null>(null)
  const { confirm, dialog } = useConfirm()

  useEffect(() => {
    let current = true
    void run(async () => {
      const e = await api.getEvent(eventId)
      if (current) setEvent(e)
    }).then(() => current && setLoading(false))
    return () => { current = false }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [eventId])

  /** Every write returns the fresh EventView, which carries the new version. */
  const write = (message: string, action: (e: AuthoringEvent) => Promise<AuthoringEvent>) =>
    run(async () => {
      setDone(null)
      setEvent(await action(event!))
      setEditing(null)
      setDone(message)
    })

  if (loading) return <main className="page page-narrow">Loading…</main>
  if (!event) return <main className="page page-narrow"><ErrorBox error={error} /></main>

  const locked = event.state === 'Completed' || event.state === 'Cancelled'
  const canEdit = event.capabilities.canEdit && !locked

  function saveDetails(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const f = new FormData(e.currentTarget)
    void write('Details saved.', (ev) => api.editDetails(ev.id, ev.version, {
      title: String(f.get('title')), description: String(f.get('description')), category: f.get('category') as Category,
    }))
  }

  const isDraft = event.state === 'Draft'

  return (
    <main className="page page-narrow space-y-6">
      <PageHeader
        title={event.title}
        above={(
          <>
            <Link to="/authoring/events" className="text-link mb-3 block w-fit">← My events</Link>
            <Badge variant={STATE_BADGES[event.state]}>State: {event.state}</Badge>
          </>
        )}
        actions={!isDraft && (
          <nav className="flex flex-wrap gap-2" aria-label="Event management">
            <Link className={buttonClass('outline')} to={`/events/${event.id}/lifecycle`}>Manage event</Link>
            <Link className={buttonClass('outline')} to={`/events/${event.id}/report`}>Report</Link>
          </nav>
        )}
      />
      <ErrorBox error={error} />
      {done && <Notice tone="success">{done}</Notice>}

      {canEdit && (
        <section className="panel space-y-4" aria-labelledby="details-heading">
          <h2 id="details-heading">1. Details</h2>
          <form onSubmit={saveDetails} className="form-stack" aria-label="Event details">
            <label className="field-label">Title<input name="title" required defaultValue={event.title} className="control" /></label>
            <label className="field-label">Description<textarea name="description" required rows={3} defaultValue={event.description} className="control" /></label>
            <label className="field-label sm:w-64">Category
              <select name="category" defaultValue={event.category} className="control">
                {CATEGORIES.map((c) => <option key={c}>{c}</option>)}
              </select>
            </label>
            <div className="flex justify-end"><Button type="submit" variant="outline">Save details</Button></div>
          </form>
        </section>
      )}

      <section className="panel space-y-4" aria-labelledby="activities-heading">
        <div className="flex items-center justify-between gap-2">
          <h2 id="activities-heading">{canEdit ? '2. Activities' : 'Activities'}</h2>
          {canEdit && editing !== 'new' && (
            <Button type="button" onClick={() => setEditing('new')}>Add activity</Button>
          )}
        </div>
        {event.activities.length === 0 && editing !== 'new' && (
          <p className="meta">No activities yet. Add at least one to publish.</p>
        )}
        <ul className="space-y-3">
          {event.activities.map((a) => (
            <li key={a.id} className="border-t border-border pt-4">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <h3>{a.title}{a.cancelled && ' (cancelled)'}</h3>
                  <p className="meta mt-1">{fmt(a.start)} - {fmt(a.end)} · {a.location ?? a.onlineLink} · capacity {a.capacity}</p>
                </div>
                {canEdit && !a.cancelled && (
                  <div className="flex flex-wrap gap-2">
                    <Button type="button" variant="outline" size="sm" className="shrink" onClick={() => setEditing(a.id)}>Edit {a.title}</Button>
                    <Button type="button" variant="outline-destructive" size="sm" className="shrink"
                      onClick={async () => {
                        if (await confirm({ title: 'Remove activity?', message: `Remove ${a.title} and its agenda from this event?`, confirmLabel: 'Remove activity', destructive: true }))
                          void write('Activity removed.', (ev) => api.removeActivity(ev.id, a.id, ev.version))
                      }}>
                      Remove {a.title}
                    </Button>
                  </div>
                )}
              </div>
              {a.agenda.length > 0 && (
                <ul className="mt-3 divide-y divide-border text-sm">
                  {a.agenda.map((i) => (
                    <li key={i.id} className="flex flex-wrap items-center gap-x-4 gap-y-1 py-1.5">
                      <span className="meta">{fmt(i.time)}</span>
                      <span>{i.title}{i.speaker && ` (${i.speaker})`}</span>
                      {canEdit && !a.cancelled && (
                        <Button type="button" variant="ghost" size="sm" className="ml-auto text-destructive" aria-label={`Remove agenda item ${i.title}`}
                          onClick={() => write('Agenda item removed.', (ev) => api.removeAgenda(ev.id, a.id, i.id, ev.version))}>Remove</Button>
                      )}
                    </li>
                  ))}
                </ul>
              )}
              {canEdit && !a.cancelled && (
                <AgendaForm activity={a} onSubmit={(b) => write('Agenda item added.', (ev) => api.saveAgenda(ev.id, a.id, ev.version, b))} />
              )}
              {editing === a.id && (
                <ActivityForm initial={a} onCancel={() => setEditing(null)}
                  onSubmit={(b) => write('Activity saved.', (ev) => api.saveActivity(ev.id, ev.version, b, a.id))} />
              )}
            </li>
          ))}
        </ul>
        {editing === 'new' && (
          <ActivityForm onCancel={() => setEditing(null)}
            onSubmit={(b) => write('Activity added.', (ev) => api.saveActivity(ev.id, ev.version, b))} />
        )}
      </section>

      {canEdit && isDraft && event.capabilities.canPublish && (
        <section className="panel space-y-4" aria-labelledby="publish-heading">
          <h2 id="publish-heading">3. Publish</h2>
          <p className="meta">
            Each activity needs a schedule, a location or online link, a capacity and a registration window.
            If something is missing, every problem is listed when you publish.
          </p>
          <div className="flex justify-end">
            <Button type="button"
              onClick={async () => {
                if (await confirm({ title: 'Publish event?', message: `Publish ${event.title}? It becomes visible in Discover and people can sign up.`, confirmLabel: 'Publish' }))
                  void write('Event published.', (ev) => api.publish(ev.id, ev.version))
              }}>Publish event</Button>
          </div>
        </section>
      )}
      {dialog}
    </main>
  )
}
