# AXIVESTRA — Final Regression Report (9 December 2026)

## Scope and baseline

This report covers the recovery/creative-engineering increment on draft PR #129 and the related source-rights test correction on draft PR #104. It does not certify every 400+ claimed technique, all 19 UX principles, every workspace or production deployment.

- Repository: https://github.com/imtboss007/AXIVESTRA
- Main remains at: 4de95e6b5c992734ba3cb8aac95118eae59fb5b5
- PR #129: https://github.com/imtboss007/AXIVESTRA/pull/129
- PR #129 tested application head: 3fdf7b8c3c234d58d207de55b01f75ce7bacffda
- PR #129 remains draft, open and GitHub reports it mergeable. It is not merged.
- PR #104: https://github.com/imtboss007/AXIVESTRA/pull/104
- PR #104 tested source-rights head: e83447c333c14c6096778f2bbf2a6f9aedd31e92
- PR #104 remains draft and stacked. It is not merged.

## PR #129 — latest completed validation

All three relevant workflows completed successfully on tested application head `3fdf7b8`.

### [Windows and Android builds — PASS](https://github.com/imtboss007/AXIVESTRA/actions/runs/48228523406)

- Windows regression suite: PASS.
- Windows NSIS installer: PASS; artifact uploaded.
- Android web build / Capacitor project sync: PASS.
- Android APK build: PASS; artifact uploaded.

### [Browser acceptance — PASS](https://github.com/imtboss007/AXIVESTRA/actions/runs/48228523403)

- Production web build: PASS.
- Desktop and mobile Chromium Playwright acceptance: PASS.
- Browser evidence artifact: uploaded (318,069 bytes).

### [WhatsApp Hub / project / security checks — PASS](https://github.com/imtboss007/AXIVESTRA/actions/runs/48228523345)

- Root npm test: PASS.
- npm run check: PASS.
- Hosted sender Docker image: PASS.
- Electron WhatsApp service syntax: PASS.
- Supabase invitation Edge Function type-check: PASS.
- Cloud company-isolation, RBAC and secret-handling contracts: PASS.
- Visual-system regression checks and ID-based cross-workspace relationship checks: PASS.
- Linked app build: PASS.

### Build artifacts

Both packaging artifacts came from the tested PR #129 head `3fdf7b8` and are GitHub Actions artifacts, not a published release:

- `AXIVESTRA-Windows`: 95,080,756 bytes; artifact expires 9 March 2027.
- `AXIVESTRA-Android`: 14,573,148 bytes; artifact expires 9 March 2027.
- Playwright evidence: 318,069 bytes; artifact expires 16 December 2026.

These are downloadable CI artifacts for testing, not production release assets.

## PR #104 — source-rights and discovery-governance correction

On the tested commit `e83447c`:
- Receipt `allowed_paths` and `allowed_fields` are filtered to string arrays, checked for non-empty scope, validated against source allow-lists and snapshotted into the queue payload.
- Submitted source IDs are validated before deduplication.
- A test-only correction changes the deal-party graph assertion to query `current_date`, matching the fixture's effective-from date of 9 December 2026.
- Discovery governance / PostgreSQL integration / parser benchmark / full regression / Edge Function typing / web build: PASS.
- Authenticated E18/E19/E21/E22 desktop acceptance: PASS.
- Authenticated E20/E22 mobile and 16×2 discovery-module acceptance: PASS.
- Disposable local Supabase repository migration reset and teardown: PASS.
- WhatsApp Hub, cloud security, invitation-function type check and linked app build: PASS.
- Windows installer and Android APK packaging: PASS.

