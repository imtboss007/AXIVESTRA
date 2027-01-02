# AXIVESTRA — Master Source Register

**Snapshot:** 9 December 2026  
**Scope:** every source named in the Universal UI / UX / VFX / Creative Engineering prompt, deduplicated while retaining category relationships.  
**Method:** exact GitHub REST repository metadata lookups for the direct URLs and selected canonical search results; exact-name repository search for ambiguous entries. Root SPDX data is a starting point only; subdirectories, copied assets, model licences, commercial terms, dataset rights, hosted-service pricing and redistribution rights may differ.

## Status vocabulary

- **VERIFIED** — exact repository identity exists at the linked location; this is not proof every capability or file was inspected.
- **VERIFIED COMMERCIAL SERVICE** — a provider/product rather than a reusable open-source repo.
- **VERIFIED REFERENCE COLLECTION** — an index, skill pack or prompt/source collection, not a runtime library.
- **NEEDS COMPATIBILITY TEST** — identity and broad purpose are sufficiently clear; no AXIVESTRA integration is approved.
- **NEEDS LICENSE REVIEW** — root licence is missing, NOASSERTION, dual/mixed or supplementary terms exist.
- **DUPLICATE CAPABILITY** — overlaps existing AXIVESTRA capability; retain the existing implementation unless a measured gap justifies replacement.
- **INCOMPATIBLE / DEFER** — a separate OS, backend, architecture, licence or operating model makes direct embedding inappropriate.
- **NOT FOUND** — exact supplied repository path did not resolve through GitHub API at audit time.
- **NEEDS IDENTIFICATION** — name is ambiguous or no authoritative source was reliably distinguished.
- **NOT INVESTIGATED** — no meaningful inspection was completed; this remains an explicit gap.

## A. Virtualization, operating systems and device testing

