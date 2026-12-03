import type { Effect, EffectContext, EffectPreset, ParamSchema } from '../core/types';
import { pickContrastInk, wrapTextLines } from './swissGrid';

export type BrutalistSurfaceMode = 'poster' | 'framed' | 'overlay' | 'xerox';
export type BrutalistLayoutPreset = 'manifesto' | 'zine' | 'spec-sheet' | 'web99';
export type BrutalistPhotoTreatment = 'original' | 'grayscale' | 'threshold' | 'duotone';
export type BrutalistHeadlineFont = 'Clash Grotesk' | 'Switzer' | 'IBM Plex Mono';
export type BrutalistHeadlineStyle = 'solid' | 'boxed' | 'outlined' | 'inverted';
export type BrutalistTapeStyle = 'top-bottom' | 'diagonal' | 'bar';

export interface BrutalistPosterParams extends Record<string, unknown> {
  // Surface & Layout
  surfaceMode: BrutalistSurfaceMode;
  layoutPreset: BrutalistLayoutPreset;
  paperColor: string;
  photoTreatment: BrutalistPhotoTreatment;
  grainAmount: number;

  // Brutalist Frames & Shadows
  borderWidth: number;
  shadowOffset: number;
  inkColor: string;
  accentColor: string;
  secondaryColor: string;
  cardCount: number;

  // Display Typography
  showHeadline: boolean;
  headline: string;
  headlineFont: BrutalistHeadlineFont;
  headlineSize: number;
  headlineStyle: BrutalistHeadlineStyle;
  stretchX: number;

  // Badges, Tape & Stamps
  showHazardTape: boolean;
  tapeStyle: BrutalistTapeStyle;
  showStamps: boolean;
  stampText: string;
  stampCount: number;

  // Spec Table & Manifesto Copy
  showSpecTable: boolean;
  manifestoCopy: string;
  showBarcode: boolean;

  // Grid & Margin
  showGrid: boolean;
  gridDensity: number;
  margin: number;
}

const DEFAULT_MANIFESTO =
  'ANTI-DECORATION // EXPOSED STRUCTURE // HARD SHADOW // ZERO POLISH // RAW SIGNAL PRINT ARCHIVE';

export const BRUTALIST_POSTER_DEFAULTS: BrutalistPosterParams = {
  surfaceMode: 'framed',
  layoutPreset: 'manifesto',
  paperColor: '#F2EFE6',
  photoTreatment: 'grayscale',
  grainAmount: 10,

  borderWidth: 4,
  shadowOffset: 10,
  inkColor: '#09090B',
  accentColor: '#FF4D00',
  secondaryColor: '#FACC15',
  cardCount: 3,

  showHeadline: true,
  headline: 'RAW\nBRUTALISM',
  headlineFont: 'Clash Grotesk',
  headlineSize: 104,
  headlineStyle: 'boxed',
  stretchX: 105,

  showHazardTape: true,
  tapeStyle: 'top-bottom',
  showStamps: true,
  stampText: 'RAW // 01',
  stampCount: 2,

  showSpecTable: true,
  manifestoCopy: DEFAULT_MANIFESTO,
  showBarcode: true,

  showGrid: true,
  gridDensity: 8,
  margin: 28,
};

