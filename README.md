# Stylush

**Free, no-signup, 100% client-side generative graphic-effect studio for image and poster designers.**

Load any image, stack non-destructive generative effects (WebGL2 GLSL & Canvas 2D), and export production-ready **1×/2×/4× PNG**, **layered PSD**, **animated WebM loops**, or **batch-processed PNGs** to drop straight into Photoshop, Affinity, or Photopea. Your original file is never modified and nothing ever leaves your browser.

![TypeScript Strict](https://img.shields.io/badge/TypeScript-Strict-3178C6?style=flat-square)
![WebGL2 + Canvas 2D](https://img.shields.io/badge/Renderer-WebGL2%20%2B%20Canvas%202D-0EA5E9?style=flat-square)
![Offline PWA](https://img.shields.io/badge/Offline-PWA%20Ready-10B981?style=flat-square)
![43 Live Effects](https://img.shields.io/badge/Effects-43%20Live-18181B?style=flat-square)
![License: MIT](https://img.shields.io/badge/License-MIT-52525B?style=flat-square)

---

## Key Capabilities

- **43 Live Effects Across 5 Categories** — Browse effects in a hover-preview index (`IndexView`) or stack them in the Studio via a category-grouped visual swatch picker (`Pixel`, `Type`, `Color`, `Distort`, `Overlay`).
- **Non-Destructive Layer Stack** — Reorder layers, toggle visibility, adjust opacity, switch blend modes (`normal`, `multiply`, `screen`, `overlay`), and scope effects to `whole`, `subject`, `background`, or `per-cell`.
- **Deterministic & Shareable** — Powered by a seeded Mulberry32 PRNG (`src/core/rng.ts`): the same seed and parameters always produce identical pixels. Save presets to IndexedDB (`idb-keyval`) or share states via URL hash.
- **Off-Main-Thread Compute** — Saliency + BSP/quadtree scanning (`scan.worker.ts`) and hi-res PNG rendering (`export.worker.ts`) run in Web Workers with `OffscreenCanvas` and Comlink so sliders stay responsive.
- **Pro Export Pipeline** —
  - **PNG**: `1×`, `2×`, and `4×` worker-rendered exports.
  - **Layered PSD**: `ag-psd` export preserving `Original Source`, each effect layer (name, opacity, visibility, blend mode), and an optional `Subject Cutout` layer.
  - **WebM Loop**: 24-frame deterministic seed-stepped animation capture via `MediaRecorder`.
  - **Batch Apply**: Apply your current layer stack across multiple images at once without mutating the active studio canvas.
- **100% Private & Offline-First** — No backend, no auth, no analytics, no runtime CDN calls. Self-hosted `@fontsource/inter` and `@fontsource/jetbrains-mono` fonts, build-time Tailwind CSS v4, and `vite-plugin-pwa` offline precaching.

---

## Effect Catalog (43 Live Effects)

### Pixel (4)
| # | Effect | ID | Description |
| --- | --- | --- | --- |
| `01` | **Fragment Slit** | `fragmentSlit` | Saliency quadtree/BSP subdivision with slit-scan pixel smear & Swiss index typography |
| `03` | **Halftone** | `halftone` | Dot, line, CMYK rosette, and mezzotint screens |
| `04` | **Dither** | `dither` | Floyd-Steinberg, Atkinson, Bayer, and 1-bit Mac bitmaps |
| `05` | **Pixel Sort** | `pixelSort` | Luminance and hue-thresholded streak sorting |

### Type (12)
| # | Effect | ID | Description |
| --- | --- | --- | --- |
| `02` | **Inline Cutout** | `inlineCutout` | Saliency cutouts embedded inline inside `[]` typography slots (draggable) |
| `09` | **ASCII Mode** | `ascii` | Monospace glyph density matrix driven by luminance |
| `15` | **Type Mask** | `imageInText` | Poster headline clipping and image-in-text fill |
| `15B` | **Radial Type** | `radialType` | Concentric orbital text rings and Swiss seals |
| `16` | **Echo Tunnel** | `echoTunnel` | Repeat-step typographic depth and perspective trails |
| `16B` | **Stroke Repeat** | `strokeRepeat` | Stacked outline headline ribs over poster photography |
| `16C` | **Type Warp** | `typeWarp` | WebGL2 bulge, pinch, wave, and variable type stretch |
| `16D` | **Y2K Chrome** | `chromeType` | Liquid metal beveled type with horizon reflections |
| `16E` | **3D Extrude** | `extrudeType` | Shaded directional isometric block typography |
| `16F` | **Depth Headline** | `depthHeadline` | Subject-over-headline magazine cover composite |
| `18B` | **Rebus** | `rebus` | Editorial typography with inline geometric SVG icon tokens |
| `18C` | **Modular Type** | `modularType` | Metaball 5x5 and pixel-serif grid typography |

### Color (8)
| # | Effect | ID | Description |
| --- | --- | --- | --- |
| `06` | **RGB Split** | `rgbSplit` | Chromatic channel aberration and radial fringe |
| `07` | **Duotone** | `duotone` | Two-ink gradient maps and tonal posterization |
| `08` | **Risograph** | `risograph` | Spot-ink overprint multiply, misregistration, and grain |
| `08B` | **Grain & Paper** | `grain` | 35mm silver halide noise, paper fibers, and vignette |
| `13C` | **Edge & Thermal** | `edgeThermal` | Sobel edge trace, FLIR thermal heat, and cyanotype sun-print |
| `17A` | **Aura Gradient** | `auraGradient` | Grainy multi-orb mesh and aura gradient fields |
| `24` | **Solar Cyanotype** | `cyanotype` | Prussian blue photograms, cotton-rag grain, chemical pooling & hand-coated borders |
| `27` | **Gilded Nocturne** | `gildedNocturne` | Matte folk-ink gouache regions, gold-foil flow engravings, and celestial dust |

### Distort (11)
| # | Effect | ID | Description |
| --- | --- | --- | --- |
| `10` | **Liquid Warp** | `displacement` | Wave, ripple, and glass refraction displacement |
| `10B` | **VHS & Xerox** | `vhsXerox` | Tape tracking, CRT phosphor, toner photocopy, and datamosh |
| `11` | **Contour** | `contour` | Topographic elevation lines from luminance |
| `12` | **Line Scan** | `lineScan` | Stacked oscilloscope ridges and hatching |
| `13` | **Voronoi** | `voronoi` | Faceted cellular mosaic and Delaunay low-poly |
| `13B` | **Kaleidoscope** | `kaleidoscope` | Polar prism symmetry, mirror tile, radial zoom, and echo |
| `17C` | **Slit-Scan Variants** | `slitScanVariants` | Radial, diagonal, and time-offset slit smears |
| `18A` | **Fractal Glass** | `fractalGlass` | Refractive crystal tiles, dispersion, and bevel seams |
| `21` | **Op Art** | `opArt` | Kinetic waves, Vasarely spheres, moire rings, and optical posters |
| `25` | **Bio Contours** | `bioContours` | Bioluminescent organic lobes, concentric isolines, and chartreuse rim glow |
| `26` | **Microetching** | `microetching` | Anisotropic reflective neural flow-field tractography and dendritic foil |

### Overlay (8)
| # | Effect | ID | Description |
| --- | --- | --- | --- |
| `14` | **Die-Cut** | `dieCut` | Sticker contour border and shadow around subject |
| `17B` | **Frosted Glass** | `frostedGlass` | Refractive fluted and frosted glass overlay panes |
| `17` | **CV HUD** | `cvTelemetry` | Tracking crosshairs, bounding boxes, and data tags |
| `18` | **Swiss Grid** | `swissGrid` | Modular Bauhaus layout guides and registration marks |
| `19` | **Neo-Brutalism** | `brutalistPoster` | Hard-shadow zine cards, hazard tape, stamps, and raw typography |
| `20` | **Anthropomorphic** | `anthropomorphicPoster` | Flat screenprint mascots, serpentine ribbons, and festival posters |
| `22` | **Acid Graphics** | `acidGraphics` | Rave flyers, wireframe globes, spiky sigils, and stretched type |
| `23` | **Constructivist** | `constructivist` | Diagonal agitprop wedges, sunburst rays, and geometric photomontage |

---

## Architecture

```mermaid
flowchart LR
    Src["Source ImageBitmap (Immutable)"] --> Scan["MaskProvider (scan.worker.ts)"]
    Src --> Render["renderLayerStack (WebGL2 / Canvas 2D)"]
    Scan -->|"Subject / Background / Cells Mask"| Render
    Render --> Stage["CanvasStage (Live Preview)"]
    Render --> Export["Export Pipeline"]
    Export --> PNG["1x/2x/4x PNG (export.worker.ts)"]
    Export --> PSD["Layered PSD (ag-psd)"]
    Export --> WebM["WebM Loop (MediaRecorder)"]
    Export --> Batch["Batch Apply (Multi-Image PNG)"]
```

### Folder Structure

```text
src/
├── catalog/     toolCatalog.ts, previewGenerator.ts
├── core/        types.ts, rng.ts, layerStack.ts, renderer.ts, maskProvider.ts,
│                scannerAlgorithms.ts, webgl2.ts, segmentation.ts, demoImages.ts
├── effects/     one file per effect (43 total) + index.ts registry
├── workers/     scan.worker.ts, export.worker.ts
├── export/      png.ts, psd.ts, video.ts, batch.ts, svg.ts, exportTypes.ts
├── presets/     presetStore.ts (IndexedDB), urlHash.ts
├── state/       studioStore.ts (Zustand + undo/redo history)
└── ui/          IndexView.tsx, StudioView.tsx, CanvasStage.tsx, LayerList.tsx,
                 EffectPicker.tsx, ParamControls.tsx, PresetPanel.tsx, ScanOverlay.tsx
reference/       original HTML prototypes (read-only)
docs/            ROADMAP.md
```

### Adding a New Effect (Plugin Contract)

**Rule: one effect per file, add an effect without touching core.**

1. Create `src/effects/myEffect.ts` implementing `Effect<P>` from [src/core/types.ts](file:///d:/PRJOCET/Stylush/src/core/types.ts). Parameter controls (`slider`, `select`, `segmented`, `toggle`, `text`, `color`) are auto-generated from `params: ParamSchema<P>`:

```ts
import type { Effect } from '../core/types';

export interface MyParams extends Record<string, unknown> {
  amount: number;
}

export const myEffect: Effect<MyParams> = {
  id: 'myEffect',
  name: 'My Effect',
  category: 'pixel',
  defaults: { amount: 50 },
  params: {
    amount: { type: 'slider', group: 'Controls', label: 'Amount', min: 0, max: 100, step: 1 },
  },
  render(ctx) {
    // Render deterministically using ctx.source, ctx.mask, ctx.params, ctx.rng, and ctx.out
  },
};
```

2. Register it in [src/effects/index.ts](file:///d:/PRJOCET/Stylush/src/effects/index.ts) and add its metadata entry in [src/catalog/toolCatalog.ts](file:///d:/PRJOCET/Stylush/src/catalog/toolCatalog.ts).

---

## Keyboard Shortcuts (Studio)

| Shortcut | Action |
| --- | --- |
| `Space` or `R` | Generate new variation (randomize seed & rescan) |
| `Ctrl/Cmd + Z` | Undo |
| `Ctrl/Cmd + Shift + Z` / `Ctrl/Cmd + Y` | Redo |
| `Escape` | Close Effect Picker |

---

## Getting Started

```bash
bun install
bun run dev
```

### Scripts

| Command | Description |
| --- | --- |
| `bun run dev` | Start Vite development server (on Bun) |
| `bun run build` | Run TypeScript check (`tsc -b`) and Vite production + PWA build |
| `bun run preview` | Preview the production build locally |
| `bun run test` | Run the Vitest test suite once (`vitest run`) |
| `bun run test:watch` | Run Vitest in watch mode |

---

## Tech Stack

- **Framework**: React 19, Vite 8, TypeScript (strict mode, zero `any`)
- **State & UI**: Zustand, Tailwind CSS v4 (`@tailwindcss/vite`), Radix UI (`slider`, `select`, `tabs`, `switch`)
- **Graphics & Workers**: WebGL2 GLSL + Canvas 2D, Comlink, `OffscreenCanvas`
- **Export & Storage**: `ag-psd` (layered PSD), `MediaRecorder` (WebM), `idb-keyval` (IndexedDB presets)
- **Offline & Segmentation**: `vite-plugin-pwa`, `@fontsource/inter`, `@fontsource/jetbrains-mono`, `@mediapipe/tasks-vision` (optional local model with deterministic offline saliency fallback)
- **Testing**: Vitest

---

## License

Released under the [MIT License](./LICENSE).
