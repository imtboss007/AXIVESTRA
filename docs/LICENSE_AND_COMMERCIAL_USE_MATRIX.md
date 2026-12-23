# AXIVESTRA — Licence and Commercial-Use Matrix

**Snapshot:** 9 December 2026  
**Authority:** recovered AXIVESTRA repository audit workbook and ecosystem review, plus the three additional repositories checked against their current public README, root licence and relevant manifests.

## Inventory reconciliation

- Prior workbook: 104 repository/tool candidates + 7 commercial/service products = 111 supplied unique entries.
- This prompt adds VoiceStudio and HyperFrames as net-new repository candidates; Hallmark was already present in the workbook.
- Reconciled recoverable count: 106 repository/tool candidates + 7 service products = 113 entries.
- The approximate 123-repository statement is not supported by a recovered 123-row register. Seventeen repository/tool entries remain unidentified or inaccessible. No guessed repositories are added.
- The supplied prompt's enumerated design/technique lists are not a 400+ catalogue. The accompanying UI/UX catalogue records 216 exact-unique extracted terms across technique, tooling, style, control and showcase categories.

## High-impact licence and terms matrix

| Source | Licence / terms observed in recovered audits | Commercial decision | AXIVESTRA handling |
|---|---|---|---|
| VoiceStudio | AGPL-3.0-only; per-model, voice, output and dataset terms are separate | Legal review or a commercial licence before proprietary embedding/hosting | Separate optional audio tool only; no code or model installed |
| HyperFrames | Apache-2.0 at repository root and CLI package; hosted model/credit and media rights are separate | Code is permissive; verify footage, fonts, generated media and hosted services separately | Optional local video sidecar; Node.js 22.19+ and FFmpeg; not app runtime |
| Hallmark | MIT | Skill source is permissively licensed; Together AI/provider terms and data handling are separate | Developer-time design QA only; not React package; do not apply to existing screens without explicit request |
| React Bits | MIT + Commons Clause as recorded in the workbook | Commercial app use recorded as permitted; resale/redistribution of component pack restricted | Selective component review only; no library pack redistribution |
| OpenSanctions | Code MIT; bulk data CC BY-NC 4.0 | Code licence does not grant commercial dataset rights | Do not use the bulk dataset commercially without a separate data licence |
| Treg | Apache-2.0 plus additional terms | Self-hosting for own organisation was recorded as allowed; hosted/embedded third-party offering requires written permission | Do not embed in AXIVESTRA SaaS without written permission |
| OpenGTM | AGPL-3.0 | Copyleft/network-service review required | Workflow reference only unless counsel approves |
| OpenEnrich | AGPL-3.0 | Copyleft review required | No proprietary embedding without legal approval |
| SearXNG | AGPL-3.0; upstream search-provider terms also apply | Copyleft and source terms review required | Separate service candidate only |
| AppFlowy | AGPL-3.0 | Copyleft review required | Separate product only; not embedded component |
| Khoj | AGPL-3.0 | Copyleft review required | Separate knowledge tool only |
| OpenAVMKit | AGPL-3.0 or separate commercial licence | Obtain licence or accept copyleft after legal review | No embedding until licence decision and India model validation |
| Skiper UI | No licence file found in inspected path | No reuse permission inferred | Reference only |
| Animmaster Lib | No licence file found; linked snippets may be third-party | No reuse permission inferred | Visual reference only |
| Scout (varun-io-eng/Scout) | No repository licence found in prior review | No permission inferred | Do not reuse source |
| OpenBower | Apache-2.0 with additional terms; EE licence scope unresolved | Additional terms require review | Do not embed EE components pending review |
| Rush Stack | Repository NOASSERTION; package licences differ | Inspect each package | Deferred |
| AFFiNE | Mixed licensing; most code MIT with backend/native exceptions | Inspect exact copied paths | Do not embed wholesale |
| Aceternity UI | Item/plan-based terms | Commercial end-product use does not permit stock-source redistribution | Use only components covered by applicable terms |
| Unslop | CC BY 4.0 | Attribution required | Advisory design-review skill only |

## Commercial services and data sources

The recovered workbook lists Apify, Apollo, YouMind, PromptHero and Treg as commercial/service products, plus ambiguous Scout and Medi Gen AI. Their service terms are not software licences. Verify price, credits, consent, retention, geography, data export, lawful data origin, attribution and per-run limits at activation time. Apollo terms in the historical audit prohibit unauthorised scraping; do not use browser automation or reverse engineering against it. No paid service is activated here.

