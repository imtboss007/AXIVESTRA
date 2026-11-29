# AXIVESTRA — GitHub Reuse and Official-Source Approval Register

**Review date:** 29 November 2026  
**Base:** `feat/discovery-e10-enrichment`  
**Status:** Design/source candidates only. No source is registered, approved, attached, fetched or activated by this document.

## 1. Reuse decision: OpenProspector

Reviewed upstream: [clawnify/OpenProspector](https://github.com/clawnify/OpenProspector)  
Reviewed upstream commit: `925d8df2f4cb7742c59f43eeafaf1cfe49862cce`  
Licence: MIT; the adapted AXIVESTRA E10 provider-waterfall utility preserves the upstream notice in `third_party/licenses/OpenProspector-MIT.txt`. The implementation is independently adapted to AXIVESTRA's company-scoped source and evidence controls.

### Reuse only the company/organisation provider-waterfall pattern

**Implemented in this draft:** `services/discovery-worker/company-provider-waterfall.mjs`, exposed through the E10 enrichment-worker package, with synthetic contract tests in `company-provider-waterfall.test.mjs`.

The useful pieces are:
- a small vendor-neutral company-provider contract;
- explicit provider eligibility checks before an API call;
- a separate company/firmographic flow where one provider call can fill several company fields;
- per-provider coverage declarations so a provider is skipped when it cannot fill any remaining field;
- per-provider attempt outcomes and cost/credit accounting;
- per-field provenance and provider attribution;
- cache/freshness handling and explicit asynchronous/pending outcomes.

### Do not transplant

Do not copy OpenProspector's complete application, Clawnify integrations, D1/SQLite store, LinkedIn research/signal features, personal email/phone lookup adapters, contact-verification waterfall, or automated outreach. Those are not needed to complete AXIVESTRA's governed company discovery and would introduce a second runtime/data plane and personal-data/terms risks.

### AXIVESTRA implementation boundary

AXIVESTRA already has:
- Supabase `discovery-control` as the authenticated, company-scoped API boundary;
- `ConnectorRegistry` and source-specific approval, purpose and exact-path checks;
- Crawlee + Playwright in the fetch worker;
- deterministic E05 extraction from immutable captured evidence;
- E06 organisation/entity resolution and review-only E12 deduplication;
- E10 source-by-source firmographic observations, conflict records and human review;
- durable orchestration/worker leases and source quotas.

Therefore:
1. Keep Crawlee + Playwright; do not add another crawler.
2. Keep deterministic evidence capture/extraction and E10 provenance/conflict handling.
3. For a later E07 licensed/official API connector, adapt only the company-level provider contract, eligibility, capability/coverage skip, attempt ledger, cache and cost semantics behind the existing `ConnectorRegistry`.
4. Treat a provider API as unavailable until the provider's exact API contract, data purpose, licence/terms, allowed fields, fees and credentials have been reviewed.
5. Never use personal-contact or social-platform adapters as a shortcut. No private-person harvesting, scraping behind login/paywall, CAPTCHA or bot-control bypass, or automated outreach.

Upstream compatibility note: OpenProspector's root application uses a different runtime/data stack (Node 22+, React 19, Cloudflare D1/SQLite and Clawnify packages); AXIVESTRA is React 18/Vite/Supabase/Postgres. Wholesale adoption is rejected.

## 2. Official-source candidate register

Every row below is a candidate for an owner/admin review queue, not an active source. The official landing page being public does not by itself grant automated extraction, commercial reuse, bulk download or redistribution rights. No API is asserted unless the source explicitly provides one and its terms are reviewed.

| Candidate | Official entry point | Initial AXIVESTRA fit | Allow-list proposal (organisation-level only) | Access/terms position | Status |
|---|---|---|---|---|---|
| RBI — bank website directory | https://www.rbi.org.in/scripts/banklinks.aspx | LENDER: Property Loans, Housing Loan, Unsecured Company Loan | institution name, bank category, official website | Public directory page; no API verified here. Review RBI website terms, linked-page scope and refresh rules. | Existing starter; pending owner review |
| RBI — registered NBFCs and ARCs | https://www.rbi.org.in/scripts/bs_nbfclist.aspx | LENDER: Property Loans, Housing Loan, Unsecured Company Loan | institution name, registration/CoR status, source-as-of date | RBI page displays the register dated 30 Sep 2026. It links to downloadable lists; each exact file URL and reuse terms must be reviewed separately. No API asserted. | Existing starter; pending owner review |
| NHB — HFC register | https://www.nhb.org.in/supervision/list-of-hfcs-in-india/ | LENDER: Housing Loan, Property Loans | HFC legal name, registered office, certificate status | Public register page; date/freshness and automated access terms require review. Not a statement of current loan-product availability. | Existing starter; pending owner review |
| MCA — Company Master Details | https://www.mcacdm.nic.in/company-master-details | CUSTOMER: Commercial Land and company workspaces; also legal-entity identity checks | legal name, CIN/LLPIN/registration identifier, registered state | Portal landing page only. Dataset classification, access method, terms, fees and automated-use rights are not confirmed. Manual-only until checked. | Existing starter; pending owner review |
| SEBI — Registered AIFs | https://www.sebi.gov.in/sebiweb/other/OtherAction.do?doRecognisedFpi=yes&intmId=16 | Fund & Portfolio Management, Investor Relations; institutional capital counterparties where relevant | fund/trust legal name, SEBI registration number, AIF category, registered jurisdiction/address | Public directory page showed 2,076 records as of 28 Nov 2026. It also displays personal email/contact-person details; AXIVESTRA allow-list deliberately excludes those fields. No API or automated-reuse permission verified. | New draft starter; pending owner/legal review |

### Pilot order (proposed, not approved)

1. **Property Loans — LENDER:** RBI bank directory + RBI NBFC/ARC register; add NHB only for housing-finance coverage.
2. **Housing Loan — LENDER:** RBI bank directory + RBI NBFC/ARC register + NHB HFC list.
3. **Commercial Land — CUSTOMER:** MCA company identity source only after access/terms are verified; use official organisation sites as separate, source-by-source reviewed records.
4. **Fund & Portfolio Management / Investor Relations:** SEBI AIF directory is a separate phase, not a loan-provider list.

Do not use SEBI AIF records as proof that an AIF provides property loans, has capital available, or is actively investing in a particular transaction.

## 3. Source approval checklist

Before any row is registered or enabled, the owner/admin must record and review:

- canonical URL and exact allowed path(s), including every linked file/API endpoint separately;
- provider type (official API, licensed API, open dataset, permitted public page or manual);
- current terms URL, licence/data-rights basis, commercial-use and attribution requirements;
- allowed business purpose(s), workspace(s), discovery mode(s) and exact field allow-list;
- jurisdiction and source-as-of/update frequency;
- request/page limits, rate limits, storage/retention period and any fees;
- whether the page exposes personal data and how those fields are excluded;
- source owner/reviewer, review date and approval decision.

Until this review is complete, leave `termsUrl` blank, `licenseRef` pending, and source status pending. A pending source cannot be attached to an enabled profile or fetched. Never register a source merely because its domain appears in this table.

## 4. Current blockers and completion boundary

The current live discovery control-plane check returned zero rows for:
- `discovery_source_registry`;
- `discovery_profiles`;
- `discovery_profile_sources`;
- `discovery_search_candidates`.

Thus the UI/worker implementation and disposable CI acceptance do not mean the live pilot is configured. The first real pilot still needs owner-approved source records, terms/field decisions, profile criteria and any required server-side provider credentials/configuration.

This document does not create those live rows, change feature flags or secrets, start workers, enable SearXNG, alter Render, run a production migration, or perform a provider call.

## 5. Validation plan for the next implementation slice

After the source owner review:
1. Register each approved source as pending through the existing `discovery-control` API.
2. Record terms, licence/data-rights review and field schema; owner/admin approves.
3. Attach only approved sources to the exact LENDER/CUSTOMER workspace profile and purpose.
4. Test one source in a disposable company fixture; assert out-of-scope URLs, fields, profiles and purposes fail closed.
5. Verify provenance, source-as-of/freshness, duplicate handling, quotas, pause controls and stale/failure labels.
6. Enable a production source only after a separate explicit rollout decision.

## 6. Upstream references

- [OpenProspector repository](https://github.com/clawnify/OpenProspector)
- [OpenProspector company provider waterfall](https://github.com/clawnify/OpenProspector/blob/925d8df2f4cb7742c59f43eeafaf1cfe49862cce/src/server/providers/company.ts)
- [OpenProspector provider contract](https://github.com/clawnify/OpenProspector/blob/925d8df2f4cb7742c59f43eeafaf1cfe49862cce/src/server/providers/types.ts)
- [MIT licence](https://github.com/clawnify/OpenProspector/blob/925d8df2f4cb7742c59f43eeafaf1cfe49862cce/LICENSE)
- [RBI NBFC/ARC register](https://www.rbi.org.in/scripts/bs_nbfclist.aspx)
- [SEBI Registered AIFs](https://www.sebi.gov.in/sebiweb/other/OtherAction.do?doRecognisedFpi=yes&intmId=16)


### Provider-waterfall implementation boundary

The new runner accepts injected provider adapters only. Each adapter must reference a company-scoped source that is already approved as an official API, licensed API or open dataset, with HTTPS terms, a reviewed licence reference, explicit `enrichment` purpose and exact allowed fields. It checks the evidence URL against that source's registered origin/path before accepting any value. It skips fields outside both the source allow-list and provider coverage, keeps earlier configured values from being overwritten, returns conflicting values for human review, records provider attempts/costs, and bounds the number of provider calls.

No provider adapters, credentials, external calls, or live worker registrations are included. The adapter engine is tested with synthetic fixtures and remains inert unless a separately approved adapter is injected by a future implementation.
