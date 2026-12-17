# AXIVESTRA — Ten Supplied Visual Concepts: Source and Implementation Audit

**Source:** user's V7 prompt supplied on 12 December 2026.  
**Source type:** user-provided concept list; not an external repository or verified code sample.  
**Target:** AXIVESTRA UI Experience Studio.  
**Architecture:** isolated, browser-native previews; no additional runtime dependency.

| # | Supplied concept | Lab implementation | Actual technology | Explicit limitation |
|---:|---|---|---|---|
| 1 | Particle scatter / 90,000-dot statue | Procedural point-cloud silhouette with density and scatter controls | Canvas2D; up to 24,000 points on desktop, 9,000 on narrow screens | Not a 90,000-point scan, photogrammetry asset or 3D statue |
| 2 | Blueprint reveal | Range-controlled blueprint-to-building wipe | Layered SVG and CSS clip-path | Illustrated architectural elevation, not BIM or a live renderer |
| 3 | Gravity page | Drop/restore a contained preview surface | CSS transform | Does not move the actual application page or route |
| 4 | Exploded view | Components separate as the user scrolls inside a bounded preview | Sticky CSS scene and scroll progress | No CAD geometry, physical simulation or 3D asset |
| 5 | Jelly scroll | Horizontal cards with optional elastic deformation | Native scrolling and CSS transforms | Not a full physics simulation |
| 6 | Page road | Optional perspective journey effect | CSS perspective and keyframes | Not a Three.js/WebGL driving environment |
| 7 | Flavor spin | Scroll-snap selector changes bottle colour and label | React state and CSS illustration | Illustrative product mock, not photorealistic configurator |
| 8 | Photo tunnel | Advance through layered perspective gallery plates | CSS 3D transforms | Abstract labelled plates; no user photos embedded |
| 9 | Spiral gallery | Gallery panels arranged around a rotating spatial ring | CSS 3D transforms | CSS study, not a WebGL photo engine |
| 10 | Letter portal | Progress-controlled oversized glyph reveal | CSS scale, opacity and clipping | Progress slider preview, not full scrollytelling route |

## Source integrity and counts

- Supplied concept entries in this update: **10**.
- Verified external repositories supplied specifically with these concepts: **0**.
- New runtime dependencies required: **0**.
- New Experience Studio preview types: **10**.
- Production workflow integrations claimed: **0**.

The 90,000-dot quantity is retained as part of the supplied concept. The preview shows its live point count and caps it at 24,000 desktop / 9,000 narrow-screen points for responsiveness.

## Quality gates

Previews remain isolated from live portfolio, property, financial and legal records. Controls must be labelled and keyboard-operable. The lab must adapt to mobile, retain native scrolling where relevant, respect reduced motion and expose honest implementation limits. No preview is counted as production integration merely because it renders in the Studio.

Validation status is tied to the exact PR #130 commit and workflow run. Browser acceptance must pass on that exact commit.