## Dataset, model, asset and source terms

1. Code licence does not grant rights to the underlying data, models, voices, fonts, photos, logos, media or output.
2. OpenSanctions dataset terms are distinct from repository code.
3. OpenStreetMap data carries attribution/ODbL duties; public Nominatim/Overpass endpoints have use policies and capacity limits.
4. Global asking-price snapshots are not completed-sale comparables; source-level and jurisdiction rights must be verified.
5. Email/phone discovery does not establish consent or lawful basis for outreach.
6. Voice cloning requires the voice owner's permission; every model/voice may have its own licence.
7. HyperFrames generated videos must use authorised media and fonts; its root Apache licence does not clear stock footage or AI provider terms.

## Current main dependency boundary

At main baseline 4de95e6, the manifest declares React 18, Vite 6, Electron 34, Capacitor 6, Dexie, Supabase JS, Lucide, date-fns and the Baileys WhatsApp adapter. Playwright is a development dependency. The current main manifest does not declare AG-UI, A2UI, CopilotKit, ECharts, TanStack Table/Virtual, RHF, Zod, GSAP, Three.js/R3F/Drei, LangGraph or a crawler framework. Older feature-branch audits must not be mistaken for current-main installation evidence.

No third-party source was cloned, installed or copied in this implementation increment.

## Approval gates

- Verify exact canonical source and file/package licence before copying.
- Record notices and attribution.
- Separate software, dataset, model, font, photo, output and hosted-service rights.
- Obtain legal review for AGPL/network-use, Commons Clause or additional commercial terms.
- Review source website/API terms, privacy, rate limits, robots policy and jurisdiction before ingestion.
- Human review is required before externally sourced or inferred information drives legal, financial, KYC or outreach decisions.

 
## Browser automation source licences — 9 December 2026

| Source | Repository licence | Commercial/self-host note | AXIVESTRA decision |
|---|---|---|---|
| Playwright | Apache-2.0 | Permissive OSS browser testing | Retain existing dev dependency |
| Browser Use | MIT | Permissive Python agent code; model, browser-cloud, proxy and external data terms remain independent | Optional local/self-host tool |
| OpenHands | MIT | Permissive developer-agent code; runtime/backend/model services are separate | Developer tooling |
| Playwright MCP | Apache-2.0 | Permissive MCP wrapper; requires compatible MCP client | Optional |
| agent-browser | Apache-2.0 | Permissive CLI/MCP; local browser avoids hosted automation provider | Optional |
| Steel Browser | Apache-2.0 | Self-hostable code; README warns default local ports 3000/9223 have no authentication; Steel Cloud separate | Optional; secure network boundary required |
| Stagehand | MIT | SDK permissive; hosted Browserbase MCP requires account/API key; local browser still requires an LLM provider/model | Optional |
| Skyvern | AGPL-3.0 | Copyleft/network-service implications require legal review before proprietary embedding or hosted integration | Keep separate pending legal review |

No external browser service, model provider, paid proxy, hosted session or third-party agent was activated by this evaluation. A permissive code licence does not grant rights to websites, logged-in accounts, scraped data, model weights or hosted services.


## Screenshot-derived source checks — 18 December 2026

| Source | Root licence | Commercial / deployment note | AXIVESTRA handling |
|---|---|---|---|
| stablyai/orca | MIT | Open-source desktop coordinator, but runs the user's separately licensed/entitled agent CLIs (README cites Claude Code and Codex). Model/provider charges and subscriptions are separate from Orca's software licence. | Developer tool candidate only; not installed or embedded. |
| magnitudedev/magnitude | Apache-2.0 | Open-source local inference runtime; model weights and model-specific licences remain separate. Local inference avoids per-token API charges only for models actually run locally; desktop hardware, storage and electricity remain relevant. | Optional Windows-side local inference candidate; no runtime/model installed or benchmarked. |
| thesysdev/openui | MIT | OpenUI source is permissively licensed; separately check component packages, model access and all runtime dependencies. The MIT source does not grant model rights or eliminate hosting/security costs. | Reference candidate only; no generative UI runtime added. |
| VoltAgent/awesome-design-md | MIT | Reference collection; individual DESIGN.md content/brand patterns are not a licence to copy proprietary logos/assets or imply brand affiliation. | Existing duplicate entry; no new source count. |
| Niko2221/Strata | Not verified | Exact supplied GitHub path returned 404; no reliable replacement identified. | No reuse or integration. |
