# AXIVESTRA — Fast UI reuse and implementation decisions

**Scope:** targeted UI/UX/motion refresh on the existing React 18, Vite, Electron and Capacitor application.  
**Selection rule:** reuse patterns, not entire design systems. Preserve the existing data flows, route structure, local-first storage, permission model and theme registry.

## Selected source patterns

| Source | Reusable value | Compatibility finding | AXIVESTRA action |
|---|---|---|---|
| [Impeccable](https://github.com/pbakaus/impeccable) · Apache-2.0 | Visual hierarchy, cognitive-load critique, accessibility, responsive and performance hardening | Developer-time skill; no runtime package required | Use as a critique/hardening reference for existing screens. |
| [Hallmark](https://github.com/Nutlope/hallmark) · MIT | Distinct screen composition, clear interaction states, workbench and data-visualization critique | Developer-time skill; provider-powered automation is separate | Reuse its local design principles and reference material; no external provider activated. |
| [Emil Kowalski Skills](https://github.com/emilkowalski/skills) · MIT | Animation purpose, transform/opacity performance, reduced motion and interruptible state | CSS/React guidance; no library needed for current transitions | Implement native CSS and browser API patterns; avoid gratuitous motion. |
| [Magic UI](https://github.com/magicuidesign/magicui) · MIT | Selective visual patterns and component inspiration | Its installation flow expects Tailwind and shadcn; AXIVESTRA is not based on that stack | Adapt individual ideas into current CSS tokens; do not initialise a second framework. |
| [Motion Primitives](https://github.com/ibelick/motion-primitives) · MIT | Animated numbers, grouped entrances, transitions and text-effect ideas | Its site stack uses Motion, Next and Tailwind; not a drop-in component pack | Adapt small patterns using existing CSS and native browser APIs. |
| [React Bits](https://github.com/DavidHDev/react-bits) | Animated component references | Existing source audit records additional Commons Clause / per-component licence considerations | No wholesale package copy or installation; require component-level licence/dependency review. |
| [UI Skills](https://github.com/ibelick/ui-skills) · MIT | Skill routing and design/development discipline | Skill collection, not app runtime library | Keep a small non-conflicting design reference set. |
| [xyflow](https://github.com/xyflow/xyflow) · MIT | Node-based graph editor patterns | Existing AXIVESTRA already has relationship/network graph surfaces | Retain existing graph implementation; no duplicate graph library. |

## Work applied in this implementation slice

- Dashboard rolling numbers are based on saved record-derived counts and update through a DOM ref with requestAnimationFrame, not React state on every frame.
- Workspace navigation uses native View Transitions with a direct fallback when the browser lacks support or reduced motion is requested.
- Primary controls capture pointer origin for a restrained interaction highlight.
- App notices are polite live regions.
- Company membership skeletons are displayed only during the real membership fetch.
- The shared UI token layer now reaches the modern shell, workbench, forms, cards, tables and company sharing.
- Key navigation and action controls use a 44px minimum target; stage strips and kanban preserve native touch momentum/snap.
- Reduced-motion suppression is scoped to non-essential motion; it does not globally remove focus, status or validation feedback.
- No new app runtime dependency has been introduced in this slice.

## Not bulk-installed

Magic UI, Motion Primitives, React Bits, Mantine, Three.js/R3F/Drei and a second chart or graph package are not bulk-installed. Their frameworks, dependencies, runtime cost, component licences or current product fit do not justify adding a second UI system to this app.

## Source inventory boundary

The expanded source ledger records 123 repository/tool candidates plus 7 commercial/service products, separately. It includes 17 supplemental GitHub candidates, which are not asserted to be the exact identities of the 17 original names still unreconciled. The master register contains 115 distinct GitHub URLs; that is not a verified-compatible-library count. See SOURCE_INVENTORY_COUNT_SNAPSHOT.md. The 462-entry catalogue is a mixed list of techniques, styles, UI/UX patterns, tools and showcase references, not 462 implemented effects.