export const BRUTALIST_POSTER_SCHEMA: ParamSchema<BrutalistPosterParams> = {
  // Surface & Layout
  surfaceMode: {
    type: 'segmented',
    group: 'Surface & Layout',
    label: 'Surface Mode',
    options: [
      { value: 'poster', label: 'Poster' },
      { value: 'framed', label: 'Framed' },
      { value: 'overlay', label: 'Overlay' },
      { value: 'xerox', label: 'Xerox' },
    ],
  },
  layoutPreset: {
    type: 'segmented',
    group: 'Surface & Layout',
    label: 'Archetype',
    options: [
      { value: 'manifesto', label: 'Manifesto' },
      { value: 'zine', label: 'Zine' },
      { value: 'spec-sheet', label: 'Spec' },
      { value: 'web99', label: 'Web 99' },
    ],
  },
  paperColor: {
    type: 'color',
    group: 'Surface & Layout',
    label: 'Paper Stock',
    swatches: [
      { value: '#F2EFE6', label: 'CONCRETE' },
      { value: '#FFFFFF', label: 'WHITE' },
      { value: '#E4FF1A', label: 'ACID LIME' },
      { value: '#111113', label: 'CARBON' },
    ],
    visibleWhen: (p) => p.surfaceMode !== 'overlay',
  },
  photoTreatment: {
    type: 'segmented',
    group: 'Surface & Layout',
    label: 'Photo Pass',
    options: [
      { value: 'original', label: 'Color' },
      { value: 'grayscale', label: 'Gray' },
      { value: 'threshold', label: '1-Bit' },
      { value: 'duotone', label: 'Duotone' },
    ],
    visibleWhen: (p) => p.surfaceMode !== 'poster',
  },
  grainAmount: {
    type: 'slider',
    group: 'Surface & Layout',
    label: 'Toner Grain',
    min: 0,
    max: 40,
    step: 2,
    unit: '%',
  },

  // Brutalist Frames & Shadows
  borderWidth: {
    type: 'slider',
    group: 'Brutalist Frames & Shadows',
    label: 'Stroke Width',
    min: 2,
    max: 12,
    step: 1,
    unit: 'px',
  },
  shadowOffset: {
    type: 'slider',
    group: 'Brutalist Frames & Shadows',
    label: 'Hard Shadow',
    min: 0,
    max: 24,
    step: 2,
    unit: 'px',
  },
  inkColor: {
    type: 'color',
    group: 'Brutalist Frames & Shadows',
    label: 'Structure Ink',
    swatches: [
      { value: '#09090B', label: 'BLACK' },
      { value: '#FAFAFA', label: 'CHALK' },
      { value: '#1D4ED8', label: 'COBALT' },
    ],
  },
  accentColor: {
    type: 'color',
    group: 'Brutalist Frames & Shadows',
    label: 'Signal Accent',
    swatches: [
      { value: '#FF4D00', label: 'SAFETY ORANGE' },
      { value: '#D9FF00', label: 'ACID LIME' },
      { value: '#FF2A85', label: 'HYPER PINK' },
      { value: '#2563EB', label: 'HYPERLINK' },
    ],
  },
  secondaryColor: {
    type: 'color',
    group: 'Brutalist Frames & Shadows',
    label: 'Warning Fill',
    swatches: [
      { value: '#FACC15', label: 'HAZARD' },
      { value: '#FFFFFF', label: 'WHITE' },
      { value: '#A3E635', label: 'VOLT' },
      { value: '#18181B', label: 'CARBON' },
    ],
  },
  cardCount: {
    type: 'slider',
    group: 'Brutalist Frames & Shadows',
    label: 'Stacked Cards',
    min: 0,
    max: 6,
    step: 1,
  },

  // Display Typography
  showHeadline: {
    type: 'toggle',
    group: 'Display Typography',
    label: 'Show Headline',
  },
  headline: {
    type: 'text',
    group: 'Display Typography',
    label: 'Headline Copy',
    multiline: true,
    rows: 2,
    placeholder: 'RAW\nBRUTALISM',
    visibleWhen: (p) => Boolean(p.showHeadline),
  },
  headlineFont: {
    type: 'segmented',
    group: 'Display Typography',
    label: 'Typeface',
    options: [
      { value: 'Clash Grotesk', label: 'Clash' },
      { value: 'Switzer', label: 'Switzer' },
      { value: 'IBM Plex Mono', label: 'Mono' },
    ],
    visibleWhen: (p) => Boolean(p.showHeadline),
  },
  headlineSize: {
    type: 'slider',
    group: 'Display Typography',
    label: 'Headline Size',
    min: 40,
    max: 180,
    step: 4,
    unit: 'px',
    visibleWhen: (p) => Boolean(p.showHeadline),
  },
  headlineStyle: {
    type: 'segmented',
    group: 'Display Typography',
    label: 'Type Box',
    options: [
      { value: 'solid', label: 'Raw' },
      { value: 'boxed', label: 'Boxed' },
      { value: 'outlined', label: 'Outline' },
      { value: 'inverted', label: 'Invert' },
    ],
    visibleWhen: (p) => Boolean(p.showHeadline),
  },
  stretchX: {
    type: 'slider',
    group: 'Display Typography',
    label: 'Width Stretch',
    min: 70,
    max: 150,
    step: 5,
    unit: '%',
    visibleWhen: (p) => Boolean(p.showHeadline),
  },

  // Badges, Tape & Stamps
  showHazardTape: {
    type: 'toggle',
    group: 'Badges, Tape & Stamps',
    label: 'Hazard Stripes',
  },
  tapeStyle: {
    type: 'segmented',
    group: 'Badges, Tape & Stamps',
    label: 'Stripe Layout',
    options: [
      { value: 'top-bottom', label: 'Bands' },
      { value: 'diagonal', label: 'Slash' },
      { value: 'bar', label: 'Footer' },
    ],
    visibleWhen: (p) => Boolean(p.showHazardTape),
  },
  showStamps: {
    type: 'toggle',
    group: 'Badges, Tape & Stamps',
    label: 'Sticker Stamps',
  },
  stampText: {
    type: 'text',
    group: 'Badges, Tape & Stamps',
    label: 'Stamp Label',
    multiline: false,
    visibleWhen: (p) => Boolean(p.showStamps),
  },
  stampCount: {
    type: 'slider',
    group: 'Badges, Tape & Stamps',
    label: 'Stamp Count',
    min: 1,
    max: 4,
    step: 1,
    visibleWhen: (p) => Boolean(p.showStamps),
  },

  // Spec Table & Manifesto Copy
  showSpecTable: {
    type: 'toggle',
    group: 'Spec Table & Manifesto Copy',
    label: 'Exposed Spec Table',
  },
  manifestoCopy: {
    type: 'text',
    group: 'Spec Table & Manifesto Copy',
    label: 'Manifesto Text',
    multiline: true,
    rows: 3,
  },
  showBarcode: {
    type: 'toggle',
    group: 'Spec Table & Manifesto Copy',
    label: 'UPC Barcode',
  },

  // Grid & Margin
  showGrid: {
    type: 'toggle',
    group: 'Grid & Margin',
    label: 'Exposed Grid',
  },
  gridDensity: {
    type: 'slider',
    group: 'Grid & Margin',
    label: 'Grid Subdivisions',
    min: 4,
    max: 16,
    step: 2,
    visibleWhen: (p) => Boolean(p.showGrid),
  },
  margin: {
    type: 'slider',
    group: 'Grid & Margin',
    label: 'Outer Margin',
    min: 12,
    max: 72,
    step: 4,
    unit: 'px',
  },
};

