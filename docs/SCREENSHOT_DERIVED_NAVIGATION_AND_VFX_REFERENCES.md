# AXIVESTRA — Screenshot-derived navigation, VFX and design inspiration register

**Updated:** 13 December 2026  
**Source:** five user-supplied Instagram screenshots in the AXIVESTRA implementation conversation.  
**Purpose:** preserve the exact named references as a separate inspiration/source register. These entries are not part of the 462 mixed catalogue count, are not repositories, and are not claims of implementation.

## A. Navigation patterns shown in the screenshots

| # | Exact source wording | Classification | AXIVESTRA evaluation |
|---:|---|---|---|
| 1 | Morphing navigation | Navigation transition | Candidate for context-aware active workspace transitions; preserve stable orientation and avoid animating every route change. |
| 2 | Top morphing navigation | Navigation transition | Candidate for compact header/section navigation on narrow screens. |
| 3 | Layered drawer | Drawer pattern | Candidate for nested workspace navigation; maintain focus containment and clear back path. |
| 4 | Right side drawer | Drawer pattern | Candidate for contextual detail panels where the underlying list should remain visible. |
| 5 | Bottom morphing navigation | Mobile navigation | Candidate only for a small, stable set of top-level mobile destinations. |
| 6 | Serif side drawer | Visual treatment + drawer | Typography treatment, not a separate interaction primitive; test legibility before use. |
| 7 | Diagonal full screen | Full-screen transition | High-motion candidate; showcase-only unless a real workflow benefits and reduced-motion fallback exists. |
| 8 | Minimal top morph | Header/navigation transition | Candidate for compact contextual navigation. |
| 9 | Page drop navigation | Navigation transition | Showcase/research candidate; assess perceived latency and motion fatigue. |
| 10 | Push-down drawer | Drawer transition | Candidate for lightweight contextual actions; avoid displacing critical content unexpectedly. |

## B. Website/VFX effects shown

| # | Exact source wording | Classification | AXIVESTRA evaluation |
|---:|---|---|---|
| 1 | Action spiral | Motion / transition concept | Research candidate; no production use without a specific workflow benefit. |
| 2 | Dynamic hand | Cursor/gesture interaction concept | Desktop-only showcase candidate; never make pointer-only actions essential. |
| 3 | Infinite gallery | Spatial browsing pattern | Candidate for a media/reference gallery, not business-record lists. |
| 4 | Zero gravity | Physics-based motion concept | Showcase-only; keep away from data-entry and financial/legal workflows. |
| 5 | 3D environment | Spatial interface concept | Research candidate; optional, capability-gated and not a default workspace. |
| 6 | Dust hologram | Particle/material VFX concept | Showcase candidate; decorative only, low particle budget and reduced-motion fallback. |

## C. Service/agency names shown as inspiration

The screenshot lists these names but does not provide canonical URLs or establish that each is a repository, library, or available source-code project. They are therefore recorded as **UNVERIFIED INSPIRATION REFERENCES** pending exact URL and source inspection.

1. Graphic Hunters
2. Grail
3. Vooban
4. OH Architecture
5. DHK Architects
6. United Carriers
7. Kaleida
8. Paris by Emily
9. Estrela Studio
10. Griflan

Do not invent URLs or infer implementation techniques from a name alone. If an exact website is later supplied or verified, inspect its actual work and record specific, observable patterns with screenshots/URLs and usage rights.

## D. Implementation and safety rules

- Keep navigation patterns distinct from VFX concepts and inspiration brands.
- A named concept is not proof of a usable open-source implementation.
- Prefer existing AXIVESTRA navigation/data contracts and progressive enhancement.
- Do not add a dependency solely to imitate a screenshot.
- Every production candidate needs keyboard/touch parity, focus management, responsive behaviour, reduced-motion fallback, performance checks and browser acceptance.
- Decorative VFX must never obscure property, ownership, financial, legal, contact or follow-up information.
- Status update: the ten navigation references have twelve interactive Studio prototypes; the six VFX concepts have six isolated effect prototypes. These remain lab-only unless separately validated and adopted in production. The ten V7 visual concepts are catalogued separately in CREATIVE_CONCEPTS_SOURCE_AUDIT.md.


## Additional Image 8 navigation concepts — 13 December 2026

Eight remaining Image 8 candidates now have optional previews in the existing UI Experience Studio: Shrinking-on-scroll, Grow-into-menu, Swipe between tabs, Animated navigation icons, Push-over drawer, Hold shortcuts, Collapsing title and Swipe-back. All operate on local sample state. Swipe-back uses its own preview stack and never intercepts browser/OS history. Gestures have keyboard or visible button alternatives, and the picker and controls use a 44 CSS-pixel minimum target with responsive and reduced-motion handling. Production navigation remains unchanged. Exact-head Playwright acceptance is required before claiming the previews verified.
