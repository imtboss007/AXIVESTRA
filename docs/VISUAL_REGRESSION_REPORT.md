# Visual Regression Report — Phase 21

A new interactive Studio route was added to the existing left navigation. The route has four tabs: presets, motion, VFX and capabilities. Preset preview uses explicitly-labelled synthetic sample values. The app's existing 16 workspaces and record screens were not intentionally redesigned or replaced.

Latest desktop/mobile Playwright acceptance passed (30 passed, 6 project-specific skips, 0 failures) in run #47790981937. A Playwright evidence bundle was uploaded. This validates the tested interactions and layouts, not pixel-diff equivalence. No approved pixel-diff threshold or full screenshot baseline comparison across all 25 presets has been recorded; manual physical-phone visual review remains outstanding.


## 9 December 2026 update

The Experience Studio now has explicitly sized interaction targets and a configurable replayable motion preview. Visual regression/browser interaction assertions for the new controls and mobile target bounds are running on PR #129; no pixel-diff or physical-device result is claimed here.