export const BRUTALIST_POSTER_PRESETS: ReadonlyArray<EffectPreset<BrutalistPosterParams>> = [
  {
    id: 'raw-zine',
    label: 'Raw Zine',
    subtitle: 'Safety orange hard-shadow boxes on concrete stock',
    params: {
      surfaceMode: 'framed',
      layoutPreset: 'manifesto',
      paperColor: '#F2EFE6',
      photoTreatment: 'grayscale',
      grainAmount: 10,
      borderWidth: 4,
      shadowOffset: 10,
      inkColor: '#09090B',
      accentColor: '#FF4D00',
      secondaryColor: '#FACC15',
      cardCount: 3,
      headline: 'RAW\nBRUTALISM',
      headlineStyle: 'boxed',
      showHazardTape: true,
      tapeStyle: 'top-bottom',
      showStamps: true,
      showSpecTable: true,
      showBarcode: true,
    },
  },
  {
    id: 'acid-rave',
    label: 'Acid Rave',
    subtitle: 'High-voltage lime stock with 1-bit xerox photo frame',
    params: {
      surfaceMode: 'framed',
      layoutPreset: 'zine',
      paperColor: '#E4FF1A',
      photoTreatment: 'threshold',
      grainAmount: 18,
      borderWidth: 5,
      shadowOffset: 12,
      inkColor: '#09090B',
      accentColor: '#FF2A85',
      secondaryColor: '#FFFFFF',
      cardCount: 4,
      headline: 'SYSTEM\nOVERLOAD',
      headlineFont: 'Clash Grotesk',
      headlineSize: 112,
      headlineStyle: 'inverted',
      stretchX: 115,
      showHazardTape: true,
      tapeStyle: 'diagonal',
      stampText: 'LIVE 99',
      stampCount: 3,
    },
  },
  {
    id: 'concrete-spec',
    label: 'Concrete Spec',
    subtitle: 'Technical mono table and duotone frame on chalk white',
    params: {
      surfaceMode: 'framed',
      layoutPreset: 'spec-sheet',
      paperColor: '#FFFFFF',
      photoTreatment: 'duotone',
      grainAmount: 6,
      borderWidth: 3,
      shadowOffset: 6,
      inkColor: '#09090B',
      accentColor: '#2563EB',
      secondaryColor: '#FACC15',
      cardCount: 3,
      headline: 'INDEX // 19\nSPEC SHEET',
      headlineFont: 'IBM Plex Mono',
      headlineSize: 84,
      headlineStyle: 'solid',
      stretchX: 95,
      showHazardTape: false,
      showSpecTable: true,
      showBarcode: true,
      showGrid: true,
      gridDensity: 12,
    },
  },
  {
    id: 'warning-label',
    label: 'Warning Label',
    subtitle: 'Full-bleed xeroxed photo behind caution tape and badges',
    params: {
      surfaceMode: 'xerox',
      layoutPreset: 'manifesto',
      paperColor: '#111113',
      photoTreatment: 'threshold',
      grainAmount: 24,
      borderWidth: 5,
      shadowOffset: 10,
      inkColor: '#09090B',
      accentColor: '#FACC15',
      secondaryColor: '#FF4D00',
      cardCount: 2,
      headline: 'CAUTION\nNO POLISH',
      headlineSize: 108,
      headlineStyle: 'boxed',
      showHazardTape: true,
      tapeStyle: 'top-bottom',
      stampText: 'WARNING',
      stampCount: 2,
    },
  },
  {
    id: 'mono-manifesto',
    label: 'Mono Manifesto',
    subtitle: 'Pure typographic poster with zero photography',
    params: {
      surfaceMode: 'poster',
      layoutPreset: 'manifesto',
      paperColor: '#111113',
      grainAmount: 14,
      borderWidth: 4,
      shadowOffset: 8,
      inkColor: '#FAFAFA',
      accentColor: '#FF4D00',
      secondaryColor: '#FACC15',
      cardCount: 3,
      headline: 'FORM IS\nCONFLICT',
      headlineFont: 'Switzer',
      headlineSize: 120,
      headlineStyle: 'outlined',
      stretchX: 110,
      showHazardTape: true,
      tapeStyle: 'bar',
      showSpecTable: true,
      showBarcode: true,
    },
  },
  {
    id: 'neo-web99',
    label: 'Neo Web 99',
    subtitle: 'Retro OS window chrome with cobalt hyperlink accents',
    params: {
      surfaceMode: 'framed',
      layoutPreset: 'web99',
      paperColor: '#F2EFE6',
      photoTreatment: 'original',
      grainAmount: 4,
      borderWidth: 3,
      shadowOffset: 8,
      inkColor: '#09090B',
      accentColor: '#2563EB',
      secondaryColor: '#D9FF00',
      cardCount: 4,
      headline: 'HTML_1999\nUNTAMED',
      headlineFont: 'IBM Plex Mono',
      headlineSize: 88,
      headlineStyle: 'boxed',
      stretchX: 100,
      showHazardTape: false,
      stampText: 'CLICK HERE',
      stampCount: 2,
      showSpecTable: true,
    },
  },
];

