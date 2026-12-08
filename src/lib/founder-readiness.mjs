export const FOUNDER_READINESS_SECTIONS = Object.freeze([
  {
    id: "company_ownership", title: "Company identity & ownership",
    description: "Legal identity, registration, founder roles and ownership structure.",
    evidenceRequired: true,
    fields: [
      { key: "registeredLegalName", label: "Registered legal name", placeholder: "Exact legal name from the relevant register" },
      { key: "jurisdiction", label: "Jurisdiction and incorporation status", placeholder: "Country, state and incorporation status" },
      { key: "registrationIdentifiers", label: "Registration identifiers", placeholder: "CIN, LLPIN, company number or other identifier; state N/A if not incorporated" },
      { key: "founderOwnership", label: "Founder ownership and cap-table summary", placeholder: "Founder names/roles, shareholding basis, option pool and any outstanding convertibles" }
    ]
  },
  {
    id: "problem_market", title: "Problem, customers & market",
    description: "Customer pain, target buyer, market sizing method and alternatives.",
    evidenceRequired: true,
    fields: [
      { key: "customerProblem", label: "Customer problem", placeholder: "Who has the problem, how often it occurs and its measurable impact" },
      { key: "targetCustomer", label: "Target customer and buyer", placeholder: "Customer segment, buyer, user and geography" },
      { key: "marketSizing", label: "Market sizing and assumptions", placeholder: "TAM/SAM/SOM method, geography, sources and assumptions; do not use unsupported headline estimates" },
      { key: "competitors", label: "Competitors and alternatives", placeholder: "Direct competitors, substitutes and current customer workaround" }
    ]
  },
  {
    id: "product_technology", title: "Product & technology",
    description: "Product maturity, differentiation, roadmap and intellectual-property position.",
    evidenceRequired: true,
    fields: [
      { key: "productStatus", label: "Product status and demonstrated capability", placeholder: "Concept, prototype, pilot or released product; distinguish planned from demonstrated features" },
      { key: "differentiator", label: "Differentiation and defensibility", placeholder: "Specific customer-valued difference and evidence supporting it" },
      { key: "roadmap", label: "Product and technical roadmap", placeholder: "Next technical milestones, dependencies and validation criteria" },
      { key: "intellectualProperty", label: "IP ownership and third-party dependencies", placeholder: "Patents, trade secrets, assignments, licences, open-source obligations or not yet assessed" }
    ]
  },
  {
    id: "traction", title: "Traction & customer validation",
    description: "Traceable customer proof, usage, pilots, revenue and pipeline.",
    evidenceRequired: true,
    fields: [
      { key: "tractionMetrics", label: "Traction metrics with dates", placeholder: "Revenue, paid users, active usage, deployments or other relevant measures with periods and definitions" },
      { key: "customerValidation", label: "Customer validation and pilot evidence", placeholder: "Interviews, LOIs, paid pilots, references, acceptance criteria and outcomes; identify what is only prospective" },
      { key: "salesPipeline", label: "Pipeline and retention", placeholder: "Qualified pipeline stages, conversion, renewals, churn or state that no reliable data exists yet" }
    ]
  },
  {
    id: "business_model", title: "Business model & unit economics",
    description: "How the company earns revenue and the assumptions behind its economics.",
    evidenceRequired: true,
    fields: [
      { key: "revenueModel", label: "Revenue model", placeholder: "Who pays, what they pay for, contract structure and revenue recognition approach" },
      { key: "pricing", label: "Pricing and packaging", placeholder: "Current or proposed prices, pricing basis and validation status" },
      { key: "unitEconomics", label: "Unit economics and assumptions", placeholder: "Gross margin, contribution margin, payback, CAC/LTV assumptions and calculation basis" }
    ]
  },
  {
    id: "go_to_market", title: "Go-to-market strategy",
    description: "Distribution channels, sales motion and customer acquisition plan.",
    evidenceRequired: false,
    fields: [
      { key: "channels", label: "Acquisition and distribution channels", placeholder: "Direct sales, channel partners, digital, OEM, marketplaces or other channels" },
      { key: "salesCycle", label: "Sales cycle and procurement", placeholder: "Typical decision makers, cycle length, procurement and implementation constraints" },
      { key: "acquisitionPlan", label: "Customer acquisition plan", placeholder: "Priority segments, channel experiments, budget assumptions and success measures" }
    ]
  },
  {
    id: "team", title: "Founding team & execution capacity",
    description: "Relevant experience, role ownership, capability gaps and hiring priorities.",
    evidenceRequired: false,
    fields: [
      { key: "founderRoles", label: "Founder and leadership roles", placeholder: "Who owns product, technology, sales, finance, operations and governance" },
      { key: "executionCoverage", label: "Relevant experience and capability coverage", placeholder: "Relevant domain, technical, commercial and operating experience; state gaps clearly" },
      { key: "hiringGaps", label: "Critical hiring and advisory gaps", placeholder: "Roles required, timing, budget and interim coverage" }
    ]
  },
  {
    id: "financial_plan", title: "Financial plan, burn & runway",
    description: "Historical performance, forward model and the assumptions that drive cash needs.",
    evidenceRequired: true,
    fields: [
      { key: "historicalFinancials", label: "Historical financials", placeholder: "Period-wise revenue, expenses, cash, debt and liabilities; identify audited vs management accounts" },
      { key: "forecast", label: "Forecast and assumptions", placeholder: "Monthly/quarterly forecast, revenue drivers, costs, working capital and scenario assumptions" },
      { key: "burnRunway", label: "Burn rate and runway", placeholder: "Current cash, net burn, runway calculation date and financing dependencies" }
    ]
  },
  {
    id: "fundraising_plan", title: "Fundraising ask & use of funds",
    description: "Define the proposed raise, instrument, deployment plan and timing.",
    evidenceRequired: true,
    fields: [
      { key: "amountCurrency", label: "Target raise amount and currency", placeholder: "Amount, ISO currency code and basis for the target" },
      { key: "instrument", label: "Proposed instrument and round terms", placeholder: "Equity, SAFE, convertible note, debt, grant or other; terms remain subject to advice and negotiation" },
      { key: "useOfFunds", label: "Use of funds with allocation", placeholder: "Workstream, amount or percentage, owner and expected output; allocations should total the planned raise" },
      { key: "targetClose", label: "Fundraising timeline and target close", placeholder: "Target period, dependencies and milestones; this is a plan, not a promised close date" }
    ]
  },
  {
    id: "milestones_risks", title: "Milestones, risks & mitigations",
    description: "What the capital is expected to unlock and what could prevent delivery.",
    evidenceRequired: false,
    fields: [
      { key: "milestones", label: "Milestones tied to capital deployment", placeholder: "Measurable outputs, owners, target dates and acceptance criteria" },
      { key: "keyRisks", label: "Material business and execution risks", placeholder: "Technology, customer, market, supplier, financing, people and operational risks" },
      { key: "mitigations", label: "Mitigations and contingency plans", placeholder: "Mitigation owner, trigger, fallback and residual risk" }
    ]
  },
  {
    id: "legal_compliance_data_room", title: "Legal, compliance & data room",
    description: "Company records, contracts, statutory matters and diligence-document organisation.",
    evidenceRequired: true,
    fields: [
      { key: "incorporationLicences", label: "Incorporation, licences and statutory status", placeholder: "Applicable registrations, filings, licences, renewals and any unresolved items" },
      { key: "capTable", label: "Cap table, securities and liabilities", placeholder: "Current shareholders, instruments, options, pledges, loans, guarantees and disputes" },
      { key: "complianceStatus", label: "Material compliance and legal matters", placeholder: "Tax, employment, privacy, sector regulation, IP, litigation and contract review status" },
      { key: "dataRoomIndex", label: "Data-room index and document ownership", placeholder: "Document categories, latest version/date, owner, access status and missing documents; use references, not secrets" }
    ]
  }
]);

