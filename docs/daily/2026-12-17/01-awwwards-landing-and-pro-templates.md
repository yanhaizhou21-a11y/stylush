# Day 4 audit, landing v3, and pro print templates

Date: 2026-12-17
Ship Status: READY TO SHIP
Commits on main: `3182d0d`, `132a6cb`, `526ef89`, plus Day 4 audit and docs commit.

## What shipped

- Deleted 8 unused legacy files in `src/components/` (`3182d0d`, 3,211 lines removed).
- Self-hosted variable `Manrope` and `Geist Mono` fonts in `public/font/`, saved 4 local nature plates in `public/demos/landing/`, and shipped the OGL WebGL2 hero, diagonal `nav-07` menu, optical `LiquidGlassPill`, and fullscreen FLIP `PhotoRowShowcase` with wheel switching (`132a6cb`).
- Rebuilt 5 print and editorial Studio templates (`Swiss Poster`, `Exhibition Monograph`, `Album Jacket`, `Brand Specimen`, `Gallery Triptych`) with unified `undo()`/`redo()` history and toggleable top-layer PSD export (`526ef89`).
- Removed per-frame `getBoundingClientRect()` layout thrash in `PhotoRowShowcase`, paused `WebGLHeroCanvas` while hidden or offscreen, memoized the `LiquidGlassPill` displacement map, tightened the `DiagonalNavOverlay` sweep from 820ms to 420ms with `inert`, and added `aria-pressed` to template cards.

## Verification

- `bun run typecheck`: PASS (exit 0).
- `bun .agents/skills/verify-studio-state/scripts/verify-studio-state.ts`: PASS (10/10 invariants across 738 states and 1,163 transitions).
- `bun run test`: PASS (44/44 files, 236/236 tests).
- `bun run build`: PASS (581ms, PWA precache 48 entries, 5492.68 KiB).
- Live `verify-stylush` QA on `http://127.0.0.1:4175/` (`doctor.ps1` PASS): 0 external requests, local `Manrope` and `Geist Mono` HTTP 200, 6/6 live `blob:` plate renders, 1280x800 fullscreen FLIP + compare toggle + wheel switch (`01 / 06` to `02 / 06`), zero overflow across `1920x1080`, `1280x800`, `768x1024`, and `390x844` (44px mobile buttons), `Light`/`Dark`/`Tannery` theme switching, and all 5 Studio templates with Undo/Redo.

## Next milestone

- Release Readiness gate: measure the 5-trial render and `4x` export memory ceiling benchmark (`docs/status.md` active blocker), verify live PSD and WebM downloads, verify optional MediaPipe model path, and check offline PWA install.
