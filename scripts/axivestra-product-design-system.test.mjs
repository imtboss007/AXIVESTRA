import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const read = path => readFileSync(new URL(path, import.meta.url), "utf8");
const app = read("../src/App.tsx");
const workbench = read("../src/ModuleWorkbench.tsx");
const sharing = read("../src/SharingPropertyWorkspace.tsx");
const css = read("../src/axivestra-product-system.css");
const ui = read("../src/lib/ui-experience.mjs");
const studio = read("../src/UIExperienceStudio.tsx");

assert.match(app, /axivestra-product-system\.css/, "The product system must load in the real application.");
assert.doesNotMatch(app, /<AxivestraGlare|<AxivestraSpotlight|AxivestraMagnet/, "The live app must not use decorative glare, spotlight or magnetic wrappers.");
assert.doesNotMatch(workbench, /<AxivestraMagnet/, "Module CTAs must use normal, predictable pointer behaviour.");
assert.doesNotMatch(sharing, /<AxivestraMagnet/, "Sharing actions must use normal, predictable pointer behaviour.");

assert.match(ui, /mk\("night-marine","AXIVESTRA Core","Signature"/, "The shipped default needs a named product identity.");
assert.match(ui, /"#edf2f5","#ffffff","#172633","#5b6b78","#d7e1e7","#1e7185"/, "Signature palette must use the warm paper and forest colour system.");
assert.match(ui, /motionIntensity:12,motionSpeed:100,vfxQuality:"low"/, "Default motion and VFX must be restrained.");
assert.match(studio, /motionIntensity:12,motionSpeed:100,vfxQuality:"low"/, "Studio reset must restore production-safe motion defaults.");

for (const token of ["--ax-pds-bg","--ax-pds-surface","--ax-pds-text","--ax-pds-muted","--ax-pds-line","--ax-pds-accent","--ax-pds-sidebar"]) {
  assert.ok(css.includes(token), "Missing product token " + token);
}
assert.match(css, /button > svg\s*\{[^}]*width: 16px/s, "Action icons must share a 16px grid.");
assert.match(css, /\.ax-modern-shell \.nav-item > svg\s*\{[^}]*stroke-width: 1\.8/s, "Navigation icons need a consistent stroke weight.");
assert.match(css, /animation: none !important/, "Production cards and controls must not use decorative entrance animation.");
assert.match(css, /transform: none !important/, "Hover must not move, tilt or scale ordinary product cards.");
assert.match(css, /ax-pds-dialog-in/, "Dialogs must have a single short opening transition.");
assert.match(css, /prefers-reduced-motion: reduce/, "The product motion system must respect reduced-motion preferences.");
assert.match(css, /:root\[data-ax-theme\]/, "The design system must work with the selected theme tokens.");

console.log("AXIVESTRA production design-system contract passed.");

assert.match(css, /grid-template-columns: minmax\(0, 1fr\)/, "Workspace directory and record register must no longer ship as a wall of cards.");
assert.match(css, /grid-template-areas:[\s\S]*?"name value progress actions"/, "Records must follow the structured register hierarchy.");
assert.match(css, /ax-house-drawer-in/, "Record inspection must use the contextual side-panel transition.");
assert.match(workbench, /className="ax-record-title-open" onClick=\{\(\)=>setInspectedRecord\(record\)\}/, "Record titles must open the contextual inspector.");
assert.match(css, /AXIVESTRA HOUSE — structural product design/, "The production visual system must include the structural AXIVESTRA House layer.");


const houseCardCss = css.slice(css.lastIndexOf("/* AXIVESTRA HOUSE — directory card identity and fully theme-reactive mobile dock. */"));
assert.match(houseCardCss, /\.ax-modern-shell \.ax-module-card-grid\s*\{[^}]*repeat\(3, minmax\(0, 1fr\)\)/s, "The desktop asset directory must return to its responsive module-card grid.");
assert.match(houseCardCss, /\.ax-modern-shell \.ax-module-directory-card::before\s*\{[^}]*content: ""/s, "Module cards must restore their etched line geometry.");
assert.match(houseCardCss, /ax-house-card-line-draw/, "Module card hover must draw its accent line.");
assert.match(houseCardCss, /\.ax-modern-shell \.ax-module-directory-card__icon\s*\{[^}]*display: grid !important/s, "Each Asset Intelligence module must visibly render its icon tile.");
assert.match(houseCardCss, /\.ax-modern-shell \.ax-mobile-dock\s*\{[^}]*background: color-mix\(in srgb, var\(--ax-pds-surface\)/s, "The bottom dock background must follow the selected theme surface.");
assert.match(houseCardCss, /grid-template-columns: repeat\(5, minmax\(0, 1fr\)\) !important/, "The five mobile destinations must fit on one dock row.");
assert.match(houseCardCss, /\.ax-modern-shell \.ax-mobile-dock__button\[aria-current="page"\][\s\S]*?var\(--ax-pds-accent-soft\)/, "The selected dock destination must use the theme accent surface.");

const mainSource = read("../src/main.tsx");
assert.match(mainSource, /import "\.\/styles\.css";\\nimport AuthGate/, "Base CSS must load before App imports the product system.");
assert.doesNotMatch(app, /className="eyebrow"/, "The live page title must not use an eyebrow label.");
assert.doesNotMatch(workbench, /Sparkles|MODULE INTELLIGENCE ·|AX\/\//, "Module titles must not use sparkle or numbered hero decoration.");
assert.match(css, /AXIVESTRA CORE — anti-slop design contract/, "The final AXIVESTRA Core rules must be present.");
assert.match(css, /repeat\(2,minmax\(0,1fr\)\)/, "Module destinations must avoid three icon cards in a row.");
assert.match(css, /--ax-pds-bg: var\(--ax-ui-bg, #edf2f5\)/, "The base theme must use cool neutral surfaces.");
