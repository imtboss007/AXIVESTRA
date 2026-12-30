# AXIVESTRA — Supplemental Image Reference Requirement Register

**Purpose:** additive continuation of Universal Master Prompt V11. These nine image collections are retained as requirements and review inputs; they do not replace, narrow, or reorder the 72 V11 sections.

**Repository:** https://github.com/imtboss007/AXIVESTRA  
**Branch at authoring:** feat/axivestra-followup-anywhere  
**Baseline reviewed:** `51dc631590e236fa57d9538910d4f4ab0fae4525`  
**Initial register creation commit:** `73130ef0837fc54750df817d9a9623253d0c405d`. **Latest licence-table corrections before this continuation:** `c2f49b29673d76ac00c87e9a0e669515f1ba74cb`. The current card-flow implementation is tracked separately in `src/axivestra-product-system.css` and the visual regression tests.  
**Raw catalogue size:** 124 item entries across nine collections. Duplicated anti-slop observations remain separately indexed for traceability; implementation work is deduplicated.  
**Dependency policy:** no library is added solely because it appears in a reference image. Existing project code and browser-native capabilities are preferred where they already meet the need.

## 1. Decision rules

- A visual warning is a heuristic, not an absolute ban. A serif font, pill, arrow, card, glow or animation can be correct when it has a clear product reason and passes readability, accessibility and performance review.
- The “Apple details” labels are informal reference names, not claims that Apple publishes those exact pattern names or that AXIVESTRA should copy Apple’s assets or proprietary interface.
- “AI slop” lists are visual-review checklists. They are not a replacement for inspecting real screens at actual desktop/mobile sizes.
- A demo in UI Experience Studio is not automatically a production feature.
- Performance claims require measurements or source evidence. A design phrase such as “show it right away” does not authorise optimistic success messages when a save fails.
- The same pattern may be recorded in more than one collection. Keep each source reference ID; implement the shared capability once.

## 2. Image 1 — 20 signs a design is AI slop

| ID | Reference item | AXIVESTRA assessment and disposition |
|---|---|---|
| IMG1-01 | Arrows on every button | PARTIALLY IMPLEMENTED — review calls to action for redundant arrows; retain directional indicators only when they communicate navigation or launch behaviour. |
| IMG1-02 | Little dots between words | PARTIALLY IMPLEMENTED — decorative separators are not a default copy treatment; inspect headings and metadata per screen. |
| IMG1-03 | Overusing eyebrows | EXISTING AND WORKING — the production title system suppresses redundant eyebrow labels; retain a label only when it adds context. |
| IMG1-04 | Cream backgrounds | EXISTING AND WORKING — AXIVESTRA Core uses a cool mineral background token (`#edf2f5`), not a generic cream page wash. |
| IMG1-05 | One italic word in the headline | PARTIALLY IMPLEMENTED — not a product-wide type treatment; review each headline for a reason to use emphasis. |
| IMG1-06 | Sparkle icons | EXISTING AND WORKING — the production design-system contract rejects decorative sparkle iconography in core workspaces. |
| IMG1-07 | Everything in a card | PARTIALLY IMPLEMENTED — dashboards use open data bands and registers as well as cards; continue route-level review. |
| IMG1-08 | The word “quiet” | PARTIALLY IMPLEMENTED — avoid repetitive generic marketing vocabulary; wording remains content-dependent. |
| IMG1-09 | Numbered sections | PARTIALLY IMPLEMENTED — do not add 01/02/03 decoration to ordinary product content; retain numbering only for real sequences. |
| IMG1-10 | Pulsing green dots | EXISTING AND WORKING — decorative pulsing status dots are excluded from the core product header. |
| IMG1-11 | Blurry glows behind the hero | EXISTING AND WORKING — the production dashboard summary is a data surface, not a blurred-glow hero. |
| IMG1-12 | Instrument Serif | PARTIALLY IMPLEMENTED — not used as the universal product face; font selection is not banned when an editorial use case justifies it. |
| IMG1-13 | Coloured left borders | EXISTING AND WORKING — active navigation uses a theme-aware surface instead of a coloured left rail. |
| IMG1-14 | Three icon cards in a row | PARTIALLY IMPLEMENTED — avoid repeating generic three-card/three-icon blocks; actual information architecture determines layout. |
| IMG1-15 | Pills above the headline | EXISTING AND WORKING — the primary page title does not rely on a decorative pill or eyebrow label. |
| IMG1-16 | The word “real” | PARTIALLY IMPLEMENTED — remove gratuitous filler language; do not impose a global word ban. |
| IMG1-17 | Made-up stats | EXISTING AND WORKING — dashboard metrics are derived from workspace records and carry context where aggregation may be misunderstood. |
| IMG1-18 | Two-word sentences | PARTIALLY IMPLEMENTED — avoid repetitive artificially clipped copy; writing must remain natural and scannable. |
| IMG1-19 | Sections fading on scroll | PARTIALLY IMPLEMENTED — use motion for state or hierarchy, not blanket scroll-triggered fades. |
| IMG1-20 | Dithering | NOT SUITABLE as a default surface treatment — no data-bearing workspace needs a dither texture; use only in a justified, low-impact creative preview. |

