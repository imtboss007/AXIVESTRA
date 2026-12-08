# 3D and Shader Capability Report

## Source review
React Three Fiber and Drei are MIT repositories; ThreeUI (MengTo/threeui) is MIT. GSAP repository root did not provide an SPDX licence result, so licensing requires confirmation before use. Three.js/WebGL/WebGPU compatibility must be evaluated against Electron/Chromium/WebView GPU and memory behaviour.

## Current implementation
Phase 21 includes a 2D browser preview and CSS effects only. It does not add Three.js, R3F, Drei, shaders, WebGL, WebGPU, WebXR, a 3D model viewer, exploded-view renderer or an audio-reactive visualiser.

## Decision
Defer full 3D until a specific AXIVESTRA workflow requires an interactive scene. A later 3D slice must include context-loss recovery, low-memory fallback, reduced-motion behaviour, mobile GPU checks and bundle/performance measurement.
