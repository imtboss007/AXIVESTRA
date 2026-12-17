# AXIVESTRA Accessibility Audit

## Verified in the UI Experience Studio

- Theme buttons expose selected state with `aria-pressed`.
- Studio tabs expose their selected state and are keyboard-operable.
- Buttons, selects and range controls have a minimum 44 CSS-pixel block target in the Studio.
- Theme tiles have a larger hit area; motion toggle labels are clickable and the checkbox itself is 20×20 CSS pixels.
- Studio controls expose visible focus outlines.
- The Canvas2D particle preview is hidden from assistive technology.
- The explicit reduced-motion preference and operating-system `prefers-reduced-motion` setting suppress non-essential animation.
- The configurable motion preview supports a keyboard-focus trigger as an alternative to pointer hover.
- The high-contrast theme preset remains available.

## Scope and evidence boundary

The 44-pixel target floor is currently scoped to `UIExperienceStudio`; it is not a claim that every control across all 17 workspaces meets a target-size guideline. The existing browser test checks visible Studio buttons at the 390-pixel mobile viewport and covers theme, motion, VFX and reduced-motion controls.

No WCAG conformance certification, independent screen-reader test, voice-control test, full-app automated axe run or contrast sweep of every theme/component state has been completed. Physical Android/iOS validation remains outstanding.


## Background and surface lab — 13 December 2026

- The new Backgrounds & surfaces Studio tab uses native buttons, fieldsets and legends for background, shape and accent selection.
- Bookmark and expand controls expose accessible names and pressed state; the sample detail control exposes expanded state; the local status message uses a polite live region.
- All controls in this lab have a 44 CSS-pixel minimum dimension or greater at the tested mobile layout.
- OS and in-app reduced-motion preferences suppress lab transitions.
- This evidence is scoped to the lab. It does not certify all application routes or replace screen-reader and physical-device testing.
