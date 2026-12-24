import { useMemo, useRef, useState } from "react";
import type { FormEvent } from "react";
import { ArrowDownToLine, ArrowUpFromLine, BadgeCheck, Building2, Check, Globe2, HandCoins, Link2, Network, Plus, Radar, ShieldCheck, Trash2, Users } from "lucide-react";
import StartupTechnologyIntelligence from "./StartupTechnologyIntelligence";
import GrantFundingDiscovery from "./GrantFundingDiscovery";
import InvestorMatching from "./InvestorMatching";
import FounderReadiness from "./FounderReadiness";
import FundraisingCrm from "./FundraisingCrm";
import FinancialDueDiligence from "./FinancialDueDiligence";
import CapTableTermSheets from "./CapTableTermSheets";
import DataRoomDocumentIntelligence from "./DataRoomDocumentIntelligence";
import VCOperations from "./VCOperations";
import PortfolioExitIntelligence from "./PortfolioExitIntelligence";
import EarlySignalPatentIntelligence from "./EarlySignalPatentIntelligence";
import EventsAlertsIntelligence from "./EventsAlertsIntelligence";
import WorkspaceProspectDiscovery from "./WorkspaceProspectDiscovery";
import EntityNetworkIntelligence from "./EntityNetworkIntelligence";
import { isSupabaseConfigured, supabase } from "./lib/supabase";
import {
  CAPITAL_EVENT_TYPES, CAPITAL_ENTITY_TYPES, CAPITAL_RELATIONSHIP_TYPES,
  findEntityDuplicateCandidates, isSourceEligible, parseCapitalImport,
  scoreInvestorMatches, summarizeCapitalLedger, validateCapitalEvent
} from "./lib/capital-intelligence.mjs";

type CapitalRecord = Record<string, unknown> & { id: string; kind: string; rights?: { automatedAccess?: boolean; internalUse?: boolean; commercialUse?: boolean; redistribution?: boolean } };
type Props = {
  records: CapitalRecord[];
  onChange: (records: CapitalRecord[]) => void;
  companyRole?: string;
  companyId?: string;
  moduleOptions?: string[];
};
type WebDiscoveryResult = { title: string; url: string; domain: string; snippet: string; engine?: string; publishedDate?: string };
type SiteInspection = { url: string; title: string; description: string; headings: string[]; organisations: Array<{name:string;type:string;description:string}>; inspectedAt: string; robotsAllowed: boolean };
type EntityForm = {
  entityType: string; name: string; legalName: string; registryId: string; evidenceRef: string; jurisdiction: string; website: string;
  investorType: string; sectors: string; stages: string; geographies: string;
  ticketMin: string; ticketMax: string; ticketCurrency: string;
  targetSector: string; targetStage: string; targetAmount: string; targetCurrency: string;
  contactId: string; notes: string;
};
const emptyEntity: EntityForm = {
  entityType: "investor", name: "", legalName: "", registryId: "", evidenceRef: "", jurisdiction: "", website: "",
  investorType: "", sectors: "", stages: "", geographies: "", ticketMin: "", ticketMax: "",
  ticketCurrency: "INR", targetSector: "", targetStage: "", targetAmount: "", targetCurrency: "INR",
  contactId: "", notes: ""
};
const dateToday = () => new Date().toISOString().slice(0, 10);
const makeId = () => globalThis.crypto?.randomUUID?.() || "cap-" + Date.now().toString(36) + Math.random().toString(36).slice(2, 9);
const words = (value: unknown) => String(value ?? "").split(/[,;\n]+/).map(item => item.trim()).filter(Boolean);
const money = (value: unknown, currency: unknown) => {
  const amount = Number(value);
  const code = String(currency || "INR").toUpperCase();
  if (!Number.isFinite(amount)) return "—";
  try { return new Intl.NumberFormat("en-IN", { style: "currency", currency: code, maximumFractionDigits: 0 }).format(amount); }
  catch { return amount.toLocaleString("en-IN") + " " + code; }
};
const label = (value: unknown) => String(value ?? "").replace(/_/g, " ").replace(/\b\w/g, char => char.toUpperCase());

