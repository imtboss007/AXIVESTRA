# AXIVESTRA Phase 7 — Startup & Technology Intelligence

Status: additive implementation proposal on a branch stacked on the open Phase 4–6 pull request. No production migration, hosted data change, merge or release is included.

## Scope

### Startup dossiers
- Enrich an existing canonical startup/company entity from Capital Intelligence; do not create or merge a second identity.
- Store problem, solution, product/service, industry, customer segment, business model, commercial stage, geography, founded year and user-entered traction notes.
- Each dossier requires an evidence locator and a source type. User-supplied and self-reported statements remain attributable and unverified until reviewed.

### Technology catalogue
- Record technology name, category, domain, underlying principle, capabilities, applications and known limitations.
- Store a Technology Readiness Level (TRL 1–9), deployment state, IP/patent status, patent/document references, source type and evidence locator.
- TRL and IP status are recorded assessments, not platform certification or legal conclusions.

### Startup–technology assessments
- Link canonical startup/company entities to technology records using explicit relationship types (develops, uses, licenses, commercializes, researches, integrates).
- Store deployment state, assessment notes and a source/evidence locator.
- No automatic relationship inference or source fetching occurs.

## Data and compatibility
- Reuses the existing capital_intelligence collection, local-first persistence, cloud sync and Android/Windows device-sync contract.
- Adds three record kinds: startup_profile, technology_profile, technology_assessment.
- No new Supabase table, migration, RLS policy or database record-type change is required because the collection type is unchanged.
- Existing export/import is extended to accept the three additive record kinds. Imports continue to update matching IDs without deleting absent records.
- Existing 16 legacy workspaces and existing Phase 4–6 records remain unchanged.

## Review controls
- read_only company members cannot create, edit, delete or review records.
- Verification is available only to local/personal users or company owner/admin roles and requires an evidence locator.
- Verification means an internal reviewer checked the supplied locator; it does not constitute independent technical certification, patent validity, TRL audit, customer verification or investment due diligence.
- Delete operations are blocked when another assessment references the startup dossier or technology record.

## Out of scope
- Web scraping, company/market data APIs, patent API lookups, AI inference, automated technology scoring, financial forecasts, customer verification, patent legal opinions and investment recommendations.
- No external service credentials or paid providers are needed or activated.

## Validation
- Unit tests cover startup identity/evidence, TRL 1–9 bounds, assessment relationship integrity and summary counts.
- Browser test covers startup dossier creation, technology profile creation and evidence-linked startup–technology assessment.
- Existing full suite and Android/Windows CI must run on the final commit before this phase is marked complete.

## Release boundary
This phase is not merged into main. The existing Phase 4–6 pull request remains unchanged as the base of this stacked pull request. Hosted production state is unchanged.


## Mainline reconciliation

Phase 7 was ported onto the current mainline after Phase 4–6 was merged. The newer Personal Mode pagination, Capital Intelligence collection integration and follow-up-date compatibility behaviour are retained. The browser acceptance duplicate-text selector was tightened to target the first matching canonical/dossier label explicitly. This update contains no hosted data migration or production deployment.
