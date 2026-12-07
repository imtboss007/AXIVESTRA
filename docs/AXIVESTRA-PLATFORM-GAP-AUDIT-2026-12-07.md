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
- The repository has **47 open pull requests and 1 open non-PR issue (#94)**.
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
