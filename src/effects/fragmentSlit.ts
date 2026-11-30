import {
  runSubdivisionScan,
  samplePerimeterBgColor,
} from '../core/scannerAlgorithms';
import type {
  Effect,
  EffectContext,
  EffectPreset,
  MaskCell,
  ParamSchema,
} from '../core/types';

export interface FragmentSlitParams extends Record<string, unknown> {
  splitMode: 'bsp' | 'quad';
  maxDepth: number;
  sensitivity: number;
  minCellSize: number;
  isolateBg: boolean;
  bgThreshold: number;
  voidColor: string;
  showGrid: boolean;

  smearRatio: number;
  smearDir: 'horizontal' | 'vertical' | 'mixed';
  sampleMode: 'center' | 'edge' | 'average' | 'sorted';
  contrast: number;
  shift: number;

  typeEnabled: boolean;
  typeDensity: number;
  typeScale: number;
  typeColor: 'ink' | 'auto' | 'light';
  showIndex: boolean;
  wordCorpus: string;
}

export const FRAGMENT_SLIT_DEFAULTS: FragmentSlitParams = {
  splitMode: 'bsp',
  maxDepth: 6,
  sensitivity: 68,
  minCellSize: 34,
  isolateBg: true,
  bgThreshold: 34,
  voidColor: '#ffffff',
  showGrid: false,

  smearRatio: 52,
  smearDir: 'horizontal',
  sampleMode: 'center',
  contrast: 115,
  shift: 0,

  typeEnabled: true,
  typeDensity: 62,
  typeScale: 1.0,
  typeColor: 'ink',
  showIndex: true,
  wordCorpus:
    'DIGITAL FRAGMENTATION THROUGH BOUNDARIES PIXELS WHERE CHAOS MEETS ORDER ACROSS AXIS OF LIGHT TRANSFORMING ORDINARY INTO STRUCTURAL POETRY STATIC SHADOW ALGORITHMIC SUBDIVISION PERCEPTION EVERY GEOMETRY VISUAL',
};

