const DATE_PATTERN = /\b(?:\d{1,2}[\/.-]\d{1,2}[\/.-](?:19|20)?\d{2}|(?:\d{1,2}\s+)?(?:Jan(?:uary)?|Feb(?:ruary)?|Mar(?:ch)?|Apr(?:il)?|May|Jun(?:e)?|Jul(?:y)?|Aug(?:ust)?|Sep(?:tember)?|Oct(?:ober)?|Nov(?:ember)?|Dec(?:ember)?)\s+\d{1,2}(?:st|nd|rd|th)?[,]?\s+(?:19|20)\d{2}|(?:19|20)\d{2})\b/gi;
const AMOUNT_PATTERN = /(?:₹|INR\b|Rs\.?\s*)\s*[\d,]+(?:\.\d{1,2})?|\b[\d,]+(?:\.\d{1,2})?\s*(?:lakhs?|lacs?|crores?|cr)\b/gi;
const PARTY_LABEL_PATTERN = /\b(?:borrower|lender|seller|purchaser|buyer|vendor|bank|account holder|guarantor|applicant|lessor|lessee|mortgagor|mortgagee|in favour of)\s*[:\-]\s*([^\n,;]{3,100})/gi;
const KEY_TERMS = ["agreement", "sale deed", "gift deed", "aadhaar", "uidai", "permanent account number", "pan", "gstin", "gstr-1", "gstr-3b", "bank statement", "opening balance", "closing balance", "profit and loss", "balance sheet", "income tax return", "sanction", "disbursement", "interest", "repayment", "default", "notice", "cheque", "security", "guarantee", "indemnity", "possession", "registration", "termination", "penalty", "consideration", "receipt", "encumbrance", "invoice"];

const DOCUMENT_TYPE_RULES = [
  { type: "Aadhaar / UIDAI identity proof", cues: ["aadhaar", "aadhar", "unique identification authority", "uidai", "government of india"] },
  { type: "PAN card / income-tax identity proof", cues: ["permanent account number", "income tax department", " pan "] },
  { type: "GST registration / GST return", cues: ["goods and services tax", "gstin", "gstr-1", "gstr-3b", "gst registration"] },
  { type: "Sale deed / conveyance deed", cues: ["sale deed", "deed of absolute sale", "conveyance deed", "vendor and purchaser"] },
  { type: "Gift deed / settlement deed", cues: ["gift deed", "donor", "donee", "deed of gift"] },
  { type: "Encumbrance certificate / property registration record", cues: ["encumbrance certificate", "sub-registrar", "registration department", "property schedule"] },
  { type: "Bank statement / account statement", cues: ["bank statement", "account statement", "statement of account", "opening balance", "closing balance", "ifsc", "transaction date", "withdrawal", "deposit"] },
  { type: "Profit & loss statement", cues: ["profit and loss", "statement of profit", "income and expenditure", "revenue", "expenses"] },
  { type: "Balance sheet / financial position statement", cues: ["balance sheet", "statement of financial position", "total assets", "total liabilities"] },
  { type: "Income-tax return / ITR", cues: ["income tax return", "itr-1", "itr-2", "itr-3", "itr-4", "assessment year", "acknowledgement number"] },
  { type: "Loan sanction / facility letter", cues: ["sanction letter", "loan sanction", "facility letter", "sanctioned amount"] },
  { type: "Loan agreement / credit facility", cues: ["loan agreement", "credit facility agreement", "borrower", "lender", "repayment schedule"] },
  { type: "Rent / lease agreement", cues: ["rent agreement", "lease agreement", "lessor", "lessee", "monthly rent"] },
  { type: "Cheque / payment instrument", cues: ["cheque", "check number", "payable to", "negotiable instrument", "micr code"] },
  { type: "Invoice / tax invoice", cues: ["tax invoice", "invoice number", "bill to", "supply of goods", "supply of services"] }
];

