# AXIVESTRA — 19 UX and Motion Principles Status

**Review date:** 9 December 2026  
**Application baseline reviewed:** main 4de95e6b5c992734ba3cb8aac95118eae59fb5b5.  
**Current implementation branch:** PR #130 · 19-principle lab added in commit `3268341` and integrated in `3c88979`.

## Status definitions

- **FOUNDATION EXISTS** — supporting infrastructure exists only within the stated scope; do not infer app-wide rollout.
- **NOT IMPLEMENTED** — inspected specification/code explicitly excludes the capability.
- **NOT VERIFIED** — inspected evidence does not establish a complete implementation; route-by-route audit remains open.\n- **LAB DEMO IMPLEMENTED — PRODUCTION WORKFLOW INTEGRATION NOT VERIFIED** — a working interactive example exists in the Studio, but the relevant live workflows and device acceptance remain open.

| # | Principle | Evidence / intended AXIVESTRA use | Status |
|---:|---|---|---|
| 1 | Rolling Numbers | Studio preview figures are static synthetic values; record-derived counter animation contract not established. | LAB DEMO IMPLEMENTED — PRODUCTION WORKFLOW INTEGRATION NOT VERIFIED |
| 2 | Staggering | No shared sequence timing/retarget contract in reviewed Studio. | LAB DEMO IMPLEMENTED — PRODUCTION WORKFLOW INTEGRATION NOT VERIFIED |
| 3 | Exaggeration | Intensity preference exists, but not a documented feedback design rule across app flows. | LAB DEMO IMPLEMENTED — PRODUCTION WORKFLOW INTEGRATION NOT VERIFIED |
| 4 | Shared Element Transitions | Main motion spec says FLIP/shared-element transitions and global route manager are absent. | LAB DEMO IMPLEMENTED — PRODUCTION WORKFLOW INTEGRATION NOT VERIFIED |
| 5 | Origin Awareness | No shared origin geometry contract established. | LAB DEMO IMPLEMENTED — PRODUCTION WORKFLOW INTEGRATION NOT VERIFIED |
| 6 | Morph | No state/shape morph primitive or tested use in the inspected Studio scope. | LAB DEMO IMPLEMENTED — PRODUCTION WORKFLOW INTEGRATION NOT VERIFIED |
| 7 | Scroll Snap | No workflow-specific scroll-snap implementation established. | LAB DEMO IMPLEMENTED — PRODUCTION WORKFLOW INTEGRATION NOT VERIFIED |
| 8 | Squash and Stretch | No tested use; must never distort financial/legal data. | LAB DEMO IMPLEMENTED — PRODUCTION WORKFLOW INTEGRATION NOT VERIFIED |
| 9 | Rubber Banding | No physics/elastic overscroll system. | LAB DEMO IMPLEMENTED — PRODUCTION WORKFLOW INTEGRATION NOT VERIFIED |
| 10 | Labor Illusion | No real staged progress model across async workflows established. | LAB DEMO IMPLEMENTED — PRODUCTION WORKFLOW INTEGRATION NOT VERIFIED |
| 11 | Doherty Threshold | No instrumented critical-action latency budgets captured. | LAB DEMO IMPLEMENTED — PRODUCTION WORKFLOW INTEGRATION NOT VERIFIED |
| 12 | Anticipation | No reusable pre-action cue and test established. | LAB DEMO IMPLEMENTED — PRODUCTION WORKFLOW INTEGRATION NOT VERIFIED |
| 13 | Skeleton Screens | No central shape-accurate skeleton system/test established. | LAB DEMO IMPLEMENTED — PRODUCTION WORKFLOW INTEGRATION NOT VERIFIED |
| 14 | Fitts's Law | Studio buttons/selects now have 44px minimum block targets, theme tiles/toggles enlarged, and mobile Playwright checks visible button bounds; full app not covered. | LAB DEMO IMPLEMENTED — PRODUCTION WORKFLOW INTEGRATION NOT VERIFIED |
| 15 | Von Restorff Effect | Theme accent tokens exist; no per-workflow hierarchy rule/audit. | LAB DEMO IMPLEMENTED — PRODUCTION WORKFLOW INTEGRATION NOT VERIFIED |
| 16 | Change Blindness | Important record edit/sync/conflict state feedback not assessed end-to-end. | LAB DEMO IMPLEMENTED — PRODUCTION WORKFLOW INTEGRATION NOT VERIFIED |
| 17 | Interruptible Motion | Studio now has configurable, replayable CSS transform/opacity preview; no retargetable FLIP/global route motion engine. | LAB DEMO IMPLEMENTED — PRODUCTION WORKFLOW INTEGRATION NOT VERIFIED |
| 18 | Peak-End Rule | No task completion/recovery journey review documented. | LAB DEMO IMPLEMENTED — PRODUCTION WORKFLOW INTEGRATION NOT VERIFIED |
| 19 | Fling | No velocity-based interaction or physical-device tests; motion spec explicitly excludes it. | LAB DEMO IMPLEMENTED — PRODUCTION WORKFLOW INTEGRATION NOT VERIFIED |

## Current configurable preview foundation

The Studio has controls for duration (150–900 ms), easing, direction, trigger, enable/disable and global speed/intensity. Speed maps inversely to duration: 50% = 360ms, 100% = 180ms, 180% = 100ms. OS/in-app reduced motion suppresses non-essential animation. This is a preview system, not evidence that all principles are complete.

## Next implementation priorities

1. Extend the 44px target-size audit to all 17 workspace routes.
2. Implement truthful loading/skeleton states for actual async record/source operations.
3. Instrument search/save/sync latency, then optimise measured bottlenecks.
4. Improve edit/sync/conflict/approval confirmation and recovery feedback.
5. Only then add record-derived counters/stagger transitions; defer physics/shared-element/fling until a specific screen justifies them.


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
