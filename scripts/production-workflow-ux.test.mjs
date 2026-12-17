import assert from "node:assert/strict";
import fs from "node:fs";
import { normalizeSearchText, matchesSearchText } from "../src/lib/normalize-search.mjs";

const app = fs.readFileSync("src/App.tsx", "utf8");
const moduleWorkbench = fs.readFileSync("src/ModuleWorkbench.tsx", "utf8");
const css = fs.readFileSync("src/styles.css", "utf8");

assert.equal(normalizeSearchText("  CAFÉ   Office  "), "cafe office");
assert.equal(matchesSearchText("Café Office, Bengaluru", "  cafe  "), true);
assert.equal(matchesSearchText("Warehouse North", "cafe"), false);

assert.ok(app.includes('import { normalizeSearchText } from "./lib/normalize-search.mjs";'));
assert.ok(app.includes("const normalizedSearch = normalizeSearchText(search);"));
assert.ok(app.includes("normalizeSearchText(searchableText).includes(normalizedSearch)"), "Global record search must normalize actual saved record text.");
assert.ok(app.includes("normalizeSearchText(text).includes(normalizedSearch)"), "Contact search must normalize actual saved contact text.");

assert.ok(app.includes('load<unknown>("estateflow.recentSections", [])'), "Recent destinations must restore from the active workspace storage scope.");
assert.ok(app.includes('saveLocal("estateflow.recentSections", recentSections)'), "Recent destinations must persist.");
assert.ok(app.includes('className="ax-recent-workspaces"'), "Recently viewed must render on the real dashboard.");
assert.ok(app.includes('data-testid={"recent-workspace-" + name}'), "Recent destinations must open a real workspace route.");

assert.ok(app.includes("const frequency = new Map<string, number>()"), "Location suggestions must derive from saved workspace values.");
assert.ok(app.includes("for (const record of properties)"), "Location suggestions must inspect actual records.");
assert.ok(app.includes("normalizeSearchText(location).includes(normalizedLocationQuery)"), "Location suggestions must use forgiving matching.");
assert.ok(app.includes("aria-label=\"Locations already saved in this workspace\""), "Location suggestions must disclose their source.");
assert.ok(app.includes('className="ax-property-live-preview"'), "The property record wizard must show its real live preview.");
assert.ok(app.includes("{form.title.trim() || \"Untitled record\"}"), "The live preview must use current form state.");
assert.ok(app.includes("formatIndianCompactAmount(parseIndianAmount(form.value)!)"), "The live preview must use the current entered INR amount.");
assert.ok(app.includes("date:initial?.date ?? defaultValues?.date ?? localDateInputValue()"), "New tasks must default to the user's local calendar date.");
assert.ok(app.includes('date:initial?.date ?? localDateInputValue()'), "New financial entries must default to the user's local calendar date.");

assert.ok(moduleWorkbench.includes('import { normalizeSearchText } from "./lib/normalize-search.mjs";'));
assert.ok(moduleWorkbench.includes("normalizeSearchText(query)"), "Module register search must use the shared normalizer.");

assert.ok(css.includes(".ax-recent-workspaces__list"), "Production recent-workspace controls must be styled.");
assert.ok(css.includes(".ax-location-field__options"), "Saved location suggestions must be styled.");
assert.ok(css.includes(".ax-property-live-preview"), "Live record preview must be styled.");
assert.ok(css.includes(".ax-property-wizard-actions{position:sticky"), "The real five-step record form must retain its sticky action bar.");
assert.ok(css.includes("@media(max-width:760px){\n  .ax-modern-shell .ax-recent-workspaces"), "Recent workspace navigation must adapt to mobile.");

process.stdout.write("Production workflow UX integration checks passed.\\n");
