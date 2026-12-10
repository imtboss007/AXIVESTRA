import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const read = path => readFileSync(new URL(path, import.meta.url), "utf8");
const app = read("../src/App.tsx");
const wrapper = read("../src/AxivestraSpotlight.tsx");
const effect = read("../src/components/effects/SpotlightCard.tsx");
const styles = read("../src/styles.css");
const notices = read("../THIRD_PARTY_NOTICES.md");

assert.match(app, /<AxivestraSpotlight enabled=\{!experienceSettings\.reducedMotion\} className="ax-dashboard-summary-effect">/);
assert.match(wrapper, /if \(!enabled\) return <div className=\{className\}>\{children\}<\/div>/);
assert.match(wrapper, /proximity=\{0\}/);
assert.match(wrapper, /ambient=\{false\}/);
assert.match(effect, /prefers-reduced-motion/);
assert.match(effect, /IntersectionObserver/);
assert.match(styles, /ax-dashboard-summary-effect/);
assert.match(notices, /MIT \+ Commons Clause/);
assert.match(notices, /to use, copy, modify, merge, publish, and distribute the Software \*\*as part of an application, website, or product\*\*/);

console.log("React Bits Spotlight integration contract passed.");