export function classifyDocumentType(source) {
  const filename = String(source && source.name || "").toLowerCase();
  const content = String(source && source.content || "").toLowerCase();
  const haystack = (filename + "\n" + content).slice(0, 5000000);
  const matches = DOCUMENT_TYPE_RULES.map(rule => {
    const evidence = rule.cues.filter(cue => haystack.includes(cue));
    const filenameMatch = evidence.some(cue => filename.includes(cue));
    return { type: rule.type, evidence, filenameMatch };
  }).filter(item => item.evidence.length > 0)
    .sort((a, b) => Number(b.filenameMatch) - Number(a.filenameMatch) || b.evidence.length - a.evidence.length);
  if (!matches.length) return { type: "Unclassified document — manual review required", confidence: "Low", evidence: [], alternatives: [] };
  const best = matches[0];
  const confidence = best.filenameMatch || best.evidence.length >= 3 ? "High" : best.evidence.length >= 2 ? "Medium" : "Low";
  return { type: best.type, confidence, evidence: best.evidence.slice(0, 5), alternatives: matches.slice(1, 3).map(item => item.type) };
}

function pageAt(text, offset) {
  const before = text.slice(0, offset);
  const matches = [...before.matchAll(/\bPAGE\s+(\d+)\b/gi)];
  return matches.length ? matches[matches.length - 1][1] : "";
}

function collect(text, pattern, limit = 100) {
  const found = [];
  pattern.lastIndex = 0;
  let match;
  while ((match = pattern.exec(text)) && found.length < limit) {
    const value = String(match[0]).replace(/\s+/g, " ").trim();
    const start = Math.max(0, match.index - 100);
    const end = Math.min(text.length, match.index + value.length + 100);
    found.push({ value, page: pageAt(text, match.index), excerpt: text.slice(start, end).replace(/\s+/g, " ").trim() });
  }
  return found;
}

