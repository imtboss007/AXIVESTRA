# Final Regression Report — Phase 21

## Scope
This report covers the UI Experience Studio foundation on the Phase 20 feature chain. It does not certify every advanced UI/VFX/3D/AI/virtualisation capability named in the broader master prompt.

## Latest validation — PASS
GitHub Actions stacked validation run **#47790981937** completed successfully on commit `1f97334c69b59caca0103e6bd811359943e10397`.

- Full AXIVESTRA root regression suite: PASS, including the new 25-preset/settings contract.
- TypeScript/Vite production build: PASS.
- Playwright desktop/mobile: **30 passed, 6 skipped, 0 failed**. Skip entries are project-specific tests intentionally skipped on the opposite viewport project.
- New desktop UI Studio acceptance: PASS (theme preset, actual body background token, local preference persistence after reload, motion controls, reduced-motion toggle, VFX selection and Canvas2D particle preview).
- New mobile UI Studio acceptance: PASS (responsive layout, preset choice, reduced-motion control, holographic preview and horizontal-overflow assertion).
- Windows installer packaging: PASS; artifact `AXIVESTRA-Windows` (95,068,648 bytes).
- Android debug APK packaging: PASS; artifact `AXIVESTRA-Android` (14,559,776 bytes).
- Playwright evidence bundle uploaded (281,193 bytes).

Evidence: https://github.com/imtboss007/AXIVESTRA/actions/runs/47790981937

## Explicit exclusions
- Physical Android/iOS device acceptance, Safari and Firefox: NOT TESTED.
- Full WCAG/axe/screen-reader/voice-control audit and per-preset contrast measurement: NOT TESTED.
- Lighthouse, real-device GPU frame-time, memory and bundle-size benchmarking: NOT TESTED.
- WebGL/WebGPU/3D model rendering, shader pipeline, audio-reactive VFX, WebXR, cinematic post-processing, AI streaming/agent runtime and source-provider activation: NOT IMPLEMENTED in this phase.
- Pixel-diff visual regression snapshots across all screens and presets: NOT COMPLETED.

## Release state
PR #124 remains open and unmerged. The CI builds are validation artifacts, not production deployment or release.
