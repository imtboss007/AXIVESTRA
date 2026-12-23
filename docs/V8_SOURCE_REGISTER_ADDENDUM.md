# AXIVESTRA V8 — Source Register Addendum

**Audit date:** 17 December 2026  
**Target:** existing AXIVESTRA repository; this document supplements `docs/MASTER_SOURCE_REGISTER.md` and does not replace earlier entries or historical snapshots.  
**Verification boundary:** GitHub repository metadata was checked for every exact supplied repository path listed below. Selected README, package, or licence files were also inspected where noted. A successful repository lookup proves identity and current metadata only; it does not prove every component, dependency, model, dataset, asset or subdirectory is licensed for AXIVESTRA use.

## Status vocabulary

- **VERIFIED — METADATA**: the exact GitHub repository exists; the root SPDX value and last-push date were checked where supplied by GitHub.
- **VERIFIED — SOURCE REVIEWED**: the repository README, package manifest or licence text was also inspected.
- **DUPLICATE — EXISTING REGISTER**: the exact source is already recorded in the V7 master source register; no second source count is created.
- **LICENSE REVIEW**: root SPDX metadata is absent/NOASSERTION, a custom/dual licence exists, or important component-level terms remain.
- **ARCHIVED / DEFER**: repository is archived or no longer a preferred current option.
- **REFERENCE ONLY**: useful independent project or design example, not suitable as an AXIVESTRA runtime dependency.
- **NOT IDENTIFIED**: supplied name did not resolve to a reliably authoritative source.

## V8 source-count delta, after deduplication

| Measure | Count | Interpretation |
|---|---:|---|
| Unique repository URLs in the V8 research/API/agent/data/developer list | 47 | 48 appearances after deduplicating the repeated Prefect URL. |
| Exact URLs already in the earlier master register | 5 | SearXNG, Crawl4AI, LangGraph, Playwright and OpenBB. |
| Net-new repository references from that list | 42 | New source-register identities, not installed libraries. |
| Further net-new repositories from the Canvas / component and AI-platform extensions | 6 | Canvas UI, Spell UI, 8bitcn, Park UI, Open WebUI and Dify. |
| Further net-new repositories from the Section 28 agent/orchestration/framework lists | 16 | OpenCode, Goose, Aider, Cline, Roo Code, Continue, mini-SWE-agent, SWE-agent, MCO, ai-orchestrator, Claude Squad, Vibe Kanban, CrewAI, Microsoft Agent Framework, CAMEL and MetaGPT. |
| **Net-new GitHub repositories in this V8 addendum** | **64** | Deduplicated against the earlier register and across the V8 lists. |
| Additional non-repository product/reference sources | 3 verified + 1 unresolved | Mobbin, Craftwork and Planes are product/reference services; SpaceXSI is not yet identified. |
| Previously registered source collections repeated in V8 | 5+ | Includes Emil Kowalski Skills, Magic UI, SmoothUI, Cult UI and Aceternity UI; retained as duplicates, not new entries. |

These are source-register counts only. They are not counts of AXIVESTRA capabilities, integrated packages, launched agents, implemented features or passing tests.

## A. Research, search and retrieval

| Source | Exact source | Root licence / maintenance observation | Status | AXIVESTRA decision |
|---|---|---|---|---|
| GPT Researcher | https://github.com/assafelovic/gpt-researcher | Apache-2.0; active | VERIFIED — METADATA | Research-agent candidate; needs a secured backend, source provenance, model access and review gates. |
| Perplexica | https://github.com/ItzCrazyKns/Perplexica | No root SPDX value returned by repository metadata | LICENSE REVIEW | Search product reference; inspect package and deployment requirements before any use. |
| SearXNG | https://github.com/searxng/searxng | AGPL-3.0; active | DUPLICATE — EXISTING REGISTER | Previously recorded; separate search service and copyleft obligations. |
| Crawl4AI | https://github.com/unclecode/crawl4ai | Apache-2.0; active; README distinguishes the self-hosted crawler from a hosted cloud API | DUPLICATE — EXISTING REGISTER | Previously recorded; choose a controlled crawler only if an authorised ingestion use case exists. |
| Firecrawl | https://github.com/firecrawl/firecrawl | AGPL-3.0; active | VERIFIED — METADATA / LICENSE REVIEW | Do not embed in the proprietary application without a specific licence decision; hosted API use is a separate service and cost question. |
| STORM | https://github.com/stanford-oval/storm | MIT; last push observed 30 Sep 2025 | VERIFIED — METADATA / REFERENCE ONLY | Research reference; comparatively stale activity snapshot. |

