# Event Lifecycle Integration Contract

## Purpose

This document lists everything the event-lifecycle share (`com.ubb.genai.eventlifecycle`: event cancellation, search, feedback, reports) adds to the repository. It is intended for the agent that reconciles this share with the event-authoring share (jose03pedro).

## Shared files changed

| File | Change |
|---|---|
| `backend/pom.xml` | Enabled `spring-boot-starter-data-jpa` and `spring-boot-starter-data-jpa-test`. Added `spring-boot-starter-flyway`, `flyway-database-postgresql`, `postgresql` (runtime), and test-scope `spring-boot-testcontainers`, `testcontainers-postgresql`, `testcontainers-junit-jupiter`. |
| `backend/src/main/resources/application.properties` | Added datasource (`DB_URL`, `DB_USERNAME`, `DB_PASSWORD` with local defaults), `spring.jpa.hibernate.ddl-auto=validate`, `spring.jpa.open-in-view=false`. |
| `backend/src/test/resources/application.properties` | New. It shadows the main file entirely, so any test-only property must be duplicated there and any main property the tests need must be copied. Testcontainers JDBC URL `jdbc:tc:postgresql:17-alpine:///ubb_events_test`, `ddl-auto=validate`, `open-in-view=false`, `eventlifecycle.completion.enabled=false`. |
| `frontend/` | New SPA scaffold (React, TypeScript, Vite, React Router 7, Tailwind CSS, Vitest). Share code lives in `frontend/src/features/event-lifecycle/`; `package.json`, `package-lock.json`, `vite.config.ts` (dev proxy `/api` to `localhost:8080`, Vitest setup), `index.html`, `src/main.tsx`, `src/App.tsx`, `src/index.css`, `src/test/setup.ts`. |

## Provisional model

Package `com.ubb.genai.eventlifecycle.shared.domain`. Every class is marked provisional in its Javadoc and is replaced at reconciliation by the event-authoring model.

| Class | Table | Notes |
|---|---|---|
| `LifecycleEvent` | `lifecycle_event` | `@Version Long version`; `activities` one-to-many (cascade ALL, orphan removal). Transitions: `publish` (DRAFT to PUBLISHED, fixtures only), `cancel` (DRAFT or PUBLISHED to CANCELLED, cancels SCHEDULED activities), `complete` (PUBLISHED to COMPLETED). Queries: `isReadOnly`, `allActivitiesCancelled`, `lastScheduledActivityEnd`. |
| `LifecycleActivity` | `lifecycle_activity` | `cancel(now)`, `isCancelled`, `hasEnded(now)` (`endsAt != null && now >= endsAt`), `getEventId`. |
| `LifecycleAgendaItem` | `lifecycle_agenda_item` | Registers itself on its activity at construction. |
| `EventState` | | `DRAFT, PUBLISHED, COMPLETED, CANCELLED` |
| `ActivityState` | | `SCHEDULED, CANCELLED` |
| `ActivityVisibility` | | `PUBLIC, PRIVATE` |
| `EventCategory` | | `WORKSHOP, CONFERENCE, TRAINING, SOCIAL, COMPETITION, OTHER` |
| `IllegalEventTransitionException` | | Unchecked; `code()` is one of `EVENT_NOT_PUBLISHABLE`, `EVENT_NOT_CANCELLABLE`, `EVENT_NOT_COMPLETABLE`, `ACTIVITY_ALREADY_CANCELLED`. |

Repositories (`shared.persistence`): `LifecycleEventRepository`, `LifecycleActivityRepository` (both `JpaRepository<_, UUID>`).

`shared.config.EventLifecycleConfiguration` provides a `Clock` bean (`Clock.systemUTC()`, `@ConditionalOnMissingBean`). All time-dependent logic uses the injected `Clock`.

## Tables and migrations

Migrations live in `backend/src/main/resources/db/migration/eventlifecycle/` and use timestamp versions.

