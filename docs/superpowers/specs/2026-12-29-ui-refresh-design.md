# UI refresh: the "campus board" style

Requested by DuarteLagoela on 2026-12-29, who delegated the choice of style. Peer review: Pending student review. Requirements: NFR-003, NFR-004 (maintainability). No feature, endpoint or permission changes.

## Problem

The interface used two visual languages: custom pastel classes (Discover, event page, report) and raw Tailwind greys and blues (Organizations, authoring). A browser check on 2026-12-29 also found:

- `index.css` was not in a cascade layer, so rules such as `a { color: inherit }` overrode Tailwind utilities. The "New event" button showed dark text on blue.
- Every signed-in page scrolled sideways by 22 px at a width of 375 px.
- "Cancel activity" had no button styling.

## Approaches

| Approach | Trade-off |
|---|---|
| Vibrant block-based throughout | First match for "event management" in the UI/UX Pro Max data. Energetic, but its oversized sections and animated patterns suit a landing page, not forms and tables |
| Flat and accessible throughout | Match for learning platforms. Clear and quick, but gives events no character |
| **Flat and accessible, with block color for event categories (chosen)** | Forms and tables stay quiet; color goes to what students scan for: what kind of event, and when |

## Design

- **Color.** White surfaces, navy ink, cobalt for actions. Saturated color belongs to event categories. Every category also has a text label, so color never carries meaning alone.
- **Signature element.** A date block in the category color starts each event row, in Discover and in My events.
- **Type.** Outfit for headings, Plus Jakarta Sans for text and controls. No monospace.
- **Shape.** 10 px corners, 1 px borders, no shadows except on dialogs.
- **Navigation.** Sidebar on desktop; bottom bar with icons and labels on phones; skip link.
- **Accessibility.** Text contrast at least 4.5:1, control borders at least 3:1, visible focus, touch targets of at least 44 px on phones, reduced motion respected.

## Code structure

- `src/index.css`: tokens in `:root`, exposed through `@theme`; element rules in `@layer base`, shared classes in `@layer components`. Utilities therefore win.
- `src/components/ui/`: `button`, `badge`, `input`, `notice`, `page-header`, `empty-state`. Pages use these instead of palette utilities such as `bg-blue-700`.
- `src/components/DateBlock.tsx`: `DateBlock({ category, date })` and `CategoryLabel({ category, children })`, shared by two features.

## Out of scope

Dark mode, new screens, copy changes beyond removed decorative lines, and backend work.

## Verification

Existing tests keep their assertions. New tests cover `DateBlock` and the skip link. A browser pass covers every reachable page at 1280 px and 375 px, plus the main demo flows.
