# AXIVESTRA — Final Regression Report (9 December 2026)

## Scope and baseline

This report covers the recovery/creative-engineering increment on draft PR #129 and the related source-rights test correction on draft PR #104. It does not certify all 400+ claimed techniques, all 19 UX principles, every workspace or production deployment.

- Repository: https://github.com/imtboss007/AXIVESTRA
- Main remains at: 4de95e6b5c992734ba3cb8aac95118eae59fb5b5
- PR #129: https://github.com/imtboss007/AXIVESTRA/pull/129
- PR #129 branch: docs/axivestra-creative-source-and-motion-audit
- Latest PR #129 head at report preparation: 1a20f8bea373e64588157660d82489529c16897d
- PR #129 is still draft, open and GitHub reports it mergeable; it is not merged.
- PR #104: https://github.com/imtboss007/AXIVESTRA/pull/104
- PR #104 corrective commit: e83447c333c14c6096778f2bbf2a6f9aedd31e92

## PR #129 — latest recorded CI snapshot

### Passed

Workflow [#48228107655 — AXIVESTRA WhatsApp Hub Checks](https://github.com/imtboss007/AXIVESTRA/actions/runs/48228107655) completed successfully on head 1a20f8b.

- Root regression suite: PASS.
- npm run check: PASS.
- Hosted sender Docker image build: PASS.
- Electron WhatsApp service syntax: PASS.
- Supabase invitation-function type check: PASS.
- Cloud security contracts (company isolation, RBAC and secret handling): PASS.
- Visual-system regression checks and ID-based cross-workspace relationship checks: PASS.
- EstateFlow app build: PASS.

### Still in progress at report preparation

- [#48228107654 — browser acceptance](https://github.com/imtboss007/AXIVESTRA/actions/runs/48228107654): production build step passed; Playwright desktop/mobile acceptance and evidence upload have not yet reported a final conclusion.
- [#48228107725 — Windows and Android builds](https://github.com/imtboss007/AXIVESTRA/actions/runs/48228107725): Windows regression and icon generation passed; Android web build, Capacitor project creation, sync and local companion configuration passed. Final Windows EXE and Android APK packaging/upload had not yet reported a final conclusion.

The earlier attempt on commit 0bbb5ed failed TypeScript compilation because of a missing JSX style-object brace. The syntax was corrected in commit b8e5764; subsequent regression/build steps passed. The later packaging run was cancelled when more documentation commits landed, so only the latest-head runs above should be used for final release verification.

## PR #104 — source-rights and discovery-governance correction

The original failing enqueue-contract test was fixed by validating receipt allowed paths/fields as string arrays, checking them against source allow-lists, snapshotting the validated values and rejecting invalid source IDs before deduplication.

A separate integration-test defect was found in PostgreSQL CI: the fixture inserted its deal-party relationship with effective-from date 9 December 2026 but queried the graph as of 1 December 2026. The test therefore asked for a relationship before it became effective. The existing PR #105 child branch already changes that query to current_date; the same one-line test-only correction was backported to PR #104 at commit e83447c.

New PR #104 checks triggered on that commit:
- Cloud Worker Checks: PASS.
- Discovery-governance checks: running at report preparation.
- WhatsApp Hub Checks: running.
- Windows/Android Download Builds: running.

PR #104 remains draft and stacked; PRs #105–#107 have not been reconciled/merged into main.

## Implementation included in PR #129

- Studio-level 44 CSS-pixel minimum targets and explicit focus-visible styling for the relevant controls.
- Configurable motion preview: duration, easing, direction, trigger, enable/disable, global speed/intensity and reduced-motion handling.
- Global motion speed now maps inversely to duration: 50%=360ms, 100%=180ms, 180%=100ms.
- Unit coverage for speed mapping and browser tests for preview controls and mobile target bounds.
- Recovered and reconciled source inventory: 104 repository/tool candidates + 7 services in the original workbook; two net-new repository candidates (VoiceStudio and HyperFrames) plus Hallmark already present = 113 entries. The approximate 123 source count still has 17 repository/tool entries not recovered.
- Recovered 267 technique/tool/device/quality/showcase mentions and 261 exact-unique terms from the attached prompt. This is not a 400+ catalogue.
- Updated licence, technology compatibility, AI interface, virtualization, responsive, design-system, motion, VFX, accessibility, performance, automated test and visual-regression documentation.

## Explicit exclusions / remaining acceptance work

- Full-app touch-target audit across all workspaces: NOT COMPLETED; current 44px implementation is Studio-scoped.
- Complete implementation of the 19 principles: NOT COMPLETED; only Fitts's Law has a partial Studio-scoped foundation. Shared-element/FLIP retargeting, interruptible route motion, rubber-banding and fling remain unimplemented.
- Full 400+ reference catalogue: NOT RECOVERED; current extracted list is 261 exact-unique terms from the uploaded prompt.
- Physical Android/iOS device acceptance, Safari and Firefox: NOT TESTED.
- Full WCAG/axe/screen-reader/voice-control audit and all-theme contrast sweep: NOT TESTED.
- Lighthouse, frame-time, memory and bundle-size benchmarks for this increment: NOT TESTED.
- WebGL/WebGPU/3D, shader runtime, audio-reactive VFX, WebXR, cinematic compositor, AI streaming/agent runtime and external provider activation: NOT IMPLEMENTED in this increment.
- Pixel-diff visual regression over all screens/themes: NOT COMPLETED.
- Production deployment and current served commit: NOT VERIFIED.

## Delivery state

Both PRs remain drafts; no merge, live database migration, production data update, secret change, paid provider activation or production deployment was performed. The main branch remains unchanged. Promote either PR only after its latest required checks finish, its diff is reviewed and the repository owner authorises the integration.
