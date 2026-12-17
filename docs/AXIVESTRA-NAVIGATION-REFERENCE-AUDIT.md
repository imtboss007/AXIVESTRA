# AXIVESTRA — Navigation Pattern and Website Reference Audit

**Updated:** 11 December 2026  
**Repository:** imtboss007/AXIVESTRA  
**Working branch:** fix/axivestra-data-portability-contrast — PR #130, stacked on PR #129  
**Boundary:** This document distinguishes the user's screenshots from independent external research and from what is actually implemented in AXIVESTRA.

## 1. User-supplied screenshot set

### Images 3 and 4 — ten deduplicated navigation patterns

Images 3 and 4 substantially overlap. They are one source set, not twenty unique patterns. The Studio implements a separate selectable preview for each of these ten concepts:

| # | Screenshot concept | Studio pattern ID | Status |
|---:|---|---|---|
| 1 | Morphing navigation | morph | Implemented prototype |
| 2 | Top morphing navigation | top | Implemented prototype |
| 3 | Bottom morphing navigation | bottom | Implemented prototype |
| 4 | Layered drawer | layered | Implemented prototype |
| 5 | Right-side drawer | right | Implemented prototype |
| 6 | Serif side drawer | serif | Implemented prototype |
| 7 | Diagonal full-screen navigation | diagonal | Implemented prototype |
| 8 | Push-down drawer/navigation | push | Implemented prototype |
| 9 | Minimal top morph | minimal | Implemented prototype |
| 10 | Page-drop navigation | page | Implemented prototype |

### Image 8 — additional mobile navigation concepts

The Studio contains two additional previews from this separate image: **Floating pill** and **Bottom search**. Bottom search is interactive: it filters sample destinations, displays accessible listbox options, selects a destination and closes; Escape closes the temporary search surface.

The other eight Image 8 concepts remain **RESEARCH CANDIDATES** and are not included in the twelve-prototype count:

- Shrinking-on-scroll navigation
- Grow-into-menu
- Swipe between tabs
- Animated navigation icons
- Push-over drawer as the separate Image 8 interaction
- Hold shortcuts
- Collapsing title
- Swipe-back

Where one candidate resembles an existing prototype, it is not automatically treated as the same interaction. It needs source review and a distinct acceptance case before being reclassified.

## 2. Implementation boundary

The twelve previews are isolated inside the existing UI Experience Studio. They demonstrate interaction concepts; they do not replace AXIVESTRA's production sidebar or change actual business routes.

The current prototype implementation provides:
- destination changes for top, bottom, pill and morphing menu samples;
- layered, right, serif, diagonal, push-down and page-drop drawer samples;
- expanded/selected/current destination attributes for assistive technology;
- Escape-to-close for temporary navigation;
- bottom search filtering and destination selection;
- 44 CSS-pixel minimum block height for pattern-picker and sample navigation controls;
- reduced-motion suppression of transitions and animation.