| Migration | Creates |
|---|---|
| `V2026111001__lifecycle_create_event_activity_agenda.sql` | `lifecycle_event`, `lifecycle_activity`, `lifecycle_agenda_item` |
| `V2026111002__lifecycle_create_feedback.sql` | `lifecycle_feedback` |
| `V2026122901__lifecycle_copy_state_to_authoring.sql` | Nothing; repairs authoring rows of events cancelled or completed before lifecycle copied its state back (D-015) |

| Table | Key columns and constraints |
|---|---|
| `lifecycle_event` | `id uuid pk`, `organization_id uuid`, `title varchar(200)`, `description text`, `category` (check: 6 values), `state` (check: 4 values), `published_at`, `cancelled_at`, `completed_at` (`timestamptz`, nullable), `version bigint default 0`. Index on `state`. |
| `lifecycle_activity` | `id uuid pk`, `event_id` FK to `lifecycle_event` (cascade delete), `title`, `description text default ''`, `starts_at`, `ends_at`, `location`, `online_link`, `capacity` (check >= 1), `registration_opens_at`, `registration_closes_at`, `visibility` (check), `state` (check), `cancelled_at`. Check `ends_at > starts_at` when both set. Index on `event_id`. |
| `lifecycle_agenda_item` | `id uuid pk`, `activity_id` FK to `lifecycle_activity` (cascade delete), `starts_at timestamptz`, `title`, `speaker`. |
| `lifecycle_feedback` | `id uuid pk`, `activity_id` FK to `lifecycle_activity` (cascade delete), `author_id uuid` (stored only to enforce uniqueness, never returned), `rating smallint` (check 1 to 5), `comment varchar(2000)` nullable, `created_at timestamptz`. Unique on `(activity_id, author_id)`. |

## Assumptions

| Topic | Decision |
|---|---|
| Time boundaries | An activity has ended when `now >= endsAt`. An activity is cancellable while `now < endsAt`. |
| Instants | Stored as `timestamptz`, handled as `java.time.Instant` (UTC). |
| Identifiers | `UUID` for events, activities and agenda items. |
| Flyway | Default `classpath:db/migration` location; Flyway scans subfolders, so each share keeps its own subfolder. |
| Flyway versions | `V2026111001` and `V2026111002` are timestamp versions and sort after teammates' small integer versions. Integration needs an agreed version scheme, or `spring.flyway.out-of-order=true`. |
| Scheduling | `@EnableScheduling` on `EventLifecycleConfiguration` enables scheduling for the whole application, not only this share. |

## Interface implementations

Ports live in `shared.ports`. Unimplemented ports retain their `@Component` stubs in `shared.ports.stub`. A real implementation replaces its stub; stubs are plain `@Component` beans (not conditional), so both implementations cannot remain registered for the same port.

`OrganizationDirectory.organizationIdsWithNameContaining(keyword)` must match case-insensitively as a literal substring of the organization name; the keyword is already trimmed and non-blank, and `%` and `_` are ordinary characters.

| Port | Method | Semantics | Owning share | Implementation |
|---|---|---|---|---|
| `CurrentUserProvider` | `Optional<UUID> currentUserId()` | Caller of the current request; empty for a guest. | neon1024 | `SessionCurrentUserProvider` (auth module): the user id stored in the server session at login; empty for a guest. Replaced the `X-User-Id` header stub in PR #64. |
| `OrganizationDirectory` | `boolean isMember(orgId, userId)` | User belongs to the organization. | All16 | `JpaLifecycleOrganizationDirectory`: PostgreSQL membership lookup. |
| | `boolean isOrgAdmin(orgId, userId)` | User is an Org Admin of the organization. | All16 | `JpaLifecycleOrganizationDirectory`: role lookup. |
| | `Optional<String> organizationName(orgId)` | Display name of the organization. | All16 | `JpaLifecycleOrganizationDirectory`: active organization lookup. |
| | `Set<UUID> organizationIdsWithNameContaining(keyword)` | Organizations whose name contains the keyword, case-insensitive. | All16 | `JpaLifecycleOrganizationDirectory`: literal, case-insensitive substring match. |
| `EventTeamDirectory` | `Optional<EventRole> roleOf(eventId, userId)` | Event-team role (`OWNER`, `EDITOR`, `STAFF`). | All16 | `JpaLifecycleEventTeamDirectory`: Owner from event authoring; Editor/Staff from `organizations.event_team_membership`. |
| `PrivateActivityInvitations` | `boolean isInvited(activityId, userId)` | User holds an invitation to a private activity. | jose03pedro | Stub returns `false`. |
| `SignupPort` | `Set<UUID> cancelAllSignups(activityId)` | Cancels all signups; returns users who held a Confirmed or Waitlisted signup. | lucianvaleanu | Stub returns an empty set. |
| | `SignupFigures figures(activityId)` | `confirmed`, `waitlisted`, `cancelled`, `attended` counts. | lucianvaleanu | Stub returns zero counts. |
| | `boolean wasMarkedPresent(activityId, userId)` | User was marked present at the activity. | lucianvaleanu | Stub returns `false`. |
| `NotificationPort` | `void activityCancelled(activityId, recipients)` | Notify users of an activity cancellation. | neon1024 | Stub logs ids at INFO. |

