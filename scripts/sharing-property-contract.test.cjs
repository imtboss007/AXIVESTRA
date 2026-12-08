"use strict";
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const root = path.resolve(__dirname, "..");
const read = file => fs.readFileSync(path.join(root, file), "utf8");
const app = read("src/App.tsx");
const workbench = read("src/ModuleWorkbench.tsx");
const contactDirectory = read("src/lib/contact-directory.mjs");
const relationship = read("src/lib/relationship-intelligence.mjs");
const start = app.indexOf('"Sharing Property": [');
const end = app.indexOf("\n  ],", start);
assert.ok(start >= 0 && end > start, "Sharing Property must have a dedicated schema.");
const fields = app.slice(start, end);
for (const key of ["propertyType","sharingArrangement","sharingRatioPreset","giftAmount","considerationAmount","transferInstrument","mortgageType","loanArrangement","lender","loanAmount","outstandingLoanAmount","interestRate","emi","loanTenureMonths","deedNumber","registrationDate","stampDutyAndFees","transferStatus","registeredDeedValue","marketValue","encumbranceStatus","settlementAmount","settlementType","settlementStatus","settlementDate","settlementReference"]) {
  assert.ok(fields.includes('key: "' + key + '"'), "Missing field: " + key);
}
assert.match(app, /name: "Sharing Property"/);
assert.match(app, /"Sharing Property": \[[\s\S]*?__contact_currentOwner[\s\S]*?__contact_legalCounsel/);
assert.match(app, /parseShareAllocations/);
assert.match(app, /applyShareRatio/);
assert.match(app, /Owner allocations must have a linked contact, valid percentage and total exactly 100%/);
assert.match(app, /__shareAllocations=JSON\.stringify\(enteredAllocations\)/);
assert.match(workbench, /shareAllocationsFor/);
assert.match(contactDirectory, /key === "__shareAllocations"/);
assert.match(relationship, /Owner \/ recipient · /);
console.log("AXIVESTRA Sharing Property and ownership-allocation contract passed.");
