export const PORTFOLIO_POSITION_STATUSES = Object.freeze(["active","partially_realised","realised","written_off","cancelled"]);
export const PORTFOLIO_INSTRUMENT_TYPES = Object.freeze(["ordinary_equity","preference_shares","convertible_note","safe","debt","fund_interest","secondary","other"]);
export const PORTFOLIO_MILESTONE_STATUSES = Object.freeze(["planned","in_progress","completed","blocked","cancelled"]);
export const PORTFOLIO_VALUATION_BASES = Object.freeze(["last_funding_round","third_party_fair_value","independent_valuation","market_observation","management_estimate","impairment","other"]);
export const PORTFOLIO_EXIT_TYPES = Object.freeze(["ipo","merger_acquisition","secondary_sale","buyback","redemption","write_off","other"]);
export const PORTFOLIO_EXIT_STATUSES = Object.freeze(["proposed","announced","completed","cancelled"]);
export const PORTFOLIO_METRIC_CATEGORIES = Object.freeze(["financial","operating","commercial","people","product","regulatory","impact","other"]);

const clean = value => String(value ?? "").trim();
const positive = value => Number.isFinite(Number(value)) && Number(value) > 0;
const nonNegative = value => Number.isFinite(Number(value)) && Number(value) >= 0;
const validCurrency = value => /^[A-Z]{3}$/.test(clean(value).toUpperCase());
const validDate = value => {
  const text = clean(value);
  if (!/^\\d{4}-\\d{2}-\\d{2}$/.test(text)) return false;
  const date = new Date(text + "T00:00:00.000Z");
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === text;
};
const rows = (records, kind) => records.filter(row => row?.kind === kind);
const entity = (records, id) => rows(records, "entity").find(row => row.id === clean(id));
const evidence = value => clean(value).length > 0 && clean(value).length <= 4000;
const uniqueIssues = issues => [...new Set(issues)];

function validateCommonEvidence(input, issues) {
  if (!evidence(input?.evidenceRef)) issues.push("A source document, transaction reference or evidence locator is required.");
  if (clean(input?.notes).length > 4000) issues.push("Notes are limited to 4,000 characters.");
}

export function validatePortfolioPosition(input, records = []) {
  const issues = [];
  const fund = entity(records, input?.fundEntityId);
  const company = entity(records, input?.companyEntityId);
  if (!fund || fund.entityType !== "fund") issues.push("Select an existing canonical fund entity.");
  if (!company || !["startup","company"].includes(clean(company?.entityType))) issues.push("Select an existing canonical portfolio company entity.");
  if (fund && company && fund.id === company.id) issues.push("A fund cannot invest in itself as a portfolio company.");
  if (!PORTFOLIO_INSTRUMENT_TYPES.includes(clean(input?.instrumentType))) issues.push("Choose a supported investment instrument.");
  if (!positive(input?.investedAmount)) issues.push("Invested amount must be positive.");
  if (!validCurrency(input?.currency)) issues.push("Currency must be a three-letter ISO code.");
  if (!validDate(input?.investmentDate)) issues.push("Investment date must be a valid calendar date.");
  if (!PORTFOLIO_POSITION_STATUSES.includes(clean(input?.status))) issues.push("Choose a supported position lifecycle status.");
  if (input?.ownershipPercentage !== undefined && input?.ownershipPercentage !== null && input?.ownershipPercentage !== "" &&
      (!Number.isFinite(Number(input.ownershipPercentage)) || Number(input.ownershipPercentage) < 0 || Number(input.ownershipPercentage) > 100)) {
    issues.push("Ownership percentage must be between 0 and 100.");
  }
  if (input?.status === "realised" && !rows(records,"portfolio_exit").some(row => row.positionId === input.id && row.status === "completed")) {
    issues.push("A realised position requires at least one completed exit record.");
  }
  if (rows(records,"portfolio_position").some(row => row.id !== input?.id && row.fundEntityId === clean(input?.fundEntityId) &&
      row.companyEntityId === clean(input?.companyEntityId) && row.instrumentType === clean(input?.instrumentType) &&
      row.currency === clean(input?.currency) && row.status !== "cancelled" && clean(input?.trancheReference) &&
      clean(row.trancheReference).toLowerCase() === clean(input?.trancheReference).toLowerCase())) {
    issues.push("This tranche reference already exists for the fund, company, instrument and currency.");
  }
  if (clean(input?.trancheReference).length > 120) issues.push("Tranche reference is limited to 120 characters.");
  validateCommonEvidence(input, issues);
  return uniqueIssues(issues);
}