## B. API, MCP and workflow foundations

| Source | Exact source | Root licence / maintenance observation | Status | AXIVESTRA decision |
|---|---|---|---|---|
| MCP Python SDK | https://github.com/modelcontextprotocol/python-sdk | MIT; active | VERIFIED — METADATA | Suitable only if a Python MCP server/client is actually required. |
| MCP TypeScript SDK | https://github.com/modelcontextprotocol/typescript-sdk | NOASSERTION at repository root; active | LICENSE REVIEW | Inspect individual packages and package-level licences before use. |
| FastAPI | https://github.com/fastapi/fastapi | MIT; active | VERIFIED — METADATA | Python service candidate; no separate Python backend requirement established. |
| Prefect | https://github.com/PrefectHQ/prefect | Apache-2.0; active | VERIFIED — METADATA | Data-pipeline/workflow orchestration, not required by the current local-first desktop/mobile architecture. |
| Marvin | https://github.com/PrefectHQ/marvin | Apache-2.0; active | VERIFIED — METADATA | Structured AI utility candidate; no current production LLM service to attach it to. |

## C. Agent frameworks and visual agent builders

| Source | Exact source | Root licence / maintenance observation | Status | AXIVESTRA decision |
|---|---|---|---|---|
| Agno | https://github.com/agno-agi/agno | Apache-2.0; active | VERIFIED — METADATA | Framework candidate; overlaps several alternatives below. Do not stack frameworks. |
| Pydantic AI | https://github.com/pydantic/pydantic-ai | MIT; active | VERIFIED — METADATA | Typed Python agent candidate if a backend agent is approved. |
| LangGraph | https://github.com/langchain-ai/langgraph | MIT; active | DUPLICATE — EXISTING REGISTER | Already registered; no second entry. |
| Flowise | https://github.com/FlowiseAI/Flowise | NOASSERTION; repository marked archived; last push observed 13 Aug 2026 | ARCHIVED / DEFER | Do not select for a new integration. |
| Langflow | https://github.com/langflow-ai/langflow | MIT; active | VERIFIED — METADATA | Visual builder product; self-hosting, tenancy, API security and deployment remain separate decisions. |
| AutoGPT | https://github.com/Significant-Gravitas/AutoGPT | NOASSERTION at repository root; active; managed platform and self-hosted infrastructure are distinct options | LICENSE REVIEW | Not selected; requires model access, compute, permission controls and cost/hosting review. |

## D. AI memory and knowledge systems

| Source | Exact source | Root licence / maintenance observation | Status | AXIVESTRA decision |
|---|---|---|---|---|
| Graphiti | https://github.com/getzep/graphiti | Apache-2.0; active | VERIFIED — METADATA | Knowledge-graph memory candidate; no persistent AI-agent memory service is currently authorised. |
| Mem0 | https://github.com/mem0ai/mem0 | Apache-2.0; active | VERIFIED — METADATA | Agent-memory candidate; overlaps Graphiti/Cognee/RAG choices. |
| Cognee | https://github.com/topoteretes/cognee | Apache-2.0; active | VERIFIED — METADATA | Knowledge/memory SDK candidate; do not add alongside multiple competing memory systems. |
| LightRAG | https://github.com/HKUDS/LightRAG | MIT; active | VERIFIED — METADATA | RAG candidate; only useful after document backend, source security and evaluation are specified. |
| RAGFlow | https://github.com/infiniflow/ragflow | Apache-2.0; active | VERIFIED — METADATA | Separate context/RAG infrastructure; not a lightweight frontend dependency. |

## E. Models and inference

