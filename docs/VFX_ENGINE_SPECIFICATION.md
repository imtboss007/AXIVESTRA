# VFX Engine Specification

## Implemented browser-native previews
- Bloom/glow using CSS box-shadow.
- Film-grain texture using a procedural SVG filter background.
- Holographic sweep using CSS gradients and compositing.
- CRT scanline overlay.
- Liquid-glass-style highlight/blur styling.
- Bounded Canvas2D particle/network field with low/balanced/high density.
- Particle morph preview: one deterministic particle set transitions among orbit, grid, wave and spiral targets using the existing Canvas2D context. Density is capped at 24 / 44 / 68 particles; the render loop pauses off-screen/background and renders a static target under reduced motion.
- ResizeObserver and requestAnimationFrame cleanup; animation pauses for reduced motion.

## Limits
These are lightweight, opt-in Experience Studio previews, not live portfolio decoration or a cinematic VFX compositor. Particle morph is an explanatory 2D preview, not a 3D particle simulator. No post-processing render pipeline, volumetric lighting, motion blur, depth-of-field, GPU particle simulation, fluid solver or WebGPU runtime was added. Effect quality is manually selected, not automatically benchmarked.
