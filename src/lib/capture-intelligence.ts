export type CaptureConfidence = "high" | "medium" | "low";

export type CaptureRoute = {
  key: string;
  label: string;
  score: number;
};

export type CaptureFacts = {
  amounts: string[];
  areas: string[];
  phones: string[];
  emails: string[];
};

export type CaptureClassification = {
  primary: CaptureRoute;
  related: CaptureRoute[];
  confidence: CaptureConfidence;
  documentType: string;
  facts: CaptureFacts;
  requiresReview: boolean;
};

const ROUTE_RULES: Array<{ key: string; label: string; terms: string[] }> = [
  { key: "property", label: "Property & Land", terms: ["acre", "acres", "gunta", "survey number", "sy number", "sq ft", "sqft", "square feet", "landowner", "land owner", "plot", "villa", "apartment", "property", "site for sale", "land for sale", "real estate", "guideline value", "sale deed"] },
  { key: "project", label: "Project & Development", terms: ["project", "development", "residential", "commercial complex", "layout", "construction", "feasibility", "project cost", "project report", "completion", "phase 1", "phase 2"] },
  { key: "jv-jda", label: "JV / JDA", terms: ["joint venture", "jv", "jda", "development agreement", "revenue share", "area sharing", "development rights", "landowner share", "developer share"] },
  { key: "investor", label: "Investor Relations", terms: ["investor", "investment", "invest", "funding partner", "equity", "capital raise", "fund raise", "term sheet", "valuation", "stake", "shareholding"] },
  { key: "finance", label: "Loans & Finance", terms: ["loan", "mortgage", "interest rate", "emi", "debt", "working capital", "sanction", "disbursement", "collateral", "repayment", "dscr", "loan against property"] },
  { key: "fund", label: "Funds & Fundraising", terms: ["fund", "fundraising", "private equity", "venture capital", "limited partner", "general partner", "lp", "gp", "commitment", "capital call"] },
  { key: "legal", label: "Legal & Litigation", terms: ["court", "petition", "notice", "legal notice", "advocate", "lawyer", "litigation", "fir", "case number", "hearing", "agreement", "contract", "dispute", "injunction", "decree"] },
  { key: "compliance", label: "Compliance & KYC", terms: ["kyc", "due diligence", "compliance", "pan", "gstin", "roc", "cin", "incorporation", "beneficial owner", "approval", "licence", "license", "regulatory"] },
  { key: "company", label: "Company & Contacts", terms: ["company profile", "director", "promoter", "founder", "owner", "contact person", "mobile number", "phone number", "email", "proprietor", "partnership firm"] },
  { key: "supplier", label: "Supplier & Procurement", terms: ["supplier", "vendor", "quotation", "purchase order", "po number", "rfq", "delivery terms", "invoice", "material rate", "procurement"] },
  { key: "machinery", label: "Machinery & Equipment", terms: ["cnc", "vmc", "machine", "machinery", "spindle", "wire edm", "tooling", "fixture", "capacity", "machine hours", "maintenance"] },
  { key: "startup", label: "Startup & Business", terms: ["startup", "business plan", "business model", "revenue model", "pat", "ebitda", "market size", "customer acquisition", "cap table", "founder"] },
  { key: "task", label: "Tasks & Commitments", terms: ["call back", "follow up", "follow-up", "meeting", "visit on", "remind me", "will send", "promised", "deadline", "due date", "tomorrow", "next week", "complete by"] }
];

const DOCUMENT_TYPES: Array<{ label: string; terms: string[] }> = [
  { label: "Property Synopsis", terms: ["property synopsis", "land synopsis", "property details", "land details", "property proposal"] },
  { label: "Project Synopsis", terms: ["project synopsis", "detailed project report", "dpr", "feasibility report", "project report"] },
  { label: "Investment Proposal", terms: ["investment proposal", "investor proposal", "investment memorandum", "pitch deck", "term sheet"] },
  { label: "Loan Proposal", terms: ["loan proposal", "loan application", "credit proposal", "mortgage proposal", "loan requirement"] },
  { label: "Business Plan", terms: ["business plan", "business proposal", "business model", "company profile"] },
  { label: "Legal Document", terms: ["legal notice", "petition", "plaint", "written statement", "sale deed", "agreement for sale", "court order"] },
  { label: "Quotation / Commercial Offer", terms: ["quotation", "price offer", "commercial offer", "proforma invoice", "purchase order"] },
  { label: "Company Profile", terms: ["company profile", "corporate profile", "about the company"] },
  { label: "Technical / Machinery Report", terms: ["technical specification", "machine specification", "technical proposal", "process capability"] }
];

function countTerm(text: string, term: string): number {
  const escaped = term.replace(/[.*+?^${}()|[\]\\]/g, "\\$&").replace(/\\ /g, "\\s+");
  const expression = new RegExp(`(^|[^a-z0-9])${escaped}($|[^a-z0-9])`, "g");
  return Math.min(3, Array.from(text.matchAll(expression)).length);
}

function unique(values: string[]): string[] {
  return Array.from(new Set(values.map(value => value.trim()).filter(Boolean)));
}

function extractFacts(text: string): CaptureFacts {
  const amounts = text.match(/(?:₹|rs\.?\s?|inr\s?)\s?[\d,]+(?:\.\d+)?\s?(?:crore|cr|lakh|lac| lakhs)?/gi) || [];
  const areas = text.match(/\b\d+(?:\.\d+)?\s?(?:acres?|acre|guntas?|gunta|sq\.?\s?ft|sqft|square feet|hectares?|cents?)\b/gi) || [];
  const phones = text.match(/(?:\+?91[\s-]?)?[6-9]\d{9}\b/g) || [];
  const emails = text.match(/[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}/gi) || [];
  return { amounts: unique(amounts), areas: unique(areas), phones: unique(phones), emails: unique(emails) };
}

function detectDocumentType(text: string): string {
  for (const type of DOCUMENT_TYPES) {
    if (type.terms.some(term => countTerm(text, term) > 0)) return type.label;
  }
  if (text.length > 1200 && /synopsis|proposal|report|memorandum/i.test(text)) return "Business / Project Synopsis";
  return "General document / note";
}

export function classifyCaptureText(input: string): CaptureClassification {
  const normalized = input.toLocaleLowerCase().replace(/\s+/g, " ").trim();
  const ranked = ROUTE_RULES.map(rule => ({
    key: rule.key,
    label: rule.label,
    score: rule.terms.reduce((total, term) => total + countTerm(normalized, term), 0)
  })).filter(route => route.score > 0).sort((a, b) => b.score - a.score);

  const fallback: CaptureRoute = { key: "review", label: "General / Needs Review", score: 0 };
  const primary = ranked[0] || fallback;
  const related = ranked.slice(1).filter(route => route.score >= Math.max(1, primary.score * 0.35)).slice(0, 4);
  const confidence: CaptureConfidence = primary.score >= 5 && primary.score - (ranked[1]?.score || 0) >= 2
    ? "high"
    : primary.score >= 2 ? "medium" : "low";

  return {
    primary,
    related,
    confidence,
    documentType: detectDocumentType(normalized),
    facts: extractFacts(input),
    requiresReview: confidence !== "high" || related.length > 0
  };
}
