# Responsive Device Matrix

| Target | What Phase 21 supports | Evidence status |
|---|---|---|
| Desktop Chromium | Existing desktop Playwright project; responsive studio | CI run pending/failed until final rerun confirms |
| Mobile Chromium viewport | Existing Pixel 7 Playwright project; two-column panels collapse and controls stack | CI viewport test only; physical device not certified |
| Tablet | CSS breakpoint collapses studio panels at 1050px | CSS implementation; no separate tablet hardware test |
| Android Capacitor | Existing APK CI package retained; native controls and CSS | Build artifact does not prove physical-device acceptance |
| iOS/Safari | No iOS project/device workflow in current repository | Not tested |
| Firefox | No cross-browser acceptance configured in this phase | Not tested |
| Edge | Chromium engine compatibility anticipated; no separate test run | Not tested |
| Foldables / orientation | Responsive reflow only | Not device tested |
| Low-memory GPU | Canvas quality can be manually lowered | Not benchmarked |

Physical Android/iOS tests remain required for keyboard resizing, touch targets, safe areas, orientation, memory pressure and WebView GPU behaviour.


## 9 December 2026 update

The Experience Studio now includes a browser assertion that visible Studio buttons meet a 44×44 CSS-pixel minimum at the 390×844 mobile viewport, in addition to the horizontal-overflow check. This remains viewport automation, not physical Android certification. The result is pending the current PR #129 browser workflow.


## Visual-systems lab — 13 December 2026

The Backgrounds & surfaces lab is included in the current UI Experience Studio browser acceptance suite. It has a single-column tablet/mobile layout, wraps accent controls, preserves the 44px minimum target baseline and checks page horizontal overflow at 390 CSS pixels. This is Chromium viewport evidence only; physical Android/iOS and separate tablet hardware remain unverified. Exact-head Playwright/Windows/Android workflow status is tracked in GitHub Actions.
