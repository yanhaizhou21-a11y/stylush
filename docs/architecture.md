# Architecture overview

## Stack and entry points
- Language and framework: TypeScript 7 (strict, zero `any`), React 19, Vite 8, Tailwind CSS v4, Bun 1.4.4, Zustand 5, Radix UI, Comlink, `idb-keyval`, `ag-psd`, `vite-plugin-pwa`
- Render backend: WebGL2 GLSL (raw WebGL2 / OGL) and Canvas 2D (`OffscreenCanvas` layer compositor, 2x supersampled Euclidean SDF in `src/core/typeSdf.ts`)
- Main entry points: `index.html`, `src/main.tsx`, `src/App.tsx`, `src/ui/IndexView.tsx` (`src/ui/landing/*`), `src/ui/StudioView.tsx`

## Core pipelines
- **Render loop.** `renderLayerStack` in `src/core/renderer.ts` composites visible layers onto an `OffscreenCanvas` using deterministic Mulberry32 PRNG (`src/core/rng.ts`) and per-layer blend modes (`normal`, `multiply`, `screen`, `overlay`). Heavy scans (saliency, quadtree/BSP cells, structure tensor) run off-main-thread in `src/workers/scan.worker.ts` via `MaskProvider` (`src/core/maskProvider.ts`).
- **Document and history model.** `useStudioStore` in `src/state/studioStore.ts` stores immutable `masterSource`, a normalized `<= 1200px` `workingSource`, ordered `Layer[]`, `masksByLayerId`, overlay copy, and Brand Kit state. Undo and redo clone `Layer[]` via `structuredClone` up to `MAX_HISTORY = 50`.
- **Tools and input.** Each effect declares a typed `ParamSchema<P>` rendered automatically by `src/ui/ParamControls.tsx` (`slider`, `select`, `segmented`, `toggle`, `text`, `color`). Keyboard shortcuts (`Space`/`R` randomize seed, `Ctrl/Cmd+Z` undo, `Ctrl/Cmd+Shift+Z` redo, `Escape` close popovers) route into store actions.
- **Import and export.** Local image uploads and built-in demos stay immutable in memory. Exporters in `src/export/` output `png`, `jpeg`, `webp`, `avif`, single-page `pdf` (1.4) at `1x`/`2x`/`4x`, layered `psd` (`ag-psd`), layered `svg`, `webm` loops (`MediaRecorder`), and multi-image batch PNG. Presets persist in IndexedDB (`PRESET_STORAGE_VERSION = 2`, max 50) and URL hash (`src/presets/urlHash.ts`). Color space is browser sRGB; ICC/CMYK profiling is TBD.

## How to add a new tool or exporter
1. Effects: add one file in `src/effects/<name>.ts` implementing `Effect<P>` (`src/core/types.ts`), register it in `src/effects/index.ts`, and add catalog metadata in `src/catalog/toolCatalog.ts`. Exporters: add a codec module in `src/export/` and wire it into `src/ui/ExportDialog.tsx`.
2. Add unit tests alongside the module (`*.test.ts`) verifying deterministic output, `sanitizeParams` clamping, and edge cases; wire any module cache cleanup into `clearEffectCaches()`.
3. Run `bun run typecheck`, `bun run test`, `bun run build`, and visual verification via `.agents/skills/verify-stylush/SKILL.md` (plus `.agents/skills/effect-lifecycle-audit/SKILL.md` for new effects).

## Hard constraints and budgets
- Frame and input budget: TBD (interactive sliders stay responsive via `<= 1200px` `workingSource` and Web Worker offloading; formal ms target TBD).
- Large-file and memory limits: `normalizeWorkingBitmap` caps interactive preview at `1200px` max edge; saved presets cap at `50`; undo history caps at `50`; `4x` export memory ceiling is TBD.
- License and dependency rules: MIT repository (`LICENSE`). MIT or Apache-2.0 dependencies only; never use non-commercial RMBG models; zero backend, zero auth, zero runtime CDN calls; `reference/` is read-only.
