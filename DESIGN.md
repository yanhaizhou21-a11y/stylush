# Stylush Design System

**Brand Identity:** Generative Graphic-Effect Studio for poster designers. Browser-only, non-destructive layers, deterministic seeds.
**Dials:** `ENERGY 2 / RHYTHM 2 / MOTION 2`

## Themes

### Darkroom (Default)
Pure Void Black canvas with Carbon Card recessed surfaces and inverted Ghost White primary actions.

| Token | Value | Role |
| :--- | :--- | :--- |
| `--bg-page` | `#000000` | Void Black page canvas and hero stage |
| `--bg-panel` | `#050607` | Carbon Card recessed inspector/rail wells |
| `--bg-surface` | `#0c0d10` | Subtle interactive surface hover |
| `--bg-elevated` | `#111216` | Elevated popover and preview surfaces |
| `--stage-bg` | `#000000` | Canvas stage backdrop |
| `--ink-primary` | `#ffffff` | Ghost White primary text and inverted primary CTA fill |
| `--ink-secondary` | `#b3b3b3` | Ash Gray secondary body copy |
| `--ink-muted` | `#94949c` | Muted metadata and captions (>= 4.5:1 AA on `#000000`, `#050607`, `#111216`) |
| `--border-hairline` | `#222226` | Subtle structural dividers |
| `--border-strong` | `#333333` | Graphite crisp frame and input borders |
| `--accent` | `#9984d8` | Lavender Pulse focus rings and active borders (never primary CTA fill) |
| `--accent-contrast` | `#000000` | Text on Lavender accent |
| `--status-live` | `#3fcb7f` | Mint Signal live indicator dot and status accent |

### Paper (Secondary)
Warm archival studio stock for high-daylight review.

| Token | Value | Role |
| :--- | :--- | :--- |
| `--bg-page` | `#f4f3ef` | Warm paper stock |
| `--bg-panel` | `#f4f3ef` | Studio panel base |
| `--bg-surface` | `#eceae4` | Interactive surface hover |
| `--bg-elevated` | `#ffffff` | Elevated popovers and cards |
| `--stage-bg` | `#ebe9e3` | Canvas stage backdrop |
| `--ink-primary` | `#161618` | Primary ink |
| `--ink-secondary` | `#4a4a52` | Secondary copy |
| `--ink-muted` | `#575760` | Muted labels (>= 4.5:1 AA on `#f4f3ef` and `#eceae4`) |
| `--border-hairline` | `rgba(22, 22, 24, 0.14)` | Subtle hairlines |
| `--border-strong` | `rgba(22, 22, 24, 0.30)` | Strong frame borders |
| `--accent` | `#6d52c7` | Focus rings and active borders |
| `--accent-contrast` | `#ffffff` | Text on accent |
| `--status-live` | `#15803d` | Live indicator accent |

## Typography

Self-hosted in `public/font/`:
- **Display & Headings (`--font-display`):** Clash Grotesk (weights 500, 600, 700) for studio titles and editorial headers.
- **UI & Body (`--font-sans`):** Switzer (weights 400, 500, 600) at `-0.02em` tracking for functional controls, catalog descriptions, and studio rails.
- **Technical Readouts (`--font-mono`):** IBM Plex Mono / JetBrains Mono with `tabular-nums` for `RES`, `SEED`, `MS`, and catalog indices (`01`..`34`).

## Shapes, Elevation & Copy Rules

- **Radius Split:** Containers and framed cards use `16px` (`rounded-2xl`); interactive buttons and inputs use `6px` (`rounded-md`); status pills and theme toggles use `999px` (`rounded-full`).
- **Elevation:** Zero drop shadows on cards. Hierarchy comes from `#000000` -> `#050607` surface contrast and `1px` borders, plus inverted `#ffffff` primary buttons on black.
- **Copywriting:** Zero em dashes (`—`) anywhere in UI copy, titles, or manifest strings.

## Phase 2 ReactBits Shader Backlog

