# AXIVESTRA Phase 8 — Grant & Funding Discovery

Status: additive implementation proposal stacked on the Phase 7 branch. No live programme data is seeded and no production migration or release is included.

## Programme directory
- Add grants, subsidies, research awards, prizes, fellowships, loans, tax credits and challenges.
- Record provider, published status, award range and currency, opening/closing dates, geography, sectors, stages, eligible legal entity types, co-funding conditions and the official application page.
- Each programme must reference an existing source approved for manual internal and commercial use, plus its official evidence locator.
- New programme records are unverified until an authorised internal reviewer checks the evidence.

## Eligibility screening
- Compare recorded startup/company jurisdiction, sector and commercial stage against explicitly entered programme criteria.
- Show three states: potential fit, criteria mismatch or needs more information.
- Missing facts remain missing; a potential fit is not a formal eligibility decision or funding guarantee.
- No AI scoring, assumptions, automatic award eligibility or false claims are made.

## Application tracker
- Track a startup against a programme, requested amount/currency, application status, reference, follow-up date, next action and notes.
- Statuses: research, drafting, submitted, shortlisted, approved, rejected, withdrawn, on hold and closed.
- No application is submitted and no email, message or funder contact is initiated.

## Compatibility and safeguards
- Reuses the existing capital_intelligence record collection, current approved-source register, local-first persistence, cloud sync and device sync.
- Adds only funding_opportunity and funding_application record kinds.
- Existing JSON backup/import is extended to preserve both kinds. Existing records absent from imports are not deleted.
- No new database table, migration, RLS policy or record-type expansion is required.
- read_only company members cannot create, update, delete or review programme records.
- Programme deletion is blocked while applications refer to it.

## Validation
- Unit tests cover required source/provenance fields, amounts/currency, date order, eligibility outcomes, application references and summary counts.
- Browser E2E covers approved source capture, programme entry, eligibility screening and application tracking.
- The full existing test suite and app build are required on the final PR head. Browser and Android/Windows packaging need explicit workflow coverage before marking the phase fully complete.

## Release boundary
Draft PR only, stacked on Phase 7. No merge, migration, production data change or deployment is performed.


## Mainline reconciliation

Phase 8 was ported onto current `main` after Phase 7. The Phase 7 startup/technology dossiers, newer sync and pagination code, and current Capital Intelligence collection contracts are preserved. The grant-discovery browser test now uses the actual startup-sector and startup-stage field labels. No hosted source fetching, provider activation, database writes or production deployment is enabled.
