---
name: effect-lifecycle-audit
description: Audit a new or updated Stylush generative effect across all five lifecycle gates (Design, Planning, Implementation, Ship, and Maintenance). Use when proposing, designing, building, shipping, or maintaining any effect in src/effects/ or presets.
---

# Stylush Effect Lifecycle Audit

Run this preset audit before and after introducing or revising any generative effect in `src/effects/`. Every phase ends with an explicit gate (`PASS`, `PARTIAL`, `FAIL`, or `UNVERIFIED`). Never claim `PASS` without direct code, test, or browser evidence from the current session.

Read `docs/README.md`, `docs/status.md`, and the top 5 rows of `docs/logs/README.md` first. Open `docs/architecture.md` and `DESIGN.md` when checking render pipelines or UI tokens.

## Phase 1. Design audit

Verify the effect earns its place before writing any code.

- **Catalog differentiation.** Check `src/effects/index.ts` and `src/catalog/toolCatalog.ts`. Confirm the effect is not a parameter preset of an existing effect.
- **Dual-source viability.** Confirm how the effect behaves on both uploaded/demo photos and Blank Canvas (`src/core/blankCanvas.ts`). Specify fallback behavior when luminance contrast is flat.
- **Parameter economy.** Keep `ParamSchema<P>` focused (target 4 to 9 high-leverage controls grouped cleanly). Hide irrelevant controls via `visibleWhen` instead of leaving dead sliders.
- **Typography and color alignment.** Display type effects must plan for the 5-font stack in `src/core/typeSdf.ts` (Clash Grotesk, Switzer, IBM Plex Mono, Inter, JetBrains Mono). Color pickers must pair cleanly with Light Workbench and Darkroom themes in `DESIGN.md`.
- **Copy hygiene.** Zero em dashes, zero en dashes, and zero decorative emoji in effect names, subtitles, preset labels, or group headings.

## Phase 2. Planning audit

Lock architecture choices and constraints before touching `src/effects/`.

- **One-file isolation.** Confirm the effect lives in a single module `src/effects/<effectId>.ts` (or subfolder `src/effects/<effectId>/` when bundling `.glsl` shaders) and registers only in `src/effects/index.ts` and `src/catalog/toolCatalog.ts` without modifying `src/core/renderer.ts`.
- **Render backend choice.** New pixel effects must use WebGL2 GLSL (`src/core/webgl2.ts` or OGL). Display typography effects must use 2x supersampled Euclidean SDF (`src/core/typeSdf.ts`), not 1x `ctx.filter` blur hacks. Document justification if Canvas 2D is needed.
- **Off-main-thread compute.** Route heavy spatial scans (saliency, quadtree/BSP, structure tensor, guided cutouts) through `src/workers/scan.worker.ts` and `MaskProvider` rather than blocking the UI thread.
- **Determinism plan.** Every random draw must come solely from `ctx.rng` (Mulberry32 seeded PRNG). Ban `Math.random()`, `Date.now()`, and frame-clock randomness in `render()`.
- **License and dependency gate.** Zero new npm dependencies without explicit user approval. Any approved package must be MIT or Apache-2.0. Never add non-commercial RMBG models or runtime CDN fetches.
- **ADR check.** If the effect requires a new shader pipeline, mask schema field, or export format change, add an ADR in `docs/adr/NNN-short-title.md`.

## Phase 3. Implementation audit

Verify code correctness, strict typing, and export parity.

