const DATE_PATTERN = /\b(?:0?[1-9]|[12]\d|3[01])[\/.-](?:0?[1-9]|1[0-2])[\/.-](?:19|20)\d{2}\b|\b(?:19|20)\d{2}-(?:0?[1-9]|1[0-2])-(?:0?[1-9]|[12]\d|3[01])\b|\b(?:Jan(?:uary)?|Feb(?:ruary)?|Mar(?:ch)?|Apr(?:il)?|May|Jun(?:e)?|Jul(?:y)?|Aug(?:ust)?|Sep(?:tember)?|Oct(?:ober)?|Nov(?:ember)?|Dec(?:ember)?)\s+\d{1,2}(?:st|nd|rd|th)?[,]?\s+(?:19|20)\d{2}\b/gi;
const AMOUNT_PATTERN = /(?:₹|INR\b|Rs\.?)\s*(?:\d{1,3}(?:,\d{2})*(?:,\d{3})?|\d+)(?:\.\d{1,2})?|\b\d+(?:\.\d+)?\s*(?:lakhs?|lacs?|crores?|cr)\b/gi;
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

const PAGE_HEADER_PATTERN = /(?:^|\n)PAGE\s+(\d+)\s+\[([^\]]*)\]\s*\n/gi;
const OCR_CONFIDENCE_PATTERN = /(?:ocr[^%\n]{0,35})?confidence\s*[:=]?\s*(\d{1,3})\s*%/i;
const TEXT_QUALITY_PATTERN = /embedded text quality\s*[:=]?\s*(\d{1,3})/i;
const IDENTITY_TYPE_PATTERN = /aadhaar|uidai|pan card|income-tax identity/i;
const FINANCIAL_TYPE_PATTERN = /bank statement|profit|balance sheet|income-tax return|loan|invoice|cheque/i;

function safeWordTokens(value) {
  return String(value || "").match(/[\p{L}\p{N}]+/gu) || [];
}