- `Dither-TS-TW` for `04 DITHER` (`/tool/dither`)
- `MetallicPaint-TS-TW` for `16D Y2K CHROME` (`/tool/y2k-chrome`)
- `Noise-TS-TW` for `08B GRAIN & PAPER` (`/tool/grain-paper`)
- `Crosshair-TS-TW` for `17 CV HUD` and `18 SWISS GRID`
- `PixelTransition-TS-TW` for `CanvasStage` demo and before/after transitions
- `RippleGrid-TS-TW` / `ChromaGrid-TS-TW` for `06 RGB SPLIT` and `10 LIQUID WARP`

## Interaction States & Motion

All interactive controls in the Studio inspector (`ParamControls`) and stage (`CanvasStage`) follow consistent state feedback, keyboard navigation, and motion rules.

### Component State Matrix

| Family | Default | Hover | Focus-Visible | Active / Selected | Disabled / N/A |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Collapsible Group Headers** | `--ink-primary` uppercase mono, `+` / `-` toggle | `80%` opacity | Browser focus ring | Expanded reveals controls; collapsed hides children | N/A |
| **Segmented Controls** | `--bg-surface` with `--border-strong`, `--ink-secondary` | `--ink-primary` label | `2px` `--accent` outline | Inverted `--ink-primary` fill, `--bg-page` text, `600` weight | Hidden via `visibleWhen` when parent mode excludes it |
| **Range Sliders** | `--border-hairline` track, `--ink-primary` range & thumb | Thumb scales `1.1x` | `2px` `--accent` ring on thumb | Drag updates live preview; double-click label or click badge resets to default | N/A (always clamped to `[min, max]` step) |
| **Color Swatches & Picker** | Circular swatch (`--border-strong`) + hex readout | Border shifts to `--ink-primary` | `2px` `--accent` ring | Selected swatch ring + popover hex editor | Hidden via `visibleWhen` (e.g. `paperColor` in `overlay` mode) |
| **Switches (Toggles)** | `--border-strong` track, left `--bg-page` thumb | Track contrast shift | `2px` `--accent` ring | `--ink-primary` track, thumb translates `16px` right | Hidden via `visibleWhen` |
| **Text / Multiline Inputs** | `--bg-elevated` surface, `--border-strong` border | `--border-strong` | `--accent` border highlight | Immediate debounced re-render on canvas | Hidden via `visibleWhen` (e.g. `headline` when `showHeadline` is off) |
| **Preset Chips** | `--bg-surface` pill/card with title & subtitle | `--border-strong` highlight | `2px` `--accent` ring | Applies preset params and snapshots undo history | N/A |
| **Export Actions** | Primary inverted button (`--ink-primary` fill) | Subtle opacity shift | `2px` `--accent` ring | Triggers worker render (`export.worker.ts`) | Disabled while an export is in flight (prevents duplicate submissions) |

### System & Async States
- **Loading / Scanning**: `ScanOverlay` renders scan telemetry while `scan.worker.ts` computes saliency/cells; sliders stay interactive using the last completed mask.
- **Empty State**: With no source image loaded, `CanvasStage` presents demo loaders and dropzone prompt; `poster` mode effects like `18 SWISS GRID` remain directly previewable on archival paper stock.
- **Error & Recovery**: Invalid or corrupt URL hash presets return `null` cleanly and fall back to defaults with a toast notice; out-of-range numeric inputs clamp and snap to schema step via `sanitizeParams`.
- **Success**: Preset apply, undo/redo, and export completion emit non-blocking status feedback via `Toast`.

### Keyboard Operation & Motion Tokens
- **Keyboard**: `Tab` / `Shift+Tab` moves focus in inspector order; `ArrowLeft` / `ArrowRight` adjust focused sliders by one `step`; `Space` / `Enter` toggle switches and segmented options; `Space` or `R` (outside text inputs) randomizes the layer seed; `Ctrl/Cmd + Z` and `Ctrl/Cmd + Shift + Z` undo/redo; `Escape` closes popovers and Effect Picker.
- **Motion**: Micro-transitions (`transition-colors`, `transition-transform`) use `120ms` ease-out. All animations respect `@media (prefers-reduced-motion: reduce)` by suppressing scale and translation transitions.
