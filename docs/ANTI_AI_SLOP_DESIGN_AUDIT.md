# AXIVESTRA — Anti-AI-Slop Design Audit

**Updated:** 13 December 2026
**Scope:** source-level review of the current AXIVESTRA branch and its documented design system. This is not a pixel-perfect visual certification or user study.

## Decision rule

The twenty warning signs supplied in V7 are review prompts, not universal prohibitions. Remove a pattern when it is repetitive, decorative, misleading or unrelated to the task. Retain it when it provides a clear interaction cue, information grouping or product identity. No claim is made that every route has completed a rendered-state review.

| # | Warning sign | Current evidence / decision | Status |
|---:|---|---|---|
| 1 | Arrows on every button | Directional icons remain appropriate for navigation and disclosure; no global arrow suffix rule is required. Audit route copy and icon semantics during screen review. | ROUTE REVIEW REQUIRED |
| 2 | Little dots between words | Do not use dot separators as a default decorative label treatment. Existing data separators are structural, not headline decoration. | GUIDANCE RECORDED |
| 3 | Overused eyebrow labels | Section kickers exist in Studio and selected workbench contexts. Keep them for hierarchy/context, not above every heading. | SELECTIVE USE |
| 4 | Cream backgrounds everywhere | The token system has 26 theme presets, including dark, high-contrast and technical directions; no single cream background is imposed globally. | VERIFIED IN THEME REGISTRY |
| 5 | One italic word in every headline | No such global headline rule is present in the inspected Studio and dashboard source. Full route typography review remains. | PARTIAL |
| 6 | Excessive sparkle icons | Sparkle marks are reserved for AI/generative/creative contexts; they are not the default icon for ordinary navigation or record actions. | SELECTIVE USE |
| 7 | Everything inside cards | Dashboard cards group actual metrics; workbenches retain tables, filters, disclosures and open layouts where appropriate. Do not wrap every section in a card. | PARTIAL — ROUTE REVIEW |
| 8 | Gratuitous use of “quiet” | Treat copy as product language; no automated string count is a useful quality measure. | EDITORIAL REVIEW REQUIRED |
| 9 | Numbered sections everywhere | Numbering is appropriate in the 19-principle and reference catalogues; it is not a required pattern for ordinary product pages. | GUIDANCE RECORDED |
| 10 | Pulsing green dots | Do not use animation alone to signal status. Status needs text/icon semantics and a static fallback. | ACCESSIBILITY RULE |
| 11 | Blurry glows behind hero sections | Glow/bloom/holographic treatments are isolated Studio previews; the compact Overview is intentionally data-led rather than a decorative hero. | VERIFIED IN INSPECTED SURFACES |
| 12 | Instrument Serif as default | The current global font stack uses DM Sans with Manrope for display/brand headings, not Instrument Serif. | VERIFIED IN GLOBAL CSS |
| 13 | Coloured left borders everywhere | Semantic borders and accents are used selectively; avoid applying accent rails to every panel. | ROUTE REVIEW REQUIRED |
| 14 | Three icon cards in a row | Overview quick access contains six functional destinations, not a repeated three-card marketing template. Other card groupings must reflect data relationships. | VERIFIED ON OVERVIEW |
| 15 | Pills above every headline | Pills are reserved for status/filter/compact metadata roles; they are not required above headings. | GUIDANCE RECORDED |
| 16 | Gratuitous use of “real” | Prefer precise source/provenance labels such as recorded, imported, estimated or sample. | EDITORIAL REVIEW REQUIRED |
| 17 | Fabricated statistics | Overview and workbench metrics derive from saved records; Studio sample values are explicitly labelled as synthetic and not live business records. | VERIFIED IN INSPECTED DATA PATHS |
| 18 | Repetitive two-word sentences | This is an editorial quality issue, not a runtime design-system rule. Review important empty, success, error and approval copy. | CONTENT REVIEW REQUIRED |
| 19 | Every section fading in on scroll | No global scroll-reveal system is introduced. Motion is scoped to selected route transitions, counters, bounded card sequences and opt-in Studio previews. | VERIFIED IN MOTION SPEC |
| 20 | Unnecessary dithering | Dithering is not a default treatment in the inspected core dashboard. Keep grain/texture opt-in and confined to appropriate previews. | SELECTIVE / LAB ONLY |

## Source and implementation evidence

- Dashboard information architecture and quick access: scripts/dashboard-ux.test.mjs.
- Production motion, target-size, focus and reduced-motion contracts: scripts/ux-production-principles.test.mjs.
- Theme presets and semantic tokens: src/lib/ui-experience.mjs and src/ui-experience.css.
- Global font stack: src/styles.css.
- VFX preview boundaries: docs/VFX_ENGINE_SPECIFICATION.md.
- Current production nine-law assessment: docs/AXIVESTRA-NINE-UX-LAWS-IMPLEMENTATION-AUDIT.md.
- Current 19-principle production status: docs/AXIVESTRA-19-UX-PRINCIPLES-STATUS.md.

## Outstanding verification

1. Rendered screenshot review of every workspace at desktop, tablet and narrow mobile sizes.
2. Per-route audit of heading hierarchy, decorative labels, card density, status indicators and colour accents.
3. Review success, error, empty, conflict, approval and recovery copy for concise, task-specific language.
4. Conduct task-based user validation before claiming the Aesthetic-Usability Effect or other perception outcomes.
5. Recheck all themes and interactive states for contrast; the presence of a high-contrast preset is not WCAG certification.

Do not treat this source-level checklist as proof of visual perfection. The release gate remains the exact-head browser tests plus a rendered human review.