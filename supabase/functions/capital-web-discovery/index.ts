import { createClient } from "npm:@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Cache-Control": "no-store"
};
const MAX_RESULTS = 10;
const MAX_HTML_BYTES = 512 * 1024;
const MAX_WORKSPACE_SCRAPES = 12;
const SOCIAL_HOSTS = ["linkedin.com", "facebook.com", "instagram.com", "x.com", "twitter.com", "tiktok.com"];

function jsonResponse(status: number, body: Record<string, unknown>) {
  return new Response(JSON.stringify(body), { status, headers: { ...corsHeaders, "Content-Type": "application/json; charset=utf-8" } });
}
function defaultKeyFromJson(name: string): string {
  try { const value = JSON.parse(Deno.env.get(name) || "{}"); return value && typeof value.default === "string" ? value.default : ""; }
  catch { return ""; }
}
function cleanText(value: unknown, maximum = 500): string {
  return String(value ?? "").replace(/\s+/g, " ").trim().slice(0, maximum);
}
function safePublicHttpsUrl(value: string): URL {
  let url: URL;
  try { url = new URL(value); } catch { throw new Error("A valid HTTPS page URL is required."); }
  const host = url.hostname.toLowerCase();
  if (url.protocol !== "https:" || url.username || url.password || (url.port && url.port !== "443")) throw new Error("Only public HTTPS websites on the standard secure port can be inspected.");
  if (!host || host === "localhost" || host.endsWith(".localhost") || host.endsWith(".local") || host.endsWith(".internal") || /^\d{1,3}(?:\.\d{1,3}){3}$/.test(host) || host.includes(":")) {
    throw new Error("Private, local and direct-IP addresses cannot be inspected.");
  }
  return url;
}
function isPublicAddress(value: string): boolean {
  const address = value.toLowerCase().replace(/^\[|\]$/g, "");
  if (address.includes(":")) {
    if (address === "::" || address === "::1" || address.startsWith("fc") || address.startsWith("fd")
        || /^fe[89ab]/.test(address) || address.startsWith("ff") || address.startsWith("2001:db8")) return false;
    if (address.startsWith("::ffff:")) return isPublicAddress(address.slice(7));
    return true;
  }
  const octets = address.split(".").map(Number);
  if (octets.length !== 4 || octets.some(part => !Number.isInteger(part) || part < 0 || part > 255)) return false;
  const [a, b, c] = octets;
  if (a === 0 || a === 10 || a === 127 || a >= 224) return false;
  if (a === 100 && b >= 64 && b <= 127) return false;
  if (a === 169 && b === 254) return false;
  if (a === 172 && b >= 16 && b <= 31) return false;
  if (a === 192 && (b === 0 || b === 168)) return false;
  if (a === 192 && b === 0 && c === 2) return false;
  if (a === 198 && (b === 18 || b === 19)) return false;
  if (a === 198 && b === 51 && c === 100) return false;
  if (a === 203 && b === 0 && c === 113) return false;
  return true;
}

async function assertPublicDnsDestination(url: URL): Promise<void> {
  const queries = await Promise.all(["A", "AAAA"].map(async type => {
    try { return await Deno.resolveDns(url.hostname, type as "A" | "AAAA"); }
    catch (error) {
      if (/not found|no records|no data/i.test(String(error))) return [];
      throw new Error("The website host could not be resolved safely; inspection is blocked.");
    }
  }));
  const addresses = queries.flat();
  if (!addresses.length || addresses.some(address => !isPublicAddress(address))) {
    throw new Error("The website hostname resolves to a private, reserved or non-public address; inspection is blocked.");
  }
}

