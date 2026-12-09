# Automated Test Results — Phase 21

## New contract tests
`scripts/ui-experience.test.mjs` checks:
- exactly 25 unique theme presets;
- mandatory semantic tokens;
- invalid theme/quality fallback;
- motion value clamping;
- defaults for partial saved preferences;
- safe handling of malformed local preference JSON;
- CSS token and reduced-motion data-attribute application.

Test is wired into root `npm test`.\n\n## Browser acceptance added\n`tests/browser/ui-experience-studio.spec.ts` exercises desktop theme selection and local persistence, motion range inputs, reduced-motion toggle and Canvas2D particle preview. Its mobile test exercises the responsive layout, theme control, reduced motion, VFX tab and horizontal overflow. The new spec runs through the existing `npm run test:e2e` Playwright project matrix.

## Workflow
The existing `AXIVESTRA stacked branch validation` workflow runs root tests, TypeScript/Vite build, desktop/mobile Playwright acceptance, Windows installer and Android APK packaging.

## Status
The first run exposed and led to a fix for a syntax error in the new test file. **Latest validation:** GitHub Actions run #47790981937 completed successfully on code head `1f97334c69b59caca0103e6bd811359943e10397`.
- Root `npm test`: passed, including the UI experience settings/preset contract.
- TypeScript/Vite production build: passed.
- Playwright desktop/mobile: 30 passed, 6 skipped, 0 failed. The skipped items are project-specific desktop-only/mobile-only test variants.
- New Studio desktop test: passed preset switching, body token application, reload persistence, motion sliders, reduced motion, VFX selection and particle canvas visibility.
- New Studio mobile test: passed responsive layout, preset selection, reduced motion, holographic preview and horizontal overflow assertion.
- Windows installer build: passed; artifact `AXIVESTRA-Windows` (95,068,648 bytes).
- Android debug APK build: passed; artifact `AXIVESTRA-Android` (14,559,776 bytes).
- Playwright evidence artifact uploaded (281,193 bytes).

Workflow: https://github.com/imtboss007/AXIVESTRA/actions/runs/47790981937


## Configurable motion / target-size increment — 9 December 2026

Added unit assertions for the inverse motion-speed-to-duration mapping (50% = 360 ms; 180% = 100 ms) and browser acceptance for preview duration, easing, direction, focus trigger and enable/disable. Mobile browser acceptance now checks visible Studio buttons against a 44×44 CSS-pixel minimum. These new browser assertions are pending the current PR #129 workflow; the root unit regression chain has passed in the new WhatsApp Hub workflow job, but the full workflow set has not yet completed at the time of this document update.
