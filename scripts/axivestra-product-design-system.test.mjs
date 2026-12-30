import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const read = path => readFileSync(new URL(path, import.meta.url), "utf8");
const main = read("../src/main.tsx");
const app = read("../src/App.tsx");
const workbench = read("../src/ModuleWorkbench.tsx");
const sharing = read("../src/SharingPropertyWorkspace.tsx");
const css = read("../src/axivestra-product-system.css");
const ui = read("../src/lib/ui-experience.mjs");
const studio = read("../src/UIExperienceStudio.tsx");

assert.match(main, /import "\.\/styles\.css";\s*import AuthGate/, "Base styles must load before App imports the product system.");
assert.match(app, /axivestra-product-system\.css/, "The production design system must load in the actual app.");
assert.doesNotMatch(app, /className="eyebrow"/, "The primary page title must not use an eyebrow label.");
assert.doesNotMatch(app, /<span className="live-dot"/, "The product header must not use a decorative pulsing dot.");
assert.doesNotMatch(workbench, /Sparkles|MODULE INTELLIGENCE ·|AX\/\//, "Live workspaces must not use sparkle or numbered hero decoration.");
assert.doesNotMatch(studio, /Sparkles/, "The visual studio must not use sparkle iconography.");
assert.doesNotMatch(workbench, /<AxivestraMagnet/, "Module CTAs must have predictable pointer behaviour.");
assert.doesNotMatch(sharing, /<AxivestraMagnet/, "Sharing actions must have predictable pointer behaviour.");

assert.match(ui, /mk\("night-marine","AXIVESTRA Core","Signature"/, "The default theme must have a clear product identity.");
assert.match(ui, /"#edf2f5","#ffffff","#172633","#5b6b78","#d7e1e7","#1e7185"/, "The default theme must use the cool mineral and petrol palette.");
assert.match(ui, /motionIntensity:12,motionSpeed:100,vfxQuality:"low"/, "Default motion must remain restrained.");

const coreCss = css.slice(css.lastIndexOf("AXIVESTRA CORE — anti-slop design contract"));
assert.match(coreCss, /--ax-pds-bg:var\(--ax-ui-bg,#edf2f5\)/, "Surfaces must be theme-token driven and non-cream.");
assert.match(coreCss, /grid-template-columns:repeat\(2,minmax\(0,1fr\)\)/, "Desktop asset destinations must not be a three-icon row.");
assert.match(coreCss, /\.ax-module-directory-card__icon\s*\{[^}]*display:grid!important/s, "Module icons must remain visible.");
assert.match(coreCss, /\.ax-module-directory-card::after\s*\{[^}]*transform:scaleX\(0\)/s, "Module cards must keep the fine accent-line treatment.");
assert.match(coreCss, /\.ax-module-directory-card::before\s*\{[^}]*border:\s*0\s*!important[^}]*border-radius:\s*0\s*!important[^}]*box-shadow:\s*none\s*!important/s, "Module-card corner accents must not inherit the old orbit ring or shadow.");
assert.match(app, /className="ax-module-directory-card__body"/, "Module card identity content must be grouped into a dedicated body region.");
assert.match(coreCss, /\.ax-module-directory-card__body\s*\{[^}]*display:\s*flex[^}]*flex-direction:\s*column/s, "Module card labels must use a real vertical content stack.");
assert.match(coreCss, /\.ax-module-directory-card__body\s*>\s*\.ax-module-directory-card__domain\s*\{[^}]*position:\s*static\s*!important[^}]*inset:\s*auto\s*!important/s, "Legacy absolute positioning must not detach the domain label from the module-card body flow.");
assert.match(coreCss, /grid-template-areas:[\s\S]*?"icon body"[\s\S]*?"footer footer"/s, "Phone module cards must keep the icon/body and full-width footer in separate rows.");
assert.match(coreCss, /@media\s*\(max-width:\s*720px\)[\s\S]*?grid-template-areas:[\s\S]*?"footer footer"/s, "Phone module cards must use a stacked identity layout and full-width footer.");
assert.match(coreCss, /\.ax-module-directory-card:focus-visible::after\s*\{[^}]*scaleX\(1\)/s, "Keyboard focus must reveal the same accent-line cue as hover.");
assert.match(coreCss, /transition:transform 250ms cubic-bezier/, "Card linework must have a measured transition.");
assert.match(coreCss, /--ax-pds-accent:var\(--ax-ui-accent,#1e7185\)/, "Accent colours must follow the active theme.");
assert.match(coreCss, /\.ax-mobile-dock\s*\{[^}]*background:color-mix\(in srgb,var\(--ax-pds-surface\)/s, "The bottom dock must follow the active theme.");
assert.ok(coreCss.includes("grid-template-columns: repeat(5, minmax(0, 1fr)) !important;"), "The mobile dock must allocate five destinations.");
assert.match(coreCss, /var\(--ax-pds-accent-soft\)/, "Selected dock states must use the theme's accent surface.");
assert.match(coreCss, /scale\(\.95\)/, "Popovers must start at 95% scale.");
assert.match(coreCss, /prefers-reduced-motion:reduce/, "Reduced motion must be respected.");
assert.match(coreCss, /ax-core-drawer-enter/, "The record inspector must use a short directional entry.");

const inspectorIndex = workbench.lastIndexOf("inspectedRecord&&");
const viewPipelineIndex = workbench.indexOf(': view==="pipeline"');
assert.ok(inspectorIndex > viewPipelineIndex, "The record inspector must render outside view-specific branches.");
assert.match(workbench, /className="ax-record-title-open" onClick=\{\(\)=>setInspectedRecord\(record\)\}/, "A register record title must open the inspector.");

console.log("AXIVESTRA Core production design-system contract passed.");

assert.ok(coreCss.includes(".ax-modern-shell .nav-item,") && coreCss.includes("border-left: 0 !important;"), "Active navigation must not depend on a coloured left border.");
assert.match(coreCss, /ax-core-row-arrive/, "Module record rows must use a restrained staggered arrival.");
assert.match(coreCss, /prefers-reduced-motion:\s*reduce[\s\S]*?\.ax-module-record-row\s*\{\s*animation:\s*none\s*!important/s, "Staggered rows must respect reduced motion.");
