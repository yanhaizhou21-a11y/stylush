# CLAUDE.md — Stylush

## Project Purpose
**Stylush** is a free, no-signup, 100% browser-only generative graphic-effect studio for image and poster designers. Designers load any image, apply generative effects non-destructively as layers, and export results (PNG, layered PSD, SVG) to drop into Photoshop, Affinity, or Photopea. The original source image is never modified.

## Architecture Rule
- **One effect per file. Add an effect without touching core.**
- Every effect implements `Effect<P>` from `src/core/types.ts` and registers in `src/effects/index.ts`.
- Saliency + BSP/quadtree scanning lives in a shared Web Worker mask provider (`src/workers/scan.worker.ts`) so any effect can scope to whole image, subject only, background only, or per-cell.

## Hard Constraints
- **100% client-side**: no backend, no auth, no analytics, no runtime CDN calls. Must work offline after first load (PWA).
- **Licenses**: MIT / Apache-2.0 dependencies only. Never use RMBG models (non-commercial).
- **Non-destructive**: source image bytes are immutable in memory. Every effect is a non-destructive layer.
- **Deterministic**: same seed + same params = identical pixels (Mulberry32 seeded PRNG).
- **Off-main-thread compute**: heavy work (scan, quadtree, segmentation, export) runs in Web Worker + `OffscreenCanvas` via Comlink so the UI never freezes.
- **Rendering**: new pixel effects use WebGL2 GLSL (via OGL or raw WebGL2). Canvas 2D is only for the two ported legacy effects (`fragmentSlit`, `inlineCutout`).
- **TypeScript strict**: strict mode enabled, no `any`.
- **Self-hosted assets**: self-hosted fonts in `public/font/` (`Manrope`, `Geist Mono`, `Clash Grotesk`, `Switzer`, `IBM Plex Mono`) and Fontsource (`@fontsource/inter`, `@fontsource/jetbrains-mono`), Tailwind CSS v4 via `@tailwindcss/vite` build plugin (never CDN).
- **Storage**: images are never saved to `localStorage`. IndexedDB (`idb-keyval`) is used for presets only.
- **Reference files**: `reference/` is strictly read-only. Never edit or rename files in `reference/`.

## Folder Structure
```text
src/core/      types.ts, rng.ts, layerStack.ts, renderer.ts, maskProvider.ts
src/effects/   one file per effect + index.ts registry
src/workers/   scan.worker.ts, export.worker.ts
src/ui/        panels, ParamControls (auto-generated from schema), Canvas stage, LayerList
src/export/    png.ts, svg.ts, psd.ts
reference/     original HTML prototypes, read-only
docs/          ROADMAP.md
```

## Commands
- `bun run dev` — start Vite dev server
- `bun run build` — TypeScript project check (`tsc -b`) + Vite production build
- `bun run preview` — preview production build locally
- `bun run test` — run Vitest suite once (`vitest run`)
- `bun run test:watch` — run Vitest in watch mode

## Workflow
- Read `docs/README.md`, `docs/status.md`, and the top 5 rows of `docs/logs/README.md` before scanning the codebase; open `docs/architecture.md` when touching pipelines.
- Commit one task per commit with message `phase1: <task>` (or current phase).
- Run `bun run build` and `bun run test` before every commit, and update `docs/status.md` and `docs/logs/README.md` when feature status changes.
- Ask before adding any dependency not already in the approved stack.