The membership endpoints, PostgreSQL schema, business rules and demo identity boundary are documented in the [organization membership contract](organization-membership-contract.md).
| | `void eventCancelled(eventId, recipients)` | Notify users of an event cancellation. | neon1024 | logs ids at INFO |
| `AuthoringStatePort` | `void stateChanged(event)` | Copy the event state and cancelled activities to the authoring event with the same id. | jose03pedro | `LifecycleStateWriteback` (authoring module), in the same transaction. Interim until K-7. |

`JpaOrganizationDirectory` and `JpaEventTeamDirectory` implement the event-authoring access ports; the lifecycle adapters above expose the separate event-lifecycle port contracts.

## Authorization assumptions

| Topic | Decision |
|---|---|
| Current user | Taken from the `X-User-Id` header (UUID). A missing or malformed header means a guest. |
| Owner rights | Event role `OWNER`, or Org Admin of the event's organization. |
| Team member | Any event role (`OWNER`, `EDITOR`, `STAFF`), or Org Admin of the event's organization. |
| Draft visibility (BR-03) | A DRAFT event is visible only to team members; anyone else gets 404, never 403. |
| Private activities (BR-18) | Visible when PUBLIC, or when the user is a member of the event's organization or is invited. |
| All-private events (BR-18) | An event whose activities are all private is hidden from everyone else: search, the lifecycle view, the cancel endpoints and the feedback endpoints answer 404 (`EVENT_NOT_FOUND`, or `ACTIVITY_NOT_FOUND` for feedback). Team members always see the event. An event with no activities counts as visible unless it is a draft. |

`shared.application.EventAccessPolicy` implements these rules: `hasOwnerRights`, `isTeamMember`, `canSeeEvent`, `canSeeEventDetails`, `canSeeActivity`, `requireUser` (401 `UNAUTHENTICATED`), `requireVisibleEvent` (404 `EVENT_NOT_FOUND`, applies `canSeeEventDetails`), `requireOwnerRights` (403 `OWNER_RIGHTS_REQUIRED`), `requireTeamMember` (403 `TEAM_MEMBER_REQUIRED`).

## Error format

Errors are RFC 9457 `ProblemDetail` bodies with an extra `code` property (UPPER_SNAKE), produced by `shared.api.EventLifecycleExceptionHandler` (scoped to `com.ubb.genai.eventlifecycle`).

| Status | Cause | `code` |
|---|---|---|
| 400 | Bean validation, argument type mismatch, method validation | `VALIDATION_FAILED` |
| 401 | No current user | `UNAUTHENTICATED` |
| 403 | Insufficient role | `OWNER_RIGHTS_REQUIRED`, `TEAM_MEMBER_REQUIRED` |
| 404 | Not found or hidden | `EVENT_NOT_FOUND` and other `*_NOT_FOUND` |
| 409 | `IllegalEventTransitionException` | the exception's `code()` |
| 409 | `LifecycleProblem.conflict` | caller-supplied |
| 409 | Optimistic locking failure | `CONCURRENT_MODIFICATION` |

