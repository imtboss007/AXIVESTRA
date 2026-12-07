export const TECHNOLOGY_LINK_TYPES = ["develops", "uses", "licenses", "commercializes", "researches", "integrates"];
export const TECHNOLOGY_DEPLOYMENT_STATES = ["planned", "in_development", "prototype", "pilot", "deployed", "discontinued"];
export const TECHNOLOGY_IP_STATES = ["not_assessed", "none_known", "provisional", "filed", "granted", "licensed", "trade_secret", "public_domain"];

const clean = value => String(value ?? "").trim();
const hasId = (rows, id) => Array.isArray(rows) && rows.some(row => row && row.id === id);

export function validateStartupProfile(input, startupEntities = []) {
  const issues = [];
  if (!hasId(startupEntities, clean(input.startupEntityId))) issues.push("Choose an existing canonical startup or company profile.");
  if (![input.problem, input.solution, input.productOrService].some(value => clean(value))) issues.push("Add at least one of the problem, solution or product/service fields.");
  if (!clean(input.evidenceRef)) issues.push("Add a source URL or document/interview evidence reference.");
  if (clean(input.foundedYear) && (!Number.isInteger(Number(input.foundedYear)) || clean(input.foundedYear).length !== 4 || Number(input.foundedYear) < 1800 || Number(input.foundedYear) > new Date().getFullYear())) issues.push("Founded year must be a valid four-digit year.");
  return issues;
}

export function validateTechnologyProfile(input) {
  const issues = [];
  if (!clean(input.name)) issues.push("Technology name is required.");
  if (!clean(input.domain)) issues.push("Technology domain is required.");
  const trl = Number(input.technologyReadinessLevel);
  if (!Number.isInteger(trl) || trl < 1 || trl > 9) issues.push("Technology readiness level must be an integer from 1 to 9.");
  if (!TECHNOLOGY_DEPLOYMENT_STATES.includes(clean(input.deploymentState))) issues.push("Choose a supported deployment state.");
  if (!TECHNOLOGY_IP_STATES.includes(clean(input.ipStatus))) issues.push("Choose a supported IP status.");
  if (!clean(input.evidenceRef)) issues.push("Add a source URL or document evidence reference.");
  return issues;
}

export function validateTechnologyAssessment(input, startupEntities = [], technologyRecords = []) {
  const issues = [];
  if (!hasId(startupEntities, clean(input.startupEntityId))) issues.push("Choose an existing canonical startup or company.");
  if (!hasId(technologyRecords, clean(input.technologyId))) issues.push("Choose an existing technology profile.");
  if (!TECHNOLOGY_LINK_TYPES.includes(clean(input.relationshipType))) issues.push("Choose a supported startup–technology relationship.");
  if (!TECHNOLOGY_DEPLOYMENT_STATES.includes(clean(input.deploymentState))) issues.push("Choose a supported deployment state.");
  if (!clean(input.evidenceRef)) issues.push("Add evidence for this startup–technology assessment.");
  return issues;
}

export function summarizeStartupTechnology(records = []) {
  const rows = Array.isArray(records) ? records : [];
  const profiles = rows.filter(row => row?.kind === "startup_profile");
  const technologies = rows.filter(row => row?.kind === "technology_profile");
  const assessments = rows.filter(row => row?.kind === "technology_assessment");
  return {
    startupProfiles: profiles.length,
    technologies: technologies.length,
    assessments: assessments.length,
    unreviewed: rows.filter(row => ["startup_profile", "technology_profile", "technology_assessment"].includes(row?.kind) && row?.verificationStatus !== "verified").length,
    trlDistribution: Array.from({ length: 9 }, (_, index) => ({ level: index + 1, count: technologies.filter(row => Number(row.technologyReadinessLevel) === index + 1).length }))
  };
}
