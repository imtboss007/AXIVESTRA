# AXIVESTRA Phase 10 — Founder Fundraising Readiness

## Scope

Phase 10 adds a founder-preparation workspace to the existing Capital Intelligence screen. It uses the already-established canonical startup/company entity as its parent and stores one add-on record ('founder_readiness_profile') in the existing 'capital_intelligence' collection.

The readiness framework covers 11 sections:

1. Company identity and ownership
2. Problem, customers and market
3. Product and technology
4. Traction and customer validation
5. Business model and unit economics
6. Go-to-market strategy
7. Founding team and execution capacity
8. Financial plan, burn and runway
9. Fundraising ask and use of funds
10. Milestones, risks and mitigations
11. Legal, compliance and data room

## Assessment rules

- Content completeness is the percentage of defined checklist fields populated.
- Evidence coverage is tracked separately for sections that require an evidence locator.
- A profile becomes **Ready for human review** only when all required fields are populated and every mandatory evidence locator is present.
- Drafts can be saved while incomplete. The assessment does not estimate investment probability, valuation, creditworthiness or funding outcome.
- Owner/admin users may record an internal human review only after the checklist is complete. A review flag is not a legal, financial, KYC or investment certification.
- Evidence locators may be URLs, document titles or internal reference IDs. This phase does not upload documents or store access secrets.

## Preservation and controls

- Existing records remain in the same capital_intelligence collection.
- No database table, schema migration or backend service is added.
- Existing Phase 4–9 record kinds remain accepted by backup import; Phase 10 adds only founder_readiness_profile to that allowlist.
- Existing Investor Matching, Grant & Funding Discovery and Startup & Technology Intelligence screens remain separate tabs.
- No outbound investor contact, investor data sharing, application submission, scraping, paid API integration or automatic enrichment is performed.
- Existing Phase 7–9 browser acceptance assertions are corrected to use the UI fields and rendered card content that the application actually exposes.

## Validation

The root regression suite includes scripts/founder-readiness.test.mjs, which checks empty, partial, fully completed and evidence-gap states, canonical startup validation, field validation and backup portability. The Phase 10 Playwright check verifies that a founder can create a partial readiness profile, save it and see the outstanding work without being allowed to mark an incomplete profile reviewed.
