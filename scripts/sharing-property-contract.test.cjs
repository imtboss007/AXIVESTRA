"use strict";

const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const source = fs.readFileSync(path.join(__dirname, "..", "src", "App.tsx"), "utf8");
const start = source.indexOf('"Sharing Property": [');
const end = source.indexOf("\n  ],", start);
assert.ok(start >= 0 && end > start, "Sharing Property field schema must exist.");
const fields = source.slice(start, end);

for (const key of [
  "propertyType",
  "sharingArrangement",
  "sharingRatioPreset",
  "giftAmount",
  "considerationAmount",
  "transferInstrument",
  "mortgageType",
  "loanArrangement",
  "lender",
  "loanAmount",
  "outstandingLoanAmount",
  "interestRate",
  "emi",
  "loanTenureMonths",
  "deedNumber",
  "registrationDate",
  "stampDutyAndFees",
  "transferStatus",
  "registeredDeedValue",
  "marketValue",
  "encumbranceStatus",
  "settlementAmount",
  "settlementType",
  "settlementStatus",
  "settlementDate",
  "settlementReference"
]) {
  assert.ok(fields.includes('key: "' + key + '"'), "Sharing Property must include " + key + ".");
}

// Owners are represented as a reusable, expandable contact-to-share allocation list,
// not a hard-coded two-owner pair.
assert.match(source, /type ShareAllocationDraft = \{ id: string; contactId: string; sharePercent: string \}/);
assert.match(source, /parseShareAllocations\(initial\?\.moduleData\?\.__shareAllocations\)/);
assert.match(source, /normalizedModuleData\.__shareAllocations=JSON\.stringify\(shareAllocations\.filter/);
assert.match(source, /Sharing percentages must total exactly 100%/);
assert.match(source, /Select an owner for every percentage allocation/);
assert.ok(source.includes("initialModuleData.sharingArrangement ||="));
assert.ok(source.includes("initialModuleData.considerationAmount ||="));
assert.ok(source.includes("initialModuleData.loanAmount ||="));
assert.ok(source.includes("initialModuleData.lender ||="));
assert.ok(source.includes("initialModuleData.deedNumber ||="));
assert.ok(source.includes("initialModuleData.srRatePerUnit ||="));
assert.match(source, /initialModuleData\.ownerOneShare/);
assert.match(source, /initialModuleData\.ownerTwoShare/);

// Keep the SR/guidance rate in the common record field and a module-compatible key.
assert.match(source, /if\(form\.module==="Sharing Property"\)[\s\S]{0,260}normalizedModuleData\.srRatePerUnit=normalizedRate/);
assert.match(source, /const primaryMarketTotal=Number\.isFinite\(primaryArea\)[\s\S]{0,150}marketRateNumber/);

console.log("AXIVESTRA Sharing Property schema and allocation contract passed.");