| Source | Canonical source / root licence observed | Status | AXIVESTRA disposition |
|---|---|---|---|
| Veyra | [Artleboss2/Veyra](https://github.com/Artleboss2/Veyra) · MIT | VERIFIED | Not a browser/mobile viewport test substitute; host/guest prerequisites require capability review |
| EmberbirdOS | [BangerSoul/EmberbirdOS](https://github.com/BangerSoul/EmberbirdOS) · Apache-2.0 | VERIFIED | Separate OS project; no app dependency |
| Vectras VM | [xoureldeen/Vectras-VM-Android](https://github.com/xoureldeen/Vectras-VM-Android) · GPL-2.0 | VERIFIED | Android-hosted VM product; not suitable as a CI replacement without host/device validation |
| QubeVM | [rhn-1k/QubeVM](https://github.com/rhn-1k/QubeVM) · GPL-3.0 | VERIFIED | Separate VM environment; capability and platform constraints need test |
| VirtualBox | [VirtualBox/virtualbox](https://github.com/VirtualBox/virtualbox) · GPL-3.0 repository metadata | VERIFIED | Guest OS testing only on compatible host; Extension Pack has separate licensing |
| QEMU | [qemu/qemu](https://github.com/qemu/qemu) · NOASSERTION / multi-licence tree | NEEDS LICENSE REVIEW | Powerful host/guest virtualisation; inspect package/file licences and host availability |
| Android Emulator Container Scripts | [google/android-emulator-container-scripts](https://github.com/google/android-emulator-container-scripts) · Apache-2.0 | VERIFIED | Suitable Linux CI container workflows where runner/KVM support exists |
| Waydroid | [waydroid/waydroid](https://github.com/waydroid/waydroid) · GPL-3.0 | VERIFIED | Linux-hosted Android; requires compatible Linux host/kernel/container features |
| Bliss OS | [BlissRoms-x86/BlissOS](https://github.com/BlissRoms-x86/BlissOS) | NOT FOUND at exact path | Confirm official moved repository/source before use |
| Android-x86 | [android-x86/android-x86](https://github.com/android-x86/android-x86) | NOT FOUND at exact path | Confirm official repository location before use |

## B. AI coding agents and engineering workflows

| Source | Canonical source / root licence observed | Status | AXIVESTRA disposition |
|---|---|---|---|
| Unslop | [heydamir/unslop](https://github.com/heydamir/unslop) · CC BY 4.0 (prior project screening) | VERIFIED REFERENCE COLLECTION | Development/design review aid; attribution required; not a runtime dependency |
| gstack | [garrytan/gstack](https://github.com/garrytan/gstack) · MIT (prior project screening) | VERIFIED REFERENCE COLLECTION | Developer workflow only; setup/runtime prerequisites remain external to app |
| Ruflo | [ruvnet/ruflo](https://github.com/ruvnet/ruflo) · MIT | VERIFIED | Heavy agent/orchestration tool; AXIVESTRA must keep agent execution behind server controls |
| OpenHands | [OpenHands/OpenHands](https://github.com/OpenHands/OpenHands) · MIT | VERIFIED | Autonomous coding agent product, not UI runtime library |
| LangGraph | [langchain-ai/langgraph](https://github.com/langchain-ai/langgraph) · MIT | VERIFIED | Agent workflow orchestration; no server agent runtime added in this UI slice |
| Nx | [nrwl/nx](https://github.com/nrwl/nx) · MIT | VERIFIED | Monorepo build system; current AXIVESTRA is a single Vite app and does not need migration yet |
| Vercel Agent Skills | [vercel-labs/agent-skills](https://github.com/vercel-labs/agent-skills) · no root SPDX metadata | NEEDS LICENSE REVIEW | Skill collection; review each skill and its terms before copying |
| VoltAgent / awesome-design-md | [VoltAgent/awesome-design-md](https://github.com/VoltAgent/awesome-design-md) · MIT | VERIFIED REFERENCE COLLECTION | Design knowledge/reference, not a component runtime |
| Impeccable | [pbakaus/impeccable](https://github.com/pbakaus/impeccable) · Apache-2.0 | VERIFIED REFERENCE COLLECTION | Design workflow skill; selective developer-time use |
| Taste Skill | [Leonxlnx/taste-skill](https://github.com/Leonxlnx/taste-skill) · MIT | VERIFIED REFERENCE COLLECTION | Design workflow skill; inspect prompt content before local adoption |
| UI UX Pro Max | [nextlevelbuilder/ui-ux-pro-max-skill](https://github.com/nextlevelbuilder/ui-ux-pro-max-skill) · MIT | VERIFIED REFERENCE COLLECTION | Design skill; not a UI framework |
| UI Skills | No authoritative single repository identified | NEEDS IDENTIFICATION | Multiple unrelated projects use this phrase |
| Emil Kowalski Skills | [emilkowalski/skills](https://github.com/emilkowalski/skills) · MIT | VERIFIED REFERENCE COLLECTION | Motion/frontend engineering reference; no app runtime dependency |
| Hallmark | [Nutlope/hallmark](https://github.com/Nutlope/hallmark) · MIT | VERIFIED REFERENCE COLLECTION | Hallmark v2.0.0 is a design skill for AI coding assistants, not an application UI library. It provides material/theme direction, project pre-flight and rendered browser sloplint review. See Section L for compatibility and external-service gates. |
| Anthropic Skills | [anthropics/skills](https://github.com/anthropics/skills) · no root SPDX metadata | NEEDS LICENSE REVIEW | Inspect individual skill content and distribution terms before copying |

## C. UI libraries, design systems and component collections

| Source | Canonical source / root licence observed | Status | AXIVESTRA disposition |
|---|---|---|---|
| Unlumen UI | Official source not confirmed from supplied name | NEEDS IDENTIFICATION | Confirm product URL and item-level licences |
| Magic UI | [magicuidesign/magicui](https://github.com/magicuidesign/magicui) · MIT | VERIFIED | Select components only; no wholesale theme replacement |
| SmoothUI | [educlopez/smoothui](https://github.com/educlopez/smoothui) · MIT | VERIFIED | Select component review; compare against current component system |
| Generative UI | [vercel-labs/json-render](https://github.com/vercel-labs/json-render) · Apache-2.0 | VERIFIED | Controlled JSON component rendering is relevant; arbitrary code/HTML execution remains prohibited |
| Skiper UI | [nischayhq/skiper-ui](https://github.com/nischayhq/skiper-ui) · no root licence metadata | NEEDS LICENSE REVIEW | Do not copy until licence and component dependencies are confirmed |
| Animmaster Lib | [manaogabs/animmaster-library](https://github.com/manaogabs/animmaster-library) · no root licence metadata | NEEDS LICENSE REVIEW | No reuse until terms are supplied |
| ThreeUI | [MengTo/threeui](https://github.com/MengTo/threeui) · MIT | VERIFIED | Three.js UI reference; no 3D runtime added in this phase |
| React Bits | [DavidHDev/react-bits](https://github.com/DavidHDev/react-bits) · NOASSERTION | NEEDS LICENSE REVIEW | Confirm source-level licence and attribution for each copied component |
| Cult UI | [nolly-studio/cult-ui](https://github.com/nolly-studio/cult-ui) · MIT | VERIFIED | Selective compatible component review only |
| Origin UI | [shadcn/originui](https://github.com/shadcn/originui) · MIT | NEEDS COMPATIBILITY TEST | Search identifies candidate; verify it is the intended Origin UI source before adoption |
| Aceternity UI | Exact repo path [aceternity/ui](https://github.com/aceternity/ui) did not resolve | NOT FOUND at exact path | Verify official current repository from vendor/site before copying |
| Motion Primitives | [ibelick/motion-primitives](https://github.com/ibelick/motion-primitives) · MIT | VERIFIED | Potential motion primitives; inspect React peer requirements and accessibility |
| shadcn/ui | [shadcn-ui/ui](https://github.com/shadcn-ui/ui) · MIT | VERIFIED | Copy-and-own components, not a runtime package; avoid introducing parallel design system |
| Radix UI | [radix-ui/primitives](https://github.com/radix-ui/primitives) · MIT | VERIFIED | Accessibility primitives; adopt only where current native controls are insufficient |
| Mantine | [mantinedev/mantine](https://github.com/mantinedev/mantine) · MIT | VERIFIED | Full component ecosystem; duplicate to existing styles, defer wholesale adoption |
| DaisyUI | [saadeghi/daisyui](https://github.com/saadeghi/daisyui) · MIT | VERIFIED | Tailwind-oriented; current app is not based on Tailwind, so direct adoption is incompatible without build changes |
| Animate UI | [animate-ui/animate-ui](https://github.com/animate-ui/animate-ui) · no root licence metadata | NEEDS LICENSE REVIEW | Verify package paths, peer dependencies and terms |
| CopilotKit | [CopilotKit/CopilotKit](https://github.com/CopilotKit/CopilotKit) · MIT | VERIFIED | AI UI integration toolkit; no provider/runtime configured in this slice |
| VoltAgent / awesome-design-md | Same as section B | DUPLICATE CAPABILITY | Single reference entry retained |

## D. AI-native interfaces, streaming UI and agent protocols

| Source | Canonical source / root licence observed | Status | AXIVESTRA disposition |
|---|---|---|---|
| CopilotKit | See section C | DUPLICATE CAPABILITY | Same source |
| A2UI | [google/A2UI](https://github.com/google/A2UI) · no root SPDX metadata | NEEDS LICENSE REVIEW | Confirm specification/protocol maturity and per-file terms before implementation |
| Vercel AI SDK | [vercel/ai](https://github.com/vercel/ai) · NOASSERTION at repository root | NEEDS LICENSE REVIEW | Review package and provider terms before adding |
| AG-UI | [ag-ui-protocol/ag-ui](https://github.com/ag-ui-protocol/ag-ui) · MIT | VERIFIED | Already an architectural reference; protocol availability does not mean a deployed agent gateway exists |
| LangGraph | See section B | DUPLICATE CAPABILITY | Same source |
| OpenHands | See section B | DUPLICATE CAPABILITY | Coding agent, not runtime UI |
| Ruflo | See section B | DUPLICATE CAPABILITY | Agent orchestration |
| Generative UI | See section C | DUPLICATE CAPABILITY | Same source |
| SwarmVault | [swarmclawai/swarmvault](https://github.com/swarmclawai/swarmvault) · MIT · local-first LLM wiki, knowledge graph and RAG store; Node >=24 | VERIFIED | Exact repo and README/LICENSE inspected; developer-side tool, not an AXIVESTRA runtime dependency. |
| AnythingLLM | [Mintplex-Labs/anything-llm](https://github.com/Mintplex-Labs/anything-llm) · MIT | VERIFIED | Separate self-hosted knowledge app; not embedded |
| Khoj | [khoj-ai/khoj](https://github.com/khoj-ai/khoj) · AGPL-3.0 | VERIFIED | Separate AGPL service; legal review before SaaS integration |
| AFFiNE | [toeverything/AFFiNE](https://github.com/toeverything/AFFiNE) · NOASSERTION | NEEDS LICENSE REVIEW | Mixed code/service licensing review required |
| AppFlowy | [AppFlowy-IO/AppFlowy](https://github.com/AppFlowy-IO/AppFlowy) · AGPL-3.0 | VERIFIED | Separate application; not embedded into closed app without legal decision |

## E. Frontend architecture, state, data and testing

| Source | Canonical source / root licence observed | Status | AXIVESTRA disposition |
|---|---|---|---|
| React Flow / xyflow | [xyflow/xyflow](https://github.com/xyflow/xyflow) · MIT | VERIFIED | Existing graph capability is already implemented in AXIVESTRA; avoid duplicate graph renderer |
| React Three Fiber | [pmndrs/react-three-fiber](https://github.com/pmndrs/react-three-fiber) · MIT | VERIFIED | Not installed; defer until a real 3D use case requires it |
| React Three Drei | [pmndrs/drei](https://github.com/pmndrs/drei) · MIT | VERIFIED | Depends on R3F/Three.js; not installed |
| GSAP | [greensock/GSAP](https://github.com/greensock/GSAP) · no GitHub root licence metadata | NEEDS LICENSE REVIEW | Verify current commercial licence and package terms before adoption |
| React Hook Form | [react-hook-form/react-hook-form](https://github.com/react-hook-form/react-hook-form) · MIT | VERIFIED | Already screened in prior AXIVESTRA project inventory; do not add if equivalent current forms suffice |
| Zod | [colinhacks/zod](https://github.com/colinhacks/zod) · MIT | VERIFIED | Existing project validation pattern; retain |
| React Grid Layout | [react-grid-layout/react-grid-layout](https://github.com/react-grid-layout/react-grid-layout) · MIT | VERIFIED | Optional dashboard grid; no requirement to add to current fixed workspace layout |
| TanStack Table | [TanStack/table](https://github.com/TanStack/table) · MIT | VERIFIED | In the project inventory; do not add a second table framework without code proof of need |
| TanStack Virtual | [TanStack/virtual](https://github.com/TanStack/virtual) · MIT | VERIFIED | Same; preserve current list/table behaviours |
| Apache ECharts | [apache/echarts](https://github.com/apache/echarts) · Apache-2.0 | VERIFIED | Existing charting direction; preserve current charts |
| Supabase | [supabase/supabase](https://github.com/supabase/supabase) · Apache-2.0 | VERIFIED | Current auth/database path; preserve until a reviewed backend migration is approved |
| Dexie.js | [dexie/Dexie.js](https://github.com/dexie/Dexie.js) · Apache-2.0 | VERIFIED | Current local IndexedDB storage; retain |
| PowerSync | [powersync-ja/powersync](https://github.com/powersync-ja/powersync) did not resolve at exact path | NOT FOUND at exact path | Confirm canonical source and avoid a second sync engine |
| Temporal | [temporalio/temporal](https://github.com/temporalio/temporal) · MIT | VERIFIED | Server workflow platform; operational overhead; not needed for client UI |
| Playwright | [microsoft/playwright](https://github.com/microsoft/playwright) · Apache-2.0 | VERIFIED | Existing CI browser testing; retain |
| Vitest | [vitest-dev/vitest](https://github.com/vitest-dev/vitest) · MIT | VERIFIED | Current AXIVESTRA convention uses Node tests; evaluate only where component-level unit tests are required |
| Renovate | [renovatebot/renovate](https://github.com/renovatebot/renovate) · AGPL-3.0 | VERIFIED | Hosted Renovate service/hosting model needs licence review; repository licence is not MIT |
| Spectral | [stoplightio/spectral](https://github.com/stoplightio/spectral) · Apache-2.0 | VERIFIED | Useful if/when OpenAPI specs are added |
| Backstage | [backstage/backstage](https://github.com/backstage/backstage) · Apache-2.0 | VERIFIED | Developer portal, not end-user product UI; defer |
| Turborepo | [vercel/turborepo](https://github.com/vercel/turborepo) · MIT | VERIFIED | Build system; current project is not a monorepo |
| Rushstack | [microsoft/rushstack](https://github.com/microsoft/rushstack) · NOASSERTION | NEEDS LICENSE REVIEW | Monorepo tooling; per-package licences required |

## F. Web crawling, browser automation and search

| Source | Canonical source / root licence observed | Status | AXIVESTRA disposition |
|---|---|---|---|
| Crawl4AI | [unclecode/crawl4ai](https://github.com/unclecode/crawl4ai) · Apache-2.0 | VERIFIED | Python crawler stack; do not duplicate existing TS fetch worker without measured need |
| Scrapling | [D4Vinci/Scrapling](https://github.com/D4Vinci/Scrapling) · BSD-3-Clause | VERIFIED | Python extraction/fetch candidate; requires anti-bot/ToS/source-rights review |
| ScrapeGraphAI | [ScrapeGraphAI/Scrapegraph-ai](https://github.com/ScrapeGraphAI/Scrapegraph-ai) · MIT | VERIFIED | Model-based extraction, not deterministic source of truth; isolated test only |
| Browser Use | [browser-use/browser-use](https://github.com/browser-use/browser-use) · MIT | VERIFIED | Browser agent; not permitted to bypass source/consent controls |
| Crawlee | [apify/crawlee](https://github.com/apify/crawlee) · Apache-2.0 | VERIFIED | Existing selected TypeScript crawler foundation in project inventory |
| Scrapy | [scrapy/scrapy](https://github.com/scrapy/scrapy) · BSD-3-Clause | VERIFIED | Python crawler alternative; overlaps existing Crawlee |
| Playwright | See section E | DUPLICATE CAPABILITY | Already present in CI |
| Apify | Hosted service; separate from Crawlee | VERIFIED COMMERCIAL SERVICE | Paid compute/actors/proxies not allowed under zero-spend baseline |
| SearXNG | [searxng/searxng](https://github.com/searxng/searxng) · AGPL-3.0 | VERIFIED | Separate AGPL service; upstream search engine terms remain applicable |
| OpenSERP | [karust/openserp](https://github.com/karust/openserp) · MIT | VERIFIED | Search results are leads, not permission to fetch |
| AnyCrawl | [any4ai/AnyCrawl](https://github.com/any4ai/AnyCrawl) · MIT · Node.js/TypeScript crawler and structured SERP extraction | VERIFIED | Exact repo, README and LICENSE inspected; evaluate source-site terms and scraping authorization before use. |
| Agent Reach | [Panniantong/Agent-Reach](https://github.com/Panniantong/Agent-Reach) · MIT · CLI for agent search/read across internet platforms | VERIFIED | Exact repo, README and LICENSE inspected; platform ToS and data rights remain separate. |

## G. Lead generation, enrichment and GTM intelligence

| Source | Canonical source / root licence observed | Status | AXIVESTRA disposition |
|---|---|---|---|
| CompanyScope MCP | [Stewyboy1990/companyscope-mcp](https://github.com/Stewyboy1990/companyscope-mcp) · MIT · company intelligence MCP server | VERIFIED BUT NOT MAINTAINED | Exact repo, README and LICENSE inspected; GitHub reports archived=true. Do not select as a maintained integration without a fork/maintenance plan. |
| OpenGTM | Multiple projects: [debpalash/OpenGTM](https://github.com/debpalash/OpenGTM) (self-hosted GTM workspace, AGPL-3.0) and [NadavShanun-design/opengtm](https://github.com/NadavShanun-design/opengtm) (GTM agent skills) | NEEDS IDENTIFICATION | Two materially different exact-name projects found; user-supplied intended source is not distinguishable. |
| OpenProspector | [clawnify/OpenProspector](https://github.com/clawnify/OpenProspector) · MIT | VERIFIED | Selectively reuse adapter/waterfall ideas; not wholesale app integration |
| OpenEnrich | Multiple candidates: [brightdata/open-enrich](https://github.com/brightdata/open-enrich) and [openenrich/openenrich](https://github.com/openenrich/openenrich) | NEEDS IDENTIFICATION | Two distinct projects found; inspect exact intended source and current licence/hosted-data terms before selection. |
| OpenOutreach | [eracle/OpenOutreach](https://github.com/eracle/OpenOutreach) · Apache-2.0 | VERIFIED | Code licence does not grant access to third-party lead data or paid provider entitlements |
| Open Hunter | Multiple candidates: [harunaOseni/open-hunter](https://github.com/harunaOseni/open-hunter) and [Sebastianrodaaa/open-hunter](https://github.com/Sebastianrodaaa/open-hunter) | NEEDS IDENTIFICATION | Two distinct Hunter.io-style projects found; user-supplied intended source is not distinguishable. |
| Company Contact Scraper | No reusable exact source confirmed | NEEDS IDENTIFICATION | Prior project audit flags no verified reusable licence |
| Radial Lead Scraper | No exact source confirmed | NEEDS IDENTIFICATION | No integration |
| BlitzProspector | No exact source confirmed | NEEDS IDENTIFICATION | No integration |
| Scout — varun-io-eng/Scout | [varun-io-eng/Scout](https://github.com/varun-io-eng/Scout) · no root licence metadata | NEEDS LICENSE REVIEW | Repository exists; no reuse until licence and commercial rights are clear |
| GeoLeadScraper | [ozhehkovski/geoleadscraper](https://github.com/ozhehkovski/geoleadscraper) · MIT · Chrome extension for public business listings from Google Maps/Yandex/2GIS | VERIFIED | Exact repo, README and LICENSE inspected; scraping permission, platform ToS and privacy obligations require review. Not integrated. |
| DataForge | Candidate: [Nuclear-Marmalade/dataforge](https://github.com/Nuclear-Marmalade/dataforge) · MIT · local business enrichment engine | NEEDS IDENTIFICATION | Exact-name candidate found, but DataForge is generic and other products/repos exist; confirm intended source before promoting. |
| KeeLead | [Atum246/keelead](https://github.com/Atum246/keelead) · MIT | VERIFIED | Last pushed 28 April 2026 in metadata; source-by-source rights review is mandatory |
| Leadgen | Generic name; multiple unrelated matches | NEEDS IDENTIFICATION | Do not guess |
| OpenBower | No authoritative source confirmed | NEEDS IDENTIFICATION | No integration |
| Bricks | Product name ambiguous | NEEDS IDENTIFICATION | Confirm provider/source |
| Apollo | Commercial B2B data/API provider | VERIFIED COMMERCIAL SERVICE | Official contract/API scope only; do not scrape; paid credits not authorised |
| Reacher / check-if-email-exists | [reacherhq/check-if-email-exists](https://github.com/reacherhq/check-if-email-exists) · MIT | VERIFIED | Technical validation only; not proof of identity, consent or permission to contact |
| OpenComps | [property-hackers/open-comps](https://github.com/property-hackers/open-comps) · MIT · PostgreSQL schema/database for parcels, ownership, assessments, taxes, debt and market comps | VERIFIED | Exact repo, README and LICENSE inspected. Database schema only; no AXIVESTRA integration or data migration approved. |
| Awesome GTM | [loootai/awesome-gtm](https://github.com/loootai/awesome-gtm) · MIT · curated GTM engineering repository/resource list | VERIFIED REFERENCE COLLECTION | Exact repo, README and LICENSE inspected; each linked tool keeps its own licence and terms. |
| Awesome AI Lead Generation | [Supersynergy/awesome-ai-lead-generation](https://github.com/Supersynergy/awesome-ai-lead-generation) · CC0-1.0 · curated AI lead generation resource list | VERIFIED REFERENCE COLLECTION | Exact repo, README and LICENSE inspected; linked tools/data keep their own terms. |
| Treg | [superdesigndev/treg](https://github.com/superdesigndev/treg) · NOASSERTION in GitHub metadata; prior reviewed terms describe Apache-2.0 plus additional terms | NEEDS LICENSE REVIEW | Self-host/embedding restrictions and credential-security review apply |

## H. Geospatial and mapping

| Source | Canonical source / root licence observed | Status | AXIVESTRA disposition |
|---|---|---|---|
| Pelias | [pelias/pelias](https://github.com/pelias/pelias) · MIT | VERIFIED | Multi-service geocoder; operationally heavy for current needs |
| Photon | [komoot/photon](https://github.com/komoot/photon) · Apache-2.0 | VERIFIED | Potential geocoder; OpenStreetMap attribution/data obligations remain |
| Overpass API | [drolbr/Overpass-API](https://github.com/drolbr/Overpass-API) · AGPL-3.0 | VERIFIED | Public API quotas/usage terms and ODbL attribution require review |
| OSMnx | [gboeing/osmnx](https://github.com/gboeing/osmnx) · MIT | VERIFIED | Python network analysis library; no title/ownership evidence |
| Locus | Multiple candidates: [mabdullahb/Locus](https://github.com/mabdullahb/Locus) (business lead extraction), [IvettaDashkova/locus](https://github.com/IvettaDashkova/locus) (geospatial RAG/map tools), [Studnicky/locus](https://github.com/Studnicky/locus) (TypeScript location intelligence) | NEEDS IDENTIFICATION | Three materially different projects found; intended source cannot be inferred from the generic name. |
| OpenStreetMap-related tools | Reference family, not one repo | VERIFIED REFERENCE COLLECTION | Choose exact component only after mapping/data licence review |
| GeoLeadScraper | See section G | DUPLICATE CAPABILITY | Exact identity remains unresolved |

## I. Finance, property, sanctions and business intelligence

| Source | Canonical source / root licence observed | Status | AXIVESTRA disposition |
|---|---|---|---|
| OpenBB | [OpenBB-finance/OpenBB](https://github.com/OpenBB-finance/OpenBB) · no root SPDX metadata | NEEDS LICENSE REVIEW | Finance research tool; data-provider terms/licences separate |
| OpenSanctions | [opensanctions/opensanctions](https://github.com/opensanctions/opensanctions) · MIT code | NEEDS LICENSE REVIEW | Code MIT does not mean all datasets are MIT; dataset commercial rights must be checked separately (CC BY-NC concern in prior audit) |
| Indian Banking Dashboard | Candidate: [patilkiran123/Indian-banking-analysis](https://github.com/patilkiran123/Indian-banking-analysis) · HDFC card KPI analysis/dashboard | NEEDS IDENTIFICATION | Search surfaced multiple unrelated Indian banking dashboards; candidate is not confirmed as the intended source. |
| BankPulse – BFSI Analytics | Candidate: [d-patel01/bankpulse](https://github.com/d-patel01/bankpulse) · US FDIC call-report analytics and Power BI dashboard | NEEDS IDENTIFICATION | Exact-name candidate found, but its US-bank scope may not match the supplied BFSI reference. Confirm intended source. |
| Awesome Real Estate APIs | Candidate: [etewiah/awesome-real-estate](https://github.com/etewiah/awesome-real-estate) · CC0-1.0 · curated real-estate resources (not API-only) | NEEDS IDENTIFICATION | Candidate is broader than the supplied “APIs” label; confirm intended collection. Each API/data provider requires separate terms review. |
| Global Property Price Data | Candidate: [datasets/house-prices-global](https://github.com/datasets/house-prices-global) · BIS residential property price series for ~60 countries | NEEDS IDENTIFICATION | Plausible dataset match, but exact source identity and data licence/freshness requirements need confirmation. |
| House Prices Global | [datasets/house-prices-global](https://github.com/datasets/house-prices-global) · BIS quarterly nominal/real residential price indices for ~60 countries | VERIFIED | Exact dataset repository and README inspected; source data is from BIS. Dataset redistribution/underlying data terms still require review. |
| OpenAVMKit | [larsiusprime/openavmkit](https://github.com/larsiusprime/openavmkit) · Python FOSS mass-appraisal and AVM toolkit; dual AGPL-3.0/commercial licensing stated in LICENSE | NEEDS LICENSE REVIEW | Exact repo and README/LICENSE inspected. Review AGPL/commercial terms and model/data provenance before use. |
| World Company Database | Candidate: [Alessandro114/world-company-database](https://github.com/Alessandro114/world-company-database) · CC-BY-4.0 · curated links to 40+ company registries/datasets | NEEDS IDENTIFICATION | This is a directory of data sources, not itself a company database; confirm intended source and review every underlying dataset licence. |
| OpenComps | See section G | DUPLICATE CAPABILITY | Source unresolved |

## J. Knowledge, research, prompts and observability

| Source | Canonical source / root licence observed | Status | AXIVESTRA disposition |
|---|---|---|---|
| AFFiNE | See section D | DUPLICATE CAPABILITY | Same source |
| AppFlowy | See section D · AGPL-3.0 | DUPLICATE CAPABILITY | Same source; standalone |
| AnythingLLM | See section D · MIT | DUPLICATE CAPABILITY | Standalone app |
| Khoj | See section D · AGPL-3.0 | DUPLICATE CAPABILITY | Standalone app |
| SwarmVault | No exact project identity | NEEDS IDENTIFICATION | Do not store user data in an unknown service |
| Open Prompt Gallery | Candidate: [rudy2steiner/open-prompts](https://github.com/rudy2steiner/open-prompts) · Apache-2.0 · open-source AI image prompt gallery | NEEDS IDENTIFICATION | Name and scope may differ from the supplied “Open Prompt Gallery”; confirm intended source before selection. |
| Langfuse | [langfuse/langfuse](https://github.com/langfuse/langfuse) · NOASSERTION at repository root | NEEDS LICENSE REVIEW | Inspect self-hosting, package and enterprise licence boundaries |
| Promptfoo | [promptfoo/promptfoo](https://github.com/promptfoo/promptfoo) · MIT | VERIFIED | Future model/agent evaluation tool; not a runtime dependency in Phase 21 |
| prompts.chat | [f/prompts.chat](https://github.com/f/prompts.chat) · source code MIT; prompt content CC0-1.0 | VERIFIED REFERENCE COLLECTION | Exact repo, README and dual licence files inspected; user-submitted prompt rights and any third-party assets still require review. |
| YouMind | Commercial knowledge/creation product | VERIFIED COMMERCIAL SERVICE | No core dependency; data handling/terms require separate review |
| PromptHero | Commercial prompt/media service | VERIFIED COMMERCIAL SERVICE | Verify creator and content terms; not an open-source library |
| Medi Gen AI | Ambiguous product name | NEEDS IDENTIFICATION | Exact source required |

## K. Additional explicit repositories and duplicate references

The following explicit URLs repeat sources already registered above; they map to the same single source record, not a second dependency:

| Explicit URL | Register entry | Status |
|---|---|---|
| [nrwl/nx](https://github.com/nrwl/nx) | Section B/E | DUPLICATE CAPABILITY |
| [OpenHands/OpenHands](https://github.com/OpenHands/OpenHands) | Section B | DUPLICATE CAPABILITY |
| [langchain-ai/langgraph](https://github.com/langchain-ai/langgraph) | Section B/D | DUPLICATE CAPABILITY |
| [ag-ui-protocol/ag-ui](https://github.com/ag-ui-protocol/ag-ui) | Section D | DUPLICATE CAPABILITY |
| [supabase/supabase](https://github.com/supabase/supabase) | Section E | DUPLICATE CAPABILITY |
| [dexie/Dexie.js](https://github.com/dexie/Dexie.js) | Section E | DUPLICATE CAPABILITY |
| [powersync-ja/powersync](https://github.com/powersync-ja/powersync) | Section E | NOT FOUND at exact path |
| [xyflow/xyflow](https://github.com/xyflow/xyflow) | Section E | DUPLICATE CAPABILITY |
| [temporalio/temporal](https://github.com/temporalio/temporal) | Section E | DUPLICATE CAPABILITY |
| [microsoft/playwright](https://github.com/microsoft/playwright) | Section E/F | DUPLICATE CAPABILITY |
| [vitest-dev/vitest](https://github.com/vitest-dev/vitest) | Section E | DUPLICATE CAPABILITY |
| [renovatebot/renovate](https://github.com/renovatebot/renovate) | Section E | DUPLICATE CAPABILITY |
| [stoplightio/spectral](https://github.com/stoplightio/spectral) | Section E | DUPLICATE CAPABILITY |
| [backstage/backstage](https://github.com/backstage/backstage) | Section E | DUPLICATE CAPABILITY |
| [vercel/turborepo](https://github.com/vercel/turborepo) | Section E | DUPLICATE CAPABILITY |
| [microsoft/rushstack](https://github.com/microsoft/rushstack) | Section E | DUPLICATE CAPABILITY |

## L. Additional mandatory creative-engineering repositories — verified 9 December 2026

The exact public repositories, root README files, root licence files and relevant project manifests were checked on 9 December 2026. These are capability and licence screens, not full source-code audits. Model, voice, photo, font, generated-output and hosted-service terms may be separate from the root software licence.

| Source | Canonical source / root licence observed | Status | AXIVESTRA disposition |
|---|---|---|---|
| VoiceStudio | [VoiceStudio-Labs/VoiceStudio](https://github.com/VoiceStudio-Labs/VoiceStudio) · AGPL-3.0-only (pyproject.toml) | VERIFIED | Upstream describes a local-first voice studio for voice cloning/design, speech generation, dubbing, transcription and audiobooks. Python >=3.11; its manifest includes a substantial PyTorch/audio/ASR stack. Keep as a separate optional creative tool, not an AXIVESTRA runtime dependency. Do not embed or host modified code in the closed AXIVESTRA service without AGPL/commercial-licence review. Each model/voice/output has separate terms; voice cloning requires the owner's permission. |
| HyperFrames | [heygen-com/hyperframes](https://github.com/heygen-com/hyperframes) · Apache-2.0 (root LICENSE; CLI package also declares Apache-2.0) | VERIFIED | Upstream describes an HTML/CSS/JavaScript/media rendering framework for deterministic MP4 output, suitable for product demos, explainers, feature videos and PR walkthroughs. README requires Node.js >=22.19 and FFmpeg; the repository is a Bun workspace. Candidate for a separate, opt-in, preferably local video-production pipeline. Do not add its monorepo or hosted/cloud rendering to the AXIVESTRA app; hosted models, credits and provider terms need separate approval. |
| Hallmark | [Nutlope/hallmark](https://github.com/Nutlope/hallmark) · MIT (LICENSE; package v2.0.0) | VERIFIED REFERENCE COLLECTION | A design skill for Claude Code, Codex, Cursor and OpenCode, with 50 theme/material references, project pre-flight, responsive browser sloplint and redesign/audit workflows. Node.js >=18; rendered browser checks require Puppeteer/Chrome. The skill is powered by Together AI; any API use, costs or project-data transfer needs separate approval. Use selectively as a developer-time audit on new or explicitly selected screens; its own instructions say not to apply it to an existing design unless Hallmark is explicitly requested. Preserve AXIVESTRA's existing design tokens and product language rather than imposing all Hallmark rules. |

### Integration decision and limitations

- These three sources are now identified in the register; this is not a claim that they have been installed, cloned, executed, integrated or deployed.
- VoiceStudio's AGPL scope and individual model/voice/output licences must be assessed separately before any proprietary distribution or hosted use.
- HyperFrames is an adjacent media-production capability, not a core asset-intelligence workflow. Prefer a bounded sidecar project only when a real video deliverable is required.
- Hallmark is a developer workflow/reference collection, not a React component package. Run it only within the scope permitted by its own instructions and with approved external-service settings.
- No new npm/Python dependency, model, API credential, external provider or paid service was added as part of this register update.

## M. Recovered full source inventory baseline — 9 December 2026

The original `AXIVESTRA_Technology_Repository_Audit.xlsx` was recovered from the project Library and its four tabs were read in full. Its 21 November 2026 executive summary records:

- 104 repository/tool candidates.
- 7 commercial/service products.
- 111 total supplied unique entries.
- 9 retained existing-stack dependencies at the time of that audit.

The attached 9 December master prompt refers to an approximate 123-repository inventory. No distinct 123-row register or 400+ visual-technique catalogue was present among the recovered AXIVESTRA source files for this pass. The 111-entry workbook is the concrete baseline; the current prompt adds two net-new repository candidates not already counted there (VoiceStudio and HyperFrames; Hallmark was already present). Therefore the recoverable inventory currently has **106 repository/tool candidates plus 7 service products = 113 entries**. The difference from the approximate 123-repository reference remains **17 repository/tool entries to recover or identify**; it must not be filled with guessed repositories.

The workbook's 9 "already integrated" entries describe the 21 November feature-branch baseline, not necessarily the present `main` manifest. Current compatibility decisions are recalculated in `TECHNOLOGY_COMPATIBILITY_MATRIX.md`; the current `main` package manifest is authoritative for installed dependencies.

The workbook also identifies material restrictions that remain in force: React Bits' Commons Clause; OpenSanctions code/data licence separation; additional Treg hosted/embedded restrictions; AGPL review for OpenGTM, OpenEnrich, SearXNG, AppFlowy, Khoj and OpenAVMKit; and unresolved identity/licence for Open Hunter, Locus, DataForge, Bricks, Medi Gen AI and the separate Scout product.

**Preservation rule:** keep all original rows and decisions in the source register. Do not silently replace this audit with a shorter convenience list. Exact-source failures and ambiguity remain visible as unresolved work.

## Current integration decision

Phase 21 selected the native React/CSS/Canvas2D path already compatible with AXIVESTRA. It introduces no third-party runtime dependencies. The existence of the repositories above does not authorise cloning, copying, installing, deploying, scraping, using their datasets or activating a hosted provider. Only sources with an exact identity, appropriate licence/terms, compatibility tests and an approved use case may move from the register into an implementation PR.

**Audit limit:** the repository existence/root licence metadata was checked for the canonical entries noted above. This is not a full code audit of every project, package, nested directory, model, dataset, hosted service, or third-party website. All rows marked NEEDS IDENTIFICATION, NEEDS LICENSE REVIEW or NOT FOUND remain open work.
 

## N. Free browser automation alternatives — 9 December 2026

This is a **supplemental tooling comparison**, not a replacement for the historical 123-source inventory and not a way to count missing original sources as recovered. The original-source reconciliation remains 106 repository/tool candidates + 7 service products; the 17 originally referenced source entries remain unidentified.

| Source | Canonical repository | Verified licence | Evidence-based scope | AXIVESTRA decision |
|---|---|---|---|---|
| Playwright | [microsoft/playwright](https://github.com/microsoft/playwright) | Apache-2.0 | Existing project browser-test dependency; drives Chromium, Firefox and WebKit from one automation API. | RETAIN; use for deterministic browser acceptance and CI. |
| Browser Use | [browser-use/browser-use](https://github.com/browser-use/browser-use) | MIT | Python browser agent using a persistent REPL and Chrome DevTools Protocol; README describes local LLM or hosted model/browser paths. | USER-SUPPLIED SOURCE; optional local agent tool. Cloud service is not required for local use but compute/model costs remain external. |
| OpenHands | [OpenHands/OpenHands](https://github.com/OpenHands/OpenHands) | MIT | Self-hosted coding-agent/control centre with local, Docker, VM or cloud backends and automation support. | USER-SUPPLIED SOURCE; developer tooling, not AXIVESTRA app runtime. |
| Playwright MCP | [microsoft/playwright-mcp](https://github.com/microsoft/playwright-mcp) | Apache-2.0 | MCP server exposes browser automation via structured accessibility snapshots; requires an MCP client/agent to decide actions. | SUPPLEMENTAL; optional agent bridge; no need for the AXIVESTRA test suite. |
| agent-browser | [vercel-labs/agent-browser](https://github.com/vercel-labs/agent-browser) | Apache-2.0 | Rust CLI and MCP server; persistent browser daemon, accessibility-tree snapshots and ref-based actions. | SUPPLEMENTAL; strongest lean CLI option for coding-agent web tasks; local browser path avoids hosted browser subscription. |
| Steel Browser | [steel-dev/steel-browser](https://github.com/steel-dev/steel-browser) | Apache-2.0 | Self-hosted browser API with session/cookie/local-storage persistence and Playwright/Puppeteer/Selenium connection; commands API is experimental. | SUPPLEMENTAL; defer until multi-session browser infrastructure is a real requirement. Secure ports 3000/9223; upstream README says defaults have no authentication. |
| Stagehand | [browserbase/stagehand](https://github.com/browserbase/stagehand) | MIT | Playwright-based act/observe/extract SDK; local browser support plus optional hosted Browserbase MCP. | SUPPLEMENTAL; evaluate only when natural-language actions add value; model inference still needs a local model or configured provider. |
| Skyvern | [skyvern-ai/skyvern](https://github.com/skyvern-ai/skyvern) | AGPL-3.0 | Self-hostable browser workflow automation using page structure and vision/LLM workflow techniques. | SUPPLEMENTAL; technically capable but operationally heavy and copyleft-sensitive; keep separate pending legal review. |

### Selection

For this repository's Windows/Android release and browser QA, the preferred stack is **GitHub Actions + existing Playwright**. For future AI-driven web interaction, use the user's existing Browser Use/OpenHands sources first, or the Apache-2.0 agent-browser / Playwright MCP local toolchain. Steel is infrastructure, not an agent; Stagehand and Skyvern introduce model and/or operational dependencies.

No paid hosted browser, proxy or AI inference service was enabled. This supplement does not alter the unresolved 17 original-source gap.


## O. Supplemental GitHub source candidates — 12 December 2026

This section adds **17 independently verified GitHub repository candidates** that were not in the earlier source register. Repository identity, non-archived status and GitHub root licence metadata were checked on 12 December 2026. These are additional candidates selected to strengthen 3D, interaction, visualisation, component QA, API testing and accessibility. They are **not asserted to be the exact names of the 17 entries missing from the supplied original source list**; those original names remain unidentified until the original list or workbook is available. The previous baseline was 106 repository/tool candidates plus seven commercial/service products. Adding these 17 supplemental candidates brings the expanded register to 123 repository/tool candidates, while the seven service products remain separately classified.

| Source | Canonical repository | GitHub root licence metadata | Scope reviewed | AXIVESTRA disposition |
|---|---|---|---|---|
| Three.js | [mrdoob/three.js](https://github.com/mrdoob/three.js) | MIT | JavaScript 3D library; use only for a real spatial or asset-inspection workflow. | SUPPLEMENTAL CANDIDATE — confirm file-level terms, fit, accessibility and mobile performance before reuse. |
| Auto Animate | [formkit/auto-animate](https://github.com/formkit/auto-animate) | MIT | Zero-config DOM animation; compare with the existing CSS and FLIP implementation before use. | SUPPLEMENTAL CANDIDATE — confirm file-level terms, fit, accessibility and mobile performance before reuse. |
| dnd-kit | [clauderic/dnd-kit](https://github.com/clauderic/dnd-kit) | MIT | Drag-and-drop toolkit; candidate for reorderable boards with keyboard and touch acceptance. | SUPPLEMENTAL CANDIDATE — confirm file-level terms, fit, accessibility and mobile performance before reuse. |
| Nivo | [plouc/nivo](https://github.com/plouc/nivo) | MIT | React data visualisation; compare with the existing dashboard charts before adding a package. | SUPPLEMENTAL CANDIDATE — confirm file-level terms, fit, accessibility and mobile performance before reuse. |
| visx | [airbnb/visx](https://github.com/airbnb/visx) | MIT | Low-level React visualisation components; reference for custom chart patterns. | SUPPLEMENTAL CANDIDATE — confirm file-level terms, fit, accessibility and mobile performance before reuse. |
| Storybook | [storybookjs/storybook](https://github.com/storybookjs/storybook) | MIT | Isolated component workshop and visual documentation; developer QA only. | SUPPLEMENTAL CANDIDATE — confirm file-level terms, fit, accessibility and mobile performance before reuse. |
| React Testing Library | [testing-library/react-testing-library](https://github.com/testing-library/react-testing-library) | MIT | User-centric React component test utilities; use only where existing tests leave a gap. | SUPPLEMENTAL CANDIDATE — confirm file-level terms, fit, accessibility and mobile performance before reuse. |
| Mock Service Worker | [mswjs/msw](https://github.com/mswjs/msw) | MIT | API mocking for deterministic cloud-sync and invitation-flow tests. | SUPPLEMENTAL CANDIDATE — confirm file-level terms, fit, accessibility and mobile performance before reuse. |
| axe-core | [dequelabs/axe-core](https://github.com/dequelabs/axe-core) | MPL-2.0 | Automated accessibility engine; retain manual keyboard and contrast checks. | SUPPLEMENTAL CANDIDATE — confirm file-level terms, fit, accessibility and mobile performance before reuse. |
| Mermaid | [mermaid-js/mermaid](https://github.com/mermaid-js/mermaid) | MIT | Text-driven diagrams for technical documentation. | SUPPLEMENTAL CANDIDATE — confirm file-level terms, fit, accessibility and mobile performance before reuse. |
| Floating UI | [floating-ui/floating-ui](https://github.com/floating-ui/floating-ui) | MIT | Positioning engine for floating controls when native CSS is insufficient. | SUPPLEMENTAL CANDIDATE — confirm file-level terms, fit, accessibility and mobile performance before reuse. |
| React Spectrum | [adobe/react-spectrum](https://github.com/adobe/react-spectrum) | Apache-2.0 | Adaptive accessible UI libraries; reference only, not a wholesale design-system replacement. | SUPPLEMENTAL CANDIDATE — confirm file-level terms, fit, accessibility and mobile performance before reuse. |
| React Virtuoso | [petyosi/react-virtuoso](https://github.com/petyosi/react-virtuoso) | NOASSERTION — licence review required | Virtual lists and tables; do not ship until the upstream licence is confirmed. | SUPPLEMENTAL CANDIDATE — confirm file-level terms, fit, accessibility and mobile performance before reuse. |
| Tiptap | [ueberdosis/tiptap](https://github.com/ueberdosis/tiptap) | MIT | Headless rich-text editing candidate for future structured notes or documents. | SUPPLEMENTAL CANDIDATE — confirm file-level terms, fit, accessibility and mobile performance before reuse. |
| MUI | [mui/material-ui](https://github.com/mui/material-ui) | MIT | Comprehensive React component library; reference only due to design-system overlap. | SUPPLEMENTAL CANDIDATE — confirm file-level terms, fit, accessibility and mobile performance before reuse. |
| PrimeReact | [primefaces/primereact](https://github.com/primefaces/primereact) | MIT | Broad React component library; reference only, no runtime addition approved. | SUPPLEMENTAL CANDIDATE — confirm file-level terms, fit, accessibility and mobile performance before reuse. |
| Ant Design | [ant-design/ant-design](https://github.com/ant-design/ant-design) | MIT | Enterprise React design system; reference only, no wholesale UI replacement. | SUPPLEMENTAL CANDIDATE — confirm file-level terms, fit, accessibility and mobile performance before reuse. |

### Count and adoption boundaries

- The 123 count is 106 earlier candidates plus 17 supplemental candidates. The seven commercial/service products are not counted as repositories.
- The exact 17 original source names remain an open identification gap; this register does not invent them or claim exact-source recovery.
- Root licence metadata is not a complete review of nested packages, copied assets, fonts, models, datasets, SaaS terms or redistribution rights. React Virtuoso is **NOASSERTION** and is not approved for reuse until its authoritative licence is confirmed.
- No third-party code was copied and no package was added to `package.json`. Prefer the existing React, CSS, SVG, Canvas2D, browser APIs and Playwright unless a measured workflow gap justifies a particular library.


## Supplemental skill references from user images — 3 January 2027

The image-referenced skills are now fully catalogued in [AGENT_SKILLS_STUDIO.md](integrations/AGENT_SKILLS_STUDIO.md). The original entries for Anthropic Skills, Impeccable and HyperFrames above are retained; this additive section records the complete 15-item shortlist and the current adoption boundary.

| Reference image label | Canonical repository | Review status | AXIVESTRA decision |
|---|---|---|---|
| Anthropic Skills | [anthropics/skills](https://github.com/anthropics/skills) | Per-skill licensing; document skills Apache-2.0 | Adopt document-workflow patterns selectively; verify each folder licence |
| Impeccable | [pbakaus/impeccable](https://github.com/pbakaus/impeccable) | Apache-2.0 | Adopt critique/audit method for product design reviews |
| HyperFrames | [heygen-com/hyperframes](https://github.com/heygen-com/hyperframes) | Apache-2.0 | Optional separate video toolchain; no core runtime addition |
| Last 30 Days | [mvanhorn/last30days-skill](https://github.com/mvanhorn/last30days-skill) | MIT | Research-only; some data providers need keys/browser sessions |
| Humanizer | [blader/humanizer](https://github.com/blader/humanizer) | MIT | Adopt editorial clarity checks with strict factual preservation |
| Marketing Skills | [coreyhaines31/marketingskills](https://github.com/coreyhaines31/marketingskills) | MIT; partner and optional account-tool disclosures | Optional product-marketing workflow |
| Knowledge Work Plugins | [anthropics/knowledge-work-plugins](https://github.com/anthropics/knowledge-work-plugins) | Apache-2.0 | Role-workflow reference; external connectors not connected |
| Claude SEO | [AgriciDaniel/claude-seo](https://github.com/AgriciDaniel/claude-seo) | MIT; optional paid live-data integration disclosed | Public website audit only; no paid API enabled |
| Frontend Slides | [zarazhangrui/frontend-slides](https://github.com/zarazhangrui/frontend-slides) | MIT; review optional template pack separately | Adopt presentation workflow and style-discovery method |
| Paid Ads | [AgriciDaniel/claude-ads](https://github.com/AgriciDaniel/claude-ads) | MIT; account modifications are permission-gated by upstream | Research-only; no ad account or budget action |
| Antialgorithm | [mankidev/antialgorithm](https://github.com/mankidev/antialgorithm) | MIT | Adopt divergent ideation method with feasibility checks |
| Scrolltide | [scrolltide/ai-studio-skill](https://github.com/scrolltide/ai-studio-skill) | Mixed: skill MIT; example builds/assets have separate restrictions | Optional marketing-site inspiration; do not redistribute reserved assets |
| Visualize | [careerhackeralex/visualize](https://github.com/careerhackeralex/visualize) | MIT | Adopt representation-selection method; prefer existing local SVG/HTML |
| Shorts Studio | [bloxy-studios/shorts-studio](https://github.com/bloxy-studios/shorts-studio) | MIT; heavy optional local media prerequisites | Optional separate local media workflow |
| Sprite Stacking | [danielwh2/sprite-stacking](https://github.com/danielwh2/sprite-stacking) | Licence not verified in this review | Research-only; do not vendor or redistribute code/assets pending licence review |

**Important:** “Free to download” does not mean every data source, connected account, model, asset pack, hosted MCP service or optional API is free. AXIVESTRA's in-app Skills Studio is a catalogue and task-brief launcher; it does not claim these external skills are installed or executing inside the app.
