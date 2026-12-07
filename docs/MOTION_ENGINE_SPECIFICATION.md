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
