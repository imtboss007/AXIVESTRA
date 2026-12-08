# Phase 17 — Early Signals and Patent Intelligence

## Scope
- Integrated Capital Intelligence workspace for live research discovery, signal triage, patent registration and source governance.
- Evidence-led public early-signal capture across patents, research, grants/programmes, jobs, product launches, technical documentation, public filings, startup announcements, acquisitions, public funding announcements, open-source activity and regulatory updates.
- Live research metadata discovery through Crossref and Europe PMC public REST APIs.
- Patent register for jurisdiction, publication/application numbers, applicant, inventors, priority/filing/publication/grant dates, CPC codes, family identifiers, legal status and evidence.
- Patent lifecycle event history with source and dated evidence.
- Manual patent-search links for Google Patents, EPO Espacenet, WIPO PATENTSCOPE and the USPTO Open Data Portal.
- Signal deduplication, review states and evidence-based reporting.

## Provider and rights guardrails
- Crossref and Europe PMC are used for public bibliographic metadata only; abstracts and full text are not copied into AXIVESTRA.
- OpenAlex is catalogued as a source, but current API-key and terms requirements must be met before integration.
- EPO OPS requires registration/OAuth and is not called until the user configures credentials and accepts its terms.
- USPTO Open Data Portal endpoints must be verified against the current portal before automated integration.
- WIPO PATENTSCOPE is manual-search-only; its terms prohibit automated queries, scraping and bulk acquisition.
- Patent status is a dated source observation, not a legal opinion. Legal status changes must be entered with source evidence.
- Signals are leads, not proof of private fundraising, product-market fit, patent validity, novelty, infringement, or commercial readiness.
- Every saved signal/patent retains source URL, source name, date and evidence locator. Human review is required.

## Files
- `src/lib/early-signal-patent-intelligence.mjs`
- `src/lib/early-signal-patent-intelligence.d.ts`
- `src/lib/early-signal-patent-intelligence.d.mts`
- `src/EarlySignalPatentIntelligence.tsx`
- `scripts/early-signal-patent-intelligence.test.mjs`
- `.github/workflows/early-signal-patent-intelligence-p17.yml`

## Verification
Run: `node scripts/early-signal-patent-intelligence.test.mjs`
