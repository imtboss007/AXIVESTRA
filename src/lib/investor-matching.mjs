export const INVESTOR_MATCH_WEIGHTS = Object.freeze({
  sector: 25, stage: 20, geography: 15, ticket: 20, technology: 10, evidence: 10
});
export const MATCH_DECISION_STATUSES = ["shortlisted", "not_a_fit", "revisit", "meeting_scheduled", "passed"];

const clean = value => String(value ?? "").trim();
const values = value => (Array.isArray(value) ? value : clean(value).split(/[,;\n]+/))
  .map(item => clean(item).toLocaleLowerCase()).filter(Boolean);
const intersect = (left, right) => left.filter(item => right.includes(item));
const unique = items => [...new Set(items)];
const stageRank = value => {
  const text = clean(value).toLocaleLowerCase().replace(/[._-]+/g, " ").replace(/\s+/g, " ");
  if (["idea", "concept", "pre seed", "preseed"].includes(text)) return 0;
  if (["seed", "early seed"].includes(text)) return 1;
  if (["series a", "series a+"].includes(text)) return 2;
  if (["series b", "series b+"].includes(text)) return 3;
  if (["series c", "series c+", "growth"].includes(text)) return 4;
  if (["late stage", "pre ipo", "mature"].includes(text)) return 5;
  return null;
};
const dimension = (status, weight, points, reason, missing = []) => ({ status, weight, points, reason, missing });

function textTokens(records, startupId) {
  const links = records.filter(item => item?.kind === "technology_assessment" && item.startupEntityId === startupId);
  const technologyIds = new Set(links.map(item => item.technologyId));
  return records.filter(item => item?.kind === "technology_profile" && technologyIds.has(item.id))
    .flatMap(item => [item.name, item.category, item.domain, item.capabilities, item.applications])
    .flatMap(values);
}

export function validateInvestorMatchProfile(input, investors = []) {
  const issues = [];
  if (!investors.some(item => item?.kind === "entity" && ["investor", "fund"].includes(item.entityType) && item.id === clean(input.investorId))) {
    issues.push("Choose an existing canonical investor or fund.");
  }
  if (clean(input.technologyFocus).length > 2000) issues.push("Technology focus is limited to 2,000 characters.");
  if (clean(input.excludedSectors).length > 2000) issues.push("Excluded sectors are limited to 2,000 characters.");
  if (clean(input.restrictedGeographies).length > 2000) issues.push("Restricted geographies are limited to 2,000 characters.");
  return issues;
}

export function validateMatchDecision(input, records = []) {
  const issues = [];
  const entities = records.filter(item => item?.kind === "entity");
  if (!entities.some(item => item.id === clean(input.investorId) && ["investor", "fund"].includes(item.entityType))) {
    issues.push("Choose an existing investor or fund.");
  }
  if (!entities.some(item => item.id === clean(input.startupId) && ["startup", "company"].includes(item.entityType))) {
    issues.push("Choose an existing startup or company.");
  }
  if (!MATCH_DECISION_STATUSES.includes(clean(input.status))) issues.push("Choose a supported match decision.");
  if (input.score !== null && input.score !== undefined && (!Number.isFinite(Number(input.score)) || Number(input.score) < 0 || Number(input.score) > 100)) {
    issues.push("Match score must be between 0 and 100.");
  }
  return issues;
}