export function validatePortfolioInvestmentEvent(input, records = []) {
  const issues = [];
  const position = rows(records,"portfolio_position").find(row => row.id === clean(input?.positionId));
  if (!position) issues.push("Select an existing portfolio investment position.");
  if (!["initial_investment","follow_on","bridge","conversion","additional_purchase","capital_return","other"].includes(clean(input?.eventType))) issues.push("Choose a supported investment event type.");
  if (!positive(input?.amount)) issues.push("Investment event amount must be positive.");
  if (!validCurrency(input?.currency)) issues.push("Currency must be a three-letter ISO code.");
  if (position && clean(input?.currency).toUpperCase() !== clean(position.currency).toUpperCase()) issues.push("Investment event currency must match the position currency.");
  if (!validDate(input?.occurredAt)) issues.push("Event date must be a valid calendar date.");
  if (position && validDate(input?.occurredAt) && validDate(position.investmentDate) && input.occurredAt < position.investmentDate) issues.push("An investment event cannot predate the position's initial investment.");
  if (!["recorded","planned","disputed","void"].includes(clean(input?.status))) issues.push("Choose a supported event status.");
  if (rows(records,"portfolio_investment_event").some(row => row.id !== input?.id && row.positionId === clean(input?.positionId) &&
      clean(row.reference).toLowerCase() === clean(input?.reference).toLowerCase() && clean(input?.reference))) issues.push("This investment event reference already exists for the position.");
  if (clean(input?.reference).length > 120) issues.push("Event reference is limited to 120 characters.");
  validateCommonEvidence(input, issues);
  return uniqueIssues(issues);
}

export function validatePortfolioMilestone(input, records = []) {
  const issues = [];
  if (!entity(records, input?.companyEntityId) || !["startup","company"].includes(clean(entity(records,input?.companyEntityId)?.entityType))) issues.push("Select an existing portfolio company.");
  if (!clean(input?.title)) issues.push("Milestone title is required.");
  if (clean(input?.title).length > 180) issues.push("Milestone title is limited to 180 characters.");
  if (!PORTFOLIO_MILESTONE_STATUSES.includes(clean(input?.status))) issues.push("Choose a supported milestone status.");
  if (!validDate(input?.targetDate)) issues.push("Target date must be a valid calendar date.");
  if (input?.completedAt && !validDate(input.completedAt)) issues.push("Completion date must be a valid calendar date.");
  if (input?.status === "completed" && !validDate(input?.completedAt)) issues.push("A completed milestone requires its actual completion date.");
  if (input?.status !== "completed" && input?.completedAt) issues.push("Only completed milestones may have a completion date.");
  if (clean(input?.category).length > 80) issues.push("Milestone category is limited to 80 characters.");
  if (rows(records,"portfolio_milestone").some(row => row.id !== input?.id && row.companyEntityId === clean(input?.companyEntityId) &&
      clean(row.title).toLowerCase() === clean(input?.title).toLowerCase() && row.targetDate === input?.targetDate && row.status !== "cancelled")) {
    issues.push("A matching active milestone already exists for this company and target date.");
  }
  validateCommonEvidence(input, issues);
  return uniqueIssues(issues);
}