export const FRAGMENT_SLIT_SCHEMA: ParamSchema<FragmentSlitParams> = {
  splitMode: {
    type: 'segmented',
    group: 'Scan & Grid',
    label: 'Subdivision Structure',
    triggersScan: true,
    options: [
      { value: 'bsp', label: 'Asymmetric BSP' },
      { value: 'quad', label: 'Pure Quadtree' },
    ],
  },
  maxDepth: {
    type: 'slider',
    group: 'Scan & Grid',
    label: 'Scan Depth',
    min: 3,
    max: 8,
    step: 1,
    triggersScan: true,
  },
  sensitivity: {
    type: 'slider',
    group: 'Scan & Grid',
    label: 'Edge / Detail Sensitivity',
    min: 10,
    max: 95,
    step: 1,
    unit: '%',
    triggersScan: true,
  },
  minCellSize: {
    type: 'slider',
    group: 'Scan & Grid',
    label: 'Min Cell Size',
    min: 18,
    max: 96,
    step: 2,
    unit: 'px',
    triggersScan: true,
  },
  isolateBg: {
    type: 'toggle',
    group: 'Scan & Grid',
    label: 'Object Isolation Mask',
    description: 'Auto-separates subject from backdrop',
    triggersScan: true,
  },
  bgThreshold: {
    type: 'slider',
    group: 'Scan & Grid',
    label: 'Isolation Threshold',
    min: 5,
    max: 90,
    step: 1,
    triggersScan: true,
  },
  voidColor: {
    type: 'color',
    group: 'Scan & Grid',
    label: 'Backdrop Void Color',
    swatches: [
      { value: '#ffffff', label: 'Pure White' },
      { value: '#f4f4f0', label: 'Warm Gallery' },
      { value: '#09090b', label: 'Darkroom Void' },
    ],
  },
  showGrid: {
    type: 'toggle',
    group: 'Scan & Grid',
    label: 'Show Telemetry Gridlines',
  },

  smearRatio: {
    type: 'slider',
    group: 'Fragment',
    label: 'Fragmentation Ratio',
    min: 0,
    max: 100,
    step: 1,
    unit: '%',
  },
  smearDir: {
    type: 'segmented',
    group: 'Fragment',
    label: 'Stretch Axis',
    options: [
      { value: 'horizontal', label: 'Horizontal' },
      { value: 'vertical', label: 'Vertical' },
      { value: 'mixed', label: 'Mixed' },
    ],
  },
  sampleMode: {
    type: 'select',
    group: 'Fragment',
    label: 'Row Sampling Method',
    options: [
      { value: 'center', label: 'Center Slit Column (Crisp Bands)' },
      { value: 'edge', label: 'Leading Edge Column' },
      { value: 'average', label: 'Row Color Average (Smooth Gradient)' },
      { value: 'sorted', label: 'Luminance Banding' },
    ],
  },
  contrast: {
    type: 'slider',
    group: 'Fragment',
    label: 'Band Crispness / Contrast',
    min: 80,
    max: 160,
    step: 5,
    unit: '%',
  },
  shift: {
    type: 'slider',
    group: 'Fragment',
    label: 'Cell Displacement',
    min: 0,
    max: 16,
    step: 1,
    unit: 'px',
  },

  typeEnabled: {
    type: 'toggle',
    group: 'Typography',
    label: 'Swiss Generative Type',
  },
  typeDensity: {
    type: 'slider',
    group: 'Typography',
    label: 'Label Density',
    min: 0,
    max: 100,
    step: 2,
    unit: '%',
  },
  typeScale: {
    type: 'slider',
    group: 'Typography',
    label: 'Type Scale',
    min: 0.6,
    max: 1.8,
    step: 0.05,
    format: (v) => `${v.toFixed(2)}×`,
  },
  typeColor: {
    type: 'select',
    group: 'Typography',
    label: 'Ink Mode',
    options: [
      { value: 'ink', label: 'Editorial Dark Ink (#18181b)' },
      { value: 'auto', label: 'Adaptive Auto-Contrast' },
      { value: 'light', label: 'Pure White (#ffffff)' },
    ],
  },
  showIndex: {
    type: 'toggle',
    group: 'Typography',
    label: 'Index Coordinates (1→, 2→)',
  },
  wordCorpus: {
    type: 'text',
    group: 'Typography',
    label: 'Generative Text Corpus',
    multiline: true,
    rows: 5,
  },
};

export const FRAGMENT_SLIT_PRESETS: ReadonlyArray<EffectPreset<FragmentSlitParams>> = [
  {
    id: 'editorial',
    label: 'Editorial Cutout',
    subtitle: 'White void + slit bands',
    params: {
      splitMode: 'bsp',
      maxDepth: 6,
      sensitivity: 68,
      minCellSize: 34,
      isolateBg: true,
      bgThreshold: 34,
      voidColor: '#ffffff',
      showGrid: false,
      smearRatio: 52,
      smearDir: 'horizontal',
      sampleMode: 'center',
      contrast: 115,
      shift: 0,
      typeEnabled: true,
      typeDensity: 62,
      typeScale: 1.0,
      typeColor: 'ink',
      showIndex: true,
    },
  },
  {
    id: 'botanical',
    label: 'Full-Bleed Glitch',
    subtitle: 'Dense floral smear',
    params: {
      splitMode: 'bsp',
      maxDepth: 7,
      sensitivity: 78,
      minCellSize: 24,
      isolateBg: false,
      bgThreshold: 20,
      voidColor: '#ffffff',
      showGrid: false,
      smearRatio: 64,
      smearDir: 'horizontal',
      sampleMode: 'center',
      contrast: 120,
      shift: 0,
      typeEnabled: true,
      typeDensity: 54,
      typeScale: 0.95,
      typeColor: 'auto',
      showIndex: true,
    },
  },
  {
    id: 'minimal',
    label: 'Swiss Minimal',
    subtitle: 'Macro blocks + type',
    params: {
      splitMode: 'quad',
      maxDepth: 5,
      sensitivity: 48,
      minCellSize: 56,
      isolateBg: true,
      bgThreshold: 38,
      voidColor: '#f4f4f0',
      showGrid: false,
      smearRatio: 40,
      smearDir: 'horizontal',
      sampleMode: 'average',
      contrast: 105,
      shift: 0,
      typeEnabled: true,
      typeDensity: 45,
      typeScale: 1.25,
      typeColor: 'ink',
      showIndex: true,
    },
  },
  {
    id: 'datascan',
    label: 'CV Telemetry',
    subtitle: 'Wireframe + fine scan',
    params: {
      splitMode: 'quad',
      maxDepth: 7,
      sensitivity: 84,
      minCellSize: 22,
      isolateBg: true,
      bgThreshold: 30,
      voidColor: '#09090b',
      showGrid: true,
      smearRatio: 48,
      smearDir: 'mixed',
      sampleMode: 'edge',
      contrast: 125,
      shift: 2,
      typeEnabled: true,
      typeDensity: 70,
      typeScale: 0.85,
      typeColor: 'light',
      showIndex: true,
    },
  },
];