export function buildProfessionalSynopsis(sources, failures = []) {
  const lines = [
    "# Professional document synopsis",
    "",
    "Prepared by AXIVESTRA from the selected original vault files. Source documents are not modified.",
    ""
  ];
  let totalPages = 0;
  let totalChars = 0;
  let totalOcrPages = 0;
  for (const source of sources) {
    const content = String(source.content || "");
    const category = classifyDocumentType(source);
    const dates = collect(content, DATE_PATTERN, 200);
    const amounts = collect(content, AMOUNT_PATTERN, 250);
    const parties = collect(content, PARTY_LABEL_PATTERN, 120);
    totalPages += Number(source.pages) || 0;
    totalChars += content.length;
    totalOcrPages += Number(source.ocrPages) || 0;
    lines.push("## " + source.name);
    lines.push("");
    lines.push("**Likely document type:** " + category.type + "  ");
    lines.push("**Classification confidence:** " + category.confidence + "  ");
    lines.push("**File format:** " + source.kind + " · **Pages/sheets:** " + (source.pages || "Not supplied") + " · **Extracted characters:** " + content.length.toLocaleString("en-IN"));
    if (category.evidence && category.evidence.length) lines.push("**Classification cues:** " + category.evidence.join(", "));
    lines.push("");
    lines.push("### Executive synopsis");
    if (dates.length || amounts.length || parties.length) {
      lines.push("The selected source contains " + dates.length + " detectable date strings, "
        + amounts.length + " monetary strings and " + parties.length + " labelled party/entity entries. "
        + "The likely document category is " + category.type + ". Individual entries below retain their source-page references where available.");
    } else {
      lines.push("The source was opened, but the local extraction did not identify enough reliable text to prepare a substantive synopsis. Check whether this is a scanned file, whether OCR was available, and whether the source pages are legible.");
    }
    lines.push("");
    lines.push("### Parties and entities");
    if (parties.length) {
      for (const item of parties.slice(0, 20)) lines.push("- " + item.value + (item.page ? " · page " + item.page : "") + " — " + item.excerpt);
    } else lines.push("- No clearly labelled party fields were detected by the local scan.");
    lines.push("");
    lines.push("### Important dates");
    if (dates.length) {
      for (const item of dates.slice(0, 25)) lines.push("- " + item.value + (item.page ? " · page " + item.page : "") + " — " + item.excerpt);
    } else lines.push("- No date strings were detected.");
    lines.push("");
    lines.push("### Financial figures");
    if (amounts.length) {
      for (const item of amounts.slice(0, 30)) lines.push("- " + item.value + (item.page ? " · page " + item.page : "") + " — " + item.excerpt);
    } else lines.push("- No rupee/currency or lakh/crore figures were detected by the local pattern scan.");
    lines.push("");
    lines.push("### Review points");
    if (/aadhaar|aadhar|uidai/i.test(category.type)) {
      lines.push("- Check the name, masked/unmasked identifier, date of birth and address against the original card. Do not treat OCR as identity verification.");
    } else if (/PAN/i.test(category.type)) {
      lines.push("- Check the PAN characters and holder name against the original card; OCR can confuse letters and digits.");
    } else if (/GST/i.test(category.type)) {
      lines.push("- Check GSTIN, legal/trade name, registration status/date and return period against the original record.");
    } else if (/Bank statement/i.test(category.type)) {
      lines.push("- Reconcile opening balance, closing balance, transaction dates, debit/credit columns and running balance against the original statement.");
    } else if (/Sale deed|Gift deed|Encumbrance/i.test(category.type)) {
      lines.push("- Verify parties, property schedule, survey/khata identifiers, consideration, execution/registration dates, stamp/registration references and schedules against the original deed.");
    } else if (/Profit|Balance sheet|Income-tax/i.test(category.type)) {
      lines.push("- Verify reporting period, accounting units, totals, tax figures, signatures and schedules against the original financial statement.");
    } else {
      lines.push("- Confirm the document type and important fields against the original source before relying on the extracted text.");
    }
    lines.push("");
    lines.push("---");
    lines.push("");
  }
  lines.push("## Combined source coverage");
  lines.push("");
  lines.push("- **Files read:** " + sources.length);
  lines.push("- **Pages/sheets reported:** " + totalPages);
  lines.push("- **Extracted characters:** " + totalChars.toLocaleString("en-IN"));
  lines.push("- **Pages processed by OCR:** " + totalOcrPages);
  lines.push("- **Processing:** selectable text is extracted directly; OCR is invoked only for pages without a usable text layer.");
  lines.push("");
  lines.push("## Important limitations");
  lines.push("");
  lines.push("- This is a fast, deterministic source synopsis. It is not an AI legal opinion, document-authentication result, proof of payment or proof that a signature/seal is genuine.");
  lines.push("- OCR can confuse similar letters/digits, especially in PANs, Aadhaar numbers, cheque numbers, dates and financial tables. Verify exact characters and amounts against the page image.");
  lines.push("- A missing match means the local pattern scan did not recognise the item; it does not prove that the item is absent from the original file.");
  if (failures.length) {
    lines.push("");
    lines.push("## Files not fully read");
    for (const failure of failures) lines.push("- " + failure);
  }
  return lines.join("\n");
}

export function chunkExtractedSources(sources, maxChars = 24000) {
  if (!Number.isInteger(maxChars) || maxChars < 1000) throw new Error("Chunk size must be at least 1,000 characters.");
  const chunks = [];
  for (const source of sources) {
    const raw = String(source.content || "");
    const sections = raw.split(/(?=^PAGE\s+\d+\s*$)/gim).filter(Boolean);
    const blocks = sections.length ? sections : [raw];
    let part = 0;
    for (const block of blocks) {
      for (let offset = 0; offset < block.length; offset += maxChars) {
        const slice = block.slice(offset, offset + maxChars);
        if (!slice.trim()) continue;
        part += 1;
        chunks.push({
          index: chunks.length + 1,
          sourceName: source.name,
          part,
          kind: source.kind,
          text: "===== SOURCE FILE: " + source.name + " (" + source.kind + ") · PART " + part + " =====\n" + slice
        });
      }
    }
  }
  return chunks;
}

