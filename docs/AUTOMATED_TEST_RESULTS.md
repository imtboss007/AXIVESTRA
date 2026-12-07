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
The first run exposed and led to a fix for a syntax error in the new test file. The next run on the corrected commit must be recorded before release claims. See GitHub Actions history for exact run ID and conclusion.