/** Conservative heuristic for detecting a broken embedded PDF text layer before trusting it. */
export function scoreTextLayerQuality(value) {
  const text = String(value || "").replace(/\s+/g, " ").trim();
  const words = safeWordTokens(text);
  if (text.length < 80 || words.length < 8) {
    return { score: Math.min(45, Math.round(text.length / 2)), reasons: ["too little selectable text"] };
  }
  const commonShort = new Set(["a", "an", "as", "at", "be", "by", "do", "he", "if", "in", "is", "it", "of", "on", "or", "to", "up", "we", "no", "id", "mr", "ms", "rs"]);
  const shortRatio = words.filter(word => [...word].length <= 2 && !commonShort.has(word.toLowerCase())).length / words.length;
  const strange = (text.match(/[^\p{L}\p{N}\s.,:;()[\]{}\-–—/'"&₹%+@]/gu) || []).length;
  const strangeRatio = strange / Math.max(1, text.length);
  const mixedCaseTokens = words.filter(word => /[a-z][A-Z]/.test(word)).length;
  const mixedDigitTokens = words.filter(word => /\p{L}/u.test(word) && /\p{N}/u.test(word)).length;
  const digitGroups = (text.match(/\b\d{4,}\b/g) || []).length;
  const longDigitRuns = (text.match(/\d{9,}/g) || []).length;
  const alphaWords = words.filter(word => /\p{L}/u.test(word)).length;
  const mixedCaseRatio = mixedCaseTokens / words.length;
  const mixedDigitRatio = mixedDigitTokens / words.length;
  let score = 100
    - Math.round(shortRatio * 48)
    - Math.round(strangeRatio * 220)
    - Math.round(mixedCaseRatio * 40)
    - Math.round(mixedDigitRatio * 35)
    - Math.min(20, digitGroups * 3)
    - Math.min(24, longDigitRuns * 8);
  if (alphaWords < words.length * 0.25) score -= 12;
  if (words.length < 16) score -= 8;
  score = Math.max(0, Math.min(100, score));
  const reasons = [];
  if (shortRatio > 0.30) reasons.push("many fragments or one/two-character tokens");
  if (strangeRatio > 0.06) reasons.push("unusual symbol density");
  if (mixedCaseRatio > 0.08) reasons.push("abnormal mixed-case word fragments");
  if (mixedDigitRatio > 0.08) reasons.push("letters and digits merged inside words");
  if (digitGroups > 5) reasons.push("dense unlabelled numeric groups");
  if (longDigitRuns > 1) reasons.push("long unseparated digit runs");
  if (score < 65 && !reasons.length) reasons.push("text structure is weak");
  return { score, reasons };
}

export function parseSourcePages(content) {
  const text = String(content || "");
  const matches = [...text.matchAll(PAGE_HEADER_PATTERN)];
  if (!matches.length) {
    return [{ page: 1, method: "text extraction", confidence: null, textQuality: null, reliable: Boolean(text.trim()), reasons: text.trim() ? [] : ["empty source"], content: text.trim() }];
  }
  const pages = [];
  const preamble = text.slice(0, matches[0].index).trim();
  if (preamble) {
    const quality = scoreTextLayerQuality(preamble);
    pages.push({
      page: 0,
      method: "document text",
      confidence: null,
      textQuality: quality.score,
      reliable: quality.score >= 65,
      reasons: quality.score < 65 ? quality.reasons : [],
      content: preamble
    });
  }
  for (let i = 0; i < matches.length; i += 1) {
    const match = matches[i];
    const start = match.index + match[0].length;
    const end = i + 1 < matches.length ? matches[i + 1].index : text.length;
    const metadata = match[2] || "";
    const body = text.slice(start, end).trim();
    const ocrMatch = metadata.match(OCR_CONFIDENCE_PATTERN);
    const qualityMatch = metadata.match(TEXT_QUALITY_PATTERN);
    const confidence = ocrMatch ? Number(ocrMatch[1]) : null;
    const textQuality = qualityMatch ? Number(qualityMatch[1]) : null;
    const method = /local OCR|multilingual OCR/i.test(metadata) ? "OCR" : /selectable PDF text/i.test(metadata) ? "selectable PDF text" : metadata;
    const reasons = [];
    if (!body || /^\[(?:No text|No readable text)/i.test(body)) reasons.push("no readable page text");
    if (confidence !== null && confidence < 60) reasons.push("OCR confidence " + confidence + "% is below the 60% trust threshold");
    if (method === "selectable PDF text" && textQuality !== null && textQuality < 65) reasons.push("embedded text quality " + textQuality + "/100 is below the trust threshold");
    pages.push({
      page: Number(match[1]),
      method,
      confidence,
      textQuality,
      reliable: reasons.length === 0,
      reasons,
      content: body
    });
  }
  return pages;
}

function reliableSourceText(source) {
  return parseSourcePages(source.content).filter(page => page.reliable).map(page => page.content).join("\n");
}

function validDate(value) {
  const numeric = String(value || "").match(/^(\d{1,2})[\/.-](\d{1,2})[\/.-]((?:19|20)\d{2})$/);
  if (numeric) {
    const day = Number(numeric[1]), month = Number(numeric[2]), year = Number(numeric[3]);
    const date = new Date(Date.UTC(year, month - 1, day));
    return date.getUTCFullYear() === year && date.getUTCMonth() === month - 1 && date.getUTCDate() === day;
  }
  const iso = String(value || "").match(/^((?:19|20)\d{2})-(\d{1,2})-(\d{1,2})$/);
  if (iso) {
    const year = Number(iso[1]), month = Number(iso[2]), day = Number(iso[3]);
    const date = new Date(Date.UTC(year, month - 1, day));
    return date.getUTCFullYear() === year && date.getUTCMonth() === month - 1 && date.getUTCDate() === day;
  }
  return /\b(?:Jan(?:uary)?|Feb(?:ruary)?|Mar(?:ch)?|Apr(?:il)?|May|Jun(?:e)?|Jul(?:y)?|Aug(?:ust)?|Sep(?:tember)?|Oct(?:ober)?|Nov(?:ember)?|Dec(?:ember)?)\s+\d{1,2}(?:st|nd|rd|th)?[,]?\s+(?:19|20)\d{2}\b/i.test(String(value || ""));
}

function pageAt(text, offset) {
  const before = text.slice(0, offset);
  const matches = [...before.matchAll(/\bPAGE\s+(\d+)\b/gi)];
  return matches.length ? matches[matches.length - 1][1] : "";
}

function collectFromPages(pages, pattern, limit = 100, validator = null) {
  const found = [];
  for (const page of pages) {
    if (!page.reliable || found.length >= limit) continue;
    pattern.lastIndex = 0;
    let match;
    while ((match = pattern.exec(page.content)) && found.length < limit) {
      const value = String(match[0]).replace(/\s+/g, " ").trim();
      if (validator && !validator(value)) continue;
      const start = Math.max(0, match.index - 72);
      const end = Math.min(page.content.length, match.index + value.length + 72);
      found.push({
        value,
        page: String(page.page),
        excerpt: page.content.slice(start, end).replace(/\s+/g, " ").trim(),
        confidence: page.confidence,
        method: page.method
      });
    }
  }
  return found;
}

function collectIdentityDates(pages, limit = 30) {
  const labelPattern = /\b(?:DOB|D\.O\.B\.|DATE OF BIRTH|YEAR OF BIRTH)\b\s*[:\-]?\s*((?:0?[1-9]|[12]\d|3[01])[\/.-](?:0?[1-9]|1[0-2])[\/.-](?:19|20)\d{2}|(?:19|20)\d{2})/gi;
  const found = [];
  for (const page of pages) {
    if (!page.reliable || found.length >= limit) continue;
    labelPattern.lastIndex = 0;
    let match;
    while ((match = labelPattern.exec(page.content)) && found.length < limit) {
      const value = match[1];
      if (/^\d{4}$/.test(value) || validDate(value)) {
        found.push({ value, page: String(page.page), excerpt: match[0], confidence: page.confidence, method: page.method });
      }
    }
  }
  return found;
}

export function classifyDocumentType(source) {
  const filename = String(source && source.name || "").toLowerCase();
  const trustedContent = reliableSourceText(source || {}).toLowerCase();
  const matches = DOCUMENT_TYPE_RULES.map(rule => {
    const bodyEvidence = rule.cues.filter(cue => trustedContent.includes(cue));
    const filenameEvidence = rule.cues.filter(cue => filename.includes(cue));
    return { type: rule.type, evidence: bodyEvidence, filenameEvidence };
  }).filter(item => item.evidence.length || item.filenameEvidence.length)
    .sort((a, b) => b.evidence.length - a.evidence.length || b.filenameEvidence.length - a.filenameEvidence.length);
  if (!matches.length) return { type: "Unclassified document — manual review required", confidence: "Low", evidence: [], alternatives: [], basis: "none" };
  const best = matches[0];
  const confidence = best.evidence.length >= 3 ? "High" : best.evidence.length >= 2 ? "Medium" : "Low";
  const basis = best.evidence.length ? "source text" : "file-name hint only";
  return {
    type: best.type,
    confidence,
    evidence: best.evidence.slice(0, 5),
    filenameEvidence: best.filenameEvidence.slice(0, 3),
    alternatives: matches.slice(1, 3).map(item => item.type),
    basis
  };
}

export function buildProfessionalSynopsis(sources, failures = []) {
  const lines = [
    "# AXIVESTRA document extraction report",
    "",
    "Source files were read locally. Extracted fields below are shown only when their page passed the text-confidence checks. This is an extraction report, not an AI legal opinion, authenticated identity check or proof of document authenticity.",
    ""
  ];
  let totalPages = 0;
  let totalChars = 0;
  let totalOcrPages = 0;
  let totalLowConfidencePages = 0;
  for (const source of sources) {
    const content = String(source.content || "");
    const pages = parseSourcePages(content);
    const trustedPages = pages.filter(page => page.reliable);
    const weakPages = pages.filter(page => !page.reliable);
    const trustedText = trustedPages.map(page => page.content).join("\n");
    const category = classifyDocumentType({ ...source, content });
    const vaultCategory = String(source.vaultCategory || "").trim();
    const normalizedVaultCategory = vaultCategory.toLowerCase().replace(/[^a-z0-9]/g, "");
    const normalizedDetectedCategory = category.type.toLowerCase().replace(/[^a-z0-9]/g, "");
    const categoryMismatch = Boolean(normalizedVaultCategory
      && !["other", "document", "general", "unknown"].includes(normalizedVaultCategory)
      && !normalizedDetectedCategory.includes(normalizedVaultCategory)
      && !normalizedVaultCategory.includes(normalizedDetectedCategory));
    const isIdentity = IDENTITY_TYPE_PATTERN.test(category.type);
    const dates = isIdentity
      ? collectIdentityDates(trustedPages, 30)
      : collectFromPages(trustedPages, DATE_PATTERN, 80, validDate);
    const amounts = isIdentity ? [] : collectFromPages(trustedPages, AMOUNT_PATTERN, 120);
    const parties = isIdentity ? [] : collectFromPages(trustedPages, PARTY_LABEL_PATTERN, 60);
    totalPages += Number(source.pages) || pages.length;
    totalChars += trustedText.length;
    totalOcrPages += Number(source.ocrPages) || 0;
    totalLowConfidencePages += weakPages.length;
    lines.push("## " + source.name, "");
    lines.push("**Detected type:** " + category.type + "  ");
    lines.push("**Detection confidence:** " + category.confidence + " · based on " + category.basis + "  ");
    if (vaultCategory) lines.push("**Saved vault category:** " + vaultCategory + "  ");
    if (categoryMismatch) lines.push("**CATEGORY MISMATCH — REVIEW:** the saved vault category differs from the content-based detection (" + category.type + "). Verify the original file before relying on either label.  ");
    lines.push("**Pages:** " + (source.pages || pages.length) + " · **Readable pages:** " + trustedPages.length + " · **Pages needing review:** " + weakPages.length + "  ");
    lines.push("**Text extracted:** " + trustedText.length.toLocaleString("en-IN") + " trusted characters");
    if (category.evidence && category.evidence.length) lines.push("**Text cues:** " + category.evidence.join(", "));
    if (category.filenameEvidence && category.filenameEvidence.length) lines.push("**File-name cues:** " + category.filenameEvidence.join(", "));
    lines.push("", "### What was reliably extracted");
    if (!trustedPages.length) {
      lines.push("No page passed the reliability threshold. AXIVESTRA has withheld dates, amounts and names rather than presenting uncertain OCR as facts.");
    } else if (isIdentity) {
      lines.push("This appears to be an identity document. Generic number strings are not classified as money or dates. Only a date explicitly labelled DOB / Date of Birth / Year of Birth is eligible for extraction. Names, addresses and identity numbers require visual confirmation.");
    } else {
      lines.push("The local pass found " + dates.length + " validated date(s), " + amounts.length + " explicit currency/lakh/crore amount(s), and " + parties.length + " labelled party field(s). Counts refer only to pages that passed the reliability checks.");
    }
    lines.push("", "### Labelled parties and entities");
    if (isIdentity) lines.push("- Not treated as transaction parties. Verify the document holder's name from the page image.");
    else if (parties.length) {
      for (const item of parties.slice(0, 20)) lines.push("- " + item.value + " · page " + item.page + " — " + item.excerpt);
    } else lines.push("- No reliably labelled party fields detected.");
    lines.push("", "### Validated dates");
    if (dates.length) {
      for (const item of dates.slice(0, 20)) lines.push("- " + item.value + " · page " + item.page + (item.confidence !== null ? " · OCR " + item.confidence + "%" : "") + " — " + item.excerpt);
    } else lines.push(isIdentity
      ? "- No confidently labelled date of birth was extracted. No unlabelled four-digit number was treated as a date."
      : "- No valid calendar dates were confidently detected. Bare years and malformed numeric strings are not reported.");
    lines.push("", "### Financial figures");
    if (isIdentity) lines.push("- Not applicable: financial amounts are deliberately not extracted from identity documents, to avoid confusing identifier digits with currency.");
    else if (amounts.length) {
      for (const item of amounts.slice(0, 25)) lines.push("- " + item.value + " · page " + item.page + " — " + item.excerpt);
    } else lines.push("- No explicit currency-prefixed or lakh/crore amounts were confidently detected.");
    if (weakPages.length) {
      lines.push("", "### Pages requiring recheck");
      for (const page of weakPages) {
        lines.push("- Page " + page.page + ": " + (page.reasons.join("; ") || "low text reliability") + ". Values from this page were excluded from the lists above.");
      }
    }
    lines.push("", "### Image-analysis status");
    const visualCount = (source.visualPages || []).length;
    lines.push(visualCount
      ? "- " + visualCount + " original page image(s) are available to the AI vision review. This local extraction report does not claim that the images were visually interpreted."
      : "- No page images were sent to a vision model in this fast local run. OCR text extraction is not image/handwriting/seal analysis.");
    lines.push("", "### Human review");
    if (isIdentity) {
      lines.push("- Confirm holder name, date of birth, address, QR code and masked identifier against the original image. Never rely on OCR to verify identity.");
    } else {
      lines.push("- Check important names, dates, amounts, tables, stamps and signatures against the original source pages.");
    }
    lines.push("", "---", "");
  }
  lines.push("## Combined coverage", "");
  lines.push("- **Files read:** " + sources.length);
  lines.push("- **Pages/sheets reported:** " + totalPages);
  lines.push("- **Trusted extracted characters:** " + totalChars.toLocaleString("en-IN"));
  lines.push("- **OCR pages:** " + totalOcrPages);
  lines.push("- **Pages withheld for low confidence:** " + totalLowConfidencePages);
  if (failures.length) {
    lines.push("", "## Files not fully read");
    for (const failure of failures) lines.push("- " + failure);
  }
  lines.push("", "## Accuracy guardrails", "");
  lines.push("- Low-confidence OCR and malformed embedded text are not promoted into factual dates, amounts or parties.");
  lines.push("- No amount is inferred from an identity number, mobile number, postcode or unlabelled digit string.");
  lines.push("- Visual inspection is a separate AI action. A page-image attachment alone is not proof of handwriting, signature or seal authenticity.");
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
    const pages = parseSourcePages(String(source.content || ""));
    const trustedPages = pages.filter(page => page.reliable);
    const content = trustedPages.map(page => page.content).join("\n");
    const category = classifyDocumentType(source);
    const isIdentity = IDENTITY_TYPE_PATTERN.test(category.type);
    const dates = isIdentity ? collectIdentityDates(trustedPages, 60) : collectFromPages(trustedPages, DATE_PATTERN, 120, validDate);
    const amounts = isIdentity ? [] : collectFromPages(trustedPages, AMOUNT_PATTERN, 160);
    const parties = isIdentity ? [] : collectFromPages(trustedPages, PARTY_LABEL_PATTERN, 80);
    const terms = KEY_TERMS.map(term => ({
      term,
      count: (content.match(new RegExp(term.replace(/[.*+?^$()|[\]\\]/g, "\\$&"), "gi")) || []).length
    })).filter(item => item.count > 0);
    lines.push(
      "",
      "### " + source.name,
      "- File format: " + source.kind + "; pages/slides: " + (source.pages || pages.length) + "; readable pages: " + trustedPages.length + "; low-confidence pages withheld: " + (pages.length - trustedPages.length) + ".",
      "- Likely document category: " + category.type + " (" + category.confidence + " confidence; " + category.basis + "; a search hint, not authentication).",
      "- OCR pages: " + (source.ocrPages || 0) + "; visual pages available: " + ((source.visualPages || []).length) + ".",
      "- Validated date strings found: " + dates.length + ".",
      "- Explicit monetary strings found: " + amounts.length + ".",
      "- Labelled party/entity strings found: " + parties.length + "."
    );
    if (isIdentity) lines.push("- Identity document safeguard: generic digit groups are never reported as money; only labelled DOB fields are considered.");
    for (const item of dates.slice(0, 35)) {
      lines.push("  - Date: " + item.value + " [page " + item.page + "] — " + item.excerpt);
      aggregate.set("date|" + item.value.toLowerCase(), (aggregate.get("date|" + item.value.toLowerCase()) || 0) + 1);
    }
    for (const item of amounts.slice(0, 45)) {
      lines.push("  - Amount: " + item.value + " [page " + item.page + "] — " + item.excerpt);
      aggregate.set("amount|" + item.value.toLowerCase(), (aggregate.get("amount|" + item.value.toLowerCase()) || 0) + 1);
    }
    for (const item of parties.slice(0, 25)) {
      lines.push("  - Labelled party/entity: " + item.value + " [page " + item.page + "] — " + item.excerpt);
    }
    for (const page of pages.filter(item => !item.reliable)) {
      lines.push("  - Page " + page.page + " withheld: " + page.reasons.join("; ") + ".");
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
    lines.push("- No repeated validated date or amount strings were found by the local pattern scan.");
  }
  lines.push("", "## Extraction limitations");
  lines.push("- Low-confidence OCR and low-quality embedded text are excluded from extracted fields.");
  lines.push("- OCR may misread small print, handwriting, stamps, multi-column layouts, regional scripts and financial tables.");
  lines.push("- A matched string is not verified as correct, paid, due, legally operative or attributable to a specific party.");
  lines.push("- The fast local pass does not visually interpret page images. Run AI page-image review for handwriting, seals, stamps, tables, charts and layout.");
  lines.push("- Review the cited source excerpt and original document before relying on any result.");
  if (failures.length) {
    lines.push("", "## Files not analyzed");
    for (const failure of failures) lines.push("- " + failure);
  }
  return lines.join("\n");
}
