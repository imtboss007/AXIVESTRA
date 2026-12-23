# AXIVESTRA self-hosted public-web discovery

AXIVESTRA uses **AnyCrawl** (MIT, open source) for two searches per workspace refresh and for scraping source-approved websites. Deploy AnyCrawl yourself; AXIVESTRA does not use the paid hosted AnyCrawl endpoint.

- Source: https://github.com/any4ai/AnyCrawl
- API: `POST /v1/search` and `POST /v1/scrape`
- Engine: `cheerio` for bounded HTML extraction.
- Cache bypass: AXIVESTRA sends `max_age: 0` for a fresh page fetch.

## 1. Deploy AnyCrawl

On a Linux host with Docker Engine and Docker Compose:

```bash
git clone https://github.com/any4ai/AnyCrawl.git
cd AnyCrawl
cp .env.example .env
```

Edit `.env` and set authentication on before starting the stack:

```dotenv
ANYCRAWL_API_AUTH_ENABLED=true
ANYCRAWL_API_PORT=8080
ANYCRAWL_HEADLESS=true
ANYCRAWL_KEEP_ALIVE=true
```

Use the official Compose file and its Redis, API and scrape-engine services:

```bash
docker compose up -d --build
docker compose ps
```

Generate a self-hosted API key from the API container:

```bash
docker compose exec api pnpm --filter api key:generate
```

Save the generated key in a password manager or deployment secret store. Do not commit it to Git, put it in `.env.example`, expose it in a browser setting, or paste it into AXIVESTRA source code.

Put the AnyCrawl API behind an HTTPS reverse proxy with authentication enabled. Make the HTTPS endpoint reachable from the AXIVESTRA Supabase Edge Function. Do not expose an unauthenticated container port directly to the public internet. Review AnyCrawl's current deployment guide and configuration before upgrades.

## 2. Configure AXIVESTRA Supabase secrets

From the AXIVESTRA project directory, set the base URL and generated key as server-side Edge Function secrets:

```bash
supabase secrets set \
  CAPITAL_DISCOVERY_ANYCRAWL_ENABLED=true \
  CAPITAL_DISCOVERY_ANYCRAWL_URL=https://crawler.example.com \
  CAPITAL_DISCOVERY_ANYCRAWL_API_KEY=REPLACE_WITH_GENERATED_SELF_HOSTED_KEY
```

Replace the example host and key with your own deployment values. The base URL must be a clean HTTPS URL with no embedded credentials, query string or fragment.

Deploy the discovery function:

```bash
supabase functions deploy capital-web-discovery
```

The browser sends only the action, workspace name, region and company context. The AnyCrawl URL and API key remain in Supabase secrets and are never returned to the client.

## 3. Workspace refresh behavior

Open any AXIVESTRA asset workspace or Capital Intelligence. The shared discovery panel is set to auto-refresh when the workspace opens. The control can be switched off, and **Refresh leads + customers** always runs both searches together.

Each run:
1. Searches module-specific business leads.
2. Searches public client/customer references and case-study evidence.
3. Stores or updates deduplicated `workspace_prospect` records in AXIVESTRA's existing Capital Intelligence collection.
4. Updates `firstSeenAt`, `lastSeenAt` and `refreshCount`.
5. Scrapes only a result whose exact hostname already has an approved automated source-rights record and passes the robots/DNS checks.

The default query region is India and can be changed on the panel. Each query returns at most eight previews; a maximum of twelve approved pages are scraped in one refresh.

## 4. Approve a source before scraping it

A first search result is a preview, not a licence. For a new domain, choose **Request source review** on the result. AXIVESTRA saves a pending source record in Capital Intelligence → Discovery & Matching.

A company owner/admin (or the owner of a personal workspace) must inspect the site's current terms and licence, enter the relevant terms URL and explicitly approve:
- automated access;
- internal use; and
- commercial use.

After approval, a later refresh can use AnyCrawl to scrape pages on that exact hostname. The function checks DNS addresses, robots.txt permission for `AXIVESTRAResearchBot`, redirect behavior, HTML content type and a 512 KB page limit. If any check fails, the record says why it was not scraped.

## 5. Data handling

- Search previews and scraped summaries remain marked **unverified** until a person reviews them.
- Customer references are candidates based on explicit customer/client/case-study evidence, not an assertion that AXIVESTRA has verified the commercial relationship.
- The app stores URLs, snippets, bounded extraction summaries and timestamps, not whole website copies.
- It does not scrape LinkedIn, Facebook, Instagram, X/Twitter or TikTok profile pages.
- It does not harvest personal email addresses, personal phone numbers or personal-profile data.
- It does not automatically convert an internet result into a contact, customer, investor or property record.
- Every refresh reports search errors, source approval waiting states, robots blocks and scrape failures; it does not turn a failed request into an empty-success message.

## 6. Optional legacy search preview

The original SearXNG `search.preview` action remains available to the older Capital Intelligence discovery screen. The new per-module **Refresh leads + customers** feature uses the self-hosted AnyCrawl connector above and does not require SearXNG.
