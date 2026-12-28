import { useEffect, useState } from 'react'
import { Notice } from '../../../../components/ui/notice'
import { EmptyState } from '../../../../components/ui/empty-state'
import { PageHeader } from '../../../../components/ui/page-header'
import { ApiError } from '../../../../lib/api/client'
import { getNotifications } from '../../api/participant'
import type { NotificationItem } from '../../api/types'

export function NotificationsPage() {
  const [items, setItems] = useState<NotificationItem[] | null>(null)
  const [error, setError] = useState<string | null>(null)
  useEffect(() => { getNotifications().then(setItems).catch((e: unknown) => setError(e instanceof ApiError ? e.message : 'Notifications could not be loaded.')) }, [])
  return <main className="page"><PageHeader title="Notifications" lede="Waitlist moves and activity reminders land here." />{error && <Notice tone="error">{error}</Notice>}{items === null && !error && <p className="meta">Loading notifications…</p>}{items?.length === 0 && <EmptyState title="Nothing new."><p>We’ll let you know when something changes.</p></EmptyState>}<div className="row-list">{items?.map((item) => <article className={`panel notification ${item.read ? '' : 'unread'}`} key={item.id}><h2>{item.title}{!item.read && <span className="sr-only"> (unread)</span>}</h2><p>{item.message}</p><time className="meta" dateTime={item.createdAt}>{new Date(item.createdAt).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' })}</time></article>)}</div></main>
}