## Endpoints

Base path `/api/lifecycle`. The caller comes from `CurrentUserProvider`; the GET and POST endpoints answer with the same view; DELETE answers 204 with no body.

| Method and path | Purpose | Success | Errors (`code`) |
|---|---|---|---|
| `GET /events/{eventId}` | Event with its visible activities and the caller's permissions | 200 | 404 `EVENT_NOT_FOUND` |
| `POST /events/{eventId}/cancel` | Cancel a DRAFT or PUBLISHED event (US-21) | 200 | 401 `UNAUTHENTICATED`, 403 `OWNER_RIGHTS_REQUIRED`, 404 `EVENT_NOT_FOUND`, 409 `EVENT_NOT_CANCELLABLE` |
| `POST /activities/{activityId}/cancel` | Cancel a scheduled activity (US-20) | 200 | 401 `UNAUTHENTICATED`, 403 `OWNER_RIGHTS_REQUIRED`, 404 `ACTIVITY_NOT_FOUND` or `EVENT_NOT_FOUND`, 409 `EVENT_READ_ONLY`, `ACTIVITY_ALREADY_CANCELLED` or `ACTIVITY_ENDED` |
| `DELETE /events/{eventId}` | Delete a DRAFT event with its activities and agenda items (US-22) | 204 | 401 `UNAUTHENTICATED`, 403 `OWNER_RIGHTS_REQUIRED`, 404 `EVENT_NOT_FOUND`, 409 `EVENT_NOT_DRAFT` |

None of the POST and DELETE endpoints has a request body. A malformed id returns 400 `VALIDATION_FAILED`.

Response (`POST /api/lifecycle/activities/6b1f.../cancel`):

```json
{
  "id": "0d5c4a52-6a0e-4a38-9f3e-2f0f1c8a7b11",
  "title": "Sample event",
  "state": "PUBLISHED",
  "activities": [
    { "id": "6b1f2c9e-3c1d-4e53-8f7a-0a5d3e9b7c21", "title": "Activity 1",
      "startsAt": "2027-02-01T10:00:00Z", "endsAt": "2027-02-01T11:00:00Z", "state": "CANCELLED" },
    { "id": "a93e7d10-5b64-4f0c-9d2b-7c1e8f4a6b32", "title": "Activity 2",
      "startsAt": "2027-02-01T11:00:00Z", "endsAt": "2027-02-01T12:00:00Z", "state": "SCHEDULED" }
  ],
  "permissions": { "canCancel": true, "canDelete": false }
}
```

Error response (`409`, `application/problem+json`):

```json
{ "type": "about:blank", "title": "Conflict", "status": 409,
  "detail": "The activity has already ended", "code": "ACTIVITY_ENDED" }
```

`permissions.canCancel` is true for callers with owner rights while the event is DRAFT or PUBLISHED. `permissions.canDelete` is true for callers with owner rights while the event is DRAFT. Callers who are not team members only see PUBLIC activities, or private ones they may see (BR-18).

## Discovery

`GET /api/discovery/events` lists upcoming published events (US-24, US-25). The caller comes from `CurrentUserProvider`; a guest is allowed.

| Query parameter | Meaning |
|---|---|
| `q` | Keyword, trimmed; blank means none. Case-insensitive literal substring of the title, description or organization name. |
| `from`, `to` | ISO-8601 instants. Either may be omitted. |
| `organizationId` | UUID of the organizing organization. |
| `category` | One of `WORKSHOP, CONFERENCE, TRAINING, SOCIAL, COMPETITION, OTHER`. |
| `page` | Zero-based, default 0. |
| `size` | 1 to 100, default 20. |

Errors: 400 `VALIDATION_FAILED` for an unknown category, a malformed instant or UUID, `page < 0`, `size` outside 1 to 100, or `from` after `to`.

Response:

```json
{
  "items": [
    { "id": "0d5c4a52-6a0e-4a38-9f3e-2f0f1c8a7b11", "title": "Chess night", "description": "Casual games",
      "category": "SOCIAL", "organizationId": "5e2b9c47-1d3a-4c8e-b0a6-9f4d2e7a1c33",
      "organizationName": "Chess Club", "nextActivityStartsAt": "2027-02-01T18:00:00Z" }
  ],
  "page": 0,
  "size": 20,
  "totalItems": 1,
  "organizations": [
    { "id": "5e2b9c47-1d3a-4c8e-b0a6-9f4d2e7a1c33", "name": "Chess Club" }
  ]
}
```

| Rule | Behaviour |
|---|---|
| Listed events | PUBLISHED events with at least one activity that is SCHEDULED, visible to the caller (BR-18) and has `endsAt > now`. DRAFT, COMPLETED and CANCELLED events never appear (BR-03). |
| Order | Ascending by the earliest `startsAt` among those activities, then title, then id. `nextActivityStartsAt` is that value. |
| Date filter | An event matches when one of those activities satisfies `startsAt <= to` and `endsAt >= from`. Private activities the caller cannot see never count. |
| Filters | Keyword, organization, category and date range must all hold. |
| `organizations` | Distinct organizations of every event visible to the caller, before the organization and keyword filters, sorted by name. Feeds the filter dropdown. |
| `organizationName` | Empty string when `OrganizationDirectory` has no name for the organization. |
| Limitation | Candidates are loaded in one fetch-join query and filtered, sorted and paged in memory. Acceptable at course scale; move filtering into the query if the event count grows. |

## Feedback

Base path `/api/feedback`. Responses never contain user ids (BR-17). Feedback skips the read-only guard, so it works on COMPLETED events (BR-06 exception).

| Method and path | Purpose | Success | Errors (`code`) |
|---|---|---|---|
| `GET /activities/{activityId}/eligibility` | Whether the caller may give feedback | 200 `{ "eligible": true, "reason": null }` or `{ "eligible": false, "reason": "NOT_ATTENDED" }` | 401 `UNAUTHENTICATED`, 404 `ACTIVITY_NOT_FOUND` |
| `POST /activities/{activityId}` | Give feedback (US-47). Body `{ "rating": 1..5, "comment": "optional, max 2000" }` | 201 `{ "id": "..." }` | 400 `VALIDATION_FAILED`, 401 `UNAUTHENTICATED`, 403 `NOT_ATTENDED`, 404 `ACTIVITY_NOT_FOUND`, 409 `ACTIVITY_CANCELLED`, `FEEDBACK_NOT_OPEN`, `FEEDBACK_WINDOW_CLOSED` or `FEEDBACK_ALREADY_GIVEN` |
| `GET /activities/{activityId}/summary` | Anonymous summary for the event team (US-48), see below | 200 `FeedbackSummary` | 401 `UNAUTHENTICATED`, 403 `TEAM_MEMBER_REQUIRED`, 404 `ACTIVITY_NOT_FOUND` or `EVENT_NOT_FOUND` (draft event hidden from a non-team user) |

| Rule | Behaviour |
|---|---|
| Window | Open for `endsAt <= now <= endsAt + 7 days`, inclusive at both ends (BR-16). |
| Check order | `ACTIVITY_CANCELLED`, `FEEDBACK_NOT_OPEN`, `FEEDBACK_WINDOW_CLOSED`, `NOT_ATTENDED`, `FEEDBACK_ALREADY_GIVEN`; the first match is returned. |
| Attendance | Depends on `SignupPort.wasMarkedPresent(activityId, userId)`. |
| Comment | A blank comment is stored as null; any other comment is trimmed. |
| Concurrency | A concurrent duplicate hits the unique constraint and is answered with 409 `FEEDBACK_ALREADY_GIVEN`. |
| Summary access | Any team member (OWNER, EDITOR, STAFF or Org Admin of the organization). |
| Summary values | `averageRating` is rounded half up to 2 decimals and is `null` when `count` is 0. `distribution` always has the keys `1` to `5`. `comments` holds only entries with a comment, newest first. |
| Anonymity (BR-17) | The summary contains no author id, username or email, and no per-entry identifier or timestamp. Authors are stored only to enforce one feedback per participant. |

