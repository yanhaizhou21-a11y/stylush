# Stylush Prompt Templates and Skill Bundles

Auto-default preset bundles unify every installed skill pack (`pstack`, `ponytail`, `mattpacks`, `superpowers`, `emilkowalski/skills`, `antislop`, `ui-consistency`, `zero-slop-design`, `plan-frontier`, `icm-architect`, `gravitas`, and Stylush verification skills) under one clean router.

## Prompt formula

```text
[PRESET] <What to build or fix> | Scope: <files or module> | Done when: <observable check>
```

Example:

```text
@PLAN-AND-GRILL Redesign landing page using nav-09 and portfolio-07 | Scope: src/ui/IndexView.tsx | Done when: plan approved and verify-stylush passes.
```

## Preset skill bundles

| Preset             | Default docs and skills                                                                                                                                                                                                                                             | When to use                                                                                                |
| ------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------- |
| `@PLAN-AND-GRILL`  | `grill-with-docs`, `grilling`, `brainstorming`, `interrogate`, `architect`, `writing-plans`, `plan-frontier`, `output-orchestra`, `icm-architect`, `graphify`                                                                                                       | New features, unclear specs, multi-phase milestones, contested designs, or cheap-subagent orchestration    |
| `@UI-UX`           | `DESIGN.md`, `emil-design-eng`, `animate`, `choreograph`, `interrupt-ui`, `gestures`, `fix-layout-shift`, `break-ui`, `mobile-native`, `antislop-ui`, `antislop-human`, `antislop-layoutmobile`, `ui-consistency`, `zero-slop-design`, `ponytail`, `verify-stylush` | Studio UI, inspector panels, popovers, responsive mobile PWA, accessibility, or visual drift fixes         |
| `@LANDING-UI`      | `DESIGN.md`, `docs/reference/index.html`, `emil-design-eng`, `animate`, `choreograph`, `apple-design`, `prototype`, `review-animations`, `frontend-design`, `hallmark`, `antislop-ui`, `antislop-copywriting`, `verify-stylush`                                     | Rebuilding `src/ui/IndexView.tsx`, landing page motion, nav, portfolio sections, or interactive prototypes |
| `@MOTION-AUDIT`    | `ask-emil`, `review-animations`, `improve-animations`, `animation-performance`, `remove-animations`, `interrupt-ui`, `benchmark-checklist`                                                                                                                          | Reviewing, speeding up, or trimming web animations and frame budgets                                       |
| `@NEW-EFFECT`      | `docs/architecture.md`, `DESIGN.md`, `effect-lifecycle-audit`, `poteto-mode`, `tdd`, `test-driven-development`, `typescript-best-practices`, `benchmark-checklist`, `ponytail`, `verify-stylush`                                                                    | Proposing, designing, implementing, shipping, or maintaining effects in `src/effects/`                     |
| `@STUDIO-STATE`    | `src/state/studioStore.ts`, `statechart`, `verify-studio-state`, `tdd`, `systematic-debugging`, `ponytail`                                                                                                                                                          | Changing layer stack, opacity clamping, reordering, masks, or undo/redo history                            |
| `@EXPORT-PIPELINE` | `docs/architecture.md`, `tdd`, `typescript-best-practices`, `benchmark-checklist`, `ponytail`, `verify-stylush`                                                                                                                                                     | Changing PNG, JPEG, WebP, AVIF, PDF, PSD, SVG, WebM, or batch export                                       |
| `@BUGFIX-ROOT`     | `systematic-debugging`, `correct`, `blast-radius`, `tdd`, `statechart`, `ponytail`, `verify-studio-state`                                                                                                                                                           | Recurring bugs, visual glitches, race conditions, stale state, or worker errors                            |
| `@REFACTOR`        | `improve-codebase-architecture`, `refactor-repeated-branching`, `ponytail`, `ponytail-audit`, `ponytail-debt`, `poteto-mode`, `subagent-driven-development`, `dispatching-parallel-agents`.                                                                         | Architecture cleanup, branch simplification, debt sweeps, or parallel multi-file refactors                 |
| `@REVIEW-AND-SHIP` | `code-review`, `requesting-code-review`, `receiving-code-review`, `ponytail-review`, `no-comments`, `antislop-code`, `verification-before-completion`, `finishing-a-development-branch`, `gravitas`, `gravitas-highstakes`, `pr`                                    | Diff audits, comment cleanup, pre-merge verification, high-stakes checks, and PR creation                  |
| `@DOCS-SYNC`       | `technical-writing`, `no-ai-slop`, `pstack-unslop`, `icm-architect`, `daily-docs`                                                                                                                                                                                   | Updating `docs/README.md`, `docs/status.md`, `docs/logs/README.md`, ADRs, or daily logs                    |

## Cross-cutting execution modes

- **`pstack` (`poteto-mode`, `arena`, `figure-it-out`, `show-me-your-work`).** Use `/poteto-mode` for concise, verified execution, `arena` for multi-model bakeoffs, and `figure-it-out` for open-ended cross-cutting work.
- **`ponytail` (`ponytail`, `ponytail-audit`, `ponytail-debt`, `ponytail-review`).** Enforce minimal diffs and track deferred shortcuts across any coding preset.
- **`superpowers` (`executing-plans`, `subagent-driven-development`, `dispatching-parallel-agents`, `using-git-worktrees`, `verification-before-completion`).** Drive approved plans cleanly with isolated worktrees and evidence-backed completion gates.

## Grounding order

1. Read [docs/README.md](./README.md), [docs/status.md](./status.md), and the top 5 rows of [docs/logs/README.md](./logs/README.md).
2. Open [docs/architecture.md](./architecture.md) or [docs/adr/001-client-only-webgl2-and-worker-pipeline.md](./adr/001-client-only-webgl2-and-worker-pipeline.md) only when touching pipelines or constraints.
3. Load only the single preset bundle that matches the active phase; clear or compact context between Plan, Build, and Ship phases.
4. Verify changes with exact commands before updating `Code Ready` or `Release Ready` in [docs/status.md](./status.md).
