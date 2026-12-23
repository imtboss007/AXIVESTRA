export const CAPITAL_ENTITY_TYPES = ["investor", "fund", "startup", "company", "person"];
export const CAPITAL_EVENT_TYPES = ["commitment", "capital_call", "paid_in", "deployment", "distribution", "valuation", "exit_proceeds", "write_off"];
export const CAPITAL_RELATIONSHIP_TYPES = [
  "invests_in", "manages", "limited_partner_of", "general_partner_of", "advisor_to",
  "founder_of", "owns", "parent_of", "subsidiary_of", "introduced_by", "represents",
  "lends_to", "borrows_from", "guarantees", "co_invests_with", "related_to"
];

const clean = value => String(value ?? "").trim();
const tokens = value => new Set(clean(value).toLocaleLowerCase().split(/[^\p{L}\p{N}]+/u).filter(token => token.length > 1));

export function normalizeEntityName(value) {
  return clean(value).normalize("NFKC").toLocaleLowerCase()
    .replace(/&/g, " and ")
    .replace(/\b(private limited|pvt\.?\s*limited|pvt\.?\s*ltd|limited|ltd|incorporated|inc|llc|llp|plc|corp|corporation)\b\.?/gi, " ")
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim()
    .replace(/\s+/g, " ");
}

function similarity(left, right) {
  const a = tokens(left), b = tokens(right);
  if (!a.size || !b.size) return 0;
  const intersection = [...a].filter(item => b.has(item)).length;
  const union = new Set([...a, ...b]).size;
  const jaccard = intersection / union;
  const exactPrefix = normalizeEntityName(left).startsWith(normalizeEntityName(right))
    || normalizeEntityName(right).startsWith(normalizeEntityName(left));
  return Math.max(jaccard, exactPrefix ? 0.85 : 0);
}

/** Returns review suggestions only. It never merges or links identities. */
export function findEntityDuplicateCandidates(proposed, existing = []) {
  const proposedName = clean(proposed?.legalName || proposed?.name);
  const proposedType = clean(proposed?.entityType);
  const proposedRegistryId = clean(proposed?.registryId).toLocaleLowerCase();
  const proposedJurisdiction = clean(proposed?.jurisdiction).toLocaleLowerCase();
  if (!proposedName && !proposedRegistryId) return [];
  return existing
    .filter(item => item?.kind === "entity" && item.entityType === proposedType)
    .map(item => {
      const currentName = clean(item.legalName || item.name);
      const currentRegistryId = clean(item.registryId).toLocaleLowerCase();
      const sameRegistryId = Boolean(proposedRegistryId && currentRegistryId && proposedRegistryId === currentRegistryId
        && proposedJurisdiction === clean(item.jurisdiction).toLocaleLowerCase());
      const nameScore = proposedName ? similarity(proposedName, currentName) : 0;
      const exactName = Boolean(proposedName && normalizeEntityName(proposedName) === normalizeEntityName(currentName));
      const score = sameRegistryId ? 100 : Math.round(nameScore * 100);
      return { id: item.id, name: currentName, score, exact: sameRegistryId || exactName, reason: sameRegistryId ? "same registry identifier" : "name similarity" };
    })
    .filter(item => item.exact || item.score >= 72)
    .sort((a, b) => Number(b.exact) - Number(a.exact) || b.score - a.score)
    .slice(0, 5);
}

