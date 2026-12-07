# Technology Compatibility Matrix

| Capability | Existing AXIVESTRA foundation | Candidate sources | Decision in Phase 21 |
|---|---|---|---|
| Core UI | React 18 + Vite + CSS | shadcn/ui, Radix, Mantine, Magic UI, SmoothUI | Use native CSS/token layer; no framework replacement |
| Motion | CSS transitions/keyframes | GSAP, Motion Primitives, Emil Kowalski Skills | CSS-native engine for first slice; GSAP deferred pending licence review |
| Visual effects | CSS/SVG/Canvas2D browser APIs | ThreeUI, React Three Fiber/Drei, shaders | CSS + Canvas2D previews; no WebGL dependency added |
| Charts | Existing analytics/ECharts direction | Apache ECharts | Keep existing path; no chart engine replacement |
| Relationship graph | Existing custom graph/network logic and xyflow candidate | xyflow | Preserve current graph system |
| AI generated UI | Existing UniversalInterface constrained UI | AG-UI, JSON Render, CopilotKit, Vercel AI SDK, A2UI | No new agent gateway/provider; safe JSON rendering is a future candidate |
| Browser testing | Playwright CI | Vitest, Renovate, Spectral | Keep Playwright; Node contract test added; other tools deferred |
| Local data | Dexie IndexedDB | PowerSync, Temporal | Keep Dexie; no second sync/workflow system |
| Server | Supabase auth/Postgres/edge | Temporal, Backstage, Nx/Turbo | No backend or build-system change |
| Device lab | Playwright desktop/mobile emulation | Android emulator containers, QEMU, VirtualBox, Waydroid | CI workflow already builds Android; physical device tests remain separate |

Phase 21 introduced no new npm dependencies. This avoids bundle weight, runtime compatibility and licence expansion while the initial design-system gap is addressed.
