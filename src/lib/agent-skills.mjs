export const agentSkillCategories = [
  "All",
  "Design & UI",
  "Research & Growth",
  "Writing & Documents",
  "Visual & Video",
  "Creative Engineering"
];

export const agentSkills = [
  {
    id: "anthropic-skills",
    name: "Anthropic Skills",
    repo: "anthropics/skills",
    category: "Writing & Documents",
    summary: "Reference skills for repeatable document, spreadsheet, presentation and specialist workflows.",
    license: "Per-skill; document skills Apache-2.0",
    licenseNote: "The repository contains multiple skill folders with their own licensing. The README identifies docx, PDF, PPTX and XLSX skills as Apache-2.0; verify the individual folder before copying any other skill.",
    adoption: "Adopt selected patterns",
    axivestraUse: "Use the document skill patterns as a reference for evidence-aware DOCX, PDF, PPTX and XLSX workflows. Preserve AXIVESTRA's existing document pipeline rather than bulk-copying the repository.",
    guardrail: "Examples are educational; validate output and preserve source evidence before relying on generated documents.",
    installCommand: "/plugin marketplace add anthropics/skills\n/plugin install document-skills@anthropic-agent-skills",
    prompt: "Review AXIVESTRA's existing document pipeline against the official Anthropic document-skill patterns. Identify concrete gaps in import, extraction, structure preservation, export and validation. Do not replace working code or add dependencies without a measured need. Preserve source provenance and make every unsupported extraction explicit.",
    sourceUrl: "https://github.com/anthropics/skills"
  },
  {
    id: "impeccable",
    name: "Impeccable",
    repo: "pbakaus/impeccable",
    category: "Design & UI",
    summary: "A design vocabulary and critique/audit workflow for improving agent-built interfaces and reducing generic UI patterns.",
    license: "Apache-2.0",
    licenseNote: "Repository metadata declares Apache-2.0.",
    adoption: "Adopt review method",
    axivestraUse: "Apply its critique and audit mindset to AXIVESTRA's real screens: information hierarchy, responsive layout, accessibility, theming and unnecessary decoration.",
    guardrail: "Use as a reviewer, not as an instruction to redesign every screen or copy its assets.",
    installCommand: "npx impeccable install",
    prompt: "Audit the current AXIVESTRA screen as a production product designer. Inspect actual source and runtime. Rank only defects that affect hierarchy, readability, interaction, accessibility, theme consistency, responsiveness or task completion. Propose the smallest coherent fixes, implement only verified improvements, and add focused tests. Avoid decorative AI-style patterns.",
    sourceUrl: "https://github.com/pbakaus/impeccable"
  },
  {
    id: "hyperframes",
    name: "HyperFrames",
    repo: "heygen-com/hyperframes",
    category: "Visual & Video",
    summary: "An open-source HTML-to-video workflow for creating, editing and rendering video scenes for agent workflows.",
    license: "Apache-2.0",
    licenseNote: "Repository metadata declares Apache-2.0. Current README specifies Node.js >=22.19 for its toolchain.",
    adoption: "Optional separate toolchain",
    axivestraUse: "Potentially useful for product demos, release explainers and training clips; it is not required for the AXIVESTRA desktop or Android runtime.",
    guardrail: "Keep video tooling out of the core app bundle. Evaluate its runtime size and media dependencies before creating a separate optional build workflow.",
    installCommand: "npx skills add heygen-com/hyperframes",
    prompt: "Plan a local-only AXIVESTRA product walkthrough using HyperFrames. Use only verified UI states and real product behavior, do not expose customer data, do not upload footage, and do not add the video runtime to the core app. Produce a separate optional workflow proposal with dependencies, build size and output checks.",
    sourceUrl: "https://github.com/heygen-com/hyperframes"
  },
  {
    id: "last30days",
    name: "Last 30 Days",
    repo: "mvanhorn/last30days-skill",
    category: "Research & Growth",
    summary: "An agent research skill that aggregates recent public discussion and engagement signals across multiple sources.",
    license: "MIT",
    licenseNote: "Repository metadata declares MIT. The README says some sources work immediately while X, YouTube, TikTok and additional sources may require keys, browser sessions or setup.",
    adoption: "Research only",
    axivestraUse: "Could support a separately approved market-research brief for a company, sector or competitor; no public-social feed is connected to AXIVESTRA.",
    guardrail: "Do not promise all-source access without credentials. Verify source dates, platform terms, citations and coverage; never treat social engagement as verified financial or legal evidence.",
    installCommand: "npx skills add mvanhorn/last30days-skill -g",
    prompt: "Prepare a last-30-days market signal brief for the specified company or sector. Separate source facts, user opinions and model interpretation. Include publication dates, event dates, direct source links, collection gaps and any required account/API setup. Do not invent coverage or present social sentiment as verified fact.",
    sourceUrl: "https://github.com/mvanhorn/last30days-skill"
  },
  {
    id: "humanizer",
    name: "Humanizer",
    repo: "blader/humanizer",
    category: "Writing & Documents",
    summary: "An editorial skill that rewrites AI-sounding English prose into clearer, more natural writing.",
    license: "MIT",
    licenseNote: "Repository metadata declares MIT. The repository describes an editorial rewrite workflow for human readers.",
    adoption: "Adopt editorial checks",
    axivestraUse: "Use as a final clarity pass on reports, emails, summaries and presentations without changing legal, financial or factual meaning.",
    guardrail: "Never alter names, dates, amounts, quotations, citations, defined terms or uncertainty. This is not a way to bypass AI detectors.",
    installCommand: "npx skills add blader/humanizer",
    prompt: "Edit the supplied AXIVESTRA draft for clear, natural professional English. Preserve every factual assertion, name, date, amount, quotation, legal term, citation and qualification exactly. Do not add facts, remove necessary caveats, fabricate a personal voice or claim that the text is human-authored.",
    sourceUrl: "https://github.com/blader/humanizer"
  },
  {
    id: "marketing-skills",
    name: "Marketing Skills",
    repo: "coreyhaines31/marketingskills",
    category: "Research & Growth",
    summary: "A collection of agent skills for conversion optimisation, copywriting, SEO, analytics and growth engineering.",
    license: "MIT",
    licenseNote: "Repository metadata and README declare MIT. The project discloses verified-partner funding and optional account/tool integrations.",
    adoption: "Optional marketing workflow",
    axivestraUse: "Useful for AXIVESTRA's own product website, onboarding copy, positioning and conversion review; not part of asset-record processing.",
    guardrail: "Keep partner tools optional. Do not imply marketing analytics or account access exists until a source is connected and tested.",
    installCommand: "npx skills add coreyhaines31/marketingskills",
    prompt: "Create an evidence-based marketing improvement brief for AXIVESTRA. Use the supplied product facts only. Separate observed evidence from hypotheses, state the target audience, rank experiments by effort and measurable outcome, and do not invent testimonials, customer counts or conversion data.",
    sourceUrl: "https://github.com/coreyhaines31/marketingskills"
  },
  {
    id: "knowledge-work",
    name: "Knowledge Work Plugins",
    repo: "anthropics/knowledge-work-plugins",
    category: "Writing & Documents",
    summary: "Role-based Claude plugins that bundle skills, connectors, slash commands and sub-agents for knowledge work.",
    license: "Apache-2.0",
    licenseNote: "Repository metadata declares Apache-2.0. Its README says the repository hosts Anthropic's own plugins and lists integrations with external services.",
    adoption: "Reference only",
    axivestraUse: "Borrow role-specific workflow structure for sales, product, marketing and support procedures where it fits AXIVESTRA's existing approvals and audit trail.",
    guardrail: "Connectors require separate account access and permissions. No Slack, CRM, Microsoft 365 or other connector was added to AXIVESTRA.",
    installCommand: "/plugin marketplace add anthropics/knowledge-work-plugins",
    prompt: "Map the selected knowledge-work procedure to an AXIVESTRA workflow. Identify inputs, decisions, source records, approval points, audit events and outputs. Do not assume a third-party connector is configured. Keep human approval for consequential actions.",
    sourceUrl: "https://github.com/anthropics/knowledge-work-plugins"
  },
  {
    id: "claude-seo",
    name: "Claude SEO",
    repo: "AgriciDaniel/claude-seo",
    category: "Research & Growth",
    summary: "A specialist SEO audit skill set covering technical SEO, structured data, local SEO and AI-search readiness.",
    license: "MIT",
    licenseNote: "Repository metadata and README declare MIT. The README discloses optional paid live-data integrations, including a DataForSEO partnership.",
    adoption: "Optional website audit",
    axivestraUse: "Could audit AXIVESTRA's public product website and documentation. It does not improve private asset data or verify property records.",
    guardrail: "Start with a local/static audit. Do not enable optional paid APIs or share analytics/search-console credentials without explicit approval.",
    installCommand: "/plugin marketplace add AgriciDaniel/claude-seo\n/plugin install claude-seo@agricidaniel-claude-seo",
    prompt: "Audit only AXIVESTRA's public website and public documentation for technical SEO, accessibility, structured data and page quality. Use available source evidence, separate measured results from recommendations, and do not enable paid keyword/backlink services or connect accounts.",
    sourceUrl: "https://github.com/AgriciDaniel/claude-seo"
  },
  {
    id: "frontend-slides",
    name: "Frontend Slides",
    repo: "zarazhangrui/frontend-slides",
    category: "Visual & Video",
    summary: "A coding-agent skill for distinctive HTML presentations and conversion of PowerPoint content into web slides.",
    license: "MIT",
    licenseNote: "GitHub repository metadata declares MIT. The README describes self-contained HTML output and optional template packs.",
    adoption: "Adopt presentation method",
    axivestraUse: "Use its visual-style discovery and anti-generic presentation approach for AXIVESTRA portfolio, diligence and product review decks.",
    guardrail: "Keep source data accurate and preserve the existing PPTX export path. Review optional template-pack licences separately before copying templates.",
    installCommand: "/plugin marketplace add https://github.com/zarazhangrui/frontend-slides\n/plugin install frontend-slides@frontend-slides",
    prompt: "Create a clear 16:9 AXIVESTRA presentation from the supplied records. Choose a distinctive style based on the audience and evidence density. Every metric must reconcile to source records; label assumptions and missing data. Keep text readable, slides accessible and avoid generic AI templates.",
    sourceUrl: "https://github.com/zarazhangrui/frontend-slides"
  },
  {
    id: "paid-ads",
    name: "Paid Ads",
    repo: "AgriciDaniel/claude-ads",
    category: "Research & Growth",
    summary: "A paid-media operations skill for evidence-based audits across twelve advertising platforms.",
    license: "MIT",
    licenseNote: "Repository metadata and README declare MIT. The README says it is read-only by default and gates account changes behind explicit approval, a diff preview and rollback checks.",
    adoption: "Research only",
    axivestraUse: "Only relevant if AXIVESTRA later runs its own approved advertising campaigns and the owner supplies account exports.",
    guardrail: "No live advertising accounts, credentials, budget edits or campaign changes are connected or authorised.",
    installCommand: "/plugin install paid-ads --marketplace agricidaniel/claude-ads",
    prompt: "Audit only the supplied advertising exports. Reconcile date range, currency, timezone and campaign IDs. Return evidence-backed findings and unknowns. Do not connect to accounts, change budgets, pause campaigns or launch ads. Any later account action needs a separate explicit approval.",
    sourceUrl: "https://github.com/AgriciDaniel/claude-ads"
  },
  {
    id: "antialgorithm",
    name: "Antialgorithm",
    repo: "mankidev/antialgorithm",
    category: "Creative Engineering",
    summary: "A creativity skill that identifies the obvious first idea and deliberately explores less predictable alternatives.",
    license: "MIT",
    licenseNote: "Repository README identifies the project as MIT licensed.",
    adoption: "Adopt ideation method",
    axivestraUse: "Use when inventing product workflows, visual concepts, onboarding and distinctive presentation directions.",
    guardrail: "Novelty is not proof of usability. Score alternatives against user need, accessibility, feasibility and evidence before implementation.",
    installCommand: "npx skills add mankidev/antialgorithm",
    prompt: "For the requested AXIVESTRA problem, first state the obvious default solution. Then generate at least five genuinely different alternatives grounded in the product's real users and constraints. Explain what each improves, costs and risks. Select only an option that wins on user value and feasibility, not novelty alone.",
    sourceUrl: "https://github.com/mankidev/antialgorithm"
  },
  {
    id: "scrolltide",
    name: "Scrolltide AI Studio",
    repo: "scrolltide/ai-studio-skill",
    category: "Design & UI",
    summary: "A scroll-driven web design skill with working scene patterns and scripted desktop/phone scroll checkpoints.",
    license: "Mixed: MIT skill; restricted example builds/assets",
    licenseNote: "The repository LICENSE applies MIT to the skill instructions, patterns and scripts, but reserves the bundled library builds and downloaded assets from redistribution as templates or libraries.",
    adoption: "Optional marketing-site inspiration",
    axivestraUse: "Study its checkpoint-testing discipline for an optional public-facing product microsite, not for AXIVESTRA's everyday record workspace.",
    guardrail: "Do not copy, bundle or redistribute the restricted library builds/assets. The separate Scrolltide MCP is a paid service and is not connected.",
    installCommand: "npx skills add https://github.com/scrolltide/ai-studio-skill --skill scrolltide-ai-studio",
    prompt: "Explore one scroll-driven concept for an optional AXIVESTRA public product page. Do not alter the core workspace. Use original assets only, provide reduced-motion and keyboard alternatives, test desktop and phone at 0/25/50/75/100 percent scroll, and do not use Scrolltide's restricted library builds or assets.",
    sourceUrl: "https://github.com/scrolltide/ai-studio-skill"
  },
  {
    id: "visualize",
    name: "Visualize",
    repo: "careerhackeralex/visualize",
    category: "Visual & Video",
    summary: "A natural-language skill for creating self-contained HTML dashboards, diagrams, infographics and slide decks.",
    license: "MIT",
    licenseNote: "GitHub repository metadata declares MIT. Its README describes optional CDN libraries such as Chart.js, D3, Mermaid, Three.js and Leaflet.",
    adoption: "Adopt visual decision method",
    axivestraUse: "Use the representation-selection approach when turning AXIVESTRA portfolio, workflow and relationship data into readable visual explanations.",
    guardrail: "Default to the app's existing SVG/HTML primitives and local data. Do not add a CDN, 3D library or external script without a measured requirement.",
    installCommand: "npx skills add careerhackeralex/visualize",
    prompt: "Visualize the supplied AXIVESTRA data using the representation that best answers the question: chart, flow, timeline, comparison, map or dashboard. Use only supplied values, keep formulas traceable, handle missing values honestly, and prefer self-contained SVG/HTML without external CDN dependencies.",
    sourceUrl: "https://github.com/careerhackeralex/visualize"
  },
  {
    id: "shorts-studio",
    name: "Shorts Studio",
    repo: "bloxy-studios/shorts-studio",
    category: "Visual & Video",
    summary: "A local-first agent workflow for turning long videos or recordings into polished vertical shorts with captions and measured QA.",
    license: "MIT",
    licenseNote: "GitHub repository metadata declares MIT. Its README lists a separate local engine and prerequisites including Bun, Node 22+, FFmpeg, uv and cmake.",
    adoption: "Optional separate media toolchain",
    axivestraUse: "Potentially useful for optional AXIVESTRA product tutorials and launch clips; not part of the core application.",
    guardrail: "The skill folders alone do not include the full engine. Keep models/media local by default and verify resource footprint before adoption.",
    installCommand: "npx skills add bloxy-studios/shorts-studio",
    prompt: "Plan a short AXIVESTRA product tutorial from user-provided footage only. Do not upload or publish it. Show the storyboard and clip choices for approval, retain captions and source context, and verify final render quality before delivery. Keep the Shorts Studio engine separate from the core AXIVESTRA build.",
    sourceUrl: "https://github.com/bloxy-studios/shorts-studio"
  },
  {
    id: "sprite-stacking",
    name: "Sprite Stacking",
    repo: "danielwh2/sprite-stacking",
    category: "Creative Engineering",
    summary: "A skill that converts four orthographic pixel-art views into a rotatable faux-3D sprite using stacked flat layers.",
    license: "Not verified",
    licenseNote: "The repository is publicly discoverable, but this audit could not confirm its licence from GitHub metadata or the accessible repository files.",
    adoption: "Research only",
    axivestraUse: "Could be useful for optional pixel-art illustrations or demo assets, but it has no direct role in asset records, valuations or evidence workflows.",
    guardrail: "Do not copy, vendor or redistribute the skill code/assets until the repository licence and asset rights are verified.",
    installCommand: "npx skills add danielwh2/sprite-stacking",
    prompt: "Evaluate whether a faux-3D pixel-art sprite would add real value to an optional AXIVESTRA illustration or marketing asset. Do not modify production UI. Verify the repository licence and every input asset before implementation. If licence rights remain unclear, create no derivative from its source.",
    sourceUrl: "https://github.com/danielwh2/sprite-stacking"
  }
];

