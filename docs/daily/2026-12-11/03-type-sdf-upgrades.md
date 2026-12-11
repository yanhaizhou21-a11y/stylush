# Core Poster Display Type Upgrades (2026-12-11)

- **Ship status:** IN PROGRESS (Phase 2 unit-verified. Browser visual pass queued in Phase 3 verification.)
- **Branch and Scope:** `main` (`src/core/typeSdf.ts`, `src/workers/export.worker.ts`, 5 display `type` effects)
- **Verification:** `bun run typecheck` exited 0 (sandboxed). `bun run test` passed 43 files and 228 tests (unsandboxed due to Windows Rolldown EPERM).

## Added / Changed
- `src/core/typeSdf.ts`, `src/core/typeSdf.test.ts`: added 2x-supersampled Felzenszwalb Euclidean Distance Transform (`buildSupersampledTypeSdf`), auto-fit helper, and shared 5-font stack.
- `src/effects/chromeType.ts`: replaced blur height map with 2x SDF + 4 bevel profiles, 3x3 Sobel normals, grazing RGB dispersion, ACES tone-mapping, and 5 fonts.
- `src/effects/extrudeType.ts`: replaced 2D stamp loop with WebGL2 SDF-raymarched wall normals, directional lighting, seam AO, and 5 fonts.
- `src/effects/typeWarp.ts`, `src/effects/typeMask.ts`: added `fwidth` SDF edge reconstruction, uniform SDF stroke, contrast/inner-shadow/grain, and 5 fonts.
- `src/effects/depthHeadline.ts`, `src/workers/export.worker.ts`: upgraded cutout mask to 480px with 3-cluster perimeter model, Edge-Aware Guided Filter, and worker font preloads.

## Progress
- **Done:** Shared SDF type engine and all 5 Core Poster Display type upgrades.
- **Open:** Phase 3 Studio UI rebuild, Brand Kit, Overlay Templates, Gradient Library, browser click-through, and Phase 4 refactor plan.

## Next for Agent
- Update `DESIGN.md` and `src/index.css` tokens, add `gradientPresets.ts`, `brandKit.ts`, `brandKitStorage.ts`, and `overlayTemplates.ts`.
