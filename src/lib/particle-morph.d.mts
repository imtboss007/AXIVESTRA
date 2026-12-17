export type ParticleMorphShape = "orbit" | "grid" | "wave" | "spiral";
export type ParticleMorphQuality = "low" | "balanced" | "high";
export type ParticleMorphPoint = { x: number; y: number };
export declare const PARTICLE_MORPH_SHAPES: readonly ParticleMorphShape[];
export declare const PARTICLE_MORPH_QUALITY_COUNTS: Readonly<Record<ParticleMorphQuality, number>>;
export declare function buildParticleMorphPoints(count: number, shape?: ParticleMorphShape): ParticleMorphPoint[];
