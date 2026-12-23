import assert from "node:assert/strict";
import {
  normalizeEntityName, findEntityDuplicateCandidates, sourceRightsIssues,
  isSourceEligible, summarizeCapitalLedger, scoreInvestorMatches,
  validateCapitalEvent, parseCapitalImport
} from "../src/lib/capital-intelligence.mjs";

assert.equal(normalizeEntityName("  Northstar Ventures Pvt. Ltd. "), "northstar ventures");
assert.equal(normalizeEntityName("Northstar Ventures Limited"), "northstar ventures");
const duplicates = findEntityDuplicateCandidates(
  { entityType: "investor", name: "Northstar Ventures" },
  [
    { id: "1", kind: "entity", entityType: "investor", name: "Northstar Ventures Pvt Ltd" },
    { id: "2", kind: "entity", entityType: "fund", name: "Northstar Ventures" }
  ]
);
assert.equal(duplicates.length, 1, "same-type duplicate suggestions only");
assert.equal(duplicates[0].exact, true, "normalised exact matches are flagged for review");
const registryDuplicate = findEntityDuplicateCandidates(
  { entityType: "company", name: "Different display name", jurisdiction: "India", registryId: "U12345" },
  [{ id: "3", kind: "entity", entityType: "company", name: "Original name", jurisdiction: "India", registryId: "u12345" }]
);
assert.equal(registryDuplicate[0].reason, "same registry identifier", "registry IDs outrank fuzzy name matching");

const pendingSource = {
  id: "s1", kind: "source", name: "Example public register", url: "https://example.org/register",
  reviewStatus: "pending", accessMode: "manual",
  rights: { automatedAccess: false, internalUse: true, commercialUse: true, redistribution: false }
};
assert.equal(isSourceEligible(pendingSource, "manual"), false, "pending sources must fail closed");
const approvedManual = { ...pendingSource, reviewStatus: "approved" };
assert.equal(isSourceEligible(approvedManual, "manual"), true, "manual rights allow manual attribution");
assert.equal(isSourceEligible(approvedManual, "automated"), false, "manual-only rights do not allow automation");
const approvedAutomated = { ...approvedManual, accessMode: "automated", rights: { ...approvedManual.rights, automatedAccess: true } };
assert.equal(isSourceEligible(approvedAutomated, "automated"), true, "automation requires its own explicit right");
assert.ok(sourceRightsIssues(pendingSource, "manual").some(item => item.includes("approved")));

const ledger = summarizeCapitalLedger([
  { id: "e1", kind: "event", eventType: "commitment", amount: 1000000, currency: "INR", status: "recorded" },
  { id: "e2", kind: "event", eventType: "paid_in", amount: 200000, currency: "INR", status: "settled" },
  { id: "e3", kind: "event", eventType: "deployment", amount: 5000, currency: "USD", status: "disputed" },
  { id: "e4", kind: "event", eventType: "distribution", amount: 100, currency: "USD", status: "void" },
  { id: "e5", kind: "event", eventType: "commitment", amount: 2500, currency: "USD", status: "planned" }
]);
assert.equal(ledger.length, 2, "currencies remain separate");
assert.equal(ledger.find(item => item.currency === "INR").commitments, 1000000);
assert.equal(ledger.find(item => item.currency === "INR").paidIn, 200000);
assert.equal(ledger.find(item => item.currency === "USD").deployed, 0, "disputed amounts are kept out of confirmed category totals");
assert.equal(ledger.find(item => item.currency === "USD").distributions, 0, "void entries are excluded");
assert.equal(ledger.find(item => item.currency === "USD").disputed, 5000);
assert.equal(ledger.find(item => item.currency === "USD").planned, 2500, "planned amounts have their own subtotal");

const matches = scoreInvestorMatches([
  { id: "i1", kind: "entity", entityType: "investor", name: "Manufacturing Fund", sectors: ["manufacturing", "automation"], stages: ["seed", "series a"], geographies: ["India"], ticketMin: 10000000, ticketMax: 100000000, ticketCurrency: "INR" },
  { id: "s1", kind: "entity", entityType: "startup", name: "Factory AI", targetSector: "manufacturing", targetStage: "seed", jurisdiction: "India", targetAmount: 50000000, targetCurrency: "INR" }
]);
assert.equal(matches.length, 1);
assert.equal(matches[0].score, 100);
assert.equal(matches[0].confidence, "heuristic");
assert.equal(scoreInvestorMatches([{ id: "x", kind: "entity", entityType: "investor", name: "No mandate", ticketMin: null, ticketMax: null }]).length, 0, "missing facts are not fabricated");
assert.equal(scoreInvestorMatches([
  { id: "i2", kind: "entity", entityType: "investor", name: "Investor", ticketMin: null, ticketMax: null, sectors: ["AI"] },
  { id: "s2", kind: "entity", entityType: "startup", name: "Startup", targetSector: "AI", targetAmount: 100, targetCurrency: "INR" }
]).some(item => item.score === 20), false, "empty ticket fields cannot create a false ticket-size match");

assert.deepEqual(validateCapitalEvent({
  entityId: "i1", eventType: "commitment", amount: 250, currency: "INR", occurredAt: "2026-12-05"
}), []);
assert.ok(validateCapitalEvent({ entityId: "", eventType: "x", amount: -1, currency: "rupees", occurredAt: "not-a-date" }).length >= 4);
assert.throws(() => parseCapitalImport("{bad json}"), /valid JSON/);
assert.throws(() => parseCapitalImport({ version: 2, records: [] }), /Unsupported/);
assert.throws(() => parseCapitalImport({ version: 1, records: [{ id: "x", kind: "unknown" }] }), /unsupported record types/);
assert.equal(parseCapitalImport({ version: 1, records: [{ id: "x", kind: "entity" }] }).length, 1);
assert.equal(parseCapitalImport({ version: 1, records: [{ id: "s1", kind: "startup_profile" }, { id: "t1", kind: "technology_profile" }, { id: "a1", kind: "technology_assessment" }] }).length, 3, "Phase 7 records remain portable through Capital Intelligence backups");
assert.equal(parseCapitalImport({ version: 1, records: [{ id: "g1", kind: "funding_opportunity" }, { id: "a1", kind: "funding_application" }] }).length, 2, "Phase 8 records remain portable through Capital Intelligence backups");
assert.equal(parseCapitalImport({ version: 1, records: [{ id: "mp1", kind: "investor_match_profile" }, { id: "md1", kind: "match_decision" }] }).length, 2, "Phase 9 records remain portable through Capital Intelligence backups");
assert.equal(parseCapitalImport({ version: 1, records: [{ id: "lead1", kind: "lead" }] }).length, 1, "Unverified web leads remain portable through Capital Intelligence backups.");
assert.equal(parseCapitalImport({ version: 1, records: [{ id: "prospect1", kind: "workspace_prospect", moduleName: "Property Sale", prospectType: "lead" }] }).length, 1, "Workspace lead/customer prospects remain portable through Capital Intelligence backups.");
assert.equal(parseCapitalImport({ version: 1, records: [{ id: "fr1", kind: "founder_readiness_profile" }] }).length, 1, "Phase 10 founder readiness profiles remain portable through Capital Intelligence backups");
assert.equal(parseCapitalImport({ version: 1, records: [{ id: "fp1", kind: "fundraising_pipeline" }, { id: "fa1", kind: "fundraising_activity" }] }).length, 2, "Phase 11 fundraising CRM records remain portable through Capital Intelligence backups");

process.stdout.write("Capital Intelligence policy and calculation tests passed.\n");
