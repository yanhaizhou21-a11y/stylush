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