```json
{
  "activityId": "6f1c...",
  "activityTitle": "Opening talk",
  "count": 4,
  "averageRating": 3.5,
  "distribution": { "1": 1, "2": 0, "3": 0, "4": 2, "5": 1 },
  "comments": [ { "rating": 4, "comment": "Clear and well paced" } ]
}
```

## Reports

Base path `/api/reports`. Reports contain aggregates only: no user ids, usernames or emails (US-50). They are available in every event state.

| Method and path | Purpose | Success | Errors (`code`) |
|---|---|---|---|
| `GET /events/{eventId}` | Per-activity report (US-49) | 200 `EventReport` | 401 `UNAUTHENTICATED`, 404 `EVENT_NOT_FOUND` (also a draft hidden from a non-team user), 403 `TEAM_MEMBER_REQUIRED` |
| `GET /events/{eventId}/csv` | The same report as a download (US-50) | 200 `text/csv; charset=UTF-8`, `Content-Disposition: attachment; filename="event-<eventId>-report.csv"` | same as above |

| Rule | Behaviour |
|---|---|
| Access | Any team member (OWNER, EDITOR, STAFF or Org Admin of the organization). Check order: 401, 404, 403. |
| Row order | By `startsAt` ascending (null last), then title. |
| Confirmed signups | `confirmed + attended` from `SignupPort.figures`. |
| Attendance rate (Q-08) | `attended / (confirmed + attended)` as a fraction, `null` when the denominator is 0. |
| Rating | `averageRating` rounded half up to 2 decimals, `null` when `ratingCount` is 0. Computed by one grouped query over the feedback table. |
| Dependency | The report depends on `SignupPort.figures(activityId)`; the stub returns zeros. |

```json
{
  "eventId": "2b7e...",
  "eventTitle": "Spring conference",
  "eventState": "COMPLETED",
  "activities": [
    {
      "activityId": "6f1c...",
      "title": "Opening talk",
      "startsAt": "2027-04-01T10:00:00Z",
      "state": "SCHEDULED",
      "confirmedSignups": 4,
      "waitlistSize": 2,
      "cancellations": 3,
      "attendanceRate": 0.75,
      "averageRating": 4.33,
      "ratingCount": 3
    }
  ]
}
```

CSV: UTF-8, lines end with `\r\n`, one row per activity. `status` is the activity state (`SCHEDULED` or `CANCELLED`), `starts_at` is ISO-8601 UTC, `attendance_rate_percent` has one decimal with a decimal point, a null value is an empty cell. Cells containing `,`, `"`, CR or LF are quoted with `"` doubled (RFC 4180). A text cell (the title) starting with `=`, `+`, `-` or `@` is prefixed with `'` before quoting; numeric cells are never prefixed.

```csv
activity_title,starts_at,status,confirmed_signups,waitlist_size,cancellations,attendance_rate_percent,average_rating,rating_count
Opening talk,2027-04-01T10:00:00Z,SCHEDULED,4,2,3,75.0,4.33,3
```

## Cancellation rules

| Rule | Behaviour |
|---|---|
| Precondition order (activity) | missing activity 404, event not visible 404, no owner rights 403, event COMPLETED or CANCELLED 409 `EVENT_READ_ONLY`, activity already cancelled 409, activity ended (`now >= endsAt`) 409. |
| Precondition order (event) | event not visible 404, no owner rights 403, event COMPLETED or CANCELLED 409 `EVENT_NOT_CANCELLABLE` (BR-06). |
| Activity cancel | The activity becomes CANCELLED, `SignupPort.cancelAllSignups(activityId)` is called, then `NotificationPort.activityCancelled(activityId, recipients)`. |
| BR-04 cascade | When the cancelled activity was the last non-cancelled one, the event becomes CANCELLED in the same transaction and `NotificationPort.eventCancelled(eventId, recipients)` is also called. |
| Event cancel | `cancelAllSignups` is called once for every activity that was SCHEDULED, the event and those activities become CANCELLED, and `eventCancelled` is called once with the union of the recipients. Already cancelled activities are not touched. |
| Rejected requests | Nothing is cancelled and no notification is sent. |
| Authoring copy | `AuthoringStatePort.stateChanged(event)` runs in the same transaction, so My events, authoring and the organization owner check see the cancellation. |
| Notifications | Sent after the state change, in the same transaction, so a failing port rolls the change back. |
| Concurrency | Both cancel paths load the event with an optimistic force-increment lock, so every cancel bumps the event version and the loser of a race gets 409 `CONCURRENT_MODIFICATION`. |

