# Licence and Commercial Use Matrix

This register records upstream repository root metadata, not legal advice or a complete per-file audit.

| Licence / finding | Examples from supplied inventory | AXIVESTRA rule |
|---|---|---|
| MIT | OpenHands, LangGraph, Nx, AG-UI, Magic UI, SmoothUI, React Three Fiber, Drei, Zod, React Hook Form, xyflow, Mantine, Promptfoo, Reacher | Generally permissive; preserve notices and inspect bundled assets/dependencies |
| Apache-2.0 | EmberbirdOS, Android Emulator Container Scripts, Crawlee, Crawl4AI, Photon, Spectral, Backstage, Vercel JSON Render | Preserve NOTICE/patent/attribution terms |
| BSD-3-Clause | Scrapling, Scrapy | Preserve licence and attribution |
| GPL-2.0 / GPL-3.0 | Vectras VM, VirtualBox repo, QubeVM, Waydroid | Separate software use from embedding/distribution; legal review before copyleft distribution |
| AGPL-3.0 | AppFlowy, Khoj, SearXNG, Renovate | Do not embed in closed hosted AXIVESTRA without legal decision; separate service may still trigger obligations depending on modification/use |
| CC BY 4.0 | Unslop skill material (prior project inventory) | Attribution required; check exact asset/content terms |
| NOASSERTION / no root licence | QEMU, Rushstack, GSAP repo root, Vercel AI SDK, OpenBB, React Bits, Vercel Agent Skills, Anthropic Skills | No reuse until package/file licence and commercial terms are verified |
| Commercial / hosted | Apollo, Apify service, YouMind, PromptHero | No provider spend or account integration without explicit approval; terms/data rights separate |
| Mixed / extra terms | Treg, OpenSanctions datasets, VirtualBox Extension Pack, model weights/checkpoints | Component/dataset/service rights must be checked separately |

Important distinctions:
- OpenSanctions repository code licence does not grant a commercial licence to every dataset.
- Crawlee's Apache-2.0 code is distinct from Apify's hosted actors, compute and proxy plans.
- A root MIT licence does not automatically cover fonts, images, models or data distributed elsewhere.
- A public API or visible website is not an unrestricted commercial data source.
- No new third-party package was added in Phase 21.
