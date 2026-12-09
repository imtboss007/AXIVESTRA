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
console.log("AXIVESTRA 19-principle source contract passed.");
