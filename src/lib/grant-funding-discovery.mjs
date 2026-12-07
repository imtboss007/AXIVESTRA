export const FUNDING_TYPES = ["grant", "subsidy", "research_award", "prize", "fellowship", "loan", "tax_credit", "challenge"];
export const FUNDING_APPLICATION_STATUSES = ["research", "drafting", "submitted", "shortlisted", "approved", "rejected", "withdrawn", "on_hold", "closed"];

const clean = value => String(value ?? "").trim();
const list = value => Array.isArray(value) ? value.map(clean).filter(Boolean) : clean(value).split(/[,;\n]+/).map(item => item.trim()).filter(Boolean);
const includesAny = (left, right) => left.some(a => right.some(b => a.toLocaleLowerCase() === b.toLocaleLowerCase()));
const validDate = value => { const date = clean(value); if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return false; const parsed = new Date(date + "T00:00:00.000Z"); return Number.isFinite(parsed.getTime()) && parsed.toISOString().slice(0, 10) === date; };
  const text = clean(value);
  const parts = text.split("-");
  if (parts.length !== 3 || parts[0].length !== 4 || parts[1].length !== 2 || parts[2].length !== 2) return false;
  const [year, month, day] = parts.map(Number);
  if (!Number.isInteger(year) || !Number.isInteger(month) || !Number.isInteger(day) || year < 1 || month < 1 || month > 12 || day < 1 || day > 31) return false;
  const parsed = new Date(Date.UTC(year, month - 1, day));
  return Number.isFinite(parsed.getTime()) && parsed.getUTCFullYear() === year && parsed.getUTCMonth() + 1 === month && parsed.getUTCDate() === day;
};

