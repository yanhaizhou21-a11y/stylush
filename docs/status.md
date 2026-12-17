# Feature and release status

Allowed values: `READY`, `PARTIAL`, `BLOCKED`, `PLANNED`, `UNVERIFIED`.

| Area | Status | Code Ready | Release Ready | Next Gap | Deep Doc |
| --- | --- | --- | --- | --- | --- |
| Canvas and render engine | READY | READY | PARTIAL | Run 5-trial frame time benchmark | [architecture.md](./architecture.md) |
| Document, layers, and undo | READY | READY | PARTIAL | Run 5-trial export check (10/10 BFS pass) | [architecture.md](./architecture.md) |
| Generative effects (43 live) | READY | READY | PARTIAL | Benchmark 4x export memory ceiling | [architecture.md](./architecture.md) |
| Worker scan and segmentation | READY | READY | PARTIAL | Verify optional MediaPipe model path | [architecture.md](./architecture.md) |
| Import, export, and formats | READY | READY | PARTIAL | Live browser download check for PSD/WebM | [architecture.md](./architecture.md) |
| Presets and URL hash sharing | READY | READY | PARTIAL | Verify cross-origin hash import | [architecture.md](./architecture.md) |
| Landing page (Awwwards v3) | READY | READY | READY | None (verified on 4 viewports, 3 themes) | [../DESIGN.md](../DESIGN.md) |
| Studio UI shell and templates | READY | READY | READY | None (5 templates and undo verified) | [../DESIGN.md](../DESIGN.md) |
| Performance and memory caps | PARTIAL | UNVERIFIED | PLANNED | Run 5-trial render and 4x benchmark | [architecture.md](./architecture.md) |
| Packaging, PWA, and release | READY | READY | PLANNED | Verify offline PWA install and release notes | [../CONTRIBUTING.md](../CONTRIBUTING.md) |
| Landing HTML references (17) | READY | READY | PLANNED | Local only (gitignored); nav-07 and photo-row live | `docs/reference/index.html` |
| Effect lifecycle audit skill | READY | READY | PLANNED | Run on next new effect | [../.agents/skills/effect-lifecycle-audit/SKILL.md](../.agents/skills/effect-lifecycle-audit/SKILL.md) |

## Active blockers

1. Unmeasured 4x export memory ceiling (`PARTIAL`). Run the 5-trial benchmark gate in `effect-lifecycle-audit` before promoting Performance and Release Ready rows.
