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

assert.match(ui, /mk\("night-marine","AXIVESTRA Signature","Signature"/, "The shipped default needs a named product identity.");
assert.match(ui, /"#f4f3ee","#fffefb","#1e2922","#66736b","#dfe4dc","#315d45"/, "Signature palette must use the warm paper and forest colour system.");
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
