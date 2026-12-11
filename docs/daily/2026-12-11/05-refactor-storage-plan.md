# Phase 4: Refactor, Deduplication & Storage Hygiene (2026-12-11)

- **Ship status:** READY TO SHIP (All Phase 4 refactors, pruning, code splitting, and caps verified.)
- **Branch and Scope:** `main` (`src/core/`, `src/effects/`, `src/presets/`, `src/state/`, `src/ui/`, `public/font/`, `vite.config.ts`)
- **Verification:** `bun run typecheck` exited 0. `bun run test` passed 44 files and 233 tests (unsandboxed). `bun run build` built 636 modules in 485ms (unsandboxed).

## Added / Changed
- Deleted unused `src/ui/CanvasBackgroundPanel.tsx` (338 lines, 0 callers).
- `src/core/colorUtils.ts`, `layerStack.ts`, `webgl2.ts`: exported shared `clamp`, `clamp01`, `hexToRgbBytes`, `relativeLuminance`, `cloneLayers`, and `applyScopeMask2D`. Deduplicated across 14 files (`brandKit.ts`, `studioStore.ts`, `storage.ts`, `bioContours.ts`, `microetching.ts`, `gildedNocturne.ts`, `chromeType.ts`, `cyanotype.ts`, `rebus.ts`, `opArt.ts`, `brutalistPoster.ts`, `anthropomorphicPoster.ts`, `depthHeadline.ts`, `echoTunnel.ts`, `swissGrid.ts`, `typeMask.ts`).
- `public/font/`: pruned unused OTF, EOT, WOFF, and static files from 7,147.6 KB to 681.6 KB (12 files kept: 7 active font files and 5 license and README files).
- `src/App.tsx`, `CanvasStage.tsx`, `StudioView.tsx`, `vite.config.ts`: lazy-loaded `StudioView`, `AllCardsGallery`, `ExportDialog`, and dynamic export modules (`ag-psd` split into `vendor-psd`). Main `index.js` dropped from 1,531.86 kB to 100.77 kB, and PWA precache dropped from 55 entries (4,518.34 KiB) to 44 entries (4,083.19 KiB).
- `src/effects/index.ts`, `typeSdf.ts`, `storage.ts`, `brandKitStorage.ts`: added `clearEffectCaches()` on source or view change and IndexedDB caps (`MAX_SAVED_PRESETS = 50`, `MAX_SAVED_BRAND_KITS = 20`).

## Progress
- **Done:** Full Phase 4 deduplication, asset pruning, bundle code-splitting, cache disposal, and storage caps.
- **Open:** None.

## Next for Agent
- Ready for review and git commit on `main`.