export function validateFundingOpportunity(input, sources = []) {
  const issues = [];
  const source = sources.find(item => item?.id === clean(input.sourceId));
  if (!source) issues.push("Select a registered funding source.");
  if (!clean(input.name)) issues.push("Funding programme name is required.");
  if (!FUNDING_TYPES.includes(clean(input.fundingType))) issues.push("Choose a supported funding type.");
  if (!/^https:\/\//i.test(clean(input.applicationUrl))) issues.push("Application URL must use HTTPS.");
  if (!clean(input.evidenceRef)) issues.push("Add an official programme evidence locator.");
  if (!/^[A-Z]{3}$/.test(clean(input.currency).toUpperCase())) issues.push("Use a three-letter currency code.");
  for (const key of ["minimumAward", "maximumAward"]) {
    if (clean(input[key]) && (!Number.isFinite(Number(input[key])) || Number(input[key]) < 0)) issues.push(key + " must be a non-negative number.");
  }
  if (clean(input.minimumAward) && clean(input.maximumAward) && Number(input.minimumAward) > Number(input.maximumAward)) issues.push("Minimum award cannot exceed maximum award.");
  if (clean(input.openingDate) && !validDate(input.openingDate)) issues.push("Opening date must be a valid calendar date in YYYY-MM-DD format.");
  if (clean(input.closingDate) && !validDate(input.closingDate)) issues.push("Closing date must be a valid calendar date in YYYY-MM-DD format.");
  if (clean(input.openingDate) && !validDate(input.openingDate)) issues.push("Opening date must be a valid calendar date in YYYY-MM-DD format.");
  return issues;
}

export function evaluateFundingFit(opportunity, startupEntity, startupProfile = null) {
  const conflicts = [];
  const missing = [];
  const reasons = [];
  if (!opportunity || opportunity.kind !== "funding_opportunity") return { status: "needs_review", conflicts: ["Funding programme record is unavailable."], missing, reasons };
  if (!startupEntity || !["startup", "company"].includes(clean(startupEntity.entityType))) return { status: "needs_review", conflicts: ["A canonical startup/company profile is required."], missing, reasons };

  const jurisdictions = list(opportunity.jurisdictions);
  const startupJurisdictions = [startupEntity.jurisdiction, startupProfile?.operatingGeography].filter(Boolean).flatMap(list);
  if (jurisdictions.length) {
    if (!startupJurisdictions.length) missing.push("startup jurisdiction / operating geography");
    else if (includesAny(jurisdictions, startupJurisdictions)) reasons.push("Jurisdiction overlaps the programme criteria.");
    else conflicts.push("No recorded startup jurisdiction matches the programme jurisdictions.");
  }

  const sectors = list(opportunity.sectors);
  const startupSectors = [startupEntity.sectors, startupProfile?.industry].flatMap(list);
  if (sectors.length) {
    if (!startupSectors.length) missing.push("startup sector / industry");
    else if (includesAny(sectors, startupSectors)) reasons.push("Sector overlaps the programme criteria.");
    else conflicts.push("No recorded startup sector matches the programme sectors.");
  }

  const stages = list(opportunity.stages);
  const startupStages = [startupProfile?.commercialStage, startupEntity.targetStage].filter(Boolean).flatMap(list);
  if (stages.length) {
    if (!startupStages.length) missing.push("startup commercial stage");
    else if (includesAny(stages, startupStages)) reasons.push("Commercial stage overlaps the programme criteria.");
    else conflicts.push("No recorded startup stage matches the programme stages.");
  }

  const entityTypes = list(opportunity.eligibleEntityTypes);
  if (entityTypes.length) {
    if (entityTypes.some(value => value.toLocaleLowerCase() === clean(startupEntity.entityType).toLocaleLowerCase())) reasons.push("Entity type is included in the programme criteria.");
    else conflicts.push("The canonical entity type is not included in the programme criteria.");
  }

  if (!jurisdictions.length && !sectors.length && !stages.length && !entityTypes.length) missing.push("published eligibility criteria");
  const today = new Date().toISOString().slice(0, 10);
  if (opportunity.status !== "open") missing.push(opportunity.status === "closed" ? "programme reopening / current availability (recorded as closed)" : "confirmed programme availability");
  if (opportunity.closingDate && opportunity.closingDate < today) missing.push("current application window (recorded deadline has passed)");
  const status = conflicts.length ? "mismatch" : missing.length ? "needs_review" : "potential_fit";
  return { status, conflicts, missing, reasons };
}

export function validateFundingApplication(input, opportunities = [], startups = []) {
  const issues = [];
  if (!opportunities.some(item => item?.id === clean(input.opportunityId) && item?.kind === "funding_opportunity")) issues.push("Choose an existing funding programme.");
  if (!startups.some(item => item?.id === clean(input.startupEntityId) && ["startup", "company"].includes(clean(item?.entityType)))) issues.push("Choose an existing canonical startup/company.");
  if (!FUNDING_APPLICATION_STATUSES.includes(clean(input.status))) issues.push("Choose a supported application status.");
  if (clean(input.requestedAmount) && (!Number.isFinite(Number(input.requestedAmount)) || Number(input.requestedAmount) < 0)) issues.push("Requested amount must be a non-negative number.");
  if (!/^[A-Z]{3}$/.test(clean(input.currency).toUpperCase())) issues.push("Application currency must be a three-letter code.");
  if (clean(input.followUpDate) && !validDate(input.followUpDate)) issues.push("Follow-up date must be a valid calendar date in YYYY-MM-DD format.");
  return issues;
}

export function summarizeGrantFunding(records = []) {
  const rows = Array.isArray(records) ? records : [];
  const opportunities = rows.filter(item => item?.kind === "funding_opportunity");
  const applications = rows.filter(item => item?.kind === "funding_application");
  const now = new Date().toISOString().slice(0, 10);
  return {
    opportunities: opportunities.length,
    openOpportunities: opportunities.filter(item => item.status === "open" && (!item.closingDate || item.closingDate >= now)).length,
    pastDeadlines: opportunities.filter(item => item.closingDate && item.closingDate < now && item.status !== "closed").length,
    activeApplications: applications.filter(item => !["approved", "rejected", "withdrawn", "closed"].includes(item.status)).length,
    approvedApplications: applications.filter(item => item.status === "approved").length,
    unreviewed: opportunities.filter(item => item.verificationStatus !== "verified").length
  };
}
