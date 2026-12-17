# AXIVESTRA — Technology Compatibility Matrix

**Current target:** main commit 4de95e6b5c992734ba3cb8aac95118eae59fb5b5.  
**Rule:** current package manifest and code are authoritative; older feature-branch audits do not prove current-main installation.

## Existing stack on current main

| Technology | Current manifest evidence | Role | Decision |
|---|---|---|---|
| React / React DOM | 18.3.1 | UI | RETAIN |
| Vite | 6.0.5 | Web build | RETAIN |
| TypeScript | 5.7.2 | Type/build checks | RETAIN |
| Electron | 34.0.0 | Windows desktop | RETAIN |
| Capacitor Android/Core/CLI | 6.2.0 | Android wrapper | RETAIN |
| Dexie | 4.0.8 | Local IndexedDB persistence | RETAIN |
| Supabase JS | 2.118.0 | Optional auth and hosted sync | RETAIN; preserve local-only mode |
| Lucide React | 0.468.0 | Icons | RETAIN |
| date-fns | 4.1.0 | Dates | RETAIN |
| Baileys | 6.7.24 | Windows-linked WhatsApp companion | RETAIN behind pairing/session safeguards |
| Playwright | 1.56.1 | Browser acceptance | RETAIN as dev tooling |

## Candidate decisions

| Candidate | AXIVESTRA fit | Compatibility / prerequisite | Decision |
|---|---|---|---|
| ECharts | Record-derived exposure, concentration and cashflow charts | Not on current main; first establish actual chart gap and record-backed data | IMPLEMENT WHEN NEEDED |
| TanStack Table/Virtual | Dense, large record tables | Not on current main; first measure existing table usability/performance | RESEARCH CANDIDATE |
| React Hook Form + Zod | Complex forms and typed validation | Not on current main; requires coherent form/schema refactor | RESEARCH CANDIDATE |
| AG-UI / A2UI / CopilotKit | Streaming agent/user UI | No verified production model gateway or tool server | BLOCKED until auth, tenant/RBAC, audit and approval gates exist |
| Vercel AI SDK | Provider adapter/streaming | Does not replace server-side security or agent orchestration | DEFER |
| LangGraph | Stateful multi-step orchestration | Separate JS/Python server process and operational ownership | DEFER until agent workflow exists |
| Temporal | Durable workflow engine | Requires separately deployed service/operations; current product flows do not justify it | DEFER |
| Promptfoo | Prompt/tool regression and red-team tests | Use synthetic data after prompt/tool contracts exist | IMPLEMENT WHEN AI TOOLING EXISTS |
| Langfuse | Model traces/evaluation | Requires production model traffic and approved retention controls | DEFER |
| Crawlee + Playwright | TypeScript source ingestion | Needs allow-listed domains, provenance, rate limits, terms/privacy review and server boundary | RESEARCH CANDIDATE; choose one crawler stack |
| Scrapy / Crawl4AI / Scrapling | Alternative crawler frameworks | Overlapping Python/Node runtimes | DO NOT STACK; select only for measured use case |
| Photon / Pelias | Geocoding | OSM attribution/ODbL and service capacity; geocoding is not title/ownership evidence | RESEARCH CANDIDATE |
| OSMnx / Overpass | Network/POI analysis | OSM policies/data rights and controlled usage | IMPLEMENT WHEN NEEDED |
| PowerSync | Alternative offline sync | Would compete with Dexie + custom Supabase sync; migration/conflict semantics required | DEFER; never run dual sync |
| GSAP | Complex timeline/scroll choreography | Adds authoring/runtime complexity; verify exact package/plugin terms | RESEARCH CANDIDATE for justified complex screen only |
| Three.js / R3F / Drei / WebGL / WebGPU | Spatial inspection, 3D asset/site viewer | No proven asset geometry/model workflow; requires mobile GPU/context-loss fallback | DEFER |
| HyperFrames | Product demos, narrated explainers, release walkthroughs | Separate Node.js >=22.19 and FFmpeg sidecar; hosted models/credits are separate | OPTIONAL LOCAL SIDECAR |
| VoiceStudio | Voice generation, narration, dubbing and transcription | AGPL-3.0-only, Python >=3.11, substantial audio/model dependencies and per-model/voice terms | OPTIONAL SEPARATE TOOL; no core dependency |
| Hallmark | Developer-time design critique and responsive audit | MIT skill, Together AI/provider terms; its guidance restricts editing existing designs unless explicitly requested | OPTIONAL DESIGN QA ONLY |
| Nx / Turborepo / Rush | Monorepo build governance | Current repo is one Vite app with service directories; no multi-package monorepo need established | DEFER |
| OpenHands / gstack / Ruflo | Developer agent harnesses | Sandbox/credentials/network controls; not app runtime libraries | DEVELOPER TOOLING ONLY |
| Magic UI / SmoothUI / Cult UI / Motion Primitives | Individual component reference | Copy-in components need per-item licence, React 18, dependency, keyboard and mobile checks | SELECTIVE REFERENCE; no wholesale system replacement |
| Mantine | Full React component system | Duplicates bespoke current UI system | DO NOT ADD as second design system |
| Backstage | Developer portal | Too much operational overhead for current product/team | NOT APPLICABLE NOW |

