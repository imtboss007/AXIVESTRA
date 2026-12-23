# AXIVESTRA — Implementation Changelog

## 9 December 2026 — recovery and creative-engineering increment

**Main baseline:** 4de95e6b5c992734ba3cb8aac95118eae59fb5b5.  
**Working PR:** [#129](https://github.com/imtboss007/AXIVESTRA/pull/129), draft.

### Inventory and research recovery
- Recovered the four-tab technology audit workbook: 104 repository/tool candidates + 7 service products = 111 historical unique entries.
- Added VoiceStudio and HyperFrames as net-new repository candidates; Hallmark already existed in the workbook. Reconciled count: 106 repo/tool + 7 service entries = 113.
- The approximate 123 count remains open: 17 repository/tool entries were not present in the recovered files.
- Extracted 267 mentions / 261 exact-unique terms from the attached master prompt. The prompt does not supply a 400+ row source catalogue, so no missing techniques were invented.
- Added licence, technology, AI interface, virtualization, responsive, motion and technique-catalogue documentation.

### Application implementation
- Studio buttons/selects and controls now meet a 44 CSS-pixel minimum block target; focus-visible outlines are explicit.
- Motion preview has configurable duration, easing, direction, trigger and enable/disable controls.
- Global motion speed now maps inversely to duration (50% = 360ms; 100% = 180ms; 180% = 100ms).
- Preview is described as configurable/replayable, not falsely labelled as a complete interruptible-motion engine.
- Added unit coverage and Playwright browser checks for motion controls and mobile button target size.
- No new runtime dependency, data schema or migration.

### CI result and correction
- The first post-change Actions attempt exposed one missing JSX brace at UIExperienceStudio.tsx line 111, causing TypeScript/Vite build and downstream browser/Windows/Android jobs to fail.
- The missing brace has been corrected on the PR branch. A fresh CI result on the corrected head is required before this increment can be marked passed.
- Earlier run #48227198469 did pass the root npm test and npm run check jobs, along with cloud security contracts and Supabase invitation-function type checks; its overall run failed at the JSX build step.

### Safety / delivery boundary
- No third-party source code was cloned or copied.
- No AI model/provider, paid service, new API key, production data, database schema, migration or live deployment was changed.
- PR remains draft until corrected-head CI and review are complete.

## Particle morph preview — 11 December 2026

- Added an optional Canvas2D particle morph module to UI Experience Studio with Orbit, Grid, Wave and Spiral target forms.
- Particle geometry is deterministic and bounded; existing Low / Balanced / High profiles cap the effect at 24 / 44 / 68 particles.
- Added in-app and OS reduced-motion fallbacks, resize/visibility lifecycle cleanup and keyboard/touch-operable target selectors.
- Added pure geometry regression tests to `npm test` and desktop browser acceptance for selection and reduced-motion behaviour.
- No third-party runtime dependency, WebGL/WebGPU renderer, data schema or remote service was introduced.

## Navigation pattern and reference audit — 11 December 2026

- Expanded the existing UI Experience Studio navigation lab to twelve selectable patterns: ten deduplicated Image 3/4 concepts plus Floating pill and Bottom search from Image 8.
- Added functional searchable bottom navigation results; accessible names, selected/expanded states, Escape-to-close and 44px minimum target sizes.
- Added desktop/mobile Playwright acceptance for pattern selection, destination changes, drawer state, search and mobile overflow.
- Added AXIVESTRA-NAVIGATION-REFERENCE-AUDIT.md with source-image boundaries, eight remaining Image 8 research candidates and ten independently researched official website references.
- External references were used for design evaluation only. No external UI code, visual assets, paid service or runtime dependency was imported.
- Exact-head CI: run #48825473751 was still in progress at the time of this changelog update; browser/packaging state must be confirmed from GitHub Actions before this change is called validated.


## Android document intelligence and Work Directory continuation — 18 December 2026

**PR #136:** [Fix Android document OCR progress, Windows pairing and Work Directory dock](https://github.com/imtboss007/AXIVESTRA/pull/136)  
**Validated head:** d37cc7ce0fd2b915f9416ace2f0967799981eecd.

- Changed Android PDF extraction from 12-page concurrent rendering to sequential page processing, bounded rendered dimensions and explicitly released each rendered canvas.
- Added separate whole-document and per-page OCR progress; reused the lazy OCR worker and included the page number/overall progress in its status.
- Added a direct Windows pairing action to the document screen. The action uses the existing authenticated QR exchange, disables repeat scans while pairing and shows truthful in-progress text.
- Hardened pairing result handling so an old local token does not cause a cancelled/failed scan to report success.
- Replaced the Contacts quick-dock shortcut with Work Directory while preserving Contacts in the primary drawer.
- Updated mobile Playwright navigation coverage to validate both destinations.
- Added ws 8.23.3 overrides to the root app and standalone WhatsApp Hub package after the public registry returned 404 for the unresolved ws 8.23.4 tarball.
- Extended V8 source and requirement traceability for three new verified screenshot sources (Orca, Magnitude, OpenUI), one already-listed duplicate (Awesome Design.md), one unverified exact path (Strata), and ten video-supplied high-craft interaction patterns.

**Exact-head CI:** all release jobs passed on commit d37cc7c: root regression suite, production build, 78 passing/34 skipped browser tests, Android debug APK and Windows installer. WhatsApp Hub, Cross-Workspace Network and Entity Network workflows also passed. Artifacts and SHA-256 values are recorded in docs/FINAL_REGRESSION_REPORT.md.

**Boundary:** CI does not replace physical Android/Windows QR pairing, Ollama reachability or OCR-quality testing on the actual sale deed. PR #136 remains draft and unmerged. No production deployment, paid provider or separate autonomous coding-agent process was activated.
