# ADR 002. Deterministic seeded PRNG and versioned browser presets

- Date: `2026-12-16`
- Status: `Accepted`

## Context
Designers expect reloading a saved preset, opening a shared URL hash, exporting at `4x`, or stepping frames in a WebM loop to reproduce identical generative artwork. Storing raw images in `localStorage` also hits 5 MB quota failures and blocks the main thread.

## Decision
Drive all generative randomness through a per-layer Mulberry32 seeded PRNG (`src/core/rng.ts`, passed as `ctx.rng`). Persist only lightweight layer/preset definitions in IndexedDB via `idb-keyval` using a versioned envelope (`PRESET_STORAGE_VERSION = 2`, `MAX_SAVED_PRESETS = 50` in `src/presets/storage.ts`) and shareable URL hashes (`src/presets/urlHash.ts`). Never write image bytes to `localStorage`.

## Tradeoffs
Same seed plus same parameters produces identical pixels across preview, `4x` export, and shared URLs, while IndexedDB keeps preset storage non-blocking. Changing an effect's PRNG draw order or parameter schema can alter old presets, so schema updates must keep backward-compatible defaults in `sanitizeParams` and `deserializePresetsEnvelope`.
