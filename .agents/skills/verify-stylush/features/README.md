# Stylush verification map

This directory is the maintained source for verifying user-facing behavior in Stylush. Read this index before driving the app, then follow the matching feature recipe.

## Baseline preconditions

- Start a dedicated Vite server on `http://127.0.0.1:4173` via `bun run dev -- --host 127.0.0.1 --port 4173 --strictPort` (`BypassSandbox: true`, `IsDaemon: true`).
- Run `powershell -ExecutionPolicy Bypass -File .agents/skills/verify-stylush/scripts/doctor.ps1 -Port 4173` and require exit `0` with the expected URL and git commit.
- Never drive an instance on a port that was not started by this verification run.
- Stylush is 100% browser-only; each run starts with a clean in-memory Zustand store (`view: 'index'`, `theme: 'paper'`).

## Driving conventions

- Start every recipe from `http://127.0.0.1:4173/` unless its preconditions specify a `/tool/<slug>` or URL hash entry point.
- Prefer accessible names, ARIA roles, `aria-label`, and `title` handles over CSS class selectors or pixel coordinates.
- Drive UI actions through Antigravity's `browser` subagent (`Model: "flash"`).
- Always kill only the Vite task started for the run during cleanup, and never remove proof artifacts.

## Proof and skip reporting

- Capture both the action performed and the resulting state (URL, `<html>` dark class, visible headings, layer count, or toast notification).
- UI proof requires a host-verified browser screenshot listed in `BROWSER_HOST_FACTS` plus saved `doctor.ps1` output under `<Artifact Directory Path>/verify-stylush/<run-id>/doctor.txt`.
- Report an unreachable path with the exact handle attempted and the unmet precondition.
- Do not claim a skipped entry point passed through another path.

## Feature entry contract

Each feature file begins with an H1 title and a one-paragraph summary, followed by four H2 sections in order:
1. `Sub-features`
2. `How to get to it (user POV)`
3. `Driving it with browser`
4. `Gotchas`

## Features

- [Index and catalog](./index-and-catalog.md) covers landing page hero, Darkroom/Paper theme toggle, catalog filtering, and entering Studio.
- [Studio layers and history](./studio-layers-and-history.md) covers Left Rail tabs, layer stack edits, Undo/Redo/Reset, and seed variation.
- [Source and canvas](./source-and-canvas.md) covers Blank/Gradient backgrounds, sample loading, image upload, and Before/After comparison.
- [Export and share](./export-and-share.md) covers Export Artwork modal formats, Quick PNG, and URL hash sharing.
