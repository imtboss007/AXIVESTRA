# AXIVESTRA Phases 4–6 — Capital Intelligence

Status: additive implementation proposal on an isolated feature branch. It is not deployed and does not change live Supabase data.

## Scope delivered in this branch

### Phase 4 — Investor and Fund Intelligence
- Structured investor, fund, startup, company and person records.
- Investor category, sector and stage mandates, geography, ticket-size ranges and currency.
- Structured capital events: commitments, capital calls, paid-in amounts, deployments, distributions, valuations, exit proceeds and write-offs.
- Currency-separated summaries. No automatic foreign-exchange conversion, NAV calculation, IRR calculation or net-worth inference.
- Optional link to an existing AXIVESTRA contact ID.

### Phase 5 — Entity Resolution and Relationship Graph
- Typed, explicit relationships between canonical entity IDs.
- Relationship type, verification state, evidence locator and reviewer notes.
- Duplicate-name suggestions are explainable review prompts only. No automatic merge or inferred identity.
- Entity, relationship and capital-event records remain separate from the legacy 16 workspace records.

### Phase 6 — Global Investor Discovery
- Source catalogue records jurisdiction, URL, terms URL, access mode and four separate rights decisions: automated access, internal use, commercial use and redistribution.
- New sources start pending; no source is approved by default.
- Manual candidate intake is allowed only against a source explicitly approved for manual internal/commercial use.
- A candidate remains unverified until human qualification. Promoting a qualified candidate creates a separate entity; it never merges a similarly named entity.
- Investor-to-startup fit is deterministic and explainable using sector, stage, geography and ticket size. Missing inputs remain visible.
- Automated provider adapters are deliberately inactive. Rights approval alone does not start a crawler or make an API call.

## Persistence and compatibility
- Records use a new capital_intelligence collection type in the existing company and personal record stores.
- Existing local-first storage, company-member RLS, personal auth.uid() policies, cloud merge logic and device-pairing sync are extended additively.
- The migration only expands the record-type allowlists. It creates no new tables, changes no existing record data, changes no RLS policy and does not run against hosted Supabase.
- Export/import uses a versioned JSON backup. Matching IDs update their corresponding records; records absent from an import are not deleted.

## Security and release boundaries
- No external network fetching, paid service, provider credential, API key, proxy, model inference, email, WhatsApp message or outreach action is initiated.
- Source approval is restricted to company owner/admin in company mode. Personal/local mode remains user-controlled.
- A read_only company role cannot create or modify Capital Intelligence records.
- Existing App.tsx routing and sync contracts receive only additive changes.
- Main branch, production database, hosted configuration, deployment and release remain unchanged.

## Validation
- Unit coverage: normalization and duplicate suggestions; source-rights fail-closed behaviour; automated-vs-manual rights; currency-separated ledger totals; investor-fit explanations; event validation; JSON import validation.
- Device-sync regression: new collection must round-trip and respect the existing tombstone/reconciliation rules.
- Full npm test and npm run build are required in CI before merge.
- Hosted migration, live source review, provider integration and user acceptance remain separate release gates.


## Integration reconciliation

This feature branch was ported onto the current `main` tree without replacing newer mainline files. The existing Personal Mode pagination path and the follow-up-date compatibility fix are preserved. Capital Intelligence was added additively to the existing app, cloud collection contract, Personal Mode sync, device sync, migration allowlists and regression coverage. No hosted migration or live data change was performed by this branch update.
