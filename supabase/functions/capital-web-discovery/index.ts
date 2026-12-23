import { createClient } from "npm:@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Cache-Control": "no-store"
};
const MAX_RESULTS = 10;
const MAX_HTML_BYTES = 512 * 1024;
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
  if (!uuidPattern.test(companyId)) return jsonResponse(400, { ok: false, error: "A valid AXIVESTRA company ID is required." });
  if (action !== "search.preview" && action !== "site.inspect") return jsonResponse(400, { ok: false, error: "Choose search.preview or site.inspect." });
  const token = authorization.replace(/^Bearer\s+/i, "");
  const userClient = createClient(supabaseUrl, publicKey, { global: { headers: { Authorization: authorization } }, auth: { autoRefreshToken: false, persistSession: false, detectSessionInUrl: false } });
  const admin = createClient(supabaseUrl, serviceKey, { auth: { autoRefreshToken: false, persistSession: false, detectSessionInUrl: false } });
  const { data: authData, error: authError } = await userClient.auth.getUser(token);
  if (authError || !authData.user) return jsonResponse(401, { ok: false, error: "Your AXIVESTRA session is invalid or expired. Sign in again." });
  const { data: membership, error: membershipError } = await admin.from("company_memberships").select("role").eq("company_id", companyId).eq("user_id", authData.user.id).maybeSingle();
  if (membershipError) return jsonResponse(500, { ok: false, error: "Could not verify your AXIVESTRA company permissions." });
  if (!membership) return jsonResponse(403, { ok: false, error: "You do not have access to this AXIVESTRA company." });
  if (membership.role === "read_only") return jsonResponse(403, { ok: false, error: "Read-only members cannot run capital discovery." });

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

  if (!["owner", "admin"].includes(String(membership.role))) return jsonResponse(403, { ok: false, error: "Only a company owner or admin can inspect a website after source-rights approval." });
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