| Source | Exact source | Root licence / maintenance observation | Status | AXIVESTRA decision |
|---|---|---|---|---|
| llama.cpp | https://github.com/ggml-org/llama.cpp | MIT; active | VERIFIED — METADATA | Local inference engine candidate; hardware and model licences remain separate. |
| vLLM | https://github.com/vllm-project/vllm | Apache-2.0; active | VERIFIED — METADATA | High-throughput server inference; server/GPU infrastructure is not present in the current client app. |
| Ollama | https://github.com/ollama/ollama | MIT; active | VERIFIED — METADATA | Already used by the local Document Intelligence path on the separate PR #134 branch; no duplicate runtime is added here. |
| Transformers | https://github.com/huggingface/transformers | Apache-2.0; active | VERIFIED — METADATA | Model framework, not an app dependency; each model has separate terms and hardware needs. |
| Unsloth | https://github.com/unslothai/unsloth | Apache-2.0; active | VERIFIED — METADATA | Fine-tuning/local-model tooling; not needed for the current product workflows. |
| SGLang | https://github.com/sgl-project/sglang | Apache-2.0; active | VERIFIED — METADATA | Inference serving alternative to vLLM; do not deploy multiple model servers without measured need. |

## F. Document and data extraction

| Source | Exact source | Root licence / maintenance observation | Status | AXIVESTRA decision |
|---|---|---|---|---|
| Docling | https://github.com/docling-project/docling | MIT; active | VERIFIED — METADATA | Strong document-extraction candidate for a future secured processing service; not yet integrated. |
| MinerU | https://github.com/opendatalab/MinerU | NOASSERTION at repository root; active | LICENSE REVIEW | OCR/layout/document parser candidate; verify component/model/dataset terms and deployment footprint. |
| PaddleOCR | https://github.com/PaddlePaddle/PaddleOCR | Apache-2.0; active | VERIFIED — METADATA | OCR candidate for scanned documents; compare accuracy, languages, runtime size and resource use before adding. |
| MarkItDown | https://github.com/microsoft/markitdown | MIT; active | VERIFIED — METADATA | Office/file-to-Markdown converter; potential backend-side alternative, not a second browser parser. |
| Tesseract | https://github.com/tesseract-ocr/tesseract | Apache-2.0; active | VERIFIED — METADATA | OCR engine candidate; language packs and quality validation still required. |

## G. Automation and background jobs

| Source | Exact source | Root licence / maintenance observation | Status | AXIVESTRA decision |
|---|---|---|---|---|
| n8n | https://github.com/n8n-io/n8n | NOASSERTION at root; repository describes a fair-code platform | LICENSE REVIEW | Separate automation server candidate; inspect Sustainable Use/fair-code terms and tenant model. No paid hosted service activated. |
| Activepieces | https://github.com/activepieces/activepieces | NOASSERTION at root; active | LICENSE REVIEW | Alternative to n8n; do not install two overlapping workflow platforms. |
| Prefect | https://github.com/PrefectHQ/prefect | Apache-2.0; active | DUPLICATE — V8 SECTION B | One source record only. |
| Trigger.dev | https://github.com/triggerdotdev/trigger.dev | Apache-2.0; active | VERIFIED — METADATA | Durable job/workflow framework; new backend operations and hosting are not justified by current client-only features. |
| Playwright | https://github.com/microsoft/playwright | Apache-2.0; active | DUPLICATE — EXISTING REGISTER | Already installed/used in CI; retained as the browser acceptance framework. |

## H. Data and analytics

| Source | Exact source | Root licence / maintenance observation | Status | AXIVESTRA decision |
|---|---|---|---|---|
| DuckDB | https://github.com/duckdb/duckdb | MIT; active | VERIFIED — METADATA | Embedded analytics candidate if actual local analytical workloads justify it. |
| ClickHouse | https://github.com/ClickHouse/ClickHouse | Apache-2.0; active | VERIFIED — METADATA | Separate analytics database; not justified as a replacement for current app storage. |
| Apache Superset | https://github.com/apache/superset | Apache-2.0; active | VERIFIED — METADATA | Full BI platform; separate operational deployment, not an AXIVESTRA UI library. |
| Metabase | https://github.com/metabase/metabase | NOASSERTION at repository root; active | LICENSE REVIEW | Edition- and component-level terms need inspection before commercial embedding. |
| OpenBB | https://github.com/OpenBB-finance/OpenBB | No root SPDX value returned by repository metadata | DUPLICATE — EXISTING REGISTER / LICENSE REVIEW | Previously registered; inspect provider/data terms separately from code. |

