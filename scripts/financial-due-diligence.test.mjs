import assert from "node:assert/strict";
import {
  FINANCIAL_PERIOD_TYPES, DILIGENCE_CATEGORIES, DILIGENCE_STATUSES,
  validateFinancialSnapshot, assessFinancialSnapshot, findFinancialSnapshot,
  validateDiligenceItem, summarizeDueDiligence
} from "../src/lib/financial-due-diligence.mjs";
import { parseCapitalImport } from "../src/lib/capital-intelligence.mjs";

const startup = { id: "startup-1", kind: "entity", entityType: "startup", name: "QA Factory" };
const company = { id: "company-1", kind: "entity", entityType: "company", name: "QA Company" };
const records = [startup, company];
const snapshot = {
  startupEntityId: startup.id, periodType: "actual", periodStart: "2026-04-01",
  periodEnd: "2026-09-30", currency: "INR", revenue: 1000000,
  costOfGoodsSold: 400000, operatingExpenses: 250000, ebitda: 350000,
  netIncome: 250000, cashBalance: 1800000, monthlyNetBurn: 120000,
  totalDebt: 300000, totalAssets: 1500000, sourceRef: "https://example.test/financials"
};
assert.equal(FINANCIAL_PERIOD_TYPES.includes("forecast"), true);
assert.deepEqual(validateFinancialSnapshot(snapshot, records), []);
assert.ok(validateFinancialSnapshot({ ...snapshot, startupEntityId: "missing" }, records).some(x => x.includes("canonical startup")));
assert.ok(validateFinancialSnapshot({ ...snapshot, currency: "rupees" }, records).some(x => x.includes("ISO code")));
assert.ok(validateFinancialSnapshot({ ...snapshot, periodStart: "2026-02-31" }, records).some(x => x.includes("valid period start")));
assert.ok(validateFinancialSnapshot({ ...snapshot, periodStart: "2026-10-01" }, records).some(x => x.includes("on or before")));
assert.ok(validateFinancialSnapshot({ ...snapshot, revenue: -1 }, records).some(x => x.includes("cannot be negative")));
assert.ok(validateFinancialSnapshot({ ...snapshot, revenue: "not-number" }, records).some(x => x.includes("valid number")));
assert.ok(validateFinancialSnapshot({ ...snapshot, revenue: null, costOfGoodsSold: null, operatingExpenses: null, ebitda: null, netIncome: null, cashBalance: null, monthlyNetBurn: null, totalDebt: null, totalAssets: null }, records).some(x => x.includes("at least one financial amount")));
assert.equal(findFinancialSnapshot([{ ...snapshot, id: "fs-1", kind: "financial_snapshot" }], snapshot).id, "fs-1");
assert.equal(findFinancialSnapshot([], snapshot), null);

const metrics = assessFinancialSnapshot(snapshot);
assert.equal(metrics.grossProfit, 600000);
assert.equal(metrics.grossMarginPercent, 60);
assert.equal(metrics.ebitdaMarginPercent, 35);
assert.equal(metrics.netMarginPercent, 25);
assert.equal(metrics.runwayMonths, 15);
assert.equal(metrics.debtToAssetsRatio, 0.2);
assert.equal(assessFinancialSnapshot({ revenue: 500, currency: "INR" }).grossProfit, null, "missing cost data is not inferred");
assert.equal(assessFinancialSnapshot({ revenue: 0, ebitda: 1 }).ebitdaMarginPercent, null, "zero revenue cannot produce a margin");
assert.equal(assessFinancialSnapshot({ cashBalance: 100, monthlyNetBurn: 0 }).runwayMonths, null, "zero burn does not produce infinite runway");
assert.equal(assessFinancialSnapshot({ cashBalance: 100, monthlyNetBurn: -1 }).runwayMonths, null, "negative burn does not produce runway");

assert.equal(DILIGENCE_CATEGORIES.includes("financial"), true);
assert.equal(DILIGENCE_STATUSES.includes("verified"), true);
const importedPhase12 = parseCapitalImport({ version: 1, records: [
  { id: "backup-fs", kind: "financial_snapshot" },
  { id: "backup-dd", kind: "due_diligence_item" }
] });
assert.equal(importedPhase12.length, 2, "Phase 12 records survive the Capital Intelligence import allowlist");
const diligence = {
  startupEntityId: startup.id, category: "financial", title: "Latest audited financial statements",
  status: "requested", priority: "high", requestedAt: "2026-12-06", dueDate: "2026-12-10",
  owner: "Founder", notes: "Latest signed statements"
};
assert.deepEqual(validateDiligenceItem(diligence, records), []);
assert.ok(validateDiligenceItem({ ...diligence, status: "verified", evidenceRef: "" }, records).some(x => x.includes("evidence locator")));
assert.ok(validateDiligenceItem({ ...diligence, status: "waived", reviewerNotes: "" }, records).some(x => x.includes("reason")));
assert.ok(validateDiligenceItem({ ...diligence, dueDate: "2026-02-31" }, records).some(x => x.includes("valid calendar date")));

const summary = summarizeDueDiligence([
  { ...diligence, id: "d1", kind: "due_diligence_item" },
  { ...diligence, id: "d2", kind: "due_diligence_item", status: "received", dueDate: "2026-12-05" },
  { ...diligence, id: "d3", kind: "due_diligence_item", status: "verified", dueDate: "2026-12-05" },
  { ...diligence, id: "d4", kind: "due_diligence_item", status: "waived" },
  { ...diligence, id: "d5", kind: "due_diligence_item", status: "issue", dueDate: "2026-12-06" }
], "2026-12-06");
assert.equal(summary.total, 5);
assert.equal(summary.open, 3);
assert.equal(summary.overdue, 1);
assert.equal(summary.dueToday, 1);
assert.equal(summary.requested, 1);
assert.equal(summary.received, 1);
assert.equal(summary.verified, 1);
assert.equal(summary.waived, 1);
assert.equal(summary.issue, 1);
process.stdout.write("Financial & due diligence Phase 12 tests passed.\n");