The test plan is in tests/browser/ui-experience-studio.spec.ts. It exercises desktop pattern selection and destination changes, drawer state, search-result selection, mobile touch target size and horizontal overflow. At the time of this audit, the exact-head stacked CI was running against 1fde83191033a715ea2f05b903bacb18fe0400b8 (workflow #48825473751). A test being committed is not evidence that it passed; check the final GitHub run before promoting this status to verified.

## 3. Ten independently researched website references

These are public, official product/help sources reviewed on 11 December 2026. They are **not** the names in the user-supplied screenshots. No source code, component package, visual asset or paid service was imported.

| Product | Official source | Observed navigation pattern | AXIVESTRA evaluation point |
|---|---|---|---|
| Linear | https://linear.app/docs/favorites | Personal favorites in the sidebar; access and management through search/command menu and keyboard. | Consider user-controlled favorites for frequently used workspaces/views, without displacing the stable module directory. |
| Notion | https://www.notion.com/help/navigate-with-the-sidebar | Nested pages, collapsible sections, reorderable content and a hideable/resizable sidebar. | Evaluate collapsible workspace groups and persisted sidebar width; preserve a clear current location. |
| Vercel | https://vercel.com/changelog/dashboard-navigation-redesign-rollout | A resizable/hideable sidebar, unified team/project tabs, workflow prioritization and a one-handed mobile bottom bar. | Consider resizable/collapsible desktop navigation and a short mobile shortcut set. The changelog says rollout completed 26 February 2026. |
| Slack | https://slack.com/help/articles/201374536-Slack-keyboard-shortcuts | Keyboard shortcuts for search, sidebar resizing, workspace switching and tab switching. | Evaluate discoverable global shortcuts and command search; avoid keyboard collisions with form entry. |
| Figma | https://help.figma.com/hc/en-us/articles/360039831974-Explore-the-navigation-bar-and-left-sidebar | A narrow workflow navigation rail separated from dynamic side panels, with a minimize-all mode. | Consider distinct navigation, work area and contextual inspector responsibilities on dense screens. |
| Webflow | https://help.webflow.com/hc/en-us/articles/33961304628627-Navbar | A shared responsive menu structure switches to a menu button at tablet breakpoint and below. | Keep one destination model across desktop/mobile; verify keyboard and touch behaviour at actual responsive breakpoints. |
| HubSpot | https://knowledge.hubspot.com/help-and-resources/a-guide-to-hubspots-navigation | Tools are grouped by business process; top search and Quick Create are prominent; menu items depend on permissions/subscription. | Group by AXIVESTRA workflows and keep visibility separate from server-side authorization. |
| Zapier | https://help.zapier.com/hc/en-us/articles/16722578092429-Use-the-editor-to-build-and-view-your-Zaps | Top controls, left activity/navigation panel, central workflow canvas, contextual right inspector and bottom quick-app search. | Consider distinct regions for record/workflow context and contextual actions; don't collapse different purposes into one ambiguous menu. |
| Raycast | https://manual.raycast.com/search-bar | Search-first launcher, fuzzy matching, favorites, aliases, ranking and keyboard result/action navigation. | Evaluate a command palette/global destination search as an additive route, not as the only way to reach records. |
| Calendly | https://calendly.com/help/meet-the-new-calendly | Refreshed navigation plus a separate profile/account menu for user-level actions and settings. | Keep identity, workspace and account actions visibly distinct from domain navigation. The help article was updated 5 October 2026. |

## 4. Cross-reference notes

- Linear and Raycast suggest that a keyboard-first command surface can complement, but should not replace, AXIVESTRA's domain sidebar.
- Notion and Vercel show options for organizing dense workspaces without permanently hiding important destinations.
- Figma and Zapier distinguish primary navigation from contextual panels and the central work surface.
- Webflow's breakpoint-driven menu is a reminder to test the same navigation model at tablet/mobile widths, rather than invent a separate set of destinations.
- HubSpot's permission-dependent navigation must not be mistaken for access control: AXIVESTRA's backend remains the authorization authority.
- Slack illustrates keyboard shortcuts, but shortcuts must be documented, discoverable, tested against form inputs and paired with pointer/touch alternatives.
- Calendly separates profile/account controls from everyday work navigation; AXIVESTRA should maintain the same semantic distinction.

## 5. Acceptance and remaining work

**Current prototype scope:** twelve selectable navigation previews.

**Current verified scope:** twelve navigation pattern prototypes are implemented in the Experience Studio. The desktop/mobile Playwright suite exercises all twelve patterns, drawer destination selection, bottom search, touch target heights and mobile overflow. The 19 principle lab and route tests are separate.

**Still open:**
1. Physical Android/iOS device and real-tablet checks; Chromium viewport emulation is not device certification.
2. Review the eight remaining Image 8 candidates separately before selecting any for production.
3. Evaluate production favorites/recents and a command palette against actual AXIVESTRA user journeys, permissions and keyboard conflicts.
4. Test focus trapping/restoration and screen-reader announcements on every drawer/navigation variant with assistive technology.
5. Do not promote any Studio preview to app-wide production adoption without route-level acceptance.

The navigation prototype is an isolated showcase. This audit does not certify production navigation usability, complete accessibility conformance or physical-device behaviour. Latest V7 browser/packaging validation is tracked from the exact current PR #130 head in GitHub Actions.


## Additional Image 8 navigation concepts — 13 December 2026

Eight previously open Image 8 concepts now have distinct optional Studio prototypes: shrinking-on-scroll navigation, grow-into-menu, swipe between tabs, animated navigation icons, push-over drawer, hold shortcuts, collapsing title and swipe-back. The picker contains 20 studies: ten deduplicated Image 3/4 concepts, the original Image 8 Floating pill and Bottom search previews, and these eight additions.

| Concept | Prototype behaviour | Scope / guardrail |
|---|---|---|
| Shrinking-on-scroll | Local scroll panel compacts its sticky preview header | Does not collapse production sidebar |
| Grow-into-menu | Compact trigger expands to a destination menu | Studio-only |
| Swipe between tabs | Horizontal pointer/touch gestures plus keyboard and Previous/Next controls | Vertical scrolling remains available |
| Animated navigation icons | Active local icon receives a short state cue | Reduced-motion suppresses animation |
| Push-over drawer | Overlay drawer shifts only the local preview | Distinct from push-down; no production route changes |
| Hold shortcuts | 450ms pointer hold opens a local shortcut menu | Click/keyboard alternative remains available |
| Collapsing title | Local title toggles full/compact text | Does not alter application header |
| Swipe-back | Edge swipe and explicit Back button change local preview stack | Never touches browser history or production navigation |

Desktop/mobile Playwright acceptance has been added in the existing Studio suite. These are prototypes, not claims of production adoption. Exact-head CI remains the verification gate.


## Production navigation integration — 13 December 2026

The following behaviours have been promoted from isolated Studio examples into AXIVESTRA's shared application shell:

- A shared sticky top bar compacts while the user scrolls. It is present on every route because it belongs to the application shell, not an individual module.
- Existing route changes continue to use the shared View Transition path, with the existing reduced-motion fallback.
- Active navigation icons receive a short state cue; the cue is disabled when reduced motion is requested.
- Mobile receives a persistent four-destination dock (Home, Modules, Contacts and Tasks). Modules opens the full application drawer, which contains the complete domain navigation and module directory.
- The main dashboard displays the full standard/custom module directory as a visible section rather than hiding it behind a collapsed disclosure. The same module entries continue to appear in the global sidebar directory.
- Dashboard module cards display live record counts from existing module data and navigate to their actual module route; they do not use demo destinations.

The Studio continues to show alternative navigation prototypes, but the production shell uses a restrained combination rather than stacking every experimental gesture everywhere. Swipe-between-modules, hold-shortcuts and swipe-back remain Studio-only because they can conflict with horizontal data controls, accessible operation or native/browser history. Their production adoption requires separate workflow-specific acceptance. Desktop/mobile Playwright tests and the dashboard source-contract check cover the shared shell and visible directory.
