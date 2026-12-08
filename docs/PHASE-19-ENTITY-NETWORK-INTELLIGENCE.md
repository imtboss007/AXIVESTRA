# Phase 19 — Entity Network & Relationship Intelligence

## Objective
Expand the existing Capital Intelligence relationship register into an evidence-backed, time-aware directed entity network. This is an additive capability; it does not replace or silently merge existing entity or relationship records.

## Implemented
- Expanded relationship vocabulary for beneficial ownership, directors/board roles, control, shareholdings, lending, guarantees, collateral, tenancy, transactions, legal representation, trusteeship, administration, operations and commercial counterparties.
- Validation of from/to entity IDs, self-links, type, review state, source name, evidence locator, optional HTTPS source URL, effective dates and note length.
- Effective-date filtering for current network views.
- Network summary: node/edge counts, review-state counts, missing provenance, unresolved entity references, inactive links, isolated entities, connected components, relationship-type counts and highest-degree entities.
- Shortest directed path between two saved entities, with an optional either-direction traversal and explicit opt-in to unverified edges.
- Ownership/control cycle checks using only verified and currently effective ownership/control edge types.
- UI to add sourced links, inspect provenance, filter the register, find paths, and move links between unverified/disputed/verified review states. Only owners/admins can mark a link verified.
- Focused unit suite added to the full repository `npm test` command and a Phase 19 GitHub Actions workflow.

## Open-source study
- [Graphology](https://github.com/graphology/graphology) was reviewed as an MIT-licensed JavaScript/TypeScript graph library. Its directed/undirected graph model and standard-library concepts for traversal and graph components informed the domain model and test design. AXIVESTRA keeps a small deterministic in-repository implementation for this first slice; no Graphology code or dependency is added.

## Safety and data boundaries
- The network includes only existing `kind: "entity"` and `kind: "relationship"` records in Capital Intelligence. It is not yet the canonical graph across all property, credit, litigation, contact and document workspaces.
- An edge is not inferred from a matching name, website, address or text. It must reference two existing stable entity IDs.
- A reviewer-verified state is an internal workflow status, not proof of legal ownership, beneficial ownership, control, KYC completion or a legal conclusion.
- Ownership/control cycle output is a data-quality review signal only. It does not establish unlawful ownership or an invalid corporate structure.
- Path finding uses verified, active edges by default. Unverified edges are included only when the user explicitly selects that option; disputed and rejected edges are excluded.
- No AI-generated claims, external searches, scraping, paid APIs, database migrations or autonomous decisions are introduced.
- Effective dates are interpreted inclusively. An edge with no start or end date is treated as open-ended; missing dates remain visibly unrecorded.

## Verification
- `node scripts/entity-network-intelligence.test.mjs`
- `npm test`
- `npm run build`
