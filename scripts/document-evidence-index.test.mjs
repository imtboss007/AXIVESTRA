import assert from "node:assert/strict";
import { buildOfflineEvidenceReport, buildProfessionalSynopsis, chunkExtractedSources, classifyDocumentType } from "../src/lib/document-evidence-index.mjs";

const sources = [
  { name: "sale-deed.pdf", kind: "PDF", pages: 2, content: "PAGE 1\nSeller: A Person\nSale deed dated 31/12/2024\nConsideration Rs. 4,34,00,000.00\nPAGE 2\nMortgage and interest terms." },
  { name: "sanction.pdf", kind: "PDF", pages: 1, content: "PAGE 1\nApplicant: A Person\nSanction dated 31/12/2024\nLoan amount ₹4,34,00,000.00" }
];
const report = buildOfflineEvidenceReport(sources, ["scanned-copy.pdf: no selectable text"]);
assert.match(report, /offline evidence index/);
assert.match(report, /Sale deed dated 31\/12\/2024/);
assert.match(report, /Rs\. 4,34,00,000\.00/);
assert.match(report, /sanction\.pdf/);
assert.match(report, /appears 2 times/);
assert.match(report, /scanned-copy\.pdf/);
assert.match(report, /deterministic local text extraction/);
assert.match(report, /not an AI opinion/);

const longText = "PAGE 1\n" + "alpha ".repeat(3000) + "\nPAGE 2\n" + "beta ".repeat(3000);
const chunks = chunkExtractedSources([{ name: "long.pdf", kind: "PDF", content: longText }], 5000);
assert.ok(chunks.length > 2, "Long source must be split into multiple chunks.");
assert.ok(chunks.every(chunk => chunk.text.length <= 5100), "Chunk content must remain bounded with a source header.");
assert.equal(chunks.map(chunk => chunk.text.replace(/^===== SOURCE FILE: .*? =====\n/, "")).join("").replace(/\s/g, ""),
  longText.replace(/\s/g, ""), "Chunking must preserve all input characters.");

assert.equal(classifyDocumentType({ name: "aadhar.pdf", content: "Unique Identification Authority of India" }).type,
  "Aadhaar / UIDAI identity proof", "Aadhaar files must be identified from file name and source text.");
assert.equal(classifyDocumentType({ name: "statement.pdf", content: "Account Statement\nOpening Balance\nClosing Balance\nIFSC" }).type,
  "Bank statement / account statement", "Bank statements must be identified from their document labels.");
assert.equal(classifyDocumentType({ name: "gst.pdf", content: "Goods and Services Tax\nGSTIN\nGSTR-3B" }).type,
  "GST registration / GST return", "GST registrations and returns must be recognized.");
assert.match(report, /Likely document category: Sale deed/);
assert.match(report, /OCR pages: 0/);
const professional = buildProfessionalSynopsis(sources);
assert.match(professional, /Professional document synopsis/);
assert.match(professional, /Likely document type:\*\* Sale deed \/ conveyance deed/);
assert.match(professional, /Parties and entities/);
assert.match(professional, /Important dates/);
assert.match(professional, /Financial figures/);
assert.match(professional, /Combined source coverage/);
assert.match(professional, /not an AI legal opinion/);

console.log("Document evidence index, document classification and lossless source chunking: PASS");