## I. Developer tooling and secrets

| Source | Exact source | Root licence / maintenance observation | Status | AXIVESTRA decision |
|---|---|---|---|---|
| Ruff | https://github.com/astral-sh/ruff | MIT; active | VERIFIED — METADATA | Python lint/format tool only if Python services are introduced. |
| uv | https://github.com/astral-sh/uv | Apache-2.0; active | VERIFIED — METADATA | Python package manager only if Python tooling/backend is approved. |
| Bun | https://github.com/oven-sh/bun | NOASSERTION at root; active | LICENSE REVIEW | Alternative JS runtime/package manager; current Node/npm build pipeline works, so no migration. |
| Zed | https://github.com/zed-industries/zed | NOASSERTION at root; active | LICENSE REVIEW | Developer editor, not app dependency. |
| Infisical | https://github.com/Infisical/infisical | NOASSERTION at root; active | LICENSE REVIEW | Secret-management service candidate; do not migrate secrets or deploy a new service in this task. |

## J. Creative Canvas and component libraries

| Source | Exact source | Root licence / maintenance observation | Status | AXIVESTRA decision |
|---|---|---|---|---|
| Canvas UI | https://github.com/DavidHDev/canvas-ui · https://canvasui.dev/ | `LICENSE.md`: MIT plus Commons Clause; README describes 38 canvas components, live HTML/WebGL/WebGPU rendering, React 19, Three.js, Motion and vgpu | VERIFIED — SOURCE REVIEWED / LICENSE REVIEW | All 20 user-named effect labels are mentioned in the README. No import: the current app is React 18, has no Three.js/Motion/vgpu stack, and these effects would add large GPU/runtime surface. Component-pack redistribution is restricted. |
| Spell UI | https://github.com/xxtomm/spell-ui · https://spell.sh/ | MIT; README/package inspected; component source targets React 19, Tailwind 4, Motion and related UI dependencies | VERIFIED — SOURCE REVIEWED | Reference only. React/Tailwind stack mismatch; do not initialise a second design system. |
| 8bitcn | https://github.com/TheOrcDev/8bitcn-ui · https://www.8bitcn.com/ | MIT; README/package inspected; copy-in retro components built on shadcn, React 19 and Tailwind 4 | VERIFIED — SOURCE REVIEWED | Optional retro style reference, not appropriate for the whole enterprise product; no package install. |
| Park UI | https://github.com/chakra-ui/park-ui · https://park-ui.com/ | MIT; README/package inspected; Ark UI + Panda CSS | VERIFIED — SOURCE REVIEWED | Not a drop-in for existing CSS token architecture; no wholesale component-system replacement. |

## K. AI applications referenced in Supplemental Section 26.5

| Source | Exact source | Root licence / maintenance observation | Status | AXIVESTRA decision |
|---|---|---|---|---|
| n8n | https://github.com/n8n-io/n8n | See section G | DUPLICATE — V8 SECTION G | One source record; no platform deployed. |
| Open WebUI | https://github.com/open-webui/open-webui · https://openwebui.com/ | Custom Open WebUI License, not a simple MIT/Apache grant; branding-removal and user-count restrictions appear in LICENSE | VERIFIED — SOURCE REVIEWED / LICENSE REVIEW | Separate self-hosted AI chat product, not an embedded AXIVESTRA chat package. Branding/enterprise terms make it unsuitable as a default replacement. |
| Langfuse | https://github.com/langfuse/langfuse | Repository LICENSE: MIT outside designated `ee/` paths; EE paths use `ee/LICENSE` and third-party terms remain separate | DUPLICATE — EXISTING REGISTER / LICENSE REVIEW | Existing observability reference; production traces require an approved model backend and data-retention policy. |
| AutoGPT | https://github.com/Significant-Gravitas/AutoGPT | See section C | DUPLICATE — V8 SECTION C | One source record; no platform deployed. |
| Dify | https://github.com/langgenius/dify · https://dify.ai/ | Modified Apache 2.0 with additional restrictions: multi-tenant use requires written authorisation; frontend logo/copyright may not be removed; appearance patent stated | VERIFIED — SOURCE REVIEWED / LICENSE REVIEW | Do not use as a multi-tenant AXIVESTRA backend without written permission and separate architecture/security review. |

