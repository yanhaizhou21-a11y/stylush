# Contributing to Stylush

Stylush is a free, 100% browser-only generative graphic-effect studio. No backend, database, or environment secrets are needed to develop locally.

## Prerequisites

- Bun `>= 1.4.0`
- Git

## Local setup

```bash
git clone <repo-url>
cd Stylush
bun install
bun run dev
```

## Core commands

- `bun run dev` starts the Vite development server.
- `bun run typecheck` runs strict TypeScript checks (`tsc -b`).
- `bun run test` runs the Vitest suite once (`vitest run`).
- `bun run build` runs `tsc -b` and builds the production PWA bundle.
- `bun run preview` serves the production build locally.

## Architecture and effect rules

Read [docs/README.md](./docs/README.md), [docs/status.md](./docs/status.md), and the top 5 rows of [docs/logs/README.md](./docs/logs/README.md) first. Open [docs/architecture.md](./docs/architecture.md) and [DESIGN.md](./DESIGN.md) when changing pipelines or UI.

- **One effect per file.** Implement `Effect<P>` in `src/effects/<name>.ts` and register it only in `src/effects/index.ts` and `src/catalog/toolCatalog.ts`. Do not couple new effects into core renderer logic.
- **Deterministic and non-destructive.** Draw randomness only from `ctx.rng` (Mulberry32). Never mutate `ctx.source`.
- **Render backend.** Use WebGL2 GLSL for new pixel effects and `src/core/typeSdf.ts` (2x Euclidean SDF) for display type effects. Route heavy scans through `src/workers/scan.worker.ts`.
- **Offline and license rules.** Zero backend calls and zero runtime CDN URLs. Dependencies must use MIT or Apache-2.0 licenses (never RMBG). Ask before adding new npm packages.
- **Read-only reference files.** Never edit or rename files in `reference/`.

## Pull request checklist

1. Run `bun run typecheck`, `bun run test`, and `bun run build` after the final edit.
2. For new or updated effects, run the five-phase checklist in [.agents/skills/effect-lifecycle-audit/SKILL.md](./.agents/skills/effect-lifecycle-audit/SKILL.md).
3. For UI changes, verify both Light Workbench and Darkroom themes for WCAG AA contrast and `>= 44px` mobile tap targets.
4. Update [docs/status.md](./docs/status.md) and add one row to [docs/logs/README.md](./docs/logs/README.md) when feature status changes.
5. Keep one focused task per commit.
