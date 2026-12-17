# AXIVESTRA — Supplemental Nine Foundational UX Laws Audit

**User supplied:** 11 December 2026  
**Repository state inspected:** PR #130, branch `fix/axivestra-data-portability-contrast`, base commit `704228eae5c76027e7d0cab40315394a8b717522`  
**Purpose:** assess the nine laws shown in the user's reference image against existing AXIVESTRA code and workflows. This is a separate collection from the 19 UX/motion principles.

## Evidence and status

| Law | Existing AXIVESTRA evidence | Status | What remains |
|---|---|---|---|
| Jakob's Law | Persistent labelled sidebar navigation, module directory, workspace breadcrumb and stable quick-access patterns in `src/App.tsx`. | **FOUNDATION PRESENT — not user-validated** | Check route consistency, terminology and user expectations across desktop/mobile. No user study or task-completion comparison is recorded. |
| Hick's Law | `src/ModuleWorkbench.tsx` provides four counted quick filters (All, Follow-up set, No follow-up, Needs attention), a result count, sorting and Reset view. The same pattern is recorded in `docs/AXIVESTRA-19-UX-PRINCIPLES-STATUS.md`. | **IMPLEMENTED — scoped to module workbenches** | Validate that quick filters reduce decision effort without hiding less-common filters or status choices. |
| Fitts's Law | Selected Studio controls and shared key controls have 44 CSS-pixel target foundations; focus styling and a mobile Studio bounds test exist. | **PARTIAL** | Complete the planned route-wide control-boundary audit. Physical-device testing is not established by viewport emulation. Do not add another competing target-size system. |
| Von Restorff Effect | Primary actions use the selected theme accent; attention states are distinguished from neutral data, documented in the 19-principle production status. | **PARTIAL — visual hierarchy foundation** | Complete per-route hierarchy review so one primary action is prominent without competing accents or colour-only meaning. |
| Doherty Threshold | Immediate press/focus feedback is present; the 19-principle status records a two-frame lab measurement. | **PARTIAL — immediate feedback only** | Add representative end-to-end interaction latency telemetry and performance budgets; a two-frame lab measurement is not workflow latency evidence. |
| Miller's Law | Dashboard groups information into portfolio KPIs, attention metrics and six quick-access routes; deeper analytics and the module directory are collapsed disclosures in `src/App.tsx`. | **FOUNDATION PRESENT — not user-validated** | Verify grouping and chunk labels against actual user tasks and small-screen behaviour. Do not impose a fixed memory-capacity number as a rigid UI limit. |
| Goal-gradient Effect | The module Data Health view shows real populated-field counts and a completion bar derived from `presentFields(record) / dataFields.length` in `src/ModuleWorkbench.tsx`. | **IMPLEMENTED — data-completeness workflow only** | Keep progress bound to real captured fields. Do not imply overall deal, onboarding or task completion where those stages are not modelled. |
| Aesthetic-Usability Effect | 26 theme presets and a semantic token/design foundation exist in UI Experience Studio. | **VISUAL FOUNDATION PRESENT — effect not verified** | Validate perceived usability and error/task outcomes. Theme variety alone does not prove that aesthetics improved usability. |
| Peak-End Rule | Completion and blocked-action notices exist; the 19-principle status specifically says next-step/recovery copy review remains. | **PARTIAL — outcome feedback** | Review success, cancellation, failure and blocked workflows for a clear result, next step and recovery path. |

## Separation from the existing 19 principles

The existing `src/UXPrinciplesLab.tsx` collection contains 19 distinct motion/interaction principles: Rolling Numbers, Staggering, Exaggeration, Shared Element Transitions, Origin Awareness, Morph, Scroll Snap, Squash and Stretch, Rubber Banding, Labor Illusion, Doherty Threshold, Anticipation, Skeleton Screens, Fitts's Law, Von Restorff Effect, Change Blindness, Interruptible Motion, Peak-End Rule and Fling.

The overlap is intentional where the concepts recur (Fitts, Von Restorff, Doherty and Peak-End). Do not add duplicate cards or inflate the 19 count to 28. The nine-law audit records the separate source grouping and cross-references existing implementations.

## Acceptance rules

- Keep current production features where they already satisfy a law; improve their tests or coverage instead of creating duplicate UI.
- Label a foundation or partial use accurately; do not promote it to verified app-wide implementation without route-level evidence.
- Do not claim user validation, research outcomes, latency budgets or physical-device coverage unless those checks actually happened.
- Preserve keyboard/touch access, responsive layouts, semantic status and reduced-motion preferences.
- Apply laws where they improve the actual workflow; do not add decorative complexity to financial, legal, property or asset records.
- Revisit this table when route/device tests or genuine user research add new evidence.

## Inspected source files

- `src/App.tsx` — navigation, dashboard hierarchy, quick-access links and progressive disclosure.
- `src/ModuleWorkbench.tsx` — counted filters, sorting, result counts, data-health counts and completion bar.
- `src/UXPrinciplesLab.tsx` — 19 separate interactive principle demonstrations.
- `docs/AXIVESTRA-19-UX-PRINCIPLES-STATUS.md` — production scope and acceptance caveats.
- `docs/AXIVESTRA-UI-EXPERIENCE-STUDIO.md` — Studio presets, motion, VFX and mixed-reference browser.

No new UI component or runtime dependency is added by this audit.
