export const CAP_TABLE_SECURITY_TYPES = Object.freeze(["common", "preferred", "option_grant", "option_pool", "warrant"]);
export const CAP_TABLE_HOLDER_TYPES = Object.freeze(["founder", "investor", "employee", "option_pool", "other"]);
export const CAP_TABLE_HOLDING_STATUSES = Object.freeze(["active", "cancelled"]);
export const TERM_SHEET_INSTRUMENT_TYPES = Object.freeze(["priced_equity", "safe", "convertible_note", "other"]);
export const TERM_SHEET_STATUSES = Object.freeze(["draft", "received", "under_review", "accepted", "rejected", "expired"]);
export const TERM_SHEET_PARTICIPATION_TYPES = Object.freeze(["non_participating", "participating", "capped_participating"]);
export const TERM_SHEET_ANTI_DILUTION_TYPES = Object.freeze(["none", "broad_based_weighted_average", "full_ratchet", "other"]);

const clean = value => String(value ?? "").trim();
const hasValue = value => value !== null && value !== undefined && clean(value) !== "";
const validDate = value => {
  const text = clean(value);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(text)) return false;
  const parsed = new Date(text + "T00:00:00Z");
  return Number.isFinite(parsed.getTime()) && parsed.toISOString().slice(0, 10) === text;
};
const companies = records => records.filter(row => row?.kind === "entity" && ["startup", "company"].includes(clean(row.entityType)));
const snapshots = records => records.filter(row => row?.kind === "cap_table_snapshot");

export function validateCapTableSnapshot(input, records = []) {
  const issues = [];
  if (!companies(records).some(row => row.id === clean(input?.companyEntityId))) issues.push("Choose an existing canonical startup or company.");
  if (!validDate(input?.asOfDate)) issues.push("Enter a valid cap table as-of date.");
  if (!/^[A-Z]{3}$/.test(clean(input?.currency).toUpperCase())) issues.push("Currency must be a three-letter ISO code.");
  if (clean(input?.notes).length > 4000) issues.push("Notes are limited to 4,000 characters.");
  if (snapshots(records).some(row => row.companyEntityId === clean(input?.companyEntityId) && row.asOfDate === clean(input?.asOfDate))) {
    issues.push("A cap table snapshot already exists for this company and date.");
  }
  return [...new Set(issues)];
}

export function validateCapTableHolding(input, records = []) {
  const issues = [];
  const snapshot = snapshots(records).find(row => row.id === clean(input?.snapshotId));
  if (!snapshot) issues.push("Choose an existing cap table snapshot.");
  if (!companies(records).some(row => row.id === clean(input?.companyEntityId))) issues.push("Choose an existing canonical startup or company.");
  if (snapshot && snapshot.companyEntityId !== clean(input?.companyEntityId)) issues.push("Holding company must match the selected cap table snapshot.");
  if (!clean(input?.holderName)) issues.push("Holder name is required.");
  if (!CAP_TABLE_HOLDER_TYPES.includes(clean(input?.holderType))) issues.push("Choose a supported holder type.");
  if (!CAP_TABLE_SECURITY_TYPES.includes(clean(input?.securityType))) issues.push("Choose a supported security type.");
  const shares = Number(input?.shareCount);
  if (!Number.isSafeInteger(shares) || shares <= 0) issues.push("Share count must be a positive whole number.");
  if (hasValue(input?.holderEntityId) && !records.some(row => row?.kind === "entity" && row.id === clean(input.holderEntityId))) issues.push("Holder identity must link to an existing canonical entity.");
  if (!CAP_TABLE_HOLDING_STATUSES.includes(clean(input?.status))) issues.push("Choose active or cancelled holding status.");
  if (hasValue(input?.issueDate) && !validDate(input.issueDate)) issues.push("Issue date must be a valid calendar date.");
  if (hasValue(input?.pricePerShare) && (!Number.isFinite(Number(input.pricePerShare)) || Number(input.pricePerShare) < 0)) {
    issues.push("Price per share must be zero or a positive number.");
  }
  for (const field of ["shareClass", "evidenceRef", "notes"]) {
    if (clean(input?.[field]).length > 4000) issues.push(field + " is limited to 4,000 characters.");
  }
  return [...new Set(issues)];
}

