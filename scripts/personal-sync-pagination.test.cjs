"use strict";

const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const source = fs.readFileSync(path.join(__dirname, "..", "src", "lib", "supabase.ts"), "utf8");
const helperStart = source.indexOf("async function fetchAllPersonalRecordRows(");
const helperEnd = source.indexOf("type PersonalRecordRow", helperStart);
const initializationStart = source.indexOf("export async function preparePersonalWorkspace");
const initializationReadEnd = source.indexOf("  const remoteByType", initializationStart);
const initializationRead = source.slice(initializationStart, initializationReadEnd);
const recurringSyncStart = source.indexOf("export async function syncPersonalWorkspace");
const recurringSyncReadEnd = source.indexOf("  type SyncRow", recurringSyncStart);
const recurringSyncRead = source.slice(recurringSyncStart, recurringSyncReadEnd);
const helper = source.slice(helperStart, helperEnd);

assert.ok(helperStart >= 0 && helperEnd > helperStart, "The shared personal pagination reader must exist.");
assert.ok(initializationStart >= 0 && initializationReadEnd > initializationStart);
assert.ok(recurringSyncStart >= 0 && recurringSyncReadEnd > recurringSyncStart);
assert.ok(helper.includes("const pageSize = 500"), "Personal reads must use bounded 500-row pages.");
assert.ok(helper.includes('.from("personal_records")'));
assert.ok(helper.includes('.eq("user_id", userId)'), "Every personal page must be scoped to the signed-in user.");
assert.ok(helper.includes('.order("record_type", { ascending: true })'));
assert.ok(helper.includes('.order("record_key", { ascending: true })'));
assert.ok(helper.includes(".range(from, from + pageSize - 1)"), "Pages must use deterministic bounded ranges.");
assert.ok(helper.includes("(page "), "Page-specific failures must report the page number.");
assert.ok(helper.includes("error.message"), "Page failures must retain the database error detail.");
assert.ok(helper.includes("rows.length > 250000"), "The reader must enforce its safety limit.");
assert.ok(initializationRead.includes("fetchAllPersonalRecordRows("));
assert.ok(initializationRead.includes("Could not load your personal cloud workspace"));
assert.ok(!initializationRead.includes('.from("personal_records")'), "Initialization must not use a direct unpaged read.");
assert.ok(recurringSyncRead.includes("fetchAllPersonalRecordRows("));
assert.ok(recurringSyncRead.includes("Could not refresh personal cloud records"));
assert.ok(!recurringSyncRead.includes('.from("personal_records")'), "Recurring sync must not use a direct unpaged read.");
assert.equal(source.split("await fetchAllPersonalRecordRows(").length - 1, 2);

console.log("Personal workspace pagination regression contract passed.");
