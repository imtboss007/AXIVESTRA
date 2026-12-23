import assert from "node:assert/strict";
import { createExcelWorkbookBlob } from "../src/lib/report-export.mjs";

function readStoredZip(blob) {
  const bytes = Buffer.from(blob);
  let offset = 0;
  const entries = new Map();
  while (offset + 30 <= bytes.length && bytes.readUInt32LE(offset) === 0x04034b50) {
    const compression = bytes.readUInt16LE(offset + 8);
    const compressedSize = bytes.readUInt32LE(offset + 18);
    const nameLength = bytes.readUInt16LE(offset + 26);
    const extraLength = bytes.readUInt16LE(offset + 28);
    const nameStart = offset + 30;
    const dataStart = nameStart + nameLength + extraLength;
    const name = bytes.toString("utf8", nameStart, nameStart + nameLength);
    assert.equal(compression, 0, "XLSX entries use valid ZIP Store compression");
    entries.set(name, bytes.subarray(dataStart, dataStart + compressedSize).toString("utf8"));
    offset = dataStart + compressedSize;
  }
  assert.ok(entries.size > 0, "ZIP local file entries were discovered");
  return entries;
}

const blob = createExcelWorkbookBlob("AXIVESTRA full export", [
  {
    name: "Property Sale",
    columns: [{ key: "id", label: "Record ID" }, { key: "title", label: "Title" }, { key: "notes", label: "Notes" }],
    rows: [{ id: "sale-1", title: "Industrial land", notes: "A & B <C>" }]
  },
  {
    name: "Litigation",
    columns: ["id", "case"],
    rows: [{ id: "case-1", case: "Civil suit" }]
  },
  {
    name: "Property Sale",
    columns: ["id"],
    rows: [{ id: "sale-2" }]
  }
]);

assert.equal(blob.type, "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet");
assert.ok(blob.size > 500, "XLSX archive contains workbook and worksheet files");
const entries = readStoredZip(await blob.arrayBuffer());
assert.ok(entries.has("[Content_Types].xml"));
assert.ok(entries.has("_rels/.rels"));
assert.ok(entries.has("xl/workbook.xml"));
assert.ok(entries.has("xl/worksheets/sheet1.xml"));
assert.ok(entries.has("xl/worksheets/sheet2.xml"));
assert.ok(entries.has("xl/worksheets/sheet3.xml"));
assert.match(entries.get("xl/workbook.xml"), /Property Sale/);
assert.match(entries.get("xl/workbook.xml"), /Litigation/);
assert.match(entries.get("xl/workbook.xml"), /Property Sale \(2\)/, "duplicate sheet names are made unique");
assert.match(entries.get("xl/worksheets/sheet1.xml"), /Industrial land/);
assert.match(entries.get("xl/worksheets/sheet1.xml"), /A &amp; B &lt;C&gt;/, "cell text is XML escaped");
assert.match(entries.get("xl/worksheets/sheet1.xml"), /autoFilter/);
assert.throws(() => createExcelWorkbookBlob("empty", []), /At least one worksheet/);

console.log("AXIVESTRA Excel workbook tests passed.");