## 3. Image 2 — 10 design tips for better UI/UX

| ID | Reference item | AXIVESTRA assessment and disposition |
|---|---|---|
| IMG2-01 | Stagger list rows | EXISTING AND WORKING — module record rows use a restrained staggered arrival with reduced-motion overrides; currently a limited production treatment, not every list. |
| IMG2-02 | Dropdowns in 250 milliseconds | PARTIALLY IMPLEMENTED — a 250 ms entrance is used for the universal popover. Treat 250 ms as a reference target, not a mandatory duration for every menu. |
| IMG2-03 | Make exits shorter | PARTIALLY IMPLEMENTED — the design tokens distinguish a 250 ms entry from a 160 ms exit; verify each component actually consumes the exit token before claiming route-wide adoption. |
| IMG2-04 | Start popovers at 0.95, not 0 | EXISTING AND WORKING — the universal popover entrance begins at 95% scale rather than growing from zero. |
| IMG2-05 | Squash and stretch | PARTIALLY IMPLEMENTED — limited press-scale feedback exists; exaggerated deformation is not a default treatment for operational controls. |
| IMG2-06 | Anticipation | PARTIALLY IMPLEMENTED — represented in the interaction/creative catalogue and previews; not proven across all production workflows. |
| IMG2-07 | Follow-through | PARTIALLY IMPLEMENTED — available as a motion principle; production use must be subtle, interruptible and not delay actions. |
| IMG2-08 | Move in arcs | NOT INVESTIGATED for production workflows — use only where spatial movement has a meaningful path; ordinary menus and data updates should remain direct. |
| IMG2-09 | Ease in-out for moves | PARTIALLY IMPLEMENTED — the product uses a restrained custom easing curve; inspect component-specific timing rather than applying one curve globally. |
| IMG2-10 | No bounce on everyday UI | EXISTING AND WORKING — core buttons and navigation use restrained scale/colour feedback, not springy bounce by default. |

## 4. Image 3 — performance problems and proposed solutions

| ID | Reference item | AXIVESTRA assessment and disposition |
|---|---|---|
| IMG3-01 | “Nothing is zipped” | EXISTING AT HOST LAYER — the web app is delivered through Cloudflare Pages, which serves Gzip/Brotli responses where possible. This is HTTP content compression, not a ZIP archive; validate response headers on the deployed hostname for each release. |
| IMG3-02 | “Saves one by one” | EXISTING AND WORKING — company and personal cloud sync upserts records in batches of up to 250; document imports use IndexedDB `bulkPut`. Preserve batching and test large collections. |
| IMG3-03 | “One slow step” | PARTIALLY IMPLEMENTED — no current-head trace establishes the single slowest user journey. Profile before optimising; do not guess at a bottleneck. |
| IMG3-04 | “Waits for the server” | PARTIALLY IMPLEMENTED — local state and local storage/IndexedDB support local-first work, with cloud sync handled separately. Every pending, conflict and failed-sync state must remain visible; local-first must not be misrepresented as cloud success. |
| IMG3-05 | “Same page, every time” | EXISTING AND WORKING — AXIVESTRA is a React single-page application with in-app workspace state; normal workspace navigation does not require a full document reload. |
| IMG3-06 | Compress what the server sends | EXISTING AT HOST LAYER — Cloudflare Pages documents Gzip/Brotli delivery where supported. Acceptance still requires checking `Content-Encoding`, cache headers and representative JS/CSS assets on the current preview/release. |
| IMG3-07 | Save it all in one go | EXISTING AND WORKING — retain bulk IndexedDB writes and chunked cloud upserts (250 rows per request); do not turn bulk operations into one network request per record. |
| IMG3-08 | Fix only the slowest step | SELECTED FOR MEASURED FOLLOW-UP — add/use trace and timing evidence before changing code; optimise the proven dominant wait first. No speculative performance rewrite is authorised. |
| IMG3-09 | Show it right away | PARTIALLY IMPLEMENTED — render locally from the local workspace before background cloud reconciliation where the current workflow supports it; surface pending/error/conflict states and roll back or reconcile failed writes. |
| IMG3-10 | Build the page once | EXISTING AND WORKING — reuse the current Vite/React SPA and component state. Avoid unnecessary page reloads or rebuilding the whole application for an ordinary workspace switch. |

