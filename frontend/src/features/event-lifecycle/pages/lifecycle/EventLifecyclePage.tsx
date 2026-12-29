import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import { ApiError } from '../../../../lib/api/client'
import { cancelActivity, cancelEvent, deleteDraft, getLifecycleEvent } from '../../api/lifecycle'
import type { ActivityState, EventState, LifecycleEventView } from '../../api/types'
import { Badge, type BadgeVariant } from '../../../../components/ui/badge'
import { Button } from '../../../../components/ui/button'
import { buttonClass } from '../../../../components/ui/button-class'
import { Notice } from '../../../../components/ui/notice'
import { FormSection } from '../../../../components/ui/form-section'
import { SlotTime } from '../../../../components/SlotTime'
import { PageHeader } from '../../../../components/ui/page-header'
import { useConfirm, type ConfirmOptions } from '../../../../components/ui/use-confirm'

const EVENT_STATE_LABELS: Record<EventState, string> = {
  DRAFT: 'Draft',
  PUBLISHED: 'Published',
  COMPLETED: 'Completed',
  CANCELLED: 'Cancelled',
}

const EVENT_STATE_BADGES: Record<EventState, BadgeVariant> = {
  DRAFT: 'warning',
  PUBLISHED: 'success',
  COMPLETED: 'default',
  CANCELLED: 'destructive',
}

const ACTIVITY_STATE_LABELS: Record<ActivityState, string> = {
  SCHEDULED: 'Scheduled',
  CANCELLED: 'Cancelled',
}

const CASCADE = 'All signups and waitlist entries will be cancelled.'

function messageOf(e: unknown): string {
  return e instanceof ApiError ? e.message : 'Something went wrong. Please try again.'
}

export function EventLifecyclePage() {
  const { eventId = '' } = useParams()
  const navigate = useNavigate()
  const [event, setEvent] = useState<LifecycleEventView | null>(null)
  const [error, setError] = useState<string | null>(null)

  const { confirm, dialog } = useConfirm()

  useEffect(() => {
    let current = true
    getLifecycleEvent(eventId)
      .then((data) => {
        if (current) {
          setEvent(data)
          setError(null)
        }
      })
      .catch((e: unknown) => {
        if (current) {
          setError(messageOf(e))
        }
      })
    return () => {
      current = false
    }
  }, [eventId])

  async function run(question: ConfirmOptions, action: () => Promise<LifecycleEventView | void>) {
    if (!(await confirm(question))) {
      return
    }
    try {
      const result = await action()
      if (result) {
        setEvent(result)
        setError(null)
      } else {
        navigate('/events')
      }
    } catch (e) {
      setError(messageOf(e))
    }
  }

  const readOnly = event?.state === 'COMPLETED' || event?.state === 'CANCELLED'

  return (
    <main className="page">
      {!event && error && <Notice tone="error">{error}</Notice>}
      {event && (
        <>
          <PageHeader
            title={event.title}
            above={<Badge variant={EVENT_STATE_BADGES[event.state]}>Event state: {EVENT_STATE_LABELS[event.state]}</Badge>}
            actions={(event.permissions.canCancel || event.permissions.canDelete) && (
              <nav className="flex flex-wrap gap-2" aria-label="Event management">
                <Link className={buttonClass('outline')} to={`/authoring/events/${event.id}`}>Edit event</Link>
                <Link className={buttonClass('outline')} to={`/events/${event.id}/report`}>Report</Link>
              </nav>
            )}
          />
          {error && <Notice tone="error">{error}</Notice>}
          {readOnly && <Notice tone="info">This event is read-only.</Notice>}
          <h2 className="mb-4">Activities</h2>
          <ul>
            {event.activities.map((activity) => (
              <li key={activity.id} className="slot">
                <SlotTime start={activity.startsAt} end={activity.endsAt} />
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div>
                    <h3>{activity.title}</h3>
                    <p className="mt-2"><Badge variant={activity.state === 'CANCELLED' ? 'destructive' : 'success'}>{ACTIVITY_STATE_LABELS[activity.state]}</Badge></p>
                  </div>
                  {!readOnly && event.permissions.canCancel && activity.state === 'SCHEDULED' && (
                    <Button
                      type="button"
                      variant="outline-destructive"
                      onClick={() => run({ title: 'Cancel activity?', message: `Cancel ${activity.title}? ${CASCADE}`, confirmLabel: 'Cancel activity', cancelLabel: 'Keep activity', destructive: true }, () => cancelActivity(activity.id))}
                    >
                      Cancel activity
                    </Button>
                  )}
                </div>
              </li>
            ))}
          </ul>
          {!readOnly && event.permissions.canCancel && (
            <FormSection title="Cancel the event" hint={CASCADE}>
              <div>
                <Button
              type="button"
              variant="destructive"
              onClick={() => run({ title: 'Cancel event?', message: `Cancel ${event.title}? ${CASCADE}`, confirmLabel: 'Cancel event', cancelLabel: 'Keep event', destructive: true }, () => cancelEvent(event.id))}
            >
              Cancel event
                </Button>
              </div>
            </FormSection>
          )}
          {!readOnly && event.permissions.canDelete && (
            <FormSection title="Delete the draft" hint="This cannot be undone.">
              <div>
                <Button
              type="button"
              variant="destructive"
              onClick={() => run({ title: 'Delete draft?', message: `Delete ${event.title}? This cannot be undone.`, confirmLabel: 'Delete draft', cancelLabel: 'Keep draft', destructive: true }, () => deleteDraft(event.id))}
            >
              Delete draft
                </Button>
              </div>
            </FormSection>
          )}
        </>
      )}
      {dialog}
    </main>
  )
}
