# Virtualization Compatibility Matrix

| Tool | Verified broad role | AXIVESTRA use |
|---|---|---|
| VirtualBox | Hosted guest OS virtualisation | Optional manual Windows/Linux guest QA on supported host |
| QEMU | Machine emulation/virtualisation; multi-licence repository | Optional platform-specific QA; licence review required |
| Android Emulator | Android app virtual device | Current Android package should be tested in Android emulator and physical device |
| Android Emulator Container Scripts | Containerised Android emulator support | Candidate Linux CI environment where KVM is available |
| Waydroid | Android container on compatible Linux systems | Optional Linux desktop test, not CI baseline |
| Bliss OS / Android-x86 | Android-x86 distributions | Exact supplied GitHub paths did not resolve; verify official source |
| Vectras VM | Android-hosted VM app | Separate Android test tool; not a substitute for Android Studio emulator |
| Veyra / EmberbirdOS / QubeVM | Distinct VM/OS projects | Host platform and capability validation needed before use |

Playwright device emulation remains browser viewport emulation, not guest OS or physical hardware evidence.