// Cache decoded pixel buffer per ImageBitmap to avoid GPU->CPU readback on every slider drag.
const imageDataCache = new WeakMap<ImageBitmap, ImageData>();

function getSourceImageData(source: ImageBitmap): ImageData {
  const cached = imageDataCache.get(source);
  if (cached) return cached;

  const tmp = new OffscreenCanvas(source.width, source.height);
  const tmpCtx = tmp.getContext('2d', { willReadFrequently: true });
  if (!tmpCtx) {
    throw new Error('Failed to acquire 2D context for source readback');
  }
  tmpCtx.drawImage(source, 0, 0);
  const imgData = tmpCtx.getImageData(0, 0, source.width, source.height);
  imageDataCache.set(source, imgData);
  return imgData;
}

function renderSlitSmearCell(
  ctx: OffscreenCanvasRenderingContext2D,
  cell: MaskCell,
  dx: number,
  dy: number,
  dir: 'horizontal' | 'vertical',
  sampleMode: FragmentSlitParams['sampleMode'],
  srcData: Uint8ClampedArray,
  imgW: number,
  imgH: number,
  contrastFactor: number,
): void {
  const { x, y, w, h } = cell;
  if (w <= 0 || h <= 0) return;

  const clampColor = (v: number): number => {
    const adjusted = (v - 128) * contrastFactor + 128;
    return adjusted < 0 ? 0 : adjusted > 255 ? 255 : adjusted | 0;
  };

  if (dir === 'horizontal') {
    const sampleX =
      sampleMode === 'edge'
        ? Math.min(imgW - 1, x + 2)
        : Math.min(imgW - 1, Math.floor(x + w * (0.25 + cell.rand3 * 0.5)));

    const rows: Array<{ r: number; g: number; b: number; lum: number }> = [];
    for (let ry = 0; ry < h; ry++) {
      const py = Math.min(imgH - 1, y + ry);
      let r: number;
      let g: number;
      let b: number;

      if (sampleMode === 'average') {
        let rs = 0;
        let gs = 0;
        let bs = 0;
        let cnt = 0;
        const step = Math.max(1, Math.floor(w / 12));
        for (let rx = 0; rx < w; rx += step) {
          const px = Math.min(imgW - 1, x + rx);
          const idx = (py * imgW + px) * 4;
          rs += srcData[idx];
          gs += srcData[idx + 1];
          bs += srcData[idx + 2];
          cnt++;
        }
        r = rs / cnt;
        g = gs / cnt;
        b = bs / cnt;
      } else {
        const idx = (py * imgW + sampleX) * 4;
        r = srcData[idx];
        g = srcData[idx + 1];
        b = srcData[idx + 2];
      }

      rows.push({
        r: clampColor(r),
        g: clampColor(g),
        b: clampColor(b),
        lum: 0.299 * r + 0.587 * g + 0.114 * b,
      });
    }

    if (sampleMode === 'sorted') {
      rows.sort((a, b) => a.lum - b.lum);
    }

    for (let ry = 0; ry < h; ry++) {
      const col = rows[ry];
      ctx.fillStyle = `rgb(${col.r},${col.g},${col.b})`;
      ctx.fillRect(x + dx, y + dy + ry, w, 1.15);
    }
  } else {
    // Vertical slit-scan bands (1:1 parity with reference/object pattern.html L1050-1065)
    const sampleY =
      sampleMode === 'edge'
        ? Math.min(imgH - 1, y + 2)
        : Math.min(imgH - 1, Math.floor(y + h * (0.25 + cell.rand3 * 0.5)));

    for (let rx = 0; rx < w; rx++) {
      const px = Math.min(imgW - 1, x + rx);
      const idx = (sampleY * imgW + px) * 4;
      const r = clampColor(srcData[idx]);
      const g = clampColor(srcData[idx + 1]);
      const b = clampColor(srcData[idx + 2]);
      ctx.fillStyle = `rgb(${r},${g},${b})`;
      ctx.fillRect(x + dx + rx, y + dy, 1.15, h);
    }
  }
}

