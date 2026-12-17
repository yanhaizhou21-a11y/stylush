# Project documentation

Stylush is a free, offline-first, browser-only generative graphic-effect studio for image and poster designers. Designers stack deterministic non-destructive effects on photos or blank canvases and export print or layer-ready files without uploading anything to a server.

## Where truth lives

| Need | File |
| --- | --- |
| Live feature status and blockers | [status.md](./status.md) |
| Render pipeline, document model, and constraints | [architecture.md](./architecture.md) |
| Architecture decision records | [ADR 001](./adr/001-client-only-webgl2-and-worker-pipeline.md), [ADR 002](./adr/002-deterministic-prng-and-versioned-presets.md) |
| Recent work logs | [logs/README.md](./logs/README.md) |
| Prompt templates and preset skill bundles | [PROMPT-TEMPLATES.md](./PROMPT-TEMPLATES.md) |
| Visual tokens and theme rules | [../DESIGN.md](../DESIGN.md) |
| Contributor setup and PR rules | [../CONTRIBUTING.md](../CONTRIBUTING.md) |
| License and third-party asset terms | [../LICENSE](../LICENSE) |
| Multi-phase product roadmap | [ROADMAP.md](./ROADMAP.md) |
| Daily session engineering logs | [daily/README.md](./daily/README.md) |
| Local HTML motion references (gitignored) | `docs/reference/index.html` |

## Core commands

- Install: `bun install`
- Run dev: `bun run dev`
- Typecheck: `bun run typecheck`
- Run tests: `bun run test`
- Visual or render check: `.agents/skills/verify-stylush/SKILL.md` and `effect-lifecycle-audit`
- Production build: `bun run build`

## Doc rules

Code is truth for implementation details. Keep `docs/` limited to the map, live status, active blockers, architecture overview, design decisions, and short change logs. Link instead of copying text across files.