export type BrutalistCardKind = 'photo' | 'accent' | 'secondary' | 'manifesto';

export interface BrutalistCardRect {
  x: number;
  y: number;
  w: number;
  h: number;
  kind: BrutalistCardKind;
  hasWindowBar: boolean;
}

export interface BarcodeBar {
  weight: number;
  filled: boolean;
}

export interface Point2D {
  x: number;
  y: number;
}

/**
 * Generates deterministic brutalist card slots with clear reading zones.
 */
export function generateBrutalistCards(
  width: number,
  height: number,
  margin: number,
  count: number,
  layoutPreset: BrutalistLayoutPreset,
  rng: () => number,
): BrutalistCardRect[] {
  const safeCount = Math.max(0, Math.min(6, Math.round(count)));
  if (safeCount === 0) return [];

  const innerW = Math.max(40, width - margin * 2);
  const innerH = Math.max(40, height - margin * 2);
  const bodyTop = margin + innerH * 0.28;
  const bodyH = innerH * 0.56;

  const presets: BrutalistCardRect[] = [
    {
      x: margin + innerW * (0.04 + rng() * 0.04),
      y: bodyTop + innerH * 0.02,
      w: innerW * (0.52 + rng() * 0.1),
      h: bodyH * (0.64 + rng() * 0.1),
      kind: 'photo',
      hasWindowBar: layoutPreset === 'web99',
    },
    {
      x: margin + innerW * (0.48 + rng() * 0.08),
      y: bodyTop + bodyH * (0.14 + rng() * 0.08),
      w: innerW * (0.42 - rng() * 0.04),
      h: bodyH * (0.44 + rng() * 0.08),
      kind: 'accent',
      hasWindowBar: layoutPreset === 'web99',
    },
    {
      x: margin + innerW * (0.08 + rng() * 0.08),
      y: bodyTop + bodyH * (0.56 + rng() * 0.08),
      w: innerW * (0.58 + rng() * 0.08),
      h: bodyH * (0.34 + rng() * 0.06),
      kind: 'manifesto',
      hasWindowBar: false,
    },
    {
      x: margin + innerW * (0.62 + rng() * 0.06),
      y: bodyTop + bodyH * (0.58 + rng() * 0.08),
      w: innerW * 0.3,
      h: bodyH * 0.3,
      kind: 'secondary',
      hasWindowBar: layoutPreset === 'web99',
    },
    {
      x: margin + innerW * 0.02,
      y: bodyTop + bodyH * 0.38,
      w: innerW * 0.36,
      h: bodyH * 0.24,
      kind: 'secondary',
      hasWindowBar: false,
    },
    {
      x: margin + innerW * 0.44,
      y: bodyTop + bodyH * 0.02,
      w: innerW * 0.46,
      h: bodyH * 0.24,
      kind: 'accent',
      hasWindowBar: layoutPreset === 'web99',
    },
  ];

  return presets.slice(0, safeCount);
}

/**
 * Generates deterministic UPC-style barcode bars from text + seed RNG.
 */
export function generateBarcodeBars(
  seedText: string,
  barCount: number,
  rng: () => number,
): BarcodeBar[] {
  const safeCount = Math.max(8, Math.round(barCount));
  let hash = 2166136261;
  for (let i = 0; i < seedText.length; i++) {
    hash ^= seedText.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }

  const bars: BarcodeBar[] = [];
  for (let i = 0; i < safeCount; i++) {
    const isGuard = i < 2 || i >= safeCount - 2 || i === Math.floor(safeCount / 2);
    const bit = isGuard ? i % 2 === 0 : ((hash >>> (i % 24)) & 1) === 1 || rng() > 0.45;
    const weight = isGuard ? 1 : 1 + Math.floor(rng() * 3);
    bars.push({ weight, filled: bit });
  }
  return bars;
}

/**
 * Generates vertices for a jagged starburst sticker badge.
 */
export function generateStarburstPoints(
  cx: number,
  cy: number,
  outerR: number,
  innerR: number,
  spikes: number,
): Point2D[] {
  const count = Math.max(6, Math.round(spikes)) * 2;
  const pts: Point2D[] = [];
  for (let i = 0; i < count; i++) {
    const angle = (i / count) * Math.PI * 2 - Math.PI * 0.5;
    const r = i % 2 === 0 ? outerR : innerR;
    pts.push({
      x: cx + Math.cos(angle) * r,
      y: cy + Math.sin(angle) * r,
    });
  }
  return pts;
}

function drawCoverImage(
  ctx: OffscreenCanvasRenderingContext2D,
  source: ImageBitmap,
  dx: number,
  dy: number,
  dw: number,
  dh: number,
): void {
  const srcRatio = source.width / Math.max(1, source.height);
  const dstRatio = dw / Math.max(1, dh);
  let sx = 0;
  let sy = 0;
  let sw = source.width;
  let sh = source.height;

  if (srcRatio > dstRatio) {
    sw = source.height * dstRatio;
    sx = (source.width - sw) * 0.5;
  } else {
    sh = source.width / dstRatio;
    sy = (source.height - sh) * 0.5;
  }
  ctx.drawImage(source, sx, sy, sw, sh, dx, dy, dw, dh);
}