- **Strict TypeScript.** Zero `any`, zero `@ts-ignore`, explicit typed `Effect<P>` interface and `defaults`.
- **Boundary sanitization.** Verify `sanitizeParams` clamps every numeric param to `[min, max]` snapped to `step`, validates enum options, and preserves safe defaults for malformed URL hashes or legacy presets.
- **Deterministic render check.** Calling `render(ctx)` twice with identical `source`, `mask`, `seed`, and `params` must produce byte-identical RGBA buffers.
- **Scope and blend compliance.** Confirm the effect respects layer `opacity`, `blendMode` (`normal`, `multiply`, `screen`, `overlay`), and `scope` (`whole`, `subject`, `background`, `per-cell` where applicable) without mutating `ctx.source`.
- **Cache lifecycle.** If the effect caches intermediate buffers, SDFs, or fields, export a `clear<Name>Cache()` helper and invoke it inside `clearEffectCaches()` in `src/effects/index.ts`.
- **Unit tests.** Add `src/effects/<effectId>.test.ts` testing observable behavior: deterministic output, non-empty pixel delta on demo input, Blank Canvas safety, extreme min/max parameter bounds, and `sanitizeParams` recovery.
- **Export parity.** Verify the effect renders cleanly across `1x`/`2x`/`4x` raster (`png`, `jpeg`, `webp`, `avif`, `pdf`), layered `psd`, layered `svg` (if applicable), and `webm` seed-step loops.

## Phase 4. Ship audit

Apply honest status gates before marking `Code Ready` or `Release Ready`.

- **Automated checks.** Run after the final edit and record exact exit codes:
  - `bun run typecheck`
  - `bun run test`
  - `bun run build`
- **State invariant check.** If layer defaults, masks, or store actions changed, run `.agents/skills/verify-studio-state/SKILL.md`.
- **Live browser verification.** Run `.agents/skills/verify-stylush/SKILL.md` to verify the effect renders in both Light Workbench and Darkroom themes, sliders respond smoothly without console errors, WCAG AA contrast holds, and mobile tap targets stay `>= 44px`.
- **Bundle and asset hygiene.** Confirm no unoptimized assets or runtime CDN URLs slipped into `public/` or `dist/`.
- **Documentation sync.** Update `docs/status.md` (cells under 15 words, honest `Code Ready` vs `Release Ready` split), add one row to `docs/logs/README.md`, and keep the effect count in `README.md` accurate.

## Phase 5. Maintenance audit

Run periodically or whenever core helpers, workers, or storage formats evolve.

- **Memory and resolution ceiling.** Confirm working preview respects `<= 1200px` `normalizeWorkingBitmap` and `4x` export releases temporary canvases, WebGL textures, and `ImageBitmap` objects without leaking GPU memory.
- **Render and export benchmark gate (apply before reporting any perf number).**
  1. Measure against a production build (`bun run build` + `bun run preview`), not cold dev HMR.
  2. Identify the limiter first (shader pass, CPU pixel loop, worker scan, or canvas encode).
  3. Run 5 warm trials at `1200px` preview and `4x` export, reporting median plus min/max ms and `0` console/export errors.
  4. Verify peak canvas/GPU allocations stay within browser tab limits without WebGL context loss.
- **Preset backward compatibility.** Changing parameter names, ranges, or defaults must remain safely readable by `deserializePresetsEnvelope` (`PRESET_STORAGE_VERSION = 2` in `src/presets/storage.ts`) and `decodeLayersFromHash` (`src/presets/urlHash.ts`).
- **Shared helper deduplication.** When two or more effects duplicate color math, noise kernels, or mask sampling, extract the shared pure helper to `src/core/` with tests.
- **Deprecation protocol.** Never hard-delete a shipped `effectId` without verifying graceful fallback in `renderLayerStack` and `urlHash.ts` for existing saved presets and shared links.
- **Drift audit.** Re-verify that `docs/status.md`, `src/effects/index.ts`, `src/catalog/toolCatalog.ts`, and `README.md` report identical registered effect lists.

## Audit report template

Emit this compact table at the end of every audit run:

```markdown
## Effect Lifecycle Audit: <effectId>

| Phase | Gate | Evidence / Gaps |
| --- | --- | --- |
| 1. Design | PASS / PARTIAL / FAIL / UNVERIFIED | <concrete finding> |
| 2. Planning | PASS / PARTIAL / FAIL / UNVERIFIED | <concrete finding> |
| 3. Implementation | PASS / PARTIAL / FAIL / UNVERIFIED | <exact command or file proof> |
| 4. Ship | PASS / PARTIAL / FAIL / UNVERIFIED | <typecheck, test, build, browser proof> |
| 5. Maintenance | PASS / PARTIAL / FAIL / UNVERIFIED | <memory, preset compat, drift check> |
```
