import type { RouteObject } from 'react-router'
import { GiveFeedbackPage } from './pages/feedback/GiveFeedbackPage'
import { EventLifecyclePage } from './pages/lifecycle/EventLifecyclePage'
import { EventReportPage } from './pages/reports/EventReportPage'
import { EventSearchPage } from './pages/search/EventSearchPage'
import { AppShell } from '../../components/AppShell'
import { AttendancePage } from './pages/attendance/AttendancePage'
import { EventDetailsPage } from './pages/participant/EventDetailsPage'
import { MyActivitiesPage } from './pages/participant/MyActivitiesPage'
import { NotificationsPage } from './pages/participant/NotificationsPage'
import { QrPassPage } from './pages/participant/QrPassPage'

export const eventLifecycleRoutes: RouteObject[] = [
  {
    element: <AppShell />,
    children: [
      { path: '/', element: <EventSearchPage /> },
      { path: '/events', element: <EventSearchPage /> },
      { path: '/events/:eventId', element: <EventDetailsPage /> },
      { path: '/events/:eventId/lifecycle', element: <EventLifecyclePage /> },
      { path: '/events/:eventId/report', element: <EventReportPage /> },
      { path: '/activities/:activityId/feedback', element: <GiveFeedbackPage /> },
      { path: '/activities/:activityId/attendance', element: <AttendancePage /> },
      { path: '/my-activities', element: <MyActivitiesPage /> },
      { path: '/notifications', element: <NotificationsPage /> },
      { path: '/signups/:signupId/qr', element: <QrPassPage /> },
    ],
  },
]
