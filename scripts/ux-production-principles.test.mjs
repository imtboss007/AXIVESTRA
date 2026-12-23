import assert from "node:assert/strict";
import fs from "node:fs";

const app = fs.readFileSync("src/App.tsx", "utf8");
const sharing = fs.readFileSync("src/SharingCenter.tsx", "utf8");
const css = fs.readFileSync("src/ui-experience.css", "utf8");
const packageJson = JSON.parse(fs.readFileSync("package.json", "utf8"));

const checks = [
  ["dashboard counts use real numeric data and requestAnimationFrame", app.includes("function Stat(") && app.includes("window.requestAnimationFrame(tick)") && app.includes("new Intl.NumberFormat(\"en-IN\")")],
  ["rolling counter writes through an element ref, not per-frame React state", app.includes("valueRef.current") && app.includes("element.textContent = format(next)")],
  ["rolling counter respects OS reduced motion", app.includes('window.matchMedia("(prefers-reduced-motion: reduce)")')],
  ["workspace navigation uses native View Transitions with direct fallback", app.includes("startViewTransition(applyNavigation)") && app.includes("if (prefersReducedMotion || !transitionDocument.startViewTransition)")],
  ["key interactions capture their pointer origin", app.includes("onPointerDownCapture={event =>") && app.includes("--ax-origin-x") && app.includes("--ax-origin-y")],
  ["app notices are accessible polite live regions", app.includes('className="notice" role="status" aria-live="polite"')],
  ["company member skeleton is tied to the real loading flag", sharing.includes("{loading ? <div className=\"ax-sharing-skeleton\"") && sharing.includes("Loading company members")],
  ["module record cards use a bounded stagger", css.includes(".ax-module-record-card:nth-child(8){animation-delay:168ms}")],
  ["horizontal collections retain native touch momentum and snapping", css.includes("scroll-snap-type:x proximity") && css.includes("overscroll-behavior-x:contain") && css.includes("-webkit-overflow-scrolling:touch")],
  ["key app controls meet the 44px touch target baseline", css.includes(".ax-modern-shell .ax-action-primary") && css.includes("min-height:44px")],
  ["origin highlight and press feedback are defined for key controls", css.includes(".ax-modern-shell .nav-item:active::after") && css.includes("scale(.985)")],
  ["global blanket motion kill has been removed", !css.includes(':root[data-ax-reduced-motion="true"] *,:root[data-ax-reduced-motion="true"] *::before')],
  ["theme tokens cascade to the shell, workbench, forms and sharing surfaces", css.includes(":root[data-ax-theme] .ax-modern-shell") && css.includes(".ax-modern-shell .module-record-form input") && css.includes(".ax-modern-shell .ax-sharing-center .sharing-card")],
  ["native workspace view transition styles include reduced-motion behavior", css.includes("view-transition-name:axivestra-workspace") && css.includes("view-transition-name:none")],
  ["sharing skeleton has content-shaped rows and reduced-motion fallback", css.includes(".ax-sharing-skeleton-row") && css.includes(".ax-sharing-skeleton-row>i") && css.includes(".ax-sharing-skeleton-row>i,.ax-sharing-skeleton-row b")],
  ["production UX contract test is included in npm test", packageJson.scripts.test.includes("node scripts/ux-production-principles.test.mjs")],
  ["coarse-pointer production controls meet a 44px touch baseline with visible focus", fs.readFileSync("src/styles.css", "utf8").includes("@media (pointer: coarse)") && fs.readFileSync("src/styles.css", "utf8").includes("min-height: 44px") && fs.readFileSync("src/styles.css", "utf8").includes("outline: 3px solid var(--ax-ui-accent") ]
];

for (const [label, passed] of checks) {
  assert.ok(passed, label);
  process.stdout.write("PASS " + label + "\n");
}
process.stdout.write(checks.length + " production UX integration checks passed.\n");
