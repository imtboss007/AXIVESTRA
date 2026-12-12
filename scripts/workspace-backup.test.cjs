"use strict";

const assert = require("node:assert/strict");

(async () => {
  const { createWorkspaceBackup, parseWorkspaceBackup, mergeWorkspaceRecords, normalizeWorkspaceModuleRecords, groupWorkspaceRecordsByModule } = await import("../src/lib/workspace-backup.mjs");
  const make = id => ({ id, title: id });
  const collections = {
    properties: [make("p1")], contacts: [make("c1")], whatsappGroups: [make("g1")],
    tasks: [make("t1")], financials: [make("f1")], riskRecords: [make("r1")],
    approvalRequests: [make("a1")], auditEvents: [make("e1")],
    capitalIntelligence: [{ id: "ci-1", kind: "repository", title: "Verified source" }],
    documents: [{ id: "doc-1", name: "Sale deed", sizeBytes: 1024 }],
    preferences: { themeId: "minimal-premium", motionSpeed: 120, reducedMotion: false },
    customModules: [{ id: "cm-1", name: "Vendor Intelligence", fields: [{ key: "contact", label: "Owner", type: "contact" }] }]
  };

  const created = createWorkspaceBackup(collections, "2026-12-09T00:00:00.000Z");
  assert.equal(created.format, "AXIVESTRA_WORKSPACE_BACKUP");
  assert.equal(created.schemaVersion, 4, "new backups use schema version 4");
  assert.deepEqual(parseWorkspaceBackup(created), collections, "versioned backup round-trips every collection and UI preferences");
  const nativeLegacyModuleBackup = {
    ...created,
    collections: {
      ...created.collections,
      properties: [{ id: "native-legacy-home", title: "Imported native home loan", module: "Home Loan" }]
    }
  };
  assert.equal(
    parseWorkspaceBackup(nativeLegacyModuleBackup).properties[0].module,
    "Housing Loan",
    "native schema-v4 imports normalize legacy workspace labels before returning records"
  );

  const v2Collections = Object.fromEntries(Object.entries(collections).filter(([key]) => !["capitalIntelligence", "documents", "preferences"].includes(key)));
  const v2Backup = { format: "AXIVESTRA_WORKSPACE_BACKUP", schemaVersion: 2, exportedAt: created.exportedAt, collections: v2Collections };
  assert.deepEqual(parseWorkspaceBackup(v2Backup), v2Collections, "version 2 backups remain importable");

  const v1Collections = Object.fromEntries(Object.entries(collections).filter(([key]) => !["customModules", "capitalIntelligence", "documents", "preferences"].includes(key)));
  const v1Backup = { format: "AXIVESTRA_WORKSPACE_BACKUP", schemaVersion: 1, exportedAt: created.exportedAt, collections: v1Collections };
  assert.deepEqual(parseWorkspaceBackup(v1Backup), v1Collections, "version 1 backups remain importable");

  const v3Collections = Object.fromEntries(Object.entries(collections).filter(([key]) => !["documents", "preferences"].includes(key)));
  const v3Backup = { format: "AXIVESTRA_WORKSPACE_BACKUP", schemaVersion: 3, exportedAt: created.exportedAt, collections: v3Collections };
  assert.deepEqual(parseWorkspaceBackup(v3Backup), v3Collections, "version 3 backups remain importable");

  const currentRecords = [{
    id: "merge-1",
    title: "Original property",
    module: "Property Sale",
    location: "Bengaluru",
    createdAt: "2025-01-01T00:00:00.000Z",
    status: "Under review",
    moduleData: { survey: "123/4", existingCustom: "retain", __primaryContactIds: "contact-1" }
  }];
  const incomingRecords = [
    { id: "merge-1", title: "Updated property", module: "Unassigned", location: "", createdAt: "2026-12-09T00:00:00.000Z",
      status: "Approved", moduleData: { survey: "", newCustom: "added" } },
    { id: "merge-2", title: "New imported property", module: "Startup", moduleData: { stage: "Seed" } }
  ];
  const mergedRecords = mergeWorkspaceRecords(currentRecords, incomingRecords);
  assert.equal(mergedRecords.length, 2, "record merge appends new IDs without deleting unrelated records");
  assert.equal(mergedRecords[0].title, "Updated property", "populated incoming fields update matching IDs");
  assert.equal(mergedRecords[0].module, "Property Sale", "default Unassigned module does not erase existing module identity");
  assert.equal(mergedRecords[0].location, "Bengaluru", "blank legacy fields do not erase existing values");
  assert.equal(mergedRecords[0].createdAt, "2025-01-01T00:00:00.000Z", "existing creation dates are stable");
  assert.equal(mergedRecords[0].status, "Approved", "populated values update existing fields");
  assert.deepEqual(mergedRecords[0].moduleData, {
    survey: "123/4", existingCustom: "retain", __primaryContactIds: "contact-1", newCustom: "added"
  }, "custom module fields and relationship IDs are preserved and partial fields are merged");
  assert.equal(mergedRecords[1].id, "merge-2", "new imported IDs are appended");
  assert.throws(() => mergeWorkspaceRecords([], [null]), /rows must be objects/);

  const legacy = { properties: [make("old-p")], contacts: [], tasks: [], financials: [] };
  const parsedLegacy = parseWorkspaceBackup(legacy);
  assert.equal(parsedLegacy.properties[0].id, "old-p", "legacy flat exports preserve record IDs");
  assert.equal(parsedLegacy.properties[0].title, "old-p", "legacy flat exports normalize a display title");
  assert.equal(parsedLegacy.properties[0].module, "Unassigned", "legacy rows without module identity remain visible in All Properties");
  assert.deepEqual(parsedLegacy.financials, [], "present optional legacy arrays remain readable");
  assert.equal(Object.hasOwn(parsedLegacy, "whatsappGroups"), false, "missing optional legacy arrays stay omitted");

  const wrapped = parseWorkspaceBackup({ app: "third-party-export", data: {
    propertyRecords: [{ _id: "wrap-1", moduleName: "Startup", title: "Wrapped startup" }],
    people: [{ uuid: "person-1", name: "Owner" }],
    transactions: [{ id: "txn-1", amount: 5000 }]
  } });
  assert.equal(wrapped.properties[0].id, "wrap-1", "wrapped legacy IDs are normalized");
  assert.equal(wrapped.properties[0].module, "Startup", "module identity is preserved from moduleName");
  assert.equal(wrapped.contacts[0].id, "person-1", "contact aliases are imported");
  assert.equal(wrapped.financials[0].id, "txn-1", "transaction aliases are imported");
  assert.equal(Object.hasOwn(wrapped, "tasks"), false, "omitted wrapped collections stay omitted");

  const wrappedDocs = parseWorkspaceBackup({ data: {
    documentIndex: [{ _id: "doc-legacy", file_name: "Deed.pdf", property_name: "Factory land", size_bytes: 2048 }],
    uiPreferences: { themeId: "swiss-editorial" }
  } });
  assert.equal(wrappedDocs.documents[0].id, "doc-legacy", "legacy document aliases normalize IDs");
  assert.equal(wrappedDocs.documents[0].name, "Deed.pdf", "legacy document filenames normalize");
  assert.equal(wrappedDocs.preferences.themeId, "swiss-editorial", "legacy preferences are imported");

  const mappedModules = parseWorkspaceBackup({ properties: [
    { id: "loan-a", moduleName: "Home Loan", title: "Apartment mortgage" },
    { id: "land-a", workspace: "Agri Land", propertyName: "Farm parcel" },
    { id: "jda-a", module: "Joint Development Agreement", title: "Development project" },
    { id: "lap-a", recordType: "LAP", title: "Secured loan" },
    { id: "unknown-a", module: "Special Investments Desk", title: "Other workflow" }
  ] });
  assert.deepEqual(mappedModules.properties.map(row => row.module), [
    "Housing Loan", "Agricultural Land", "JV / JDA / JD", "Property Loans", "Special Investments Desk"
  ], "legacy module labels map to exact workspace names while unknown names are preserved");

  const grouped = parseWorkspaceBackup({ modules: {
    "Property Sale": [{ id: "sale-1", title: "Land sale" }],
    "Litigation": { records: [{ id: "case-1", title: "Title suit" }] }
  } });
  assert.deepEqual(grouped.properties.map(row => row.module), ["Property Sale", "Litigation"], "module-grouped JSON becomes workspace records");

  const savedLegacyRows = [
    { id: "stored-home", module: "Home Loan" },
    { id: "stored-agri", module: "Agri Land" },
    { id: "stored-jda", module: "Joint Development Agreement" },
    { id: "stored-legal", module: "Court Case" },
    { id: "stored-fund", module: "Portfolio Management" },
    { id: "stored-custom", module: "Special Investments Desk" }
  ];
  const normalizedSavedRows = normalizeWorkspaceModuleRecords(savedLegacyRows);
  assert.deepEqual(normalizedSavedRows.map(row => row.module), [
    "Housing Loan", "Agricultural Land", "JV / JDA / JD", "Litigation",
    "Fund & Portfolio Management", "Special Investments Desk"
  ], "legacy local/cloud labels normalize to current workspace names while custom names remain intact");
  assert.equal(savedLegacyRows[0].module, "Home Loan", "normalization does not mutate persisted input rows");
  const byModule = groupWorkspaceRecordsByModule(normalizedSavedRows);
  assert.equal(byModule.get("Housing Loan").length, 1, "legacy labels are indexed under the canonical workspace");
  assert.equal(byModule.get("Special Investments Desk").length, 1, "unknown custom workspaces keep their exact names");

  const generic = parseWorkspaceBackup({ records: [{ title: "No source ID", module: "Equity" }] });
  assert.equal(generic.properties[0].module, "Equity", "generic records keep module identity");
  assert.ok(generic.properties[0].id, "generic rows without an ID receive an import ID");

  assert.throws(() => parseWorkspaceBackup("not an object"), /JSON object/);
  assert.throws(() => parseWorkspaceBackup({ ...created, collections: { ...collections, auditEvents: null } }), /auditEvents.*array/);
  assert.throws(() => parseWorkspaceBackup({ ...created, collections: { ...collections, contacts: [{ name: "No id" }] } }), /invalid record/);
  assert.throws(() => parseWorkspaceBackup({ ...created, schemaVersion: 99 }), /not supported/);
  assert.throws(() => createWorkspaceBackup({ ...collections, tasks: "wrong" }), /tasks.*array/);
  assert.throws(() => parseWorkspaceBackup({ data: { unrelated: [{ id: "x" }] } }), /No AXIVESTRA workspace/);

  const fs = require("node:fs");
  const appSource = fs.readFileSync("src/App.tsx", "utf8");
  assert.ok(appSource.includes('normalizeWorkspaceModuleRecords(load("estateflow.properties", []))'), "saved local records are normalized at startup");
  assert.ok(appSource.includes("normalizeWorkspaceModuleRecords(synced.properties as PropertyRecord[])"), "cloud sync normalizes module labels before records enter state");
  assert.ok(appSource.includes("normalizeWorkspaceModuleRecords((snapshot.properties || []) as PropertyRecord[])"), "PC/device sync normalizes module labels before records enter state");
  assert.ok(appSource.includes("groupWorkspaceRecordsByModule(properties)"), "the live module index is derived from current saved records");
  assert.ok(appSource.includes("const moduleRecords = moduleRecordsFor(module.name)"), "workspace explorer and Excel export use the indexed records");
  assert.ok(appSource.includes("count: moduleRecordCount(item.name)"), "module counters use the shared index");
  console.log("AXIVESTRA workspace backup tests passed.");
})().catch(error => { console.error(error); process.exitCode = 1; });
