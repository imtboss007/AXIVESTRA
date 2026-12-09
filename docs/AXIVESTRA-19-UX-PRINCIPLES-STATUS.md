# AXIVESTRA — 19 UX and Motion Principles Status

**Audit baseline:** main at 4de95e6b5c992734ba3cb8aac95118eae59fb5b5  
**Review date:** 9 December 2026  
**Scope inspected:** src/UIExperienceStudio.tsx, src/lib/ui-experience.mjs, scripts/ui-experience.test.mjs, docs/AXIVESTRA-UI-EXPERIENCE-STUDIO.md and docs/MOTION_ENGINE_SPECIFICATION.md.

## Current foundation

Phase 21 has 26 theme presets, semantic design tokens, local motion intensity/speed controls, manual VFX quality tiers, an explicit reduced-motion preference, operating-system prefers-reduced-motion handling and an optional Canvas2D particle preview. The Studio now also exposes preview duration, easing, direction, activation trigger and enable/disable controls, with a working replayable CSS transition. This is a configurable preview, not a state-retargetable global motion engine, WebGL/3D renderer or cinematic compositor. Its sample values are marked as samples, not business data.

**Status definitions**

- **FOUNDATION EXISTS** — supporting infrastructure is present, but it does not prove the named principle is implemented end-to-end.
- **NOT IMPLEMENTED** — the current motion specification explicitly excludes the capability, or the reviewed implementation shows only a replay/demo label rather than the behaviour.
- **NOT VERIFIED** — the reviewed evidence does not establish an implementation. This is not a claim that no route anywhere contains a similar local effect; route-by-route inspection remains open.

## Principle-by-principle matrix

