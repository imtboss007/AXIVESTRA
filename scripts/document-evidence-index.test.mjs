import assert from "node:assert/strict";
import { buildOfflineEvidenceReport, chunkExtractedSources } from "../src/lib/document-evidence-index.mjs";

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
assert.match(report, /No AI model responded/);

const longText = "PAGE 1\n" + "alpha ".repeat(3000) + "\nPAGE 2\n" + "beta ".repeat(3000);
const chunks = chunkExtractedSources([{ name: "long.pdf", kind: "PDF", content: longText }], 5000);
assert.ok(chunks.length > 2, "Long source must be split into multiple chunks.");
assert.ok(chunks.every(chunk => chunk.text.length <= 5100), "Chunk content must remain bounded with a source header.");
assert.equal(chunks.map(chunk => chunk.text.replace(/^===== SOURCE FILE: .*? =====\n/, "")).join("").replace(/\s/g, ""),
  longText.replace(/\s/g, ""), "Chunking must preserve all input characters.");

console.log("Document evidence index and lossless source chunking: PASS");