**Performance boundary:** Cloudflare’s documented behaviour is “Gzip and Brotli responses whenever possible”; it does not prove every response on the present deployment is compressed. A deployment-level header check is required. See Cloudflare Pages serving docs: https://developers.cloudflare.com/pages/configuration/serving-pages/ and content compression docs: https://developers.cloudflare.com/speed/optimization/content/compression/.

## 5. Image 4 — “Apple details AI skips unless asked”

These names are treated as informal descriptions of interaction references. They are not assumed to be official Apple Human Interface Guideline terms.

| ID | Reference item | AXIVESTRA assessment and disposition |
|---|---|---|
| IMG4-01 | Pill split | PARTIALLY IMPLEMENTED — segmented controls and tabs already exist; use them where mutually exclusive modes are clear. |
| IMG4-02 | Dock wave | NOT SUITABLE for the five-destination mobile dock — pointer magnification is not a useful touch interaction and can impair predictable target positions. |
| IMG4-03 | Head shake | EXISTING AND WORKING in limited form — invalid fields receive a small nudge and reduced-motion handling; keep the error message and focus state as the primary signal. |
| IMG4-04 | Step back | PARTIALLY IMPLEMENTED — multi-step record creation supports previous/selected steps; a decorative backward motion is not required. |
| IMG4-05 | Card tuck | NOT INVESTIGATED — no production workflow currently proves a stacked-card tuck transition improves task completion. |
| IMG4-06 | Glass lens | EXISTING AND WORKING in a restrained form — the mobile dock uses a translucent, blurred surface; preserve contrast and opaque fallback. |
| IMG4-07 | Jiggle | NOT SUITABLE as ambient motion — reserve for an explicit edit/reorder mode if it is ever needed; do not make operational cards wiggle. |
| IMG4-08 | Wheel picker | PARTIALLY IMPLEMENTED — prefer native date/time input controls on supported platforms; do not introduce a custom wheel that breaks keyboard, desktop or screen-reader use. |
| IMG4-09 | Ripple | NOT INVESTIGATED — current button press feedback is restrained scale/surface feedback; a ripple is optional and should not be added globally. |
| IMG4-10 | Dust | NOT SUITABLE for core workspaces — particle dust is decorative and adds rendering cost without improving asset, financial or follow-up tasks. |

## 6. Image 5 — AI/ML knowledge list