## Delete rules

| Rule | Behaviour |
|---|---|
| Precondition order | event not visible 404, no owner rights 403, event not DRAFT 409 `EVENT_NOT_DRAFT` ("Published events cannot be deleted, only cancelled.", BR-05). |
| Cascade | Activities and agenda items are removed by JPA cascade and by `on delete cascade` in the database. |

## Scheduled jobs

| Job | Behaviour |
|---|---|
| `EventCompletionJob` | Runs `EventCompletionService.completeEndedEvents()` with a fixed delay. Logs the count when at least one event was completed. A failed run is logged and retried on the next tick. |
| `eventlifecycle.completion.interval` | Delay between runs as an ISO-8601 duration. Default `PT1M`. |
| `eventlifecycle.completion.enabled` | Set to `false` to disable the job. Default `true`. The test configuration disables it. |
| Selection | Every PUBLISHED event whose last non-cancelled activity has `endsAt <= now` becomes COMPLETED with `completedAt = now` (US-23, BR-04). Events with no scheduled activity are skipped. DRAFT, COMPLETED and CANCELLED events are never selected (BR-01). |
| Idempotency | A completed event is no longer selected, so a repeated run completes nothing. |
| Transaction | One transaction per run. A concurrent cancellation of a selected event fails the save, the run rolls back and the next run retries. |
| Authoring copy | `AuthoringStatePort.stateChanged(event)` is called for each completed event, in the same transaction. |

## Provided interfaces

| Interface | Method | Semantics |
|---|---|---|
| `lifecycle.application.EventReadOnlyGuard` (Spring bean) | `void requireEditable(UUID eventId)` | 404 `EVENT_NOT_FOUND` when the event is missing; 409 `EVENT_READ_ONLY` when it is COMPLETED or CANCELLED (BR-06). |

The event-authoring share should call `requireEditable` before every edit of an event, its activities or its agenda. Attendance and feedback deliberately skip the guard (BR-06 exception).

## Frontend

Folder `frontend/` (React, TypeScript, Vite, React Router 7, Tailwind CSS; tests with Vitest and React Testing Library). Share code is in `frontend/src/features/event-lifecycle/`: `api/` (`types.ts` mirroring the backend records, `discovery.ts`, `lifecycle.ts`, `feedback.ts`, `reports.ts`), `pages/` (one folder per area: `search/`, `lifecycle/`, `feedback/`, `reports/`, `participant/`, `attendance/`), `components/`, `lib/categories.ts`, `routes.tsx`. The HTTP client shared by every feature is `frontend/src/lib/api/client.ts`. `App.tsx` mounts `eventLifecycleRoutes`.

| Route | Page |
|---|---|
| `/events` | `EventSearchPage`: keyword, date range, organization and category filters (US-24, US-25), mirrored into the URL query string. |
| `/events/:eventId/lifecycle` | `EventLifecyclePage`: event state, activity states, and the confirmed actions cancel event, cancel activity and delete draft, shown according to `permissions` (US-20, US-21, US-22). |
| `/activities/:activityId/feedback` | `GiveFeedbackPage`: loads the eligibility, shows the message for the ineligibility reason or a required 1-5 rating with an optional comment (max 2000 characters) (US-47, BR-16). |
| `/events/:eventId/report` | `EventReportPage`: per-activity table (attendance shown as a percent with one decimal, a dash for missing values), a CSV download button (the CSV is fetched with the shared auth header, turned into a Blob and saved through an object URL), and an expandable feedback summary per activity with distribution and anonymous comments (US-48, US-49, US-50). |