export function validatePortfolioMetric(input, records = []) {
  const issues = [];
  if (!entity(records, input?.companyEntityId) || !["startup","company"].includes(clean(entity(records,input?.companyEntityId)?.entityType))) issues.push("Select an existing portfolio company.");
  if (!clean(input?.metricName)) issues.push("Metric name is required.");
  if (clean(input?.metricName).length > 100) issues.push("Metric name is limited to 100 characters.");
  if (!PORTFOLIO_METRIC_CATEGORIES.includes(clean(input?.category))) issues.push("Choose a supported metric category.");
  if (!Number.isFinite(Number(input?.value))) issues.push("Metric value must be numeric.");
  if (!clean(input?.unit) || clean(input?.unit).length > 40) issues.push("Metric unit is required and limited to 40 characters.");
  if (!validDate(input?.periodStart) || !validDate(input?.periodEnd) || input.periodEnd < input.periodStart) issues.push("Metric period must contain valid dates in chronological order.");
  if (!validDate(input?.reportedAt)) issues.push("Reported date must be a valid calendar date.");
  if (!["reported","restated","estimated","disputed"].includes(clean(input?.dataStatus))) issues.push("Choose a supported metric data status.");
  if (rows(records,"portfolio_metric").some(row => row.id !== input?.id && row.companyEntityId === clean(input?.companyEntityId) &&
      clean(row.metricName).toLowerCase() === clean(input?.metricName).toLowerCase() && row.periodStart === input?.periodStart &&
      row.periodEnd === input?.periodEnd && row.dataStatus !== "disputed" && input?.dataStatus !== "disputed")) {
    issues.push("A metric for this company and reporting period already exists; use a restatement record or review the existing entry.");
  }
  validateCommonEvidence(input, issues);
  return uniqueIssues(issues);
}

export function validatePortfolioValuation(input, records = []) {
  const issues = [];
  const position = rows(records,"portfolio_position").find(row => row.id === clean(input?.positionId));
  if (!position) issues.push("Select an existing portfolio investment position.");
  if (!nonNegative(input?.valuationAmount)) issues.push("Valuation amount must be zero or positive.");
  if (!validCurrency(input?.currency)) issues.push("Currency must be a three-letter ISO code.");
  if (position && clean(input?.currency).toUpperCase() !== clean(position.currency).toUpperCase()) issues.push("Valuation currency must match the investment position currency.");
  if (!validDate(input?.valuationDate)) issues.push("Valuation date must be a valid calendar date.");
  if (!PORTFOLIO_VALUATION_BASES.includes(clean(input?.valuationBasis))) issues.push("Choose a supported valuation basis.");
  if (!["draft","reviewed","approved","rejected"].includes(clean(input?.reviewStatus))) issues.push("Choose a supported valuation review status.");
  if (input?.reviewStatus === "approved" && !evidence(input?.approvalEvidenceRef || input?.evidenceRef)) issues.push("An approved valuation requires its approval or supporting evidence locator.");
  if (rows(records,"portfolio_valuation").some(row => row.id !== input?.id && row.positionId === clean(input?.positionId) &&
      row.valuationDate === input?.valuationDate && row.reviewStatus === "approved" && input?.reviewStatus === "approved")) {
    issues.push("An approved valuation already exists for this position and date; record a correction with a distinct review trail.");
  }
  validateCommonEvidence(input, issues);
  return uniqueIssues(issues);
}