| ID | Reference item | AXIVESTRA assessment and disposition |
|---|---|---|
| IMG5-01 | Tokens | EXISTING KNOWLEDGE CONCEPT — model text units; not a new application feature by itself. |
| IMG5-02 | Top-k sampling | VERIFIED CONCEPT — a recognised token-sampling control; not currently an AXIVESTRA product requirement. |
| IMG5-03 | BIX sampling | UNVERIFIED / LIKELY QUIZ DISTRACTOR — no authoritative, widely recognised LLM decoding method by this exact name was found. “Orion-BiX” is a tabular-model architecture term for bi-axial attention, not evidence of a BIX sampling algorithm. Do not implement or document it as a standard sampler without a primary source. |
| IMG5-04 | Top-p sampling | VERIFIED CONCEPT — nucleus sampling; not currently an AXIVESTRA product requirement. |
| IMG5-05 | RAG | VERIFIED CONCEPT — retrieval-augmented generation; existing document intelligence is bounded and must not be described as a complete RAG platform without vector/retrieval evidence. |
| IMG5-06 | MCP | VERIFIED PROTOCOL — Model Context Protocol; no new AXIVESTRA MCP server or unrestricted tool execution is implied by listing the term. |
| IMG5-07 | Agents | VERIFIED CONCEPT — AXIVESTRA has bounded document/automation workflows; a general autonomous agent runtime is not claimed. |
| IMG5-08 | Embeddings | VERIFIED CONCEPT — vector representations; not a proof that AXIVESTRA has an embedding store or vector search. |
| IMG5-09 | Context window | VERIFIED CONCEPT — model input capacity; model/service-specific, not a standalone AXIVESTRA feature. |
| IMG5-10 | System prompt | VERIFIED CONCEPT — instruction context for model behaviour; any use must remain versioned, tested and security-bounded. |
| IMG5-11 | Temperature | VERIFIED CONCEPT — sampling randomness control; not a user-facing application feature unless a model workflow exposes it intentionally. |
| IMG5-12 | Fine-tuning | VERIFIED CONCEPT — model adaptation; no AXIVESTRA fine-tuning pipeline is claimed. |
| IMG5-13 | Hallucination | VERIFIED RISK CONCEPT — output fabrication risk; mitigate with evidence, citations, validation and user review rather than treating it as a tool. |
| IMG5-14 | Inference | VERIFIED CONCEPT — model execution; no local inference runtime is added by this reference list. |
| IMG5-15 | LoRA | VERIFIED TECHNIQUE — low-rank adaptation; not an AXIVESTRA implementation requirement. |
| IMG5-16 | Quantization | VERIFIED TECHNIQUE — reduced-precision/weight representation; hardware/model selection topic, not a UI feature. |
| IMG5-17 | Skills | VERIFIED PATTERN — reusable agent/tool instructions; do not confuse a skill file with a deployed autonomous agent. |
| IMG5-18 | Transformers | VERIFIED ARCHITECTURE / SOFTWARE ECOSYSTEM — broad model architecture and library name; no additional runtime is needed for this UI work. |
| IMG5-19 | Lasagne | VERIFIED SOFTWARE PROJECT, NOT A SAMPLING METHOD — legacy Theano neural-network library. Its existence does not make it an appropriate modern AXIVESTRA dependency; do not adopt it. |

**Knowledge correction:** this list is not “all AI features to install.” Most entries are concepts, protocols, techniques or risks. Lasagne is a real software project, while “BIX sampling” remains unsubstantiated as a standard LLM sampling method. Official Lasagne project: https://github.com/Lasagne/Lasagne.

## 7. Image 6 — 10 high-craft transitions

| ID | Reference item | AXIVESTRA assessment and disposition |
|---|---|---|
| IMG6-01 | Dark mode wipe | NOT INVESTIGATED — theme changes work; a wipe is not necessary for clarity and must not delay a theme change. |
| IMG6-02 | Number odometer | NOT SUITABLE as a default metric animation — financial values and counts must remain readable and must not imply unearned movement or progress. |
| IMG6-03 | Text decode | NOT SUITABLE for normal business data — may reduce legibility and slow scanning. |
| IMG6-04 | Drag lift | NOT INVESTIGATED — add only if a real reorder/drag workflow exists and has keyboard alternatives. |
| IMG6-05 | Avatar fan-out | NOT INVESTIGATED — no current requirement for a cinematic multi-avatar reveal. |
| IMG6-06 | Toast stack | PARTIALLY IMPLEMENTED — status notices exist; a consistently queued, accessible toast stack is not proven across all flows. Do not lose errors or require users to catch transient notices. |
| IMG6-07 | Swipe actions | NOT SUITABLE without a defined undo/confirmation model — destructive records must not be deleted or altered by an accidental gesture. |
| IMG6-08 | Checkmark draw | NOT INVESTIGATED — native success state and text are preferable unless a real completion transition benefits from a small drawn check. |
| IMG6-09 | Carousel depth | NOT SUITABLE as a default workspace navigation pattern — data destinations need stable geometry, labels and touch targets. |
| IMG6-10 | Delete collapse | NOT SUITABLE without a tested undo/audit model — never animate away a record before the delete is confirmed and recoverability is clear. |

## 8. Image 7 — 20 signs AI built your website

