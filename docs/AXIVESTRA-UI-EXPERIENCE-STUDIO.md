# AXIVESTRA UI / UX / Motion / VFX

Phase 21 adds 26 selectable visual presets, semantic CSS design tokens, local-only device preferences, motion speed/intensity controls, a reduced-motion toggle, VFX preview modules (bloom, film grain, holographic sweep, scanlines, liquid-glass styling and bounded Canvas2D particles), responsive preview cards and a capability-status map.

This uses the existing React 18/Vite/CSS/Canvas2D/Lucide stack and adds no dependency. Settings are stored at `axivestra.ui-experience.v1` in localStorage and do not enter business-record collections or cloud sync.

Native WebGL/WebGPU, React Three Fiber, Drei, GSAP/Motion, WebXR, microphone/audio-reactive visualisation, full cinematic compositing and a real 3D model viewer are not included in this slice. VFX quality tiers are manual; no GPU benchmark is claimed. Mobile browser emulation is not physical device certification.

Validation: `node scripts/ui-experience.test.mjs`, `npm test`, `npm run build`, then the existing stacked Playwright/Windows/Android CI.


The current implementation and the 19 requested UX/motion principles are tracked separately in [MOTION_ENGINE_SPECIFICATION.md](MOTION_ENGINE_SPECIFICATION.md) and [AXIVESTRA-19-UX-PRINCIPLES-STATUS.md](AXIVESTRA-19-UX-PRINCIPLES-STATUS.md). The studio's existing controls are a foundation, not proof that every listed interaction pattern is complete.