export function sourceRightsIssues(source, mode = "manual") {
  const rights = source?.rights || {};
  const issues = [];
  if (!clean(source?.name)) issues.push("Source name is missing.");
  if (!/^https:\/\//i.test(clean(source?.url))) issues.push("Use an HTTPS source URL.");
  if (source?.reviewStatus !== "approved") issues.push("The source has not been approved by an authorised reviewer.");
  if (rights.internalUse !== true) issues.push("Internal use is not explicitly permitted.");
  if (rights.commercialUse !== true) issues.push("Commercial use is not explicitly permitted.");
  if (mode === "automated" && rights.automatedAccess !== true) issues.push("Automated access is not explicitly permitted.");
  return issues;
}

export function isSourceEligible(source, mode = "manual") {
  return sourceRightsIssues(source, mode).length === 0;
}

/** Summaries remain separated by currency and status; no FX conversion or NAV inference. */
export function summarizeCapitalLedger(records = []) {
  const buckets = new Map();
  for (const event of records.filter(item => item?.kind === "event" && item.status !== "void")) {
    const currency = clean(event.currency).toUpperCase();
    const amount = Number(event.amount);
    if (!/^[A-Z]{3}$/.test(currency) || !Number.isFinite(amount) || amount <= 0) continue;
    const bucket = buckets.get(currency) || {
      currency, commitments: 0, capitalCalled: 0, paidIn: 0, deployed: 0,
      distributions: 0, exitProceeds: 0, valuations: 0, writeOffs: 0, disputed: 0, planned: 0
    };
    if (event.status === "planned") {
      bucket.planned += amount;
      buckets.set(currency, bucket);
      continue;
    }
    if (event.status === "disputed") {
      bucket.disputed += amount;
      buckets.set(currency, bucket);
      continue;
    }
    const key = ({
      commitment: "commitments",
      capital_call: "capitalCalled",
      paid_in: "paidIn",
      deployment: "deployed",
      distribution: "distributions",
      exit_proceeds: "exitProceeds",
      valuation: "valuations",
      write_off: "writeOffs"
    })[event.eventType];
    if (key) bucket[key] += amount;
    buckets.set(currency, bucket);
  }
  return [...buckets.values()].sort((a, b) => a.currency.localeCompare(b.currency));
}

/** Deterministic, explainable screening of saved investor mandates against saved startups. */
export function scoreInvestorMatches(records = []) {
  const entities = records.filter(item => item?.kind === "entity");
  const investors = entities.filter(item => item.entityType === "investor" || item.entityType === "fund");
  const startups = entities.filter(item => item.entityType === "startup" || item.entityType === "company");
  const matches = [];
  for (const investor of investors) {
    const investorSectors = tokens(investor.sectors);
    const investorStages = tokens(investor.stages);
    const investorGeographies = tokens(investor.geographies);
    const hasMin = investor.ticketMin !== null && investor.ticketMin !== undefined && String(investor.ticketMin).trim() !== "" && Number.isFinite(Number(investor.ticketMin));
    const hasMax = investor.ticketMax !== null && investor.ticketMax !== undefined && String(investor.ticketMax).trim() !== "" && Number.isFinite(Number(investor.ticketMax));
    const min = hasMin ? Number(investor.ticketMin) : Number.NaN;
    const max = hasMax ? Number(investor.ticketMax) : Number.NaN;
    for (const startup of startups) {
      let score = 0;
      const reasons = [];
      const missing = [];
      const targetSectors = tokens(startup.targetSector || startup.sectors);
      const targetStage = tokens(startup.targetStage || startup.stage);
      const targetGeo = clean(startup.jurisdiction).toLocaleLowerCase();
      const targetAmount = Number(startup.targetAmount);
      if (investorSectors.size && targetSectors.size) {
        const shared = [...targetSectors].filter(value => investorSectors.has(value));
        if (shared.length) { score += 35; reasons.push("Sector mandate overlaps: " + shared.join(", ")); }
        else reasons.push("No sector overlap found");
      } else missing.push("sector mandate or target sector");
      if (investorStages.size && targetStage.size) {
        const shared = [...targetStage].filter(value => investorStages.has(value));
        if (shared.length) { score += 30; reasons.push("Stage mandate overlaps: " + shared.join(", ")); }
        else reasons.push("No stage overlap found");
      } else missing.push("investment stage");
      if (investorGeographies.size && targetGeo) {
        const global = investorGeographies.has("global");
        const locationMatch = global || [...investorGeographies].some(value => targetGeo.includes(value));
        if (locationMatch) { score += 15; reasons.push(global ? "Investor geography includes global mandates" : "Jurisdiction matches investor geography"); }
        else reasons.push("Jurisdiction not in saved investor geography");
      } else missing.push("geography");
      if (Number.isFinite(targetAmount) && targetAmount > 0 && (hasMin || hasMax)) {
        const lower = hasMin && min > 0 ? min : 0;
        const upper = hasMax && max > 0 ? max : Number.POSITIVE_INFINITY;
        if (targetAmount >= lower && targetAmount <= upper && clean(investor.ticketCurrency).toUpperCase() === clean(startup.targetCurrency || investor.ticketCurrency).toUpperCase()) {
          score += 20; reasons.push("Target amount falls within stated ticket range");
        } else reasons.push("Ticket size or currency does not fit");
      } else missing.push("ticket range or target amount");
      if (score > 0) matches.push({
        investorId: investor.id, investorName: investor.name, startupId: startup.id,
        startupName: startup.name, score, reasons, missing, confidence: "heuristic"
      });
    }
  }
  return matches.sort((a, b) => b.score - a.score || a.investorName.localeCompare(b.investorName));
}

export function validateCapitalEvent(event) {
  const amount = Number(event?.amount);
  const currency = clean(event?.currency).toUpperCase();
  const issues = [];
  if (!clean(event?.entityId)) issues.push("Select the fund, investor or company this event belongs to.");
  if (!CAPITAL_EVENT_TYPES.includes(clean(event?.eventType))) issues.push("Choose a supported capital event type.");
  if (!Number.isFinite(amount) || amount <= 0) issues.push("Amount must be a positive number.");
  if (!/^[A-Z]{3}$/.test(currency)) issues.push("Currency must be a three-letter ISO code, for example INR or USD.");
  const dateText = clean(event?.occurredAt);
  const parsedDate = new Date(dateText + "T00:00:00Z");
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateText) || !Number.isFinite(parsedDate.getTime()) || parsedDate.toISOString().slice(0, 10) !== dateText) {
    issues.push("Enter a valid event date.");
  }
  return issues;
}

export function parseCapitalImport(value) {
  let parsed = value;
  if (typeof value === "string") {
    try { parsed = JSON.parse(value); } catch { throw new Error("The file is not valid JSON."); }
  }
  if (!parsed || typeof parsed !== "object" || parsed.version !== 1 || !Array.isArray(parsed.records)) {
    throw new Error("Unsupported AXIVESTRA Capital Intelligence backup format.");
  }
  if (parsed.records.length > 10000) throw new Error("Import is limited to 10,000 records per file.");
  const allowedKinds = new Set(["entity", "relationship", "event", "source", "candidate", "startup_profile", "technology_profile", "technology_assessment", "funding_opportunity", "funding_application", "investor_match_profile", "match_decision", "founder_readiness_profile", "fundraising_pipeline", "fundraising_activity", "financial_snapshot", "due_diligence_item", "cap_table_snapshot", "cap_table_holding", "cap_table_round_scenario", "term_sheet", "data_room_document", "data_room_request", "data_room_review", "vc_fund_profile", "vc_lp_commitment", "vc_capital_call", "vc_capital_call_payment", "vc_lp_distribution", "vc_fund_nav", "lead", "workspace_prospect"]);
  const rows = parsed.records.filter(row => row && typeof row === "object" && typeof row.id === "string" && row.id.length > 0 && allowedKinds.has(row.kind));
  if (rows.length !== parsed.records.length) throw new Error("The file contains records with missing IDs or unsupported record types.");
  return rows;
}
