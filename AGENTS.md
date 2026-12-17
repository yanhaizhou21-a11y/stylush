# Stylush Agent Workflow & Quality Rules

Read `CLAUDE.md` for architecture constraints and `DESIGN.md` for visual tokens.

## 1. Session Grounding (Anti-Hallucination)
- **Read first.** Before asking for project status or scanning the whole codebase, read `docs/README.md`, `docs/status.md`, and the top 5 rows of `docs/logs/README.md`. Open `docs/architecture.md`, `docs/specs/`, or `docs/adr/` only when the task touches that area.
- **One home per fact.** Code is truth for how things work today. Keep `docs/` limited to the map, live status, active blockers, architecture overview, decisions, and short logs. Link to `CONTRIBUTING.md` and `LICENSE` instead of copying them.
- **Update on change.** When you finish work that changes feature status, file format support, shortcuts, or a blocker, update `docs/status.md` in the same task. Keep table cells under 15 words.
- **Honest status gates.** Never set `Code Ready` to `READY` until tests, typechecks, and any render checks pass after the final edit. Never set `Release Ready` to `READY` while packaging, docs, or breaking-change notes remain open.
- **When to log or record an ADR.** Add one row to `docs/logs/README.md` after a milestone, multi-file change, or rendering bug fix. Add a file in `docs/adr/` only for hard-to-reverse choices such as render backend, document schema, or dependency license changes.
- Never claim a feature, test, or build passes unless you ran the exact command in this session and observed exit code 0. Mark unrun checks `Not run`.
- When the user invokes `/daily-docs` or closes a milestone phase, write an 18 to 35 line log in `docs/daily/YYYY-MM-DD/NN-<topic>.md` and prepend its row to `docs/daily/README.md`.

## 2. Effect & Type Rendering Standards
- One effect per file in `src/effects/`, registered in `src/effects/index.ts` and `src/catalog/toolCatalog.ts`.
- Heavy pixel scans (subdivision, cutouts, structure tensor, saliency lobes) run off the main thread in `src/workers/scan.worker.ts` via Comlink.
- Display `type` effects use `src/core/typeSdf.ts` (2x supersampled Euclidean SDF + 5-font stack: Clash Grotesk, Switzer, IBM Plex Mono, Inter, JetBrains Mono) rather than 1x `ctx.filter` blur hacks.
- New generative effects must work deterministically (Mulberry32 `ctx.rng`) on both uploaded/demo photos and Blank Canvas.

## 3. UI & Copy Guardrails
- Use semantic CSS variables from `DESIGN.md` and `src/index.css`; verify both Light Workbench and Darkroom themes for WCAG AA contrast and `>= 44px` mobile tap targets.
- Reuse existing Radix primitives and shared panels (`ColorPicker`, `ParamControls`, `LayerList`, `Toast`) before introducing new widgets.
- Zero em dashes or en dashes in UI copy, presets, titles, or daily logs. Zero decorative emoji in UI chrome.
- Never add new npm dependencies without explicit user approval.

## 4. Agentic Workflow & Skill Router

Select the matching preset bundle from `docs/PROMPT-TEMPLATES.md` (covers `pstack`, `ponytail`, `mattpacks`, `superpowers`, `emilkowalski/skills`, `antislop`, `ui-consistency`, `zero-slop-design`, `plan-frontier`, `icm-architect`, `gravitas`, and Stylush verification skills). Clear or compact context between **Plan**, **Build**, and **Ship** phases.

| Task | Preset / Skills | Rule |
| --- | --- | --- |
| New feature, unclear spec, or plan | `@PLAN-AND-GRILL` (`grill-with-docs`, `grilling`, `brainstorming`, `interrogate`, `writing-plans`, `plan-frontier`, `icm-architect`) | Resolve open questions and update ADRs before coding |
| UI/UX, landing, and motion | `@UI-UX` / `@LANDING-UI` / `@MOTION-AUDIT` (`emil-design-eng`, `animate`, `choreograph`, `review-animations`, `antislop-ui`, `ui-consistency`, `ponytail`) | Follow `DESIGN.md` and `docs/PROMPT-TEMPLATES.md`; verify in browser |
| New or updated effect | `@NEW-EFFECT` (`effect-lifecycle-audit`, `poteto-mode`, `tdd`, `ponytail`, `benchmark-checklist`) | Pass all 5 lifecycle gates before marking status READY |
| Implementing or debugging code | `@STUDIO-STATE` / `@BUGFIX-ROOT` (`poteto-mode`, `tdd`, `systematic-debugging`, `correct`, `statechart`, `ponytail`, `superpowers`) | Write failing test first; trace root cause; keep minimal diff |
| Refactoring | `@REFACTOR` (`improve-codebase-architecture`, `refactor-repeated-branching`, `ponytail-audit`, `subagent-driven-development`) | Preserve observable behavior and verify after each unit |
| Docs, ADRs, or logs | `@DOCS-SYNC` (`technical-writing`, `no-ai-slop`, `pstack-unslop`, `daily-docs`) | Keep `docs/` lean and strip AI filler |
| Review, verification, and PR | `@REVIEW-AND-SHIP` (`code-review`, `ponytail-review`, `no-comments`, `verification-before-completion`, `gravitas`, `pr`) | Verify build/tests against `main` before claiming done |
