# VFX Engine Specification

## Implemented browser-native previews
- Bloom/glow using CSS box-shadow.
- Film-grain texture using a procedural SVG filter background.
- Holographic sweep using CSS gradients and compositing.
- CRT scanline overlay.
- Liquid-glass-style highlight/blur styling.
- Bounded Canvas2D particle/network field with low/balanced/high density.
- ResizeObserver and requestAnimationFrame cleanup; animation pauses for reduced motion.

## Limits
These are lightweight interface effects, not a cinematic VFX compositor. No post-processing render pipeline, volumetric lighting, motion blur, depth-of-field, GPU particle simulation, fluid solver or WebGPU runtime was added. Effect quality is manually selected, not automatically benchmarked.
