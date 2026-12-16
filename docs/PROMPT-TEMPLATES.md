# Stylush Prompt Templates and Skill Bundles

Use this formula to keep tasks scoped and verifiable without scanning the whole repo.

## Prompt formula

```text
[PRESET] <What to build or fix> | Scope: <files or module> | Done when: <observable check>
```

Example:

```text
@NEW-EFFECT Add crosshatch engraving effect | Scope: src/effects/ | Done when: typecheck, effect tests, and browser preview pass.
```

## Preset skill bundles

| Preset | Default docs and skills | When to use |
| --- | --- | --- |
| `@NEW-EFFECT` | `docs/architecture.md`, `DESIGN.md`, `effect-lifecycle-audit`, `tdd`, `verify-stylush` | Proposing, building, or auditing any generative effect in `src/effects/` |
| `@LANDING-UI` | `DESIGN.md`, `docs/reference/index.html`, `antislop-ui`, `antislop-human`, `verify-stylush` | Updating `src/ui/IndexView.tsx`, landing animations, or visual polish |
| `@STUDIO-STATE` | `src/state/studioStore.ts`, `verify-studio-state`, `tdd`, `systematic-debugging` | Changing layer stack, opacity clamping, reordering, masks, or undo/redo |
| `@EXPORT-PIPELINE` | `docs/architecture.md`, `src/export/`, `tdd`, `verify-stylush` | Changing PNG, JPEG, WebP, AVIF, PDF, PSD, SVG, WebM, or batch export |
| `@BUGFIX-ROOT` | `systematic-debugging`, `tdd`, `verify-studio-state` | Fixing visual glitches, race conditions, worker errors, or broken state |
| `@DOCS-SYNC` | `docs/README.md`, `docs/status.md`, `docs/logs/README.md`, `no-ai-slop` | Updating status rows, blockers, ADRs, or work logs |

## Grounding order

1. Read [docs/README.md](./README.md), [docs/status.md](./status.md), and the top 5 rows of [docs/logs/README.md](./logs/README.md).
2. Open [docs/architecture.md](./architecture.md) or [docs/adr/](./adr/001-client-only-webgl2-and-worker-pipeline.md) only when the task touches pipelines or hard constraints.
3. Verify changes with exact commands before updating `Code Ready` or `Release Ready` in [docs/status.md](./status.md).
