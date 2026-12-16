# Feature and release status

Allowed values: `READY`, `PARTIAL`, `BLOCKED`, `PLANNED`, `UNVERIFIED`.

| Area | Status | Code Ready | Release Ready | Next Gap | Deep Doc |
| --- | --- | --- | --- | --- | --- |
| Canvas and render engine | UNVERIFIED | UNVERIFIED | UNVERIFIED | Run Vitest outside Windows sandbox | [architecture.md](./architecture.md) |
| Document, layers, and undo | UNVERIFIED | UNVERIFIED | UNVERIFIED | Verify studio state invariants | [architecture.md](./architecture.md) |
| Generative effects (43 live) | UNVERIFIED | UNVERIFIED | UNVERIFIED | Run effect test suite outside sandbox | [architecture.md](./architecture.md) |
| Worker scan and segmentation | UNVERIFIED | UNVERIFIED | UNVERIFIED | Run worker scan tests outside sandbox | [architecture.md](./architecture.md) |
| Import, export, and formats | UNVERIFIED | UNVERIFIED | UNVERIFIED | Verify PNG, PSD, SVG, WebM export | [architecture.md](./architecture.md) |
| Presets and URL hash sharing | UNVERIFIED | UNVERIFIED | UNVERIFIED | Run storage and hash test suite | [architecture.md](./architecture.md) |
| UI shell, themes, shortcuts | UNVERIFIED | UNVERIFIED | UNVERIFIED | Run browser QA on both themes | [../DESIGN.md](../DESIGN.md) |
| Performance and memory caps | PARTIAL | UNVERIFIED | UNVERIFIED | Run 5-trial render and 4x benchmark | [architecture.md](./architecture.md) |
| Packaging, PWA, and release | PARTIAL | UNVERIFIED | PLANNED | Verify production build and PWA check | [../CONTRIBUTING.md](../CONTRIBUTING.md) |
| Landing HTML references (17) | READY | READY | PLANNED | Local only (gitignored); pick for landing | `docs/reference/index.html` |
| Effect lifecycle audit skill | READY | READY | PLANNED | Run on next new effect | [../.agents/skills/effect-lifecycle-audit/SKILL.md](../.agents/skills/effect-lifecycle-audit/SKILL.md) |

## Active blockers

1. Windows sandbox Vitest EPERM (`BLOCKED`). `bun run test` hits `EPERM` on `realpath` inside the sandbox; run Vitest outside sandbox to promote `UNVERIFIED` rows.
