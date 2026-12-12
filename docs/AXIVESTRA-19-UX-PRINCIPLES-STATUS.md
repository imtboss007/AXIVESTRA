# AXIVESTRA — 19 UX and Motion Principles Status

**Review date:** 10 December 2026  
**Application baseline:** main `4de95e6b5c992734ba3cb8aac95118eae59fb5b5`.  
**Implementation branch:** PR #130, continuing on `fix/axivestra-data-portability-contrast`.  
**Scope:** the table below records evidence-backed production use, not a claim of universal rollout.

## Status definitions

- **IMPLEMENTED** — the interaction is present in the named production surface and has an accessible fallback.
- **PARTIAL** — a real production use exists, but route-wide or device-level acceptance remains open.
- **LAB ONLY** — an interactive Studio example exists; no verified production workflow use is claimed.
- **NOT IMPLEMENTED** — no production use is currently established.

| # | Principle | Verified production use | Status |
|---:|---|---|---|
| 1 | Rolling Numbers | Dashboard counters animate from real record-derived numeric values with DOM refs and requestAnimationFrame. | PARTIAL — dashboard counts |
| 2 | Staggering | First eight actual module-record cards enter in a short bounded sequence. | PARTIAL — targeted lists |
| 3 | Exaggeration | Theme accent separates primary actions; high-risk attention states retain distinct emphasis. | PARTIAL — per-route hierarchy audit remains |
| 4 | Shared Element Transitions | Workspace navigation uses native View Transitions with a direct state-update fallback. | PARTIAL — workspace routes, not every record/detail transition |
| 5 | Origin Awareness | Selected key controls capture pointer origin for a local interaction highlight. | IMPLEMENTED — selected key controls |
| 6 | Morph | Stateful tabs and native route transitions bridge related workspace views. | PARTIAL — no universal morph primitive |
| 7 | Scroll Snap | Stage strips and kanban columns snap to useful horizontal positions. | IMPLEMENTED — those collections |
| 8 | Squash and Stretch | Key controls use restrained press-scale feedback without distorting business data. | IMPLEMENTED — selected key controls |
| 9 | Rubber Banding | Horizontal collections preserve native platform scrolling and contained overscroll. | IMPLEMENTED — native scrolling |
| 10 | Labor Illusion | Company membership loading shows a truthful content-shaped skeleton only while its real fetch is pending. | PARTIAL — other async workflows remain |
| 11 | Doherty Threshold | Immediate press/focus feedback is present; end-to-end latency budgets are not yet instrumented. | PARTIAL |
| 12 | Anticipation | Destructive and invitation-revocation actions preview consequences through confirmation. | PARTIAL — consequential-flow review remains |
| 13 | Skeleton Screens | Company member roster has a real loading skeleton with an accessible loading status. | PARTIAL — other async surfaces remain |
| 14 | Fitts's Law | Shared key controls use a 44px minimum target. | PARTIAL — 17-route and physical-device bounds audit remains |
| 15 | Von Restorff Effect | Primary actions use the selected theme accent; attention states are separated from neutral data. | PARTIAL — per-route hierarchy review remains |
| 16 | Change Blindness | App notices and sharing success/error states use polite live announcements. | IMPLEMENTED — those status surfaces |
| 17 | Interruptible Motion | Native route/state transitions do not lock input and have reduced-motion bypasses. | PARTIAL — interruption tests remain |
| 18 | Peak-End Rule | Completion and blocked-action notices communicate outcomes; next-step/recovery copy still needs review. | PARTIAL |
| 19 | Fling | Stage strips and kanban preserve native touch momentum with button/keyboard alternatives. | IMPLEMENTED — those collections |

## Current configurable preview foundation

The Studio has controls for duration (150–900 ms), easing, direction, trigger, enable/disable and global speed/intensity. Speed maps inversely to duration: 50% = 360ms, 100% = 180ms, 180% = 100ms. OS/in-app reduced motion suppresses non-essential animation. This is a preview system, not evidence that all principles are complete.

## Remaining production acceptance work

1. Finish the 44px target-size audit across all 17 workspace routes and test at real mobile widths.
2. Add truthful skeletons only to actual pending async record/source operations.
3. Instrument search, save and sync latency before changing their behaviour.
4. Review record edit, sync conflict, approval and destructive-action recovery copy.
5. Add record-derived transitions only where they improve task clarity; do not animate financial or legal values decoratively.


## Interactive implementation checkpoint — 9 December 2026

A dedicated **19 Principles** tab is now integrated into the existing UI Experience Studio. The new `src/UXPrinciplesLab.tsx` provides one interactive example for each named principle, with compact responsive cards, keyboard-operable controls, a reduced-motion fallback and no new runtime dependency.

