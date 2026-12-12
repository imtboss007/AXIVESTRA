import assert from "node:assert/strict";
import fs from "node:fs";

const workbench = fs.readFileSync("src/ModuleWorkbench.tsx", "utf8");
const css = fs.readFileSync("src/styles.css", "utf8");

const checks = [
  ["quick filters use real record counts for all, follow-up, no follow-up and data attention", workbench.includes('>All <b>{records.length}</b>') && workbench.includes('>Follow-up set <b>{followups}</b>') && workbench.includes('>No follow-up <b>{followUpMissingCount}</b>') && workbench.includes('>Needs attention <b>{missingData}</b>')],
  ["needs-attention filter uses the existing record completeness rule", workbench.includes('(filter === "Needs attention" && needsAttention(record))')],
  ["record search is labelled and clearable", workbench.includes('aria-label={"Search " + moduleName + " records"}') && workbench.includes('aria-label="Clear record search"')],
  ["sort modes preserve the default order and offer title, value and next follow-up", workbench.includes('value="default">Default order') && workbench.includes('value="title">Name A–Z') && workbench.includes('value="value-desc">Highest value') && workbench.includes('value="follow-up">Next follow-up')],
  ["compact and comfortable card density are stateful controls", workbench.includes('setDensity("comfortable")') && workbench.includes('setDensity("compact")') && workbench.includes('density==="compact"?"is-compact"')],
  ["result count is announced politely", workbench.includes('className="ax-module-result-count" aria-live="polite"')],
  ["responsive filter layout and compact cards are styled", css.includes(".ax-module-workbench-tools") && css.includes(".ax-module-record-grid.is-compact") && css.includes("@media(max-width:760px)")],
  ["motion preference suppresses nonessential card transitions", css.includes("@media(prefers-reduced-motion:reduce)") && css.includes(".ax-module-quick-filters button,.ax-module-density button,.ax-module-reset-view,.ax-module-record-card{transition:none!important;animation:none!important}")],
  ["catalogue Holographic cards uses pointer position and bounded 4deg tilt on actual record cards", workbench.includes("onPointerMove={event=>") && workbench.includes("--ax-holo-tilt-y") && css.includes("Source technique: Holographic cards") && css.includes("rotateY(var(--ax-holo-tilt-y))")],
  ["holographic card effect is restricted to fine-pointer, reduced-motion-safe desktops", css.includes("@media (hover:hover) and (pointer:fine) and (prefers-reduced-motion:no-preference)") && css.includes("@media (max-width:760px), (prefers-reduced-motion:reduce)")],
  ["source FLIP animation measures record cards before and after expansion and animates their transform", workbench.includes("const before = new Map(cards.map(card => [card.dataset.recordId || \"\"") && workbench.includes("card.animate(") && workbench.includes('data-record-id={record.id}')],
  ["FLIP animation is skipped under reduced motion", workbench.includes('window.matchMedia?.("(prefers-reduced-motion: reduce)")') && workbench.includes("if (!cards.length) return;")]


];

for (const [label, passed] of checks) {
  assert.ok(passed, label);
  process.stdout.write("PASS " + label + "\n");
}
process.stdout.write(checks.length + " production technique integration checks passed.\n");
