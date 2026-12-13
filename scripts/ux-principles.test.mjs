import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
const component=readFileSync(new URL("../src/UXPrinciplesLab.tsx",import.meta.url),"utf8");
const studio=readFileSync(new URL("../src/UIExperienceStudio.tsx",import.meta.url),"utf8");
const styles=readFileSync(new URL("../src/ui-experience.css",import.meta.url),"utf8");
const names=[
"Rolling Numbers","Staggering","Exaggeration","Shared Element Transitions","Origin Awareness","Morph","Scroll Snap","Squash and Stretch","Rubber Banding","Labor Illusion","Doherty Threshold","Anticipation","Skeleton Screens","Fitts's Law","Von Restorff Effect","Change Blindness","Interruptible Motion","Peak-End Rule","Fling"
];
for(const name of names)assert.ok(component.includes('"'+name+'"'),"Missing principle: "+name);
assert.equal((component.match(/<PrincipleCard index=/g)||[]).length,19,"Each principle must have one interactive example");
assert.ok(studio.includes('<UXPrinciplesLab reducedMotion={settings.reducedMotion}/>'),"Lab must be integrated into the existing Experience Studio");
assert.ok(component.includes("startViewTransition"),"Shared-element transition fallback must remain available");
assert.ok(component.includes("requestAnimationFrame"),"Doherty feedback measurement must include browser paint frames");
assert.ok(component.includes("aria-live"),"Dynamic status/counter feedback must be announced");
assert.ok(styles.includes("scroll-snap-type"),"Native snap/fling interaction must be present");

assert.ok(studio.includes("parseTechniqueLibrary(techniqueCatalogueMarkdown)"),"Studio must load the recovered source-derived catalogue rather than duplicating a shortened list");
assert.ok(studio.includes('const [tab,setTab]=useState<"presets"|"motion"|"principles"|"vfx"|"techniques"|"concepts"|"visual"|"map">'),"Technique library and visual systems lab must be reachable from the Studio");
assert.ok(studio.includes("filteredTechniques.slice(0,techniqueLimit)"),"The technique library must progressively render filtered entries");
assert.ok(studio.includes('["flow-field","Generative force field"'),"Generative field effect must be selectable");
assert.ok(studio.includes('mode==="attract"')&&studio.includes('mode==="repel"')&&studio.includes('mode==="orbit"'),"Canvas2D field must implement attract, repel and orbit modes");
assert.ok(studio.includes("new IntersectionObserver")&&studio.includes("new ResizeObserver")&&studio.includes("cancelAnimationFrame"),"Generative field must pause off-screen, resize safely and clean up");
assert.ok(styles.includes(".ax-technique-grid")&&styles.includes(".ax-field-mode-grid")&&styles.includes(".axvfx-generative-field"),"Technique explorer and generative field must have responsive presentation styles");
console.log("AXIVESTRA 19-principle and creative-studio source contract passed.");

assert.ok(studio.includes('<CreativeConceptsLab reducedMotion={settings.reducedMotion}/>'),"Ten supplied visual concepts must be integrated into the Studio.");
