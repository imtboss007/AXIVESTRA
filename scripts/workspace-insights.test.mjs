import assert from "node:assert/strict";
import {
  buildContactRelationshipSnapshot,
  buildExecutionPulse,
  buildMonthlyFinancialPulse,
  buildTransactionTypeBreakdown,
  buildWorkspaceDistribution
} from "../src/lib/workspace-insights.mjs";

const financials = [
  { id: "f1", type: "Sale", amount: "100000", date: "2026-11-12", contactId: "c1" },
  { id: "f2", type: "Expense", amount: "25000", date: "2026-11-20", contactId: "c2" },
  { id: "f3", type: "Receipt", amount: "50000", date: "2026-12-02" },
  { id: "f4", type: "Unknown", amount: "7000", date: "2026-12-03" }
];
const monthly = buildMonthlyFinancialPulse(financials, "2026-12-11", 3);
assert.equal(monthly.length, 3);
assert.equal(monthly[1].inflow, 100000);
assert.equal(monthly[1].outflow, 25000);
assert.equal(monthly[1].net, 75000);
assert.equal(monthly[2].transactionCount, 2);
assert.equal(monthly[2].classifiedCount, 1);
const types = buildTransactionTypeBreakdown(financials);
assert.equal(types.find(row => row.type === "Unknown").category, "unclassified");
assert.equal(types.find(row => row.type === "Expense").amount, 25000);

const distribution = buildWorkspaceDistribution([
  { id: "p1", module: "Property Sale", value: "2 Cr" },
  { id: "p2", module: "Property Sale", value: "1 Cr" },
  { id: "p3", module: "Litigation", value: "0" }
]);
assert.equal(distribution[0].name, "Property Sale");
assert.equal(distribution[0].count, 2);
assert.equal(distribution[0].recordedValue, 30000000);

const execution = buildExecutionPulse([
  { id: "t1", date: "2026-12-10", done: false },
  { id: "t2", date: "2026-12-11", done: false },
  { id: "t3", date: "2026-12-15", done: false },
  { id: "t4", date: "", done: false },
  { id: "t5", date: "2026-12-01", done: true }
], "2026-12-11");
assert.deepEqual(execution, { open: 4, overdue: 1, dueToday: 1, upcoming: 1, unscheduled: 1, completed: 1 });

const contacts = [
  { id: "c1", name: "Alex", role: "Investor" },
  { id: "c2", name: "Blair", role: "Lawyer" },
  { id: "c3", name: "Casey", role: "Broker" }
];
const snapshot = buildContactRelationshipSnapshot(
  contacts,
  [
    { id: "p1", module: "Property Sale", primaryContactId: "c1", moduleData: { __contact_buyer: "c2", __linkedContactIds: "c1,c3" } },
    { id: "p2", module: "Litigation", contact: "Alex" }
  ],
  [{ id: "t1", date: "2026-12-11", done: false, followUpContactIds: ["c2"] }],
  financials
);
assert.equal(snapshot.connected, 3);
assert.equal(snapshot.unlinked, 0);
assert.equal(snapshot.topConnections[0].id, "c2");
assert.equal(snapshot.topConnections[0].linkedRecordCount, 3);
assert.equal(snapshot.explicitLinks, 6);
assert.equal(snapshot.roles.find(role => role.name === "Investor").count, 1);

console.log("AXIVESTRA workspace insight analytics tests passed.");
