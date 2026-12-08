# Repository Verification Report — 7 December 2026

## Verified methodology
For explicit GitHub URLs and clearly resolved project names, GitHub repository metadata was checked for canonical identity, archived state, latest push timestamp and root licence metadata. Exact-name searches were used for UI component and skill names without supplied URLs. Ambiguous names were not guessed.

## Notable verified sources
- Virtualisation: Veyra (MIT), EmberbirdOS (Apache-2.0), Vectras VM (GPL-2.0), QubeVM (GPL-3.0), VirtualBox (GPL-3.0 repository metadata), Android Emulator Container Scripts (Apache-2.0), Waydroid (GPL-3.0).
- Agents/protocols: OpenHands (MIT), LangGraph (MIT), Nx (MIT), AG-UI (MIT), Ruflo (MIT), gstack (MIT per previous source screen), OpenProspector (MIT), Vercel JSON Render (Apache-2.0).
- Frontend: xyflow (MIT), React Three Fiber/Drei (MIT), React Hook Form (MIT), Zod (MIT), React Grid Layout (MIT), TanStack Table/Virtual (MIT), ECharts (Apache-2.0), Dexie (Apache-2.0), Supabase (Apache-2.0).
- Testing/operations: Playwright (Apache-2.0), Vitest (MIT), Temporal (MIT), Spectral (Apache-2.0), Backstage (Apache-2.0), Turborepo (MIT).
- Crawling/search: Crawlee (Apache-2.0), Scrapy (BSD-3-Clause), Crawl4AI (Apache-2.0), Scrapling (BSD-3-Clause), ScrapeGraphAI (MIT), Browser Use (MIT), SearXNG (AGPL-3.0), OpenSERP (MIT).
- Lead/finance: KeeLead and OpenProspector (MIT); Reacher (MIT); OpenSanctions repository code (MIT); OpenBB no root SPDX metadata.
- UI collections: Magic UI, SmoothUI, Cult UI, Origin UI candidate, Motion Primitives, shadcn/ui, Radix, Mantine and DaisyUI were identified; Skiper UI and Animmaster lacked root license metadata; React Bits reported NOASSERTION.

## Exact-path failures / uncertainty
The exact user-supplied repository paths for BlissOS, Android-x86, PowerSync, Aceternity UI, AnyCrawl and several other entries did not resolve in the checks. A generic GitHub search result was not substituted unless it clearly matched the named project. Several product names (Unlumen, Hallmark, SwarmVault, Locus, Medi Gen AI, DataForge and others) remain ambiguous.

## Reuse conclusion
Do not bulk-install. Existing AXIVESTRA already uses React/Vite, Lucide, CSS, ECharts-related analytics, custom graph/network logic, Playwright acceptance, Dexie/local-first persistence and Supabase. Phase 21 uses those native foundations. No source was cloned or installed.
