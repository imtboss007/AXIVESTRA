# Motion Engine Specification

## Implemented
- Local settings: intensity 0–100, speed 50–180, quality low/balanced/high and reduced-motion Boolean.
- Root-level CSS custom properties and data attributes.
- Core app controls use the motion duration token where applicable.
- Studio orbit/reveal/sweep keyframes are CSS-native.
- User can replay an entry transition.
- `prefers-reduced-motion: reduce` and explicit reduce-motion selection disable non-essential animation.
- Canvas particle preview pauses on explicit or OS reduced motion.

## Not implemented
Velocity-based springs, drag inertia, gesture velocity, FLIP/shared-element transitions, physics simulations, global route transition manager and motion timeline editor. No GSAP or Motion dependency is installed.


## Supplied 19-principle implementation status

The requested 19 UX/motion principles are a product-design requirement, not a claim that every effect belongs on every screen. Current Phase 21 provides a foundation (theme tokens, motion speed/intensity preferences, reduced-motion support and a bounded Canvas2D preview), but those controls do not by themselves prove the 19 principles are implemented.

See [AXIVESTRA-19-UX-PRINCIPLES-STATUS.md](AXIVESTRA-19-UX-PRINCIPLES-STATUS.md) for item-by-item evidence and acceptance targets. The matrix distinguishes explicit implementation gaps from principles that have not yet been verified across all product routes. Do not mark a principle complete until the relevant interaction exists, has an accessible fallback and passes a focused test.


## Configurable preview and speed semantics — 9 December 2026

The Studio motion preview now exposes:
- Duration: 150–900 ms, adjustable in 30 ms steps.
- Easing: smooth cubic-bezier, ease-out, ease-in-out and linear.
- Direction: left, right, above or below.
- Trigger: manual replay, pointer hover/keyboard focus, or preview-setting changes.
- Enable/disable: explicit session-local preview switch.
- Intensity and speed: existing persisted device preferences remain the global controls. The speed scale now maps inversely to duration (100% = 180 ms, 50% = 360 ms, 180% = 100 ms). Reduced motion forces the global token to 0 ms.

The preview uses a CSS transform/opacity entry; it is not a spring physics engine, route-level shared-element system, state-retargetable FLIP transition or fling engine. Focus/hover is an activation trigger with a keyboard-focus path, not evidence of complete gesture support.


## 19-principle interactive lab — 9 December 2026

The existing Studio now includes a dedicated tab with interactive examples for all 19 named principles. It uses React state, CSS transitions/keyframes, the browser View Transition API when supported, native horizontal scrolling and the existing reduced-motion preference. No animation framework or runtime dependency was added.

The examples are deliberately isolated from live financial/property records. Sample counters and simulated loading/progress are labelled as demonstrations. Production use must bind counters and progress to actual data and operations; the lab does not claim to measure full workflow latency or physical-device fling behaviour.

Acceptance is covered by `tests/browser/ui-experience-studio.spec.ts`; verify the run against the exact commit before claiming the new examples passed.
