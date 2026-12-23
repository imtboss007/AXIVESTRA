# Repository Verification Report — 9 December 2026

## Recovered inventory

The project Library contains two prior audit artefacts:

- `AXIVESTRA_Technology_Repository_Audit.xlsx`: 104 repository/tool candidates + 7 commercial/service products = 111 unique supplied entries; 9 items marked as retained in the 21 November feature-branch baseline.
- `AXIVESTRA_Technology_Ecosystem_Audit.md`: a 365-line selection assessment covering current AXIVESTRA product boundaries, technology compatibility, licence/data rights, ambiguous products, architecture and delivery gates.

The source register adds VoiceStudio and HyperFrames (Hallmark was already present) and later lists 17 supplemental GitHub candidates. The expanded ledger therefore records 123 repository/tool candidates plus 7 commercial/service products, separately. Those 17 supplemental candidates are not asserted to be the exact names of the 17 unreconciled entries in the original source list; that original identity gap remains open. The source inventory and its verified/ambiguous/licence-review counts are broken out in `SOURCE_INVENTORY_COUNT_SNAPSHOT.md`.

## Current AXIVESTRA baseline — live main branch

- Repository: https://github.com/imtboss007/AXIVESTRA
- Current main baseline for this continuation: `4de95e6b5c992734ba3cb8aac95118eae59fb5b5`
- Package version: `1.1.14`
- Application stack from current `package.json`: React 18.3.1, Vite 6.0.5, Electron 34, Capacitor 6, Dexie 4.0.8, Supabase JS 2.118.0, Lucide React and date-fns.
- Build workflows use Node 22; Android packaging uses Java 17.
- Tests: root Node-based regression chain and Playwright 1.56.1 browser acceptance.
- Live web app documented by the repository: https://axivestra.pages.dev (Cloudflare Pages; this source verification does not establish which commit is currently served).

The 21 November workbook's feature-branch dependency list must not be read as the current `main` dependency list. The present main manifest does **not** declare AG-UI, CopilotKit, A2UI, Vercel AI SDK, LangGraph, ECharts, TanStack Table/Virtual, React Hook Form, Zod, GSAP, Three.js, React Three Fiber, Drei or a crawler framework. They remain candidates or earlier feature-branch findings until present in the actual target branch.

## Additional repositories verified 9 December 2026

- VoiceStudio: https://github.com/VoiceStudio-Labs/VoiceStudio — AGPL-3.0-only; a local-first voice/audio product, not a frontend library.
- HyperFrames: https://github.com/heygen-com/hyperframes — Apache-2.0; HTML/CSS/JS-to-video rendering framework/CLI, Node 22.19+ and FFmpeg.
- Hallmark: https://github.com/Nutlope/hallmark — MIT; AI coding-assistant design skill, not a component runtime.

README, root licence and relevant project manifests were inspected for those three. This is not a full transitive-code, dataset, model, asset or hosted-service audit.

## Verification boundaries

- Public repository identity does not grant permission to reuse data, models, fonts, media or third-party website content.
- Root SPDX metadata is not sufficient for mixed-license monorepos, model weights, image libraries, premium components or hosted services.
- No third-party repository was cloned, installed, executed or copied into AXIVESTRA by this continuation.
- The 400+ wording is not a fixed-size source collection or completion requirement. V7 explicitly removes any minimum target. See `UI_UX_INTELLIGENCE_CATALOG.md` for the historical mixed text extraction and `CREATIVE_CONCEPTS_SOURCE_AUDIT.md` for the ten supplied visual concepts.
- Production deployment and live data-provider configuration must be verified independently from CI.

## Open source and identity gaps

The exact identities/licences that remain ambiguous or blocked are recorded in `MASTER_SOURCE_REGISTER.md`. Names such as Open Hunter, Locus, DataForge, Bricks, Medi Gen AI and the commercial Scout product are not substituted with similarly named products.


## Additional source identity verification — 13 December 2026

Exact GitHub repository metadata, README and LICENSE files were inspected for the following supplied names:

- CompanyScope MCP — Stewyboy1990/companyscope-mcp; MIT, but GitHub marks the repository archived. Status: VERIFIED BUT NOT MAINTAINED.
- SwarmVault — swarmclawai/swarmvault; MIT; local-first LLM wiki/knowledge graph/RAG store. Verified identity only; not an AXIVESTRA runtime dependency.
- Agent Reach — Panniantong/Agent-Reach; MIT; CLI for agent search/read across internet platforms.
- AnyCrawl — any4ai/AnyCrawl; MIT; Node/TypeScript crawling and SERP extraction.
- GeoLeadScraper — ozhehkovski/geoleadscraper; MIT; Chrome extension for public business-listing extraction. Platform terms, privacy and scraping authorization remain separate gates.
- Awesome GTM — loootai/awesome-gtm; MIT reference collection.
- Awesome AI Lead Generation — Supersynergy/awesome-ai-lead-generation; CC0-1.0 reference collection.
- prompts.chat — f/prompts.chat; source code is MIT and prompt content is CC0-1.0 under the repository's dual-license notice.

Ambiguous exact-name entries remain unresolved rather than being silently assigned: OpenGTM has at least two materially different projects; OpenEnrich has multiple candidates; Open Hunter has two separate implementations; DataForge and Locus remain generic/ambiguous names. Candidate links and reasons are recorded in MASTER_SOURCE_REGISTER.md. Open Prompt Gallery, Awesome Real Estate APIs and World Company Database have plausible but not exact-scope matches and remain NEEDS IDENTIFICATION.

No repositories were installed or integrated in this source-verification pass. Source identity, licence, maintenance, compatibility, data rights and production suitability are separate decisions.


Additional exact source identities verified in this pass:

- OpenComps — property-hackers/open-comps; MIT; PostgreSQL property-record and comparable-sales schema. Identity and repository licence verified; no database adoption or data migration.
- House Prices Global — datasets/house-prices-global; residential property price series sourced from the Bank for International Settlements for approximately 60 countries. Repository identity and README verified; underlying dataset terms still require review.
- OpenAVMKit — larsiusprime/openavmkit; Python mass-appraisal/AVM toolkit. Repository identity verified, but the LICENSE describes dual AGPL-3.0/commercial licensing; status is NEEDS LICENSE REVIEW.
- Global Property Price Data, Indian Banking Dashboard, BankPulse and Locus remain NEEDS IDENTIFICATION because multiple candidates or scope mismatches were found. Candidate URLs and the reason for non-selection are recorded in MASTER_SOURCE_REGISTER.md.