export function validatePortfolioExit(input, records = []) {
  const issues = [];
  const position = rows(records,"portfolio_position").find(row => row.id === clean(input?.positionId));
  if (!position) issues.push("Select an existing portfolio investment position.");
  if (!PORTFOLIO_EXIT_TYPES.includes(clean(input?.exitType))) issues.push("Choose a supported exit type.");
  if (!PORTFOLIO_EXIT_STATUSES.includes(clean(input?.status))) issues.push("Choose a supported exit status.");
  if (!validDate(input?.eventDate)) issues.push("Exit event date must be a valid calendar date.");
  if (input?.status === "completed") {
    if (!validDate(input?.completedAt)) issues.push("A completed exit requires its completion date.");
    if (!nonNegative(input?.proceedsAmount)) issues.push("Completed exit proceeds must be zero or positive.");
    if (!validCurrency(input?.currency)) issues.push("Currency must be a three-letter ISO code.");
    if (position && clean(input?.currency).toUpperCase() !== clean(position.currency).toUpperCase()) issues.push("Exit proceeds currency must match the position currency.");
    if (!clean(input?.proceedsType) || !["cash","shares","mixed","non_cash","write_off"].includes(clean(input?.proceedsType))) issues.push("Specify whether proceeds are cash, shares, mixed, non-cash or a write-off.");
  }
  if (input?.status !== "completed" && (input?.completedAt || input?.proceedsAmount !== undefined && input?.proceedsAmount !== "")) issues.push("Only completed exits may record completion date or proceeds.");
  if (clean(input?.counterparty).length > 180) issues.push("Counterparty is limited to 180 characters.");
  if (clean(input?.reference).length > 120) issues.push("Exit reference is limited to 120 characters.");
  if (rows(records,"portfolio_exit").some(row => row.id !== input?.id && row.positionId === clean(input?.positionId) &&
      clean(row.reference).toLowerCase() === clean(input?.reference).toLowerCase() && clean(input?.reference))) issues.push("This exit reference already exists for the position.");
  validateCommonEvidence(input, issues);
  return uniqueIssues(issues);
}

/** Derived position summary. It never converts currencies or treats unapproved marks as fair value. */
export function summarizePortfolioPosition(records = [], positionId = "") {
  const position = rows(records,"portfolio_position").find(row => row.id === positionId);
  if (!position) return { found:false, currency:"", investedAmount:0, recordedFollowOns:0, approvedValuation:null, realisedProceeds:0, unrealisedValue:null, totalValue:null, moic:null, completeness:"missing_position" };
  const currency = clean(position.currency).toUpperCase();
  const events = rows(records,"portfolio_investment_event").filter(row => row.positionId === positionId && row.status === "recorded" && clean(row.currency).toUpperCase() === currency);
  const investedAmount = Number(position.investedAmount) || 0;
  const recordedFollowOns = events.filter(row => ["follow_on","bridge","additional_purchase","conversion"].includes(row.eventType)).reduce((sum,row)=>sum+(Number(row.amount)||0),0);
  const costBasis = investedAmount + events.filter(row => ["follow_on","bridge","additional_purchase"].includes(row.eventType)).reduce((sum,row)=>sum+(Number(row.amount)||0),0);
  const valuation = rows(records,"portfolio_valuation").filter(row=>row.positionId===positionId && row.reviewStatus==="approved" && clean(row.currency).toUpperCase()===currency && validDate(row.valuationDate))
    .sort((a,b)=>b.valuationDate.localeCompare(a.valuationDate))[0];
  const realisedProceeds = rows(records,"portfolio_exit").filter(row=>row.positionId===positionId && row.status==="completed" && clean(row.currency).toUpperCase()===currency && row.proceedsType==="cash")
    .reduce((sum,row)=>sum+(Number(row.proceedsAmount)||0),0);
  const ownership = position.ownershipPercentage === undefined || position.ownershipPercentage === null || position.ownershipPercentage === "" ? null : Number(position.ownershipPercentage);
  const unrealisedValue = valuation && ownership !== null ? Number(valuation.valuationAmount) * ownership / 100 : null;
  const totalValue = unrealisedValue === null ? null : unrealisedValue + realisedProceeds;
  const moic = totalValue !== null && costBasis > 0 ? totalValue / costBasis : null;
  return {
    found:true, positionId, fundEntityId:position.fundEntityId, companyEntityId:position.companyEntityId,
    currency, investedAmount, recordedFollowOns, costBasis, ownershipPercentage:ownership,
    approvedValuation:valuation ? { amount:Number(valuation.valuationAmount), date:valuation.valuationDate, basis:valuation.valuationBasis, evidenceRef:valuation.evidenceRef } : null,
    realisedProceeds, unrealisedValue, totalValue, moic,
    completeness: !valuation ? "missing_approved_valuation" : ownership === null ? "missing_ownership_percentage" : "calculated_from_recorded_inputs"
  };
}