`apiFetch` calls relative `/api/...` paths; the Vite dev server proxies them to `http://localhost:8080`. Provisional: when `localStorage` holds `devUserId`, it is sent as the `X-User-Id` header; the authentication share replaces this. A non-2xx response throws `ApiError { status, code, message }`, with `message` taken from the ProblemDetail `detail` (fallback `title`). Date filters are sent as ISO instants: `from` is the local start of day and `to` the local end of day (23:59:59.999).

| Command (in `frontend/`) | Purpose |
|---|---|
| `npm install` | Install dependencies |
| `npm run dev` | Dev server with the `/api` proxy |
| `npm test` | Run Vitest once |
| `npm run build` | Type-check and build |
| `npm run lint` | Run oxlint |

## Reconciliation checklist

| Item | Provisional (this share) | Replaced by |
|---|---|---|
| ~~Stub `HeaderCurrentUserProvider`~~ | `CurrentUserProvider`, reads `X-User-Id` | Done in PR #64: replaced by `SessionCurrentUserProvider`; the stub class and the frontend `devUserId` header are removed. |
| Stub `StubOrganizationDirectory` | `OrganizationDirectory` | Organization-membership bean (All16): membership, Org Admin, name, case-insensitive name search. |
| Stub `StubEventTeamDirectory` | `EventTeamDirectory` | Event-team bean (All16): `OWNER`, `EDITOR`, `STAFF` roles. |
| Stub `StubPrivateActivityInvitations` | `PrivateActivityInvitations` | Invitation bean (jose03pedro). |
| Stub `StubSignupPort` | `SignupPort` | Signup bean (lucianvaleanu): `cancelAllSignups`, `figures`, `wasMarkedPresent`. |
| Stub `StubNotificationPort` | `NotificationPort` | Notification bean (neon1024). |
| `LifecycleEvent` / `lifecycle_event` | Provisional entity and table | Authoring event entity and table. Required fields: id, organization id, title, description, category, state (`DRAFT, PUBLISHED, COMPLETED, CANCELLED`), `publishedAt`, `cancelledAt`, `completedAt`, optimistic `version`. |
| `LifecycleActivity` / `lifecycle_activity` | Provisional entity and table | Authoring activity entity and table. Required: event id, title, `startsAt`, `endsAt`, visibility, state (`SCHEDULED, CANCELLED`), `cancelledAt`. |
| `LifecycleAgendaItem` / `lifecycle_agenda_item` | Provisional entity and table | Authoring agenda item. |
| `EventState`, `ActivityState`, `ActivityVisibility`, `EventCategory` | Provisional enums | Authoring enums; keep the constant names. |
| `lifecycle_feedback` | Owned by this share | Keep. Its `activity_id` foreign key must point at the authoring activity table. |
| `EventReadOnlyGuard.requireEditable` | Provided by this share | Call from every authoring edit of an event, activity or agenda. |
| Repositories, `EventAccessPolicy`, services, search query | Read the provisional entities | Re-point to the authoring entities and repositories. |
| Flyway `V2026111001`, `V2026111002` | Create the `lifecycle_*` tables | Drop or alter the provisional tables created by `V2026111001`; keep `V2026111002` with its foreign key retargeted. |
| Frontend `/events` | Search page | Mount alongside authoring routes without a path clash. |

## Known limitations

- Search runs in memory: candidate events are loaded in one query and filtered, sorted and paged in Java.
- Ports are called inside the service transaction. Real adapters must join the transaction or defer their side effects until after commit, otherwise a rollback leaves the side effects behind. At reconciliation, move the `NotificationPort` calls after commit (for example `@TransactionalEventListener(AFTER_COMMIT)`).
- The completion job runs in a single transaction per run; one failing event rolls back the whole run until the next tick.
- `X-User-Id` is a provisional header with no authentication; any caller can impersonate any user.
- All ports are stubbed: signup figures are zero, no one is attended, and no notification leaves the process until the real beans exist.
- The provisional model has no event-authoring operations (create, publish, edit); `publish` exists for test fixtures only.
