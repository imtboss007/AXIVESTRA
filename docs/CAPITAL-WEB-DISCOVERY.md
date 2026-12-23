# AXIVESTRA — module leads, customer references and website scraping

## What changed

AXIVESTRA now has one reusable **Leads & customer references** panel in every asset workspace, including the separately-rendered Sharing Property workspace, and a central workspace selector in Capital Intelligence.

Each refresh performs two separate public-web searches for the selected module:

1. **Leads:** module-specific businesses, organisations, providers, listings and opportunities.
2. **Customer references:** public customer/client pages, case studies, projects, deployments and success stories.

The panel auto-refreshes when that workspace is opened by default; the user can turn that option off or press **Refresh leads + customers** manually. Results are deduplicated by workspace, prospect type and canonical source URL. A repeat result updates its last-seen timestamp and refresh count rather than creating another record.

Results are stored in the existing `capitalIntelligence` collection as `workspace_prospect` records. They therefore use AXIVESTRA's existing local-first and personal/company cloud-sync path and are included in Capital Intelligence JSON backups.

## Open-source scraper

The active integration is **self-hosted AnyCrawl**:

- Repository: https://github.com/any4ai/AnyCrawl
- License: MIT
- Search: `POST /v1/search`
- Website extraction: `POST /v1/scrape`
- Crawler runtime: AnyCrawl's open-source Cheerio engine for approved HTML pages.

AXIVESTRA calls the self-hosted endpoint only. It does not call the paid AnyCrawl hosted service.

The refresh action issues separate Google SERP queries through the self-hosted AnyCrawl API. Search results are previews; they are not proof that AXIVESTRA has permission to scrape a site.

## Rights and scraping workflow

1. The refresh saves public-web lead and customer-reference previews with source URL, snippet, provider and timestamps. They remain **unverified**.
2. A new result can create a pending source-rights review record for its domain.
3. A company owner/admin (or the personal-workspace owner) must review the website's terms and licence and explicitly approve automated access, internal use and commercial use. Those rights are separate from a search result and from robots.txt.
4. On the next refresh, AXIVESTRA checks public DNS, the exact approved hostname, robots.txt permission for `AXIVESTRAResearchBot`, redirects, HTTP status, content type and the page-size limit before asking AnyCrawl to scrape that approved page.
5. It stores a bounded extraction summary (title, description, structured organisation names and a small customer-evidence excerpt), not a copy of the full website.
6. A search lead or customer-reference result remains unverified until a human reviews it. AXIVESTRA does not automatically create contacts, investors, customers or property records from a search hit.

The search adapter excludes personal social-network hosts. It does not harvest personal email addresses, personal phone numbers or personal-profile data. It does not spider every link on a new website. Only an explicitly approved, robots-allowed source URL is scraped.

## Personal and company workspaces

- Company mode verifies the signed-in user's company membership and blocks read-only members.
- Personal mode uses the authenticated user's personal-record source catalogue and the existing personal workspace sync.
- Both modes keep the API key server-side in Supabase Edge Function secrets. No AnyCrawl credential is sent to the browser.

## Server setup

Follow the deployment steps in `services/capital-discovery/README.md`. The feature is not considered live until the self-hosted AnyCrawl endpoint and its API key are configured in the AXIVESTRA Supabase project and the Edge Function has been deployed.

## Operational limits

- Up to 8 search previews are requested per prospect type per workspace refresh.
- Up to 12 approved pages are scraped per refresh.
- Scraped pages are bounded to 512 KB and one exact approved hostname.
- A blocked robots rule, unapproved source, cross-host redirect, non-HTML response, private/reserved DNS destination or scrape failure is reported as a status; AXIVESTRA does not fabricate extracted data.
- Customer references are evidence candidates, not proof of a commercial relationship until a human verifies them.
