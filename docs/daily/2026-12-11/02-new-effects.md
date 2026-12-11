# Structure Field & Three New Generative Effects (2026-12-11)

- **Ship status:** IN PROGRESS (Phase 1 unit-verified. Browser visual pass queued after Phase 3.)
- **Branch and Scope:** `main` (`src/core/structureField.ts`, `src/workers/scan.worker.ts`, `src/effects/bioContours.ts`, `microetching.ts`, `gildedNocturne.ts`)
- **Verification:** `bun run typecheck` exited 0 (sandboxed). `bun run test` passed 42 files and 226 tests (unsandboxed due to Windows Rolldown EPERM).

## Added / Changed
- `src/core/structureField.ts`, `src/core/types.ts`, `src/workers/scan.worker.ts`, `src/core/maskProvider.ts`, `src/App.tsx`: added `'structure'` scan pipeline with zero-copy Comlink buffer transfers and blank-canvas auto-detection.
- `src/effects/bioContours.ts`: overlapping 3-octave FBM lobe SDFs, concentric isolines, chartreuse rim glow, and cyanotype grain.
- `src/effects/microetching.ts`: RK2 neural tractography buffer + Kajiya-Kay anisotropic metallic BRDF shader with live light angle.
- `src/effects/gildedNocturne.ts`: Kuwahara smoothing + 5-ink folk quantization + XDoG gold contours + flow-engraving overlay.
- `src/effects/index.ts`, `src/catalog/toolCatalog.ts`, `src/core/router.test.ts`, `src/effects/phase2.test.ts`: registered tools 25 to 27 (total 43 live effects).

## Progress
- **Done:** Shared Structure Tensor & Saliency Lobe worker scan plus all 3 new effects and unit tests.
- **Open:** Browser visual QA (Phase 4 verification), Phase 2 (2x SDF type upgrades), and Phase 3 (Studio UI rebuild).

## Next for Agent
- Build `src/core/typeSdf.ts` and upgrade `chromeType`, `extrudeType`, `typeWarp`, `typeMask`, and `depthHeadline`.