This is a demonstrator and implementation contract, not a claim that every production route has been comprehensively migrated. In particular:
- Rolling Numbers uses an explicitly labelled sample counter; production counters must bind to real record-derived values.
- Labor Illusion and Skeleton Screens are isolated examples; actual workflow progress must be driven by real asynchronous operations.
- Doherty Threshold reports a two-frame UI response measurement in the lab; it does not substitute for end-to-end latency telemetry.
- Fling uses native touch momentum and scroll snapping; physical-device inertia acceptance remains outstanding.
- Shared Element Transitions use the browser View Transition API where available and an instant state fallback elsewhere.
- The remaining principles have interactive state/feedback examples in the lab. Their adoption in all relevant production workflows remains a route-by-route task.

**Acceptance gate:** the new desktop and mobile Playwright tests must pass on the exact PR #130 head before this lab is called verified. Do not relabel the earlier 19 rows as universally implemented until workflow-level acceptance is complete.


## Production workflow integration checkpoint — 10 December 2026

The current PR adds selected production uses of the 19 principles to the actual AXIVESTRA application. This is a scoped implementation, not a claim that every principle is complete on every route.

| # | Principle | Current production use | Status |
|---:|---|---|---|
| 1 | Rolling Numbers | Dashboard counts animate from real record-derived values using a DOM ref and requestAnimationFrame. | PARTIAL — dashboard counts only |
| 2 | Staggering | The first eight real module-record cards enter in a short ordered sequence. | PARTIAL — targeted lists |
| 3 | Exaggeration | The selected theme accent identifies primary actions; existing high-risk attention states remain distinct. | PARTIAL — route-level hierarchy review remains |
| 4 | Shared Element Transitions | Workspace navigation uses native View Transitions with a direct fallback. | PARTIAL — route-level, not every record/detail transition |
| 5 | Origin Awareness | Key controls record pointer position and show a restrained local interaction highlight. | IMPLEMENTED for selected key controls |
| 6 | Morph | Existing stateful tabs and native route transitions bridge related workspace views. | PARTIAL — no universal morph primitive |
| 7 | Scroll Snap | Stage strips and kanban columns snap to useful horizontal positions. | IMPLEMENTED for those collections |
| 8 | Squash and Stretch | Subtle press-scale feedback is applied to key controls. | IMPLEMENTED; suppressed under reduced motion |
| 9 | Rubber Banding | Horizontal collections use native platform scrolling and contained overscroll. | IMPLEMENTED through native scrolling |
| 10 | Labor Illusion | Company membership loading uses truthful content-shaped skeletons only while the real fetch is pending. | PARTIAL — other async workflows remain |
| 11 | Doherty Threshold | Immediate press/focus feedback exists; end-to-end latency telemetry is not yet instrumented. | PARTIAL |
| 12 | Anticipation | Existing confirmations preview consequences before destructive and invitation-revocation actions. | PARTIAL — all consequential flows still need review |
| 13 | Skeleton Screens | Company member roster has an actual loading skeleton and accessible status. | PARTIAL — not all async surfaces |
| 14 | Fitts's Law | Shared key controls use a 44px minimum target. | PARTIAL — route and physical-device bounds audit remains |
| 15 | Von Restorff Effect | Primary actions use the theme accent; attention states are separated from neutral data. | PARTIAL — per-route review remains |
| 16 | Change Blindness | App notices are polite live regions; sharing success/error feedback is announced. | IMPLEMENTED on these status surfaces |
| 17 | Interruptible Motion | Native route/state transitions do not lock input and have reduced-motion bypasses. | PARTIAL — interruption tests remain |
| 18 | Peak-End Rule | Existing completion/blocked-action notices communicate outcomes; next-step copy review remains. | PARTIAL |
| 19 | Fling | Stage strips and kanban preserve native touch momentum with alternative controls. | IMPLEMENTED for those collections |

The reduced-motion policy is intentionally scoped to non-essential motion. Focus, validation, status and state feedback remain visible; no blanket global transition kill is used.


## Technique library and generative VFX increment — 10 December 2026

The UI Experience Studio now has a searchable in-app browser for all 462 rows parsed from `docs/TECHNIQUE_REFERENCE_CATALOG_400_PLUS.md`. Entries retain their category, intended value, method/repository fit, licence/quality gate and source-declared decision status. The bank is intentionally mixed: techniques, patterns, styles, architecture, AI and validation references. A catalogue row is not a shipped feature.

The VFX Studio adds an original Canvas2D generative force field with noise-flow, pointer attract, repel and orbit modes. Quality is capped at 24/44/68 particles, device-pixel ratio is capped, animation pauses when hidden/off-screen, cleanup disconnects observers/cancels frames, and OS/in-app reduced motion leaves a static composition. This is a lightweight procedural particle effect, not a WebGL/WebGPU shader or 3D scene.


## Source-derived production technique application — 11 December 2026

The Module Workbench now uses a first production slice of named reference-bank techniques rather than only showing them in the Experience Studio:

