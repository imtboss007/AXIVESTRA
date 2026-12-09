"use strict";
const assert = require("node:assert/strict");
(async () => {
  const { createWorkspaceBackup, parseWorkspaceBackup } = await import("../src/lib/workspace-backup.mjs");
  const make = id => ({ id, title: id });
  const collections = {
    properties: [make("p1")], contacts: [make("c1")], whatsappGroups: [make("g1")],
    tasks: [make("t1")], financials: [make("f1")], riskRecords: [make("r1")],
    approvalRequests: [make("a1")], auditEvents: [make("e1")],
    customModules: [{ id: "cm-1", name: "Vendor Intelligence", fields: [{ key: "contact", label: "Owner", type: "contact" }] }],
    capitalIntelligence: [make("ci-1")]
  };
  const created = createWorkspaceBackup(collections, "2026-12-09T00:00:00.000Z");
  assert.equal(created.format, "AXIVESTRA_WORKSPACE_BACKUP");
  assert.equal(created.schemaVersion, 3, "new backups use schema version 3");
  assert.deepEqual(parseWorkspaceBackup(created), collections, "version 3 round-trips every workspace collection");
  const v2Collections = Object.fromEntries(Object.entries(collections).filter(([key]) => key !== "capitalIntelligence"));
  const v2 = { format: "AXIVESTRA_WORKSPACE_BACKUP", schemaVersion: 2, exportedAt: created.exportedAt, collections: v2Collections };
  assert.deepEqual(parseWorkspaceBackup(v2), v2Collections, "version 2 backups remain importable");
  const v1Collections = Object.fromEntries(Object.entries(v2Collections).filter(([key]) => key !== "customModules"));
  const v1 = { format: "AXIVESTRA_WORKSPACE_BACKUP", schemaVersion: 1, exportedAt: created.exportedAt, collections: v1Collections };
  assert.deepEqual(parseWorkspaceBackup(v1), v1Collections, "version 1 backups remain importable");
  const legacy = { properties: [make("old-p")], contacts: [], tasks: [], financials: [] };
  const parsedLegacy = parseWorkspaceBackup(legacy);
  assert.deepEqual(parsedLegacy.properties, legacy.properties);
  assert.deepEqual(parsedLegacy.financials, []);
  assert.equal(Object.hasOwn(parsedLegacy, "whatsappGroups"), false);
  assert.throws(() => parseWorkspaceBackup("not an object"), /JSON object/);
  assert.throws(() => parseWorkspaceBackup({ properties: [], contacts: [] }), /missing 'tasks'/);
  assert.throws(() => parseWorkspaceBackup({ ...created, collections: { ...collections, auditEvents: null } }), /auditEvents.*array/);
  assert.throws(() => parseWorkspaceBackup({ ...created, collections: { ...collections, contacts: [{ name: "No id" }] } }), /invalid record/);
  assert.throws(() => parseWorkspaceBackup({ ...created, schemaVersion: 99 }), /not supported/);
  assert.throws(() => createWorkspaceBackup({ ...collections, tasks: "wrong" }), /tasks.*array/);
  console.log("AXIVESTRA workspace backup tests passed.");
})().catch(error => { console.error(error); process.exitCode = 1; });
