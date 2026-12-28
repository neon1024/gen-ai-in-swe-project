import type { RouteObject } from 'react-router'
import { EventAuthoringPage } from './pages/EventAuthoringPage'
import { MyEventsPage } from './pages/MyEventsPage'
import { NewEventPage } from './pages/NewEventPage'

export const eventAuthoringRoutes: RouteObject[] = [
  { path: '/authoring/events', element: <MyEventsPage /> },
  { path: '/authoring/events/new', element: <NewEventPage /> },
  { path: '/authoring/events/:eventId', element: <EventAuthoringPage /> },
]