function isPreviewHostAllowed(host: string): boolean {
  const value = host.toLowerCase().replace(/^www\./, "");
  if (!value || SOCIAL_HOSTS.some(blocked => value === blocked || value.endsWith("." + blocked))) return false;
  try { safePublicHttpsUrl("https://" + host + "/"); return true; } catch { return false; }
}
function textFromHtml(value: string, maximum = 400): string {
  return value.replace(/<(script|style|svg|noscript)[\s\S]*?<\/\1>/gi, " ")
    .replace(/<!--[\s\S]*?-->/g, " ").replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/gi, " ").replace(/&amp;/gi, "&").replace(/&quot;/gi, "\"")
    .replace(/&#39;|&apos;/gi, "'").replace(/&lt;/gi, "<").replace(/&gt;/gi, ">")
    .replace(/\s+/g, " ").trim().slice(0, maximum);
}
function attribute(tag: string, name: string): string {
  const match = tag.match(new RegExp("\\b" + name + "\\s*=\\s*([\"'])(.*?)\\1", "i"));
  return match?.[2] || "";
}
function parseMeta(html: string, name: string): string {
  for (const match of html.matchAll(/<meta\b[^>]*>/gi)) {
    const key = attribute(match[0], "name") || attribute(match[0], "property");
    if (key.toLowerCase() === name.toLowerCase()) return textFromHtml(attribute(match[0], "content"), 800);
  }
  return "";
}
function parseStructuredOrganisations(html: string): Array<{ name: string; type: string; description: string }> {
  const found: Array<{ name: string; type: string; description: string }> = [];
  const seen = new Set<string>();
  const walk = (value: unknown, depth = 0) => {
    if (depth > 5 || found.length >= 6) return;
    if (Array.isArray(value)) { for (const item of value) walk(item, depth + 1); return; }
    if (!value || typeof value !== "object") return;
    const item = value as Record<string, unknown>;
    const types = (Array.isArray(item["@type"]) ? item["@type"] : [item["@type"]]).map(entry => String(entry || ""));
    const type = types.find(entry => /organization|corporation|investmentfund|financialservice|venturecapital/i.test(entry));
    const name = cleanText(item.name, 180);
    if (type && name && !seen.has(name.toLowerCase())) {
      seen.add(name.toLowerCase());
      found.push({ name, type, description: cleanText(item.description, 500) });
    }
    walk(item["@graph"], depth + 1); walk(item.mainEntity, depth + 1);
  };
  for (const match of html.matchAll(/<script\b[^>]*type\s*=\s*["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi)) {
    try { walk(JSON.parse(match[1])); } catch { /* malformed structured data is ignored */ }
    if (found.length >= 6) break;
  }
  return found;
}
function robotsAllows(robots: string, path: string): boolean {
  type Rule = { allow: boolean; pattern: string };
  const groups: Array<{ agents: string[]; rules: Rule[] }> = [];
  let current: { agents: string[]; rules: Rule[] } = { agents: [], rules: [] };
  for (const rawLine of robots.split(/\r?\n/)) {
    const line = rawLine.split("#", 1)[0].trim();
    if (!line) continue;
    const separator = line.indexOf(":");
    if (separator < 0) continue;
    const directive = line.slice(0, separator).trim().toLowerCase();
    const value = line.slice(separator + 1).trim();
    if (directive === "user-agent") {
      if (current.agents.length && current.rules.length) { groups.push(current); current = { agents: [], rules: [] }; }
      current.agents.push(value.toLowerCase());
    } else if ((directive === "allow" || directive === "disallow") && current.agents.length && value) {
      current.rules.push({ allow: directive === "allow", pattern: value });
    }
  }
  if (current.agents.length) groups.push(current);
  const specific = groups.filter(group => group.agents.some(agent => agent === "axivestraresearchbot"));
  const selected = specific.length ? specific : groups.filter(group => group.agents.includes("*"));
  const rules = selected.flatMap(group => group.rules);
  const matches = rules.filter(rule => {
    const escaped = rule.pattern.split("*").map(part => part.replace(/[\\^$.*+?()[\]{}|]/g, "\\$&")).join(".*");
    try { return new RegExp("^" + escaped).test(path); } catch { return false; }
  }).sort((a, b) => b.pattern.replace(/\*/g, "").length - a.pattern.replace(/\*/g, "").length);
  return !matches.length || matches[0].allow;
}
async function readTextLimited(response: Response, maxBytes: number): Promise<string> {
  const reader = response.body?.getReader();
  if (!reader) {
    const bytes = new Uint8Array(await response.arrayBuffer());
    if (bytes.byteLength > maxBytes) throw new Error("The website page is larger than the allowed 512 KB inspection limit.");
    return new TextDecoder().decode(bytes);
  }
  const chunks: Uint8Array[] = [];
  let total = 0;
  while (true) {
    const part = await reader.read();
    if (part.done) break;
    total += part.value.byteLength;
    if (total > maxBytes) { await reader.cancel(); throw new Error("The website page is larger than the allowed 512 KB inspection limit."); }
    chunks.push(part.value);
  }
  const merged = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) { merged.set(chunk, offset); offset += chunk.byteLength; }
  return new TextDecoder().decode(merged);
}
async function inspectApprovedPage(url: URL) {
  await assertPublicDnsDestination(url);
  const robotsUrl = new URL("/robots.txt", url.origin);
  await assertPublicDnsDestination(robotsUrl);
  const robotsResponse = await fetch(robotsUrl, { redirect: "manual", signal: AbortSignal.timeout(7000), headers: { "User-Agent": "AXIVESTRAResearchBot/1.0 (+source-governed public website inspection)" } });
  let robots = "";
  if (robotsResponse.status === 404) robots = "";
  else if (robotsResponse.status >= 200 && robotsResponse.status < 300) robots = await readTextLimited(robotsResponse, 256 * 1024);
  else throw new Error("The site's robots.txt could not be checked safely; inspection is blocked.");
  if (!robotsAllows(robots, url.pathname + url.search)) throw new Error("robots.txt disallows this page for AXIVESTRAResearchBot. No page content was fetched.");
  // Recheck immediately before the page fetch to narrow DNS-rebinding exposure.
  await assertPublicDnsDestination(url);
  const response = await fetch(url, { redirect: "manual", signal: AbortSignal.timeout(10000), headers: { "Accept": "text/html,application/xhtml+xml", "User-Agent": "AXIVESTRAResearchBot/1.0 (+source-governed public website inspection)" } });
  if (response.status >= 300 && response.status < 400) throw new Error("The page redirects. Add and approve the destination URL as a separate source before inspection.");
  if (!response.ok) throw new Error("The approved website returned HTTP " + response.status + ".");
  const finalUrl = safePublicHttpsUrl(response.url || url.toString());
  if (finalUrl.hostname.toLowerCase() !== url.hostname.toLowerCase()) throw new Error("Cross-domain redirects are not followed by AXIVESTRA.");
  const contentType = (response.headers.get("content-type") || "").toLowerCase();
  if (!contentType.includes("text/html") && !contentType.includes("application/xhtml+xml")) throw new Error("Only HTML pages are supported by the current website inspector.");
  const length = Number(response.headers.get("content-length") || 0);
  if (length > MAX_HTML_BYTES) throw new Error("The website page is larger than the allowed 512 KB inspection limit.");
  const html = await readTextLimited(response, MAX_HTML_BYTES);
  const title = textFromHtml(parseMeta(html, "og:title") || html.match(/<title\b[^>]*>([\s\S]*?)<\/title>/i)?.[1] || url.hostname, 220);
  const description = parseMeta(html, "description") || parseMeta(html, "og:description");
  const headings = [...html.matchAll(/<h[1-3]\b[^>]*>([\s\S]*?)<\/h[1-3]>/gi)].map(match => textFromHtml(match[1], 180)).filter(Boolean).slice(0, 8);
  return { url: url.toString(), title, description, headings, organisations: parseStructuredOrganisations(html), inspectedAt: new Date().toISOString(), robotsAllowed: true, contentType };
}


const MODULE_SEARCH_TERMS: Record<string, string> = {
  "Property Sale": "residential commercial property for sale real estate listings developers land transactions",
  "Property Loans": "property finance mortgage lenders loan against property secured lending",
  "JV / JDA / JD": "real estate joint venture joint development agreement landowner developer projects",
  "SR Rate Settlement": "property valuation guidance value settlement survey valuation services",
  "Agricultural Land": "agricultural land sale farmland buyers agribusiness land investment",
  "Commercial Land": "commercial land plots warehouses industrial property development",
  "Sharing Property": "co ownership property investment joint ownership property transfer",
  "Startup": "startup companies founders venture funding business opportunities",
  "Equity": "private equity investors shareholders equity funding transactions",
  "Unsecured Company Loan": "business loans unsecured company finance NBFC lenders",
  "Personal Loan": "personal loan lending providers banks NBFC finance",
  "Housing Loan": "home loans housing finance mortgage providers banks NBFC",
  "House Purchase": "houses apartments villas homes for sale real estate developers",
  "Litigation": "commercial litigation dispute resolution law firms legal services",
  "Fund & Portfolio Management": "private equity venture capital fund managers portfolio investments",
  "Investor Relations": "angel investors venture capital funds family offices investment mandates",
  "Compliance & KYC": "corporate compliance KYC due diligence beneficial ownership services",
  "WhatsApp Import Register": "business messaging customer relationship management WhatsApp commerce"
};
function buildWorkspaceSearchQuery(moduleName: string, description: string, region: string, type: "lead" | "customer_reference"): string {
  const terms = MODULE_SEARCH_TERMS[moduleName] || cleanText(moduleName + " " + description, 160);
  const intent = type === "lead"
    ? "companies businesses service providers listings opportunities"
    : "customers clients case studies projects deployments success stories";
  return cleanText([terms, intent, region, "official website"].filter(Boolean).join(" "), 260);
}
function extractCustomerEvidence(value: string): string {
  const text = textFromHtml(value, 12000);
  const match = /\b(customer|customers|client|clients|case stud(?:y|ies)|success stor(?:y|ies)|trusted by|implemented at|deployed at|used by|project reference)\b/i.exec(text);
  if (!match || match.index === undefined) return "";
  return cleanText(text.slice(Math.max(0, match.index - 130), Math.min(text.length, match.index + 340)), 520);
}
function sourceAllowsAutomatedUse(source: Record<string, unknown> | undefined): boolean {
  const rights = (source?.rights || {}) as Record<string, unknown>;
  return Boolean(source && source.kind === "source" && source.reviewStatus === "approved"
    && source.accessMode === "automated" && rights.automatedAccess === true
    && rights.internalUse === true && rights.commercialUse === true);
}
function matchingApprovedSource(sources: Array<Record<string, unknown>>, url: URL): Record<string, unknown> | undefined {
  return sources.find(source => {
    if (!sourceAllowsAutomatedUse(source)) return false;
    try { return safePublicHttpsUrl(String(source.url || "")).hostname.toLowerCase() === url.hostname.toLowerCase(); }
    catch { return false; }
  });
}
async function assertPageAllowedForAnyCrawl(url: URL): Promise<void> {
  await assertPublicDnsDestination(url);
  const robotsUrl = new URL("/robots.txt", url.origin);
  await assertPublicDnsDestination(robotsUrl);
  const robotsResponse = await fetch(robotsUrl, {
    redirect: "manual", signal: AbortSignal.timeout(7000),
    headers: { "User-Agent": "AXIVESTRAResearchBot/1.0 (+source-governed public website inspection)" }
  });
  let robots = "";
  if (robotsResponse.status === 404) robots = "";
  else if (robotsResponse.status >= 200 && robotsResponse.status < 300) robots = await readTextLimited(robotsResponse, 256 * 1024);
  else {
    await robotsResponse.body?.cancel();
    throw new Error("The site's robots.txt could not be checked safely; scraping is blocked.");
  }
  if (!robotsAllows(robots, url.pathname + url.search)) throw new Error("robots.txt disallows this page for AXIVESTRAResearchBot.");
  await assertPublicDnsDestination(url);
  const response = await fetch(url, {
    redirect: "manual", signal: AbortSignal.timeout(9000),
    headers: { "Accept": "text/html,application/xhtml+xml", "User-Agent": "AXIVESTRAResearchBot/1.0 (+source-governed public website inspection)" }
  });
  if (response.status >= 300 && response.status < 400) {
    await response.body?.cancel();
    throw new Error("The page redirects. Approve the destination hostname separately before scraping.");
  }
  if (!response.ok) {
    await response.body?.cancel();
    throw new Error("The approved website returned HTTP " + response.status + ".");
  }
  const finalUrl = safePublicHttpsUrl(response.url || url.toString());
  if (finalUrl.hostname.toLowerCase() !== url.hostname.toLowerCase()) {
    await response.body?.cancel();
    throw new Error("Cross-domain redirects are not followed by AXIVESTRA.");
  }
  const contentType = (response.headers.get("content-type") || "").toLowerCase();
  const contentLength = Number(response.headers.get("content-length") || 0);
  await response.body?.cancel();
  if (!contentType.includes("text/html") && !contentType.includes("application/xhtml+xml")) throw new Error("Only HTML pages are approved for website scraping.");
  if (contentLength > MAX_HTML_BYTES) throw new Error("The website page exceeds the 512 KB scraping limit.");
}
async function anyCrawlRequest(base: URL, apiKey: string, path: string, payload: Record<string, unknown>): Promise<Record<string, unknown>> {
  const endpoint = new URL(path, base);
  const response = await fetch(endpoint, {
    method: "POST", redirect: "manual", signal: AbortSignal.timeout(25000),
    headers: { "Authorization": "Bearer " + apiKey, "Content-Type": "application/json", "Accept": "application/json" },
    body: JSON.stringify(payload)
  });
  if (response.status >= 300 && response.status < 400) throw new Error("AnyCrawl endpoint redirected; use its canonical HTTPS base URL.");
  let parsed: Record<string, unknown>;
  try { parsed = await response.json() as Record<string, unknown>; }
  catch { throw new Error("AnyCrawl returned an invalid JSON response."); }
  if (!response.ok || parsed.success === false) {
    const status = response.status === 401 ? " (check the AnyCrawl API key)" : response.status === 402 ? " (the self-hosted service reported insufficient credits)" : "";
    throw new Error(cleanText(parsed.error || parsed.message || ("AnyCrawl HTTP " + response.status), 240) + status);
  }
  return parsed;
}
async function searchAnyCrawl(base: URL, apiKey: string, query: string, limit: number): Promise<Array<Record<string, unknown>>> {
  const payload = await anyCrawlRequest(base, apiKey, "/v1/search", {
    engine: "google", query, limit, pages: 1, lang: "en", country: "in", safe_search: 1
  });
  return Array.isArray(payload.data) ? payload.data as Array<Record<string, unknown>> : [];
}
async function scrapeAnyCrawlApprovedPage(base: URL, apiKey: string, url: URL) {
  await assertPageAllowedForAnyCrawl(url);
  const payload = await anyCrawlRequest(base, apiKey, "/v1/scrape", {
    url: url.toString(), engine: "cheerio", formats: ["html", "markdown"],
    only_main_content: true, timeout: 20000, max_age: 0, store_in_cache: true
  });
  const data = payload.data && typeof payload.data === "object" && !Array.isArray(payload.data)
    ? payload.data as Record<string, unknown>
    : Array.isArray(payload.data) && payload.data[0] && typeof payload.data[0] === "object"
      ? payload.data[0] as Record<string, unknown>
      : {};
  if (data.status && data.status !== "completed") throw new Error("AnyCrawl did not complete the page scrape.");
  const finalUrl = safePublicHttpsUrl(String(data.url || url.toString()));
  if (finalUrl.hostname.toLowerCase() !== url.hostname.toLowerCase()) throw new Error("AnyCrawl returned content from a different hostname; the result was discarded.");
  const html = typeof data.html === "string" ? data.html.slice(0, MAX_HTML_BYTES) : "";
  const markdown = typeof data.markdown === "string" ? cleanText(data.markdown, 8000) : "";
  const title = cleanText(data.title || (html.match(/<title\b[^>]*>([\s\S]*?)<\/title>/i)?.[1] || ""), 220) || url.hostname;
  const description = parseMeta(html, "description") || parseMeta(html, "og:description");
  const organisations = parseStructuredOrganisations(html);
  const evidence = extractCustomerEvidence(html || markdown);
  return {
    url: finalUrl.toString(), title, description, organisations,
    customerEvidenceExcerpt: evidence, customerEvidenceFound: Boolean(evidence),
    scrapedAt: new Date().toISOString(), robotsAllowed: true
  };
}
async function loadApprovedSources(admin: ReturnType<typeof createClient>, companyId: string, personalMode: boolean, userId: string): Promise<Array<Record<string, unknown>>> {
  let rows: Array<{ payload?: unknown }> = [];
  if (personalMode) {
    const { data, error } = await admin.from("personal_records").select("payload")
      .eq("user_id", userId).eq("record_type", "capital_intelligence").is("deleted_at", null);
    if (error) throw new Error("Could not load personal source-rights approvals.");
    rows = data || [];
  } else {
    const { data, error } = await admin.from("company_records").select("payload")
      .eq("company_id", companyId).eq("record_type", "capital_intelligence").is("deleted_at", null);
    if (error) throw new Error("Could not load company source-rights approvals.");
    rows = data || [];
  }
  return rows.map(row => row.payload).filter((row): row is Record<string, unknown> =>
    Boolean(row && typeof row === "object" && (row as Record<string, unknown>).kind === "source"));
}
async function runWorkspaceDiscovery(
  admin: ReturnType<typeof createClient>, companyId: string, personalMode: boolean, userId: string,
  moduleName: string, description: string, region: string, limit: number
) {
  const enabled = Deno.env.get("CAPITAL_DISCOVERY_ANYCRAWL_ENABLED") !== "false";
  const baseText = Deno.env.get("CAPITAL_DISCOVERY_ANYCRAWL_URL") || "";
  const apiKey = Deno.env.get("CAPITAL_DISCOVERY_ANYCRAWL_API_KEY") || "";
  if (!enabled || !baseText || !apiKey) throw new Error("Self-hosted AnyCrawl is not configured. Set CAPITAL_DISCOVERY_ANYCRAWL_URL and CAPITAL_DISCOVERY_ANYCRAWL_API_KEY in Supabase Edge Function secrets, then retry. AXIVESTRA does not call the paid hosted AnyCrawl API.");
  let base: URL;
  try {
    base = new URL(baseText);
    if (base.protocol !== "https:" || base.username || base.password || base.search || base.hash) throw new Error();
    base.pathname = base.pathname.replace(/\/+$/, "") + "/";
  } catch { throw new Error("CAPITAL_DISCOVERY_ANYCRAWL_URL must be a clean HTTPS self-hosted base URL."); }
  const safeRegion = cleanText(region || "India", 80) || "India";
  const queries = {
    leads: buildWorkspaceSearchQuery(moduleName, description, safeRegion, "lead"),
    customers: buildWorkspaceSearchQuery(moduleName, description, safeRegion, "customer_reference")
  };
  const [leadSearch, customerSearch] = await Promise.allSettled([
    searchAnyCrawl(base, apiKey, queries.leads, limit),
    searchAnyCrawl(base, apiKey, queries.customers, limit)
  ]);
  const warnings: string[] = [];
  const rawLeads = leadSearch.status === "fulfilled" ? leadSearch.value : [];
  const rawCustomers = customerSearch.status === "fulfilled" ? customerSearch.value : [];
  if (leadSearch.status === "rejected") warnings.push("Lead search: " + cleanText(leadSearch.reason?.message || leadSearch.reason, 180));
  if (customerSearch.status === "rejected") warnings.push("Customer-reference search: " + cleanText(customerSearch.reason?.message || customerSearch.reason, 180));
  if (leadSearch.status === "rejected" && customerSearch.status === "rejected") throw new Error("AnyCrawl could not complete either search. " + warnings.join(" "));
  const sources = await loadApprovedSources(admin, companyId, personalMode, userId);
  const scrapedCache = new Map<string, Record<string, unknown>>();
  let scrapedCount = 0;
  const collect = async (rows: Array<Record<string, unknown>>, type: "lead" | "customer_reference") => {
    const output: Array<Record<string, unknown>> = [];
    const seen = new Set<string>();
    for (const item of rows) {
      if (output.length >= limit) break;
      let url: URL;
      try { url = safePublicHttpsUrl(String(item.url || "")); } catch { continue; }
      if (!isPreviewHostAllowed(url.hostname)) continue;
      url.hash = "";
      const normalizedUrl = url.toString();
      if (seen.has(normalizedUrl)) continue;
      seen.add(normalizedUrl);
      const row: Record<string, unknown> = {
        title: cleanText(item.title || url.hostname, 220), url: normalizedUrl,
        domain: url.hostname.toLowerCase().replace(/^www\./, ""),
        snippet: cleanText(item.description || item.snippet || "", 700),
        source: cleanText(item.source || "AnyCrawl Google Search", 100),
        prospectType: type, scrapeStatus: "awaiting_source_approval",
        scrapedTitle: "", scrapedDescription: "", namedOrganisations: [],
        customerEvidenceFound: false, customerEvidenceExcerpt: "",
        robotsAllowed: false, scrapedAt: ""
      };
      const approvedSource = matchingApprovedSource(sources, url);
      if (!approvedSource) {
        output.push(row);
        continue;
      }
      if (scrapedCount >= MAX_WORKSPACE_SCRAPES) {
        row.scrapeStatus = "approved_source_scrape_limit";
        output.push(row);
        continue;
      }
      scrapedCount += 1;
      try {
        let scraped = scrapedCache.get(normalizedUrl);
        if (!scraped) {
          scraped = await scrapeAnyCrawlApprovedPage(base, apiKey, url);
          scrapedCache.set(normalizedUrl, scraped);
        }
        row.scrapeStatus = "scraped";
        row.scrapedTitle = scraped.title;
        row.scrapedDescription = scraped.description;
        row.namedOrganisations = scraped.organisations;
        row.customerEvidenceFound = scraped.customerEvidenceFound;
        row.customerEvidenceExcerpt = scraped.customerEvidenceExcerpt;
        row.robotsAllowed = true;
        row.scrapedAt = scraped.scrapedAt;
      } catch (error) {
        const reason = cleanText(error instanceof Error ? error.message : error, 240);
        row.scrapeStatus = /robots\.txt|robots|disallows/i.test(reason) ? "blocked_robots" : "scrape_failed";
        row.scrapeMessage = reason;
      }
      output.push(row);
    }
    return output;
  };
  const [leads, customerReferences] = await Promise.all([
    collect(rawLeads, "lead"), collect(rawCustomers, "customer_reference")
  ]);
  return {
    ok: true, provider: "AnyCrawl (self-hosted)", moduleName, region: safeRegion,
    refreshedAt: new Date().toISOString(), refreshId: crypto.randomUUID(),
    leads, customerReferences, scrapedCount,
    awaitingApprovalCount: leads.concat(customerReferences).filter(row => row.scrapeStatus === "awaiting_source_approval").length,
    warnings
  };
}

Deno.serve(async request => {
  if (request.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (request.method !== "POST") return jsonResponse(405, { ok: false, error: "Use POST to access capital web discovery." });
  const authorization = request.headers.get("Authorization") || "";
  if (!/^Bearer\s+\S+/i.test(authorization)) return jsonResponse(401, { ok: false, error: "Sign in to AXIVESTRA first." });
  const supabaseUrl = Deno.env.get("SUPABASE_URL") || "";
  const publicKey = Deno.env.get("SUPABASE_ANON_KEY") || defaultKeyFromJson("SUPABASE_PUBLISHABLE_KEYS");
  const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || defaultKeyFromJson("SUPABASE_SECRET_KEYS");
  if (!supabaseUrl || !publicKey || !serviceKey) return jsonResponse(503, { ok: false, error: "Capital web discovery is not configured on this Supabase project." });
  let body: Record<string, unknown>;
  try { body = await request.json(); } catch { return jsonResponse(400, { ok: false, error: "Request must contain valid JSON." }); }
  const companyId = String(body.companyId || "").trim();
  const action = String(body.action || "");
  const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
  const personalMode = action === "workspace.refresh" && !companyId;
  if (companyId && !uuidPattern.test(companyId)) return jsonResponse(400, { ok: false, error: "A valid AXIVESTRA company ID is required." });
  if (!companyId && !personalMode) return jsonResponse(400, { ok: false, error: "A signed-in personal workspace or valid AXIVESTRA company workspace is required." });
  if (action !== "search.preview" && action !== "site.inspect" && action !== "workspace.refresh") return jsonResponse(400, { ok: false, error: "Choose search.preview, site.inspect or workspace.refresh." });
  const token = authorization.replace(/^Bearer\s+/i, "");
  const userClient = createClient(supabaseUrl, publicKey, { global: { headers: { Authorization: authorization } }, auth: { autoRefreshToken: false, persistSession: false, detectSessionInUrl: false } });
  const admin = createClient(supabaseUrl, serviceKey, { auth: { autoRefreshToken: false, persistSession: false, detectSessionInUrl: false } });
  const { data: authData, error: authError } = await userClient.auth.getUser(token);
  if (authError || !authData.user) return jsonResponse(401, { ok: false, error: "Your AXIVESTRA session is invalid or expired. Sign in again." });
  let membershipRole = personalMode ? "personal" : "";
  if (companyId) {
    const { data: membership, error: membershipError } = await admin.from("company_memberships").select("role").eq("company_id", companyId).eq("user_id", authData.user.id).maybeSingle();
    if (membershipError) return jsonResponse(500, { ok: false, error: "Could not verify your AXIVESTRA company permissions." });
    if (!membership) return jsonResponse(403, { ok: false, error: "You do not have access to this AXIVESTRA company." });
    membershipRole = String(membership.role || "");
  }
  if (membershipRole === "read_only") return jsonResponse(403, { ok: false, error: "Read-only members cannot run capital discovery." });

  if (action === "search.preview") {
    const enabled = Deno.env.get("CAPITAL_DISCOVERY_SEARXNG_ENABLED") === "true";
    const baseUrl = Deno.env.get("CAPITAL_DISCOVERY_SEARXNG_URL") || "";
    if (!enabled || !baseUrl) return jsonResponse(503, { ok: false, providerDisabled: true, error: "The SearXNG connector is not enabled yet. Deploy a SearXNG instance, then configure CAPITAL_DISCOVERY_SEARXNG_ENABLED=true and CAPITAL_DISCOVERY_SEARXNG_URL in Supabase secrets." });
    const query = cleanText(body.query, 240);
    if (query.length < 8) return jsonResponse(400, { ok: false, error: "Enter at least eight characters of search criteria." });
    let endpoint: URL;
    try {
      endpoint = new URL("/search", baseUrl);
      if (endpoint.protocol !== "https:" || endpoint.username || endpoint.password || endpoint.search || endpoint.hash) throw new Error();
    } catch { return jsonResponse(503, { ok: false, error: "CAPITAL_DISCOVERY_SEARXNG_URL must be a clean HTTPS SearXNG base URL." }); }
    endpoint.searchParams.set("q", query);
    endpoint.searchParams.set("format", "json");
    endpoint.searchParams.set("language", "en");
    endpoint.searchParams.set("safesearch", "1");
    const bearer = Deno.env.get("CAPITAL_DISCOVERY_SEARXNG_BEARER_TOKEN") || "";
    let response: Response;
    try {
      response = await fetch(endpoint, { headers: { "Accept": "application/json", ...(bearer ? { "Authorization": "Bearer " + bearer } : {}) }, signal: AbortSignal.timeout(15000) });
    } catch { return jsonResponse(502, { ok: false, error: "AXIVESTRA could not reach the configured SearXNG instance. Check its HTTPS endpoint and network access." }); }
    if (!response.ok) return jsonResponse(502, { ok: false, error: "SearXNG returned HTTP " + response.status + ". Confirm that JSON output is enabled in its search formats." });
    let payload: { results?: Array<Record<string, unknown>> };
    try { payload = await response.json() as { results?: Array<Record<string, unknown>> }; }
    catch { return jsonResponse(502, { ok: false, error: "SearXNG did not return valid JSON results." }); }
    const results: Array<Record<string, string>> = [];
    const seen = new Set<string>();
    for (const item of Array.isArray(payload.results) ? payload.results : []) {
      if (results.length >= MAX_RESULTS) break;
      let url: URL;
      try { url = safePublicHttpsUrl(String(item.url || "")); } catch { continue; }
      if (!isPreviewHostAllowed(url.hostname)) continue;
      url.hash = "";
      const normalized = url.toString();
      if (seen.has(normalized)) continue;
      seen.add(normalized);
      const published = Number(item.publishedDate || 0);
      results.push({
        title: cleanText(item.title, 220) || url.hostname, url: normalized, domain: url.hostname,
        snippet: cleanText(item.content || item.description || "", 650),
        engine: cleanText(item.engine || "", 80),
        publishedDate: Number.isFinite(published) && published > 0 ? new Date(published * 1000).toISOString().slice(0, 10) : ""
      });
    }
    return jsonResponse(200, { ok: true, provider: "SearXNG", active: true, unverified: true, results });
  }

  if (action === "workspace.refresh") {
    const moduleName = cleanText(body.moduleName, 100);
    const description = cleanText(body.moduleDescription, 180);
    const region = cleanText(body.region || "India", 80);
    const limit = Math.min(8, Math.max(1, Math.floor(Number(body.limit) || 8)));
    if (moduleName.length < 2) return jsonResponse(400, { ok: false, error: "Choose a valid AXIVESTRA workspace before refreshing." });
    try {
      return jsonResponse(200, await runWorkspaceDiscovery(admin, companyId, personalMode, authData.user.id, moduleName, description, region, limit));
    } catch (error) {
      const message = cleanText(error instanceof Error ? error.message : error, 500);
      const disabled = /not configured|CAPITAL_DISCOVERY_ANYCRAWL/i.test(message);
      return jsonResponse(disabled ? 503 : 502, { ok: false, providerDisabled: disabled, error: message });
    }
  }

  if (personalMode || !["owner", "admin"].includes(membershipRole)) return jsonResponse(403, { ok: false, error: "Only a company owner or admin can inspect a website after source-rights approval." });
  const sourceId = String(body.sourceId || "").trim();
  const pageUrl = String(body.url || "").trim();
  if (!sourceId || !pageUrl) return jsonResponse(400, { ok: false, error: "An approved source ID and page URL are required." });
  const { data: sourceRow, error: sourceError } = await admin.from("company_records").select("payload")
    .eq("company_id", companyId).eq("record_type", "capital_intelligence").eq("record_key", sourceId).is("deleted_at", null).maybeSingle();
  if (sourceError) return jsonResponse(500, { ok: false, error: "Could not load the source-rights record." });
  const source = sourceRow?.payload as Record<string, unknown> | undefined;
  const rights = (source?.rights || {}) as Record<string, unknown>;
  if (!source || source.kind !== "source" || source.reviewStatus !== "approved" || source.accessMode !== "automated"
      || rights.automatedAccess !== true || rights.internalUse !== true || rights.commercialUse !== true) {
    return jsonResponse(403, { ok: false, error: "This website has not been approved for automated, internal and commercial use by a company owner/admin." });
  }
  let approvedUrl: URL, requestedUrl: URL;
  try { approvedUrl = safePublicHttpsUrl(String(source.url || "")); requestedUrl = safePublicHttpsUrl(pageUrl); }
  catch (error) { return jsonResponse(400, { ok: false, error: error instanceof Error ? error.message : "Invalid website URL." }); }
  if (approvedUrl.hostname.toLowerCase() !== requestedUrl.hostname.toLowerCase()) return jsonResponse(403, { ok: false, error: "The requested page must use the exact hostname recorded in the approved source." });
  try { return jsonResponse(200, { ok: true, sourceId, inspection: await inspectApprovedPage(requestedUrl) }); }
  catch (error) { return jsonResponse(422, { ok: false, error: error instanceof Error ? error.message : "Website inspection failed." }); }
});
