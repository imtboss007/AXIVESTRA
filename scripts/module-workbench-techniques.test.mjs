import assert from "node:assert/strict";
import fs from "node:fs";

const workbench = fs.readFileSync("src/ModuleWorkbench.tsx", "utf8");
const {normalizeSearchText,matchesSearchText}=await import("../src/lib/normalize-search.mjs");
const css = fs.readFileSync("src/styles.css", "utf8");

const checks = [
  ["quick filters use real record counts for all, follow-up, no follow-up and data attention", workbench.includes('>All <b>{records.length}</b>') && workbench.includes('>Follow-up set <b>{followups}</b>') && workbench.includes('>No follow-up <b>{followUpMissingCount}</b>') && workbench.includes('>Needs attention <b>{missingData}</b>')],
  ["needs-attention filter uses the existing record completeness rule", workbench.includes('(filter === "Needs attention" && needsAttention(record))')],
  ["record search is labelled, clearable, case-insensitive and accent-insensitive", workbench.includes('aria-label={"Search " + moduleName + " records"}') && workbench.includes('aria-label="Clear record search"') && workbench.includes("normalizeSearchText(query)") && workbench.includes("normalizeSearchText([record.title")],
  ["sort modes preserve the default order and offer title, value and next follow-up", workbench.includes('value="default">Default order') && workbench.includes('value="title">Name A–Z') && workbench.includes('value="value-desc">Highest value') && workbench.includes('value="follow-up">Next follow-up')],
  ["compact and comfortable card density are stateful controls", workbench.includes('setDensity("comfortable")') && workbench.includes('setDensity("compact")') && workbench.includes('density==="compact"?"is-compact"')],
  ["result count is announced politely", workbench.includes('className="ax-module-result-count" aria-live="polite"')],
  ["responsive filter layout and compact cards are styled", css.includes(".ax-module-workbench-tools") && css.includes(".ax-module-record-grid.is-compact") && css.includes("@media(max-width:760px)")],
  ["motion preference suppresses nonessential card transitions", css.includes("@media(prefers-reduced-motion:reduce)") && css.includes(".ax-module-quick-filters button,.ax-module-density button,.ax-module-reset-view,.ax-module-record-card{transition:none!important;animation:none!important}")],
  ["operational records use a data-first register instead of holographic tilt cards", workbench.includes("ax-module-record-register") && workbench.includes("ax-module-record-row") && !workbench.includes("onPointerMove={event=>") && css.includes(".ax-module-record-register .ax-module-record-row") && css.includes("grid-template-areas:")],
  ["record rows suppress decorative lift, tilt and shadow treatment", css.includes(".ax-modern-shell .ax-module-record-register .ax-module-record-row:hover") && css.includes("transform:none") && css.includes("box-shadow:none")],
  ["empty workspace prompt is a compact task prompt rather than a raised decorative card", css.includes(".ax-modern-shell .ax-module-empty{") && css.includes('grid-template-areas:"title action" "copy action"') && css.includes(".ax-module-empty .ax-empty-orbit{display:none}")],
  ["module KPIs are a divided data strip rather than repeated gradient tiles", css.includes(".ax-modern-shell .ax-module-kpis{") && css.includes("border-top:1px solid var(--ax-ui-border") && css.includes(".ax-modern-shell .ax-module-kpi:after{display:none}") && css.includes("background:transparent")],
  ["module workbench headers use a flat editorial layout without gradient hero panels", css.includes(".ax-modern-shell .ax-module-workbench>.ax-module-hero{") && css.includes("background:transparent") && css.includes(".ax-module-hero-grid,") && css.includes("display:none!important")],
  ["Sharing Property cards are presented as a flat ownership register", css.includes(".ax-modern-shell .ax-sharing-property-grid{display:flex;flex-direction:column;gap:0}") && css.includes(".ax-modern-shell .ax-sharing-property-card{") && css.includes("border-radius:0") && css.includes("box-shadow:none")],
  ["portfolio analytics is visibly placed on the dashboard", fs.readFileSync("src/App.tsx", "utf8").includes('className="ax-dashboard-portfolio"') && fs.readFileSync("src/App.tsx", "utf8").includes("<PortfolioAnalytics")],
  ["dashboard headline metrics use a divided strip rather than repeated raised tiles", css.includes(".ax-modern-shell .institutional-stats .stat-card{") && css.includes(".institutional-stats{") && css.includes("border-right:1px solid var(--ax-ui-border") && css.includes("box-shadow:none")],
  ["operating pulse panels are separated by rules rather than identical card shells", css.includes(".ax-modern-shell .ax-insight-card{") && css.includes("border-right:1px solid var(--ax-ui-border") && css.includes("background:transparent")],
  ["dashboard quick actions are flat, touch-sized links", css.includes(".ax-modern-shell .ax-dashboard-shortcuts button{") && css.includes("border-radius:0") && css.includes("min-height:44px")],
  ["control and approval metrics use unboxed action rows", css.includes(".ax-modern-shell .control-metric{") && css.includes("background:transparent") && css.includes("border-radius:0")],
  ["source FLIP animation measures record cards before and after expansion and animates their transform", workbench.includes("const before = new Map(cards.map(card => [card.dataset.recordId || \"\"") && workbench.includes("card.animate(") && workbench.includes('data-record-id={record.id}')],
  ["FLIP animation is skipped under reduced motion", workbench.includes('window.matchMedia?.("(prefers-reduced-motion: reduce)")') && workbench.includes("if (!cards.length) return;")]


];

assert.equal(normalizeSearchText("  CAFÉ   Central "), "cafe central", "Search normalizes accents, case and repeated whitespace.");
assert.equal(matchesSearchText("Bengaluru, Karnataka", "beng"), true, "Partial location matching remains available.");
assert.equal(matchesSearchText("Mysuru", "MYS"), true, "Search is case-insensitive.");
assert.equal(matchesSearchText("Café Central", "cafe"), true, "Search is accent-insensitive.");
assert.equal(matchesSearchText("Property register", "   "), true, "An empty query does not filter out records.");

for (const [label, passed] of checks) {
  assert.ok(passed, label);
  process.stdout.write("PASS " + label + "\n");
}
process.stdout.write(checks.length + " production technique integration checks passed.\n");