| ID | Reference item | AXIVESTRA assessment and disposition |
|---|---|---|
| IMG7-01 | Arrow on every button | DUPLICATE AUDIT SIGNAL of IMG1-01 — keep one implementation rule; preserve this source ID. |
| IMG7-02 | Cream background | DUPLICATE AUDIT SIGNAL of IMG1-04 — current cool mineral system remains the production default. |
| IMG7-03 | One word in italics | DUPLICATE AUDIT SIGNAL of IMG1-05 — no automatic headline-italic treatment. |
| IMG7-04 | Little sparkles | DUPLICATE AUDIT SIGNAL of IMG1-06 — decorative sparkle iconography is not a core-product default. |
| IMG7-05 | Glowing blob | DUPLICATE AUDIT SIGNAL of IMG1-11 — avoid gratuitous blurred hero glows. |
| IMG7-06 | Tiny label on top | RELATED TO IMG1-03/IMG1-15 — labels are allowed only when they add semantic context; no ornamental eyebrow by default. |
| IMG7-07 | “Now in beta” pill | PARTIALLY IMPLEMENTED — do not invent beta status or add marketing pills to internal enterprise workspaces. |
| IMG7-08 | 3 icons, 3 cards | DUPLICATE AUDIT SIGNAL of IMG1-14 — use real information architecture, not a repeated three-card formula. |
| IMG7-09 | Coloured line left | DUPLICATE AUDIT SIGNAL of IMG1-13 — use surface and typography for active states. |
| IMG7-10 | Blinking green dot | DUPLICATE AUDIT SIGNAL of IMG1-10 — real status indicators must be stable and have text. |
| IMG7-11 | 01, 02, 03 | DUPLICATE AUDIT SIGNAL of IMG1-09 — numbering only for true ordered steps. |
| IMG7-12 | Dots between words | DUPLICATE AUDIT SIGNAL of IMG1-02 — remove decorative separators where they add no structure. |
| IMG7-13 | Everything fades in | DUPLICATE AUDIT SIGNAL of IMG1-19 — no blanket scroll fade. |
| IMG7-14 | Card inside a card | PARTIALLY IMPLEMENTED audit — nested surfaces must express a real grouping; no redundant containers. |
| IMG7-15 | Fancy serif font | RELATED TO IMG1-12 — not forbidden, but AXIVESTRA’s operational type system remains sans-serif by default. |
| IMG7-16 | Typewriter letters | NOT SUITABLE for ordinary record, financial or legal text — preserve immediate readability. |
| IMG7-17 | Squeezed letters | NOT SUITABLE — maintain legible tracking and responsive wrapping. |
| IMG7-18 | Made-up numbers | DUPLICATE AUDIT SIGNAL of IMG1-17 — metrics must be computed from actual records or explicitly labelled illustrative. |
| IMG7-19 | Two-word sentences | DUPLICATE AUDIT SIGNAL of IMG1-18 — avoid formulaic fragment copy. |
| IMG7-20 | “Seamless” | PARTIALLY IMPLEMENTED — do not use generic claims in place of explaining what actually syncs, saves or works offline. |

## 9. Image 8 — “$500 vs $20,000 website” craft patterns

| ID | Reference item | AXIVESTRA assessment and disposition |
|---|---|---|
| IMG8-01 | Morphing menu | PARTIALLY IMPLEMENTED — the UI Experience Studio demonstrates multiple functional navigation patterns; the production navigation still prioritises predictable destinations and accessibility. |
| IMG8-02 | Glowing edge | PARTIALLY IMPLEMENTED — a fine accent edge/underline exists on module cards; avoid continuous glow or GPU-heavy neon borders on data surfaces. |
| IMG8-03 | Minimal bento grid | PARTIALLY IMPLEMENTED — the overview uses grouped metrics and modular workspace regions; use bento only where it improves information density and scanning. |
| IMG8-04 | Revealing footer | PARTIALLY IMPLEMENTED — module cards now have a dedicated action footer; it remains visible on touch devices rather than relying on hover. |
| IMG8-05 | Stacking panels | NOT INVESTIGATED — no current workflow requires layered card stacking; defer until a real comparison or drill-down use case exists. |

## 10. Image 9 — 20 tools to make a website “S-tier”