const clean = value => String(value ?? "").trim();
const asRecord = value => value && typeof value === "object" && !Array.isArray(value) ? value : {};

export function assessFounderReadiness(profile = {}) {
  const answers = asRecord(profile.answers);
  const evidence = asRecord(profile.evidence);
  let totalFields = 0;
  let completedFields = 0;
  let evidenceRequired = 0;
  let evidenceProvided = 0;
  let active = false;
  const sections = FOUNDER_READINESS_SECTIONS.map(section => {
    const missingFields = section.fields.filter(field => !clean(answers[field.key])).map(field => field.label);
    const completed = section.fields.length - missingFields.length;
    totalFields += section.fields.length;
    completedFields += completed;
    const evidenceRef = clean(evidence[section.id]);
    if (completed || evidenceRef) active = true;
    if (section.evidenceRequired) {
      evidenceRequired += 1;
      if (evidenceRef) evidenceProvided += 1;
    }
    const evidenceMissing = section.evidenceRequired && !evidenceRef;
    return {
      id: section.id, title: section.title, completedFields: completed,
      totalFields: section.fields.length, missingFields, evidenceRequired: section.evidenceRequired,
      evidenceProvided: Boolean(evidenceRef), evidenceMissing,
      complete: missingFields.length === 0 && !evidenceMissing
    };
  });
  const completeSections = sections.filter(section => section.complete).length;
  const missingCount = sections.reduce((sum, section) => sum + section.missingFields.length + (section.evidenceMissing ? 1 : 0), 0);
  return {
    status: completeSections === sections.length ? "ready_for_human_review" : active ? "in_progress" : "not_started",
    completedSections: completeSections,
    totalSections: sections.length,
    completedFields,
    totalFields,
    completenessPercent: totalFields ? Math.round(completedFields / totalFields * 100) : 0,
    evidenceProvided,
    evidenceRequired,
    evidenceCoveragePercent: evidenceRequired ? Math.round(evidenceProvided / evidenceRequired * 100) : 100,
    missingCount,
    sections
  };
}

export function validateFounderReadinessProfile(input, startups = []) {
  const issues = [];
  if (!startups.some(row => row?.kind === "entity" && ["startup", "company"].includes(row.entityType) && row.id === clean(input?.startupEntityId))) {
    issues.push("Choose an existing canonical startup or company.");
  }
  const answers = asRecord(input?.answers);
  const evidence = asRecord(input?.evidence);
  for (const [key, value] of Object.entries(answers)) {
    if (typeof value !== "string") issues.push("Founder readiness answers must be text.");
    else if (value.length > 6000) issues.push("Each readiness answer is limited to 6,000 characters.");
    if (!FOUNDER_READINESS_SECTIONS.some(section => section.fields.some(field => field.key === key))) {
      issues.push("The readiness profile contains an unsupported answer field.");
    }
  }
  for (const [key, value] of Object.entries(evidence)) {
    if (!FOUNDER_READINESS_SECTIONS.some(section => section.id === key)) issues.push("The readiness profile contains an unsupported evidence section.");
    else if (typeof value !== "string" || value.length > 2000) issues.push("Each evidence locator must be text and is limited to 2,000 characters.");
  }
  return [...new Set(issues)];
}
