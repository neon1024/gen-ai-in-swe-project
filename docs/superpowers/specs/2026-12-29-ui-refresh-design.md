# UI refresh: the "printed programme" style

Requested by DuarteLagoela on 2026-12-29. Peer review: Pending student review. Requirements: NFR-003, NFR-004 (maintainability). No feature, endpoint or permission changes.

## Problem

The interface used two visual languages: custom pastel classes (Discover, event page, report) and raw Tailwind greys and blues (Organizations, authoring). A browser check on 2026-12-29 also found:

- `index.css` was not in a cascade layer, so rules such as `a { color: inherit }` overrode Tailwind utilities. The "New event" button showed dark text on blue.
- Every signed-in page scrolled sideways by 22 px at a width of 375 px.
- "Cancel activity" had no button styling.

## Approaches

| Approach | Trade-off |
|---|---|
| "Campus board": sidebar, rounded cards, cobalt, Outfit headings | Built first. DuarteLagoela rejected it: forms and pages looked very simple and AI-generated |
| Printed programme with yellow as the main color | Built second. DuarteLagoela asked for a color closer to UBB instead |
| **Printed programme in UBB blue (chosen)** | Editorial grid and bold type from the UI/UX Pro Max styles, in the university's color. Needs more care with long titles than plain cards do |

## Design

- **Color.** UBB blue `#004e83`, taken from the [university logo](https://www.ubbcluj.ro/img/Logo-UBB.svg), for navigation, page headers and main actions. Other saturated colors belong to event categories. Every category also has a text label, so color never carries meaning alone.
- **Signature element.** Lists read like a printed programme: full-width ruled rows, each starting with a date block in the category color.
- **Type.** Archivo for everything, condensed and bold in headings.
- **Shape.** Nearly square corners and thin rules instead of cards; no shadows except on dialogs.
- **Navigation.** Top bar joined to a blue page header; bottom bar with icons and labels on phones; skip link.
- **Forms.** Grouped into named sections, with the explanation on the left and the fields on the right. Categories are colored tiles. New event shows a live preview of its Discover row.
- **Form feedback.** Buttons show when a request is running. Errors stay on the page and authoring errors take focus. Dialogs keep focus inside. A failed request always shows a message.
- **Accessibility.** Text contrast at least 4.5:1, control borders at least 3:1, visible focus, touch targets of at least 44 px on phones, reduced motion respected.

## Code structure

- `src/index.css`: tokens in `:root`, exposed through `@theme`; element rules in `@layer base`, shared classes in `@layer components`. Utilities therefore win.
- `src/components/ui/`: `button`, `badge`, `input`, `notice`, `page-header`, `empty-state`, `form-section`. Pages use these instead of palette utilities such as `bg-blue-700`.
- `src/components/`: `DateBlock`, `EventRow` and `SlotTime`, shared between features. `src/lib/category.ts` maps a category to its color.
- `src/features/event-authoring/components/CategoryPicker.tsx`: the category tiles, built on radio buttons.

## Out of scope

Dark mode, new screens and backend work.

## Verification

Existing test assertions stay. New tests cover `DateBlock`, the skip link, dialog focus, error focus and sign-in errors. A browser pass covers every reachable page at 1280 px and 375 px, plus the main demo flows.
