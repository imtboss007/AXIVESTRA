# Implementation Changelog — Phase 21

## UI Experience Studio
- Added `src/lib/ui-experience.mjs` and TypeScript declarations.
- Added 25 data-driven design presets with semantic tokens.
- Added local device preference loading, normalisation and app-wide CSS token application.
- Added Studio navigation route to `src/App.tsx`.
- Added `src/UIExperienceStudio.tsx` with preset selection, live preview, motion controls, VFX preview, canvas particles and capability status.
- Added `src/ui-experience.css` for responsive studio/global token consumers.
- Added `scripts/ui-experience.test.mjs` to the root regression suite.
- Added this documentation set.

## Dependencies and data
- No npm package/dependency changes.
- No Supabase migration, cloud record, company data, contact data or existing business record was changed.
- Visual preferences are stored only in browser/WebView localStorage.
\n- Added `tests/browser/ui-experience-studio.spec.ts` for desktop and mobile end-to-end acceptance of the new Studio controls.
- Fixed the token cascade so selected themes override the legacy hard-coded global backgrounds and surfaces.
- Latest CI run #47790981937 passed root tests, web build, Playwright desktop/mobile (30 passed, 6 skipped, 0 failed), Windows installer and Android APK.