function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.trim().replace('#', '');
  const full =
    clean.length === 3
      ? clean
          .split('')
          .map((c) => c + c)
          .join('')
      : clean;
  if (!/^[0-9a-fA-F]{6}$/.test(full)) return [255, 77, 0];
  return [
    parseInt(full.slice(0, 2), 16),
    parseInt(full.slice(2, 4), 16),
    parseInt(full.slice(4, 6), 16),
  ];
}

function drawTreatedPhoto(
  targetCtx: OffscreenCanvasRenderingContext2D,
  source: ImageBitmap,
  dx: number,
  dy: number,
  dw: number,
  dh: number,
  treatment: BrutalistPhotoTreatment,
  darkHex: string,
  lightHex: string,
): void {
  const pw = Math.max(1, Math.round(dw));
  const ph = Math.max(1, Math.round(dh));
  if (treatment === 'original') {
    drawCoverImage(targetCtx, source, dx, dy, dw, dh);
    return;
  }

  const scratch = new OffscreenCanvas(pw, ph);
  const sCtx = scratch.getContext('2d');
  if (!sCtx) {
    drawCoverImage(targetCtx, source, dx, dy, dw, dh);
    return;
  }
  drawCoverImage(sCtx, source, 0, 0, pw, ph);
  const imgData = sCtx.getImageData(0, 0, pw, ph);
  const d = imgData.data;
  const [dr, dg, db] = hexToRgb(darkHex);
  const [lr, lg, lb] = hexToRgb(lightHex);

  for (let i = 0; i < d.length; i += 4) {
    const lum = (0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2]) / 255;
    if (treatment === 'grayscale') {
      const c = Math.max(0, Math.min(255, Math.round((lum - 0.5) * 1.35 * 255 + 128)));
      d[i] = c;
      d[i + 1] = c;
      d[i + 2] = c;
    } else if (treatment === 'threshold') {
      const high = lum > 0.46;
      d[i] = high ? 248 : dr;
      d[i + 1] = high ? 248 : dg;
      d[i + 2] = high ? 248 : db;
    } else {
      const t = Math.max(0, Math.min(1, (lum - 0.1) / 0.8));
      d[i] = Math.round(dr + (lr - dr) * t);
      d[i + 1] = Math.round(dg + (lg - dg) * t);
      d[i + 2] = Math.round(db + (lb - db) * t);
    }
  }
  sCtx.putImageData(imgData, 0, 0);
  targetCtx.drawImage(scratch, dx, dy, dw, dh);
}

