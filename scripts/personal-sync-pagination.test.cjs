"use strict";

const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const source = fs.readFileSync(path.join(__dirname, "..", "src", "lib", "supabase.ts"), "utf8");
const initialization = source.slice(
  source.indexOf("export async function preparePersonalWorkspace"),
  source.indexOf("/** Two-way personal cloud sync")
);
const recurringSyncStart = source.indexOf("export async function syncPersonalWorkspace");
const recurringSyncEnd = source.indexOf("\\nexport ", recurringSyncStart + 1);
const recurringSync = source.slice(
  recurringSyncStart,
  recurringSyncEnd < 0 ? source.length : recurringSyncEnd
);
assert.match(source, /async function fetchAllPersonalRecordRows\([\s\S]{0,180}userId: string,[\s\S]{0,100}columns: string,[\s\S]{0,100}operation: string/);
assert.match(source, /const pageSize = 500/);
assert.match(source, /\.from\("personal_records"\)[\s\S]*?\.eq\("user_id", userId\)[\s\S]*?\.order\("record_type", \{ ascending: true \}\)[\s\S]*?\.order\("record_key", \{ ascending: true \}\)[\s\S]*?\.range\(from, from \+ pageSize - 1\)/);
assert.match(source, /operation \+ " \(page " \+ \(Math\.floor\(from \/ pageSize\) \+ 1\)/);
assert.match(source, /rows\.length > 250000/);
assert.match(initialization, /fetchAllPersonalRecordRows\([\s\S]{0,250}"Could not load your personal cloud workspace"/);
assert.doesNotMatch(initialization, /\.from\("personal_records"\)/);
assert.match(recurringSync, /fetchAllPersonalRecordRows\([\s\S]{0,250}"Could not refresh personal cloud records"/);
assert.doesNotMatch(recurringSync, /\.from\("personal_records"\)/);
assert.equal((source.match(/await fetchAllPersonalRecordRows\(/g) || []).length, 2);

console.log("Personal workspace pagination regression contract passed.");
