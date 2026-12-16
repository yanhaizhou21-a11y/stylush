---
name: verify-stylush
description: Verify Stylush (100% browser-only generative graphic-effect studio) end-to-end by launching the Vite app, confirming health with doctor.ps1, driving the real UI via the browser subagent, and capturing proof artifacts before cleanup. Use when proving UI, canvas, layer, preset, or export behavior.
---

# Verify Stylush

Stylush is a 100% client-side React + Vite + WebGL2 + Web Worker studio with no backend, no auth, and no server database. Verification launches the Vite dev server, checks readiness with `doctor.ps1`, drives the real UI via Antigravity's built-in `browser` subagent (`Model: "flash"`), and captures proof artifacts outside the repository working tree.

## Launch

Start Vite on an explicit host and port with `BypassSandbox: true` and `IsDaemon: true` (required on Windows so the built-in `browser` subagent and subsequent checks can reach `127.0.0.1`):

```powershell
bun run dev -- --host 127.0.0.1 --port 4173 --strictPort
```

Ready state:
1. Vite stdout prints `http://127.0.0.1:4173/`.
2. `scripts/doctor.ps1` exits `0`.

Isolation:
- Multiple instances can run side-by-side on distinct `--port` values (`--port 4174 --strictPort`).
- Browser `IndexedDB` (`idb-keyval` presets and brand kits) is scoped per origin (port). Never drive a port started by the user or another active run; start and stop your own port.

## Doctor

Run this read-only check before driving the app or whenever something looks off (run with `BypassSandbox: true` on Windows to reach the local daemon port):

```powershell
powershell -ExecutionPolicy Bypass -File .agents/skills/verify-stylush/scripts/doctor.ps1 -Port 4173
```

Expected output:

```text
DOCTOR PASS: http://127.0.0.1:4173/ (commit <short-sha>)
```

## Drive

Read [.agents/skills/verify-stylush/features/README.md](./features/README.md) first, then pick the matching feature recipe under `features/`.

Drive the app with Antigravity's built-in `browser` subagent (`Model: "flash"`). Prefer accessible roles, exact button text (`exact: true` when matching `Paper`), `aria-label`, and `title` attributes over CSS classes or coordinates:
- Landing index (`/`): heading `Generative poster effects, built for real design handoff.`, buttons `Open studio`, `Launch studio`, `Darkroom` / `Paper` (match exact text so catalog row `08B GRAIN & PAPER` does not collide), `RANDOM`, input `Filter tools`.
- Studio (`/` or `/tool/<slug>`), desktop (`>= 1024px`, resize viewport to `1280x800` if needed): navigation `Studio panel tabs` (`Looks`, `Templates`, `Colours`, `Brand`, `Layers`), group `History actions` (`Undo`, `Redo`, `Reset`), buttons `Share`, `Quick PNG`, `Export`, `Hide Rail` / `Show Rail`, `Hide Inspector` / `Inspector`, `New variation`, `Blank`, `Upload`, combobox `Load sample image`.
- Studio (`/` or `/tool/<slug>`), compact/mobile (`< 1024px`): header `← Tools`, `Upload`, `Export`; `tablist` with tabs `Controls`, `Templates`, `Colours`, `Brand`, `Layers (<N>)`.
- Export modal: dialog `Export Artwork`, format buttons (`PNG`, `JPEG`, `WebP`, `AVIF`, `PDF`, `PSD (Layered)`, `SVG (Layered)`, `WebM`), close button `Close export dialog`.

## Evidence

Save all proof artifacts outside the repository working tree under `<Artifact Directory Path>/verify-stylush/<run-id>/` (for example `doctor.txt`) alongside the host-verified screenshot path reported in `BROWSER_HOST_FACTS`.

Proof standards:
- Exercise the real user path (clicks, keyboard shortcuts, file inputs, dialogs), never internal store setters.
- Capture both the user action and the resulting observable state (for example theme class on `<html>`, rendered heading, layer count, or exported toast/download).
- Verify side effects (URL hash changes, `document.documentElement.classList.contains('dark')`, canvas size readout, or download trigger) alongside visible UI.
- Verify only the host-verified screenshot path and origins listed in `BROWSER_HOST_FACTS`.

## Cleanup

Tear down ONLY the Vite daemon task started by this run:
- In Antigravity: call `manage_task(Action: "kill", TaskId: "<vite-task-id>")`.
- Never kill processes by image name (`bun`, `node`), because that terminates unrelated user processes.
- Never delete `<Artifact Directory Path>/verify-stylush/<run-id>/` or browser proof screenshots during cleanup.

## Helpers

- `scripts/doctor.ps1`: Read-only HTTP 200 + Stylush root markup + git commit check.
  - Usage: `powershell -ExecutionPolicy Bypass -File .agents/skills/verify-stylush/scripts/doctor.ps1 -Port 4173 -HostAddr 127.0.0.1`