## L. Coding agents, orchestration and multi-agent frameworks

| Source | Exact source | Root licence / maintenance observation | Status | AXIVESTRA decision |
|---|---|---|---|---|
| OpenHands / Agent Canvas | https://github.com/OpenHands/OpenHands | MIT; README describes self-hosted agent control centre with local, remote, Docker/VM and compatible agent backends | DUPLICATE — EXISTING REGISTER / SOURCE REVIEWED | Strong candidate for a future self-hosted engineering control centre, but needs external CLI/ACP agent backends and local infrastructure. |
| OpenCode | https://github.com/anomalyco/opencode | MIT; active | VERIFIED — METADATA | Coding-agent candidate; requires a local CLI/model provider. |
| Goose | https://github.com/aaif-goose/goose | Apache-2.0; official README confirms CLI/desktop and ACP backend; local models or external providers | VERIFIED — SOURCE REVIEWED | Candidate agent backend; local runtime/provider must be installed and secured first. |
| Aider | https://github.com/Aider-AI/aider | Apache-2.0; active | VERIFIED — METADATA | Git-aware terminal coding agent; requires model access and shell environment. |
| Cline | https://github.com/cline/cline | Apache-2.0; active; README confirms IDE/terminal/desktop and headless CLI | VERIFIED — SOURCE REVIEWED | Suitable local coding agent only when an installed CLI/IDE runtime is available. |
| Roo Code | https://github.com/RooCodeInc/Roo-Code | Apache-2.0; repository archived; last push observed 15 May 2026 | ARCHIVED / DEFER | Do not select as a new active dependency. |
| Continue | https://github.com/continuedev/continue | Apache-2.0; active | VERIFIED — METADATA | Coding-agent alternative; not required alongside other full agents. |
| mini-SWE-agent | https://github.com/SWE-agent/mini-swe-agent | MIT; active; README emphasises simple CLI/issue-fixing agent and environment backends | VERIFIED — SOURCE REVIEWED | Preferred small issue-repair candidate over launching a heavyweight second SWE framework, subject to model and sandbox availability. |
| SWE-agent | https://github.com/SWE-agent/SWE-agent | MIT; active | VERIFIED — METADATA / ALTERNATIVE | Retain as research reference; prefer mini-SWE-agent for lighter issue-repair tasks. |
| MCO | https://github.com/mco-org/mco | MIT; README inspected; CLI-first, explicit provider selection and parallel invocation | VERIFIED — SOURCE REVIEWED | Most relevant orchestration candidate for local coding-agent parallelism. It does not include a model or provider runtime and its README expects explicit user selection/confirmation before dispatch. |
| AI Orchestrator | https://github.com/RobBrautigam/ai-orchestrator | MIT; README inspected; Git worktrees, queue and background local CLI agents | VERIFIED — SOURCE REVIEWED | Alternative orchestration method; requires POSIX/Git/Python and installed agentic CLIs. Do not combine with MCO as a second orchestrator. |
| Claude Squad | https://github.com/smtg-ai/claude-squad | AGPL-3.0; active | VERIFIED — METADATA / LICENSE REVIEW | Alternative session manager; provider availability and AGPL review required. |
| Vibe Kanban | https://github.com/BloopAI/vibe-kanban | Apache-2.0; active | VERIFIED — METADATA | Coding-agent work queue UI; overlaps MCO/AI Orchestrator. |
| CrewAI | https://github.com/crewAIInc/crewAI | MIT; active | VERIFIED — METADATA | Multi-agent framework; a new AXIVESTRA runtime is not justified without concrete agent workflow, backend and approval model. |
| Microsoft Agent Framework | https://github.com/microsoft/agent-framework | MIT; active | VERIFIED — METADATA | Alternative Python/.NET orchestration; do not layer it over LangGraph/CrewAI without a specific need. |
| CAMEL-AI | https://github.com/camel-ai/camel | Apache-2.0; active | VERIFIED — METADATA | Research/multi-agent framework; no runtime integration. |
| MetaGPT | https://github.com/FoundationAgents/MetaGPT | MIT; last push observed 21 Jan 2026 | VERIFIED — METADATA / LOWER PRIORITY | Lower activity snapshot than current alternatives; no integration. |

