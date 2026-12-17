const DATE_PATTERN = /\b(?:\d{1,2}[\/.-]\d{1,2}[\/.-](?:19|20)?\d{2}|(?:\d{1,2}\s+)?(?:Jan(?:uary)?|Feb(?:ruary)?|Mar(?:ch)?|Apr(?:il)?|May|Jun(?:e)?|Jul(?:y)?|Aug(?:ust)?|Sep(?:tember)?|Oct(?:ober)?|Nov(?:ember)?|Dec(?:ember)?)\s+\d{1,2}(?:st|nd|rd|th)?[,]?\s+(?:19|20)\d{2}|(?:19|20)\d{2})\b/gi;
const AMOUNT_PATTERN = /(?:₹|INR\b|Rs\.?\s*)\s*[\d,]+(?:\.\d{1,2})?|\b[\d,]+(?:\.\d{1,2})?\s*(?:lakhs?|lacs?|crores?|cr)\b/gi;
const PARTY_LABEL_PATTERN = /\b(?:borrower|lender|seller|purchaser|buyer|vendor|bank|account holder|guarantor|applicant|lessor|lessee|mortgagor|mortgagee|in favour of)\s*[:\-]\s*([^\n,;]{3,100})/gi;
const KEY_TERMS = ["agreement", "sale deed", "mortgage", "sanction", "disbursement", "interest", "repayment", "default", "notice", "cheque", "security", "guarantee", "indemnity", "possession", "registration", "termination", "penalty", "consideration", "receipt", "encumbrance"];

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
    "Mode: deterministic text extraction and pattern indexing. No AI model responded for this run. This report is a navigation aid, not an AI opinion, legal conclusion, document-authentication result or substitute for human review.",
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
      "- Type: " + source.kind + "; pages/slides: " + (source.pages || "not supplied") + "; extracted characters: " + content.length + ".",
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
  lines.push("- Pattern extraction may miss values written in words, tables, handwriting, unusual date formats or scanned images.");
  lines.push("- A matched string is not verified as correct, paid, due, legally operative or attributable to a specific party.");
  lines.push("- Review the cited source excerpt and original document before relying on any result.");
  if (failures.length) {
    lines.push("", "## Files not analyzed");
    for (const failure of failures) lines.push("- " + failure);
  }
  return lines.join("\n");
}
