# AXIVESTRA — Platform Gap Audit & Completion Plan

**Audit date:** 7 December 2026  
**Repository:** https://github.com/imtboss007/AXIVESTRA  
**Audited baseline:** `main` at `48d0590f165f23f7f517526ce98810f86f7db0d3`  
**Product version on main:** `1.1.12`  
**Purpose:** Establish what is present, what is only proposed on branches, what remains unverified, and the safe order for completing the product.

> This is a repository and GitHub workflow audit, not an independent security certification, live production acceptance, or approval to deploy, migrate, activate providers, or merge feature branches.

## 1. Executive result

AXIVESTRA has a substantial local-first application foundation and many feature implementations in open branches. The key delivery problem is no longer simply a shortage of features: **the feature work is fragmented across a large, dependent pull-request backlog and is not yet consolidated on `main`.**

At the audit snapshot:
- The repository has **49 open pull requests and 1 open non-PR issue (#94)**.
- The product baseline on `main` is version `1.1.12`; it has 16 workspaces and the React/Vite, Electron, Capacitor, Dexie and Supabase foundation.
- Capital/Investor Intelligence phases 4–20 are represented by PRs #108–#122. These are a dependent chain; PR #122 is based on #121, which is based on #120, and so on. They are not on `main`.
- PRs #105–#107 form a separate open-source/source-governance, migration-reconciliation and privacy/tenant-isolation chain.
- The current Phase 20 head `5896fd5fc702c8d6b41198e00392441ebf0c2180` compares to `main` as **240 commits ahead and 7 behind**, with a diverged history. Do not treat that branch as a safe fast-forward or merge it blindly.
- CI success on a feature-branch head proves only the tested code at that revision. It does not prove that the code is merged, deployed, configured against hosted services, or accepted on real devices.

**Delivery conclusion:** pause feature-number inflation. First establish a reviewed, ordered integration path; then close the security, data-model, workflow and real-device acceptance gates below.

## 2. Confirmed product baseline

The canonical product architecture describes AXIVESTRA as a multi-asset, capital and relationship intelligence operating platform, not merely a property CRM or animated dashboard.

### Existing product surface on the audited baseline
- 16 workspaces: Property Sale; Property Loans; JV / JDA / JD; SR Rate Settlement; Agricultural Land; Commercial Land; Startup; Equity; Unsecured Company Loan; Personal Loan; Housing Loan; House Purchase; Litigation; Fund & Portfolio Management; Investor Relations; Compliance & KYC.
- Local-first records, IndexedDB/Dexie persistence, JSON backup/restore, desktop Electron and Android Capacitor packaging.
- Optional Supabase authentication/company mode and device-sync implementation.
- Contact directory, follow-ups/tasks, financial/risk/approval collections, document vault, report/export and the existing WhatsApp integration path.
- Existing CI workflows cover browser acceptance, Cloud Worker checks, Windows/Android packaging, release and WhatsApp Hub checks.

### Important limits documented by the product itself
- Investor Relations is a workspace for managing entered investor records; it is not by itself a globally sourced investor database.
- External property/market feeds, title/registry records, verified court-system data, third-party valuation feeds and sanctions/KYC screening providers are not evidenced as connected on `main`.
- Documents stored in the existing local IndexedDB vault are not equivalent to a cloud secure data room with server-enforced per-document permissions.
- A reminder stored in a task record is not proof of a dependable scheduled notification.
- A generic recorded value/exposure total is not net asset value, market valuation, cash balance or a reconciled balance sheet. The financial data model must preserve the distinction between assets, liabilities, debt, commitments, fund NAV, disputed claims and cash movements.
- Installing an agent protocol or adding an orchestration catalogue does not mean an AI agent runtime is live or authorised to dispatch work.

## 3. Pull-request landscape and dependency groups

### A. Capital and Investor Intelligence — PRs #108–#122

The following is an ordered, stacked dependency chain:

| PR | Phase | Capability | Base |
|---|---:|---|---|
| #108 | 4–6 | Capital, fund, investor and source-governed discovery foundation | main |
| #109 | 7 | Startup and technology intelligence | #108 branch |
| #110 | 8 | Grant and funding discovery | #109 branch |
| #111 | 9 | Advanced investor matching | #110 branch |
| #112 | 10 | Founder fundraising readiness | #111 branch |
| #113 | 11 | Fundraising CRM | #112 branch |
| #114 | 12 | Financial due diligence | #113 branch |
| #115 | 13 | Cap table and term sheets | #114 branch |
| #116 | 14 | Document metadata and data-room register | #115 branch |
| #117 | 15 | LP/GP and VC operations | #116 branch |
| #118 | 16 | Portfolio and exit intelligence | #117 branch |
| #119 | 17 | Early signals and patent intelligence | #118 branch |
| #120 | 18 | Events, alerts and research automation | #119 branch |
| #121 | 19 | Entity network and relationship intelligence | #120 branch |
| #122 | 20 | Cross-workspace entity network | #121 branch |

**Integration rule:** preserve the parent-before-child order. Do not merge a child branch directly into `main` before its parent chain has been reviewed and integrated. Do not use PR #122 as a shortcut to absorb the whole stack.

PR #122 has successful evidence for its own focused workflow and the stacked validation at its recorded head, including regression tests, TypeScript/Vite production build, desktop/mobile Playwright acceptance and Windows/Android packaging. That remains branch validation, not main-branch release acceptance.

### B. Discovery, source governance and orchestration — PRs #79, #82 and #95–#107

This is a separate workstream with its own dependency chain and production controls:
- #79 contains the E05 deterministic extraction implementation and the 111-entry repository acceleration map. It is stacked on the E04 discovery branch.
- #82 covers E07 public people/decision-maker intelligence on an earlier discovery dependency.
- #95–#104 contain LENDER/CUSTOMER discovery, search readiness, orchestration access hardening, provider governance and explicit source-rights review.
- #105 adds a free-only integration shortlist and permission registry. The registry defaults every tool to disabled; it is not a completed integration of all listed applications.
- #106 reconciles migration filenames and SQL source with the recorded hosted migration ledger; the branch itself does not apply hosted migrations.
- #107 restores tenant-scoped foreign-key behaviour for privacy erasure relationships and has disposable/local database validation, not hosted production deployment.

These PRs must be reviewed in dependency order. Keep E20/agent dispatch disabled until independent security review, provider adapter review, queue-boundary tests and separate release approval are complete.

### C. Earlier product/workspace backlog — PRs #2, #12, #14, #16, #23, #24, #55–#73

This group includes WhatsApp scheduling, regression-suite additions, Android quota/sync fixes, requested business module changes, the VESTRA SHIFT/orbital UI, follow-up filters, shared property values/custom modules, sharing-property work, persistent login and public website/entry-point proposals.

These PRs are not all one chain and must not be mass-merged. For each one, compare its current diff with the audited `main` tree, identify whether a later branch already contains the same change, verify its tests, and close or supersede stale duplicates only after their code is accounted for. Pay particular attention to overlapping PRs #55/#56, #58/#59 and the public-site PRs #70–#72.

## 4. Open security and release blockers

### Blocker 1 — E05/E08 contact encryption and legacy rows (issue #94)

Issue #94 explicitly separates the new-write protection from the remaining legacy-data rollout. The source describes:
- Server-only encryption and fingerprint keys; no keys in Vite, browser, Android, Electron, source control or chat.
- A dry-run-first, idempotent backfill.
- A non-production/QA dataset where the approved APPLY operation can be tested.
- Verification of `remainingLegacyRows: 0` before validating the database CHECK constraint.
- Key rotation/versioning, erasure/retention, retry handling and absence of plaintext in logs, queues, audit, provenance and exports.
- Independent privacy/security review.

**Status:** open issue; hosted rollout and legacy-row acceptance are not proven. No hosted production backfill is authorised by this audit. Do not run APPLY against real data or validate the constraint on hosted data without a separate owner-approved backup, change and rollback plan.

### Blocker 2 — Migration ledger and tenant isolation

PR #106 reconciles the source migration files with the live ledger snapshot. PR #107 fixes company-scoped composite references for privacy erasure relationships. Their CI success uses disposable test databases.

**Required:** confirm exact current hosted migration state in a non-production QA project, apply only an owner-approved migration sequence, verify cross-company positive and negative cases, and retain evidence of rollback/recovery. Do not infer hosted deployment from local PostgreSQL CI.

### Blocker 3 — Canonical deal-party links are not fully wired

The E16 deal-party document states that the normalized company-scoped party table is a backend foundation, not yet wired into every workspace editor or local/device sync. The older local-first `moduleData` references and the new canonical records therefore need a tested adapter/backfill reconciliation.

**Required:** build an explicit workspace editor/API and sync contract; preserve existing ID references; perform non-destructive reconciliation with unresolved IDs and conflicts surfaced for human review. Never infer or merge people from similar names or phone numbers.

### Blocker 4 — Agent orchestration is deliberately disabled

The E20 orchestration document says dispatch remains hard-disabled, adapter entries are not dispatch-ready and no queue bridge/worker activation is permitted. Some authenticated browser acceptance is separately outstanding.

**Required:** maintain the disabled state until the independent reviewer has inspected permissions, tenant isolation, token/lease scoping, retry/recovery, idempotency, data minimisation and human approval gates. A catalogue or orchestration console is not permission to run agents.

### Blocker 5 — Document register is not yet a secure data room

Phase 14 adds document metadata, version references and workflow checks; it explicitly does not yet provide uploaded/private file storage, document-level ACLs, expiring share links, watermarking, malware scanning or server-enforced access logs.

**Required:** separate private object storage, tenant- and document-level authorisation, signed delivery, append-only access events, malware scanning, retention/deletion controls, backup/restore and independent security testing. Keep existing local document bytes intact during any future migration.

### Blocker 6 — External data and provider truth

Source catalogues and UI screens are not proof that providers are connected. Every source needs its own licence/terms, jurisdiction, purpose, commercial-use right, allowed fields, rate limit, attribution, retention, freshness and failure policy. Do not use scraped personal contact data or restricted datasets as a shortcut.

Examples of explicit repository-map warnings:
- OpenSanctions' source licence does not automatically grant commercial rights to its CC BY-NC dataset.
- AGPL projects require the appropriate licence review before embedding/distributing modified network-served software.
- Apollo must be used within its official contract/API scope; scraping is not an alternative.
- Treg's extra terms restrict hosted/embedded third-party use without written permission.

No market, court, property title, sanctions, KYC, valuation or investor database should be labelled live until an exact source is configured, its permissions are documented, current retrieval is tested and timestamps/provenance are shown.

### Blocker 7 — Scheduled alerts and outbound messaging

Phase 18 is on-demand/manual preview and review; it does not implement daily/weekly scheduling or outbound notification delivery. The optional official WhatsApp cloud path requires Cloudflare Worker deployment, secrets, Meta Business onboarding, webhook configuration and an owner-approved live test. The existing Windows linked-device sender depends on the PC/session being available. Paid or potentially chargeable messaging remains blocked by the zero-spend requirement.

**Required:** use a durable scheduler with bounded retries, deduplication, audit and owner-visible failure status. Outbound actions require explicit recipient consent, opt-out checks, cost verification and per-send user confirmation. Do not claim reply detection until the inbound provider webhook has been tested.

### Blocker 8 — Real-device, accessibility and independent review

Playwright mobile viewport coverage is not physical Android acceptance. CI package creation is not proof that an installed app signs in, syncs, survives offline/reconnect or preserves user data on a real device.

**Required:** test at least two separate company identities/tenants, real Windows and Android devices, authentication/session restoration, offline edits, two-way sync, tombstone replay, conflict handling, backup/restore, screen-reader/keyboard behaviour, and actual notification delivery. Record a separate independent security/privacy review against a fixed commit.

## 5. Open-source/repository inventory reconciliation

The supplied AXIVESTRA repository audit identifies **104 repository/tool candidates plus 7 hosted/commercial services = 111 distinct inventory entries**. It is a screened inventory, not 111 approved dependencies or 111 operational connectors.

The E05 acceleration map already identifies the existing foundation to retain (including Crawlee, Playwright, AG-UI, Supabase, Dexie, TanStack, ECharts, React Hook Form and Zod) and recommends selective component-level reuse rather than duplicate frameworks, databases, crawlers or sync engines.

The separate free-only shortlist in PR #105 has 14 selected projects and 5 excluded alternatives. Every registry entry is disabled by default and remains subject to licence, source-rights, provider-cost and owner-approval gates.

**A canonical 23-repository selection list was not found in the audited AXIVESTRA repository snapshot.** Do not claim that a specific set of 23 has been installed, integrated or tested. The 111-entry inventory and 14-project shortlist are the traceable records available in the branches/documents inspected. If the 23-item list is a subset from a separate source, identify that source before marking its individual entries complete.

## 6. Completion plan — dependency-ordered gates

| Order | Gate | Required work | Exit evidence |
|---:|---|---|---|
| 0 | Branch/integration control | Reconcile the 47 open PRs; identify dependencies, duplicates, stale branches and actual shared commits. Review and integrate only in dependency order with owner-approved merges. | PR dependency ledger; exact target/head SHAs; conflicts resolved; no unaccounted diff |
| 1 | Migration integrity | Finish #106/#107 review; compare current migration source to hosted ledger in QA; prove tenant isolation and rollback. | QA migration report; Postgres tests; cross-company negative tests; rollback evidence |
| 2 | Personal data protection | Close #94 through approved non-production encryption backfill, zero-legacy verification, key management, redaction and retention tests. | Redacted backfill report; zero legacy rows in QA; validated constraint; independent reviewer |
| 3 | Canonical data relationships | Wire E16 party records to all 16 workspace editors, company APIs, local data and device sync; add human-reviewed legacy reconciliation. | Cross-workspace CRUD/sync tests; stable-ID integrity; unresolved/conflict report |
| 4 | Financial truth | Separate assets, debt, cash, commitments, NAV, disputed claims and forecasts in typed calculations; expose source records and assumptions. | Calculation specifications and fixture-based tests; no cross-currency or semantic mis-sums |
| 5 | Secure documents | Build a real private document service with tenant/file ACLs, version history, scan, access audit and retention. | Negative ACL tests, restore test, scan result handling, independent review |
| 6 | Governed external data | Activate only sources with verified rights and an approved free/zero-cost path; start with the smallest useful official source adapters. | Source approval record, terms/licence evidence, rate-limit tests, provenance and freshness |
| 7 | Agent/automation execution | Implement durable scheduler/worker only after gates 1–6 and security review; keep dispatch off until a separate release approval. | Permission, lease, retry, idempotency and human-approval tests; no unauthorised side effects |
| 8 | Full product acceptance | Verify all 16 workspaces, Android/Windows, tenant boundaries, offline/online sync, data backup, accessibility, release artefacts and operational recovery. | Signed release checklist on exact commit; independent review disposition |

## 7. Engineering and owner-safety rules

1. Keep the existing AXIVESTRA repository and 16 workspaces. Do not create a replacement app or duplicate database.
2. Do not merge PRs, rewrite `main`, apply hosted migrations, run a real-data backfill, alter production secrets, activate a provider/worker, send messages or publish a release without the separately required approval.
3. Preserve local, cloud and document data. Back up and validate before any migration; never clear or overwrite records to make a test pass.
4. Continue free/open-source-first. Provider spend ceiling is INR 0 unless the owner explicitly changes that requirement. A free software licence is not the same as free data or permission to process it.
5. Do not bulk-install the 111 inventory. Reuse only a reviewed, compatible component that solves a measured gap.
6. Keep agents, investment/legal/credit/compliance suggestions advisory and evidence-linked. Consequential decisions require an authorised human.
7. Every claimed completion must name the commit, tests, environment and exclusions. Distinguish **implemented**, **CI-validated**, **deployed**, **configured**, **real-device accepted** and **independently reviewed**.
8. No production-ready claim until all required gates have evidence.

## 8. Immediate next implementation slice

The correct next slice is **integration and release-control work**, not another isolated feature phase:
1. Build a PR dependency/duplicate ledger for all 47 open PRs, grouping them by their actual base/head graph.
2. Select one coherent release train for the existing app and resolve main's seven-commit divergence before integrating the Phase 4–20 chain.
3. Bring the migration/privacy chain into the same controlled release plan without applying live changes.
4. Close the hosted encryption and tenant-isolation evidence gaps in a dedicated QA environment.
5. Only then proceed to canonical party editor/sync and the secure data-room implementation.

This audit PR changes documentation only. It does not merge feature branches, change application behaviour, run migrations, touch hosted data, activate a provider or deploy a release.


## 9. Live PR dependency snapshot — 7 December 2026 (continuation update)

This snapshot was fetched from GitHub after the audit text was first drafted. It supersedes the earlier 47-open-PR count: **49 open PRs** were returned, comprising **31 draft** and **18 ready-for-review** PRs, plus the separately tracked open issue #94. No PR was merged, closed, rebased, or modified during this inventory.

The dependency relationship below is derived strictly from the live PR metadata: a PR is a child when its base branch exactly equals another open PR's head branch. “—” means its base branch is not the head branch of another currently open PR; it does not mean the PR is approved or safe to merge.

| PR | Title | Base branch | Head branch | Parent PR | Review state | Head SHA |
|---:|---|---|---|---:|---|
| #2 | Add always-on cloud WhatsApp scheduling | `main` | `feature/cloud-scheduled-whatsapp` | — | Ready | `0943f7407ce6` |
| #12 | Run complete AXIVESTRA regression suite in CI | `main` | `axivestra/test-full-regression-suite` | — | Ready | `cdb07680c1de` |
| #14 | Fix Android sync storage quota and safe mobile installation | `main` | `fix/android-device-sync-baseline-quota` | — | Ready | `79a23c435c9d` |
| #16 | AXIVESTRA — requested business modules and workspace upgrades | `main` | `feat/axivestra-requested-module-upgrades-validated` | — | Ready | `65e78fe4dec8` |
| #23 | AXIVESTRA — VESTRA SHIFT full specification implementation | `feat/axivestra-requested-module-upgrades-validated` | `feat/axivestra-ui-3d-overhaul` | #16 | Draft | `47d1c1ddc621` |
| #24 | AXIVESTRA: integrated 37-capability Intelligence Hub and cross-module upgrade | `feat/axivestra-requested-module-upgrades-validated` | `fix/axivestra-mobile-only` | #16 | Ready | `5460fc213176` |
| #55 | Fix AXIVESTRA 1.1.10 Personal Mode sync pagination | `main` | `fix/axivestra-personal-sync-pagination-v1.1.10` | — | Ready | `2d34b33ac4b0` |
| #56 | AXIVESTRA v1.1.10: fix Personal Mode sync truncation | `main` | `fix/v1.1.10-personal-sync-pagination` | — | Ready | `808d962370ec` |
| #57 | AXIVESTRA: require shared login and preserve sessions across devices | `main` | `feat/axivestra-required-auth-persistent-sessions` | — | Ready | `da667bd4baf1` |
| #58 | Add Sharing Property workspace and multi-property relationships | `main` | `feature/sharing-property-multi-asset-fields` | — | Draft | `5130fba6f6fd` |
| #59 | Add Sharing Property, multi-property rates and custom workspaces | `main` | `feature/property-sharing-and-rate-intelligence` | — | Draft | `454ba10a5c38` |
| #61 | Complete Follow-up Registry cross-module filters | `main` | `fix/follow-up-registry-full-filters-20261113` | — | Ready | `1e5732511878` |
| #66 | AXIVESTRA: keep legacy next-follow-up date synced after Hub edits | `main` | `fix/axivestra-registry-followup-date-sync` | — | Ready | `e2566557dbac` |
| #67 | Complete AXIVESTRA module valuation, area, custom modules and sync | `main` | `feat/axivestra-module-builder-land-builtup-size-sync` | — | Draft | `9b6aad0f1499` |
| #68 | Add shared property values, sizes and custom modules | `main` | `axivestra-complete-shared-values-custom-modules` | — | Ready | `be770d54dcce` |
| #70 | Add AXIVESTRA public website and D1 owner-controlled access foundation | `main` | `feature/axivestra-public-website` | — | Draft | `dfea9e6ca990` |
| #71 | Document AXIVESTRA unified website and application architecture | `main` | `feature/axivestra-unified-web-architecture` | — | Draft | `647597d01f47` |
| #72 | Make AXIVESTRA public website the front door to the existing application | `main` | `feature/axivestra-single-web-entry` | — | Draft | `159049c4fd5e` |
| #73 | AXIVESTRA: introduce Pearl + Marine + Teal enterprise visual system | `feature/ag-ui-integration` | `feature/axivestra-enterprise-design` | — | Ready | `02d39934df7c` |
| #79 | [Draft] AXIVESTRA E05 — deterministic extraction + 111-repo acceleration | `feat/discovery-e04-complete` | `feat/discovery-e05-consolidated` | — | Draft | `580e70b7317d` |
| #82 | [Draft] AXIVESTRA E07 Public People & Decision-Maker Intelligence | `feat/discovery-e06-entity-intelligence` | `feat/discovery-e07-people-intelligence` | — | Draft | `a4904fd1d0f0` |
| #95 | AXIVESTRA: separate LENDER and CUSTOMER discovery workspaces | `feat/discovery-e10-enrichment` | `feat/axivestra-lender-customer-discovery` | — | Draft | `8dc64f102ed3` |
| #96 | AXIVESTRA: verify search gateway credentials and harden orchestration catalog RLS | `feat/axivestra-lender-customer-discovery` | `fix/axivestra-search-readiness-rls` | #95 | Draft | `9fac060a063d` |
| #97 | AXIVESTRA: prototype self-hosted open-source backend alternative | `fix/axivestra-search-readiness-rls` | `prototype/axivestra-open-source-backend` | #96 | Draft | `c83a027adde9` |
| #98 | AXIVESTRA: fail closed until E03 search is explicitly enabled | `feat/axivestra-lender-customer-discovery` | `fix/axivestra-e03-search-fail-closed` | #95 | Draft | `93f392b7d74e` |
| #99 | AXIVESTRA: harden orchestration catalogue and view access | `fix/axivestra-e03-search-fail-closed` | `fix/axivestra-orchestration-view-access-hardening` | #98 | Draft | `339b2a44785c` |
| #102 | AXIVESTRA: add governed E10 providers and evaluated E22 AI matching | `feat/discovery-e10-enrichment` | `feat/axivestra-sebi-source-starter` | — | Draft | `17e003e1cd86` |
| #103 | AXIVESTRA AXI-03: prepare LENDER Property Loans source approval workflow | `feat/axivestra-sebi-source-starter` | `feat/axi03-lender-property-loans-approval` | #102 | Draft | `9ed026d28037` |
| #104 | AXIVESTRA AXI-03: require explicit source rights before approval | `fix/axivestra-orchestration-view-access-hardening` | `feat/axi03-source-rights-review-gate` | #99 | Draft | `ec9711fdb7fe` |
| #105 | AXIVESTRA: add gated open-source intelligence tooling | `feat/axi03-source-rights-review-gate` | `feat/open-source-intelligence-tooling` | #104 | Draft | `88f2bf4ddcdd` |
| #106 | AXIVESTRA: reconcile repository migrations with live Supabase ledger | `feat/open-source-intelligence-tooling` | `fix/axivestra-migration-ledger-reconciliation` | #105 | Draft | `fba4c5fe0495` |
| #107 | AXIVESTRA E14: restore tenant isolation for privacy erasure links | `fix/axivestra-migration-ledger-reconciliation` | `fix/axivestra-e14-tenant-isolation` | #106 | Draft | `29d0395fda45` |
| #108 | AXIVESTRA: add Capital Intelligence Phases 4–6 | `main` | `feat/axivestra-capital-intelligence-p4-p6` | — | Draft | `8cfcceb8d42d` |
| #109 | AXIVESTRA: add Startup & Technology Intelligence Phase 7 | `feat/axivestra-capital-intelligence-p4-p6` | `feat/axivestra-startup-technology-p7` | #108 | Draft | `47cc11b317f4` |
| #110 | AXIVESTRA: add Grant & Funding Discovery Phase 8 | `feat/axivestra-startup-technology-p7` | `feat/axivestra-grant-funding-discovery-p8` | #109 | Draft | `d1264d80cdf6` |
| #111 | AXIVESTRA: add Advanced Investor Matching Phase 9 | `feat/axivestra-grant-funding-discovery-p8` | `feat/axivestra-investor-matching-p9` | #110 | Draft | `678edc5949bf` |
| #112 | AXIVESTRA: add Founder Fundraising Readiness Phase 10 | `feat/axivestra-investor-matching-p9` | `feat/axivestra-founder-readiness-p10` | #111 | Draft | `c0cbbfe2474b` |
| #113 | AXIVESTRA: add Fundraising CRM Phase 11 | `feat/axivestra-founder-readiness-p10` | `feat/axivestra-fundraising-crm-p11` | #112 | Draft | `856e6ec2ddf0` |
| #114 | AXIVESTRA: add Financial & Due Diligence Intelligence Phase 12 | `feat/axivestra-fundraising-crm-p11` | `feat/axivestra-financial-due-diligence-p12` | #113 | Draft | `b71d3fefce4a` |
| #115 | AXIVESTRA: add Cap Table & Term-Sheet Tools Phase 13 | `feat/axivestra-financial-due-diligence-p12` | `feat/axivestra-cap-table-term-sheet-p13` | #114 | Draft | `47e42d3a82cd` |
| #116 | AXIVESTRA: add Document Intelligence & Data Room Register Phase 14 | `feat/axivestra-cap-table-term-sheet-p13` | `feat/axivestra-secure-data-room-p14` | #115 | Draft | `d2ecd41a01ce` |
| #117 | AXIVESTRA: add LP/GP & VC Operations Phase 15 | `feat/axivestra-secure-data-room-p14` | `feat/axivestra-vc-operations-p15` | #116 | Draft | `b80bbbf93edb` |
| #118 | Phase 16: Portfolio & Exit Intelligence | `feat/axivestra-vc-operations-p15` | `feat/axivestra-portfolio-exit-intelligence-p16` | #117 | Ready | `546cc242f6f1` |
| #119 | Phase 17: Early Signals & Patent Intelligence | `feat/axivestra-portfolio-exit-intelligence-p16` | `feat/axivestra-early-signals-patent-intelligence-p17` | #118 | Ready | `157d60ba98fd` |
| #120 | Phase 18 Task 1: evidence-backed alert engine foundation | `feat/axivestra-early-signals-patent-intelligence-p17` | `feat/axivestra-events-alerts-research-automation-p18` | #119 | Draft | `447461eab818` |
| #121 | Phase 19: Entity Network & Relationship Intelligence | `feat/axivestra-events-alerts-research-automation-p18` | `feat/axivestra-entity-network-intelligence-p19` | #120 | Ready | `92a6de7e2ec9` |
| #122 | Phase 20: Cross-Workspace Entity Network | `feat/axivestra-entity-network-intelligence-p19` | `feat/axivestra-cross-workspace-network-p20` | #121 | Ready | `5896fd5fc702` |
| #123 | AXIVESTRA platform gap audit and release-gate plan | `main` | `docs/axivestra-platform-gap-audit-2026-12-07` | — | Ready | `b13854a6523a` |
| #124 | Phase 21: Universal UI, Motion and VFX Experience Studio | `feat/axivestra-cross-workspace-network-p20` | `feat/axivestra-universal-ui-motion-studio-p21` | #122 | Ready | `bb64fa737159` |

### Live dependency chains confirmed

1. **Capital / Investor Intelligence:** #108 → #109 → #110 → #111 → #112 → #113 → #114 → #115 → #116 → #117 → #118 → #119 → #120 → #121 → #122 → #124. PR #123 is a separate audit document directly based on `main`.
2. **Discovery LENDER/CUSTOMER:** #95 → #98 → #99 → #104 → #105 → #106 → #107.
3. **Discovery gateway / open-source backend branch:** #95 → #96 → #97. This is a separate child of #95, not a continuation of #98/#99.
4. **SEBI/source starter:** #102 → #103, rooted on `feat/discovery-e10-enrichment`.
5. **Earlier requested modules:** #16 → #23 and #16 → #24.
6. **Independent discovery foundations:** #79 and #82 are rooted on earlier E04/E06 branches not represented by an open parent PR in this snapshot.
7. **Independent legacy work:** #2, #12, #14, #55–#59, #61, #66–#68, #70–#73, and #123 have no parent PR head matching their base branch in this open-PR snapshot. Their diffs still require duplicate/staleness and ancestry checks before integration.

### Duplicate / overlap candidates — not yet classified as safe to close

- **#55 / #56:** both describe Personal Mode sync pagination fixes. Compare exact patches, tests and commit ancestry; retain the uniquely complete fix and account for all changes before closing either.
- **#58 / #59:** both cover Sharing Property / multi-property relationships and overlap by title. Compare implementation and acceptance criteria; do not assume either is a duplicate solely from title.
- **#70 / #71 / #72:** public website / unified web architecture / front-door proposals. Review as a coordinated product decision; do not merge all three independently.
- **#16 / #23 / #24:** parent/children are explicitly stacked; distinguish the parent feature implementation from the UI and Intelligence Hub child scopes.
- **#108–#124:** preserve the exact parent-before-child order. A green child workflow does not authorise skipping an unmerged parent or resolving the main-branch divergence by blind merge.

### Immediate control findings

- The current open-PR count is **49**, not 47. This is a metadata snapshot, not a complete patch-level duplicate review.
- PR #124 is the latest phase branch and its validation is green, but it depends on #122 and ultimately #108. It is not a standalone main-ready change.
- PR #123 is a documentation-only audit branch based on `main`; this continuation update records the current dependency inventory on that same branch.
- This snapshot does **not** establish the current hosted migration ledger, encryption backfill state, physical-device acceptance, independent security review, or approval to merge.
- No code, database, hosted service, production data, secrets, deployment, paid provider or outbound messaging was changed by this inventory.

### Next executable audit action

Perform a patch-level overlap and ancestry review of the independent legacy candidates, starting with #55/#56, #58/#59 and #70/#71/#72; inspect changed files, commits and tests before recommending any close/supersede action. Then reconcile the release train against the exact current `main` SHA and the seven-commit divergence recorded in the baseline audit. Do not merge or close PRs automatically.


---

## Operational continuation update — 7 December 2026

This update records follow-up work performed after the initial 49-PR inventory. The live repository now has **50 open PRs: 32 draft and 18 ready for review**. The earlier 49-PR figure remains the historical count at the time of the first snapshot.

### New mainline consolidation candidate

| PR | Scope | Base | Head | Status at this update |
|---|---|---|---|---|
| #125 | Personal Mode cloud sync pagination | `main` | `fix/personal-workspace-pagination-mainline` | Draft; browser and Windows/Android Actions in progress; WhatsApp checks passed |

PR #125 is a clean branch based on current `main`. It adds one shared deterministic 500-row reader for both Personal Mode initialization and recurring sync, scopes every page to the signed-in user, retains page-specific error context, enforces the 250,000-row bound and adds a regression test to the root test chain. Static source/contract checks confirm both formerly unpaged Personal Mode reads now use this helper. No schema, hosted database or production data changed.

PRs #55 and #56 both address this same gap but their branches diverge (the branch comparison returned 6 commits ahead and 4 behind, with overlapping changes to the same sync implementation and tests). PR #125 is the clean consolidation candidate. **Do not close #55 or #56 until #125's full CI is green and its diff has been reviewed.**

### Verified integration blockers and dependencies

- **PR #70 — public website / access foundation:** its recorded desktop/mobile browser-acceptance run failed in the existing Follow-up Registry test. After editing a structured follow-up date in Intelligence Hub, the registry displayed 17 assignments where the test expected 16. The observed mismatch is consistent with the old top-level legacy follow-up date remaining after the structured entry is rescheduled. PR #66 already contains a targeted sync of that legacy date and its browser, Windows/Android and WhatsApp checks are green. Treat #66 as a prerequisite to retesting #70; the fix has not been merged or independently re-tested on #70.
- **PRs #70–#72:** these are coordinated but distinct: #70 provides the public website and owner-controlled access foundation, #71 is the unified-web architecture document, and #72 changes the existing application to use a single public entry. #71 and #72 have different file scopes; do not merge all three independently or assume they are duplicates.
- **PRs #58/#59:** these are not a simple duplicate pair. Branch comparison showed divergent histories (70 commits ahead / 36 behind in the comparison) and overlapping application/workspace files. Both have recorded green browser, Windows/Android and WhatsApp workflows, but the diff and acceptance scopes still need reconciliation before selecting a canonical implementation.
- **PR #107 — E14 tenant isolation:** its composite foreign keys reference `discovery_professional_people(company_id,id)`; the parent professional-roles migration defines the required unique key `unique(company_id,id)`. The discovery-governance workflow's PR target-branch filter omitted #107's actual base, so the filter has now been extended. Full discovery-governance and authenticated disposable-local-Supabase acceptance have started on the corrected branch. Hosted migration state remains unverified.
- **Issue #94 — contact encryption rollout:** remains a separate hosted QA/privacy gate. Passing disposable PostgreSQL or local Supabase tests does not prove the hosted migration, secret configuration, legacy backfill, key rotation or production enforcement. The issue still requires explicit non-production approval and independent privacy/security evidence.

### Current guardrails

- PR #125 and PR #107 are still drafts while their latest validation runs complete.
- PR #66 is a recommended dependency for #70, not a licence to merge automatically.
- No PR was merged or closed as part of this continuation. No hosted migration, key/secret, live data, provider activation, deployment or outbound messaging was performed.
- A green child-branch workflow does not replace parent-before-child integration. Continue to preserve the #105 → #106 → #107 chain and the #108–#124 feature chain.

### Next actions

1. Complete and review all PR #125 regression, browser, Android and Windows results; then decide whether #55/#56 can be superseded.
2. Complete PR #107 discovery-governance/PostgreSQL and authenticated browser acceptance on the corrected workflow.
3. Obtain owner approval for the PR #66 dependency, then rerun PR #70 browser acceptance.
4. Continue patch-level reconciliation of #58/#59 and the distinct public-entry work in #70–#72.
5. Only then move to ordered integration of the stacked feature trains and the hosted QA/security gates.


### CI result update — 7 December 2026

- **PR #107:** the corrected discovery-governance workflow completed successfully. Both jobs passed: the discovery policy/worker/PostgreSQL integration/full-regression/type-check/build job, and authenticated E18/E19/E21/E22 plus mobile E20/E22 / 16×2 discovery-module acceptance against a disposable local Supabase stack. The complete repository migration reset on that disposable database succeeded. Cloud Worker and WhatsApp checks also passed. PR #107 remains a draft in the #106 migration chain; this is not hosted migration approval.
- **PR #125:** the Windows installer and Android APK builds passed. The full project regression command passed, including the new Personal Mode pagination contract; the WhatsApp checks passed. Browser acceptance still reports the pre-existing Follow-up Registry count failure (17 instead of 16) after a linked follow-up date edit. The same assertion fails on PR #70. PR #125's own build and pagination regression are passing; the browser gate remains blocked by the independent follow-up fix in #66.
- **PR #66:** current snapshot remains open, non-draft and GitHub reports it mergeable. Its browser acceptance, Windows/Android and WhatsApp workflows are all green. It contains the targeted legacy top-level follow-up-date synchronization change. It has not been merged.
- **PR #125:** current snapshot remains open, draft and GitHub reports it mergeable. Its pull-request body has been updated with the observed CI results. PRs #55/#56 remain open and untouched pending final consolidation approval.

These results reduce technical uncertainty but do not change the integration guardrails: no merges or closures were performed, no hosted database or live records were modified, and all local database evidence is disposable-environment evidence only.


### Patch-level clarification — Personal Mode and Sharing Property

- **#55/#56 consolidation:** #55 carries the shared source reader and fuller additions to `personal-workspace.test.cjs`; #56 carries the dedicated `personal-sync-pagination.test.cjs` and adds it to the root test command. PR #125 combines the #55 implementation (including the page-specific error context) with a more explicit dedicated contract test, both Personal Mode call-site checks and package test wiring. This is why #125 is a stronger single mainline candidate than merging #55 and #56 separately.
- **#58/#59 are complementary in scope but overlapping in implementation.** Both add a `Sharing Property` module and touch the main application/workspace UI. #58's schema emphasizes owner-one/owner-two percentages, transfer basis, settlement type/status/date, SR and market values, registered deed value and mortgage details. #59's schema emphasizes share-ratio presets, instrument/deed type, consideration, lender/loan arrangement, loan balance, interest, EMI and tenure; it also adds custom workspace/module infrastructure. Common keys such as `giftAmount` and `mortgageType` coexist with differently named fields for similar concepts (for example `shareConsideration` vs `considerationAmount`, and `lenderName` vs `lender`). A consolidated implementation should use one canonical field model and preserve aliases/read compatibility for already-saved records. The module ordering also differs: #58 appends it, while #59 places it near the start of the module list. Do not merge both implementations as separate workspaces.

The practical sequence is therefore: validate #125 and resolve the #66 browser dependency; for #58/#59, first agree the single Sharing Property data model and module placement, then integrate the independent custom-module and workspace improvements without duplicating the module.


### Combined validation and contact-reference follow-up — 7 December 2026

- **PR #125 combined branch is now green across all recorded workflows.** The validation branch contains the #66 follow-up-date change as a second parent and reapplies that small change to the latest `main` application file, avoiding replacement with the older #66 file (which was 18 commits behind main). The refreshed PR #125 browser workflow passed on desktop and mobile; Windows installer, Android APK, WhatsApp Hub, cloud-security contracts, Supabase invitation checks, the regression suite and app build also passed. The 17-versus-16 Follow-up Registry defect is no longer reproduced on this combined branch. PR #125 remains a draft and unmerged; PR #66 remains separately open and unmerged. The #70 branch has not itself been updated or retested.
- **PR #59 custom contact remapping omission:** its custom workspace builder permits one or multiple contact-valued fields and mirrors their IDs into `__contact_custom_*` relationship-index keys. Its prior contact deduplication helper remapped only the older scalar `__contact_*` values and `__linkedContactIds`, leaving primary contact arrays, follow-up contact arrays, structured follow-up entry `contactIds`, task `followUpContactIds` and custom contact fields potentially pointing to a removed duplicate ID. The #58 branch contained some of this missing remapping, but not the custom-module field model. PR #59 has now been updated to remap standard multi-contact fields, nested follow-up entries, task assignees and custom single/multiple contact fields using the custom schema; both contact-deduplication call sites now pass that schema, and its regression test covers these references.
- **PR #59 still cannot be treated as merge-ready:** GitHub currently reports `mergeable=false` / `mergeable_state=dirty` against `main`. The 58/59 branch histories were already divergent (70 commits ahead / 36 behind in the earlier comparison). The contact-remap addition has not received fresh CI on this dirty branch. Reconcile the branch with current `main`, rerun the full test/build/browser checks, and only then make an integration decision.
- **Sharing Property canonical schema decision remains open:** the eventual single workspace should retain the co-owner percentage allocation and market/SR/registered-deed values from #58, plus the deed/instrument, linked loan arrangement, lender, outstanding balance, rate, EMI and tenure fields from #59. Normalize near-duplicate storage names (for example `shareConsideration` / `considerationAmount`, `lenderName` / `lender`, `mortgageAmount` / `loanAmount`) with backward-compatible read aliases; do not create two Sharing Property modules.

No merge, PR closure or hosted-service operation was performed by this continuation.


### Sharing Property and custom-contact reconciliation update

PR #59 now contains the following branch-only enhancements:
- A single Sharing Property workspace retains the #59 loan/deed model and adds the #58 missing property type, registered deed value, current market value, encumbrance state, settlement type/status/date/reference, while keeping the existing generic SR/market rate inputs and calculated preview.
- Ownership remains an expandable contact-to-share allocation list rather than two fixed owner slots. Save validation requires every non-empty share allocation to have an owner and all percentages to total exactly 100%.
- Legacy #58 data keys are read into the newer field names on edit: `ownershipArrangement` / `transferType` → `sharingArrangement`; `shareConsideration` → `considerationAmount`; `mortgageAmount` → `loanAmount`; `lenderName` → `lender`; `registrationNumber` → `deedNumber`; legacy `srRatePerUnit` → the common record-level SR rate.
- Contact deduplication now handles single and multiple custom-contact fields and their relationship-index fields, alongside primary/follow-up arrays, structured follow-up entries and task follow-up assignees. It receives the custom field schema at both the workspace and currently edited record call sites.

**Validation boundary:** these are changes on the existing PR #59 branch only. GitHub continues to report that branch as `mergeable_state=dirty` against `main`; there are no fresh CI results for the latest commits. It must be reconciled against current `main` before any field is claimed as accepted or integrated. The contract test has been added to the root `npm test` chain, but has not yet been shown passing in GitHub Actions.


### Current branch ancestry snapshot — Sharing Property PRs

A fresh comparison against current `main` shows:
- PR #58: 36 commits ahead, 22 behind; GitHub `mergeable_state=dirty`.
- PR #59: 80 commits ahead, 22 behind; GitHub `mergeable_state=dirty`.

The earlier 70-ahead / 36-behind comparison was #59 head against #58 head, not against `main`. Use the current-main counts above for release planning. Neither PR is ready for a direct merge. PR #59 now contains the expanded field schema and the contact-reference remapping improvements, but the changes remain unverified until current-main reconciliation and CI.


### Final PR #70 validation update — 7 December 2026

The refreshed PR #70 head `beb50cfd8f201e50417f827442432c85db818577` has now completed all current recorded Actions successfully:
- Desktop/mobile browser acceptance: passed (11/11 steps).
- Website security contracts and production build: passed (11/11).
- Authentication Worker type-check: passed (9/9).
- Windows installer: passed (13/13).
- Android APK: passed (20/20).
- WhatsApp Hub checks: all four jobs passed, including app build, cloud-security contracts, invitation-function check and test job.

GitHub currently reports PR #70 `mergeable_state=clean`, but it remains draft. Green CI does not close its architecture boundary: the D1/Better Auth Worker and Owner device approval are not yet integrated into the existing application AuthGate and the private data APIs still depend on Supabase. The separate public website admin package also still uses Supabase. Reuse the D1 foundation only as part of the reviewed identity/data/API migration; do not represent AXIVESTRA as Supabase-free or production-ready on the strength of this PR's checks alone.

### Current PR state snapshot — 7 December 2026

| PR | Current status | GitHub mergeability | Immediate note |
|---|---|---|---|
| #70 | Draft, open | Clean | All refreshed CI passed; authentication/data migration remains incomplete |
| #71 | Draft, open | Unstable | Architecture-only; document and branch need normal review/reconciliation |
| #72 | Draft, open | Clean | Preferred first public entry inside existing AuthGate/App; recorded browser/Windows/Android/WhatsApp checks passed |
| #107 | Draft, open | Unstable | Disposable local PostgreSQL/Supabase and authenticated desktop/mobile CI passed; still stacked on #106 |
| #123 | Ready, open | Clean | Audit/documentation only |
| #125 | Draft, open | Clean | Combined Personal pagination + #66 follow-up fix validation branch; full browser/Windows/Android/WhatsApp/project regression checks passed |

This snapshot does not authorise a merge. No PR has been merged or closed, no hosted database or production records were changed, and no live service or provider was activated.