| Source technique / pattern | Production implementation | Scope |
|---|---|---|
| Visual hierarchy, Progressive disclosure and Hick's Law | Counted quick filters reduce repeated navigation through status options; clear result counts and sorting expose the next useful choice | All module workbenches |
| Contextual filtering / contextual empty states | Needs-attention filter reuses the same real record-completeness rule shown by the data-health KPI | All module workbenches |
| Search feedback | Accessible labelled search with clear action and live result count | All module workbenches |
| Sorting and scan hierarchy | Default, name, highest value and next-follow-up sort modes | All module workbenches |
| Progressive density / responsive grids | Comfortable and compact card layouts while retaining every record action | Card view |
| Fitts's Law and focus visibility | Clear keyboard focus and touch-friendly filter controls | Module workbench controls |
| Interruptible / reduced-motion behaviour | Filter/control transitions and card entry animation are suppressed for reduced-motion preference | Module workbench controls |

This is a real production increment, not a claim that all catalogue entries or all 19 principles have been completed. The 462-entry catalogue remains a mixed reference bank and is not represented as 462 shipped features. VFX and motion techniques remain selective: only effects that support the workflow and meet performance, accessibility and licensing gates should ship in data-heavy business screens.


## Source-derived magnetic interaction — 11 December 2026

The catalogue's exact **Magnetic buttons where suitable** reference is now applied to the two high-intent Create/Add record actions in the Module Workbench. The adapted React Bits Magnet implementation uses a restrained 5px offset and low tilt, and activates only for fine-pointer devices when reduced motion is not requested. Touch devices and reduced-motion users receive the unchanged native button. This effect is deliberately not attached to every button or data row.


## Source-derived holographic record cards — 11 December 2026

The exact catalogue entry **Holographic cards** is now used on the real Module Workbench record cards. Pointer position controls a low-opacity two-tone reflected light and a shallow 4-degree maximum tilt. The effect is limited to fine-pointer desktops with reduced motion disabled; touch and reduced-motion layouts remain flat and unchanged. The underlying record content, action buttons and data remain fully readable and interactable.


## Source-derived FLIP expansion — 11 December 2026

The AXIVESTRA master prompt's exact motion technique **FLIP animations** is now used when record cards expand or collapse. The workbench captures card bounds before the state change, measures the new layout on the next frame, and animates the inverse translation/scale back to identity. It operates only on visible record cards, falls back to the immediate state change under reduced motion, and introduces no external dependency.


## Dedicated Property Sharing workspace — 11 December 2026

Property Sharing has been promoted from the generic module-workbench renderer to a dedicated first-class workspace route and primary navigation destination. It continues to read and write the existing `Sharing Property` records and saved `__shareAllocations` contact references; no new table, record format or ownership arithmetic was introduced.

The dedicated view applies source techniques to the actual property-sharing workflow:
- Bento-style KPI and register layout for property records, 100% allocation status, allocation review and mortgage/loan linkage.
- Donut allocation visualisation and a property-by-property owner position ledger; percentages remain tied to their source property and are never summed across unrelated properties.
- Transfer-stage timeline/filtering for proposed, terms agreed, due diligence, draft deed, registration, mutation, completed, disputed and cancelled states.
- Recognition-over-recall filter chips, status/search filters, sorting and progressive disclosure of deed, transfer, mortgage, loan and settlement details.
- Responsive owner cards, keyboard-visible focus, reduced-motion-safe interactions and the existing add/edit/delete/follow-up/task/WhatsApp actions.

**Boundary:** the workspace displays the user's saved information; it does not independently verify title, beneficial ownership, deed validity, encumbrances, stamp duty, lender consent or registration.


## Production workspace intelligence increment — 11 December 2026

A further source-driven production slice adds live, domain-specific insight panels to Overview, Contacts and Financials. This increment reuses the current record collections and does not add persisted fields, database migrations, sample records or new runtime dependencies.

| Workspace | Source-derived techniques / principles | Production implementation |
|---|---|---|
| Overview | Bento hierarchy, data visualisation, progressive disclosure, responsive grids, Fitts's Law, clear data provenance | A three-panel command deck shows six-month recorded inflow/outflow, top workspace record concentration and overdue / due-today / upcoming task pressure. Chart months and workspaces are directly selectable and navigate to their real records. |
| Contacts | Relationship intelligence, role-based filtering, visual hierarchy, progressive disclosure, explicit relationship provenance | A contact snapshot shows saved profiles, connected/unlinked profiles, role distribution and most-connected profiles. Link counts are based only on saved contact IDs from property, task and financial records; names alone are not treated as relationships. Selecting a role applies that role to the existing directory filter. |
| Financials | Time-series data visualisation, category breakdown, interactive drill-down, responsive layout and accessible controls | A new analysis panel switches between six-month recorded movement and transaction-type breakdown. Selecting a month updates the readout. Inflows/outflows use the existing recognised transaction categories; unrecognised types remain separately labelled and are not silently classified. |
| Follow-up Registry | Status hierarchy, counted filters, timeline/calendar/person grouping and progressive disclosure | Existing production surface retained: live counts, Overdue/Today/Upcoming/Completed quick filters, person/timeline/calendar views, multi-field filtering and export. |

The panels use CSS-only bars and responsive layout; they do not introduce WebGL, continuous particle motion, automatic playback or a new third-party dependency. Monetary values remain labelled as recorded transactions, not bank balances or forecasts. This increment is a scoped production application of selected source items, not completion of the entire 462-entry reference bank or all 19 principles.
