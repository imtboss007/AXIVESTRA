import assert from "node:assert/strict";
import {
  CAP_TABLE_SECURITY_TYPES, TERM_SHEET_INSTRUMENT_TYPES, validateCapTableSnapshot,
  validateCapTableHolding, summarizeCapTable, validateCapTableRound,
  calculateCapTableRound, validateTermSheet, summarizeTermSheets, nextTermSheetRevision
} from "../src/lib/cap-table-term-sheets.mjs";
import { parseCapitalImport } from "../src/lib/capital-intelligence.mjs";

const startup = { id: "startup-1", kind: "entity", entityType: "startup", name: "QA Systems" };
const investor = { id: "investor-1", kind: "entity", entityType: "investor", name: "QA Ventures" };
const records = [startup, investor];
const snapshotInput = { companyEntityId: startup.id, asOfDate: "2026-12-01", currency: "INR", notes: "Ownership schedule" };
assert.deepEqual(validateCapTableSnapshot(snapshotInput, records), []);
assert.ok(validateCapTableSnapshot({ ...snapshotInput, asOfDate: "2026-02-31" }, records).some(x => x.includes("valid cap table")));
const snapshot = { ...snapshotInput, id: "cap-1", kind: "cap_table_snapshot" };
const baseRecords = [...records, snapshot];
assert.ok(validateCapTableSnapshot(snapshotInput, baseRecords).some(x => x.includes("already exists")));
const holdings = [
  { id: "h1", kind: "cap_table_holding", snapshotId: "cap-1", companyEntityId: startup.id, holderName: "Founder A", holderType: "founder", securityType: "common", shareCount: 600000, status: "active" },
  { id: "h2", kind: "cap_table_holding", snapshotId: "cap-1", companyEntityId: startup.id, holderName: "Founder B", holderType: "founder", securityType: "common", shareCount: 200000, status: "active" },
  { id: "h3", kind: "cap_table_holding", snapshotId: "cap-1", companyEntityId: startup.id, holderName: "ESOP Pool", holderType: "option_pool", securityType: "option_pool", shareCount: 100000, status: "active" },
  { id: "h4", kind: "cap_table_holding", snapshotId: "cap-1", companyEntityId: startup.id, holderName: "Cancelled Holder", holderType: "investor", securityType: "preferred", shareCount: 50000, status: "cancelled" }
];
const capRecords = [...baseRecords, ...holdings];
assert.deepEqual(validateCapTableHolding({ ...holdings[0], id: undefined }, capRecords), []);
assert.ok(validateCapTableHolding({ ...holdings[0], shareCount: -1 }, capRecords).some(x => x.includes("positive whole number")));
assert.ok(validateCapTableHolding({ ...holdings[0], shareCount: 1.5 }, capRecords).some(x => x.includes("positive whole number")));
assert.ok(validateCapTableHolding({ ...holdings[0], holderEntityId: "missing" }, capRecords).some(x => x.includes("existing canonical entity")));
assert.ok(validateCapTableHolding({ ...holdings[0], snapshotId: "missing" }, capRecords).some(x => x.includes("existing cap table")));
const summary = summarizeCapTable(capRecords, "cap-1");
assert.equal(summary.totalFullyDilutedShares, 900000);
assert.equal(summary.holdingCount, 3);
assert.equal(summary.holders[0].holderName, "Founder A");
assert.equal(summary.holders.find(x => x.holderName === "Founder A").ownershipPercent, 600000/900000*100);
assert.equal(CAP_TABLE_SECURITY_TYPES.includes("option_pool"), true);
const roundInput = { snapshotId: "cap-1", preMoneyValuation: 90000000, investmentAmount: 10000000, currency: "INR", newInvestorName: "New Fund" };
assert.deepEqual(validateCapTableRound(roundInput, capRecords), []);
const round = calculateCapTableRound(roundInput, capRecords).result;
assert.equal(round.pricePerShare, 100);
assert.equal(round.newShares, 100000);
assert.equal(round.postMoneyValuation, 100000000);
assert.equal(round.newInvestorOwnershipPercent, 10);
assert.equal(calculateCapTableRound({ ...roundInput, currency: "USD" }, capRecords).result, null);
assert.ok(validateCapTableRound({ ...roundInput, currency: "USD" }, capRecords).some(x => x.includes("must match")));
const termSheet = {
  companyEntityId: startup.id, investorEntityId: investor.id, title: "Series Seed Offer A",
  instrumentType: "priced_equity", status: "received", currency: "INR",
  investmentAmount: 10000000, preMoneyValuation: 90000000, valuationCap: "",
  discountPercent: 15, interestRatePercent: "", maturityMonths: "",
  liquidationPreferenceMultiple: 1, participation: "non_participating",
  antiDilution: "broad_based_weighted_average", esopPoolPercent: 10,
  founderVestingMonths: 48, cliffMonths: 12, expiryDate: "2027-01-15"
};
assert.deepEqual(validateTermSheet(termSheet, baseRecords), []);
assert.ok(validateTermSheet({ ...termSheet, discountPercent: 120 }, baseRecords).some(x => x.includes("between 0 and 100")));
assert.ok(validateTermSheet({ ...termSheet, investmentAmount: "" }, baseRecords).some(x => x.includes("Investment amount is required")));
assert.ok(validateTermSheet({ ...termSheet, instrumentType: "safe", valuationCap: "", discountPercent: "" }, baseRecords).some(x => x.includes("valuation cap or discount")));
assert.ok(validateTermSheet({ ...termSheet, cliffMonths: 60 }, baseRecords).some(x => x.includes("cannot exceed")));
assert.ok(validateTermSheet({ ...termSheet, investorEntityId: "missing" }, baseRecords).some(x => x.includes("canonical investor")));
assert.ok(validateTermSheet({ ...termSheet, expiryDate: "2027-02-31" }, baseRecords).some(x => x.includes("valid calendar date")));
assert.equal(TERM_SHEET_INSTRUMENT_TYPES.includes("safe"), true);
const priorTermSheet = { id: "t1", kind: "term_sheet", companyEntityId: startup.id, investorEntityId: investor.id, title: "Offer A", revision: 1 };
assert.equal(summarizeTermSheets([priorTermSheet], startup.id).length, 1);
assert.equal(nextTermSheetRevision([priorTermSheet], { companyEntityId: startup.id, investorEntityId: investor.id, title: "Offer A" }), 2);
assert.equal(nextTermSheetRevision([priorTermSheet], { companyEntityId: startup.id, investorEntityId: investor.id, title: "Offer B" }), 1);
const imported = parseCapitalImport({ version: 1, records: [
  { id: "s", kind: "cap_table_snapshot" }, { id: "h", kind: "cap_table_holding" },
  { id: "r", kind: "cap_table_round_scenario" }, { id: "t", kind: "term_sheet" }
] });
assert.equal(imported.length, 4);
process.stdout.write("Cap table & term-sheet Phase 13 tests passed.\n");
