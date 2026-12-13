# AXIVESTRA — Source Inventory Count Snapshot

**Snapshot date:** 12 December 2026  
**Source of truth:** `docs/MASTER_SOURCE_REGISTER.md`, the recovered source-audit workbook summary and V7's corrected counting rules.

## Source counts

| Measure | Count | Interpretation |
|---|---:|---|
| Recovered workbook baseline | 111 | 104 repository/tool candidates + 7 commercial/service products. |
| Expanded repository/tool candidate ledger | 123 | 106 earlier candidates + 17 supplemental GitHub candidates. The 17 are not asserted to be the exact 17 original names still unreconciled. |
| Commercial/service products | 7 | Historical workbook category; do not add these to repository count. |
| Expanded categories combined | 130 | 123 repository/tool candidates + 7 service products; candidate ledger total, not an installed-capability count. |
| Master-register table rows | 185 | 160 primary rows in A–L plus 8 browser-automation comparison rows in N and 17 supplemental GitHub candidates in O. Rows can repeat or overlap identities. |
| GitHub URL appearances | 162 | Raw URL references in the register after exact-source candidates were added. |
| Distinct GitHub URLs | 141 | Deduplicated URL strings; not a claim that all 141 are verified, maintained, compatible or appropriate to reuse. |
| VERIFIED rows (A–L) | 69 | Exact repository identity found at the linked location; not a full source or licence audit. |
| VERIFIED REFERENCE COLLECTION rows | 13 | Includes repeated Hallmark and broad OpenStreetMap entries; reference collections/skills are not runtime libraries. |
| VERIFIED COMMERCIAL SERVICE rows | 4 | Apify, Apollo, YouMind and PromptHero. This is a status subset, not the full historical 7-service workbook category. |
| NEEDS LICENSE REVIEW rows | 18 | Licence or commercial terms are not cleared for reuse. |
| NOT FOUND at exact path rows | 5 | Exact supplied repository paths did not resolve at audit time. |
| VERIFIED BUT NOT MAINTAINED rows | 1 | CompanyScope MCP repository is archived; identity and MIT licence are known, but it is not maintained. |
| NEEDS IDENTIFICATION rows | 21 | Ambiguous names or sources not reliably distinguished after exact candidates were identified. |
| NEEDS COMPATIBILITY TEST rows | 1 | Identity is sufficiently clear; target compatibility remains unproven. |
| DUPLICATE CAPABILITY rows | 28 | The capability overlaps an existing AXIVESTRA implementation; this does not mean the source repository is invalid. |

The eight A–L status buckets classify 160 primary source rows. The supplemental N/O rows add 25 comparison/candidate rows and can include sources already named elsewhere.

## Technique and reference counts

| Measure | Count | Interpretation |
|---|---:|---|
| Historical prompt mentions | 267 | Bullet/numbered mentions in an earlier prompt extraction. |
| Historical exact-name unique terms | 261 | Mixed methods, tools, design directions, quality controls, architecture, devices and showcase terms—not 261 techniques. |
| Existing mixed-reference catalogue rows | 462 | Exact-name unique rows in `TECHNIQUE_REFERENCE_CATALOG_400_PLUS.md`; a descriptive mixed reference bank, not a pure technique or feature count. |
| New visual concepts supplied in V7 | 10 | User-provided ideas with isolated Experience Studio prototypes; not external repository discoveries or production integrations. |
| Artificial 400+ minimum | Not applicable | V7 explicitly removes any fixed minimum. |

## Existing target-application capability counts (kept separate)

- 26 theme presets in the existing UI Experience Studio.
- 19 interactive UX/motion principle lab examples; product-wide rollout remains partial and is tracked separately.
- Existing effect previews and Canvas2D generative field / particle-morph examples in UI Experience Studio.
- 10 new visual-concept prototypes added in the V7 slice.
- 0 new runtime dependencies for the ten prototypes.
- 0 production workflow integrations claimed for the ten prototypes.

Do not sum these into a single technique total. Themes, principles, visual-effect previews and supplied concepts are different entity types.

## Counting rules

1. A repository, library, framework, tool, service, design style, interaction pattern, principle, visual concept and production feature are different entity types.
2. Repeated URLs and names across categories do not create new unique repositories or capabilities.
3. A VERIFIED identity does not mean compatible, installed, licensed for commercial reuse, or integrated.
4. A demo in the Experience Studio is a prototype, not a production integration.
5. No aggregate technique total is computed by summing incompatible categories.
6. Revisit counts when original source files or new evidence are recovered; preserve earlier snapshots and document deltas rather than silently replacing history.
