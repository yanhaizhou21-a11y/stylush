# Stylush Agent Workflow & Quality Rules

Read `CLAUDE.md` for architecture constraints and `DESIGN.md` for visual tokens.

## 1. Session Grounding (Anti-Hallucination)
- At session start, read only the top date section of `docs/daily/README.md` and open only the single log relevant to your current task.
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

Load **only one skill per task**. Clear context between **Plan**, **Build**, and **Ship** phases.

| Task | Skill / Command | Rule |
| --- | --- | --- |
| New feature / unclear spec | `/grill-with-docs` | Resolve open questions and update ADRs/glossary before coding |
| Implementing code | `/tdd` | Write a failing test first; test observable behavior |
| Refactoring | `/improve-codebase-architecture` | Preserve existing behavior |
| Docs / README / RFC | `technical-writing` + `no-ai-slop` | Strip AI filler |
| Review & PR | `/code-review` then `/pr` | Diff against `main` |