export default function CapitalIntelligence({ records, onChange, companyRole, companyId = "", moduleOptions = [] }: Props) {
  const [tab, setTab] = useState<"overview"|"directory"|"relationships"|"ledger"|"discovery"|"startupTechnology"|"grantFunding"|"investorMatching"|"founderReadiness"|"fundraisingCrm"|"financialDueDiligence"|"capTableTermSheets"|"dataRoom"|"vcOperations"|"portfolioExit"|"earlySignals"|"eventsAlerts"|"entityNetwork">("overview");
  const [entityForm, setEntityForm] = useState<EntityForm>(emptyEntity);
  const [entityDuplicate, setEntityDuplicate] = useState<Array<{id:string;name:string;score:number;exact:boolean;reason?:string}>>([]);
  const [confirmDuplicate, setConfirmDuplicate] = useState(false);
  const [relationshipForm, setRelationshipForm] = useState({ fromEntityId: "", toEntityId: "", relationshipType: "invests_in", verificationStatus: "unverified", evidenceRef: "", notes: "" });
  const [eventForm, setEventForm] = useState({ entityId: "", counterpartyEntityId: "", eventType: "commitment", amount: "", currency: "INR", occurredAt: dateToday(), status: "recorded", sourceRef: "", notes: "" });
  const [sourceForm, setSourceForm] = useState({ name: "", jurisdiction: "", url: "", accessMode: "manual", automatedAccess: false, internalUse: false, commercialUse: false, redistribution: false, termsUrl: "", notes: "" });
  const [editingSourceId, setEditingSourceId] = useState("");
  const [candidateForm, setCandidateForm] = useState({ sourceId: "", name: "", entityType: "investor", jurisdiction: "", website: "", investorType: "", sectors: "", stages: "", ticketMin: "", ticketMax: "", ticketCurrency: "INR", evidenceRef: "", notes: "" });
  const [search, setSearch] = useState("");
  const [notice, setNotice] = useState("");
  const [webSearchQuery, setWebSearchQuery] = useState("venture capital funds angel investors family offices");
  const [webSearchRegion, setWebSearchRegion] = useState("India");
  const [webSearchType, setWebSearchType] = useState("investor");
  const [webSearchResults, setWebSearchResults] = useState<WebDiscoveryResult[]>([]);
  const [webSearchBusy, setWebSearchBusy] = useState(false);
  const [webSearchMessage, setWebSearchMessage] = useState("");
  const [discoveryAdapterStatus, setDiscoveryAdapterStatus] = useState<"not_checked"|"active"|"disabled">("not_checked");
  const [inspectionBusyId, setInspectionBusyId] = useState("");
  const fileRef = useRef<HTMLInputElement>(null);
  const readOnly = companyRole === "read_only";
  const entities = useMemo(() => records.filter(item => item.kind === "entity"), [records]);
  const sources = useMemo(() => records.filter(item => item.kind === "source"), [records]);
  const candidates = useMemo(() => records.filter(item => item.kind === "candidate"), [records]);
  const webLeads = useMemo(() => records.filter(item => item.kind === "lead"), [records]);
  const relationships = useMemo(() => records.filter(item => item.kind === "relationship"), [records]);
  const events = useMemo(() => records.filter(item => item.kind === "event"), [records]);
  const investors = entities.filter(item => item.entityType === "investor" || item.entityType === "fund");
  const startups = entities.filter(item => item.entityType === "startup" || item.entityType === "company");
  const totals = summarizeCapitalLedger(records);
  const matches = scoreInvestorMatches(records);
  const approvedSources = sources.filter(item => isSourceEligible(item, "manual"));
  const canReviewSources = !companyRole || companyRole === "owner" || companyRole === "admin";
  const filteredEntities = entities.filter(item => [item.name, item.legalName, item.jurisdiction, item.investorType, item.sectors, item.stages]
    .some(value => String(value || "").toLowerCase().includes(search.toLowerCase())));
  const append = (record: CapitalRecord) => onChange([...records, record]);
  const originOf = (value: unknown) => { try { return new URL(String(value || "")).origin.toLowerCase(); } catch { return ""; } };
  const automatedSourceFor = (url: string) => sources.find(source => source.accessMode === "automated" && isSourceEligible(source, "automated") && originOf(source.url) === originOf(url));
  const manualSourceFor = (url: string) => sources.find(source => isSourceEligible(source, "manual") && originOf(source.url) === originOf(url));
  const update = (id: string, patch: Record<string, unknown>) => onChange(records.map(item => item.id === id ? { ...item, ...patch, updatedAt: new Date().toISOString() } : item));
  const remove = (id: string) => {
    const record = records.find(item => item.id === id);
    if (record?.kind === "entity" && records.some(item => item.id !== id && (
      item.fromEntityId === id || item.toEntityId === id || item.entityId === id || item.counterpartyEntityId === id || item.startupEntityId === id || item.investorId === id || item.startupId === id
    ))) { setNotice("This entity is linked to a relationship or capital event. Remove or relink those records first."); return; }
    if (record?.kind === "source" && (candidates.some(item => item.sourceId === id) || records.some(item => item.kind === "funding_opportunity" && item.sourceId === id))) { setNotice("This source is referenced by discovery candidates or funding programmes. Keep its provenance record or remove those records first."); return; }
    onChange(records.filter(item => item.id !== id));
  };
  const entityName = (id: string) => String(entities.find(item => item.id === id)?.name || "Unknown entity");
  const verifyEntity = (item: CapitalRecord) => {
    if (!canReviewSources) { setNotice("Only a company owner or admin can verify a canonical entity."); return; }
    if (!String(item.sourceRef || "").trim()) { setNotice("Add an evidence locator to the entity before marking it verified."); return; }
    update(item.id, { verificationStatus: "verified", verifiedAt: new Date().toISOString() });
    setNotice("Entity marked reviewed against its recorded evidence locator.");
  };
  const handleEntitySubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const duplicates = findEntityDuplicateCandidates(entityForm, entities);
    if (duplicates.length && !confirmDuplicate) {
      setEntityDuplicate(duplicates);
      setNotice("Possible existing identities found. Review the matches before creating another record.");
      return;
    }
    const now = new Date().toISOString();
    append({
      id: makeId(), kind: "entity", entityType: entityForm.entityType,
      name: entityForm.name.trim(), legalName: entityForm.legalName.trim() || entityForm.name.trim(),
      registryId: entityForm.registryId.trim(), jurisdiction: entityForm.jurisdiction.trim(), website: entityForm.website.trim(),
      investorType: entityForm.investorType.trim(), sectors: words(entityForm.sectors),
      stages: words(entityForm.stages), geographies: words(entityForm.geographies),
      ticketMin: entityForm.ticketMin.trim() ? Number(entityForm.ticketMin) : null,
      ticketMax: entityForm.ticketMax.trim() ? Number(entityForm.ticketMax) : null,
      ticketCurrency: entityForm.ticketCurrency.toUpperCase(),
      targetSector: entityForm.targetSector.trim(), targetStage: entityForm.targetStage.trim(),
      targetAmount: entityForm.targetAmount.trim() ? Number(entityForm.targetAmount) : null,
      targetCurrency: entityForm.targetCurrency.toUpperCase(),
      contactId: entityForm.contactId, verificationStatus: "unverified",
      sourceName: "User-entered", sourceRef: entityForm.evidenceRef.trim(), notes: entityForm.notes.trim(),
      createdAt: now, updatedAt: now
    });
    setEntityForm(emptyEntity); setEntityDuplicate([]); setConfirmDuplicate(false);
    setNotice("Saved a new capital entity. It remains unverified until supporting evidence is reviewed.");
  };
  const handleRelationshipSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!relationshipForm.fromEntityId || !relationshipForm.toEntityId || relationshipForm.fromEntityId === relationshipForm.toEntityId) {
      setNotice("Select two different entities for this relationship."); return;
    }
    if (relationshipForm.verificationStatus === "verified" && (!canReviewSources || !relationshipForm.evidenceRef.trim())) {
      setNotice("Only an authorised reviewer can mark a relationship verified, and an evidence locator is required."); return;
    }
    const now = new Date().toISOString();
    append({ id: makeId(), kind: "relationship", ...relationshipForm, createdAt: now, updatedAt: now });
    setRelationshipForm({ fromEntityId: "", toEntityId: "", relationshipType: "invests_in", verificationStatus: "unverified", evidenceRef: "", notes: "" });
    setNotice("Relationship saved as an explicit link. It has not been independently verified.");
  };
  const handleEventSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const next = { ...eventForm, amount: Number(eventForm.amount), currency: eventForm.currency.toUpperCase() };
    const issues = validateCapitalEvent(next);
    if (issues.length) { setNotice(issues.join(" ")); return; }
    const now = new Date().toISOString();
    append({ id: makeId(), kind: "event", ...next, createdAt: now, updatedAt: now });
    setEventForm({ entityId: "", counterpartyEntityId: "", eventType: "commitment", amount: "", currency: "INR", occurredAt: dateToday(), status: "recorded", sourceRef: "", notes: "" });
    setNotice("Capital event saved. It is a recorded entry, not an independently verified bank or fund balance.");
  };
  const resetSourceForm = () => {
    setEditingSourceId("");
    setSourceForm({ name: "", jurisdiction: "", url: "", accessMode: "manual", automatedAccess: false, internalUse: false, commercialUse: false, redistribution: false, termsUrl: "", notes: "" });
  };
  const editSource = (source: CapitalRecord) => {
    const rights = source.rights || {};
    setEditingSourceId(source.id);
    setSourceForm({
      name: String(source.name || ""),
      jurisdiction: String(source.jurisdiction || ""),
      url: String(source.url || ""),
      accessMode: String(source.accessMode || "manual"),
      automatedAccess: rights.automatedAccess === true,
      internalUse: rights.internalUse === true,
      commercialUse: rights.commercialUse === true,
      redistribution: rights.redistribution === true,
      termsUrl: String(source.termsUrl || ""),
      notes: String(source.notes || "")
    });
    setNotice("Edit the source terms and rights. Saving keeps it pending until an authorised reviewer approves it.");
  };
  const handleSourceSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!/^https:\/\//i.test(sourceForm.url.trim())) { setNotice("A source URL must use HTTPS."); return; }
    const now = new Date().toISOString();
    const values = {
      name: sourceForm.name.trim(), jurisdiction: sourceForm.jurisdiction.trim(),
      url: sourceForm.url.trim(), accessMode: sourceForm.accessMode,
      rights: { automatedAccess: sourceForm.automatedAccess, internalUse: sourceForm.internalUse, commercialUse: sourceForm.commercialUse, redistribution: sourceForm.redistribution },
      termsUrl: sourceForm.termsUrl.trim(), notes: sourceForm.notes.trim(),
      reviewStatus: "pending", updatedAt: now
    };
    if (editingSourceId) {
      update(editingSourceId, { ...values, reviewedAt: null, reviewedBy: null });
      resetSourceForm();
      setNotice("Source details saved. It remains pending and cannot be scraped until an authorised reviewer approves the explicit rights.");
      return;
    }
    append({ id: makeId(), kind: "source", ...values, createdAt: now });
    resetSourceForm();
    setNotice("Source added to the review queue. It cannot be used until its rights are approved.");
  };
  const approveSource = (source: CapitalRecord) => {
    if (!canReviewSources) { setNotice("Only a company owner or admin can approve source rights. Personal workspace source approvals are handled by its owner."); return; }
    const issues = [
      ...(!source.name ? ["Source name is missing."] : []),
      ...(!/^https:\/\//i.test(String(source.url || "")) ? ["HTTPS source URL is required."] : []),
      ...(source.rights?.internalUse !== true ? ["Internal-use permission is not explicit."] : []),
      ...(source.rights?.commercialUse !== true ? ["Commercial-use permission is not explicit."] : []),
      ...(source.accessMode === "automated" && source.rights?.automatedAccess !== true ? ["Automated access permission is not explicit."] : [])
    ];
    if (issues.length) { setNotice("Cannot approve source: " + issues.join(" ")); return; }
    update(source.id, { reviewStatus: "approved", reviewedAt: new Date().toISOString(), reviewedBy: "Authorised workspace reviewer" });
    setNotice("Source rights recorded as approved for " + (source.accessMode === "automated" ? "automated use. Module refresh can scrape this approved hostname when self-hosted AnyCrawl is configured and robots.txt allows the page." : "manual research only.") );
  };
  const handleCandidateSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const source = sources.find(item => item.id === candidateForm.sourceId);
    if (!source || !isSourceEligible(source, "manual")) { setNotice("Choose a manually approved source with explicit internal and commercial-use rights."); return; }
    const now = new Date().toISOString();
    append({
      id: makeId(), kind: "candidate", name: candidateForm.name.trim(), entityType: candidateForm.entityType,
      jurisdiction: candidateForm.jurisdiction.trim(), website: candidateForm.website.trim(),
      investorType: candidateForm.investorType.trim(), sectors: words(candidateForm.sectors), stages: words(candidateForm.stages),
      ticketMin: candidateForm.ticketMin.trim() ? Number(candidateForm.ticketMin) : null,
      ticketMax: candidateForm.ticketMax.trim() ? Number(candidateForm.ticketMax) : null,
      ticketCurrency: candidateForm.ticketCurrency.toUpperCase(), sourceId: source.id,
      sourceName: source.name, sourceUrl: source.url, evidenceRef: candidateForm.evidenceRef.trim(),
      notes: candidateForm.notes.trim(), verificationStatus: "unverified", reviewStatus: "pending",
      createdAt: now, updatedAt: now
    });
    setCandidateForm({ sourceId: "", name: "", entityType: "investor", jurisdiction: "", website: "", investorType: "", sectors: "", stages: "", ticketMin: "", ticketMax: "", ticketCurrency: "INR", evidenceRef: "", notes: "" });
    setNotice("Discovery candidate captured with source provenance. It is not yet a verified investor.");
  };
  const qualifyCandidate = (candidate: CapitalRecord) => {
    const source = sources.find(item => item.id === candidate.sourceId);
    if (!source || !isSourceEligible(source, "manual")) { setNotice("The candidate source is no longer approved for manual use."); return; }
    if (!String(candidate.evidenceRef || "").trim()) { setNotice("An evidence locator is required before qualification."); return; }
    update(candidate.id, { reviewStatus: "qualified", reviewedAt: new Date().toISOString() });
  };
  const promoteCandidate = (candidate: CapitalRecord) => {
    if (candidate.reviewStatus !== "qualified") { setNotice("A reviewer must qualify the candidate before creating a canonical investor record."); return; }
    const now = new Date().toISOString();
    const entity: CapitalRecord = {
      id: makeId(), kind: "entity", entityType: candidate.entityType === "fund" ? "fund" : "investor",
      name: candidate.name, legalName: candidate.name, jurisdiction: candidate.jurisdiction || "",
      website: candidate.website || "", investorType: candidate.investorType || "",
      sectors: candidate.sectors || [], stages: candidate.stages || [],
      ticketMin: candidate.ticketMin ?? null, ticketMax: candidate.ticketMax ?? null,
      ticketCurrency: candidate.ticketCurrency || "INR", verificationStatus: "unverified",
      sourceName: candidate.sourceName, sourceRef: candidate.evidenceRef || candidate.sourceUrl || "",
      notes: candidate.notes || "", createdAt: now, updatedAt: now
    };
    onChange([...records.map(item => item.id === candidate.id ? { ...item, reviewStatus: "promoted", promotedEntityId: entity.id, updatedAt: now } : item), entity]);
    setNotice("Created a separate investor entity from a human-qualified candidate. No identity was auto-merged.");
  };
  const searchPublicWeb = async () => {
    if (!companyId) { setWebSearchMessage("Select a signed-in AXIVESTRA company workspace before running web discovery."); return; }
    if (!isSupabaseConfigured || !supabase) { setWebSearchMessage("Supabase is not configured in this build. Web discovery needs the authenticated AXIVESTRA server connection."); setDiscoveryAdapterStatus("disabled"); return; }
    const query = [webSearchQuery.trim(), webSearchType === "fund" ? "investment funds venture capital fund manager" : "investors venture capital angel networks family offices corporate venture", webSearchRegion.trim()].filter(Boolean).join(" ");
    if (query.length < 8) { setWebSearchMessage("Enter a more specific investor/fund search query."); return; }
    setWebSearchBusy(true); setWebSearchMessage("Searching public websites through the configured SearXNG connector…");
    try {
      const { data, error } = await supabase.functions.invoke("capital-web-discovery", {
        body: { action: "search.preview", companyId, query, entityType: webSearchType, region: webSearchRegion, limit: 10 }
      });
      if (error) throw new Error(error.message || "The discovery function could not be reached.");
      if (!data?.ok) throw new Error(String(data?.error || "The web discovery provider is not configured."));
      const results = Array.isArray(data.results) ? data.results as WebDiscoveryResult[] : [];
      setWebSearchResults(results);
      setDiscoveryAdapterStatus("active");
      setWebSearchMessage(results.length
        ? "Found " + results.length + " public-web leads. These are unverified search previews; save promising results to the review queue."
        : "The search provider responded, but no matching public results were returned. Try a different sector, stage or region.");
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      setWebSearchMessage(message);
      setDiscoveryAdapterStatus(/not configured|disabled|missing|not deployed|503/i.test(message) ? "disabled" : "not_checked");
    } finally { setWebSearchBusy(false); }
  };

  const saveWebLead = (result: WebDiscoveryResult) => {
    if (readOnly) { setNotice("Read-only members cannot save web leads."); return; }
    const existing = webLeads.find(item => String(item.website || "") === result.url);
    if (existing) { setNotice("This exact website lead is already in the review queue."); return; }
    const now = new Date().toISOString();
    append({
      id: makeId(), kind: "lead", name: result.title || result.domain, entityType: webSearchType,
      jurisdiction: webSearchRegion.trim(), website: result.url, sourceName: "SearXNG public-web search preview",
      sourceUrl: result.url, evidenceRef: result.url, searchSnippet: result.snippet || "",
      searchEngine: result.engine || "SearXNG", searchPublishedDate: result.publishedDate || "",
      reviewStatus: "unreviewed", verificationStatus: "unverified", createdAt: now, updatedAt: now
    });
    setNotice("Saved " + (result.title || result.domain) + " as an unverified web lead. No investor facts have been verified or inferred.");
  };

  const prepareLeadSource = (lead: CapitalRecord) => {
    const origin = originOf(lead.website || lead.sourceUrl);
    if (!origin) { setNotice("This lead does not contain a valid HTTPS website."); return; }
    const domain = new URL(origin).hostname;
    setSourceForm({
      name: domain, jurisdiction: String(lead.jurisdiction || webSearchRegion), url: origin + "/",
      accessMode: "automated", automatedAccess: false, internalUse: false, commercialUse: false,
      redistribution: false, termsUrl: "", notes: "Discovered from a SearXNG preview. Review this domain's current terms and robots.txt before granting automated access. No rights are assumed."
    });
    setNotice("Source review form prepared for " + domain + ". Check its terms before selecting rights and submitting for owner/admin approval.");
  };

  const inspectLeadWebsite = async (lead: CapitalRecord) => {
    if (!companyId || !supabase) { setNotice("Sign in to the configured AXIVESTRA cloud workspace before inspecting a website."); return; }
    const source = automatedSourceFor(String(lead.website || lead.sourceUrl || ""));
    if (!source) { prepareLeadSource(lead); return; }
    setInspectionBusyId(lead.id);
    try {
      const { data, error } = await supabase.functions.invoke("capital-web-discovery", {
        body: { action: "site.inspect", companyId, sourceId: source.id, url: String(lead.website || lead.sourceUrl) }
      });
      if (error) throw new Error(error.message || "The website inspection function could not be reached.");
      if (!data?.ok || !data.inspection) throw new Error(String(data?.error || "The website could not be inspected."));
      const inspection = data.inspection as SiteInspection;
      update(lead.id, {
        inspectionStatus: "inspected", inspectionTitle: inspection.title, inspectionDescription: inspection.description,
        inspectionHeadings: inspection.headings, inspectionOrganisations: inspection.organisations,
        inspectedAt: inspection.inspectedAt, robotsAllowed: inspection.robotsAllowed
      });
      setNotice("Inspected one approved page from " + source.name + ". Extracted fields remain unverified until a human reviews the evidence.");
    } catch (error) {
      setNotice("Website inspection blocked or failed: " + (error instanceof Error ? error.message : String(error)));
    } finally { setInspectionBusyId(""); }
  };

  const captureLeadAsCandidate = (lead: CapitalRecord) => {
    const source = manualSourceFor(String(lead.website || lead.sourceUrl || ""));
    if (!source) { prepareLeadSource(lead); return; }
    const now = new Date().toISOString();
    const description = String(lead.inspectionDescription || lead.searchSnippet || "");
    const headings = Array.isArray(lead.inspectionHeadings) ? lead.inspectionHeadings.join(" · ") : "";
    const candidate: CapitalRecord = {
      id: makeId(), kind: "candidate", name: String(lead.inspectionTitle || lead.name || lead.website),
      entityType: lead.entityType === "fund" ? "fund" : "investor",
      jurisdiction: String(lead.jurisdiction || ""), website: String(lead.website || ""),
      investorType: "", sectors: [], stages: [], ticketMin: null, ticketMax: null, ticketCurrency: "INR",
      sourceId: source.id, sourceName: source.name, sourceUrl: source.url, evidenceRef: String(lead.website || lead.sourceUrl),
      notes: [description, headings ? "Page headings: " + headings : "", "Origin: SearXNG public-web lead"].filter(Boolean).join("\n"),
      verificationStatus: "unverified", reviewStatus: "pending", discoveredFromLeadId: lead.id,
      createdAt: now, updatedAt: now
    };
    onChange([...records.map(item => item.id === lead.id ? { ...item, reviewStatus: "candidate_created", candidateId: candidate.id, updatedAt: now } : item), candidate]);
    setNotice("Moved the website lead into the source-linked candidate review queue. It remains unverified until a reviewer qualifies it.");
  };

  const exportBackup = () => {
    const payload = { format: "AXIVESTRA-CAPITAL-INTELLIGENCE", version: 1, exportedAt: new Date().toISOString(), records };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a"); anchor.href = url; anchor.download = "axivestra-capital-intelligence.json"; anchor.click();
    URL.revokeObjectURL(url);
  };
  const importBackup = async (file?: File) => {
    if (!file) return;
    try {
      const parsed = JSON.parse(await file.text());
      const imported = parseCapitalImport(parsed);
      const byId = new Map(records.map(item => [item.id, item]));
      imported.forEach((item: CapitalRecord) => byId.set(item.id, item));
      onChange([...byId.values()]);
      setNotice("Imported " + imported.length + " capital intelligence records. Matching IDs were updated; other records were preserved.");
    } catch (error) { setNotice(error instanceof Error ? error.message : "Could not import the selected file."); }
  };
  const matchesByScore = matches.filter(item => item.score >= 30);
  const summaries = totals;
  const workspaceProspects = records.filter(item => item.kind === "workspace_prospect");
  const discoveryQueueCount = candidates.length + webLeads.length + workspaceProspects.length;
  return <section className="ax-capital-page">
    <div className="institutional-banner ax-capital-banner">
      <div className="institutional-copy">
        <span className="institutional-label"><span className="live-dot"/> CAPITAL · ENTITY · INVESTOR INTELLIGENCE</span>
        <h2>Connect investors, funds, opportunities and capital movement.</h2>
        <p>Structured records, explicit relationships, source provenance and explainable mandate matching—kept separate from the existing 16 workspaces.</p>
        <div className="banner-actions">
          <button className="hero-button" type="button" onClick={exportBackup}><ArrowDownToLine size={15}/> Export capital data</button>
          <button className="banner-ghost" type="button" onClick={()=>fileRef.current?.click()}><ArrowUpFromLine size={15}/> Import JSON backup</button>
          <input ref={fileRef} type="file" accept="application/json,.json" hidden onChange={event=>{void importBackup(event.target.files?.[0]);event.currentTarget.value="";}}/>
        </div>
      </div>
      <div className="banner-aside">
        <span>SELF-HOSTED WEB DISCOVERY</span>
        <strong>AnyCrawl · per-workspace refresh</strong>
        <small>Refresh checks both lead and customer-reference searches. The live AnyCrawl connection and approved-page scrape counts are reported in the discovery panel.</small>
        <div className="banner-divider"/>
        <div className="banner-aside-row"><span>Saved entities</span><strong>{entities.length}</strong></div>
        <div className="banner-aside-row"><span>Unreviewed prospects</span><strong>{workspaceProspects.filter(item=>item.reviewStatus!=="reviewed").length + candidates.filter(item=>item.reviewStatus==="pending").length}</strong></div>
      </div>
    </div>
    <div className="ax-capital-kpis">
      <article><span><Users size={16}/> INVESTORS & FUNDS</span><strong>{investors.length}</strong><small>Saved investor and fund profiles</small></article>
      <article><span><Building2 size={16}/> STARTUPS & COMPANIES</span><strong>{startups.length}</strong><small>Funding targets and counterparties</small></article>
      <article><span><Network size={16}/> EXPLICIT LINKS</span><strong>{relationships.length}</strong><small>Saved, typed relationships</small></article>
      <article><span><Radar size={16}/> DISCOVERY QUEUE</span><strong>{discoveryQueueCount}</strong><small>{workspaceProspects.filter(item=>item.prospectType==="lead").length} module leads · {workspaceProspects.filter(item=>item.prospectType==="customer_reference").length} customer references · {candidates.length} source-linked candidates</small></article>
    </div>
    <nav className="ax-capital-tabs" aria-label="Capital intelligence sections">
      {([["overview","Overview"],["directory","Investor & Fund Directory"],["startupTechnology","Startup & Technology Intelligence"],["grantFunding","Grant & Funding Discovery"],["investorMatching","Advanced Investor Matching"],["founderReadiness","Founder Fundraising Readiness"],["fundraisingCrm","Fundraising CRM"],["financialDueDiligence","Financial & Due Diligence Intelligence"],["capTableTermSheets","Cap Table & Term-Sheet Tools"],["dataRoom","Secure Data Room & Document Intelligence"],["vcOperations","LP/GP & VC Operations"],["portfolioExit","Portfolio & Exit Intelligence"],["earlySignals","Early Signals & Patents"],["eventsAlerts","Events & Alerts"],["relationships","Relationship Graph"],["entityNetwork","Entity Network Intelligence"],["ledger","Capital Ledger"],["discovery","Discovery & Matching"]] as const).map(([key,title])=>
        <button key={key} type="button" className={tab===key?"active":""} onClick={()=>setTab(key)}>{title}</button>)}
    </nav>
    {notice && <div className="notice"><Check size={16}/>{notice}<button type="button" onClick={()=>setNotice("")} aria-label="Dismiss notice">×</button></div>}
    {tab==="overview" && <>
      <WorkspaceProspectDiscovery
        moduleName="Capital Intelligence"
        description="Investors, funds, startups, finance partners and customer references."
        records={records}
        onChange={onChange}
        companyId={companyId}
        companyRole={companyRole}
        moduleOptions={moduleOptions}
        onOpenSourceCatalogue={()=>setTab("discovery")}
      />
      <div className="ax-capital-grid">
        <section className="data-panel ax-capital-panel">
          <div className="section-heading"><div><h2>Capital ledger by currency</h2><p>Separate recorded totals; no FX conversion or inferred NAV.</p></div><HandCoins size={20}/></div>
          {summaries.length ? <div className="ax-capital-ledger-summary">{summaries.map(item=><article key={item.currency}><strong>{item.currency}</strong><div><span>Commitments</span><b>{money(item.commitments,item.currency)}</b></div><div><span>Paid in</span><b>{money(item.paidIn,item.currency)}</b></div><div><span>Deployed</span><b>{money(item.deployed,item.currency)}</b></div><div><span>Distributions</span><b>{money(item.distributions,item.currency)}</b></div><small>Capital calls {money(item.capitalCalled,item.currency)} · exit proceeds {money(item.exitProceeds,item.currency)} · disputed {money(item.disputed,item.currency)}</small></article>)}</div> : <p className="ax-capital-empty">No capital events recorded. Add commitments, calls, contributions, deployments or distributions to start a dated ledger.</p>}
        </section>
        <section className="data-panel ax-capital-panel">
          <div className="section-heading"><div><h2>Investor fit signals</h2><p>Deterministic comparisons of saved mandates and target profiles.</p></div><BadgeCheck size={20}/></div>
          {matchesByScore.length ? <div className="ax-capital-matches">{matchesByScore.slice(0,6).map(item=><article key={item.investorId+":"+item.startupId}><div><strong>{item.investorName}</strong><span>→ {item.startupName}</span></div><b>{item.score}/100</b><small>{item.reasons.join(" · ")}</small>{item.missing.length>0 && <small className="ax-capital-muted">Missing inputs: {item.missing.join(", ")}</small>}</article>)}</div> : <p className="ax-capital-empty">No explainable matches yet. Add investor mandates and startup target sector, stage, geography and amount fields.</p>}
        </section>
      </div>
      <section className="data-panel ax-capital-panel">
        <div className="section-heading"><div><h2>Data integrity controls</h2><p>Records remain human-reviewed. The platform does not infer identities or fabricate funding facts.</p></div><ShieldCheck size={20}/></div>
        <div className="ax-capital-control-grid">
          <div><strong>{sources.filter(item=>item.reviewStatus==="pending").length}</strong><span>Sources awaiting rights review</span></div>
          <div><strong>{candidates.filter(item=>item.reviewStatus==="pending").length}</strong><span>Candidates awaiting human qualification</span></div>
          <div><strong>{entities.filter(item=>item.verificationStatus!=="verified").length}</strong><span>Entities not marked verified</span></div>
          <div><strong>{relationships.filter(item=>item.verificationStatus!=="verified").length}</strong><span>Relationships not verified</span></div>
        </div>
      </section>
    </>}
    {tab==="directory" && <div className="ax-capital-grid">
      <section className="data-panel ax-capital-panel">
        <div className="section-heading"><div><h2>Add investor, fund or target</h2><p>Mandates and funding requirements are structured separately.</p></div><Plus size={20}/></div>
        <form className="ax-capital-form" onSubmit={handleEntitySubmit}>
          <label>Profile type<select value={entityForm.entityType} onChange={event=>setEntityForm({...entityForm,entityType:event.target.value})}>{CAPITAL_ENTITY_TYPES.map(value=><option key={value} value={value}>{label(value)}</option>)}</select></label>
          <label>Display / legal name *<input required value={entityForm.name} onChange={event=>setEntityForm({...entityForm,name:event.target.value})} placeholder="Registered investor, fund or startup name"/></label>
          <label>Legal name (optional)<input value={entityForm.legalName} onChange={event=>setEntityForm({...entityForm,legalName:event.target.value})} placeholder="Exact registered name"/></label>
          <label>Registry identifier<input value={entityForm.registryId} onChange={event=>setEntityForm({...entityForm,registryId:event.target.value})} placeholder="Company number, LEI, CIN or official registry ID"/></label>
          <label>Identity evidence locator<input value={entityForm.evidenceRef} onChange={event=>setEntityForm({...entityForm,evidenceRef:event.target.value})} placeholder="Official register URL or document reference"/></label>
          <div className="form-two"><label>Jurisdiction / country<input value={entityForm.jurisdiction} onChange={event=>setEntityForm({...entityForm,jurisdiction:event.target.value})} placeholder="India / United States / Singapore"/></label><label>Website<input type="url" value={entityForm.website} onChange={event=>setEntityForm({...entityForm,website:event.target.value})} placeholder="https://"/></label></div>
          {(entityForm.entityType==="investor" || entityForm.entityType==="fund") && <>
            <label>Investor category<input value={entityForm.investorType} onChange={event=>setEntityForm({...entityForm,investorType:event.target.value})} placeholder="VC, angel, family office, corporate, AIF…"/></label>
            <label>Sector mandates<input value={entityForm.sectors} onChange={event=>setEntityForm({...entityForm,sectors:event.target.value})} placeholder="AI, manufacturing, climate, fintech (comma separated)"/></label>
            <label>Stage mandates<input value={entityForm.stages} onChange={event=>setEntityForm({...entityForm,stages:event.target.value})} placeholder="Pre-seed, seed, Series A, growth"/></label>
            <label>Geographies<input value={entityForm.geographies} onChange={event=>setEntityForm({...entityForm,geographies:event.target.value})} placeholder="India, Southeast Asia, Global"/></label>
            <div className="form-two"><label>Minimum ticket<input type="number" min="0" value={entityForm.ticketMin} onChange={event=>setEntityForm({...entityForm,ticketMin:event.target.value})} placeholder="Minimum amount"/></label><label>Maximum ticket<input type="number" min="0" value={entityForm.ticketMax} onChange={event=>setEntityForm({...entityForm,ticketMax:event.target.value})} placeholder="Maximum amount"/></label></div>
            <label>Ticket currency<input maxLength={3} value={entityForm.ticketCurrency} onChange={event=>setEntityForm({...entityForm,ticketCurrency:event.target.value.toUpperCase()})}/></label>
          </>}
          {(entityForm.entityType==="startup" || entityForm.entityType==="company") && <>
            <label>Target sector<input value={entityForm.targetSector} onChange={event=>setEntityForm({...entityForm,targetSector:event.target.value})} placeholder="Manufacturing, AI, healthtech…"/></label>
            <label>Funding stage<input value={entityForm.targetStage} onChange={event=>setEntityForm({...entityForm,targetStage:event.target.value})} placeholder="Pre-seed / Seed / Series A"/></label>
            <div className="form-two"><label>Funding target<input type="number" min="0" value={entityForm.targetAmount} onChange={event=>setEntityForm({...entityForm,targetAmount:event.target.value})} placeholder="Target amount"/></label><label>Target currency<input maxLength={3} value={entityForm.targetCurrency} onChange={event=>setEntityForm({...entityForm,targetCurrency:event.target.value.toUpperCase()})}/></label></div>
          </>}
          <label>Linked contact ID (optional)<input value={entityForm.contactId} onChange={event=>setEntityForm({...entityForm,contactId:event.target.value})} placeholder="Use an existing AXIVESTRA contact ID"/></label>
          <label>Notes<textarea value={entityForm.notes} onChange={event=>setEntityForm({...entityForm,notes:event.target.value})} rows={2} placeholder="Mandate evidence, profile context or diligence notes"/></label>
          {entityDuplicate.length>0 && <div className="ax-capital-warning"><strong>Possible duplicate identities</strong>{entityDuplicate.map(item=><span key={item.id}>{item.name} · {item.score}% similarity · {item.reason || (item.exact?"exact match":"name match")}</span>)}<label className="ax-capital-check"><input type="checkbox" checked={confirmDuplicate} onChange={event=>setConfirmDuplicate(event.target.checked)}/> I reviewed these suggestions and still intend to create a separate record.</label></div>}
          <button className="primary-button" type="submit" disabled={readOnly}><Plus size={15}/> Save capital entity</button>
        </form>
      </section>
      <section className="data-panel ax-capital-panel">
        <div className="section-heading"><div><h2>Entity directory</h2><p>{entities.length} saved profiles · same-name identities are not merged.</p></div><Users size={20}/></div>
        <input className="ax-capital-search" value={search} onChange={event=>setSearch(event.target.value)} placeholder="Search entities, jurisdiction or mandate…"/>
        <div className="ax-capital-record-list">{filteredEntities.map(item=><article key={item.id}><div><span className="ax-capital-tag">{label(item.entityType)}</span><strong>{String(item.name)}</strong><small>{String(item.jurisdiction||"Jurisdiction not recorded")}{item.investorType?" · "+String(item.investorType):""}</small>{Boolean(item.sectors) && <small>Sectors: {Array.isArray(item.sectors)?item.sectors.join(", "):String(item.sectors)}</small>}{Boolean(item.stages) && <small>Stages: {Array.isArray(item.stages)?item.stages.join(", "):String(item.stages)}</small>}{Boolean(item.targetSector) && <small>Target: {String(item.targetSector)} · {String(item.targetStage||"Stage not stated")}{item.targetAmount? " · "+money(item.targetAmount,item.targetCurrency):""}</small>}<small>Status: {label(item.verificationStatus)} · Source: {String(item.sourceName||"User-entered")}</small></div>{!readOnly && <div className="ax-capital-row-actions">{item.verificationStatus!=="verified" && canReviewSources && <button type="button" className="secondary-button" onClick={()=>verifyEntity(item)}>Mark verified</button>}<button type="button" className="delete-button" aria-label={"Delete "+String(item.name)} onClick={()=>remove(item.id)}><Trash2 size={15}/></button></div>}</article>)}
          {filteredEntities.length===0 && <p className="ax-capital-empty">No saved entity profiles match this search.</p>}</div>
      </section>
    </div>}
    {tab==="relationships" && <div className="ax-capital-grid">
      <section className="data-panel ax-capital-panel">
        <div className="section-heading"><div><h2>Create an explicit relationship</h2><p>Every edge records direction, type, evidence and verification state.</p></div><Link2 size={20}/></div>
        <form className="ax-capital-form" onSubmit={handleRelationshipSubmit}>
          <label>From entity<select required value={relationshipForm.fromEntityId} onChange={event=>setRelationshipForm({...relationshipForm,fromEntityId:event.target.value})}><option value="">Choose entity</option>{entities.map(item=><option key={item.id} value={item.id}>{String(item.name)}</option>)}</select></label>
          <label>Relationship type<select value={relationshipForm.relationshipType} onChange={event=>setRelationshipForm({...relationshipForm,relationshipType:event.target.value})}>{CAPITAL_RELATIONSHIP_TYPES.map(value=><option key={value} value={value}>{label(value)}</option>)}</select></label>
          <label>To entity<select required value={relationshipForm.toEntityId} onChange={event=>setRelationshipForm({...relationshipForm,toEntityId:event.target.value})}><option value="">Choose entity</option>{entities.map(item=><option key={item.id} value={item.id}>{String(item.name)}</option>)}</select></label>
          <label>Verification state<select value={relationshipForm.verificationStatus} onChange={event=>setRelationshipForm({...relationshipForm,verificationStatus:event.target.value})}><option value="unverified">Unverified</option><option value="verified">Verified by reviewer</option><option value="disputed">Disputed</option></select></label>
          <label>Evidence URL / document reference<input value={relationshipForm.evidenceRef} onChange={event=>setRelationshipForm({...relationshipForm,evidenceRef:event.target.value})} placeholder="https:// or document reference"/></label>
          <label>Relationship context<textarea rows={2} value={relationshipForm.notes} onChange={event=>setRelationshipForm({...relationshipForm,notes:event.target.value})} placeholder="Why this link exists; include source and review note"/></label>
          <button className="primary-button" type="submit" disabled={readOnly || entities.length<2}><Plus size={15}/> Add relationship</button>
        </form>
      </section>
      <section className="data-panel ax-capital-panel">
        <div className="section-heading"><div><h2>Connected entity graph</h2><p>{relationships.length} explicit links · no name-based inference.</p></div><Network size={20}/></div>
        <div className="ax-capital-record-list">{relationships.map(item=><article key={item.id}><div><strong>{entityName(String(item.fromEntityId))} <span className="ax-capital-arrow">→</span> {entityName(String(item.toEntityId))}</strong><small>{label(item.relationshipType)} · {label(item.verificationStatus)}</small>{Boolean(item.evidenceRef) && <small>Evidence: {String(item.evidenceRef)}</small>}{Boolean(item.notes) && <small>{String(item.notes)}</small>}</div>{!readOnly && <button type="button" className="delete-button" onClick={()=>remove(item.id)} aria-label="Delete relationship"><Trash2 size={15}/></button>}</article>)}
          {relationships.length===0 && <p className="ax-capital-empty">No links yet. Create a relationship between two saved entities; the graph is built only from explicit records.</p>}</div>
      </section>
    </div>}
    {tab==="ledger" && <div className="ax-capital-grid">
      <section className="data-panel ax-capital-panel">
        <div className="section-heading"><div><h2>Record capital movement</h2><p>Each event is dated, typed, currency-specific and linked to an entity.</p></div><HandCoins size={20}/></div>
        <form className="ax-capital-form" onSubmit={handleEventSubmit}>
          <label>Fund / investor / company<select required value={eventForm.entityId} onChange={event=>setEventForm({...eventForm,entityId:event.target.value})}><option value="">Choose entity</option>{entities.map(item=><option key={item.id} value={item.id}>{String(item.name)}</option>)}</select></label>
          <label>Counterparty (optional)<select value={eventForm.counterpartyEntityId} onChange={event=>setEventForm({...eventForm,counterpartyEntityId:event.target.value})}><option value="">Not linked</option>{entities.map(item=><option key={item.id} value={item.id}>{String(item.name)}</option>)}</select></label>
          <label>Event type<select value={eventForm.eventType} onChange={event=>setEventForm({...eventForm,eventType:event.target.value})}>{CAPITAL_EVENT_TYPES.map(value=><option key={value} value={value}>{label(value)}</option>)}</select></label>
          <div className="form-two"><label>Amount<input required type="number" min="0.01" step="any" value={eventForm.amount} onChange={event=>setEventForm({...eventForm,amount:event.target.value})}/></label><label>Currency<input required maxLength={3} value={eventForm.currency} onChange={event=>setEventForm({...eventForm,currency:event.target.value.toUpperCase()})}/></label></div>
          <div className="form-two"><label>Event date<input required type="date" value={eventForm.occurredAt} onChange={event=>setEventForm({...eventForm,occurredAt:event.target.value})}/></label><label>Status<select value={eventForm.status} onChange={event=>setEventForm({...eventForm,status:event.target.value})}><option value="recorded">Recorded</option><option value="settled">Settled</option><option value="planned">Planned</option><option value="disputed">Disputed</option><option value="void">Void</option></select></label></div>
          <label>Evidence reference<input value={eventForm.sourceRef} onChange={event=>setEventForm({...eventForm,sourceRef:event.target.value})} placeholder="Bank reference, document ID or URL"/></label>
          <label>Notes<textarea rows={2} value={eventForm.notes} onChange={event=>setEventForm({...eventForm,notes:event.target.value})}/></label>
          <button className="primary-button" type="submit" disabled={readOnly || entities.length===0}><Plus size={15}/> Save capital event</button>
        </form>
      </section>
      <section className="data-panel ax-capital-panel">
        <div className="section-heading"><div><h2>Recorded events</h2><p>{events.length} entries · totals are not automatically treated as NAV or net worth.</p></div><HandCoins size={20}/></div>
        <div className="ax-capital-record-list">{[...events].sort((a,b)=>String(b.occurredAt).localeCompare(String(a.occurredAt))).map(item=><article key={item.id}><div><span className="ax-capital-tag">{label(item.eventType)}</span><strong>{money(item.amount,item.currency)} · {entityName(String(item.entityId))}</strong><small>{String(item.occurredAt)} · {label(item.status)}</small>{Boolean(item.sourceRef) && <small>Evidence: {String(item.sourceRef)}</small>}{Boolean(item.notes) && <small>{String(item.notes)}</small>}</div>{!readOnly && <button type="button" className="delete-button" onClick={()=>remove(item.id)} aria-label="Delete event"><Trash2 size={15}/></button>}</article>)}
          {events.length===0 && <p className="ax-capital-empty">No capital movements recorded.</p>}</div>
      </section>
      <section className="data-panel ax-capital-panel ax-capital-full">
        <div className="section-heading"><div><h2>Totals by currency</h2><p>Only event categories explicitly entered are included.</p></div></div>
        {totals.map(item=><div className="ax-capital-ledger-row" key={item.currency}><strong>{item.currency}</strong><span>Commitments {money(item.commitments,item.currency)}</span><span>Capital called {money(item.capitalCalled,item.currency)}</span><span>Paid in {money(item.paidIn,item.currency)}</span><span>Deployed {money(item.deployed,item.currency)}</span><span>Distributions {money(item.distributions,item.currency)}</span></div>)}
      </section>
    </div>}
    {tab==="discovery" && <>
      <div className="ax-capital-discovery-note"><Globe2 size={20}/><div><strong>Public-web lead discovery with controlled website inspection.</strong><p>Search results are unverified leads. AXIVESTRA only inspects a website after an owner/admin approves that exact source for automated, internal and commercial use, and the site's robots.txt permits the requested page. It does not scrape personal social profiles or silently promote leads into verified investors.</p></div></div>
      <section className="data-panel ax-capital-panel ax-capital-web-search">
        <div className="section-heading"><div><h2>Find investors, funds and capital providers online</h2><p>Search public websites using the open-source SearXNG connector. Save promising companies to the lead review queue.</p></div><Globe2 size={20}/></div>
        <div className="ax-capital-web-search-controls">
          <label>Search terms<input value={webSearchQuery} onChange={event=>setWebSearchQuery(event.target.value)} placeholder="venture capital, family office, manufacturing investors…"/></label>
          <div className="form-two">
            <label>Lead type<select value={webSearchType} onChange={event=>setWebSearchType(event.target.value)}><option value="investor">Investors & capital providers</option><option value="fund">Funds & fund managers</option></select></label>
            <label>Country / region<input value={webSearchRegion} onChange={event=>setWebSearchRegion(event.target.value)} placeholder="India / Global / Singapore"/></label>
          </div>
          <div className="form-actions">
            <button className="primary-button" type="button" disabled={webSearchBusy || readOnly} onClick={()=>void searchPublicWeb()}><Radar size={16}/>{webSearchBusy ? "Searching public websites…" : "Search websites for leads"}</button>
            <span className="ax-capital-adapter-status">{discoveryAdapterStatus === "active" ? "SearXNG connected" : "SearXNG server setup required"}</span>
          </div>
          {webSearchMessage && <p className="ax-capital-discovery-status" role="status">{webSearchMessage}</p>}
        </div>
        {webSearchResults.length > 0 && <div className="ax-capital-web-results">{webSearchResults.map(result=>{
          const saved = webLeads.some(lead=>String(lead.website||"")===result.url);
          return <article key={result.url}>
            <div><strong>{result.title}</strong><small>{result.domain}{result.engine ? " · "+result.engine : ""}{result.publishedDate ? " · "+result.publishedDate : ""}</small><p>{result.snippet}</p><a href={result.url} target="_blank" rel="noreferrer">Open source website</a></div>
            <div className="ax-capital-row-actions"><button className="secondary-button" type="button" disabled={saved || readOnly} onClick={()=>saveWebLead(result)}>{saved ? "Lead saved" : "Save lead"}</button></div>
          </article>;
        })}</div>}
      </section>
      <section className="data-panel ax-capital-panel ax-capital-web-leads">
        <div className="section-heading"><div><h2>Saved web leads</h2><p>{webLeads.length} unverified web discoveries · review and approve each source before site inspection or qualification.</p></div><Radar size={20}/></div>
        {webLeads.length ? <div className="ax-capital-record-list">{webLeads.map(lead=>{
          const source = manualSourceFor(String(lead.website||""));
          const canInspect = Boolean(automatedSourceFor(String(lead.website||"")));
          return <article key={lead.id}><div><span className="ax-capital-tag">WEB LEAD · UNVERIFIED</span><strong>{String(lead.inspectionTitle||lead.name)}</strong><small>{String(lead.jurisdiction||"Region not stated")} · {String(lead.website||"")}</small><small>{String(lead.inspectionDescription||lead.searchSnippet||"No snippet available.")}</small>{Boolean(lead.inspectedAt) && <small>Page inspected: {new Date(String(lead.inspectedAt)).toLocaleString()} · robots.txt allowed</small>}{Boolean(lead.candidateId) && <small>Candidate review record created: {String(lead.candidateId)}</small>}</div>
            <div className="ax-capital-row-actions">
              {!source && !readOnly && <button className="secondary-button" type="button" onClick={()=>prepareLeadSource(lead)}>Add source for review</button>}
              {canInspect && !lead.inspectedAt && !readOnly && <button className="secondary-button" type="button" disabled={inspectionBusyId===lead.id || !canReviewSources} onClick={()=>void inspectLeadWebsite(lead)}>{inspectionBusyId===lead.id ? "Inspecting…" : "Inspect website"}</button>}
              {source && !lead.candidateId && !readOnly && <button className="primary-button" type="button" onClick={()=>captureLeadAsCandidate(lead)}>Add to candidate review</button>}
              {!readOnly && <button className="delete-button" type="button" aria-label={"Delete web lead "+String(lead.name)} onClick={()=>remove(lead.id)}><Trash2 size={15}/></button>}
            </div>
          </article>;
        })}</div> : <p className="ax-capital-empty">No web leads saved yet. Run a website search, then save promising results here. Leads remain unverified until human review.</p>}
      </section>
      <div className="ax-capital-grid">
        <section className="data-panel ax-capital-panel">
          <div className="section-heading"><div><h2>Source catalogue & rights review</h2><p>Four independent rights decisions are required where applicable.</p></div><ShieldCheck size={20}/></div>
          <form className="ax-capital-form" onSubmit={handleSourceSubmit}>
            <label>Source name *<input required value={sourceForm.name} onChange={event=>setSourceForm({...sourceForm,name:event.target.value})} placeholder="Official registry, public fund directory, etc."/></label>
            <div className="form-two"><label>Jurisdiction<input value={sourceForm.jurisdiction} onChange={event=>setSourceForm({...sourceForm,jurisdiction:event.target.value})} placeholder="Country / global"/></label><label>Access mode<select value={sourceForm.accessMode} onChange={event=>setSourceForm({...sourceForm,accessMode:event.target.value})}><option value="manual">Manual research only</option><option value="automated">Automated adapter requested</option></select></label></div>
            <label>Source URL *<input required type="url" value={sourceForm.url} onChange={event=>setSourceForm({...sourceForm,url:event.target.value})} placeholder="https://"/></label>
            <label>Terms / licence URL<input type="url" value={sourceForm.termsUrl} onChange={event=>setSourceForm({...sourceForm,termsUrl:event.target.value})} placeholder="https://"/></label>
            <div className="ax-capital-rights"><span>Rights must be checked against the source's current terms</span>
              {([["automatedAccess","Automated access"],["internalUse","Internal use"],["commercialUse","Commercial use"],["redistribution","Redistribution"]] as const).map(([key,title])=><label key={key}><input type="checkbox" checked={sourceForm[key]} onChange={event=>setSourceForm({...sourceForm,[key]:event.target.checked})}/>{title}</label>)}
            </div>
            <label>Review notes<textarea rows={2} value={sourceForm.notes} onChange={event=>setSourceForm({...sourceForm,notes:event.target.value})} placeholder="Terms URL, date reviewed, access restrictions, permitted fields…"/></label>
            <div className="ax-capital-row-actions">
              <button className="primary-button" type="submit" disabled={readOnly}><Plus size={15}/> {editingSourceId ? "Save source changes" : "Add source for review"}</button>
              {editingSourceId && <button className="secondary-button" type="button" onClick={resetSourceForm}>Cancel edit</button>}
            </div>
          </form>
          <div className="ax-capital-record-list">{sources.map(source=><article key={source.id}><div><strong>{String(source.name)}</strong><small>{String(source.jurisdiction||"Jurisdiction not set")} · {String(source.accessMode)} · {label(source.reviewStatus)}</small><small>Automated: {source.rights?.automatedAccess?"yes":"no"} · Internal: {source.rights?.internalUse?"yes":"no"} · Commercial: {source.rights?.commercialUse?"yes":"no"} · Redistribution: {source.rights?.redistribution?"yes":"no"}</small><small><a href={String(source.url)} target="_blank" rel="noreferrer">{String(source.url)}</a></small>{Boolean(source.termsUrl) && <small>Terms: <a href={String(source.termsUrl)} target="_blank" rel="noreferrer">{String(source.termsUrl)}</a></small>}{source.accessMode==="automated" && source.reviewStatus==="approved" && <small className="ax-capital-muted">Rights approved. Module refresh uses self-hosted AnyCrawl when configured and still checks robots.txt before scraping.</small>}</div>
              <div className="ax-capital-row-actions">{!readOnly && <button type="button" className="secondary-button" onClick={()=>editSource(source)}>Edit source</button>}{source.reviewStatus==="pending" && canReviewSources && !readOnly && <button type="button" className="secondary-button" onClick={()=>approveSource(source)}>Review rights</button>}{!readOnly && <button type="button" className="delete-button" onClick={()=>remove(source.id)} aria-label="Delete source"><Trash2 size={15}/></button>}</div>
            </article>)}
            {sources.length===0 && <p className="ax-capital-empty">No source has been approved. External fetching remains disabled.</p>}</div>
        </section>
        <section className="data-panel ax-capital-panel">
          <div className="section-heading"><div><h2>Capture a discovery candidate</h2><p>Only manually approved sources can be used for candidate attribution in this release.</p></div><Radar size={20}/></div>
          <form className="ax-capital-form" onSubmit={handleCandidateSubmit}>
            <label>Approved source<select required value={candidateForm.sourceId} onChange={event=>setCandidateForm({...candidateForm,sourceId:event.target.value})}><option value="">Choose approved source</option>{approvedSources.map(source=><option key={source.id} value={source.id}>{String(source.name)} · {String(source.jurisdiction||"")}</option>)}</select></label>
            <label>Candidate / investor name *<input required value={candidateForm.name} onChange={event=>setCandidateForm({...candidateForm,name:event.target.value})}/></label>
            <div className="form-two"><label>Candidate type<select value={candidateForm.entityType} onChange={event=>setCandidateForm({...candidateForm,entityType:event.target.value})}><option value="investor">Investor</option><option value="fund">Fund</option></select></label><label>Jurisdiction<input value={candidateForm.jurisdiction} onChange={event=>setCandidateForm({...candidateForm,jurisdiction:event.target.value})}/></label></div>
            <label>Website<input type="url" value={candidateForm.website} onChange={event=>setCandidateForm({...candidateForm,website:event.target.value})} placeholder="https://"/></label>
            <label>Investor category<input value={candidateForm.investorType} onChange={event=>setCandidateForm({...candidateForm,investorType:event.target.value})} placeholder="VC / family office / AIF…"/></label>
            <label>Sector mandates<input value={candidateForm.sectors} onChange={event=>setCandidateForm({...candidateForm,sectors:event.target.value})}/></label>
            <label>Stage mandates<input value={candidateForm.stages} onChange={event=>setCandidateForm({...candidateForm,stages:event.target.value})}/></label>
            <div className="form-two"><label>Min ticket<input type="number" min="0" value={candidateForm.ticketMin} onChange={event=>setCandidateForm({...candidateForm,ticketMin:event.target.value})}/></label><label>Max ticket<input type="number" min="0" value={candidateForm.ticketMax} onChange={event=>setCandidateForm({...candidateForm,ticketMax:event.target.value})}/></label></div>
            <label>Ticket currency<input maxLength={3} value={candidateForm.ticketCurrency} onChange={event=>setCandidateForm({...candidateForm,ticketCurrency:event.target.value.toUpperCase()})}/></label>
            <label>Evidence locator *<input required value={candidateForm.evidenceRef} onChange={event=>setCandidateForm({...candidateForm,evidenceRef:event.target.value})} placeholder="Exact page URL, registry record or document reference"/></label>
            <label>Qualification notes<textarea rows={2} value={candidateForm.notes} onChange={event=>setCandidateForm({...candidateForm,notes:event.target.value})}/></label>
            <button className="primary-button" type="submit" disabled={readOnly || approvedSources.length===0}><Plus size={15}/> Add candidate</button>
          </form>
          <div className="ax-capital-record-list">{candidates.map(candidate=><article key={candidate.id}><div><strong>{String(candidate.name)}</strong><small>{label(candidate.entityType)} · {String(candidate.jurisdiction||"Jurisdiction not stated")} · {label(candidate.reviewStatus)}</small><small>Source: {String(candidate.sourceName)} · Evidence: {String(candidate.evidenceRef||"Not supplied")}</small>{Boolean(candidate.notes) && <small>{String(candidate.notes)}</small>}</div><div className="ax-capital-row-actions">{candidate.reviewStatus==="pending" && !readOnly && <><button className="secondary-button" type="button" onClick={()=>qualifyCandidate(candidate)}>Qualify</button><button className="secondary-button" type="button" onClick={()=>update(candidate.id,{reviewStatus:"rejected",reviewedAt:new Date().toISOString()})}>Reject</button></>}{candidate.reviewStatus==="qualified" && !candidate.promotedEntityId && !readOnly && <button className="primary-button" type="button" onClick={()=>promoteCandidate(candidate)}>Create investor profile</button>}{!readOnly && <button className="delete-button" type="button" onClick={()=>remove(candidate.id)} aria-label="Delete candidate"><Trash2 size={15}/></button>}</div></article>)}
          {candidates.length===0 && <p className="ax-capital-empty">No discovery candidates yet.</p>}</div>
        </section>
      </div>
      <section className="data-panel ax-capital-panel">
        <div className="section-heading"><div><h2>Explainable investor matching</h2><p>Rule-based screening only. It does not predict returns, guarantee funding or contact investors.</p></div><BadgeCheck size={20}/></div>
        {matches.length ? <div className="ax-capital-matches">{matches.map(item=><article key={item.investorId+":"+item.startupId}><div><strong>{item.investorName}</strong><span>→ {item.startupName}</span></div><b>{item.score}/100</b><small>{item.reasons.join(" · ")}</small>{item.missing.length>0 && <small className="ax-capital-muted">Missing: {item.missing.join(", ")}</small>}</article>)}</div> : <p className="ax-capital-empty">Add investor mandates and startup target criteria to generate explainable matches. Missing data is not guessed.</p>}
      </section>
    </>}
    {tab==="startupTechnology" && <StartupTechnologyIntelligence records={records} onChange={onChange} entities={entities} companyRole={companyRole} />}
    {tab==="grantFunding" && <GrantFundingDiscovery records={records} onChange={onChange} companyRole={companyRole} />}
    {tab==="investorMatching" && <InvestorMatching records={records} onChange={onChange} companyRole={companyRole} />}
    {tab==="founderReadiness" && <FounderReadiness records={records} onChange={onChange} entities={entities} companyRole={companyRole} />}
    {tab==="fundraisingCrm" && <FundraisingCrm records={records} onChange={onChange} entities={entities} companyRole={companyRole} />}
    {tab==="financialDueDiligence" && <FinancialDueDiligence records={records} onChange={onChange} entities={entities} companyRole={companyRole} />}
    {tab==="capTableTermSheets" && <CapTableTermSheets records={records} onChange={onChange} entities={entities} companyRole={companyRole} />}
    {tab==="dataRoom" && <DataRoomDocumentIntelligence records={records} onChange={onChange} entities={entities} companyRole={companyRole} />}
    {tab==="vcOperations" && <VCOperations records={records} onChange={onChange} entities={entities} companyRole={companyRole} />}
    {tab==="portfolioExit" && <PortfolioExitIntelligence records={records} onChange={onChange} entities={entities} companyRole={companyRole} />}
    {tab==="earlySignals" && <EarlySignalPatentIntelligence records={records} onChange={onChange} entities={entities} companyRole={companyRole} />}
    {tab==="eventsAlerts" && <EventsAlertsIntelligence records={records} onChange={onChange} entities={entities} companyRole={companyRole} />}
    {tab==="entityNetwork" && <EntityNetworkIntelligence records={records} onChange={onChange} entities={entities} companyRole={companyRole} />}
    <p className="ax-capital-footnote">AXIVESTRA Capital Intelligence records user-entered or explicitly source-attributed information. "Verified" is a reviewer state, not a guarantee of legal status, KYC completion, investment availability or financial performance. Always preserve the original source evidence.</p>
  </section>;
}
