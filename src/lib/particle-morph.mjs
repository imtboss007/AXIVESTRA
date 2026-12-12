export const PARTICLE_MORPH_SHAPES = Object.freeze(["orbit", "grid", "wave", "spiral"]);
export const PARTICLE_MORPH_QUALITY_COUNTS = Object.freeze({ low: 24, balanced: 44, high: 68 });

const GOLDEN_ANGLE = Math.PI * (3 - Math.sqrt(5));
const clampCount = value => Math.max(0, Math.floor(Number(value) || 0));

export function buildParticleMorphPoints(count, shape = "orbit") {
  const safeCount = clampCount(count);
  if (!PARTICLE_MORPH_SHAPES.includes(shape)) throw new Error("Unsupported particle morph shape: " + shape);
  if (safeCount === 0) return [];
  const denominator = Math.max(1, safeCount - 1);

  if (shape === "orbit") {
    const radii = [0.31, 0.49, 0.67, 0.85];
    return Array.from({ length: safeCount }, (_, index) => {
      const ring = index % radii.length;
      const turn = Math.floor(index / radii.length);
      const angle = turn * GOLDEN_ANGLE + ring * Math.PI / 2;
      return { x: Math.cos(angle) * radii[ring], y: Math.sin(angle) * radii[ring] };
    });
  }
  if (shape === "grid") {
    const columns = Math.ceil(Math.sqrt(safeCount * 1.35));
    const rows = Math.ceil(safeCount / columns);
    return Array.from({ length: safeCount }, (_, index) => {
      const column = index % columns;
      const row = Math.floor(index / columns);
      return {
        x: columns === 1 ? 0 : -0.82 + (column / (columns - 1)) * 1.64,
        y: rows === 1 ? 0 : -0.56 + (row / (rows - 1)) * 1.12
      };
    });
  }
  if (shape === "wave") {
    return Array.from({ length: safeCount }, (_, index) => {
      const progress = index / denominator;
      return {
        x: -0.88 + progress * 1.76,
        y: Math.sin(progress * Math.PI * 4) * 0.34 + Math.sin(progress * Math.PI * 9) * 0.12
      };
    });
  }
  return Array.from({ length: safeCount }, (_, index) => {
    const progress = index / denominator;
    const radius = 0.06 + Math.sqrt(progress) * 0.82;
    const angle = index * 0.48;
    return { x: Math.cos(angle) * radius, y: Math.sin(angle) * radius };
  });
}