No dependency is added merely by this list. Current `package.json` does not include Three.js, GSAP, Spline runtime, Rive runtime, Motion, R3F, Lenis, Lottie, OGL, Theatre, PixiJS, p5.js, Babylon.js or Anime.js. AXIVESTRA currently uses its own CSS/SVG/Canvas interaction and design-system code.

| ID | Tool | Identity/licence and fit decision |
|---|---|---|
| IMG9-01 | Three.js | VERIFIED OPEN SOURCE — MIT. Strong 3D engine; NOT SELECTED now because core asset, contact, finance and follow-up workflows do not require a 3D scene. Reassess only for a real asset/model viewer. https://github.com/mrdoob/three.js |
| IMG9-02 | GSAP | VERIFIED COMMERCIAL LICENCE — Webflow’s Standard “No Charge” licence permits commercial use on websites, web apps and digital interfaces at no cost. It prohibits use in no-code visual animation builders that compete with Webflow’s animation builder, allows termination for non-compliance, and is not a conventional OSI-permissive MIT/Apache licence. AXIVESTRA’s data/workspace app appears outside that stated prohibited-use definition, but keep licence review on record. NOT SELECTED while the current CSS implementation covers the scoped interactions. https://github.com/greensock/GSAP and https://gsap.com/standard-license |
| IMG9-03 | Spline | VERIFIED COMMERCIAL SERVICE — hosted authoring and team features have paid plans/terms; NOT APPROVED as a required service or dependency. Do not import Community assets without reviewing their content licence. https://spline.design/terms |
| IMG9-04 | Rive | VERIFIED RUNTIME LICENCE — official runtimes are MIT and can be used commercially; authoring/editor/CLI publishing allowances remain a separate service-plan issue. NOT SELECTED now; consider only for a defined interactive icon/illustration set with approved assets. https://rive.app/docs/runtimes/getting-started |
| IMG9-05 | Motion | VERIFIED OPEN SOURCE — MIT. Suitable React/JS animation candidate, but NOT SELECTED because the present CSS/WAAPI motion is smaller and already integrated with reduced-motion rules. Avoid shipping two overlapping motion systems. https://github.com/motiondivision/motion |
| IMG9-06 | React Three Fiber | VERIFIED OPEN SOURCE — MIT React renderer for Three.js. NOT SELECTED without a real 3D React scene; it would add Three.js and GPU lifecycle complexity. https://github.com/pmndrs/react-three-fiber |
| IMG9-07 | Lenis | VERIFIED OPEN SOURCE — MIT. NOT SUITABLE for the current mobile-first operational app as a global scroll replacement; preserve native scrolling, keyboard navigation and browser scroll behaviour. https://github.com/darkroomengineering/lenis |
| IMG9-08 | Lottie | VERIFIED OPEN SOURCE RUNTIME — lottie-web is MIT; animation JSON and source artwork may carry separate rights. NOT SELECTED because no required animation asset currently justifies another player. https://github.com/airbnb/lottie-web |
| IMG9-09 | WebGL | VERIFIED WEB PLATFORM API — not a JavaScript library with a standalone licence. NOT IMPLEMENTED in the core product; GPU capability and context-loss handling are required before adoption. |
| IMG9-10 | Shaders | VERIFIED TECHNIQUE CATEGORY — GLSL/WGSL are shader languages, not one licensed product. NOT SELECTED for routine data UI; use only for a measured visual requirement with device fallback. |
| IMG9-11 | OGL | VERIFIED OPEN SOURCE — Official `oframe/ogl` package declares the Unlicense/public-domain dedication; minimal, zero-dependency WebGL abstraction, tightly coupled to WebGL. Repository last-push signal is 13 April 2025, so recheck maintenance before adopting. NOT SELECTED for this operational product. https://github.com/oframe/ogl |
| IMG9-12 | Theatre.js | VERIFIED MIXED LICENCE — `@theatre/core` is Apache-2.0; `@theatre/studio` editor is AGPL-3.0. NOT SELECTED/NOT EMBEDDED. Do not bundle the AGPL editor into a distributed product without a separate licence decision. https://github.com/theatre-js/theatre |
| IMG9-13 | React Bits | VERIFIED SOURCE / NEEDS LICENCE REVIEW — repository declares MIT + Commons Clause, not a plain MIT licence. NOT SELECTED for product dependency; review each copied component and the Commons Clause restriction before any commercial redistribution. https://github.com/DavidHDev/react-bits |
| IMG9-14 | Aceternity UI | REFERENCE COLLECTION — NOT SELECTED. Verify the exact upstream component source, third-party dependencies and licence for each snippet; do not treat the marketing site or all examples as one blanket licence. https://ui.aceternity.com/ |
| IMG9-15 | Magic UI | REFERENCE COLLECTION — NOT SELECTED. Verify current upstream ownership, exact component source, dependencies and licence before copying any component. https://magicui.design/ |
| IMG9-16 | shadcn/ui | VERIFIED OPEN SOURCE — MIT. Useful copy-and-own component pattern, but NOT SELECTED because AXIVESTRA already has an established component/design system; wholesale replacement would duplicate primitives and styling. https://github.com/shadcn-ui/ui |
| IMG9-17 | PixiJS | VERIFIED OPEN SOURCE — MIT WebGL/WebGPU 2D renderer. NOT SELECTED; it is unnecessary for current dashboard, forms and workspaces. https://github.com/pixijs/pixijs |
| IMG9-18 | p5.js | VERIFIED OPEN SOURCE — LGPL-2.1. Creative coding tool; NOT SELECTED for business UI. Preserve licence obligations if ever distributing modified library code. https://github.com/processing/p5.js |
| IMG9-19 | Babylon.js | VERIFIED OPEN SOURCE — Apache-2.0. Powerful alternative 3D engine; NOT SELECTED because choosing both Babylon and Three/R3F would duplicate rendering stacks without a product need. https://github.com/BabylonJS/Babylon.js |
| IMG9-20 | Anime.js | VERIFIED OPEN SOURCE — MIT. A capable animation alternative; NOT SELECTED because the app already has CSS transitions and motion controls. Do not add it alongside Motion/GSAP without a defined gap. https://github.com/juliangarnier/anime |

