import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router'
import { Button } from '../../../../components/ui/button'
import { buttonClass } from '../../../../components/ui/button-class'
import { Notice } from '../../../../components/ui/notice'
import { EmptyState } from '../../../../components/ui/empty-state'
import { PageHeader } from '../../../../components/ui/page-header'
import { ApiError } from '../../../../lib/api/client'
import { cancelSignup, getMySignups } from '../../api/participant'
import type { SignupStatus, SignupSummary } from '../../api/types'
import { Tabs, TabsList, TabsTrigger } from '../../../../components/ui/tabs'
import { Skeleton } from '../../../../components/ui/skeleton'
import { Badge, type BadgeVariant } from '../../../../components/ui/badge'
import { useConfirm } from '../../../../components/ui/use-confirm'

const statusLabels: Record<SignupStatus, string> = {
  CONFIRMED: 'Confirmed',
  WAITLISTED: 'Waitlisted',
  CANCELLED: 'Cancelled',
  ATTENDED: 'Attended',
}

const statusBadges: Record<SignupStatus, BadgeVariant> = {
  CONFIRMED: 'success',
  WAITLISTED: 'warning',
  CANCELLED: 'destructive',
  ATTENDED: 'default',
}

function date(value: string) {
  return new Date(value).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' })
}

export function MyActivitiesPage() {
  const [signups, setSignups] = useState<SignupSummary[] | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [cancelling, setCancelling] = useState<string | null>(null)
  const [tab, setTab] = useState<'upcoming' | 'past'>('upcoming')
  const { confirm, dialog } = useConfirm()
  const [now] = useState(Date.now)

  useEffect(() => {
    getMySignups().then(setSignups).catch((e: unknown) => setError(e instanceof ApiError ? e.message : 'Activities could not be loaded.'))
  }, [])

  const visible = useMemo(() => {
    if (!signups) return []
    return signups.filter((signup) => tab === 'upcoming' ? new Date(signup.endsAt).getTime() >= now : new Date(signup.endsAt).getTime() < now)
  }, [now, signups, tab])

  async function cancel(signup: SignupSummary) {
    if (!(await confirm({ title: 'Leave activity?', message: `Leave ${signup.activityTitle}? Your place may go to someone on the waitlist.`, confirmLabel: 'Leave activity', cancelLabel: 'Stay', destructive: true }))) return
    setCancelling(signup.id)
    try {
      await cancelSignup(signup.id)
      setSignups((current) => current?.map((item) => item.id === signup.id ? { ...item, status: 'CANCELLED' } : item) ?? null)
    } catch (e) {
      setError(e instanceof ApiError ? e.message : 'This signup could not be cancelled.')
    } finally {
      setCancelling(null)
    }
  }

  return (
    <main className="page">
      <PageHeader title="My activities" lede="Everything you signed up for, in one place." />
      <Tabs value={tab} onValueChange={(value) => setTab(value as 'upcoming' | 'past')} className="mb-4">
        <TabsList>
          <TabsTrigger value="upcoming">Coming up</TabsTrigger>
          <TabsTrigger value="past">Past</TabsTrigger>
        </TabsList>
      </Tabs>
      {error && <Notice tone="error">{error}</Notice>}
      {signups === null && !error && <div className="row-list" aria-label="Loading activities"><Skeleton className="h-28 w-full" /><Skeleton className="h-28 w-full" /></div>}
      {signups && visible.length === 0 && <EmptyState title={`No ${tab} activities yet.`}><p>When you find something worth showing up for, it will appear here.</p><Link className={buttonClass()} to="/events">Explore events</Link></EmptyState>}
      <div className="row-list">
        {visible.map((signup) => (
          <article className="panel activity-card" key={signup.id}>
            <div className="meta">{date(signup.startsAt)}</div>
            <div><h2>{signup.activityTitle}</h2><p>{signup.eventTitle}</p><p>{signup.location ?? 'Online activity'}</p></div>
            <div className="flex flex-wrap items-center gap-3"><Badge variant={statusBadges[signup.status]}>{statusLabels[signup.status]}{signup.status === 'WAITLISTED' && signup.waitlistPosition ? ` · #${signup.waitlistPosition}` : ''}</Badge>{signup.status === 'CONFIRMED' && tab === 'upcoming' && <Button variant="outline-destructive" size="sm" disabled={cancelling === signup.id} onClick={() => cancel(signup)}>Leave activity</Button>}{signup.status === 'ATTENDED' && <Link className="text-link" to={`/activities/${signup.activityId}/feedback`}>Give feedback</Link>}</div>
          </article>
        ))}
      </div>
      {dialog}
    </main>
  )
}