export function summarizeCapTable(records = [], snapshotId = "") {
  const snapshot = snapshots(records).find(row => row.id === snapshotId);
  if (!snapshot) return { snapshotId, currency: "", totalFullyDilutedShares: 0, holders: [], holdingCount: 0 };
  const holdings = records.filter(row => row?.kind === "cap_table_holding"
    && row.snapshotId === snapshotId && row.status === "active"
    && Number.isFinite(Number(row.shareCount)) && Number(row.shareCount) > 0);
  const totalFullyDilutedShares = holdings.reduce((sum, row) => sum + Number(row.shareCount), 0);
  const grouped = new Map();
  for (const row of holdings) {
    const key = clean(row.holderEntityId) ? "entity:" + clean(row.holderEntityId) : "name:" + clean(row.holderName).toLocaleLowerCase();
    const current = grouped.get(key) || { holderName: clean(row.holderName), holderType: clean(row.holderType), shares: 0, securities: [] };
    current.shares += Number(row.shareCount);
    current.securities.push(clean(row.securityType));
    grouped.set(key, current);
  }
  const holders = [...grouped.values()].map(row => ({
    ...row,
    ownershipPercent: totalFullyDilutedShares > 0 ? row.shares / totalFullyDilutedShares * 100 : null
  })).sort((a, b) => b.shares - a.shares || a.holderName.localeCompare(b.holderName));
  return { snapshotId, currency: clean(snapshot.currency).toUpperCase(), totalFullyDilutedShares, holders, holdingCount: holdings.length };
}

export function validateCapTableRound(input, records = []) {
  const issues = [];
  const snapshot = snapshots(records).find(row => row.id === clean(input?.snapshotId));
  if (!snapshot) issues.push("Choose an existing cap table snapshot.");
  if (summarizeCapTable(records, clean(input?.snapshotId)).totalFullyDilutedShares <= 0) {
    issues.push("Add at least one active shareholding before modelling a round.");
  }
  const valuation = Number(input?.preMoneyValuation);
  const investment = Number(input?.investmentAmount);
  if (!Number.isFinite(valuation) || valuation <= 0) issues.push("Pre-money valuation must be a positive number.");
  if (!Number.isFinite(investment) || investment <= 0) issues.push("New investment amount must be a positive number.");
  const currency = clean(input?.currency).toUpperCase();
  if (!/^[A-Z]{3}$/.test(currency)) issues.push("Currency must be a three-letter ISO code.");
  if (snapshot && currency !== clean(snapshot.currency).toUpperCase()) issues.push("Round currency must match the cap table currency. FX conversion is not performed.");
  if (!clean(input?.newInvestorName)) issues.push("New investor name is required.");
  if (clean(input?.newInvestorName).length > 240) issues.push("New investor name is limited to 240 characters.");
  return [...new Set(issues)];
}

/** Simple priced-equity model; excludes pool refresh, fees, convertibles and bespoke adjustments. */
export function calculateCapTableRound(input, records = []) {
  const issues = validateCapTableRound(input, records);
  if (issues.length) return { issues, result: null };
  const summary = summarizeCapTable(records, clean(input.snapshotId));
  const preMoneyValuation = Number(input.preMoneyValuation);
  const investmentAmount = Number(input.investmentAmount);
  const pricePerShare = preMoneyValuation / summary.totalFullyDilutedShares;
  const newShares = investmentAmount / pricePerShare;
  const postMoneyShares = summary.totalFullyDilutedShares + newShares;
  return {
    issues: [],
    result: {
      currency: summary.currency, preMoneyValuation, investmentAmount,
      postMoneyValuation: preMoneyValuation + investmentAmount,
      existingFullyDilutedShares: summary.totalFullyDilutedShares,
      pricePerShare, newShares, postMoneyFullyDilutedShares: postMoneyShares,
      newInvestorOwnershipPercent: newShares / postMoneyShares * 100,
      existingHolderDilutionPercent: newShares / postMoneyShares * 100
    }
  };
}

