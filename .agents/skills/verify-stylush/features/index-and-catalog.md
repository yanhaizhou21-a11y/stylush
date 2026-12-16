# Index and catalog

Index and catalog lets a designer browse Stylush's landing page, toggle Light Workbench (Paper) and Darkroom themes, filter and search the effect catalog, and launch either Blank Studio or a specific effect tool.

## Sub-features

- `index-theme` switches between `Paper` (light) and `Darkroom` (dark) themes from the header.
- `index-filter` filters catalog tools by kind (`ALL TOOLS`, `PIXEL`, `TYPE`, `COLOR`, `DISTORT`, `OVERLAY`) and search query (`Filter tools`).
- `index-open-blank` enters Studio with Blank Canvas active.
- `index-open-tool` opens Studio with a selected live effect (via catalog row, `RANDOM`, or genre `Open in Studio`).

## How to get to it (user POV)

- Open `http://127.0.0.1:4173/` in the browser.
- Click `Darkroom` (or `Paper`) in the top header.
- Scroll to or click `Browse ... effects`, choose a `KIND` button, or type in the `Filter tools` search input.
- Click `Open studio`, `Launch studio`, `RANDOM`, or any live effect row in the catalog.

## Driving it with browser

Preconditions:

- `doctor.ps1 -Port 4173` passes against `http://127.0.0.1:4173/`.
- Browser opens a fresh tab at `http://127.0.0.1:4173/`.

- **Verify landing render.** Navigate to `http://127.0.0.1:4173/`. Heading `Generative poster effects, built for real design handoff.` is visible and `document.documentElement.classList.contains('dark')` is `false`.
- **Toggle Darkroom theme.** Click button `Darkroom` (exact name). The header button label changes to `Paper` (use exact matching to avoid `08B GRAIN & PAPER` in the catalog) and `document.documentElement.classList.contains('dark')` becomes `true`.
- **Filter catalog.** Fill textbox `Filter tools` (`aria-label="Filter tools"`) with `halftone`. The visible catalog list narrows to matching tools and a `CLEAR` button appears; clicking `CLEAR` restores the full list.
- **Open Blank Studio.** Click button `Open studio`. The view switches to Studio showing `Blank Canvas` and either desktop `navigation[aria-label="Studio panel tabs"]` (`Looks`, `Templates`, `Colours`, `Brand`, `Layers`) when `window.innerWidth >= 1024`, or the compact `tablist` (`Controls`, `Templates`, `Colours`, `Brand`, `Layers (0)`) when `window.innerWidth < 1024`.
- **Proof.** Save screenshot at end of flow and record `BROWSER_HOST_FACTS` origin + screenshot path alongside `doctor.txt`.

## Gotchas

- Typing alphanumeric keys on the Index page while no input is focused automatically focuses `Filter tools`, and pressing `Enter` opens the first live match in Studio.
- Planned (non-live) catalog entries expand details inline when clicked instead of opening Studio.
- `getByRole('button', { name: 'Paper' })` without `exact: true` matches both the theme toggle and catalog item `08B GRAIN & PAPER`.
- On viewports narrower than `lg` (`1024px`), Studio switches to the mobile header (`← Tools`) and `tablist` (`Controls`, `Templates`, `Colours`, `Brand`, `Layers (N)`) instead of `StudioTopBar` and `Studio panel tabs`. Resize viewport to `>= 1280x800` when specifically verifying desktop chrome.