export function evaluateInvestorStartupMatch(records = [], investor, startup) {
  const rows = Array.isArray(records) ? records : [];
  if (!investor || investor.kind !== "entity" || !["investor", "fund"].includes(investor.entityType)) {
    return { investorId: investor?.id || "", investorName: String(investor?.name || "Unknown investor"), startupId: startup?.id || "", startupName: String(startup?.name || "Unknown startup"), score: null, coveragePercent: 0, confidence: "low", status: "needs_review", factors: [], reasons: [], missing: ["Canonical investor profile is required."], exclusions: [] };
  }
  if (!startup || startup.kind !== "entity" || !["startup", "company"].includes(startup.entityType)) {
    return { investorId: investor.id, investorName: String(investor.name || "Unknown investor"), startupId: startup?.id || "", startupName: String(startup?.name || "Unknown startup"), score: null, coveragePercent: 0, confidence: "low", status: "needs_review", factors: [], reasons: [], missing: ["Canonical startup/company profile is required."], exclusions: [] };
  }

  const profile = rows.find(item => item?.kind === "startup_profile" && item.startupEntityId === startup.id) || null;
  const investorProfile = rows.find(item => item?.kind === "investor_match_profile" && item.investorId === investor.id) || null;
  const factors = [];
  const reasons = [];
  const missing = [];
  const exclusions = [];

  const investorSectors = values(investor.sectors);
  const startupSectors = unique([...values(startup.targetSector), ...values(startup.sectors), ...values(profile?.industry)]);
  if (!investorSectors.length || !startupSectors.length) {
    factors.push(dimension("unknown", INVESTOR_MATCH_WEIGHTS.sector, 0, "Sector fit cannot be evaluated.", ["Investor sector mandate", "Startup sector"]));
    missing.push("sector mandate / startup sector");
  } else {
    const shared = intersect(investorSectors, startupSectors);
    const points = shared.length ? INVESTOR_MATCH_WEIGHTS.sector : 0;
    factors.push(dimension(shared.length ? "match" : "mismatch", INVESTOR_MATCH_WEIGHTS.sector, points, shared.length ? "Sector overlap: " + shared.join(", ") : "No exact sector overlap."));
    if (shared.length) reasons.push("Sector: " + shared.join(", "));
  }

  const investorStages = values(investor.stages);
  const startupStages = unique([...values(startup.targetStage), ...values(profile?.commercialStage)]);
  if (!investorStages.length || !startupStages.length) {
    factors.push(dimension("unknown", INVESTOR_MATCH_WEIGHTS.stage, 0, "Investment stage cannot be evaluated.", ["Investor stage mandate", "Startup stage"]));
    missing.push("investment stage");
  } else {
    const shared = intersect(investorStages, startupStages);
    let points = shared.length ? INVESTOR_MATCH_WEIGHTS.stage : 0;
    let reason = shared.length ? "Exact stage overlap: " + shared.join(", ") : "No exact stage overlap.";
    let status = shared.length ? "match" : "mismatch";
    if (!shared.length) {
      const near = investorStages.flatMap(a => {
        const rankA = stageRank(a);
        return startupStages.filter(b => rankA !== null && stageRank(b) !== null && Math.abs(rankA - stageRank(b)) === 1).map(b => [a,b]);
      });
      if (near.length) {
        points = Math.round(INVESTOR_MATCH_WEIGHTS.stage * 0.6);
        status = "partial";
        reason = "Adjacent stage only: " + near.map(pair => pair.join(" ↔ ")).join(", ");
      }
    }
    factors.push(dimension(status, INVESTOR_MATCH_WEIGHTS.stage, points, reason));
    if (points) reasons.push(reason);
  }

  const investorGeographies = values(investor.geographies);
  const startupGeographies = unique([...values(startup.jurisdiction), ...values(profile?.operatingGeography)]);
  if (!investorGeographies.length || !startupGeographies.length) {
    factors.push(dimension("unknown", INVESTOR_MATCH_WEIGHTS.geography, 0, "Geography cannot be evaluated.", ["Investor geography mandate", "Startup jurisdiction / operating geography"]));
    missing.push("geography");
  } else {
    const global = investorGeographies.includes("global") || investorGeographies.includes("worldwide");
    const shared = intersect(investorGeographies, startupGeographies);
    const points = global || shared.length ? INVESTOR_MATCH_WEIGHTS.geography : 0;
    factors.push(dimension(points ? "match" : "mismatch", INVESTOR_MATCH_WEIGHTS.geography, points, global ? "Investor mandate includes global coverage." : shared.length ? "Geography overlap: " + shared.join(", ") : "No exact geography overlap."));
    if (points) reasons.push(global ? "Global geography mandate" : "Geography: " + shared.join(", "));
  }

  const targetAmount = Number(startup.targetAmount);
  const hasTargetAmount = startup.targetAmount !== null && startup.targetAmount !== undefined && clean(startup.targetAmount) !== "" && Number.isFinite(targetAmount) && targetAmount > 0;
  const minValue = Number(investor.ticketMin), maxValue = Number(investor.ticketMax);
  const hasMin = investor.ticketMin !== null && investor.ticketMin !== undefined && clean(investor.ticketMin) !== "" && Number.isFinite(minValue) && minValue >= 0;
  const hasMax = investor.ticketMax !== null && investor.ticketMax !== undefined && clean(investor.ticketMax) !== "" && Number.isFinite(maxValue) && maxValue >= 0;
  if (!hasTargetAmount || (!hasMin && !hasMax)) {
    factors.push(dimension("unknown", INVESTOR_MATCH_WEIGHTS.ticket, 0, "Ticket fit cannot be evaluated.", ["Startup target amount", "Investor minimum or maximum ticket"]));
    missing.push("ticket size");
  } else {
    const investorCurrency = clean(investor.ticketCurrency).toUpperCase();
    const startupCurrency = clean(startup.targetCurrency || investor.ticketCurrency).toUpperCase();
    if (!investorCurrency || !startupCurrency || investorCurrency !== startupCurrency) {
      factors.push(dimension("mismatch", INVESTOR_MATCH_WEIGHTS.ticket, 0, "Ticket currencies differ; no FX conversion is assumed."));
    } else {
      const inRange = (!hasMin || targetAmount >= minValue) && (!hasMax || targetAmount <= maxValue);
      factors.push(dimension(inRange ? "match" : "mismatch", INVESTOR_MATCH_WEIGHTS.ticket, inRange ? INVESTOR_MATCH_WEIGHTS.ticket : 0, inRange ? "Target amount falls within the saved ticket range." : "Target amount falls outside the saved ticket range."));
      if (inRange) reasons.push("Ticket range: " + investorCurrency);
    }
  }

  const technologyFocus = values(investorProfile?.technologyFocus);
  const startupTechnology = textTokens(rows, startup.id);
  if (!technologyFocus.length || !startupTechnology.length) {
    factors.push(dimension("unknown", INVESTOR_MATCH_WEIGHTS.technology, 0, "Technology thesis overlap cannot be evaluated.", ["Investor technology focus", "Linked startup technology profile"]));
    missing.push("technology focus / startup technology assessment");
  } else {
    const shared = intersect(technologyFocus, startupTechnology);
    factors.push(dimension(shared.length ? "match" : "mismatch", INVESTOR_MATCH_WEIGHTS.technology, shared.length ? INVESTOR_MATCH_WEIGHTS.technology : 0, shared.length ? "Technology overlap: " + shared.join(", ") : "No exact technology thesis overlap."));
    if (shared.length) reasons.push("Technology: " + shared.join(", "));
  }

  const investorEvidence = Boolean(clean(investor.sourceRef));
  const startupEvidence = Boolean(clean(profile?.evidenceRef) || clean(startup.sourceRef));
  if (!investorEvidence && !startupEvidence) {
    factors.push(dimension("unknown", INVESTOR_MATCH_WEIGHTS.evidence, 0, "Evidence coverage cannot be assessed.", ["Investor evidence", "Startup evidence"]));
    missing.push("source evidence");
  } else {
    const bothVerified = investorEvidence && startupEvidence
      && investor.verificationStatus === "verified"
      && (profile?.verificationStatus === "verified" || startup.verificationStatus === "verified");
    const bothSourced = investorEvidence && startupEvidence;
    const points = bothVerified ? 10 : bothSourced ? 6 : 3;
    factors.push(dimension(bothVerified ? "verified" : "partial", INVESTOR_MATCH_WEIGHTS.evidence, points, bothVerified ? "Investor and startup evidence are internally marked verified." : bothSourced ? "Both sides have evidence locators but are not both verified." : "Only one side currently has an evidence locator."));
    if (!bothVerified) missing.push("independent review of both sides' evidence");
  }

  const excludedSectors = values(investorProfile?.excludedSectors);
  const restrictedGeographies = values(investorProfile?.restrictedGeographies);
  const sectorConflicts = intersect(excludedSectors, startupSectors);
  const geographyConflicts = intersect(restrictedGeographies, startupGeographies);
  if (sectorConflicts.length) exclusions.push("Excluded sector(s): " + sectorConflicts.join(", "));
  if (geographyConflicts.length) exclusions.push("Restricted geography/geographies: " + geographyConflicts.join(", "));

  const applicableWeight = factors.filter(item => item.status !== "unknown").reduce((sum, item) => sum + item.weight, 0);
  const points = factors.reduce((sum, item) => sum + item.points, 0);
  const score = applicableWeight ? Math.round(points / applicableWeight * 100) : null;
  const coveragePercent = applicableWeight;
  const confidence = coveragePercent >= 75 ? "high" : coveragePercent >= 50 ? "medium" : "low";
  const status = exclusions.length ? "excluded" : score === null ? "needs_review" : "ranked";
  return {
    investorId: investor.id, investorName: String(investor.name || "Unnamed investor"),
    startupId: startup.id, startupName: String(startup.name || "Unnamed startup"),
    score, coveragePercent, confidence, status, factors, reasons, missing, exclusions
  };
}

export function rankInvestorMatches(records = [], startupId = "") {
  const rows = Array.isArray(records) ? records : [];
  const startup = rows.find(item => item?.kind === "entity" && item.id === startupId && ["startup", "company"].includes(item.entityType));
  if (!startup) return [];
  return rows.filter(item => item?.kind === "entity" && ["investor", "fund"].includes(item.entityType))
    .map(investor => evaluateInvestorStartupMatch(rows, investor, startup))
    .sort((a,b) => {
      if (a.status === "excluded" && b.status !== "excluded") return 1;
      if (b.status === "excluded" && a.status !== "excluded") return -1;
      if (a.score === null && b.score !== null) return 1;
      if (b.score === null && a.score !== null) return -1;
      return (b.score ?? -1) - (a.score ?? -1) || b.coveragePercent - a.coveragePercent || a.investorName.localeCompare(b.investorName);
    });
}
