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
