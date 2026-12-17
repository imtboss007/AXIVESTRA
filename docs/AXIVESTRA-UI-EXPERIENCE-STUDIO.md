# AXIVESTRA UI / UX / Motion / VFX

Phase 21 adds 26 selectable visual presets, semantic CSS design tokens, local-only device preferences, motion speed/intensity controls, a reduced-motion toggle, VFX preview modules (bloom, film grain, holographic sweep, scanlines, liquid-glass styling, linked particles and an interactive Canvas2D generative field), responsive preview cards and a capability-status map.

This uses the existing React 18/Vite/CSS/Canvas2D/Lucide stack and adds no dependency. Settings are stored at `axivestra.ui-experience.v1` in localStorage and do not enter business-record collections or cloud sync.

Native WebGL/WebGPU, React Three Fiber, Drei, GSAP/Motion, WebXR, microphone/audio-reactive visualisation, full cinematic compositing and a real 3D model viewer are not included in this slice. VFX quality tiers are manual; no GPU benchmark is claimed. Mobile browser emulation is not physical device certification.

Validation: `node scripts/ui-experience.test.mjs`, `npm test`, `npm run build`, then the existing stacked Playwright/Windows/Android CI.


The current implementation and the 19 requested UX/motion principles are tracked separately in [MOTION_ENGINE_SPECIFICATION.md](MOTION_ENGINE_SPECIFICATION.md) and [AXIVESTRA-19-UX-PRINCIPLES-STATUS.md](AXIVESTRA-19-UX-PRINCIPLES-STATUS.md). The studio's existing controls are a foundation, not proof that every listed interaction pattern is complete.


## Accessibility and configurable motion increment — 9 December 2026

Studio buttons and selects now have 44 CSS-pixel minimum block targets; theme tiles use a larger hit area; motion range controls and toggle labels have expanded targets; focus-visible outlines are explicit. The motion panel provides working duration, easing, direction, trigger and enable/disable controls in addition to global intensity/speed and reduced-motion preferences. The mobile browser test checks visible Studio button bounds and horizontal overflow.

This is a Studio-level implementation. It is not a claim that every AXIVESTRA route meets target-size guidelines or that the complete set of 19 principles has shipped.


## Technique browser and generative VFX — 10 December 2026

The Studio adds a **Reference Register** tab (the technique/reference library) that reads all 462 rows from the source catalogue and makes them searchable by technique name, intended value, method/repository fit, quality gate, category and decision status. This is a mixed reference bank, not a tally of completed features. Progressive rendering limits the initial DOM to the first 36 matches.

The VFX tab adds an original Canvas2D **Generative Force Field** with four behaviours: noise flow, pointer attraction, pointer repulsion and orbit. Field intensity is adjustable. Quality profiles cap the field at 24, 44 or 68 particles; device-pixel ratio is capped; the animation loop pauses while off-screen or the document is hidden; observers and frames are cleaned up on unmount. Reduced motion produces a static render. It does not add WebGL, WebGPU, a 3D model renderer or a new runtime dependency.

### Public open-source source selection

- [React Bits](https://github.com/DavidHDev/react-bits): existing selected SpotlightCard and GlareHover adaptations are used on the dashboard summary and key primary actions. Its MIT + Commons Clause terms prohibit redistributing the components themselves; see `THIRD_PARTY_NOTICES.md`.
- [Magic UI](https://github.com/magicuidesign/magicui): MIT copy-paste patterns; upstream is a pnpm/Tailwind component registry, so individual patterns are screened rather than importing the full stack.
- [Motion Primitives](https://github.com/ibelick/motion-primitives): MIT patterns built on Motion and Tailwind; retained as a reference, not a reason to introduce a second styling/runtime stack.
- [HyperFrames](https://github.com/heygen-com/hyperframes): Apache-2.0 deterministic HTML/CSS-to-video tooling, reserved for a separate, explicitly invoked video-production workflow.
- [Hallmark](https://github.com/Nutlope/hallmark): MIT design/audit skill, used as a developer-time review reference rather than an automatic replacement of the established AXIVESTRA product language.
- [VoiceStudio](https://github.com/debpalash/VoiceStudio): AGPL-3.0 voice tool; it remains a separate local application and is not embedded into AXIVESTRA.

No dependency, cloud model, API credential, paid service or hosted rendering provider is added by this increment.

## Particle morph preview — 11 December 2026

The opt-in VFX module list now contains **Particle morph**. It transitions one deterministic Canvas2D particle set between four selectable forms: orbit, grid, wave and spiral. Particle count follows the Studio's existing low / balanced / high tiers (24 / 44 / 68). The selection controls are keyboard/touch operable; OS and in-app reduced-motion settings show the selected form without animation. Resize, visibility and document lifecycle cleanup are applied. This remains an isolated explanatory Studio preview, not a production data effect, GPU particle simulation or 3D model viewer.

## Navigation reference patterns — 11 December 2026

The Studio navigation showcase now contains twelve interactive pattern prototypes: the ten deduplicated concepts from Images 3/4 plus Floating pill and Bottom search as two additional Image 8 concepts. Bottom search filters the five sample destinations and returns a selected destination; drawer previews expose accessible open/close and current destination state. The picker and navigation targets use 44px minimum touch targets. Reduced-motion previews suppress navigation transitions.

These remain isolated Studio prototypes, not replacements for AXIVESTRA's seventeen-workspace sidebar or production route navigation. The remaining Image 8 candidates (shrinking-on-scroll, grow-into-menu, swipe tabs, animated icons, push-over drawer, hold shortcuts, collapsing title and swipe-back) remain separately tracked. See AXIVESTRA-NAVIGATION-REFERENCE-AUDIT.md for the complete screenshot mapping, test scope and ten external website references.


## Backgrounds, geometry and surface studies — 13 December 2026

The Studio adds a dedicated **Backgrounds & surfaces** lab. It compares four restrained background treatments (mesh, technical grid, aurora and solid), four surface geometries (rounded, squircle, chamfered and pill) and three accent colours against one fixed sample workspace. Bookmark, expand/restore and detail controls have real local state and accessible pressed/expanded/status semantics. Reset restores the initial preview.

The lab uses CSS gradients, borders, clip-path geometry and semantic preview controls. It does not change the active application theme, business data or production screen backgrounds. It is responsive at tablet/mobile breakpoints and suppresses transitions under both OS and in-app reduced-motion preferences. No dependency is added.

Validation: `scripts/visual-systems-lab.test.mjs` checks the tab, options, semantics, responsive and reduced-motion contracts. Browser acceptance remains required on the exact commit.