export function summarizePortfolio(records = []) {
  const positions = rows(records,"portfolio_position").filter(row=>row.status!=="cancelled");
  const summaries = positions.map(row=>summarizePortfolioPosition(records,row.id));
  const byCurrency = new Map();
  for (const item of summaries) {
    const bucket = byCurrency.get(item.currency) || {currency:item.currency,positions:0,costBasis:0,realisedProceeds:0,markedPositions:0,markedValue:0};
    bucket.positions += 1; bucket.costBasis += item.costBasis || 0; bucket.realisedProceeds += item.realisedProceeds || 0;
    if (item.totalValue !== null) { bucket.markedPositions += 1; bucket.markedValue += item.totalValue; }
    byCurrency.set(item.currency,bucket);
  }
  return {positionCount:positions.length, currencies:[...byCurrency.values()].sort((a,b)=>a.currency.localeCompare(b.currency)), positions:summaries};
}

/** Stage-agnostic monitoring signals; thresholds must be explicitly supplied by the user/fund. */
export function evaluatePortfolioSignals(records = [], options = {}) {
  const today = validDate(options.asOf) ? options.asOf : new Date().toISOString().slice(0,10);
  const runwayThreshold = Number.isFinite(Number(options.runwayWarningMonths)) && Number(options.runwayWarningMonths) > 0 ? Number(options.runwayWarningMonths) : null;
  const staleAfterDays = Number.isInteger(options.valuationStaleAfterDays) && options.valuationStaleAfterDays > 0 ? options.valuationStaleAfterDays : null;
  const signals = [];
  for (const position of rows(records,"portfolio_position").filter(row=>row.status==="active" || row.status==="partially_realised")) {
    const company = entity(records,position.companyEntityId);
    const latestMetrics = rows(records,"portfolio_metric").filter(row=>row.companyEntityId===position.companyEntityId && ["reported","restated"].includes(row.dataStatus));
    const runway = latestMetrics.filter(row=>clean(row.metricName).toLowerCase()==="cash runway" && clean(row.unit).toLowerCase().includes("month")).sort((a,b)=>b.reportedAt.localeCompare(a.reportedAt))[0];
    if (runway && runwayThreshold !== null && Number(runway.value) < runwayThreshold) signals.push({type:"runway_below_user_threshold",severity:"high",positionId:position.id,companyEntityId:position.companyEntityId,companyName:company?.name||"",observed:Number(runway.value),threshold:runwayThreshold,unit:runway.unit,evidenceRef:runway.evidenceRef,asOf:runway.reportedAt,confidence:"recorded_metric"});
    const valuations = rows(records,"portfolio_valuation").filter(row=>row.positionId===position.id && row.reviewStatus==="approved").sort((a,b)=>b.valuationDate.localeCompare(a.valuationDate));
    if (valuations[0] && staleAfterDays !== null) {
      const age = Math.floor((Date.parse(today+"T00:00:00Z")-Date.parse(valuations[0].valuationDate+"T00:00:00Z"))/86400000);
      if (age > staleAfterDays) signals.push({type:"valuation_stale",severity:"medium",positionId:position.id,companyEntityId:position.companyEntityId,companyName:company?.name||"",observedDays:age,thresholdDays:staleAfterDays,valuationDate:valuations[0].valuationDate,evidenceRef:valuations[0].evidenceRef});
    }
  }
  for (const milestone of rows(records,"portfolio_milestone").filter(row=>row.status!=="completed"&&row.status!=="cancelled"&&validDate(row.targetDate)&&row.targetDate<today)) {
    const company=entity(records,milestone.companyEntityId);
    signals.push({type:"milestone_overdue",severity:"medium",milestoneId:milestone.id,companyEntityId:milestone.companyEntityId,companyName:company?.name||"",title:milestone.title,targetDate:milestone.targetDate,evidenceRef:milestone.evidenceRef});
  }
  return signals;
}