## Runtime and CI compatibility

- GitHub Windows/Android build workflows use Node 22.
- Android packaging uses Java 17.
- HyperFrames README requires Node.js 22.19+ and FFmpeg; run separately from the app's main CI unless a concrete video workflow is approved.
- VoiceStudio requires Python >=3.11 and its own models/audio runtime; do not add its heavy dependencies to the AXIVESTRA app.
- Hallmark requires Node >=18; rendered sloplint additionally needs Puppeteer/Chrome and may call Together AI. Review external data handling first.

## Decision rule

Do not install from a list. Require a real AXIVESTRA screen/workflow gap, compatible runtime, exact licence and asset terms, data/security review, mobile fallback, focused test and owner-approved PR. No new app dependency is introduced by the current motion-preview increment.

 
## Free browser automation alternatives — 9 December 2026

| Technology | Verified licence | Capabilities | Cost / runtime boundary | Decision |
|---|---|---|---|---|
| GitHub Actions standard hosted runners | GitHub platform policy | Public-repo Linux/Windows CI; existing workflow also creates Android APK | Standard hosted runners for public repositories are documented as free and unlimited; larger runners and some storage/billing terms differ | USE NOW for AXIVESTRA CI |
| Playwright | Apache-2.0 | Deterministic Chromium/Firefox/WebKit browser tests; already present as devDependency | GitHub runner provides browser/test environment; no external agent/API required | RETAIN |
| Browser Use | MIT | Python AI browser agent over persistent REPL/CDP; local or hosted LLM paths | Local path avoids hosted browser plan; model compute/provider is separate | OPTIONAL agent tool |
| OpenHands | MIT | Self-hosted engineering agent and automation control centre | Needs local/Docker/VM host and agent backend; no paid OpenHands Cloud required for self-host | DEVELOPER TOOLING ONLY |
| Microsoft Playwright MCP | Apache-2.0 | Browser MCP server using accessibility snapshots, not screenshot-only actions | Needs Node.js 20+ and an MCP client/agent | OPTIONAL |
| Vercel agent-browser | Apache-2.0 | Rust CLI + MCP, persistent CDP browser daemon, accessibility snapshot/ref actions | Local Chrome path; source build requires current Node/Rust toolchain | OPTIONAL; preferred compact AI-browser CLI |
| Steel Browser | Apache-2.0 | Self-hosted browser API, session persistence, Playwright connection and debugging UI | Docker/self-host required; public cloud is separate; default browser/debug ports have no auth | DEFER until shared sessions required |
| Stagehand | MIT | Playwright + natural-language observe/act/extract and structured extraction | Local browser path; LLM model/provider is still required; Browserbase hosting optional | RESEARCH CANDIDATE |
| Skyvern | AGPL-3.0 | Self-hostable end-to-end browser workflow automation | Requires additional services and model/provider setup; copyleft/network-use review | ISOLATED TOOL ONLY pending legal review |

The existing AXIVESTRA workflow `axivestra-stacked-validation.yml` now runs on `fix/axivestra-*` pushes and `docs/axivestra-*` PR targets. Do not add another test framework or browser service while this workflow covers build, Playwright, EXE and APK outputs.
