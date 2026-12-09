import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
const catalogue=readFileSync(new URL("../docs/TECHNIQUE_REFERENCE_CATALOG_400_PLUS.md",import.meta.url),"utf8");
const rows=[...catalogue.matchAll(/^\|\s*\d+\s*\|\s*([^|]+)\|/gm)].map(m=>m[1].trim());
const normalized=rows.map(x=>x.toLocaleLowerCase("en"));
assert.ok(rows.length>=400,"Expected 400+ source-derived catalogue entries");
assert.equal(new Set(normalized).size,rows.length,"Catalogue entries must be exact-name deduplicated case-insensitively");
assert.ok(catalogue.includes("Unique source-derived entries: "+rows.length),"Documented count must match the extracted table rows");
console.log("AXIVESTRA technique catalogue contract passed: "+rows.length+" unique entries.");
