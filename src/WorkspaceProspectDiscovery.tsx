import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ArrowUpRight, Building2, CheckCircle2, Clock3, Radar, RefreshCw, ShieldCheck, Users } from "lucide-react";
import { isSupabaseConfigured, supabase } from "./lib/supabase";

type DiscoveryRecord = Record<string, unknown> & { id: string; kind: string };
type ProspectType = "lead" | "customer_reference";
type ProspectResult = {
  title?: string;
  url?: string;
  domain?: string;
  snippet?: string;
  source?: string;
  scrapeStatus?: string;
  scrapedTitle?: string;
  scrapedDescription?: string;
  customerEvidenceExcerpt?: string;
  customerEvidenceFound?: boolean;
  namedOrganisations?: Array<{ name: string; type: string; description: string }>;
  scrapedAt?: string;
  robotsAllowed?: boolean;
};
type Props = {
  moduleName: string;
  description?: string;
  records: DiscoveryRecord[];
  onChange: (records: DiscoveryRecord[]) => void;
  companyId?: string;
  companyRole?: string;
  moduleOptions?: string[];
  onOpenSourceCatalogue?: () => void;
};

const clean = (value: unknown, maximum = 500) => String(value ?? "").replace(/\s+/g, " ").trim().slice(0, maximum);
function sourceIsApproved(source: DiscoveryRecord | undefined): boolean {
  const rights = source?.rights && typeof source.rights === "object" ? source.rights as Record<string, unknown> : {};
  return Boolean(source && source.kind === "source" && source.reviewStatus === "approved"
    && source.accessMode === "automated" && rights.automatedAccess === true
    && rights.internalUse === true && rights.commercialUse === true);
}
const makeId = () => globalThis.crypto?.randomUUID?.() || "prospect-" + Date.now().toString(36) + Math.random().toString(36).slice(2, 9);
function canonicalUrl(value: unknown): string {
  try {
    const url = new URL(String(value || ""));
    if (url.protocol !== "https:") return "";
    url.hash = "";
    for (const key of [...url.searchParams.keys()]) {
      if (/^(utm_|fbclid$|gclid$|mc_cid$|mc_eid$)/i.test(key)) url.searchParams.delete(key);
    }
    url.hostname = url.hostname.toLowerCase().replace(/^www\./, "");
    if (url.pathname.length > 1) url.pathname = url.pathname.replace(/\/+$/, "");
    return url.toString();
  } catch { return ""; }
}
function prospectKey(type: ProspectType, url: unknown, name: unknown, domain: unknown): string {
  const canonical = canonicalUrl(url);
  return [type, canonical || clean(domain || name, 220).toLowerCase()].join("|");
}
function domainOf(value: unknown): string {
  try { return new URL(String(value || "")).hostname.toLowerCase().replace(/^www\./, ""); }
  catch { return ""; }
}
function dateLabel(value: unknown): string {
  const parsed = Date.parse(String(value || ""));
  return Number.isFinite(parsed) ? new Date(parsed).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" }) : "Not refreshed yet";
}

