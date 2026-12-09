# Performance Audit — Phase 21

## Implemented safeguards
- No new runtime dependencies or 3D/WebGL renderer.
- Canvas2D field uses low/balanced/high particle counts (20/40/70), capped device pixel ratio and a ResizeObserver.
- requestAnimationFrame and observer are cleaned up on unmount.
- Particle simulation pauses when explicit or OS reduced-motion is active.
- All preferences are local and small.
- Responsive layout avoids desktop-width preview overflow by switching to a single column.

## Not measured / not claimed
No Lighthouse score, Android GPU frame-time benchmark, memory profile, bundle-size delta or long-duration context-leak measurement was captured in this phase. Visual quality tiers are manual rather than auto-adaptive. Performance CI results must be recorded after the current workflow completes.


## 9 December 2026 update

The configurable preview is CSS transform/opacity only and adds no runtime dependency or GPU renderer. The global motion-duration token now inversely scales with the speed preference. No frame-time, bundle-size, memory or physical-device benchmark has yet been recorded for this increment. Canvas2D quality remains manually selected and bounded as previously documented.
