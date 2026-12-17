# AXIVESTRA — user screenshot reference implementation audit

**Target:** `imtboss007/AXIVESTRA`
**Working branch:** `fix/axivestra-data-portability-contrast`
**Source:** five user-provided screenshots plus the appended ten-concept list in the V7 prompt.
**Implementation location:** existing UI / UX / Motion Studio. No new runtime library was added.

## Screenshot-to-code traceability

| Reference | Count | Current implementation | Status and boundary |
|---|---:|---|---|
| Five UI principles: Law of closure, Zeigarnik effect, Empty states, Banner blindness, Visual hierarchy | 5 | `src/UXToolkitLab.tsx` | Implemented as Studio examples; not app-wide production adoption. |
| Ten practical UX tips: Sticky action bar, One primary button, Total price upfront, Live preview, Forgiving search, Icons need labels, Inline validation, Address autocomplete, Smart defaults, Recently viewed | 10 | `src/UXToolkitLab.tsx` | Interactive, labelled previews. Price and address examples are illustrative and do not connect to live AXIVESTRA data or geocoding. |
| Seven preloaders: Portfolio zoom, Sliced letters, Curtain lift, Gradient sweep, Spinning cube, Blurred clip, Hero drop | 7 | `src/UXToolkitLab.tsx`, `src/ux-toolkit-lab.css` | Seven replayable previews; not wired to global application loading events. Truthful data skeletons remain appropriate on data-heavy routes. |
| Six “EPIC website effects”: Action spiral, Dynamic hand/cursor reveal, Infinite gallery, Zero gravity, 3D environment, Dust hologram | 6 | `CreativeEffectsLab` in `src/UXPrinciplesLab.tsx` | Existing interactive local previews. The 3D environment is a CSS perspective study, not a WebGL renderer. |
| Ten visual concepts: Particle scatter, Blueprint reveal, Gravity page, Exploded view, Jelly scroll, Page road, Flavor spin, Photo tunnel, Spiral gallery, Letter portal | 10 | `src/CreativeConceptsLab.tsx` | Existing interactive local previews, retained and covered by the creative-concepts contract test. The point-cloud preview is capped at 24,000 desktop / 9,000 narrow-screen points, not the reference's 90,000-dot scanned statue. |
| Nineteen motion/interaction principles | 19 | `src/UXPrinciplesLab.tsx` | Existing interactive Studio demonstrations. Production integration remains scoped and tracked in `docs/AXIVESTRA-19-UX-PRINCIPLES-STATUS.md`. |
| Nine foundational UX laws from the V7 prompt | 9 | `docs/AXIVESTRA-NINE-UX-LAWS-IMPLEMENTATION-AUDIT.md` and existing production module patterns | Separate from the 19 principles; foundation, partial and scoped statuses are preserved. |
| 52 SaaS discovery/backlink platforms | 52 | `docs/SAAS_LAUNCH_DISTRIBUTION_REFERENCE.md` | Names transcribed from the screenshot as a research checklist. Current availability/free status is not verified; no submissions were made. |

## Existing production patterns retained

- Module workbenches already provide counted status filters, sorting, record search feedback and contextual empty states with real create/clear actions.
- Module workbench search now normalises accents, case and repeated whitespace across saved record fields while preserving partial matching. The shared helper is `src/lib/normalize-search.mjs`; unit checks cover “CAFÉ” / “cafe”, case, partial terms and empty queries.
- Shared navigation uses labelled destinations; icon-only controls retain accessible names where implemented.
- All newly introduced financial, date and address previews are clearly sample-only and do not write to portfolio, transaction or property records.

## Production change in this increment

- The live Module Workbench's record search now uses `normalizeSearchText` from `src/lib/normalize-search.mjs`. Search remains scoped to the existing record title, location, status, contacts, notes, next-action and module-data fields. No data is changed or sent to an external service.
- The helper is covered by `scripts/module-workbench-techniques.test.mjs`; this tests the normalisation behaviour, not just the presence of a UI control.

## Implementation decisions

1. Keep the screenshot examples in the existing Experience Studio. They are useful design patterns but are not a reason to add arbitrary movement to property, financial, ownership or legal workspaces.
2. Keep seven preloader treatments opt-in and preview-only. Do not replace data-shaped loading skeletons with cinematic animation on every route.
3. Keep effect terminology truthful: CSS perspective is not WebGL/WebGPU, Canvas2D particles are not a full GPU particle engine, and abstract illustration is not a scanned 3D object.
4. Keep address suggestions explicitly illustrative until an authorised address source or saved-address index is connected.
5. Treat the 52 launch sites as external marketing research, not AXIVESTRA application functionality.

## Validation requirements

- `npm test` — includes the creative-concepts screenshot-reference contract test.
- `npm run build` — TypeScript and production bundle.
- Desktop and mobile Playwright acceptance — visual concept selector and UX Toolkit controls.
- Windows installer and Android debug APK — fresh artifacts on the exact tested commit.
- Inspect actual mobile screenshots for sticky navigation, selector reachability, toolkit layout, reduced motion and overflow.

A Studio example is not a production workflow integration. Status should only be upgraded after the relevant live route is tested with real data and its actual interaction.