## 11. Consolidated implementation decisions

### Implemented in this continuation (code changes; not yet exact-head CI passed)

- Theme-preset browser test now scrolls the Cyberpunk preset into the unobstructed safe region between the sticky top bar and fixed mobile dock and uses an ordinary touch action instead of a forced tap.
- Module cards now have a dedicated body wrapper for domain/title/description, with separate icon and full-width footer grid regions on mobile.
- Card corner treatment explicitly removes inherited rings/shadows while retaining the fine accent line and keyboard-focus cue.
- Browser geometry checks now validate the body stack and footer separation.
- Design-system tests lock in the markup and CSS structure.

### Existing capabilities retained

- React/Vite single-page navigation.
- Local-first state/storage and device sync.
- IndexedDB bulk document writes.
- Supabase batch upserts in groups of at most 250 records.
- Cloudflare Pages compression capability (release host response headers still need checking).
- Theme tokens and theme switching.
- Reduced-motion handling, popover entrance, staggered rows and status feedback.

### Explicitly not added

No new animation, 3D, shader, smooth-scroll, generative art, or commercial design-editor dependency has been installed from this catalogue. This is intentional: the product is an asset-intelligence and operational workspace, not a portfolio website. Additional creative technology must solve a real user workflow and pass performance, licence, accessibility and test gates.

## 12. Remaining validation

| Requirement | Status | Evidence still required |
|---|---|---|
| Mobile module-card content stack | IMPLEMENTED | Exact-head Playwright visual test and screenshot review. |
| Mobile theme preset selection/dock theme update | IMPLEMENTED | Exact-head browser interaction test; confirm actual dock background, border and selected state change. |
| Windows installer | EXISTING AND WORKING on previous exact head | Rebuild on the new exact head. |
| Android APK | EXISTING AND WORKING on previous exact head | Rebuild on the new exact head; physical-device widget/notification checks remain separate. |
| Production compression | AVAILABLE AT HOST LAYER | Inspect `Content-Encoding` and cache headers for JS, CSS and HTML on the current preview. |
| Performance bottleneck | NOT INVESTIGATED | Run a representative user-flow trace and optimise only the measured bottleneck. |
| Physical-device and screen-reader acceptance | BLOCKED / NOT YET EVIDENCED | Android device test and assistive-technology review. |

**Completion rule:** this supplemental register preserves and assesses all 124 entries. It does not mean all 124 techniques have been implemented. The current code fixes remain unverified until the new exact-head Actions run passes.
