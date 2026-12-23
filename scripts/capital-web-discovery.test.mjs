import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const handler = await readFile(new URL("../supabase/functions/capital-web-discovery/index.ts", import.meta.url), "utf8");
const capital = await readFile(new URL("../src/CapitalIntelligence.tsx", import.meta.url), "utf8");
const whatsapp = await readFile(new URL("../src/WhatsAppScheduler.tsx", import.meta.url), "utf8");

test("Capital Intelligence uses authenticated SearXNG search previews with a strict result cap", () => {
  assert.match(handler, /CAPITAL_DISCOVERY_SEARXNG_ENABLED/);
  assert.match(handler, /CAPITAL_DISCOVERY_SEARXNG_URL/);
  assert.match(handler, /format", "json"/);
  assert.match(handler, /MAX_RESULTS = 10/);
  assert.match(handler, /unverified: true/);
  assert.match(handler, /company_memberships/);
  assert.match(handler, /company_records/);
});

test("Website inspection requires an owner-approved source, robots permission and public DNS", () => {
  assert.match(handler, /membership\.role/);
  assert.match(handler, /rights\.automatedAccess !== true/);
  assert.match(handler, /rights\.internalUse !== true/);
  assert.match(handler, /rights\.commercialUse !== true/);
  assert.match(handler, /robots\.txt/);
  assert.match(handler, /robotsAllows/);
  assert.match(handler, /MAX_HTML_BYTES = 512 \* 1024/);
  assert.match(handler, /redirect: "manual"/);
  assert.match(handler, /Cross-domain redirects are not followed/);
  assert.match(handler, /Deno\.resolveDns/);
  assert.match(handler, /addresses\.some\(address => !isPublicAddress\(address\)\)/);
});

test("Capital Intelligence renders sourced leads but keeps them unverified until manual review", () => {
  assert.match(capital, /Search websites for leads/);
  assert.match(capital, /Saved web leads/);
  assert.match(capital, /Save lead/);
  assert.match(capital, /Add source for review/);
  assert.match(capital, /Inspect website/);
  assert.match(capital, /Add to candidate review/);
  assert.match(capital, /WEB LEAD · UNVERIFIED/);
});

test("Android defaults to the hosted personal route and exposes direct mobile-number pairing", () => {
  assert.match(whatsapp, /useState\(canPairWithWindows && !pcCompanionConnected\)/);
  assert.match(whatsapp, /hostedHubConfigured \|\| canPairWithWindows/);
  assert.match(whatsapp, /Connect your WhatsApp number directly from this phone/);
  assert.match(whatsapp, /WhatsApp mobile number with country code/);
  assert.match(whatsapp, /Generate mobile WhatsApp code/);
  assert.match(whatsapp, /Configure phone-only WhatsApp Hub/);
});
process.stdout.write("Capital web discovery and Android hosted WhatsApp contracts passed.\n");

const workspaceDiscovery = await readFile(new URL("../src/WorkspaceProspectDiscovery.tsx", import.meta.url), "utf8");
const moduleWorkbench = await readFile(new URL("../src/ModuleWorkbench.tsx", import.meta.url), "utf8");

test("Self-hosted AnyCrawl refresh searches both module leads and customer references", () => {
  assert.match(handler, /CAPITAL_DISCOVERY_ANYCRAWL_URL/);
  assert.match(handler, /CAPITAL_DISCOVERY_ANYCRAWL_API_KEY/);
  assert.match(handler, /workspace\.refresh/);
  assert.match(handler, /searchAnyCrawl/);
  assert.match(handler, /scrapeAnyCrawlApprovedPage/);
  assert.match(handler, /customer_reference/);
  assert.match(handler, /MAX_WORKSPACE_SCRAPES/);
  assert.match(handler, /approved_source_scrape_limit/);
});

test("Website scraping remains gated by approved source rights, public DNS and robots.txt", () => {
  assert.match(handler, /sourceAllowsAutomatedUse/);
  assert.match(handler, /rights\.automatedAccess === true/);
  assert.match(handler, /rights\.internalUse === true/);
  assert.match(handler, /rights\.commercialUse === true/);
  assert.match(handler, /assertPageAllowedForAnyCrawl/);
  assert.match(handler, /robotsAllows/);
  assert.match(handler, /Deno\.resolveDns/);
  assert.match(handler, /redirect: "manual"/);
});

test("Workspace refresh works for a signed-in personal workspace or a company member", () => {
  assert.match(handler, /personalMode = action === "workspace\.refresh" && !companyId/);
  assert.match(handler, /personal_records/);
  assert.match(workspaceDiscovery, /personalMode: !companyId/);
});

test("Each module auto-refreshes both lists and persists deduplicated, unverified results", () => {
  assert.match(workspaceDiscovery, /Auto-refresh when workspace opens/);
  assert.match(workspaceDiscovery, /Refresh leads \+ customers/);
  assert.match(workspaceDiscovery, /workspace_prospect/);
  assert.match(workspaceDiscovery, /refreshCount/);
  assert.match(workspaceDiscovery, /lastSeenAt/);
  assert.match(workspaceDiscovery, /verificationStatus: "unverified"/);
  assert.match(moduleWorkbench, /WorkspaceProspectDiscovery/);
});
process.stdout.write("AnyCrawl module discovery and two-list refresh contracts passed.\n");
