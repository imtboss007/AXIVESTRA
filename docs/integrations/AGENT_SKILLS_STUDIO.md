# AXIVESTRA Agent Skills Studio — Adoption Register

**Review date:** 3 January 2027  
**Scope:** The two user-supplied reference images: ten repositories in the first image and five skills in the second image.  
**Purpose:** Add a source-linked catalogue and useful AXIVESTRA task workflows without bulk-installing third-party agent code.

## What was added to AXIVESTRA

- A new **Agent Skills Studio** workspace in the primary navigation.
- A searchable catalogue for all 15 repositories.
- Per-skill repository link, licence status, fit decision, reuse guidance and safety/runtime guardrails.
- Five combined task briefs: product design quality, data-to-decision visuals, client-ready writing, product demo/shorts, and market/growth research.
- Copy actions prepare an install command or task brief. They do not install packages, connect accounts, execute skills or send data outside AXIVESTRA.
- No third-party runtime, npm dependency, account connector, API key, paid provider or external media asset was added.

The catalogue is reference material. Claude Code/Codex skills are instructions and supporting scripts for an agent host; they are not automatically executable modules inside the AXIVESTRA Android/Windows application.

## Repository review and decisions

| Skill | Source | Licence reviewed | AXIVESTRA decision |
|---|---|---|---|
| Anthropic Skills | [anthropics/skills](https://github.com/anthropics/skills) | Per-skill. The repository README identifies document skills (DOCX/PDF/PPTX/XLSX) as Apache-2.0; verify each other folder independently. | Adopt document-workflow patterns selectively; preserve the existing document pipeline. |
| Impeccable | [pbakaus/impeccable](https://github.com/pbakaus/impeccable) | Apache-2.0 | Adopt its critique/audit approach for design reviews; do not bulk-copy assets or redesign screens blindly. |
| HyperFrames | [heygen-com/hyperframes](https://github.com/heygen-com/hyperframes) | Apache-2.0 | Optional separate toolchain for product demos; keep out of the core app bundle. Current README specifies Node.js >=22.19. |
| Last 30 Days | [mvanhorn/last30days-skill](https://github.com/mvanhorn/last30days-skill) | MIT | Research-only candidate. Some sources work immediately; other sources need keys, browser sessions or setup. No social data connection was added. |
| Humanizer | [blader/humanizer](https://github.com/blader/humanizer) | MIT | Adopt editorial clarity checks. Preserve names, dates, amounts, citations, legal terms and uncertainty. |
| Marketing Skills | [coreyhaines31/marketingskills](https://github.com/coreyhaines31/marketingskills) | MIT; README discloses verified-partner funding and optional tool/account integrations. | Optional for AXIVESTRA's public product marketing; not an asset-record feature. |
| Knowledge Work Plugins | [anthropics/knowledge-work-plugins](https://github.com/anthropics/knowledge-work-plugins) | Apache-2.0 | Reference only. Connectors named by the project need separate account permissions and setup. |
| Claude SEO | [AgriciDaniel/claude-seo](https://github.com/AgriciDaniel/claude-seo) | MIT; README discloses an optional paid DataForSEO partnership/integration. | Optional audit of the public AXIVESTRA website only. No paid SEO service or analytics account was connected. |
| Frontend Slides | [zarazhangrui/frontend-slides](https://github.com/zarazhangrui/frontend-slides) | MIT | Adopt visual-style discovery and presentation quality methods; keep AXIVESTRA's existing PPTX export as the source of truth. Review optional template-pack rights before copying. |
| Paid Ads | [AgriciDaniel/claude-ads](https://github.com/AgriciDaniel/claude-ads) | MIT | Research-only unless AXIVESTRA runs approved campaigns. The project README describes read-only defaults and approval/diff/rollback gates for account changes. No ad account is connected. |
| Antialgorithm | [mankidev/antialgorithm](https://github.com/mankidev/antialgorithm) | MIT | Adopt divergent-ideation method, then rank options against user value, feasibility and accessibility. |
| Scrolltide AI Studio | [scrolltide/ai-studio-skill](https://github.com/scrolltide/ai-studio-skill) | Mixed: the skill instructions/patterns/scripts are MIT; bundled library builds and downloaded assets are separately reserved and cannot be redistributed as templates or a library. | Optional marketing-site inspiration only. Do not copy the restricted example builds/assets. The Scrolltide MCP is a separate paid service and is not connected. |
| Visualize | [careerhackeralex/visualize](https://github.com/careerhackeralex/visualize) | MIT | Adopt the choice-of-representation method for diagrams and decision visuals. Prefer AXIVESTRA's existing local SVG/HTML primitives; do not add optional CDN libraries without a measured need. |
| Shorts Studio | [bloxy-studios/shorts-studio](https://github.com/bloxy-studios/shorts-studio) | MIT | Optional separate local media toolchain. The README lists Bun, Node 22+, FFmpeg, uv and cmake; the skill folders alone do not include the complete engine. |
| Sprite Stacking | [danielwh2/sprite-stacking](https://github.com/danielwh2/sprite-stacking) | **Not verified during this review.** | Research only. Do not vendor or redistribute its code/assets until its licence and asset rights are confirmed. |

## Five useful combined workflows

1. **Product design quality pass:** Impeccable + Antialgorithm. Audit a real AXIVESTRA screen, explore genuinely different solutions, implement only a user-validated improvement and test it.
2. **Data to decision visual:** Visualize + Frontend Slides + Anthropic document skills. Transform selected records into a reconciled visual or presentation with provenance and clearly marked missing data.
3. **Client-ready writing review:** Humanizer + Anthropic document workflow + Knowledge Work structure. Improve clarity without altering legal, financial or evidentiary meaning.
4. **Product demo and short-form promo:** HyperFrames + Shorts Studio + Scrolltide. Optional local workflow only; keep media engines separate, mask customer information and require approval before any publish/upload action.
5. **Market and growth research:** Last 30 Days + Marketing Skills + Claude SEO + Paid Ads. Research-only. Source coverage, exact dates, credentials, partner integrations and account permissions must be reviewed before activation.

## Explicit non-adoptions

- No mass installation of the 15 repositories.
- No copying of Scrolltide's restricted library builds/assets.
- No Sprite Stacking code/assets until licence verification.
- No automatic social scraping, paid SEO data API, advertising account connection, budget change, campaign publication or external connector setup.
- No video-generation dependencies in the AXIVESTRA core runtime.
- No claim that skills are activated merely because their names appear in the catalogue.

## Validation

The catalogue test validates 15 unique repository entries, non-empty source links, licence status, adoption guardrails and five workflows referencing known skills. The browser acceptance test covers navigation, search, category filtering and the catalogue's licence boundary.

