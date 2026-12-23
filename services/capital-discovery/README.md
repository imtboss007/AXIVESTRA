# AXIVESTRA Capital Web Discovery

Capital Intelligence uses self-hosted SearXNG for public-web search previews and an authenticated Supabase Edge Function for controlled website inspection. No paid search API key is required.

## 1. Deploy SearXNG

The official SearXNG documentation recommends its Docker Compose instancing template:

\`\`\`bash
mkdir -p searxng/core-config
cd searxng
curl -fsSL -O https://raw.githubusercontent.com/searxng/searxng/master/container/docker-compose.yml
curl -fsSL -O https://raw.githubusercontent.com/searxng/searxng/master/container/.env.example
cp -i .env.example .env
\`\`\`

Edit the environment file with your own strong secret and public HTTPS base URL, then configure \`core-config/settings.yml\` with JSON output enabled:

\`\`\`yaml
use_default_settings: true
search:
  formats:
    - html
    - json
server:
  debug: false
  limiter: true
  image_proxy: true
\`\`\`

Start the official Compose stack with \`docker compose up -d\`. Put it behind an HTTPS reverse proxy and restrict access to the SearXNG administration interface. Do not expose the internal container port directly to the public internet. See the current [official SearXNG container guide](https://docs.searxng.org/admin/installation-docker.html) and review its Compose and environment templates before each upgrade.

## 2. Configure Supabase

Set the following server secrets in the AXIVESTRA Supabase project:

- \`CAPITAL_DISCOVERY_SEARXNG_ENABLED=true\`
- \`CAPITAL_DISCOVERY_SEARXNG_URL=https://your-private-searxng.example\`
- \`CAPITAL_DISCOVERY_SEARXNG_BEARER_TOKEN\` only when your reverse proxy requires it.

Deploy the function:

\`\`\`bash
supabase functions deploy capital-web-discovery
\`\`\`

The function uses the signed-in user's JWT and checks company membership. Search is limited to members who can write; website inspection requires owner/admin plus an approved source record with automated, internal and commercial rights explicitly set to true.

## 3. Workflow

1. Open Capital Intelligence → Discovery & Matching.
2. Search by investor/fund type, keywords and region.
3. Save result cards to **Saved web leads**. Search previews are always unverified.
4. On a lead, choose **Add source for review**. Review the website's terms and licence; enter its terms URL and select only rights that are explicitly granted.
5. Submit the source and have an owner/admin approve it.
6. For an automated source, AXIVESTRA can inspect one page on that exact hostname. It first checks \`robots.txt\`; disallowed pages, redirects to another hostname, non-HTML pages, private/reserved DNS addresses and pages over 512 KB are rejected.
7. Review the extracted title, description, headings and structured organisation metadata. Then add the lead to the source-linked candidate review queue. It remains unverified until a human qualifies it and explicitly promotes it.

## Scope and safety

- Search returns at most ten HTTPS public-web result previews. It does not scrape LinkedIn, Facebook, Instagram, X/Twitter or TikTok pages.
- The site inspector fetches one user-selected page only. It does not spider links or build contact lists from personal profiles.
- It does not infer ticket sizes, sectors, stages, investment availability, emails or personal phone numbers.
- Page text is not bulk stored. AXIVESTRA stores the source URL and the small, user-reviewed extraction summary with its timestamp.
- A SearXNG search result is not a licence to crawl the destination site. Every inspected domain needs its own owner/admin rights approval and robots.txt permission.
- The SearXNG endpoint is disabled until the server secrets are configured; an unconfigured app displays a setup-required state rather than fabricating leads.
