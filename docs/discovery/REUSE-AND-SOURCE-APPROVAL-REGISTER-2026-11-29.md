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


## 7. Existing open-source integrations already present in AXIVESTRA

The following are already present in the application or discovery worker. Versions shown are from the current feature-branch manifests; presence in a manifest does not by itself prove every optional capability is activated.

| Upstream project | Current AXIVESTRA package/service | Existing use |
|---|---|---|
| [Supabase](https://github.com/supabase/supabase) | `@supabase/supabase-js ^2.118.0` | Authenticated data access, Postgres, storage and Edge Function boundary |
| [Crawlee](https://github.com/apify/crawlee) | worker `crawlee 3.18.2` | Governed HTTP crawling and request handling in E04 |
| [Playwright](https://github.com/microsoft/playwright) | worker `playwright 1.56.1`; app test dependency | Permitted browser mode and desktop/mobile acceptance tests |
| [Cheerio](https://github.com/cheeriojs/cheerio) | worker `cheerio 1.2.0` | Deterministic HTML parsing in E05 |
| [PDF.js](https://github.com/mozilla/pdf.js) | worker `pdfjs-dist 6.5.438` | PDF text-layer extraction in E05 |
| [AG-UI](https://github.com/ag-ui-protocol/ag-ui) | `@ag-ui/client` and `@ag-ui/core 1.0.0` | Agent-to-UI protocol |
| [Dexie](https://github.com/dexie/Dexie.js) | `dexie ^4.0.8` | Local-first IndexedDB persistence |
| [TanStack Table](https://github.com/TanStack/table) and [Virtual](https://github.com/TanStack/virtual) | `@tanstack/react-table ^8.21.3`, `@tanstack/react-virtual ^3.14.24` | Data tables and virtualized lists |
| [Apache ECharts](https://github.com/apache/echarts) | `echarts ^6.1.0` | Dashboard and analytics visualisations |
| [React Hook Form](https://github.com/react-hook-form/react-hook-form) | `react-hook-form ^7.92.0` | Form state |
| [Zod](https://github.com/colinhacks/zod) | `zod ^4.6.7` | Runtime schema validation |
| [Motion](https://github.com/motiondivision/motion) | `motion 14.14.0` | UI animation |
| [Baileys](https://github.com/WhiskeySockets/Baileys) | `@whiskeysockets/baileys 6.7.24` | Existing WhatsApp Web session integration; not the official WhatsApp Cloud API |
| [SearXNG](https://github.com/searxng/searxng) | Existing E03 self-hosted gateway and connector | Search preview integration is disabled until server-side configuration and source approvals |
| [Scrapling](https://github.com/D4Vinci/Scrapling) | Optional pinned Python parser-only dependency | Parser for already captured HTML; network fetchers/stealth/proxy features are not used |
| [Photon](https://github.com/komoot/photon) | Optional geocoding worker/client | Geocoding capability is separate and not a property title/ownership source |

### Separate backend experiment — not the live application backend

Draft PR #97 contains a disposable local prototype using PostgreSQL, Keycloak, PostgREST, Hono and SeaweedFS. It is not the production backend, is not a Supabase replacement in use, and is not a hosted cutover. Its remaining native/mobile, invitation, migration and module-parity work is tracked separately.

## 8. Other GitHub repositories researched in this pass

| Repository | Licence | What it could add | Decision for the current AXIVESTRA gap |
|---|---|---|---|
| [Meltano](https://github.com/meltano/meltano) | MIT | Declarative bulk ELT and a broad tap/target ecosystem | Defer: useful for licensed bulk data feeds, but adds a Python runtime and is not needed for interactive E03 search/E04 fetch |
| [Splink](https://github.com/moj-analytical-services/splink) | MIT | Probabilistic linkage using DuckDB/Spark, suited to large multi-column datasets | Defer to an offline benchmark if AXIVESTRA's deterministic E06 matching shows measurable recall problems; do not replace current review-first Node matcher now |
| [pyJedAI](https://github.com/AI-team-UoA/pyJedAI) | Apache-2.0 | Python entity-resolution workflows with blocking and ML algorithms | Defer: valuable research/benchmark candidate, but introduces a large Python ML stack before a labelled evaluation set exists |
| [Temporal TypeScript SDK](https://github.com/temporalio/sdk-typescript) | MIT | Long-running durable workflow engine and activity workers | Defer: E20 already has company-scoped orchestration plans, execution records, worker identities and leases; Temporal would add a separate server/runtime and migration |
| [xyflow / React Flow](https://github.com/xyflow/xyflow) | MIT | Editable node-based workflow and graph editor | Defer: add only if AXIVESTRA requires a user-editable visual workflow designer; do not replace existing read-only relationship/workflow views merely for decoration |
| [Crawl4AI](https://github.com/unclecode/crawl4ai) | Apache-2.0 | HTML-to-Markdown and AI-oriented extraction | Defer: current E05 deliberately uses deterministic, evidence-bound parsers; a model-backed extraction path needs a separate accuracy, injection, privacy and cost evaluation |
| [Firecrawl](https://github.com/firecrawl/firecrawl) | AGPL-3.0 | Self-hosted crawl/extraction API | Reject for this slice: duplicates existing Crawlee/Playwright/E04 and creates additional AGPL and operational review |
| [Promptfoo](https://github.com/promptfoo/promptfoo) | MIT | LLM evaluation, deterministic output assertions and red-team testing | Adopted as a worker-only development dependency (`promptfoo@0.126.0`) for offline E22 synthetic-output policy regression. No provider/API key or company data is used. Live model evaluation/red-team runs remain gated on provider and data approval. |

The repository choices above are evidence-based fit decisions, not claims that these tools are defective. A future adoption should be triggered by a measured gap, a compatible licence, a pinned upstream version, a small adapter and a reproducible test—not repository count.

## 9. Current status after the additional implementation

- The OpenProspector-inspired E10 provider runner is now code-backed in the draft branch and included in the worker/discovery test commands.
- Promptfoo `0.126.0` (MIT) is added as a worker-only dev dependency. Its safe-mode offline evaluation checks synthetic E22 outputs for schema, bounded reasons, evidence-reference shape and mandatory human-review/no-mutation invariants. It does not call a model or send company data.
- The runner is an optional adapter core only. No official/licensed provider adapters are registered; no API keys or network endpoints are configured; and no external enrichment call is active.
- PR #102 remains draft and unmerged. Its latest CI run is the authority for code acceptance.
- The live source registry/profile/profile-link/candidate counts last checked were all zero. A real discovery pilot remains blocked on owner-reviewed source registrations, source terms/data rights and approved profiles.


## 10. OpenBB ODP V5 financial-data bridge

**Upstream selected:** [openbq-org/OpenBB](https://github.com/openbq-org/OpenBB)  
**AXIVESTRA adapter:** `services/discovery-worker/openbb-v5-financial-data-adapter.mjs`  
**Software licence:** OpenBB ODP V5 Apache-2.0; V4 and earlier are AGPL-3.0-only.  
**Adoption status:** narrow TypeScript REST adapter and synthetic tests added; no OpenBB server, financial provider, API credential or feed enabled.

### Reconciliation of the supplied audit

The Markdown audit describes OpenBB's current repository as Apache-2.0, while spreadsheet row #45 records the older AGPL/commercial licensing path. Both descriptions have a version context:

- Current OpenBQ/OpenBB ODP V5 repository root `LICENSE` identifies Apache-2.0, and the `openbb-core` package metadata also declares Apache-2.0.
- OpenBB's V5 licensing FAQ describes V5 packages as Apache-2.0.
- The older V4 licensing documentation describes the AGPL-3.0-only line.

The current integration is therefore pinned to the V5 service contract and fails closed unless the approved source descriptor identifies major version 5 and the reviewed Apache-2.0 software licence. V4/older service records are rejected. This is a correction-by-version, not a blanket conclusion that every historic OpenBB release was Apache-2.0.

### What was integrated

The adapter calls a separately operated OpenBB ODP V5 REST service through the existing TypeScript discovery worker. It does not install a second Python application runtime or duplicate the app's data platform.

The narrow adapter enforces:
- explicit disabled-by-default opt-in;
- company-specific approved source and `financial_research` purpose;
- separately reviewed downstream financial provider terms and data-rights reference;
- exact trusted service origin, V5 route, query parameter and response field allow-lists;
- support for native ODP HTTP Basic auth when enabled, or an explicitly injected bearer token for an authenticated reverse proxy (not both); OpenBB must never be exposed on the network unauthenticated;
- HTTPS for remote services, no redirects, bounded request timeout and response size;
- no sensitive contact, identity or credential fields in the returned dataset;
- a result label of `unverified_provider_observation`, with company/source/provider/route/time metadata;
- no Supabase writes, canonical company updates, automatic investment/loan decisions, valuation, NAV, or outreach.

### What remains separate and unapproved

OpenBB is an integration platform; it does not grant rights to the financial data returned by an external provider. Provider credentials, paid plans/credits, market-data rights, coverage, limits, attribution, retention, jurisdiction and terms are separate decisions. An Apache-2.0 OpenBB service does not make a downstream financial feed free or commercially reusable.

No data provider is preselected or active. No market-data endpoint, source registration, provider key, hosted OpenBB service, company data request or live feed has been configured. This adapter is not a property-title, land-record, encumbrance or ownership database. A market-price response is not a validated property valuation or company NAV.

### Tests and next approval gate

The new synthetic mocked-fetch tests are included in the discovery worker `npm test` suite. They cover default-disabled behaviour, company/source gating, V5-only licence check, route/parameter allow-lists, sensitive-field filtering, origin/HTTPS constraints, malformed/oversized results and error suppression.

Before enabling a real feed, the owner/admin and platform operator must approve the exact ODP deployment/version/origin, downstream provider, terms and data-rights basis, intended purpose, fields/parameters, credentials, costs, quotas, retention and provenance/review rules. No live rollout is included in this PR.

### Upstream references

- [OpenBQ ODP V5 repository](https://github.com/openbq-org/OpenBB)
- [OpenBQ ODP V5 licence](https://github.com/openbq-org/OpenBB/blob/develop/LICENSE)
- [OpenBB V5 licensing FAQ](https://docs.openbb.co/odp/python/faqs/license)
- [OpenBB V5 REST API quickstart](https://docs.openbb.co/odp/python/quickstart/rest_api)
- [OpenBB V5 provider documentation](https://docs.openbb.co/odp/python/reference)
- [OpenBB V4 licensing FAQ](https://docs.openbb.co/odp/v4/python/faqs/license)
