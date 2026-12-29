# UI Refresh Implementation Plan

**Goal:** Give every screen one visual system without changing behavior.

**Spec:** [UI refresh design](../specs/2026-12-29-ui-refresh-design.md)

**Global constraints:** no new dependencies; existing accessible names, roles and routes stay; existing test assertions stay unedited.

**Review focus:** events without a date; unknown categories; long titles at 375 px; read-only events; wide report table on phones.

- [x] **Task 1, foundation.** Rewrite `src/index.css` in layers; load fonts from `index.html`; update `components/ui/*`; add `notice`, `page-header`, `empty-state`, `DateBlock`. Tests: `DateBlock.test.tsx`.
- [x] **Task 2, shell.** `AppShell.tsx`: skip link, navigation, phone bottom bar. Test: skip link in `App.test.tsx`.
- [x] **Task 3, pages.** Move authentication, event-lifecycle, event-authoring and organization-membership pages to the shared components. No palette utilities (`gray-`, `blue-`, `green-`, `red-`) remain in `src`.
- [x] **Task 4, verification.** `npm run lint`, `npm test`, `npm run build`; browser pass at 1280 px and 375 px; contrast check; demo flows.
- [x] **Task 5, redesign after feedback.** Replace the first style with the printed programme in UBB blue: `index.css`, top bar and page header, `EventRow`, `SlotTime`, `form-section`, `CategoryPicker`, live preview on New event. Tests: `confirm-dialog.test.tsx`, `AuthPage.test.tsx`, error focus in `EventAuthoringPage.test.tsx`. Repeat Task 4.
