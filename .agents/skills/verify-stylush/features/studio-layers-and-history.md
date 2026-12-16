# Studio layers and history

Studio layers and history lets a designer navigate Left Rail workbench panels, inspect and modify the non-destructive layer stack, step through Undo/Redo/Reset history, and trigger deterministic seed variations.

## Sub-features

- `studio-rail-tabs` switches Left Rail drawers (`Looks`, `Templates`, `Colours`, `Brand`, `Layers`) and collapses or expands the rail.
- `studio-layer-stack` adds an effect layer, toggles visibility (`Hide layer` / `Show layer`), reorders layers (`Move up` / `Move down`), and removes a layer when at least two exist.
- `studio-history` records layer mutations into `History actions` (`Undo`, `Redo`, `Reset`).
- `studio-seed-variation` reshuffles the active layer seed via `New variation` or keyboard `Space` / `r`.

## How to get to it (user POV)

- Open any live effect from `/` (for example `/tool/halftone`) or click `Open studio` on `/`.
- Click tabs in `Studio panel tabs` on the left rail.
- Click `Undo`, `Redo`, or `Reset` in the desktop top bar `History actions` group, or press `Ctrl+Z` / `Ctrl+Shift+Z`.
- Click `New variation` in the `Looks` tab or press `Space` outside text inputs.

## Driving it with browser

Preconditions:

- `doctor.ps1 -Port 4173` passes against `http://127.0.0.1:4173/`.
- Desktop viewport (`>= 1024px`, for example `1280x800`) so `StudioTopBar` and `Studio panel tabs` are rendered.
- Studio is open with at least one effect layer (for example via `/tool/halftone` or clicking `Open in Studio` on `/`).

- **Switch rail tabs.** In `navigation[aria-label="Studio panel tabs"]`, click button `Layers`. Left drawer heading updates to `Layers` and shows `LAYERS (1)`.
- **Toggle layer visibility.** Click button `[title="Hide layer"]` on the active layer row. Its title changes to `Show layer`, and `Undo` inside `group[aria-label="History actions"]` becomes enabled.
- **Undo and Redo.** Click `Undo`, then `Redo` inside `group[aria-label="History actions"]`. Visibility toggles back to `Hide layer` on `Undo` and returns to `Show layer` on `Redo`.
- **Reshuffle seed.** Click tab `Looks` in `Studio panel tabs`, note the `#<seed>` readout in the drawer header, then click `New variation`. The `#<seed>` number updates to a new integer.
- **Proof.** Capture screenshot showing the updated `#<seed>` or `Layers` drawer state and verify `Undo`/`Redo` enabled/disabled transitions.

## Gotchas

- `removeLayer` refuses to remove the last remaining layer and triggers a toast (`At least one layer must remain in the stack.`).
- `Space` and `r` trigger seed variation globally in Studio when focus is not inside an `INPUT` or `TEXTAREA`; focus an input before typing spaces or `r`.
- Desktop top bar (`StudioTopBar`) is hidden below `lg` (`1024px`); drive desktop flows at `>= 1280px` width unless specifically testing mobile layout.