| # | Principle | Current evidence | Status | Acceptance evidence required |
|---:|---|---|---|---|
| 1 | Rolling Numbers | Studio preview metrics are static sample values; no count interpolation contract or focused test is present in the reviewed Studio files. | NOT VERIFIED | Reusable numeric transition for appropriate record-derived values; stable final value, locale/currency correctness, reduced-motion fallback and browser test. |
| 2 | Staggering | No sequence timing or stagger contract is exposed by the reviewed Studio controls/specification. | NOT VERIFIED | One justified multi-item entry sequence, bounded delays, interruptible completion and reduced-motion behaviour test. |
| 3 | Exaggeration | Motion intensity is configurable, but the reviewed sources do not establish a controlled exaggeration rule for emphasis or feedback. | NOT VERIFIED | Use only on meaningful feedback; avoid excessive scale/overshoot; test keyboard, touch and reduced-motion states. |
| 4 | Shared Element Transitions | Motion specification explicitly lists FLIP/shared-element transitions and a global route transition manager as not implemented. | NOT IMPLEMENTED | Stable element identity across routes/states, focus preservation, interruption handling, reduced-motion alternative and route-level browser tests. |
| 5 | Origin Awareness | No origin geometry/state contract is shown in the reviewed Studio implementation. | NOT VERIFIED | Transitions originate from the actual invoking control or record; verify on resize, scroll, route changes and mobile. |
| 6 | Morph | No shape/attribute morph primitive or corresponding test is established by the reviewed Studio sources. | NOT VERIFIED | A bounded, optional morph for a real state change, with non-animated equivalent and lifecycle/cleanup tests. |
| 7 | Scroll Snap | No product workflow using scroll snapping is established in the reviewed specification or Studio test. | NOT VERIFIED | Add only where horizontal/section navigation improves a real workflow; preserve keyboard, wheel and touch control, plus reduced-motion behaviour. |
| 8 | Squash and Stretch | The current specification does not describe a physics/deformation system; no tested instance was found in the reviewed Studio files. | NOT VERIFIED | Restrained feedback on a non-critical visual object only; never distort text, data or control hit areas. |
| 9 | Rubber Banding | Motion specification excludes physics simulations; no elastic drag/edge interaction is defined in the reviewed Studio sources. | NOT VERIFIED | Define boundary conditions and cancel/release behaviour; test touch, pointer, keyboard alternative and reduced motion. |
| 10 | Labor Illusion | No user-visible work-stage/progress model is established by the reviewed Studio implementation. | NOT VERIFIED | Show truthful stages for genuinely asynchronous work, no artificial waiting, and no progress fabricated from elapsed time. |
| 11 | Doherty Threshold | Speed preferences exist, but no measured interaction-latency target or performance acceptance is documented in the reviewed files. | NOT VERIFIED | Instrument real critical actions, set explicit latency budgets, distinguish optimistic/pending/failed states and benchmark on constrained devices. |
| 12 | Anticipation | No reusable pre-action motion cue or anticipation test is described in the reviewed Studio sources. | NOT VERIFIED | Use a brief, meaningful cue only where it improves predictability; do not delay the action or block input. |
| 13 | Skeleton Screens | No skeleton-state implementation or loading-state acceptance test is established by the reviewed Studio files. | NOT VERIFIED | Use shape-accurate placeholders only for real load latency; announce state accessibly and avoid layout shifts. |
| 14 | Fitts's Law | Studio buttons and selects now use a 44 CSS-pixel minimum target; theme tiles and motion toggles have larger hit areas; the mobile Playwright test measures visible Studio button bounds. | FOUNDATION EXISTS — STUDIO SCOPE | Extend the same measured target-size audit to all 17 workspaces and verify spacing, focus and touch behaviour on physical devices. |
| 15 | Von Restorff Effect | Theme accents exist, but the reviewed files do not show a hierarchy rule or test for isolating the one most important element. | NOT VERIFIED | Use a single contextual emphasis, retain non-colour status cues and test that emphasis does not become visual noise. |
| 16 | Change Blindness | No explicit before/after state-continuity or change-confirmation contract is established by the reviewed Studio sources. | NOT VERIFIED | Important record changes must be perceivable and attributable; test edits, save, sync, conflict and destructive-action feedback. |
| 17 | Interruptible Motion | The Studio previously labelled a replay-only demo as interruptible. This increment replaces that claim with a configurable preview; there is still no state-retargetable/FLIP interruptible engine. | NOT IMPLEMENTED | A transition must accept a new target/cancel without snapping, duplicate completion or stale state; test rapid repeated input and route changes. |
| 18 | Peak-End Rule | No task-journey end-state evaluation or qualitative acceptance evidence is documented in the reviewed files. | NOT VERIFIED | Design and test the completion/error/recovery moment of high-value workflows; do not add decorative animation as a substitute. |
| 19 | Fling | Motion specification explicitly excludes drag inertia and gesture velocity. | NOT IMPLEMENTED | Only implement where spatial navigation requires momentum; clamp velocity, support reduced motion and keyboard alternatives, and test on physical touch devices. |

## Engineering rules for the next implementation increments

1. Do not apply all principles globally. Map each to a specific AXIVESTRA workflow and a measurable user benefit first.
2. Reuse the current React/CSS foundation before considering a new animation dependency. No GSAP, Motion, WebGL or WebGPU package is required by this audit.
3. Preserve the OS and in-app reduced-motion controls. Every new motion path needs a functional non-motion equivalent.
4. Do not animate financial values in a way that obscures exact numbers, currency, sign or update timing. Rolling-number effects are presentation only; the underlying numeric result must remain immediately available to assistive technology.
5. Do not simulate work or slow down operations. Progress indicators must represent real states.
6. Validate pointer, keyboard and touch interaction, mobile performance, interruption/cancellation, focus and screen-reader announcements.
7. Update this matrix only after code and focused tests demonstrate the behaviour. A demo label, design reference or source repository is not acceptance evidence.

## Next implementation order

Start with low-risk, high-utility interaction/accessibility work: target-size audit (Fitts's Law), real loading states (Skeleton Screens / Doherty Threshold), truthful async progress (Labor Illusion), and record-change feedback (Change Blindness). Then consider metric transitions/staggering for suitable data views. Defer physics, shared-element transitions and fling until specific screens justify their complexity and physical-device tests are available.
