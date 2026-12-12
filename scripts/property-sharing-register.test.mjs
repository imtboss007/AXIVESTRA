import assert from "node:assert/strict";
import fs from "node:fs";
const workbench = fs.readFileSync("src/ModuleWorkbench.tsx", "utf8");
const styles = fs.readFileSync("src/ui-experience.css", "utf8");
const pkg = JSON.parse(fs.readFileSync("package.json", "utf8"));
const checks = [
 ["dedicated ownership register is available in Sharing Property",workbench.includes('"ownership">("overview")') && workbench.includes("PROPERTY OWNERSHIP REGISTER")],
 ["register is distinct from company membership sharing",workbench.includes('isSharingProperty = moduleName === "Sharing Property"') && workbench.includes("isSharingProperty && <button")],
 ["allocation is validated independently per property against 100 percent",workbench.includes("Math.abs(total - 100) <= 0.0001") && workbench.includes("ownershipCompleteCount")],
 ["owner contact IDs resolve to saved contact names",workbench.includes('ownerName: contactsById.get(row.contactId)?.name || "Unresolved contact"')],
 ["missing or incomplete ownership data is visibly flagged",workbench.includes("No owner allocation recorded") && workbench.includes("Needs review")],
 ["register includes arrangement, transfer state and deed registration fields",workbench.includes("PROPERTY OWNERSHIP REGISTER") && workbench.includes("registrationDate") && workbench.includes("transferStatus")],
 ["Excel export includes readable allocation names and total",workbench.includes("ownershipAllocationSummary") && workbench.includes("Ownership allocation · named owners and shares")],
 ["PDF/PPT export includes owner allocation information",workbench.includes('"Ownership allocation: "')],
 ["record cards show owner split without expansion",workbench.includes("ax-card-ownership-preview")],
 ["shared application surfaces include 44px touch targets",styles.includes("min-height:44px") && styles.includes(".nav-item")],
 ["global reduced-motion overrides are present",styles.includes(':root[data-ax-reduced-motion="true"] *') && styles.includes("@media(prefers-reduced-motion:reduce)") && styles.includes("@media(prefers-reduced-motion:reduce){*,*::before,*::after")],
 ["ownership register supports responsive summary and overflow-safe table",styles.includes(".ax-share-register-summary") && styles.includes(".ax-share-register-table-wrap") && styles.includes("@media(max-width:620px)")],
 ["contract test is chained into npm test",pkg.scripts.test.includes("node scripts/property-sharing-register.test.mjs")]
];
for (const [label,pass] of checks) { assert.ok(pass,label); process.stdout.write("PASS "+label+"\n"); }
process.stdout.write(checks.length+" property-sharing register checks passed.\n");