## M. Commercial, reference and unresolved design sources

| Source | Official source | Source type / evidence | Status | Decision |
|---|---|---|---|---|
| Mobbin | https://mobbin.com/ | Commercial UI/UX reference library; current pricing page lists Pro and Team subscriptions and MCP features | VERIFIED COMMERCIAL SERVICE | Do not assume free access or automate/scrape the paid library. Use only an authorised subscription if separately approved. |
| Craftwork | https://craftwork.design/ · https://craftwork.design/license | Commercial design collection; license effective 3 Nov 2026. Component packs carry individual terms; free products are not automatically reusable inside a paid product; an Extended License is required for paid software built on templates/UI kits | VERIFIED COMMERCIAL SERVICE / LICENSE REVIEW | No asset or component adopted. Do not bulk-download. Use only individually cleared files under the correct licence. |
| Planes | https://useplanes.com/ · https://useplanes.com/about · https://useplanes.com/developers | Mixed free/paid React component registry. Free components use a public registry; most catalogue components are Pro with a one-time $99 Pro price listed on the current site. About page specifies React 19, Tailwind CSS v4 and Motion | VERIFIED MIXED COMMERCIAL/OPEN REGISTRY | Do not use Pro components without purchase. Free components may be evaluated individually, but the current AXIVESTRA stack does not have Tailwind v4/Motion or React 19. |
| SpaceXSI | No authoritative source confirmed | Supplied as a design-reference name only | NOT IDENTIFIED | Do not invent a repo or infer functionality. |

## M.1 — Previously covered sources, not new entries

- Emil Kowalski Skills: already present in the original source register; retain the existing entry.
- Magic UI, SmoothUI, Cult UI and Aceternity UI: already listed in the earlier source register; do not create duplicate entries.
- SearXNG, Crawl4AI, LangGraph, Playwright and OpenBB: exact source URLs already present; do not count again.
- The original Canvas/particle, liquid, ripple, shatter, wireframe, particle reveal/scroll/select, preloader, carousel, swipe, checkmark and delete-transition concepts overlap earlier V7 technique and UX inventories. A repeated name is not proof of production integration.

## Source selection conclusions

1. **No new UI library was installed.** AXIVESTRA is React 18 / Vite / Electron / Capacitor with its own CSS token architecture, not Tailwind/shadcn/Panda. The component systems reviewed are not drop-in replacements.
2. **No new AI agent framework or model server was installed.** The application has no authorised multi-tenant LLM tool gateway, durable agent state service, model-inference budget or production agent write/approval plane. Document Intelligence using local Ollama is a distinct local analysis path on PR #134, not a general-purpose autonomous agent runtime.
3. **No third-party design assets were copied.** Commercial and per-component terms are not cleared for blanket reuse.
4. **No VFX/3D runtime was added.** Canvas UI is a valuable independent source but adds a React 19 / Three.js / Motion / vgpu and WebGL/WebGPU surface plus Commons Clause conditions; AXIVESTRA has no measured screen/workflow need justifying that migration.
5. **No automation/search/data platform was deployed.** n8n, Activepieces, Dify, Open WebUI, Superset, Metabase, ClickHouse and similar systems are separate services with licensing, storage, hosting, auth and maintenance implications.

## Agent execution facts