export function validateTermSheet(input, records = []) {
  const issues = [];
  if (!companies(records).some(row => row.id === clean(input?.companyEntityId))) issues.push("Choose an existing canonical startup or company.");
  if (hasValue(input?.investorEntityId) && !records.some(row => row?.kind === "entity"
    && row.id === clean(input.investorEntityId) && ["investor", "fund"].includes(clean(row.entityType)))) {
    issues.push("Selected investor must be an existing canonical investor or fund.");
  }
  if (!clean(input?.title)) issues.push("Term sheet title is required.");
  if (clean(input?.title).length > 240) issues.push("Term sheet title is limited to 240 characters.");
  if (!TERM_SHEET_INSTRUMENT_TYPES.includes(clean(input?.instrumentType))) issues.push("Choose a supported instrument type.");
  if (!TERM_SHEET_STATUSES.includes(clean(input?.status))) issues.push("Choose a supported term sheet status.");
  if (!/^[A-Z]{3}$/.test(clean(input?.currency).toUpperCase())) issues.push("Currency must be a three-letter ISO code.");
  if (!hasValue(input?.investmentAmount)) issues.push("Investment amount is required.");
  if (clean(input?.instrumentType) === "priced_equity" && !hasValue(input?.preMoneyValuation)) issues.push("Pre-money valuation is required for priced equity.");
  if (["safe", "convertible_note"].includes(clean(input?.instrumentType)) && !hasValue(input?.valuationCap) && !hasValue(input?.discountPercent)) issues.push("A valuation cap or discount is required for a SAFE or convertible note draft.");
  for (const field of ["investmentAmount", "preMoneyValuation", "valuationCap"]) {
    if (hasValue(input?.[field]) && (!Number.isFinite(Number(input[field])) || Number(input[field]) <= 0)) {
      issues.push(field + " must be a positive number when provided.");
    }
  }
  for (const field of ["discountPercent", "interestRatePercent", "liquidationPreferenceMultiple", "esopPoolPercent"]) {
    if (hasValue(input?.[field])) {
      const value = Number(input[field]);
      if (!Number.isFinite(value) || value < 0 || value > 100) issues.push(field + " must be between 0 and 100.");
    }
  }
  for (const field of ["maturityMonths", "founderVestingMonths", "cliffMonths"]) {
    if (hasValue(input?.[field]) && (!Number.isInteger(Number(input[field])) || Number(input[field]) < 0 || Number(input[field]) > 1200)) {
      issues.push(field + " must be a whole number from 0 to 1,200.");
    }
  }
  if (!TERM_SHEET_PARTICIPATION_TYPES.includes(clean(input?.participation))) issues.push("Choose a supported liquidation participation term.");
  if (!TERM_SHEET_ANTI_DILUTION_TYPES.includes(clean(input?.antiDilution))) issues.push("Choose a supported anti-dilution term.");
  if (hasValue(input?.expiryDate) && !validDate(input.expiryDate)) issues.push("Expiry date must be a valid calendar date.");
  if (hasValue(input?.founderVestingMonths) && hasValue(input?.cliffMonths)
    && Number(input.cliffMonths) > Number(input.founderVestingMonths)) {
    issues.push("Founder vesting cliff cannot exceed the total vesting period.");
  }
  for (const field of ["roundStage", "protectiveProvisions", "evidenceRef", "notes"]) {
    if (clean(input?.[field]).length > 4000) issues.push(field + " is limited to 4,000 characters.");
  }
  return [...new Set(issues)];
}

export function summarizeTermSheets(records = [], companyEntityId = "") {
  return records.filter(row => row?.kind === "term_sheet" && row.companyEntityId === companyEntityId)
    .sort((a, b) => clean(b.updatedAt || b.createdAt).localeCompare(clean(a.updatedAt || a.createdAt)));
}

/** Version a new term-sheet record without mutating earlier draft history. */
export function nextTermSheetRevision(records = [], input = {}) {
  const key = clean(input.title).toLocaleLowerCase();
  const versions = records.filter(row => row?.kind === "term_sheet"
    && row.companyEntityId === clean(input.companyEntityId)
    && clean(row.investorEntityId) === clean(input.investorEntityId)
    && clean(row.title).toLocaleLowerCase() === key);
  return versions.reduce((max, row) => Math.max(max, Number.isSafeInteger(Number(row.revision)) && Number(row.revision) > 0 ? Number(row.revision) : 0), 0) + 1;
}