export function buildOfflineEvidenceReport(sources, failures = []) {
  const lines = [
    "# AXIVESTRA offline evidence index",
    "",
    "Mode: deterministic local text extraction and pattern indexing. This section is a source-navigation aid, not an AI opinion, legal conclusion, document-authentication result or substitute for human review.",
    "",
    "## Selected source inventory"
  ];
  const aggregate = new Map();
  for (const source of sources) {
    const content = String(source.content || "");
    const dates = collect(content, DATE_PATTERN, 120);
    const amounts = collect(content, AMOUNT_PATTERN, 160);
    const parties = collect(content, PARTY_LABEL_PATTERN, 80);
    const terms = KEY_TERMS.map(term => ({
      term,
      count: (content.match(new RegExp(term.replace(/[.*+?^$()|[\]\\]/g, "\\$&"), "gi")) || []).length
    })).filter(item => item.count > 0);
    lines.push(
      "",
      "### " + source.name,
      "- File format: " + source.kind + "; pages/slides: " + (source.pages || "not supplied") + "; extracted characters: " + content.length + ".",
      "- Likely document category: " + classifyDocumentType(source).type + " (" + classifyDocumentType(source).confidence + " confidence; a search hint, not authentication).",
      "- OCR pages: " + (source.ocrPages || 0) + "; visual pages available: " + ((source.visualPages || []).length) + ".",
      "- Date strings found: " + dates.length + ".",
      "- Monetary strings found: " + amounts.length + ".",
      "- Labelled party/entity strings found: " + parties.length + "."
    );
    for (const item of dates.slice(0, 35)) {
      lines.push("  - Date: " + item.value + (item.page ? " [PDF page " + item.page + "]" : "") + " — " + item.excerpt);
      aggregate.set("date|" + item.value.toLowerCase(), (aggregate.get("date|" + item.value.toLowerCase()) || 0) + 1);
    }
    for (const item of amounts.slice(0, 45)) {
      lines.push("  - Amount: " + item.value + (item.page ? " [PDF page " + item.page + "]" : "") + " — " + item.excerpt);
      aggregate.set("amount|" + item.value.toLowerCase(), (aggregate.get("amount|" + item.value.toLowerCase()) || 0) + 1);
    }
    for (const item of parties.slice(0, 25)) {
      lines.push("  - Labelled party/entity: " + item.value + (item.page ? " [PDF page " + item.page + "]" : "") + " — " + item.excerpt);
    }
    if (terms.length) lines.push("- Key term frequency: " + terms.map(item => item.term + " (" + item.count + ")").join("; ") + ".");
  }
  const repeated = [...aggregate.entries()].filter(([, count]) => count > 1);
  lines.push("", "## Cross-source strings appearing more than once");
  if (repeated.length) {
    for (const [key, count] of repeated) {
      const separator = key.indexOf("|");
      lines.push("- " + key.slice(0, separator) + ": " + key.slice(separator + 1) + " — appears " + count + " times. Repetition alone does not establish that records refer to the same transaction.");
    }
  } else {
    lines.push("- No repeated date or amount strings were found by the local pattern scan.");
  }
  lines.push("", "## Extraction limitations");
  lines.push("- OCR may misread low-resolution text, handwriting, stamps, multi-column layouts, regional scripts and amounts. Low-confidence readings must be checked against the page image.");
  lines.push("- A matched string is not verified as correct, paid, due, legally operative or attributable to a specific party.");
  lines.push("- Review the cited source excerpt and original document before relying on any result.");
  if (failures.length) {
    lines.push("", "## Files not analyzed");
    for (const failure of failures) lines.push("- " + failure);
  }
  return lines.join("\n");
}
