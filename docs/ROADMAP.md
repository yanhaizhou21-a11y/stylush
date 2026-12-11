# Stylush Roadmap

Phase 1 delivers the core engine, shared worker scanner, faithful ports of `fragmentSlit` and `inlineCutout`, studio UI shell, worker PNG export (1x/2x/4x), IndexedDB presets, and URL hash sharing.

The following phases are backlog (do not build until Phase 1 is complete and approved):

## Phase 2 — Pixel & Color Effects (WebGL2 GLSL)
- Halftone (dot, line, CMYK rosette, mezzotint)
- Dithering (Floyd–Steinberg, Atkinson, Bayer, 1-bit Mac look)
- Pixel sorting (by luminance/hue, threshold mask)
- RGB split / chromatic aberration
- Duotone / gradient map
- Grain + paper texture + film noise
- ASCII / text-mode render
- Risograph (spot colors, misregistration, overprint multiply, grain)

## Phase 3 — Distort & Line Effects
- Displacement / wave / liquid / ripple / glass refraction
- Datamosh slices, scanline, VHS/CRT, photocopy/xerox
- Contour / topographic lines from luminance
- Line-scan (Joy Division), hatching, stippling
- Voronoi mosaic, Delaunay low-poly
- Kaleidoscope, mirror tile, radial zoom, echo/ghost trail
- Edge detect, thermal, cyanotype/blueprint
- Die-cut sticker outline (white outline + shadow around subject cutout)

## Phase 4 — Type Effects (Poster Core)
- Image-in-text mask
- Text on path / radial ring
- Repeat-echo typographic tunnel
- Stroke-repeat outline type
- Variable-font stretch / warp (bulge, pinch)
- Y2K chrome / liquid metal type
- 3D extrude
- Subject-over-headline depth layer (cutout over headline)

## Phase 5 — Backgrounds, Overlays & System
- Aura / mesh / grainy noise gradients
- Frosted glass panel
- Bauhaus / Swiss grid layout generator
- CV telemetry HUD (bounding boxes, crosshairs, tracked points, data labels)
- Slit-scan variants (radial, diagonal, time-offset)
- Animated export (WebM / MP4 via MediaRecorder / WebCodecs)
- Layered PSD export (`ag-psd`: subject cutout, effect layer, text layer, bg separate)
- Real in-browser segmentation (`@mediapipe/tasks-vision`)
- Batch preset apply (one preset across multiple images)
- Randomize seed & exploration workflow

## Phase 6: Generative Expansion, Type SDF Upgrades & Studio Workbench
- Shared Web Worker Structure Tensor + Saliency Lobe field (`src/core/structureField.ts`)
- New effects: `25 BIO CONTOURS`, `26 MICROETCHING`, `27 GILDED NOCTURNE`
- Core Poster Display Type upgrades (`Y2K Chrome`, `3D Extrude`, `Type Warp`, `Type Mask`, `Depth Headline`) with 2x supersampled Euclidean SDF
- Studio UI rebuild (Light Workbench + Darkroom dual themes, live-editable Overlay Cards, Brand Kit + Guidelines Sheet, 20-orb + 12 two-tone + multi-stop Gradient library)
- Active engineering logs tracked in `docs/daily/README.md`