export function getFollowOnReadiness(records = [], positionId = "", policy = {}) {
  const position = rows(records,"portfolio_position").find(row=>row.id===positionId);
  if (!position) return {positionId,eligible:false,status:"missing_position",reasons:["Investment position was not found."]};
  const summary = summarizePortfolioPosition(records,positionId);
  const reasons = [];
  const minRunway = Number.isFinite(Number(policy.minimumRunwayMonths)) && Number(policy.minimumRunwayMonths)>0 ? Number(policy.minimumRunwayMonths) : null;
  const latestRunway = rows(records,"portfolio_metric").filter(row=>row.companyEntityId===position.companyEntityId && clean(row.metricName).toLowerCase()==="cash runway" && ["reported","restated"].includes(row.dataStatus)).sort((a,b)=>b.reportedAt.localeCompare(a.reportedAt))[0];
  if (!latestRunway) reasons.push("No current recorded cash-runway metric.");
  else if (minRunway !== null && Number(latestRunway.value)<minRunway) reasons.push("Recorded runway is below the fund's stated minimum.");
  if (summary.completeness!=="calculated_from_recorded_inputs") reasons.push("Position valuation or ownership inputs are incomplete.");
  if (!rows(records,"portfolio_milestone").some(row=>row.companyEntityId===position.companyEntityId&&row.status==="completed")) reasons.push("No completed company milestone is recorded.");
  return {positionId,eligible:false,status:reasons.length?"requires_human_review":"review_ready",reasons,latestRunway:latestRunway?{value:Number(latestRunway.value),unit:latestRunway.unit,reportedAt:latestRunway.reportedAt,evidenceRef:latestRunway.evidenceRef}:null,calculation:"Screening only; not an investment recommendation or approval."};
}

export function buildPortfolioCompanyReport(records = [], companyEntityId = "") {
  const company = entity(records,companyEntityId);
  if (!company || !["startup","company"].includes(clean(company.entityType))) return {found:false,companyEntityId,reason:"Canonical portfolio company not found."};
  const positions = rows(records,"portfolio_position").filter(row=>row.companyEntityId===companyEntityId);
  const positionIds = new Set(positions.map(row=>row.id));
  const milestones = rows(records,"portfolio_milestone").filter(row=>row.companyEntityId===companyEntityId).sort((a,b)=>a.targetDate.localeCompare(b.targetDate));
  const metrics = rows(records,"portfolio_metric").filter(row=>row.companyEntityId===companyEntityId).sort((a,b)=>a.reportedAt.localeCompare(b.reportedAt));
  const exits = rows(records,"portfolio_exit").filter(row=>positionIds.has(row.positionId)).sort((a,b)=>a.eventDate.localeCompare(b.eventDate));
  const valuations = rows(records,"portfolio_valuation").filter(row=>positionIds.has(row.positionId)).sort((a,b)=>a.valuationDate.localeCompare(b.valuationDate));
  return {found:true,company:{id:company.id,name:company.name,entityType:company.entityType},positions:positions.map(row=>summarizePortfolioPosition(records,row.id)),milestones,metrics,valuationHistory:valuations,exitHistory:exits,signals:evaluatePortfolioSignals(records).filter(row=>row.companyEntityId===companyEntityId),provenance:"All values are user-entered or source-attributed records. This report does not imply external verification."};
}
