# Design System Architecture

## Current implementation

- `src/lib/ui-experience.mjs`: canonical 26-theme registry, defaults, validation/normalisation, local preference storage and CSS token application.
- `src/lib/ui-experience.d.mts`: TypeScript declaration contract.
- `src/UIExperienceStudio.tsx`: interactive preset, motion, VFX and capability interface.
- `src/ui-experience.css`: responsive Studio styling, semantic global tokens, reduced-motion rules, accessible 44px Studio targets and configurable motion-preview animation.
- `src/App.tsx`: Experience Studio navigation route and preference lifecycle.

## Preference contract

Local-storage key: `axivestra.ui-experience.v1`. Persisted settings remain theme ID, motion intensity, motion speed, VFX quality and reduced-motion preference. The new preview duration/easing/direction/trigger/enable switches are deliberately local to the Studio session; they do not alter business records or cloud sync.

## Tokens and motion

Components consume semantic CSS variables rather than directly coupling to theme IDs. `--ax-motion-duration` now scales inversely with the Motion speed control: 100% = 180ms, 50% = 360ms, 180% = 100ms; reduced motion forces 0ms.

## Extension rule

New presets are added to the registry, tested for required tokens, and previewed at desktop and phone widths. New motion patterns require a real user benefit, keyboard/touch equivalent, interruption/cancellation rules where applicable, reduced-motion behaviour, and focused browser tests. Existing record models and workspace routes remain independent from visual preferences.
