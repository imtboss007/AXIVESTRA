import assert from "node:assert/strict";
import {
 validateVCFundProfile, validateVCCommitment, validateVCCapitalCall,
 validateVCCallPayment, validateVCDistribution, validateVCFundNAV,
 getVCCommitmentAvailability, summarizeVCFund, summarizeVCOperations
} from "../src/lib/vc-operations.mjs";
import { parseCapitalImport } from "../src/lib/capital-intelligence.mjs";

const fund = { id: "fund-1", kind: "entity", entityType: "fund", name: "AXI Fund I" };
const gp = { id: "gp-1", kind: "entity", entityType: "company", name: "AXI GP Pvt Ltd" };
const invalidGp = { id: "gp-invalid", kind: "entity", entityType: "startup", name: "Not a GP" };
const lp1 = { id: "lp-1", kind: "entity", entityType: "investor", name: "LP One" };
const lp2 = { id: "lp-2", kind: "entity", entityType: "person", name: "LP Two" };
const records = [fund, gp, invalidGp, lp1, lp2];

const profile = {
  id: "profile-1", kind: "vc_fund_profile", fundEntityId: "fund-1", gpEntityId: "gp-1",
  targetSize: 100000000, currency: "INR", vintageYear: 2026, status: "investing",
  firstCloseDate: "2026-01-01", investmentPeriodEnd: "2030-01-01", termEnd: "2036-01-01",
  evidenceRef: "fund-memo:1"
};
assert.deepEqual(validateVCFundProfile(profile, records), []);
assert.ok(validateVCFundProfile({ ...profile, gpEntityId: "fund-1" }, records).some(issue => issue.includes("separate entities")));
assert.ok(validateVCFundProfile({ ...profile, gpEntityId: "gp-invalid" }, records).some(issue => issue.includes("general partner")));
assert.ok(validateVCFundProfile({ ...profile, currency: "IN" }, records).some(issue => issue.includes("three-letter")));
assert.ok(validateVCFundProfile({ ...profile, termEnd: "2029-01-01" }, records).some(issue => issue.includes("cannot precede")));

const data = [...records, profile];
const commitment = {
  id: "commit-1", kind: "vc_lp_commitment", fundEntityId: "fund-1", lpEntityId: "lp-1",
  commitmentAmount: 50000000, currency: "INR", commitmentDate: "2026-02-01",
  status: "committed", evidenceRef: "subscription:1"
};
assert.deepEqual(validateVCCommitment(commitment, data), []);
assert.ok(validateVCCommitment({ ...commitment, currency: "USD" }, data).some(issue => issue.includes("match the fund currency")));
assert.ok(validateVCCommitment({ ...commitment, evidenceRef: "" }, data).some(issue => issue.includes("requires an agreement")));
const withCommitment = [...data, commitment];

const call = {
  id: "call-1", kind: "vc_capital_call", fundEntityId: "fund-1", commitmentId: "commit-1",
  lpEntityId: "lp-1", callReference: "CALL-2026-01", callAmount: 20000000, currency: "INR",
  issuedAt: "2026-03-01", dueDate: "2026-03-30", status: "issued", evidenceRef: "notice:1"
};
assert.deepEqual(validateVCCapitalCall(call, withCommitment), []);
assert.ok(validateVCCapitalCall({ ...call, callAmount: 60000000 }, withCommitment).some(issue => issue.includes("remaining uncalled")));
assert.ok(validateVCCapitalCall({ ...call, dueDate: "2026-02-01" }, withCommitment).some(issue => issue.includes("cannot precede")));
assert.ok(validateVCCapitalCall({ ...call, id: "call-2", callReference: "call-2026-01" }, [...withCommitment, call]).some(issue => issue.includes("already exists")));
const withCall = [...withCommitment, call];

const payment = {
  id: "payment-1", kind: "vc_capital_call_payment", capitalCallId: "call-1",
  fundEntityId: "fund-1", lpEntityId: "lp-1", paymentAmount: 12000000,
  currency: "INR", paidAt: "2026-03-20", evidenceRef: "bank:1"
};
assert.deepEqual(validateVCCallPayment(payment, withCall), []);
assert.ok(validateVCCallPayment({ ...payment, id: "payment-2", paymentAmount: 9000000 }, [...withCall, payment]).some(issue => issue.includes("cannot exceed")));
assert.ok(validateVCCallPayment({ ...payment, paidAt: "2026-02-20" }, withCall).some(issue => issue.includes("cannot precede")));
const withPayment = [...withCall, payment];
assert.equal(getVCCommitmentAvailability(withPayment, "commit-1").uncalledAmount, 30000000);
assert.equal(getVCCommitmentAvailability(withPayment, "commit-1").outstandingCallAmount, 8000000);

const distribution = {
  id: "dist-1", kind: "vc_lp_distribution", fundEntityId: "fund-1",
  commitmentId: "commit-1", lpEntityId: "lp-1", distributionAmount: 3000000,
  currency: "INR", distributedAt: "2026-04-01", distributionType: "return_of_capital",
  status: "paid", evidenceRef: "bank:dist"
};
assert.deepEqual(validateVCDistribution(distribution, withPayment), []);
assert.ok(validateVCDistribution({ ...distribution, evidenceRef: "" }, withPayment).some(issue => issue.includes("requires payment or bank evidence")));

const nav = {
  id: "nav-1", kind: "vc_fund_nav", fundEntityId: "fund-1", navAmount: 18000000,
  currency: "INR", valuationDate: "2026-06-30", valuationBasis: "manager_reported",
  evidenceRef: "nav-report:1"
};
assert.deepEqual(validateVCFundNAV(nav, withPayment), []);
assert.ok(validateVCFundNAV({ ...nav, currency: "USD" }, withPayment).some(issue => issue.includes("match the fund currency")));

const all = [...withPayment, distribution, nav];
const summary = summarizeVCFund(all, "fund-1");
assert.equal(summary.committedCapital, 50000000);
assert.equal(summary.calledCapital, 20000000);
assert.equal(summary.paidInCapital, 12000000);
assert.equal(summary.uncalledCommitment, 30000000);
assert.equal(summary.outstandingCalls, 8000000);
assert.equal(summary.paidDistributions, 3000000);
assert.equal(summary.dpi, 0.25);
assert.equal(summary.rvpi, 1.5);
assert.equal(summary.tvpi, 1.75);
assert.equal(summarizeVCOperations(all).fundCount, 1);
assert.equal(summarizeVCFund([...all, { ...nav, id: "nav-fx", currency: "USD", valuationDate: "2026-07-01" }], "fund-1").currencyMismatchCount, 1);

const imported = parseCapitalImport({ version: 1, records: [
  { id: "fp", kind: "vc_fund_profile" }, { id: "lp", kind: "vc_lp_commitment" },
  { id: "cc", kind: "vc_capital_call" }, { id: "payment", kind: "vc_capital_call_payment" },
  { id: "dist", kind: "vc_lp_distribution" }, { id: "nav", kind: "vc_fund_nav" }
] });
assert.equal(imported.length, 6);
process.stdout.write("LP/GP & VC Operations Phase 15 tests passed.\n");