Evidence: [PR #104 discovery governance run](https://github.com/imtboss007/AXIVESTRA/actions/runs/48228294828), [WhatsApp Hub checks](https://github.com/imtboss007/AXIVESTRA/actions/runs/48228294863), [download builds](https://github.com/imtboss007/AXIVESTRA/actions/runs/48228294827).

This is disposable local Supabase evidence only. It is not approval to apply migrations to hosted Supabase or production data. PR #104 remains stacked under PR #99; PRs #105–#107 still need parent-first reconciliation and separate review.

## Implementation included in PR #129

- Studio buttons/selects and the header Reset button have 44 CSS-pixel minimum hit-area height; visible focus styling and enlarged theme/control targets are included.
- Motion panel exposes preview duration (150–900ms), easing, direction, trigger, enable/disable and existing global speed/intensity/reduced-motion controls.
- Global motion speed maps inversely to duration: 50%=360ms, 100%=180ms, 180%=100ms.
- Added unit coverage for speed mapping and browser acceptance for motion controls, keyboard/pointer focus trigger, reduced motion, mobile hit targets and horizontal overflow.
- Fixed an initial JSX style-object brace error and two Playwright failures (duplicate duration label selector; 42px Reset target) before the successful latest run.

## Recovered research and honest boundaries

- The recovered workbook baseline: 104 repository/tool candidates + 7 commercial/service products = 111 historical entries.
- Add VoiceStudio and HyperFrames; Hallmark was already present. Recovered total: 106 repository/tool candidates + 7 service products = 113 entries.
- The approximate 123-source reference is not supported by a recovered 123-row source file; 17 repository/tool entries remain to be recovered or identified.
- The attached prompt's enumerated lists contain 267 mentions / 261 exact-unique terms across techniques, tools, styles, device targets, quality controls, architecture concepts and showcase categories. The attached source is not a 400+ screenshot/reference bundle.
- VoiceStudio remains AGPL-3.0-only with separate model/voice/output terms; HyperFrames is Apache-2.0 and a separate Node/FFmpeg video workflow; Hallmark is an MIT design skill, not a component runtime.
- No third-party code, model, asset, paid service, provider key or API was added.

## Explicit exclusions / remaining work

- Only Fitts's Law has a partial Studio-scoped foundation; all 19 principles are not complete.
- Shared-element/FLIP retargeting, rubber-banding and fling are not implemented.
- Full-app target-size/accessibility review across all workspaces remains open.
- Physical Android/iOS device acceptance, Safari, Firefox, full WCAG/axe/screen-reader/voice-control audit, all-theme contrast sweep and real-device performance benchmarking remain untested.
- WebGL/WebGPU/3D, shader runtime, audio-reactive VFX, WebXR, cinematic compositor and production AI streaming/agent runtime are not implemented in this increment.
- Pixel-diff visual regression over all screens/themes is not complete.
- Production deployment and the commit currently served by the live website have not been independently verified.

## Delivery state

Both PRs remain drafts; no mainline merge, hosted migration, production data update, secret change, paid-provider activation or production deployment was performed. Main remains unchanged. Merge and deployment require owner authorisation and the ordinary release process.


## 18 December 2026 — PR #136 Android document intelligence and Work Directory continuation

**Repository:** https://github.com/imtboss007/AXIVESTRA  
**PR:** https://github.com/imtboss007/AXIVESTRA/pull/136 (draft, open)  
**Branch:** fix/axivestra-android-ocr-work-directory  
**Tested head:** d37cc7ce0fd2b915f9416ace2f0967799981eecd  
**Base:** fix/axivestra-complete-release (PR #135). No merge or deployment.

### Implemented

- Android PDF extraction now processes pages sequentially, reuses one lazy OCR worker, releases each page canvas, and caps rendered page dimensions at 2,200 px on the longest edge.
- Progress separates total PDF-page completion from the recognition percentage for the current page.
- The document screen exposes a direct “Pair Windows PC” action. It reflects the shared pairing state, blocks duplicate scans and shows “Pairing Windows PC…” during the real QR/link operation.
- QR pairing success is tied to the current scan result, not an older saved token.
- The mobile bottom-dock Contacts shortcut is replaced by **Work Directory**, routing to the existing Work Assignment Directory. Contacts remains in the main navigation drawer.
- The mobile Playwright test now verifies both Work Directory routing and continued Contacts access.
- Root and WhatsApp Hub manifests pin the transitive WebSocket package to published ws 8.23.3 after CI's dependency resolver requested a missing 8.23.4 tarball. No application runtime feature or external service was added by that pin.
- V8 source, license, AI capability and requirement traceability documents were extended with the supplied Orca, Magnitude, OpenUI, Awesome Design.md and Strata references plus the ten high-craft interaction concepts.

### Exact-head validation — PASS

[Stacked branch validation](https://github.com/imtboss007/AXIVESTRA/actions/runs/50350017705) completed successfully:

- Root regression suite: PASS.
- TypeScript and Vite production build: PASS.
- Desktop/mobile Chromium Playwright: **78 passed, 34 skipped, 0 failed**.
- Windows NSIS installer build/upload: PASS.
- Android debug APK build/upload: PASS.

Additional workflows:
- [WhatsApp Hub Checks](https://github.com/imtboss007/AXIVESTRA/actions/runs/50350017699): PASS.
- [Cross-Workspace Network Phase 20](https://github.com/imtboss007/AXIVESTRA/actions/runs/50350017879): PASS.
- [Entity Network Intelligence Phase 19](https://github.com/imtboss007/AXIVESTRA/actions/runs/50350017797): PASS.

### Uploaded artifacts

- Android debug APK: 15,688,696 bytes, SHA-256 280360d5b564517b711a1d8356450bf447f13aa40cca48126decb14c36b31667.
- Windows installer: 127,982,447 bytes, SHA-256 e39000ca17378676db8f8d6a107b420230cbb9f3f351658ab46f40a0d504dbf1.
- Playwright evidence: 394,837 bytes, SHA-256 6dc112c86e931d826d47c22b04c286f5b92b9810857c71d3a7b11736af1ea1d0.
- GitHub Actions artifacts expire on 25 December 2026.

### Not tested / not claimed

Physical Android-to-Windows QR pairing, Windows Ollama reachability, AI deep review and actual OCR quality on the named sale deed still require a real-device test. The Android artifact is a debug APK, not a signed production release. No autonomous coding-agent process, paid provider, model service, mainline merge or production deployment was activated.
