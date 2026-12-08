export const FINANCIAL_PERIOD_TYPES = Object.freeze(["actual", "forecast"]);
export const FINANCIAL_AMOUNT_FIELDS = Object.freeze([
  "revenue", "costOfGoodsSold", "operatingExpenses", "ebitda", "netIncome",
  "cashBalance", "monthlyNetBurn", "totalDebt", "totalAssets", "totalLiabilities",
  "accountsReceivable", "accountsPayable"
]);
export const DILIGENCE_CATEGORIES = Object.freeze([
  "corporate_legal", "financial", "tax", "cap_table", "intellectual_property",
  "commercial", "product_technology", "people", "regulatory_compliance", "contracts", "other"
]);
export const DILIGENCE_STATUSES = Object.freeze(["requested", "received", "under_review", "verified", "issue", "waived"]);
export const DILIGENCE_PRIORITIES = Object.freeze(["low", "normal", "high", "critical"]);

const clean = value => String(value ?? "").trim();
const hasValue = value => value !== null && value !== undefined && clean(value) !== "";
const validDate = value => {
  const text = clean(value);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(text)) return false;
  const parsed = new Date(text + "T00:00:00Z");
  return Number.isFinite(parsed.getTime()) && parsed.toISOString().slice(0, 10) === text;
};
const startupRows = records => records.filter(row => row?.kind === "entity" && ["startup", "company"].includes(clean(row.entityType)));

export function validateFinancialSnapshot(input, records = []) {
  const issues = [];
  if (!startupRows(records).some(row => row.id === clean(input?.startupEntityId))) {
    issues.push("Choose an existing canonical startup or company.");
  }
  if (!FINANCIAL_PERIOD_TYPES.includes(clean(input?.periodType))) {
    issues.push("Choose actual or forecast for this financial period.");
  }
  const currency = clean(input?.currency).toUpperCase();
  if (!/^[A-Z]{3}$/.test(currency)) issues.push("Currency must be a three-letter ISO code.");
  if (!validDate(input?.periodStart)) issues.push("Enter a valid period start date.");
  if (!validDate(input?.periodEnd)) issues.push("Enter a valid period end date.");
  if (validDate(input?.periodStart) && validDate(input?.periodEnd) && input.periodStart > input.periodEnd) {
    issues.push("Period start date must be on or before the period end date.");
  }
  let hasAmount = false;
  for (const field of FINANCIAL_AMOUNT_FIELDS) {
    if (!hasValue(input?.[field])) continue;
    hasAmount = true;
    const amount = Number(input[field]);
    if (!Number.isFinite(amount)) issues.push(field + " must be a valid number.");
    else if (amount < 0 && !["ebitda", "netIncome"].includes(field)) issues.push(field + " cannot be negative.");
  }
  if (!hasAmount) issues.push("Enter at least one financial amount.");
  for (const field of ["sourceRef", "notes"]) {
    if (clean(input?.[field]).length > 4000) issues.push(field + " is limited to 4,000 characters.");
  }
  return [...new Set(issues)];
}

/** Derives only metrics for which the required inputs are explicitly present. */
export function assessFinancialSnapshot(snapshot = {}) {
  const read = field => hasValue(snapshot[field]) && Number.isFinite(Number(snapshot[field])) ? Number(snapshot[field]) : null;
  const revenue = read("revenue");
  const cogs = read("costOfGoodsSold");
  const ebitda = read("ebitda");
  const netIncome = read("netIncome");
  const cash = read("cashBalance");
  const monthlyBurn = read("monthlyNetBurn");
  const assets = read("totalAssets");
  const debt = read("totalDebt");
  const grossProfit = revenue !== null && cogs !== null ? revenue - cogs : null;
  return {
    currency: clean(snapshot.currency).toUpperCase(),
    grossProfit,
    grossMarginPercent: grossProfit !== null && revenue > 0 ? grossProfit / revenue * 100 : null,
    ebitdaMarginPercent: ebitda !== null && revenue !== null && revenue > 0 ? ebitda / revenue * 100 : null,
    netMarginPercent: netIncome !== null && revenue !== null && revenue > 0 ? netIncome / revenue * 100 : null,
    runwayMonths: cash !== null && monthlyBurn !== null && monthlyBurn > 0 ? cash / monthlyBurn : null,
    debtToAssetsRatio: debt !== null && assets !== null && assets > 0 ? debt / assets : null
  };
}

export function findFinancialSnapshot(records = [], input = {}) {
  return records.find(row => row?.kind === "financial_snapshot"
    && row.startupEntityId === input.startupEntityId
    && row.periodType === input.periodType
    && row.periodStart === input.periodStart
    && row.periodEnd === input.periodEnd) || null;
}

export function validateDiligenceItem(input, records = []) {
  const issues = [];
  if (!startupRows(records).some(row => row.id === clean(input?.startupEntityId))) {
    issues.push("Choose an existing canonical startup or company.");
  }
  if (!DILIGENCE_CATEGORIES.includes(clean(input?.category))) issues.push("Choose a supported due-diligence category.");
  if (!DILIGENCE_STATUSES.includes(clean(input?.status))) issues.push("Choose a supported due-diligence status.");
  if (!DILIGENCE_PRIORITIES.includes(clean(input?.priority))) issues.push("Choose a supported priority.");
  if (!clean(input?.title)) issues.push("Request title is required.");
  if (clean(input?.title).length > 240) issues.push("Request title is limited to 240 characters.");
  if (clean(input?.dueDate) && !validDate(input.dueDate)) issues.push("Due date must be a valid calendar date.");
  if (clean(input?.requestedAt) && !validDate(input.requestedAt)) issues.push("Requested date must be a valid calendar date.");
  for (const field of ["owner", "evidenceRef", "notes", "reviewerNotes"]) {
    if (clean(input?.[field]).length > 4000) issues.push(field + " is limited to 4,000 characters.");
  }
  if (input?.status === "verified" && !clean(input?.evidenceRef)) {
    issues.push("An evidence locator is required before a diligence item can be verified.");
  }
  if (input?.status === "waived" && !clean(input?.reviewerNotes)) {
    issues.push("Record a reason in reviewer notes before waiving a diligence item.");
  }
  return [...new Set(issues)];
}

export function summarizeDueDiligence(records = [], today = new Date().toISOString().slice(0, 10)) {
  const items = records.filter(row => row?.kind === "due_diligence_item");
  const open = items.filter(row => !["verified", "waived"].includes(row.status));
  const counts = Object.fromEntries(DILIGENCE_STATUSES.map(status => [status, items.filter(row => row.status === status).length]));
  return {
    total: items.length,
    open: open.length,
    overdue: open.filter(row => row.dueDate && row.dueDate < today).length,
    dueToday: open.filter(row => row.dueDate === today).length,
    ...counts
  };
}
