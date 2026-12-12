import assert from "node:assert/strict";
import fs from "node:fs";

const helperPath = "src/lib/particle-morph.mjs";
assert.ok(fs.existsSync(helperPath), "Particle morph geometry helper must exist before the Studio exposes the effect");
const {
  PARTICLE_MORPH_QUALITY_COUNTS,
  PARTICLE_MORPH_SHAPES,
  buildParticleMorphPoints
} = await import("../src/lib/particle-morph.mjs");

assert.deepEqual(PARTICLE_MORPH_SHAPES, ["orbit", "grid", "wave", "spiral"]);
assert.deepEqual(PARTICLE_MORPH_QUALITY_COUNTS, { low: 24, balanced: 44, high: 68 });

for (const quality of Object.keys(PARTICLE_MORPH_QUALITY_COUNTS)) {
  const count = PARTICLE_MORPH_QUALITY_COUNTS[quality];
  for (const shape of PARTICLE_MORPH_SHAPES) {
    const points = buildParticleMorphPoints(count, shape);
    assert.equal(points.length, count, quality + " " + shape + " keeps its quality-tier count");
    assert.ok(points.every(point => Number.isFinite(point.x) && Number.isFinite(point.y)), shape + " coordinates must be finite");
    assert.ok(points.every(point => Math.abs(point.x) <= 1 && Math.abs(point.y) <= 1), shape + " coordinates must stay inside the normalized canvas bounds");
    assert.deepEqual(points, buildParticleMorphPoints(count, shape), shape + " geometry must be deterministic");
  }
}

const orbit = buildParticleMorphPoints(44, "orbit");
for (const shape of PARTICLE_MORPH_SHAPES.filter(item => item !== "orbit")) {
  assert.notDeepEqual(buildParticleMorphPoints(44, shape), orbit, shape + " must produce a distinct particle target");
}
assert.equal(buildParticleMorphPoints(0, "grid").length, 0);
assert.equal(buildParticleMorphPoints(-4, "grid").length, 0);
assert.throws(() => buildParticleMorphPoints(12, "unknown"), /Unsupported particle morph shape/);

console.log("AXIVESTRA particle morph geometry tests passed.");
