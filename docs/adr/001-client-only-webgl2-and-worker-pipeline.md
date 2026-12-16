# ADR 001. Client-only WebGL2 and Web Worker render pipeline

- Date: `2026-12-16`
- Status: `Accepted`

## Context
Stylush is a free, zero-signup graphic-effect studio for poster designers. Uploading high-resolution source photos to a backend creates hosting cost, privacy risk, and latency during slider drags, while running heavy pixel scans on the main thread freezes the UI.

## Decision
Keep Stylush 100% client-side with zero backend, zero auth, and zero runtime CDN calls. Preserve `masterSource` as an immutable `ImageBitmap` in memory, normalize interactive previews to `<= 1200px` (`normalizeWorkingBitmap`), render pixel effects via WebGL2 GLSL (with 2x Euclidean SDF in `src/core/typeSdf.ts` for display type), and run saliency, quadtree/BSP, structure tensor, and high-res export work inside Comlink Web Workers (`scan.worker.ts`, `export.worker.ts`). Accept only MIT or Apache-2.0 dependencies (never non-commercial RMBG models).

## Tradeoffs
This gives instant offline PWA support, zero server cost, and strict privacy. It caps single-tab export resolution by browser canvas and GPU memory limits, and excludes server-side GPU models. Revisiting this requires a new ADR before introducing any network API or non-MIT/Apache-2.0 runtime dependency.