export const agentSkillWorkflows = [
  {
    id: "design-quality",
    title: "Product design quality pass",
    skills: ["impeccable", "antialgorithm"],
    summary: "Audit one real screen, then explore only a few materially different fixes.",
    prompt: "Use Impeccable's critique/audit method and Antialgorithm's divergent-idea method on the selected AXIVESTRA screen. Inspect the existing code and runtime first. Identify the top usability and accessibility defects, propose five meaningfully different solutions, choose the smallest feasible improvement, implement it and add focused desktop/mobile tests. Preserve working behavior and avoid decorative redesign."
  },
  {
    id: "data-to-decision",
    title: "Data to decision visual",
    skills: ["visualize", "frontend-slides", "anthropic-skills"],
    summary: "Turn verified records into an explainable diagram, dashboard or review deck.",
    prompt: "Use the Visualize and Frontend Slides approaches with the existing AXIVESTRA export/document pipeline. Select the clearest representation for the business question. Use only verified workspace records, reconcile every displayed total, label missing data and assumptions, preserve citations/provenance, and produce an accessible review artifact. Do not add external CDNs or duplicate the existing exporter."
  },
  {
    id: "client-ready-writing",
    title: "Client-ready writing review",
    skills: ["humanizer", "anthropic-skills", "knowledge-work"],
    summary: "Improve clarity while preserving legal, financial and evidentiary precision.",
    prompt: "Review the supplied AXIVESTRA client-facing document using the document-workflow and Humanizer editorial approaches. Preserve every name, date, amount, quotation, citation, legal proposition and uncertainty. Identify unsupported claims rather than smoothing them over. Return a redline-style summary and a clean version; do not invent evidence or commitments."
  },
  {
    id: "product-promo",
    title: "Product demo and short-form promo",
    skills: ["hyperframes", "shorts-studio", "scrolltide"],
    summary: "A separate, optional local media workflow for approved product demonstrations.",
    prompt: "Plan a local-only AXIVESTRA product demo using HyperFrames or Shorts Studio. Keep the media runtime separate from the app. Use original product captures only, mask customer information, require storyboard and final-render approval, test a vertical and widescreen output, and respect reduced-motion/accessibility requirements. Do not upload or publish anything."
  },
  {
    id: "market-intelligence",
    title: "Market and growth research",
    skills: ["last30days", "marketing-skills", "claude-seo", "paid-ads"],
    summary: "A research-only workflow; sources and account access must be approved separately.",
    prompt: "Prepare an evidence-based market/growth brief for AXIVESTRA using only approved public sources and supplied account exports. Separate source facts, opinions and analysis. Include exact event and publication dates, citations, coverage gaps and required credentials. Do not activate paid APIs, connect advertising accounts, change budgets or claim a dataset is complete."
  }
];

export function findAgentSkill(id) {
  return agentSkills.find(skill => skill.id === id) || null;
}

export function filterAgentSkills({ query = "", category = "All" } = {}) {
  const needle = String(query).trim().toLocaleLowerCase("en-IN");
  return agentSkills.filter(skill =>
    (category === "All" || skill.category === category) &&
    (!needle || [skill.name, skill.repo, skill.summary, skill.axivestraUse, skill.category].join(" ").toLocaleLowerCase("en-IN").includes(needle))
  );
}