function drawHazardBand(
  ctx: OffscreenCanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  darkColor: string,
  brightColor: string,
  borderWidth: number,
): void {
  ctx.save();
  ctx.beginPath();
  ctx.rect(x, y, w, h);
  ctx.clip();

  ctx.fillStyle = brightColor;
  ctx.fillRect(x, y, w, h);

  ctx.fillStyle = darkColor;
  const stripeW = Math.max(8, h * 0.9);
  for (let sx = x - h; sx < x + w + h; sx += stripeW * 2) {
    ctx.beginPath();
    ctx.moveTo(sx, y + h);
    ctx.lineTo(sx + h * 0.75, y);
    ctx.lineTo(sx + h * 0.75 + stripeW, y);
    ctx.lineTo(sx + stripeW, y + h);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();

  ctx.save();
  ctx.strokeStyle = darkColor;
  ctx.lineWidth = borderWidth;
  ctx.strokeRect(x, y, w, h);
  ctx.restore();
}

export const brutalistPosterEffect: Effect<BrutalistPosterParams> = {
  id: 'brutalistPoster',
  name: 'Neo-Brutalism',
  category: 'overlay',
  params: BRUTALIST_POSTER_SCHEMA,
  defaults: BRUTALIST_POSTER_DEFAULTS,
  presets: BRUTALIST_POSTER_PRESETS,
  render(ctx: EffectContext<BrutalistPosterParams>): void {
    const { width, height } = ctx.out;
    const outCtx = ctx.out.getContext('2d');
    if (!outCtx) return;

    const p = ctx.params;
    const scale = width / 900;
    const margin = Math.max(8, p.margin * scale);
    const borderW = Math.max(1.5, p.borderWidth * scale);
    const shadow = Math.max(0, p.shadowOffset * scale);
    const innerW = Math.max(40, width - margin * 2);
    const innerH = Math.max(40, height - margin * 2);

    outCtx.clearRect(0, 0, width, height);

    // 1. Background surface
    if (p.surfaceMode === 'overlay' || p.surfaceMode === 'xerox') {
      drawTreatedPhoto(
        outCtx,
        ctx.source,
        0,
        0,
        width,
        height,
        p.surfaceMode === 'xerox' ? 'threshold' : p.photoTreatment,
        p.inkColor,
        p.accentColor,
      );
    } else {
      outCtx.fillStyle = p.paperColor;
      outCtx.fillRect(0, 0, width, height);
    }

    // 2. Exposed raw ledger grid
    if (p.showGrid) {
      outCtx.save();
      const density = Math.max(2, Math.round(p.gridDensity));
      outCtx.strokeStyle = p.inkColor;
      outCtx.globalAlpha = p.surfaceMode === 'overlay' ? 0.35 : 0.2;
      outCtx.lineWidth = Math.max(1, scale);
      outCtx.strokeRect(margin, margin, innerW, innerH);
      for (let i = 1; i < density; i++) {
        const gx = margin + (innerW * i) / density;
        outCtx.beginPath();
        outCtx.moveTo(gx, margin);
        outCtx.lineTo(gx, margin + innerH);
        outCtx.stroke();
      }
      const rows = Math.max(2, Math.round(density * (height / Math.max(1, width))));
      for (let j = 1; j < rows; j++) {
        const gy = margin + (innerH * j) / rows;
        outCtx.beginPath();
        outCtx.moveTo(margin, gy);
        outCtx.lineTo(margin + innerW, gy);
        outCtx.stroke();
      }
      outCtx.restore();
    }

    // 3. Diagonal hazard slash behind cards if selected
    const bandH = Math.max(16, 22 * scale);
    if (p.showHazardTape && p.tapeStyle === 'diagonal') {
      outCtx.save();
      outCtx.translate(width * 0.5, height * 0.56);
      outCtx.rotate(-0.22);
      drawHazardBand(
        outCtx,
        -width * 0.65,
        -bandH * 0.5,
        width * 1.3,
        bandH,
        p.inkColor,
        p.secondaryColor,
        borderW,
      );
      outCtx.restore();
    }

    // 4. Stacked Hard-Shadow Brutalist Cards
    const cards = generateBrutalistCards(
      width,
      height,
      margin,
      p.cardCount,
      p.layoutPreset,
      ctx.rng,
    );

    for (const card of cards) {
      // Hard zero-blur offset shadow
      if (shadow > 0) {
        outCtx.fillStyle = p.inkColor;
        outCtx.fillRect(card.x + shadow, card.y + shadow, card.w, card.h);
      }

      const cardFill =
        card.kind === 'accent'
          ? p.accentColor
          : card.kind === 'secondary'
            ? p.secondaryColor
            : p.surfaceMode === 'overlay'
              ? '#F2EFE6'
              : p.paperColor;

      outCtx.fillStyle = cardFill;
      outCtx.fillRect(card.x, card.y, card.w, card.h);

      const barH = card.hasWindowBar ? Math.max(20, 26 * scale) : 0;
      if (card.hasWindowBar) {
        outCtx.fillStyle = p.inkColor;
        outCtx.fillRect(card.x, card.y, card.w, barH);
        outCtx.fillStyle = p.paperColor;
        outCtx.font = `700 ${Math.round(10 * scale)}px "IBM Plex Mono", monospace`;
        outCtx.textBaseline = 'middle';
        outCtx.textAlign = 'left';
        outCtx.fillText('SYS // WIN_99.EXE', card.x + 10 * scale, card.y + barH * 0.5);
        outCtx.textAlign = 'right';
        outCtx.fillText('[_] [X]', card.x + card.w - 10 * scale, card.y + barH * 0.5);
      }

      const contentY = card.y + barH;
      const contentH = Math.max(10, card.h - barH);

      if (card.kind === 'photo' && p.surfaceMode !== 'poster') {
        outCtx.save();
        outCtx.beginPath();
        outCtx.rect(card.x, contentY, card.w, contentH);
        outCtx.clip();
        drawTreatedPhoto(
          outCtx,
          ctx.source,
          card.x,
          contentY,
          card.w,
          contentH,
          p.photoTreatment,
          p.inkColor,
          p.accentColor,
        );
        outCtx.restore();
      } else if (card.kind === 'manifesto' && p.manifestoCopy.trim()) {
        const pad = 14 * scale;
        const bodyPx = Math.max(10, Math.round(14 * scale));
        const lineH = bodyPx * 1.3;
        outCtx.save();
        outCtx.fillStyle = pickContrastInk(cardFill);
        outCtx.font = `700 ${bodyPx}px "IBM Plex Mono", monospace`;
        outCtx.textBaseline = 'top';
        outCtx.textAlign = 'left';
        const maxLines = Math.max(1, Math.floor((contentH - pad * 2) / lineH));
        const lines = wrapTextLines(
          p.manifestoCopy.toUpperCase(),
          card.w - pad * 2,
          (s) => outCtx.measureText(s).width,
          maxLines,
        );
        for (let i = 0; i < lines.length; i++) {
          outCtx.fillText(lines[i], card.x + pad, contentY + pad + i * lineH);
        }
        outCtx.restore();
      } else {
        // Architectural diagonal cross or big index numeral inside accent/secondary card
        outCtx.save();
        const cardInk = pickContrastInk(cardFill);
        outCtx.strokeStyle = cardInk;
        outCtx.lineWidth = Math.max(1.5, borderW * 0.6);
        outCtx.beginPath();
        outCtx.moveTo(card.x, contentY);
        outCtx.lineTo(card.x + card.w, contentY + contentH);
        outCtx.moveTo(card.x + card.w, contentY);
        outCtx.lineTo(card.x, contentY + contentH);
        outCtx.globalAlpha = 0.25;
        outCtx.stroke();
        outCtx.restore();
      }

      outCtx.strokeStyle = p.inkColor;
      outCtx.lineWidth = borderW;
      outCtx.strokeRect(card.x, card.y, card.w, card.h);
    }

    // 5. Top / Bottom Hazard Tape Bands
    const topBandY = margin;
    const footerBandY = height - margin - bandH;
    if (p.showHazardTape && p.tapeStyle === 'top-bottom') {
      drawHazardBand(outCtx, margin, topBandY, innerW, bandH, p.inkColor, p.secondaryColor, borderW);
      drawHazardBand(
        outCtx,
        margin,
        footerBandY,
        innerW,
        bandH,
        p.inkColor,
        p.secondaryColor,
        borderW,
      );
    } else if (p.showHazardTape && p.tapeStyle === 'bar') {
      drawHazardBand(
        outCtx,
        margin,
        footerBandY,
        innerW,
        bandH,
        p.inkColor,
        p.accentColor,
        borderW,
      );
    }

    // 6. Display Headline (boxed / solid / outlined / inverted with horizontal stretch)
    if (p.showHeadline && p.headline.trim()) {
      const lines = p.headline
        .split('\n')
        .map((l) => l.trim())
        .filter(Boolean);
      if (lines.length > 0) {
        outCtx.save();
        const headStartY =
          p.showHazardTape && p.tapeStyle === 'top-bottom' ? topBandY + bandH + 12 * scale : margin;
        const fontPx = Math.max(20, p.headlineSize * scale);
        const fontStack =
          p.headlineFont === 'IBM Plex Mono'
            ? '"IBM Plex Mono", monospace'
            : `"${p.headlineFont}", "Switzer", system-ui, sans-serif`;
        const stretch = Math.max(0.7, Math.min(1.5, p.stretchX / 100));

        outCtx.font = `800 ${fontPx}px ${fontStack}`;
        const maxMeasured = Math.max(...lines.map((l) => outCtx.measureText(l).width * stretch));
        const fitScale = maxMeasured > innerW * 0.94 ? (innerW * 0.94) / maxMeasured : 1;
        const finalPx = fontPx * fitScale;
        outCtx.font = `800 ${finalPx}px ${fontStack}`;
        outCtx.textBaseline = 'top';
        outCtx.textAlign = 'left';

        const lineStep = finalPx * 0.94;
        for (let i = 0; i < lines.length; i++) {
          const ly = headStartY + i * lineStep;
          const lineW = outCtx.measureText(lines[i]).width * stretch;
          const padX = 12 * scale;
          const padY = 4 * scale;

          if (p.headlineStyle === 'boxed' || p.headlineStyle === 'inverted') {
            const boxFill = p.headlineStyle === 'inverted' ? p.inkColor : p.accentColor;
            const boxW = Math.min(innerW, lineW + padX * 2);
            const boxH = finalPx * 0.9;
            if (shadow > 0) {
              outCtx.fillStyle = p.inkColor;
              outCtx.fillRect(margin + shadow * 0.6, ly + shadow * 0.6, boxW, boxH);
            }
            outCtx.fillStyle = boxFill;
            outCtx.fillRect(margin, ly, boxW, boxH);
            outCtx.strokeStyle = p.inkColor;
            outCtx.lineWidth = borderW;
            outCtx.strokeRect(margin, ly, boxW, boxH);

            outCtx.save();
            outCtx.translate(margin + padX, ly + padY);
            outCtx.scale(stretch, 1);
            outCtx.fillStyle = pickContrastInk(boxFill);
            outCtx.fillText(lines[i], 0, 0);
            outCtx.restore();
          } else if (p.headlineStyle === 'outlined') {
            outCtx.save();
            outCtx.translate(margin, ly);
            outCtx.scale(stretch, 1);
            outCtx.strokeStyle = p.inkColor;
            outCtx.lineWidth = Math.max(2, borderW * 0.9);
            outCtx.strokeText(lines[i], 0, 0);
            outCtx.restore();
          } else {
            outCtx.save();
            outCtx.translate(margin, ly);
            outCtx.scale(stretch, 1);
            outCtx.fillStyle = p.inkColor;
            outCtx.fillText(lines[i], 0, 0);
            outCtx.restore();
          }
        }
        outCtx.restore();
      }
    }

    // 7. Exposed Spec Table + UPC Barcode in lower strip
    const bottomReserve = p.showHazardTape && p.tapeStyle !== 'diagonal' ? bandH + 10 * scale : 0;
    const specH = Math.max(46, 58 * scale);
    const specY = height - margin - bottomReserve - specH;

    if (p.showSpecTable) {
      const tableW = p.showBarcode ? innerW * 0.66 : innerW;
      if (shadow > 0) {
        outCtx.fillStyle = p.inkColor;
        outCtx.fillRect(margin + shadow * 0.5, specY + shadow * 0.5, tableW, specH);
      }
      outCtx.fillStyle = p.paperColor;
      outCtx.fillRect(margin, specY, tableW, specH);
      outCtx.strokeStyle = p.inkColor;
      outCtx.lineWidth = borderW;
      outCtx.strokeRect(margin, specY, tableW, specH);

      const cols = 3;
      const cellW = tableW / cols;
      const labels: ReadonlyArray<[string, string]> = [
        ['SYS // ARCH', p.layoutPreset.toUpperCase()],
        ['GRID // DIV', `${p.gridDensity} COL`],
        ['PASS // MODE', p.surfaceMode.toUpperCase()],
      ];
      outCtx.save();
      outCtx.font = `700 ${Math.max(8, Math.round(10 * scale))}px "IBM Plex Mono", monospace`;
      outCtx.textBaseline = 'top';
      outCtx.textAlign = 'left';
      for (let c = 0; c < cols; c++) {
        const cx = margin + c * cellW;
        if (c > 0) {
          outCtx.beginPath();
          outCtx.moveTo(cx, specY);
          outCtx.lineTo(cx, specY + specH);
          outCtx.stroke();
        }
        outCtx.fillStyle = p.accentColor;
        outCtx.fillText(labels[c][0], cx + 8 * scale, specY + 8 * scale);
        outCtx.fillStyle = p.inkColor;
        outCtx.fillText(labels[c][1], cx + 8 * scale, specY + 26 * scale);
      }
      outCtx.restore();
    }

    if (p.showBarcode) {
      const bcW = p.showSpecTable ? innerW * 0.31 : innerW * 0.42;
      const bcX = margin + innerW - bcW;
      outCtx.fillStyle = '#FFFFFF';
      outCtx.fillRect(bcX, specY, bcW, specH);
      outCtx.strokeStyle = p.inkColor;
      outCtx.lineWidth = borderW;
      outCtx.strokeRect(bcX, specY, bcW, specH);

      const bars = generateBarcodeBars(p.headline + p.stampText, 28, ctx.rng);
      const totalWeight = bars.reduce((acc, b) => acc + b.weight, 0);
      const pad = 8 * scale;
      let cursor = bcX + pad;
      const barMaxW = bcW - pad * 2;
      outCtx.fillStyle = '#09090B';
      for (const bar of bars) {
        const bw = (bar.weight / totalWeight) * barMaxW;
        if (bar.filled) {
          outCtx.fillRect(cursor, specY + pad, Math.max(1, bw), specH - pad * 2.4);
        }
        cursor += bw;
      }
      outCtx.font = `700 ${Math.max(7, Math.round(8.5 * scale))}px "IBM Plex Mono", monospace`;
      outCtx.textBaseline = 'bottom';
      outCtx.textAlign = 'center';
      outCtx.fillText('0 1984 0099 7', bcX + bcW * 0.5, specY + specH - 3 * scale);
    }

    // 8. Starburst & Pill Sticker Stamps
    if (p.showStamps) {
      const count = Math.max(1, Math.min(4, Math.round(p.stampCount)));
      const stampText = (p.stampText.trim() || 'RAW // 01').toUpperCase();
      const anchors: ReadonlyArray<[number, number, number]> = [
        [width - margin - 66 * scale, margin + innerH * 0.22, -0.18],
        [margin + 88 * scale, margin + innerH * 0.72, 0.14],
        [width - margin - 104 * scale, margin + innerH * 0.66, -0.1],
        [margin + innerW * 0.56, margin + innerH * 0.34, 0.22],
      ];

      for (let i = 0; i < count; i++) {
        const [sx, sy, rot] = anchors[i];
        outCtx.save();
        outCtx.translate(sx, sy);
        outCtx.rotate(rot);

        if (i % 2 === 0) {
          const outerR = 46 * scale;
          const innerR = 32 * scale;
          const pts = generateStarburstPoints(0, 0, outerR, innerR, 12);
          outCtx.beginPath();
          pts.forEach((pt, idx) => (idx === 0 ? outCtx.moveTo(pt.x, pt.y) : outCtx.lineTo(pt.x, pt.y)));
          outCtx.closePath();
          outCtx.fillStyle = p.secondaryColor;
          outCtx.fill();
          outCtx.strokeStyle = p.inkColor;
          outCtx.lineWidth = Math.max(2, borderW * 0.75);
          outCtx.stroke();

          outCtx.fillStyle = pickContrastInk(p.secondaryColor);
          outCtx.font = `800 ${Math.max(8, Math.round(10 * scale))}px "IBM Plex Mono", monospace`;
          outCtx.textAlign = 'center';
          outCtx.textBaseline = 'middle';
          outCtx.fillText(stampText.slice(0, 10), 0, 0);
        } else {
          const pillW = 128 * scale;
          const pillH = 34 * scale;
          if (shadow > 0) {
            outCtx.fillStyle = p.inkColor;
            outCtx.fillRect(-pillW * 0.5 + shadow * 0.4, -pillH * 0.5 + shadow * 0.4, pillW, pillH);
          }
          outCtx.fillStyle = p.accentColor;
          outCtx.fillRect(-pillW * 0.5, -pillH * 0.5, pillW, pillH);
          outCtx.strokeStyle = p.inkColor;
          outCtx.lineWidth = Math.max(2, borderW * 0.75);
          outCtx.strokeRect(-pillW * 0.5, -pillH * 0.5, pillW, pillH);

          outCtx.fillStyle = pickContrastInk(p.accentColor);
          outCtx.font = `800 ${Math.max(8, Math.round(11 * scale))}px "IBM Plex Mono", monospace`;
          outCtx.textAlign = 'center';
          outCtx.textBaseline = 'middle';
          outCtx.fillText(stampText.slice(0, 14), 0, 0);
        }
        outCtx.restore();
      }
    }

    // 9. Deterministic Xerox Toner Grain
    if (p.grainAmount > 0) {
      outCtx.save();
      const count = Math.round(((width * height) / 800) * (p.grainAmount / 40) * 1.5);
      outCtx.fillStyle = pickContrastInk(p.paperColor);
      outCtx.globalAlpha = (p.grainAmount / 100) * 0.35;
      const dot = Math.max(1, scale * 1.1);
      for (let i = 0; i < count; i++) {
        outCtx.fillRect(ctx.rng() * width, ctx.rng() * height, dot, dot);
      }
      outCtx.restore();
    }
  },
};
