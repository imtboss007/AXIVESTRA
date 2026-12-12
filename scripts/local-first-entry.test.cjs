"use strict";

const fs = require("node:fs");
const path = require("node:path");
const assert = require("node:assert/strict");
const root = path.resolve(__dirname, "..");
const read = file => fs.readFileSync(path.join(root, file), "utf8");

const gate = read("src/AuthGate.tsx");
const app = read("src/App.tsx");
const checks = [
  ["local workspace choice is available before login", /Continue locally without login/.test(gate)],
  ["local workspace choice is also available for signed-in users", /Use this device locally/.test(gate)],
  ["local mode persists across app restarts", /axivestra\.workspaceMode[\s\S]{0,100}local/.test(gate)],
  ["entering local mode clears only active cloud scope selectors", /const enterLocalMode = \(\) => \{[\s\S]{0,500}removeItem\("axivestra\.activeCompanyId"\)[\s\S]{0,200}removeItem\("axivestra\.activePersonalUserId"\)[\s\S]{0,120}setItem\("axivestra\.workspaceMode", "local"\)/.test(gate)],
  ["local mode does not require sign-out or destroy the account session", /if \(localMode\) return <App onSwitchCompany=\{switchToCloudMode\} \/>/.test(gate)],
  ["local mode can return to cloud login from Settings", /Sign in \/ switch to cloud mode/.test(app)],
  ["workspace export uses a versioned envelope", /createWorkspaceBackup\([\s\S]{0,350}properties, contacts, whatsappGroups: savedWhatsAppGroups, tasks/.test(app)],
  ["workspace import validates, previews, synchronously persists and merges before applying state", (() => { const parsed = app.indexOf("const collections = parseWorkspaceBackup(parsed)"); const confirm = app.indexOf("window.confirm(", parsed); const merge = app.indexOf("const mergeAndPersist = <T extends { id: string },>", confirm); const save = app.indexOf("saveLocal(key, merged)", merge); const properties = app.indexOf('setProperties(mergeAndPersist("estateflow.properties"', merge); return parsed >= 0 && confirm > parsed && merge > confirm && save > merge && properties > save; })()],
  ["mobile file picker is attached to document before click", (() => { const appended = app.indexOf("document.body.appendChild(input)"); const clicked = appended < 0 ? -1 : app.indexOf("input.click()", appended); return appended >= 0 && clicked > appended; })()],
  ["older mobile WebViews have a FileReader fallback", /async function readBrowserFileText[\s\S]{0,500}new FileReader\(\)/.test(app)],
  ["download URL is revoked after a delay", /window\.setTimeout\(\(\) => URL\.revokeObjectURL\(url\), 60000\)/.test(app)],
  ["document-file backup remains explicitly separate", /Original document files are backed up separately from Documents/.test(app)]
];

let failures = 0;
for (const [label, ok] of checks) {
  process.stdout.write((ok ? "PASS " : "FAIL ") + label + "\n");
  if (!ok) failures++;
}
if (failures) {
  process.stderr.write(failures + " local-first regression checks failed.\n");
  process.exitCode = 1;
} else {
  process.stdout.write(checks.length + " local-first regression checks passed.\n");
}
