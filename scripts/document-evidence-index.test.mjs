import assert from "node:assert/strict";
import { buildOfflineEvidenceReport, buildProfessionalSynopsis, chunkExtractedSources, classifyDocumentType, parseSourcePages, scoreTextLayerQuality } from "../src/lib/document-evidence-index.mjs";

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
assert.match(professional, /AXIVESTRA document extraction report/);
assert.match(professional, /Detected type:\*\* Sale deed \/ conveyance deed/);
assert.match(professional, /Labelled parties and entities/);
assert.match(professional, /Validated dates/);
assert.match(professional, /Financial figures/);
assert.match(professional, /Combined coverage/);
assert.match(professional, /not an AI legal opinion/);



const cleanText = "Unique Identification Authority of India Aadhaar Government of India Name Address Date of Birth";
const noisyText = "wdded AdF HAE @a BEd [8 ___Unique Identificati0n autH0rity --- 2086/10180/68555 Rs, ··";
assert.ok(scoreTextLayerQuality(cleanText + " ".repeat(45)).score >= 65,
  "Readable embedded text should pass the quality threshold.");
assert.ok(scoreTextLayerQuality(noisyText).score < 65,
  "Fragmented/noisy embedded text should be rejected for re-OCR.");

const lowConfidenceId = {
  name: "aadhar.pdf",
  vaultCategory: "Sale deed",
  kind: "PDF",
  pages: 2,
  ocrPages: 2,
  content: [
    "PAGE 1 [local OCR; OCR confidence 92%]",
    "Unique Identification Authority of India UIDAI Government of India",
    "DOB: 05/01/1980",
    "PAGE 2 [local OCR; OCR confidence 33%; original embedded text quality 40]",
    "Rs. 4,34,00,000.00 31/12/2024 2086 1912 3983"
  ].join("\n")
};
const idReport = buildProfessionalSynopsis([lowConfidenceId]);
assert.match(idReport, /Aadhaar \/ UIDAI identity proof/);
assert.match(idReport, /CATEGORY MISMATCH — REVIEW/);
assert.match(idReport, /financial amounts are deliberately not extracted from identity documents/i);
assert.match(idReport, /Page 2: OCR confidence 33% is below the 60% trust threshold/);
assert.match(idReport, /05\/01\/1980/);
assert.doesNotMatch(idReport, /4,34,00,000/);
assert.doesNotMatch(idReport, /31\/12\/2024/);
assert.doesNotMatch(idReport, /2086/);

const corruptTextLayer = parseSourcePages([
  "PAGE 1 [selectable PDF text; embedded text quality 42]",
  "wdded AdF HAE @a BEd strange fragments",
  "PAGE 2 [selectable PDF text; embedded text quality 93]",
  "Sale deed executed on 31/12/2024. Consideration Rs. 4,34,00,000.00."
].join("\n"));
assert.equal(corruptTextLayer[0].reliable, false, "Poor embedded text layers must be withheld.");
assert.equal(corruptTextLayer[1].reliable, true, "Good embedded text layers must remain usable.");
const rerenderedHighConfidence = parseSourcePages("PAGE 1 [local OCR; OCR confidence 92%; original embedded text quality 42]\nReadable OCR output from the re-rendered source page.");
assert.equal(rerenderedHighConfidence[0].reliable, true,
  "A successful OCR re-read must not inherit the low quality score of the discarded embedded text layer.");

const officeText = parseSourcePages(
  "word/document.xml\nThis is the native text of a DOCX file with the borrower, date and agreement terms.\n\nEMBEDDED IMAGE 1 OCR\nPAGE 1 [multilingual OCR; confidence 91%]\nA stamped image caption."
);
assert.ok(officeText.some(page => page.method === "native document text" && page.content.includes("native text of a DOCX")),
  "DOCX/PPTX native XML text before embedded image OCR must remain in the trusted source.");
assert.ok(officeText.some(page => page.page === 1 && page.content.includes("stamped image")),
  "Embedded image OCR must remain independently page-addressable.");

assert.match(buildProfessionalSynopsis([{name:"deed.pdf",kind:"PDF",pages:2,content:corruptTextLayer.map(p=>"PAGE "+p.page+" [selectable PDF text; embedded text quality "+p.textQuality+"]\n"+p.content).join("\n")}]), /Page 1: embedded text quality 42\/100/);

const filenameOnly = classifyDocumentType({name:"aadhar.pdf",content:"Unclear or unreadable scan"});
assert.equal(filenameOnly.confidence, "Low", "A filename hint alone must never produce high classification confidence.");
assert.equal(filenameOnly.basis, "file-name hint only");

console.log("Document evidence index, document classification and lossless source chunking: PASS");