function renderTypographyLayer(
  ctx: OffscreenCanvasRenderingContext2D,
  cells: ReadonlyArray<MaskCell>,
  canvasHeight: number,
  params: FragmentSlitParams,
): void {
  const words = params.wordCorpus.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return;

  const densityProb = params.typeDensity / 100;
  let labelIndex = 1;

  const ordered = [...cells].sort((a, b) => {
    const rowDiff = Math.floor(a.y / 80) - Math.floor(b.y / 80);
    return rowDiff !== 0 ? rowDiff : a.x - b.x;
  });

  for (let i = 0; i < ordered.length; i++) {
    const c = ordered[i];
    if (c.w < 30 || c.h < 28) continue;

    const isNearSubject =
      !c.isBackground || (c.rand2 < 0.22 && c.y < canvasHeight * 0.55);
    if (!isNearSubject) continue;
    if (c.rand3 > densityProb) continue;

    const word = words[(labelIndex - 1) % words.length].toUpperCase();
    const baseFontSize = Math.max(
      9,
      Math.min(20, Math.floor(Math.min(c.w, c.h) * 0.165)),
    );
    const fontSize = Math.round(baseFontSize * params.typeScale);
    const padX = Math.max(4, Math.floor(c.w * 0.06));
    const padY = Math.max(4, Math.floor(c.h * 0.05));

    let ink = '#18181b';
    if (params.typeColor === 'light') {
      ink = '#ffffff';
    } else if (params.typeColor === 'auto') {
      const bgLum = c.isBackground
        ? params.voidColor === '#09090b'
          ? 12
          : 245
        : c.stats.meanLum;
      ink = bgLum < 120 ? '#fafafa' : '#18181b';
    } else if (c.isBackground && params.voidColor === '#09090b') {
      ink = '#fafafa';
    }

    ctx.save();
    ctx.beginPath();
    ctx.rect(c.x, c.y, c.w, c.h);
    ctx.clip();

    ctx.fillStyle = ink;
    ctx.font = `700 ${fontSize}px Inter, system-ui, sans-serif`;
    ctx.textBaseline = 'top';
    ctx.fillText(word, c.x + padX, c.y + padY);

    if (params.showIndex) {
      const idxSize = Math.max(7, Math.round(fontSize * 0.62));
      ctx.font = `600 ${idxSize}px "JetBrains Mono", monospace`;
      const arrow = labelIndex % 3 !== 0 ? '→' : '';
      ctx.fillText(`${labelIndex}${arrow}`, c.x + padX, c.y + padY + fontSize + 2);
    }

    ctx.restore();
    labelIndex++;
  }
}