export default function WorkspaceProspectDiscovery({
  moduleName, description = "", records, onChange, companyId = "", companyRole,
  moduleOptions = [], onOpenSourceCatalogue
}: Props) {
  const [selectedModule, setSelectedModule] = useState(() => moduleName === "Capital Intelligence" ? (moduleOptions[0] || "Property Sale") : moduleName);
  const [region, setRegion] = useState("India");
  const [autoRefresh, setAutoRefresh] = useState(true);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [lastRefresh, setLastRefresh] = useState("");
  const [isMobileViewport, setIsMobileViewport] = useState(() =>
    typeof window !== "undefined" && window.matchMedia("(max-width: 640px)").matches
  );
  const [mobileExpanded, setMobileExpanded] = useState(false);
  useEffect(() => {
    const media = window.matchMedia("(max-width: 640px)");
    const updateViewport = () => setIsMobileViewport(media.matches);
    updateViewport();
    media.addEventListener?.("change", updateViewport);
    return () => media.removeEventListener?.("change", updateViewport);
  }, []);
  const hasAutoRefreshed = useRef(new Set<string>());
  const readOnly = companyRole === "read_only";
  const availableModules = useMemo(() => Array.from(new Set(moduleOptions.filter(Boolean))), [moduleOptions]);
  const workspaceRecords = useMemo(() => records.filter(item => item.kind === "workspace_prospect" && item.moduleName === selectedModule), [records, selectedModule]);
  const leadRecords = workspaceRecords.filter(item => item.prospectType === "lead");
  const customerRecords = workspaceRecords.filter(item => item.prospectType === "customer_reference");
  const refresh = useCallback(async () => {
    if (busy) return;
    if (!isSupabaseConfigured || !supabase) {
      setMessage("AXIVESTRA cloud discovery is not configured in this build. Connect the signed-in Supabase workspace and deploy the AnyCrawl discovery function.");
      return;
    }
    if (readOnly) {
      setMessage("This company role is read-only. Ask an owner/admin to run or manage discovery.");
      return;
    }
    if (!selectedModule.trim()) {
      setMessage("Choose a workspace before refreshing its lead and customer records.");
      return;
    }
    setBusy(true);
    setMessage("Searching public websites for new leads and customer references…");
    try {
      const { data, error } = await supabase.functions.invoke("capital-web-discovery", {
        body: {
          action: "workspace.refresh",
          companyId: companyId || null,
          personalMode: !companyId,
          moduleName: selectedModule,
          moduleDescription: description,
          region: region.trim() || "India",
          limit: 8
        }
      });
      if (error) throw new Error(error.message || "The self-hosted AnyCrawl service could not be reached.");
      if (!data?.ok) throw new Error(String(data?.error || "The AnyCrawl discovery refresh failed."));
      const leads = Array.isArray(data.leads) ? data.leads as ProspectResult[] : [];
      const customers = Array.isArray(data.customerReferences) ? data.customerReferences as ProspectResult[] : [];
      const refreshedAt = String(data.refreshedAt || new Date().toISOString());
      const uniqueResults = new Map<string, { type: ProspectType; result: ProspectResult }>();
      for (const result of leads) {
        const key = prospectKey("lead", result.url, result.title, result.domain);
        if (key !== "lead|") uniqueResults.set(key, { type: "lead", result });
      }
      for (const result of customers) {
        const key = prospectKey("customer_reference", result.url, result.title, result.domain);
        if (key !== "customer_reference|") uniqueResults.set(key, { type: "customer_reference", result });
      }
      const byKey = new Map<string, DiscoveryRecord>();
      for (const record of records) {
        if (record.kind !== "workspace_prospect" || record.moduleName !== selectedModule) continue;
        byKey.set(prospectKey(record.prospectType === "customer_reference" ? "customer_reference" : "lead", record.sourceUrl, record.name, record.domain), record);
      }
      const nextById = new Map(records.map(record => [record.id, record]));
      let scrapedCount = 0;
      let approvalCount = 0;
      for (const { type, result } of uniqueResults.values()) {
        const url = canonicalUrl(result.url);
        if (!url) continue;
        const key = prospectKey(type, url, result.title, result.domain);
        const previous = byKey.get(key);
        const scrapeStatus = clean(result.scrapeStatus || "preview_only", 60);
        if (scrapeStatus === "scraped") scrapedCount += 1;
        if (scrapeStatus === "awaiting_source_approval") approvalCount += 1;
        const refreshed = {
          ...(previous || {}),
          id: String(previous?.id || makeId()),
          kind: "workspace_prospect",
          moduleName: selectedModule,
          prospectType: type,
          name: clean(result.scrapedTitle || result.title || result.domain || url, 220),
          sourceUrl: url,
          domain: clean(result.domain || domainOf(url), 180),
          sourceName: "AnyCrawl public-web search",
          searchSnippet: clean(result.snippet, 900),
          sourceLabel: clean(result.source || "Public web search", 120),
          provider: "AnyCrawl",
          crawlStatus: scrapeStatus,
          scrapedTitle: clean(result.scrapedTitle, 220),
          scrapedDescription: clean(result.scrapedDescription, 900),
          customerEvidenceFound: Boolean(result.customerEvidenceFound),
          customerEvidenceExcerpt: clean(result.customerEvidenceExcerpt, 600),
          namedOrganisations: Array.isArray(result.namedOrganisations) ? result.namedOrganisations.slice(0, 8) : [],
          robotsAllowed: result.robotsAllowed === true,
          scrapedAt: result.scrapedAt || "",
          firstSeenAt: String(previous?.firstSeenAt || refreshedAt),
          lastSeenAt: refreshedAt,
          lastRefreshId: String(data.refreshId || ""),
          refreshCount: Math.max(0, Number(previous?.refreshCount || 0)) + 1,
          verificationStatus: "unverified",
          reviewStatus: previous?.reviewStatus || "unreviewed",
          createdAt: String(previous?.createdAt || refreshedAt),
          updatedAt: refreshedAt
        } as DiscoveryRecord;
        nextById.set(refreshed.id, refreshed);
      }
      onChange(Array.from(nextById.values()));
      setLastRefresh(refreshedAt);
      const warnings = Array.isArray(data.warnings) ? data.warnings.map((item: unknown) => clean(item, 200)).filter(Boolean) : [];
      setMessage(uniqueResults.size > 0
        ? "Refresh complete: " + leads.length + " lead results and " + customers.length + " customer-reference results. " + scrapedCount + " pages were scraped from approved sources; " + approvalCount + " are waiting for source-rights approval. " + uniqueResults.size + " records were saved or updated."
        : "The search provider responded but returned no matching results for " + selectedModule + ". Try a different region or workspace.");
      if (warnings.length) setMessage(current => current + " " + warnings.slice(0, 2).join(" "));
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Discovery refresh failed.");
    } finally {
      setBusy(false);
    }
  }, [busy, companyId, description, onChange, readOnly, records, region, selectedModule]);

  useEffect(() => {
    if (!autoRefresh || readOnly) return;
    if (hasAutoRefreshed.current.has(selectedModule)) return;
    hasAutoRefreshed.current.add(selectedModule);
    void refresh();
  }, [autoRefresh, readOnly, refresh, selectedModule]);

  const requestSourceReview = (record: DiscoveryRecord) => {
    const origin = (() => { try { return new URL(String(record.sourceUrl)).origin + "/"; } catch { return ""; } })();
    if (!origin) return;
    const domain = domainOf(origin);
    if (records.some(item => item.kind === "source" && domainOf(item.url) === domain)) {
      setMessage("A source-rights review record already exists for " + domain + ". Open Capital Intelligence → Discovery & Matching → Source catalogue to review it.");
      onOpenSourceCatalogue?.();
      return;
    }
    const now = new Date().toISOString();
    const source: DiscoveryRecord = {
      id: makeId(), kind: "source", name: domain, jurisdiction: region.trim() || "India",
      url: origin, accessMode: "automated", reviewStatus: "pending",
      rights: { automatedAccess: false, internalUse: false, commercialUse: false, redistribution: false },
      termsUrl: "", notes: "Created from a public-web workspace discovery result. Review the site's current terms and robots.txt. No crawling or commercial rights are assumed.",
      createdAt: now, updatedAt: now
    };
    onChange([...records, source]);
    setMessage("Source review requested for " + domain + ". An owner/admin must verify its terms and explicitly approve each required right before AXIVESTRA scrapes it.");
    onOpenSourceCatalogue?.();
  };

  const lastSeen = workspaceRecords.reduce((latest, item) => {
    const value = String(item.lastSeenAt || "");
    return value > latest ? value : latest;
  }, "");
  return <section className="ax-workspace-discovery" aria-label={selectedModule + " leads and customer references"}>
    <div className="ax-workspace-discovery__head">
      <div>
        <span className="ax-kicker"><Radar size={13}/> OPEN-WEB INTELLIGENCE · {selectedModule.toUpperCase()}</span>
        <h3>Leads & customer references</h3>
        <p>Refreshes both searches together and keeps source-linked, unverified records in this workspace. Approved domains are scraped on each refresh.</p>
      </div>
      {isMobileViewport && <button type="button" className="ax-workspace-discovery__compact-toggle" aria-expanded={mobileExpanded} onClick={()=>setMobileExpanded(value=>!value)}>{mobileExpanded ? "Hide intelligence details" : "View intelligence details"}</button>}
      <button type="button" className="ax-action-primary" disabled={busy || readOnly || !isSupabaseConfigured || !supabase} onClick={()=>void refresh()}>
        <RefreshCw size={15} className={busy ? "ax-discovery-spin" : ""}/>{busy ? "Refreshing both lists…" : "Refresh leads + customers"}
      </button>
    </div>
    {(!isMobileViewport || mobileExpanded) && <>
    <div className="ax-workspace-discovery__controls">
      {availableModules.length > 0 && <label>Workspace<select value={selectedModule} onChange={event=>setSelectedModule(event.target.value)}>{availableModules.map(name=><option key={name} value={name}>{name}</option>)}</select></label>}
      <label>Country / region<input value={region} onChange={event=>setRegion(event.target.value)} placeholder="India / Global / Singapore"/></label>
      <label className="ax-workspace-discovery__auto"><input type="checkbox" checked={autoRefresh} onChange={event=>setAutoRefresh(event.target.checked)}/> Auto-refresh when workspace opens</label>
    </div>
    <div className="ax-workspace-discovery__metrics">
      <article><span><Users size={14}/> LEADS</span><strong>{leadRecords.length}</strong><small>Unverified business prospects</small></article>
      <article><span><Building2 size={14}/> CUSTOMER REFERENCES</span><strong>{customerRecords.length}</strong><small>Client / project evidence candidates</small></article>
      <article><span><ShieldCheck size={14}/> SCRAPED PAGES</span><strong>{workspaceRecords.filter(item=>item.crawlStatus==="scraped").length}</strong><small>Approved source pages</small></article>
      <article><span><Clock3 size={14}/> SOURCE REVIEW</span><strong>{workspaceRecords.filter(item=>item.crawlStatus==="awaiting_source_approval").length}</strong><small>Waiting for rights approval</small></article>
    </div>
    <div className="ax-workspace-discovery__status" role="status">
      <span>{message || "The refresh checks public search results and then scrapes only approved HTTPS sources whose robots.txt permits AXIVESTRAResearchBot."}</span>
      <small>Last refresh: {dateLabel(lastSeen || lastRefresh)}</small>
    </div>
    {workspaceRecords.length > 0 ? <div className="ax-workspace-discovery__list">
      {[...workspaceRecords].sort((a,b)=>String(b.lastSeenAt||"").localeCompare(String(a.lastSeenAt||""))).slice(0,16).map(record=>{
        const isCustomer = record.prospectType === "customer_reference";
        const domainSources = records.filter(item=>item.kind==="source" && domainOf(item.url)===String(record.domain||""));
        const pendingSource = domainSources.some(item=>item.reviewStatus==="pending");
        const approvedSource = domainSources.some(sourceIsApproved);
        const sourceExists = domainSources.length > 0;
        return <article key={record.id}>
          <div className="ax-workspace-discovery__record">
            <span className={"ax-workspace-discovery__tag " + (isCustomer ? "customer" : "lead")}>{isCustomer ? "CUSTOMER REFERENCE · UNVERIFIED" : "LEAD · UNVERIFIED"}</span>
            <strong>{String(record.name || record.domain || "Unnamed result")}</strong>
            <small>{String(record.domain || "")} · {String(record.provider || "Public web")}{record.scrapedAt ? " · Scraped " + dateLabel(record.scrapedAt) : ""}</small>
            {Boolean(record.searchSnippet) && <p>{String(record.searchSnippet)}</p>}
            {Boolean(record.scrapedDescription) && <p>{String(record.scrapedDescription)}</p>}
            {isCustomer && Boolean(record.customerEvidenceExcerpt) && <p className="ax-workspace-discovery__evidence">Customer evidence: {String(record.customerEvidenceExcerpt)}</p>}
            {record.crawlStatus === "awaiting_source_approval" && <small className="ax-workspace-discovery__warning">Search preview only. Source rights must be approved before the scraper can fetch this page.</small>}
            {record.crawlStatus === "blocked_robots" && <small className="ax-workspace-discovery__warning">Scraping was blocked by the source's robots.txt rules.</small>}
            {record.crawlStatus === "scrape_failed" && <small className="ax-workspace-discovery__warning">The approved website could not be scraped on this refresh.</small>}
            <small>Seen {Number(record.refreshCount||1)} time(s) · Last seen {dateLabel(record.lastSeenAt)}</small>
          </div>
          <div className="ax-workspace-discovery__actions">
            <a href={String(record.sourceUrl)} target="_blank" rel="noreferrer"><ArrowUpRight size={13}/> Source</a>
            {record.crawlStatus !== "scraped" && !sourceExists && <button type="button" onClick={()=>requestSourceReview(record)}>Request source review</button>}
            {pendingSource && <span><Clock3 size={12}/> Source review pending</span>}
            {sourceExists && !pendingSource && !approvedSource && <span><ShieldCheck size={12}/> Update source rights in catalogue</span>}
            {approvedSource && record.crawlStatus !== "scraped" && <span><Clock3 size={12}/> Approved source · retry on next refresh</span>}
            {record.crawlStatus === "scraped" && <span><CheckCircle2 size={12}/> Scraped from approved source</span>}
          </div>
        </article>;
      })}
      {workspaceRecords.length > 16 && <p className="ax-workspace-discovery__more">Showing 16 of {workspaceRecords.length} saved records. Search and export remain available from Capital Intelligence.</p>}
    </div> : <p className="ax-workspace-discovery__empty">No leads or customer references saved for this workspace yet. Refresh both lists to collect current public-web results.</p>}
    <p className="ax-workspace-discovery__footnote">AXIVESTRA never treats a search result as a verified customer, investor or contact. It does not scrape personal social profiles or collect personal contact details. Source approval and robots.txt permission are required before website scraping.</p>
    </>}
    {isMobileViewport && !mobileExpanded && <p className="ax-workspace-discovery__compact-summary">{leadRecords.length} leads · {customerRecords.length} customer references · {workspaceRecords.length} saved records</p>}
  </section>;
}