- Sources were investigated, but **zero independent coding-agent processes were launched in this ChatGPT execution environment**.
- The available connected GitHub capability can inspect/commit files and start/inspect GitHub Actions; it does not expose a local terminal, Git worktree, OpenHands/OpenCode/Goose/Cline CLI or model-provider process.
- GitHub Actions ran its own parallel test/build jobs; those jobs are CI workers, not independent autonomous coding agents.
- MCO and AI Orchestrator are candidates for a future user-controlled local development environment. Their provider/model selection and write access must be explicit. No paid provider or agent backend was activated.


## N. Screenshot-derived agent, inference and generative-UI references — 18 December 2026

This section evaluates the user's six supplied screenshots against the exact GitHub paths and current repository metadata. It adds only unique sources; previously listed references remain duplicates and the unresolved path stays unresolved.

| Source | Exact source | Evidence inspected | Status | AXIVESTRA disposition |
|---|---|---|---|---|
| Orca | https://github.com/stablyai/orca | GitHub repository and README plus root LICENSE. MIT; active. README describes a desktop coordinator with worker bots in parallel workspaces, integration with Slack/Linear/GitHub and execution using the user's own Claude Code or Codex. | VERIFIED — SOURCE REVIEWED | Strong development-orchestration candidate for a separate, user-controlled coding environment. It is not a model or free-inference provider. Requires installed supported agent CLIs, user/provider entitlements, machine access and security controls. Not embedded in the AXIVESTRA customer app. |
| Magnitude | https://github.com/magnitudedev/magnitude | GitHub repository, README and root LICENSE. Apache-2.0; active. README describes local open-model inference spanning GPU, RAM and SSD on supported desktop PCs/Macs, with desktop app, headless CLI and Docker options and an OpenAI-compatible API for agents. | VERIFIED — SOURCE REVIEWED | Relevant optional Windows-side local-inference candidate. It is a separate runtime, not an Android model engine or an automatic Ollama replacement. Test supported model, hardware, latency, RAM/VRAM and companion API behaviour before selecting it. No model or runtime installed by this change. |
| OpenUI | https://github.com/thesysdev/openui | GitHub repository, README and root LICENSE. MIT; active. README describes a framework-agnostic, streaming-first generative-UI language with React/Vue/Svelte/Angular/SwiftUI/Jetpack Compose runtimes and channel adapters. | VERIFIED — SOURCE REVIEWED | Relevant future structured generative-UI candidate. Not added: AXIVESTRA has no approved general-purpose LLM gateway, allow-listed tool schema, server-side tenant/RBAC re-authorisation and production audit/approval plane. Do not allow model output to produce arbitrary HTML/JS. |
| Awesome Design.md | https://github.com/VoltAgent/awesome-design-md | GitHub repository and README. MIT; active reference collection of plain-text DESIGN.md files, separate from agent execution instructions. | DUPLICATE — EXISTING REGISTER | Already present in the original source register. No duplicate source count. Use as a design-reference collection only; do not copy branded systems verbatim or infer asset rights. |
| Strata (as supplied) | https://github.com/Niko2221/Strata | Exact supplied owner/repository API path returned GitHub 404 in this audit. No authoritative alternate repository was established. | NOT FOUND AT SUPPLIED PATH | Do not guess a replacement or claim verification. Revisit only if a corrected official URL is supplied. |

### Count reconciliation

- New unique GitHub source entries from this screenshot sequence: **3** (Orca, Magnitude, OpenUI).
- Already registered duplicate: **1** (Awesome Design.md).
- Supplied exact path not found: **1** (Strata).
- Current V8 source-addendum net-new repository delta: **67**, comprising the previous 64 plus these 3. This is a source-register count only, not a count of installed dependencies, agents launched or features implemented.
- No new package, model, hosted provider, credential or desktop runtime was installed or activated.

### Integration decision

Orca and MCO are overlapping approaches to developer-side agent coordination; do not run two orchestrators by default. Magnitude is a candidate local inference runtime, not an agent orchestrator. OpenUI is a generative-UI framework, not a security gateway. None is needed to validate the current Android OCR and QR-pairing fixes. Reconsider each only with a measured workflow gap, approved model/provider terms, device resources, isolated execution, permission controls and tests.