export const fragmentSlitEffect: Effect<FragmentSlitParams> = {
  id: 'fragmentSlit',
  name: 'Fragment Slit-Scan',
  category: 'pixel',
  scanAlgorithm: 'subdivision',
  params: FRAGMENT_SLIT_SCHEMA,
  defaults: FRAGMENT_SLIT_DEFAULTS,
  presets: FRAGMENT_SLIT_PRESETS,

  render(ctx: EffectContext<FragmentSlitParams>): void {
    const outCtx = ctx.out.getContext('2d');
    if (!outCtx) return;

    const W = ctx.source.width;
    const H = ctx.source.height;
    const { params, scope } = ctx;

    const srcImageData = getSourceImageData(ctx.source);
    const srcData = srcImageData.data;

    let cells: ReadonlyArray<MaskCell>;
    if (ctx.mask && ctx.mask.algorithm === 'subdivision') {
      if (ctx.mask.width === W && ctx.mask.height === H) {
        cells = ctx.mask.cells;
      } else {
        const sx = W / Math.max(1, ctx.mask.width);
        const sy = H / Math.max(1, ctx.mask.height);
        cells = ctx.mask.cells.map((c) => ({
          ...c,
          x: Math.floor(c.x * sx),
          y: Math.floor(c.y * sy),
          w: Math.ceil(c.w * sx),
          h: Math.ceil(c.h * sy),
        }));
      }
    } else {
      const bgSample = samplePerimeterBgColor(srcData, W, H);
      const fallbackMask = runSubdivisionScan(srcData, W, H, bgSample, {
        seed: Math.floor(ctx.rng() * 100000) || 4091,
        splitMode: params.splitMode,
        maxDepth: params.maxDepth,
        sensitivity: params.sensitivity,
        minCellSize: params.minCellSize,
        isolateBg: params.isolateBg,
        bgThreshold: params.bgThreshold,
      });
      cells = fallbackMask.cells;
    }

    outCtx.clearRect(0, 0, ctx.out.width, ctx.out.height);

    // If out canvas differs from source (e.g. stacked with inlineCutout), scale/fit cleanly
    outCtx.save();
    if (ctx.out.width !== W || ctx.out.height !== H) {
      const scaleX = ctx.out.width / W;
      const scaleY = ctx.out.height / H;
      outCtx.scale(scaleX, scaleY);
    }

    if (scope !== 'subject') {
      outCtx.fillStyle = params.voidColor;
      outCtx.fillRect(0, 0, W, H);
    }

    const contrastFactor = params.contrast / 100;
    const smearProb = params.smearRatio / 100;

    for (let i = 0; i < cells.length; i++) {
      const c = cells[i];

      if (scope === 'background' && !c.isBackground) {
        continue;
      }

      if (c.isBackground) {
        if (params.showGrid) {
          outCtx.strokeStyle = 'rgba(161, 161, 170, 0.22)';
          outCtx.lineWidth = 1;
          outCtx.strokeRect(c.x + 0.5, c.y + 0.5, c.w - 1, c.h - 1);
        }
        continue;
      }

      const dx = params.shift > 0 ? Math.round((c.rand2 - 0.5) * 2 * params.shift) : 0;
      const dy = params.shift > 0 ? Math.round((c.rand3 - 0.5) * 2 * params.shift) : 0;
      const doSmear = c.rand < smearProb;

      outCtx.save();
      if (scope === 'per-cell') {
        outCtx.beginPath();
        outCtx.rect(c.x + dx, c.y + dy, c.w, c.h);
        outCtx.clip();
      }

      if (!doSmear) {
        outCtx.drawImage(ctx.source, c.x, c.y, c.w, c.h, c.x + dx, c.y + dy, c.w, c.h);
      } else {
        let dir: 'horizontal' | 'vertical' =
          params.smearDir === 'vertical' ? 'vertical' : 'horizontal';
        if (params.smearDir === 'mixed') {
          dir = c.rand2 < 0.72 ? 'horizontal' : 'vertical';
        }
        renderSlitSmearCell(
          outCtx,
          c,
          dx,
          dy,
          dir,
          params.sampleMode,
          srcData,
          W,
          H,
          contrastFactor,
        );
      }

      outCtx.restore();

      if (params.showGrid) {
        outCtx.strokeStyle = 'rgba(56, 189, 248, 0.45)';
        outCtx.lineWidth = 1;
        outCtx.strokeRect(c.x + dx + 0.5, c.y + dy + 0.5, c.w - 1, c.h - 1);
      }
    }

    if (params.typeEnabled && scope !== 'background') {
      const typeCells =
        scope === 'subject' ? cells.filter((c) => !c.isBackground) : cells;
      renderTypographyLayer(outCtx, typeCells, H, params);
    }

    outCtx.restore();
  },
};
