# AXIVESTRA — Virtualization and Device-Test Compatibility Matrix

## Current product delivery targets

| Target | Repository evidence | Status |
|---|---|---|
| Browser / Chromium desktop | Vite app and Playwright desktop Chromium | BROWSER TEST |
| Browser / Chromium mobile viewport | Playwright mobile Chromium project | VIEWPORT TEST ONLY |
| Windows desktop | Electron 34 and Windows NSIS workflow | INSTALLER BUILD; physical Windows acceptance separate |
| Android | Capacitor 6 and Android APK workflow | APK BUILD; physical device acceptance separate |
| Tablet | Responsive CSS breakpoints | No dedicated physical-tablet workflow verified |
| iOS / Safari | No iOS project/device workflow observed | NOT TESTED |
| Firefox | No Firefox Playwright project observed | NOT TESTED |
| Edge | Chromium compatibility anticipated | Not separately verified |
| VM / remote guest | No production VM dependency | Optional QA infrastructure only |

## Supplied virtualization/OS candidates

| Candidate | Licence evidence from recovered register | Fit / status |
|---|---|---|
| Veyra | MIT in prior source screen | Research candidate for isolated environment; not browser test substitute |
| EmberbirdOS | Apache-2.0 | Separate OS; reference only |
| Vectras VM Android | GPL-2.0 | Android-hosted VM; device/host qualification required |
| QubeVM | GPL-3.0 | Separate VM/security project; no current app need |
| VirtualBox | GPL-3.0 repository metadata; Extension Pack separate | Optional QA host; review extension terms |
| QEMU | Multi-licence tree / NOASSERTION | Package/file licence review and host configuration required |
| Android Emulator Container Scripts | Apache-2.0 | Possible Linux CI use when KVM/runner supports it |
| Waydroid | GPL-3.0 | Linux-hosted Android; requires compatible kernel/container support |
| Bliss OS | Exact supplied path did not resolve in prior source screen | NOT FOUND at exact path |
| Android-x86 | Exact supplied path did not resolve in prior source screen | NOT FOUND at exact path |

## Selection rule

Do not add a VM or OS layer to production. Prefer existing Playwright viewports and actual Windows/Android package jobs. Add a VM only for a specific OS/browser combination current CI cannot test. Verify runner KVM/nested virtualisation, image rights, GPU and operating cost before implementation.

A successful APK/EXE build is not device validation. Viewport emulation does not validate physical touch, keyboard resize, safe areas, GPU/context loss, memory pressure, battery, offline reconnect, OS permission prompts or screen-reader behaviour.
