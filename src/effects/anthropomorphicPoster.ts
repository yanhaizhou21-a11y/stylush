import type { Effect, EffectContext, EffectPreset, ParamSchema } from '../core/types';
import { pickContrastInk } from './swissGrid';

export type AnthroSurfaceMode = 'poster' | 'cutout' | 'duotone-print' | 'overlay';
export type AnthroArchetype =
  | 'disco-creature'
  | 'serpentine-cat'
  | 'walking-object'
  | 'cosmic-mascot';
export type AnthroPatternStyle = 'solid' | 'tiger-stripes' | 'stars' | 'dots';
export type AnthroEyeStyle = 'cat-shades' | 'wide-stare' | 'sleepy' | 'star-eyes';
export type AnthroPropStyle = 'disco-ball' | 'guitar-note' | 'sparkle-burst' | 'none';
export type AnthroHeadlineOrientation =
  | 'vertical-right'
  | 'horizontal-mid'
  | 'top-banner'
  | 'stacked';
export type AnthroHeadlineFont = 'Switzer' | 'Clash Grotesk' | 'IBM Plex Mono';

export interface AnthropomorphicPosterParams extends Record<string, unknown> {
  // Stock & Screenprint Surface
  surfaceMode: AnthroSurfaceMode;
  characterArchetype: AnthroArchetype;
  paperColor: string;
  printGrain: number;
  inkBleed: number;

  // Spot-Ink Palette
  bodyColor: string;
  stripeColor: string;
  accentColor: string;
  detailColor: string;

  // Character & Anatomy
  bodyScale: number;
  patternStyle: AnthroPatternStyle;
  stripeCount: number;
  eyeStyle: AnthroEyeStyle;
  showBoots: boolean;
  showTailOrLimbs: boolean;

  // Props & Motifs
  propStyle: AnthroPropStyle;
  motifCount: number;
  outlineWidth: number;

  // Poster Typography
  showHeadline: boolean;
  headline: string;
  headlineOrientation: AnthroHeadlineOrientation;
  headlineSize: number;
  headlineFont: AnthroHeadlineFont;

  // Festival Colophon & Frame
  showColophon: boolean;
  colophonLeft: string;
  colophonRight: string;
  margin: number;
  cornerRadius: number;
}

export const ANTHROPOMORPHIC_POSTER_DEFAULTS: AnthropomorphicPosterParams = {
  surfaceMode: 'poster',
  characterArchetype: 'disco-creature',
  paperColor: '#0B4EA2',
  printGrain: 10,
  inkBleed: 0,

  bodyColor: '#EFECE6',
  stripeColor: '#14281D',
  accentColor: '#FF3B30',
  detailColor: '#FF4DA6',

  bodyScale: 100,
  patternStyle: 'stars',
  stripeCount: 12,
  eyeStyle: 'cat-shades',
  showBoots: true,
  showTailOrLimbs: true,

  propStyle: 'disco-ball',
  motifCount: 6,
  outlineWidth: 2,

  showHeadline: true,
  headline: 'MOOD',
  headlineOrientation: 'vertical-right',
  headlineSize: 88,
  headlineFont: 'Switzer',

  showColophon: false,
  colophonLeft: 'WORLD WIDE POSTER FESTIVAL',
  colophonRight: '18/03 STUDIO EDITION',
  margin: 28,
  cornerRadius: 12,
};

export const ANTHROPOMORPHIC_POSTER_SCHEMA: ParamSchema<AnthropomorphicPosterParams> = {
  // Stock & Screenprint Surface
  surfaceMode: {
    type: 'segmented',
    group: 'Stock & Screenprint Surface',
    label: 'Surface Mode',
    options: [
      { value: 'poster', label: 'Poster' },
      { value: 'cutout', label: 'Cutout' },
      { value: 'duotone-print', label: 'Duotone' },
      { value: 'overlay', label: 'Overlay' },
    ],
  },
  characterArchetype: {
    type: 'segmented',
    group: 'Stock & Screenprint Surface',
    label: 'Character',
    options: [
      { value: 'disco-creature', label: 'Disco Cat' },
      { value: 'serpentine-cat', label: 'Serpent' },
      { value: 'walking-object', label: 'Walker' },
      { value: 'cosmic-mascot', label: 'Mascot' },
    ],
  },
  paperColor: {
    type: 'color',
    group: 'Stock & Screenprint Surface',
    label: 'Paper Stock',
    swatches: [
      { value: '#0B4EA2', label: 'COBALT POP' },
      { value: '#F2E8CF', label: 'WARM CREAM' },
      { value: '#141416', label: 'MIDNIGHT' },
      { value: '#F4A261', label: 'TERRACOTTA' },
      { value: '#2D6A4F', label: 'PINE' },
    ],
    visibleWhen: (p) => p.surfaceMode !== 'overlay',
  },
  printGrain: {
    type: 'slider',
    group: 'Stock & Screenprint Surface',
    label: 'Print Grain',
    min: 0,
    max: 40,
    step: 2,
    unit: '%',
  },
  inkBleed: {
    type: 'slider',
    group: 'Stock & Screenprint Surface',
    label: 'Misregistration',
    min: 0,
    max: 10,
    step: 1,
    unit: 'px',
  },

  // Spot-Ink Palette
  bodyColor: {
    type: 'color',
    group: 'Spot-Ink Palette',
    label: 'Figure Ink',
    swatches: [
      { value: '#EFECE6', label: 'CHALK' },
      { value: '#7B52AB', label: 'VIOLET' },
      { value: '#FACC15', label: 'SUN' },
      { value: '#FB7185', label: 'CORAL' },
    ],
  },
  stripeColor: {
    type: 'color',
    group: 'Spot-Ink Palette',
    label: 'Pattern Ink',
    swatches: [
      { value: '#14281D', label: 'FOREST INK' },
      { value: '#111113', label: 'CARBON' },
      { value: '#0B4EA2', label: 'COBALT' },
      { value: '#9D174D', label: 'BERRY' },
    ],
  },
  accentColor: {
    type: 'color',
    group: 'Spot-Ink Palette',
    label: 'Boot / Accent Ink',
    swatches: [
      { value: '#FF3B30', label: 'VERMILION' },
      { value: '#FACC15', label: 'OCHRE' },
      { value: '#38BDF8', label: 'SKY' },
      { value: '#14281D', label: 'DEEP INK' },
    ],
  },
  detailColor: {
    type: 'color',
    group: 'Spot-Ink Palette',
    label: 'Type / Shade Ink',
    swatches: [
      { value: '#FF4DA6', label: 'NEON PINK' },
      { value: '#161618', label: 'INK' },
      { value: '#EFECE6', label: 'CHALK' },
      { value: '#FACC15', label: 'GOLD' },
    ],
  },

  // Character & Anatomy
  bodyScale: {
    type: 'slider',
    group: 'Character & Anatomy',
    label: 'Figure Scale',
    min: 55,
    max: 130,
    step: 5,
    unit: '%',
  },
  patternStyle: {
    type: 'segmented',
    group: 'Character & Anatomy',
    label: 'Body Pattern',
    options: [
      { value: 'solid', label: 'Solid' },
      { value: 'tiger-stripes', label: 'Stripes' },
      { value: 'stars', label: 'Stars' },
      { value: 'dots', label: 'Dots' },
    ],
  },
  stripeCount: {
    type: 'slider',
    group: 'Character & Anatomy',
    label: 'Pattern Density',
    min: 4,
    max: 24,
    step: 2,
    visibleWhen: (p) => p.patternStyle !== 'solid',
  },
  eyeStyle: {
    type: 'segmented',
    group: 'Character & Anatomy',
    label: 'Expression',
    options: [
      { value: 'cat-shades', label: 'Shades' },
      { value: 'wide-stare', label: 'Stare' },
      { value: 'sleepy', label: 'Chill' },
      { value: 'star-eyes', label: 'Stars' },
    ],
  },
  showBoots: {
    type: 'toggle',
    group: 'Character & Anatomy',
    label: 'Platform Boots',
  },
  showTailOrLimbs: {
    type: 'toggle',
    group: 'Character & Anatomy',
    label: 'Curled Tail / Arms',
  },

  // Props & Motifs
  propStyle: {
    type: 'segmented',
    group: 'Props & Motifs',
    label: 'Prop Object',
    options: [
      { value: 'disco-ball', label: 'Disco Ball' },
      { value: 'guitar-note', label: 'Guitar' },
      { value: 'sparkle-burst', label: 'Sparkle' },
      { value: 'none', label: 'None' },
    ],
  },
  motifCount: {
    type: 'slider',
    group: 'Props & Motifs',
    label: 'Floating Motifs',
    min: 0,
    max: 12,
    step: 1,
  },
  outlineWidth: {
    type: 'slider',
    group: 'Props & Motifs',
    label: 'Ink Contour',
    min: 0,
    max: 8,
    step: 1,
    unit: 'px',
  },

  // Poster Typography
  showHeadline: {
    type: 'toggle',
    group: 'Poster Typography',
    label: 'Show Headline',
  },
  headline: {
    type: 'text',
    group: 'Poster Typography',
    label: 'Poster Title',
    multiline: false,
    visibleWhen: (p) => Boolean(p.showHeadline),
  },
  headlineOrientation: {
    type: 'segmented',
    group: 'Poster Typography',
    label: 'Orientation',
    options: [
      { value: 'vertical-right', label: 'Vertical' },
      { value: 'horizontal-mid', label: 'Mid' },
      { value: 'top-banner', label: 'Top' },
      { value: 'stacked', label: 'Stacked' },
    ],
    visibleWhen: (p) => Boolean(p.showHeadline),
  },
  headlineSize: {
    type: 'slider',
    group: 'Poster Typography',
    label: 'Type Scale',
    min: 24,
    max: 140,
    step: 4,
    unit: 'px',
    visibleWhen: (p) => Boolean(p.showHeadline),
  },
  headlineFont: {
    type: 'segmented',
    group: 'Poster Typography',
    label: 'Typeface',
    options: [
      { value: 'Switzer', label: 'Switzer' },
      { value: 'Clash Grotesk', label: 'Clash' },
      { value: 'IBM Plex Mono', label: 'Mono' },
    ],
    visibleWhen: (p) => Boolean(p.showHeadline),
  },

  // Festival Colophon & Frame
  showColophon: {
    type: 'toggle',
    group: 'Festival Colophon & Frame',
    label: 'Festival Footer',
  },
  colophonLeft: {
    type: 'text',
    group: 'Festival Colophon & Frame',
    label: 'Footer Left',
    multiline: false,
    visibleWhen: (p) => Boolean(p.showColophon),
  },
  colophonRight: {
    type: 'text',
    group: 'Festival Colophon & Frame',
    label: 'Footer Right',
    multiline: false,
    visibleWhen: (p) => Boolean(p.showColophon),
  },
  margin: {
    type: 'slider',
    group: 'Festival Colophon & Frame',
    label: 'Poster Margin',
    min: 12,
    max: 64,
    step: 4,
    unit: 'px',
  },
  cornerRadius: {
    type: 'slider',
    group: 'Festival Colophon & Frame',
    label: 'Frame Radius',
    min: 0,
    max: 32,
    step: 4,
    unit: 'px',
  },
};

export const ANTHROPOMORPHIC_POSTER_PRESETS: ReadonlyArray<
  EffectPreset<AnthropomorphicPosterParams>
> = [
  {
    id: 'disco-mood',
    label: 'Disco Mood',
    subtitle: 'Cobalt pop screenprint with shades, starry boots, and disco ball',
    params: {
      surfaceMode: 'poster',
      characterArchetype: 'disco-creature',
      paperColor: '#0B4EA2',
      printGrain: 10,
      inkBleed: 0,
      bodyColor: '#EFECE6',
      stripeColor: '#14281D',
      accentColor: '#FF3B30',
      detailColor: '#FF4DA6',
      bodyScale: 100,
      patternStyle: 'stars',
      stripeCount: 12,
      eyeStyle: 'cat-shades',
      showBoots: true,
      showTailOrLimbs: true,
      propStyle: 'disco-ball',
      motifCount: 6,
      outlineWidth: 2,
      showHeadline: true,
      headline: 'MOOD',
      headlineOrientation: 'vertical-right',
      headlineSize: 88,
      headlineFont: 'Switzer',
      showColophon: false,
    },
  },
  {
    id: 'serpentine-festival',
    label: 'Serpentine Festival',
    subtitle: 'Warm cream stock with violet tiger ribbon and jazz guitar',
    params: {
      surfaceMode: 'poster',
      characterArchetype: 'serpentine-cat',
      paperColor: '#F2E8CF',
      printGrain: 14,
      inkBleed: 2,
      bodyColor: '#7B52AB',
      stripeColor: '#14281D',
      accentColor: '#14281D',
      detailColor: '#161618',
      bodyScale: 105,
      patternStyle: 'tiger-stripes',
      stripeCount: 16,
      eyeStyle: 'wide-stare',
      showBoots: false,
      showTailOrLimbs: true,
      propStyle: 'guitar-note',
      motifCount: 4,
      outlineWidth: 0,
      showHeadline: true,
      headline: 'thundercat',
      headlineOrientation: 'horizontal-mid',
      headlineSize: 44,
      headlineFont: 'Switzer',
      showColophon: true,
      colophonLeft: 'world wide warsaw festival 2017',
      colophonRight: '18/03 warszawa - niebo',
    },
  },
  {
    id: 'walking-photo',
    label: 'Walking Cutout',
    subtitle: 'Source photo clipped inside walking screenprint figure',
    params: {
      surfaceMode: 'cutout',
      characterArchetype: 'walking-object',
      paperColor: '#F2E8CF',
      printGrain: 12,
      inkBleed: 2,
      bodyColor: '#FACC15',
      stripeColor: '#161618',
      accentColor: '#FF3B30',
      detailColor: '#161618',
      bodyScale: 100,
      patternStyle: 'dots',
      stripeCount: 10,
      eyeStyle: 'wide-stare',
      showBoots: true,
      showTailOrLimbs: true,
      propStyle: 'sparkle-burst',
      motifCount: 8,
      outlineWidth: 3,
      showHeadline: true,
      headline: 'WALKING\nARCHIVE',
      headlineOrientation: 'top-banner',
      headlineSize: 64,
      headlineFont: 'Clash Grotesk',
      showColophon: true,
    },
  },
  {
    id: 'riso-mascot',
    label: 'Riso Mascot',
    subtitle: 'Duotone soy-ink source photo with misregistered character print',
    params: {
      surfaceMode: 'duotone-print',
      characterArchetype: 'cosmic-mascot',
      paperColor: '#F2E8CF',
      printGrain: 18,
      inkBleed: 4,
      bodyColor: '#FB7185',
      stripeColor: '#0B4EA2',
      accentColor: '#FACC15',
      detailColor: '#0B4EA2',
      bodyScale: 95,
      patternStyle: 'stars',
      stripeCount: 10,
      eyeStyle: 'star-eyes',
      showBoots: true,
      showTailOrLimbs: true,
      propStyle: 'sparkle-burst',
      motifCount: 10,
      outlineWidth: 2,
      showHeadline: true,
      headline: 'GROOVE',
      headlineOrientation: 'stacked',
      headlineSize: 80,
      headlineFont: 'Clash Grotesk',
      showColophon: true,
    },
  },
  {
    id: 'midnight-starburst',
    label: 'Midnight Disco',
    subtitle: 'Carbon midnight stock with neon pink shades and sparkles',
    params: {
      surfaceMode: 'poster',
      characterArchetype: 'disco-creature',
      paperColor: '#141416',
      printGrain: 8,
      inkBleed: 1,
      bodyColor: '#EFECE6',
      stripeColor: '#0B4EA2',
      accentColor: '#FF4DA6',
      detailColor: '#FACC15',
      bodyScale: 105,
      patternStyle: 'stars',
      stripeCount: 14,
      eyeStyle: 'cat-shades',
      showBoots: true,
      showTailOrLimbs: true,
      propStyle: 'disco-ball',
      motifCount: 10,
      outlineWidth: 2,
      showHeadline: true,
      headline: 'NIGHT',
      headlineOrientation: 'vertical-right',
      headlineSize: 92,
      headlineFont: 'Switzer',
      showColophon: true,
    },
  },
  {
    id: 'terracotta-folk',
    label: 'Terracotta Folk',
    subtitle: 'Warm folk-art print with forest ink stripes and sleepy gaze',
    params: {
      surfaceMode: 'poster',
      characterArchetype: 'serpentine-cat',
      paperColor: '#F4A261',
      printGrain: 16,
      inkBleed: 2,
      bodyColor: '#2D6A4F',
      stripeColor: '#14281D',
      accentColor: '#F2E8CF',
      detailColor: '#14281D',
      bodyScale: 100,
      patternStyle: 'tiger-stripes',
      stripeCount: 14,
      eyeStyle: 'sleepy',
      showBoots: false,
      showTailOrLimbs: true,
      propStyle: 'guitar-note',
      motifCount: 5,
      outlineWidth: 2,
      showHeadline: true,
      headline: 'FOLK\nCLUB',
      headlineOrientation: 'top-banner',
      headlineSize: 72,
      headlineFont: 'Clash Grotesk',
      showColophon: true,
    },
  },
];

export interface SerpentineBandPoint {
  x: number;
  y: number;
  w: number;
}

export interface VerticalGlyphPos {
  char: string;
  x: number;
  y: number;
}

export interface MotifPlacement {
  x: number;
  y: number;
  radius: number;
  kind: 'star' | 'dot' | 'sparkle';
  rotation: number;
}

/**
 * Computes deterministic spine points for the winding serpentine character body.
 */
export function computeSerpentineRibbonPath(
  width: number,
  height: number,
  margin: number,
  bodyScale: number,
): SerpentineBandPoint[] {
  const s = Math.max(0.55, Math.min(1.3, bodyScale / 100));
  const innerW = Math.max(40, width - margin * 2);
  const innerH = Math.max(40, height - margin * 2);
  const bw = innerW * 0.22 * s;

  return [
    { x: margin + innerW * 0.14, y: margin + innerH * 0.56, w: bw * 0.24 },
    { x: margin + innerW * 0.14, y: margin + innerH * 0.1, w: bw * 0.24 },
    { x: margin + innerW * 0.78, y: margin + innerH * 0.1, w: bw * 0.9 },
    { x: margin + innerW * 0.2, y: margin + innerH * 0.34, w: bw * 0.95 },
    { x: margin + innerW * 0.72, y: margin + innerH * 0.56, w: bw * 1.05 },
    { x: margin + innerW * 0.22, y: margin + innerH * 0.78, w: bw * 1.0 },
    { x: margin + innerW * 0.76, y: margin + innerH * 0.88, w: bw * 0.85 },
  ];
}

/**
 * Computes evenly spaced vertical character positions along a margin track.
 */
export function computeVerticalTypePositions(
  text: string,
  x: number,
  topY: number,
  bottomY: number,
  fontSize: number,
): VerticalGlyphPos[] {
  const chars = Array.from(text.replace(/\s+/g, ''));
  if (chars.length === 0) return [];
  const span = Math.max(fontSize, bottomY - topY);
  const step = chars.length === 1 ? 0 : span / (chars.length - 1);
  return chars.map((char, idx) => ({
    char,
    x,
    y: topY + idx * step,
  }));
}

/**
 * Generates deterministic floating screenprint motifs (stars, dots, sparkles).
 */
export function generateMotifPlacements(
  width: number,
  height: number,
  margin: number,
  count: number,
  rng: () => number,
): MotifPlacement[] {
  const safeCount = Math.max(0, Math.min(12, Math.round(count)));
  const kinds: ReadonlyArray<MotifPlacement['kind']> = ['star', 'dot', 'sparkle'];
  const items: MotifPlacement[] = [];
  for (let i = 0; i < safeCount; i++) {
    items.push({
      x: margin + rng() * Math.max(20, width - margin * 2),
      y: margin + rng() * Math.max(20, height - margin * 2),
      radius: (6 + rng() * 10) * (width / 900),
      kind: kinds[i % kinds.length],
      rotation: rng() * Math.PI,
    });
  }
  return items;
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
  if (!/^[0-9a-fA-F]{6}$/.test(full)) return [239, 236, 230];
  return [
    parseInt(full.slice(0, 2), 16),
    parseInt(full.slice(2, 4), 16),
    parseInt(full.slice(4, 6), 16),
  ];
}

function drawDuotoneBackground(
  ctx: OffscreenCanvasRenderingContext2D,
  source: ImageBitmap,
  width: number,
  height: number,
  darkHex: string,
  lightHex: string,
): void {
  const scratch = new OffscreenCanvas(width, height);
  const sCtx = scratch.getContext('2d');
  if (!sCtx) {
    drawCoverImage(ctx, source, 0, 0, width, height);
    return;
  }
  drawCoverImage(sCtx, source, 0, 0, width, height);
  const img = sCtx.getImageData(0, 0, width, height);
  const d = img.data;
  const [dr, dg, db] = hexToRgb(darkHex);
  const [lr, lg, lb] = hexToRgb(lightHex);
  for (let i = 0; i < d.length; i += 4) {
    const lum = (0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2]) / 255;
    const t = lum > 0.52 ? 1 : lum > 0.28 ? 0.5 : 0;
    d[i] = Math.round(dr + (lr - dr) * t);
    d[i + 1] = Math.round(dg + (lg - dg) * t);
    d[i + 2] = Math.round(db + (lb - db) * t);
  }
  sCtx.putImageData(img, 0, 0);
  ctx.drawImage(scratch, 0, 0, width, height);
}

function drawFivePointStar(
  ctx: OffscreenCanvasRenderingContext2D,
  cx: number,
  cy: number,
  outerR: number,
  innerR: number,
  rot: number,
): void {
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = rot + (i * Math.PI) / 5 - Math.PI * 0.5;
    const r = i % 2 === 0 ? outerR : innerR;
    const x = cx + Math.cos(a) * r;
    const y = cy + Math.sin(a) * r;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
  ctx.fill();
}

function applyPatternOverlay(
  ctx: OffscreenCanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  patternStyle: AnthroPatternStyle,
  density: number,
  stripeColor: string,
  rng: () => number,
): void {
  if (patternStyle === 'solid') return;
  ctx.save();
  ctx.fillStyle = stripeColor;
  ctx.strokeStyle = stripeColor;

  if (patternStyle === 'tiger-stripes') {
    const count = Math.max(4, density);
    const step = h / count;
    for (let i = 0; i < count; i++) {
      const sy = y + i * step;
      const fromLeft = i % 2 === 0;
      const spikeW = w * (0.42 + rng() * 0.25);
      ctx.beginPath();
      if (fromLeft) {
        ctx.moveTo(x - 10, sy);
        ctx.lineTo(x + spikeW, sy + step * 0.45);
        ctx.lineTo(x - 10, sy + step * 0.82);
      } else {
        ctx.moveTo(x + w + 10, sy);
        ctx.lineTo(x + w - spikeW, sy + step * 0.45);
        ctx.lineTo(x + w + 10, sy + step * 0.82);
      }
      ctx.closePath();
      ctx.fill();
    }
  } else if (patternStyle === 'stars') {
    const count = Math.max(4, density);
    for (let i = 0; i < count; i++) {
      const sx = x + rng() * w;
      const sy = y + rng() * h;
      const r = Math.min(w, h) * (0.045 + rng() * 0.03);
      drawFivePointStar(ctx, sx, sy, r, r * 0.45, rng() * Math.PI);
    }
  } else if (patternStyle === 'dots') {
    const cols = Math.max(3, Math.round(Math.sqrt(density)));
    const stepX = w / cols;
    const stepY = h / cols;
    const r = Math.min(stepX, stepY) * 0.18;
    for (let rIdx = 0; rIdx < cols; rIdx++) {
      for (let cIdx = 0; cIdx < cols; cIdx++) {
        ctx.beginPath();
        ctx.arc(x + (cIdx + 0.5) * stepX, y + (rIdx + 0.5) * stepY, r, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }
  ctx.restore();
}

function drawEyes(
  ctx: OffscreenCanvasRenderingContext2D,
  cx: number,
  cy: number,
  eyeSpan: number,
  style: AnthroEyeStyle,
  detailColor: string,
  inkColor: string,
): void {
  ctx.save();
  if (style === 'cat-shades') {
    ctx.fillStyle = detailColor;
    // Left angled cat-eye frame
    ctx.beginPath();
    ctx.moveTo(cx - eyeSpan * 1.15, cy - eyeSpan * 0.35);
    ctx.lineTo(cx - eyeSpan * 0.1, cy - eyeSpan * 0.12);
    ctx.lineTo(cx - eyeSpan * 0.25, cy + eyeSpan * 0.36);
    ctx.lineTo(cx - eyeSpan * 0.95, cy + eyeSpan * 0.28);
    ctx.closePath();
    ctx.fill();
    // Right angled cat-eye frame
    ctx.beginPath();
    ctx.moveTo(cx + eyeSpan * 1.15, cy - eyeSpan * 0.42);
    ctx.lineTo(cx + eyeSpan * 0.1, cy - eyeSpan * 0.12);
    ctx.lineTo(cx + eyeSpan * 0.25, cy + eyeSpan * 0.36);
    ctx.lineTo(cx + eyeSpan * 0.95, cy + eyeSpan * 0.24);
    ctx.closePath();
    ctx.fill();
    // Bridge
    ctx.strokeStyle = detailColor;
    ctx.lineWidth = Math.max(2, eyeSpan * 0.14);
    ctx.beginPath();
    ctx.moveTo(cx - eyeSpan * 0.14, cy - eyeSpan * 0.08);
    ctx.lineTo(cx + eyeSpan * 0.14, cy - eyeSpan * 0.08);
    ctx.stroke();
  } else if (style === 'wide-stare') {
    for (const side of [-1, 1]) {
      const ex = cx + side * eyeSpan * 0.45;
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.ellipse(ex, cy, eyeSpan * 0.28, eyeSpan * 0.18, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = inkColor;
      ctx.beginPath();
      ctx.arc(ex, cy, eyeSpan * 0.12, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (style === 'sleepy') {
    ctx.strokeStyle = inkColor;
    ctx.lineWidth = Math.max(2, eyeSpan * 0.12);
    for (const side of [-1, 1]) {
      const ex = cx + side * eyeSpan * 0.45;
      ctx.beginPath();
      ctx.arc(ex, cy, eyeSpan * 0.24, 0.15 * Math.PI, 0.85 * Math.PI);
      ctx.stroke();
    }
  } else {
    ctx.fillStyle = detailColor;
    drawFivePointStar(ctx, cx - eyeSpan * 0.45, cy, eyeSpan * 0.28, eyeSpan * 0.13, 0);
    drawFivePointStar(ctx, cx + eyeSpan * 0.45, cy, eyeSpan * 0.28, eyeSpan * 0.13, 0);
  }
  ctx.restore();
}

function drawPropObject(
  ctx: OffscreenCanvasRenderingContext2D,
  prop: AnthroPropStyle,
  cx: number,
  cy: number,
  radius: number,
  accentColor: string,
  detailColor: string,
  inkColor: string,
): void {
  if (prop === 'none') return;
  ctx.save();

  if (prop === 'disco-ball') {
    // Hanging string
    ctx.strokeStyle = '#EFECE6';
    ctx.lineWidth = Math.max(1.5, radius * 0.05);
    ctx.beginPath();
    ctx.moveTo(cx, cy - radius * 2.1);
    ctx.lineTo(cx, cy - radius);
    ctx.stroke();

    // Radial sparkle rays
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(a) * radius * 1.25, cy + Math.sin(a) * radius * 1.25);
      ctx.lineTo(cx + Math.cos(a) * radius * 2.1, cy + Math.sin(a) * radius * 2.1);
      ctx.stroke();
    }

    // Faceted sphere
    ctx.fillStyle = '#EFECE6';
    ctx.beginPath();
    ctx.arc(cx, cy, radius, 0, Math.PI * 2);
    ctx.fill();

    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, radius, 0, Math.PI * 2);
    ctx.clip();
    ctx.strokeStyle = inkColor;
    ctx.lineWidth = Math.max(1.2, radius * 0.05);
    for (let i = -3; i <= 3; i++) {
      const off = (i / 4) * radius;
      ctx.beginPath();
      ctx.moveTo(cx - radius, cy + off);
      ctx.lineTo(cx + radius, cy + off);
      ctx.stroke();
      ctx.beginPath();
      ctx.ellipse(cx, cy, Math.max(2, Math.abs(off)), radius, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();
  } else if (prop === 'guitar-note') {
    ctx.translate(cx, cy);
    ctx.rotate(-0.48);
    // Guitar neck
    ctx.fillStyle = inkColor;
    ctx.fillRect(-radius * 0.14, -radius * 2.3, radius * 0.28, radius * 1.9);
    // Body
    ctx.beginPath();
    ctx.ellipse(0, radius * 0.25, radius * 0.95, radius * 0.85, 0, 0, Math.PI * 2);
    ctx.ellipse(0, -radius * 0.45, radius * 0.65, radius * 0.62, 0, 0, Math.PI * 2);
    ctx.fill();
    // F-holes & pickups
    ctx.fillStyle = '#EFECE6';
    ctx.fillRect(-radius * 0.26, -radius * 0.2, radius * 0.52, radius * 0.18);
    ctx.fillRect(-radius * 0.26, radius * 0.12, radius * 0.52, radius * 0.18);
    // Strings
    ctx.strokeStyle = '#EFECE6';
    ctx.lineWidth = Math.max(1, radius * 0.025);
    for (let s = -2; s <= 2; s++) {
      ctx.beginPath();
      ctx.moveTo(s * radius * 0.04, -radius * 2.2);
      ctx.lineTo(s * radius * 0.04, radius * 0.55);
      ctx.stroke();
    }
  } else if (prop === 'sparkle-burst') {
    ctx.fillStyle = detailColor;
    drawFivePointStar(ctx, cx, cy, radius * 1.25, radius * 0.32, 0);
    ctx.fillStyle = accentColor;
    drawFivePointStar(ctx, cx, cy, radius * 0.65, radius * 0.2, Math.PI / 8);
  }

  ctx.restore();
}

export const anthropomorphicPosterEffect: Effect<AnthropomorphicPosterParams> = {
  id: 'anthropomorphicPoster',
  name: 'Anthropomorphic',
  category: 'overlay',
  params: ANTHROPOMORPHIC_POSTER_SCHEMA,
  defaults: ANTHROPOMORPHIC_POSTER_DEFAULTS,
  presets: ANTHROPOMORPHIC_POSTER_PRESETS,
  render(ctx: EffectContext<AnthropomorphicPosterParams>): void {
    const { width, height } = ctx.out;
    const outCtx = ctx.out.getContext('2d');
    if (!outCtx) return;

    const p = ctx.params;
    const scale = width / 900;
    const margin = Math.max(8, p.margin * scale);
    const innerW = Math.max(40, width - margin * 2);
    const innerH = Math.max(40, height - margin * 2);
    const radius = Math.max(0, p.cornerRadius * scale);
    const figScale = Math.max(0.55, Math.min(1.3, p.bodyScale / 100));
    const outlineW = p.outlineWidth > 0 ? Math.max(1, p.outlineWidth * scale) : 0;
    const contourInk = p.stripeColor;

    outCtx.clearRect(0, 0, width, height);

    // Optional rounded poster clip
    outCtx.save();
    if (radius > 0) {
      outCtx.beginPath();
      outCtx.roundRect(0, 0, width, height, radius);
      outCtx.clip();
    }

    // 1. Background Surface
    if (p.surfaceMode === 'overlay') {
      drawCoverImage(outCtx, ctx.source, 0, 0, width, height);
    } else if (p.surfaceMode === 'duotone-print') {
      drawDuotoneBackground(outCtx, ctx.source, width, height, p.stripeColor, p.paperColor);
    } else {
      outCtx.fillStyle = p.paperColor;
      outCtx.fillRect(0, 0, width, height);
    }

    // 2. Floating Screenprint Motifs
    if (p.motifCount > 0) {
      const motifs = generateMotifPlacements(width, height, margin, p.motifCount, ctx.rng);
      outCtx.save();
      for (const m of motifs) {
        outCtx.fillStyle = m.kind === 'star' ? p.detailColor : p.accentColor;
        outCtx.globalAlpha = 0.85;
        if (m.kind === 'dot') {
          outCtx.beginPath();
          outCtx.arc(m.x, m.y, m.radius * 0.55, 0, Math.PI * 2);
          outCtx.fill();
        } else if (m.kind === 'star') {
          drawFivePointStar(outCtx, m.x, m.y, m.radius, m.radius * 0.45, m.rotation);
        } else {
          drawFivePointStar(outCtx, m.x, m.y, m.radius * 1.1, m.radius * 0.25, m.rotation);
        }
      }
      outCtx.restore();
    }

    // 3. Draw Anthropomorphic Character (with optional inkBleed misregistration ghost pass)
    const renderCharacterLayer = (offsetX: number, offsetY: number, isBleedPass: boolean): void => {
      outCtx.save();
      outCtx.translate(offsetX, offsetY);
      if (isBleedPass) {
        outCtx.globalAlpha = 0.35;
      }

      const bodyFill = isBleedPass ? p.detailColor : p.bodyColor;
      const bootFill = isBleedPass ? p.stripeColor : p.accentColor;
      const cx = width * 0.44;
      const cy = height * 0.52;

      if (p.characterArchetype === 'serpentine-cat') {
        // Winding serpentine body inspired by classic Polish/Swiss festival posters
        const pts = computeSerpentineRibbonPath(width, height, margin, p.bodyScale);
        const ribbonW = Math.max(48, 128 * scale * figScale);

        outCtx.save();
        outCtx.beginPath();
        outCtx.lineCap = 'round';
        outCtx.lineJoin = 'round';
        outCtx.lineWidth = ribbonW;
        outCtx.strokeStyle = bodyFill;
        outCtx.moveTo(pts[1].x, pts[1].y);
        outCtx.lineTo(pts[2].x, pts[2].y);
        outCtx.bezierCurveTo(
          pts[2].x + 60 * scale,
          pts[3].y,
          pts[3].x - 60 * scale,
          pts[2].y,
          pts[3].x,
          pts[3].y,
        );
        outCtx.bezierCurveTo(
          pts[3].x - 40 * scale,
          pts[4].y,
          pts[4].x + 80 * scale,
          pts[3].y,
          pts[4].x,
          pts[4].y,
        );
        outCtx.bezierCurveTo(
          pts[4].x + 60 * scale,
          pts[5].y,
          pts[5].x - 60 * scale,
          pts[4].y,
          pts[5].x,
          pts[5].y,
        );
        outCtx.lineTo(pts[6].x, pts[6].y);
        outCtx.stroke();

        // Cutout photo window or pattern overlay on serpentine torso
        if (!isBleedPass) {
          if (p.surfaceMode === 'cutout') {
            const winW = innerW * 0.34 * figScale;
            const winH = innerH * 0.24 * figScale;
            const winX = width * 0.32;
            const winY = height * 0.42;
            outCtx.save();
            outCtx.beginPath();
            outCtx.roundRect(winX, winY, winW, winH, 16 * scale);
            outCtx.clip();
            drawCoverImage(outCtx, ctx.source, winX, winY, winW, winH);
            outCtx.restore();
          } else {
            applyPatternOverlay(
              outCtx,
              margin + innerW * 0.12,
              margin + innerH * 0.14,
              innerW * 0.72,
              innerH * 0.68,
              p.patternStyle,
              p.stripeCount,
              p.stripeColor,
              ctx.rng,
            );
          }
        }
        outCtx.restore();

        // Cat head perched near lower right
        const headX = width * 0.54;
        const headY = height * 0.72;
        const headW = 136 * scale * figScale;
        const headH = 112 * scale * figScale;
        outCtx.fillStyle = bodyFill;
        outCtx.beginPath();
        outCtx.moveTo(headX - headW * 0.5, headY - headH * 0.72);
        outCtx.lineTo(headX - headW * 0.24, headY - headH * 0.35);
        outCtx.lineTo(headX + headW * 0.24, headY - headH * 0.35);
        outCtx.lineTo(headX + headW * 0.5, headY - headH * 0.72);
        outCtx.lineTo(headX + headW * 0.5, headY + headH * 0.45);
        outCtx.lineTo(headX - headW * 0.5, headY + headH * 0.45);
        outCtx.closePath();
        outCtx.fill();

        if (!isBleedPass) {
          drawEyes(outCtx, headX, headY - headH * 0.05, headW * 0.32, p.eyeStyle, p.detailColor, contourInk);
          // Whisker muzzle disc
          outCtx.fillStyle = p.paperColor;
          outCtx.beginPath();
          outCtx.ellipse(headX, headY + headH * 0.22, headW * 0.16, headH * 0.14, 0, 0, Math.PI * 2);
          outCtx.fill();
          if (p.propStyle !== 'none') {
            drawPropObject(
              outCtx,
              p.propStyle,
              headX + headW * 0.35,
              headY + headH * 0.65,
              64 * scale * figScale,
              p.accentColor,
              p.detailColor,
              contourInk,
            );
          }
        }
      } else {
        // Disco Creature / Walking Object / Cosmic Mascot
        const torsoW = 118 * scale * figScale;
        const torsoH = 260 * scale * figScale;
        const headR = 58 * scale * figScale;
        const torsoTop = cy - torsoH * 0.58;

        // Curled sweeping tail or arms
        if (p.showTailOrLimbs) {
          outCtx.save();
          outCtx.strokeStyle = bodyFill;
          outCtx.lineWidth = 46 * scale * figScale;
          outCtx.lineCap = 'round';
          outCtx.beginPath();
          if (p.characterArchetype === 'walking-object') {
            // Expressive swinging arms
            outCtx.moveTo(cx - torsoW * 0.45, torsoTop + torsoH * 0.32);
            outCtx.quadraticCurveTo(cx - torsoW * 1.4, torsoTop + torsoH * 0.55, cx - torsoW * 1.05, torsoTop + torsoH * 0.85);
            outCtx.moveTo(cx + torsoW * 0.45, torsoTop + torsoH * 0.32);
            outCtx.quadraticCurveTo(cx + torsoW * 1.4, torsoTop + torsoH * 0.12, cx + torsoW * 1.25, torsoTop - torsoH * 0.12);
          } else {
            // Big curving cat tail arching over head toward prop
            outCtx.moveTo(cx - torsoW * 0.35, torsoTop + torsoH * 0.86);
            outCtx.bezierCurveTo(
              cx - torsoW * 2.2,
              torsoTop + torsoH * 0.72,
              cx - torsoW * 1.9,
              torsoTop - torsoH * 0.65,
              cx + torsoW * 0.25,
              torsoTop - torsoH * 0.56,
            );
            outCtx.quadraticCurveTo(
              cx + torsoW * 1.45,
              torsoTop - torsoH * 0.5,
              cx + torsoW * 1.65,
              torsoTop - torsoH * 0.24,
            );
          }
          outCtx.stroke();
          outCtx.restore();
        }

        // Main silhouette body + head/ears
        outCtx.save();
        outCtx.fillStyle = bodyFill;
        outCtx.beginPath();
        if (p.characterArchetype === 'cosmic-mascot') {
          outCtx.ellipse(cx, cy - torsoH * 0.05, torsoW * 0.95, torsoH * 0.58, 0, 0, Math.PI * 2);
        } else if (p.characterArchetype === 'walking-object') {
          outCtx.roundRect(cx - torsoW * 0.72, torsoTop, torsoW * 1.44, torsoH * 0.9, 28 * scale);
        } else {
          // Tall groovy cat silhouette
          outCtx.roundRect(cx - torsoW * 0.5, torsoTop, torsoW, torsoH, torsoW * 0.48);
          // Pointed cat ears
          outCtx.moveTo(cx - torsoW * 0.48, torsoTop + 26 * scale);
          outCtx.lineTo(cx - torsoW * 0.42, torsoTop - 36 * scale * figScale);
          outCtx.lineTo(cx - torsoW * 0.08, torsoTop + 6 * scale);
          outCtx.moveTo(cx + torsoW * 0.08, torsoTop + 6 * scale);
          outCtx.lineTo(cx + torsoW * 0.42, torsoTop - 36 * scale * figScale);
          outCtx.lineTo(cx + torsoW * 0.48, torsoTop + 26 * scale);
        }
        outCtx.fill();

        // Clip photo cutout or pattern inside torso
        if (!isBleedPass) {
          outCtx.save();
          outCtx.clip();
          if (p.surfaceMode === 'cutout') {
            drawCoverImage(
              outCtx,
              ctx.source,
              cx - torsoW * 0.9,
              torsoTop - 20 * scale,
              torsoW * 1.8,
              torsoH + 40 * scale,
            );
          } else {
            applyPatternOverlay(
              outCtx,
              cx - torsoW,
              torsoTop,
              torsoW * 2,
              torsoH,
              p.patternStyle,
              p.stripeCount,
              p.stripeColor,
              ctx.rng,
            );
          }
          outCtx.restore();
        }

        if (outlineW > 0 && !isBleedPass) {
          outCtx.strokeStyle = contourInk;
          outCtx.lineWidth = outlineW;
          outCtx.stroke();
        }
        outCtx.restore();

        // Platform boots!
        if (p.showBoots) {
          const bootPositions: ReadonlyArray<[number, number, number]> = [
            [cx - torsoW * 0.15, torsoTop + torsoH * 1.05, 0.2],
            [cx + torsoW * 0.98, torsoTop + torsoH * 0.94, -0.35],
          ];
          for (const [bx, by, rot] of bootPositions) {
            outCtx.save();
            outCtx.translate(bx, by);
            outCtx.rotate(rot);
            const bw = 98 * scale * figScale;
            const bh = 112 * scale * figScale;
            outCtx.fillStyle = bootFill;
            outCtx.beginPath();
            outCtx.moveTo(-bw * 0.35, -bh * 0.5);
            outCtx.lineTo(bw * 0.25, -bh * 0.5);
            outCtx.lineTo(bw * 0.35, bh * 0.1);
            outCtx.lineTo(bw * 0.65, bh * 0.2);
            outCtx.lineTo(bw * 0.65, bh * 0.55);
            outCtx.lineTo(bw * 0.15, bh * 0.55);
            outCtx.lineTo(bw * 0.1, bh * 0.32);
            outCtx.lineTo(-bw * 0.05, bh * 0.32);
            outCtx.lineTo(-bw * 0.05, bh * 0.55);
            outCtx.lineTo(-bw * 0.4, bh * 0.55);
            outCtx.closePath();
            outCtx.fill();
            if (outlineW > 0 && !isBleedPass) {
              outCtx.strokeStyle = contourInk;
              outCtx.lineWidth = outlineW;
              outCtx.stroke();
            }
            if (!isBleedPass) {
              outCtx.fillStyle = p.stripeColor;
              drawFivePointStar(outCtx, 0, -bh * 0.12, 13 * scale * figScale, 6 * scale * figScale, 0.2);
              drawFivePointStar(outCtx, bw * 0.34, bh * 0.34, 11 * scale * figScale, 5 * scale * figScale, -0.3);
            }
            outCtx.restore();
          }
        }

        // Eyes / Shades + Prop
        if (!isBleedPass) {
          const faceY = torsoTop + headR * 0.68;
          drawEyes(outCtx, cx + 6 * scale, faceY, torsoW * 0.52, p.eyeStyle, p.detailColor, contourInk);
          if (p.propStyle !== 'none') {
            drawPropObject(
              outCtx,
              p.propStyle,
              cx + torsoW * 1.65,
              torsoTop + headR * 0.55,
              48 * scale * figScale,
              p.accentColor,
              p.detailColor,
              contourInk,
            );
          }
        }
      }

      outCtx.restore();
    };

    if (p.inkBleed > 0) {
      renderCharacterLayer(p.inkBleed * scale, p.inkBleed * 0.6 * scale, true);
    }
    renderCharacterLayer(0, 0, false);

    // 4. Poster Typography
    if (p.showHeadline && p.headline.trim()) {
      outCtx.save();
      const fontStack =
        p.headlineFont === 'IBM Plex Mono'
          ? '"IBM Plex Mono", monospace'
          : `"${p.headlineFont}", "Switzer", system-ui, sans-serif`;
      const fontPx = Math.max(18, p.headlineSize * scale);
      outCtx.font = `800 ${fontPx}px ${fontStack}`;
      outCtx.fillStyle = p.detailColor;

      if (p.headlineOrientation === 'vertical-right') {
        const glyphs = computeVerticalTypePositions(
          p.headline.toUpperCase(),
          width - margin - fontPx * 0.55,
          margin + innerH * 0.28,
          margin + innerH * 0.64,
          fontPx,
        );
        outCtx.textAlign = 'center';
        outCtx.textBaseline = 'middle';
        for (const g of glyphs) {
          outCtx.fillText(g.char, g.x, g.y);
        }
      } else if (p.headlineOrientation === 'horizontal-mid') {
        outCtx.textAlign = 'left';
        outCtx.textBaseline = 'middle';
        outCtx.fillText(p.headline.trim(), margin + innerW * 0.18, height * 0.42);
      } else if (p.headlineOrientation === 'top-banner') {
        const lines = p.headline.split('\n').map((l) => l.trim()).filter(Boolean);
        outCtx.textAlign = 'left';
        outCtx.textBaseline = 'top';
        lines.forEach((line, idx) => {
          outCtx.fillText(line, margin, margin + idx * fontPx * 0.92);
        });
      } else {
        const chars = Array.from(p.headline.trim());
        outCtx.textAlign = 'center';
        outCtx.textBaseline = 'middle';
        chars.forEach((ch, idx) => {
          const t = chars.length > 1 ? idx / (chars.length - 1) : 0.5;
          outCtx.fillText(ch, margin + innerW * (0.2 + t * 0.6), margin + innerH * 0.14 + Math.sin(idx) * 14 * scale);
        });
      }
      outCtx.restore();
    }

    // 5. Festival Colophon Footer (with signature 3-dot Polish/Swiss poster mark)
    if (p.showColophon) {
      outCtx.save();
      const footerPx = Math.max(8, Math.round(11 * scale));
      outCtx.font = `600 ${footerPx}px "Switzer", system-ui, sans-serif`;
      outCtx.fillStyle = pickContrastInk(p.paperColor);
      outCtx.textBaseline = 'bottom';
      const footerY = height - Math.max(10 * scale, margin * 0.55);

      if (p.colophonLeft.trim()) {
        outCtx.textAlign = 'left';
        outCtx.fillText(p.colophonLeft.trim(), margin, footerY);
      }
      if (p.colophonRight.trim()) {
        outCtx.textAlign = 'right';
        outCtx.fillText(p.colophonRight.trim(), width - margin - 38 * scale, footerY);
      }
      // Three-dot colophon emblem
      for (let d = 0; d < 3; d++) {
        outCtx.beginPath();
        outCtx.arc(width - margin - (2 - d) * 11 * scale - 4 * scale, footerY - footerPx * 0.45, 3.5 * scale, 0, Math.PI * 2);
        outCtx.fill();
      }
      outCtx.restore();
    }

    // 6. Deterministic Screenprint Paper Grain
    if (p.printGrain > 0) {
      outCtx.save();
      const count = Math.round(((width * height) / 850) * (p.printGrain / 40) * 1.4);
      outCtx.fillStyle = pickContrastInk(p.paperColor);
      outCtx.globalAlpha = (p.printGrain / 100) * 0.25;
      const dot = Math.max(1, scale);
      for (let i = 0; i < count; i++) {
        outCtx.fillRect(ctx.rng() * width, ctx.rng() * height, dot, dot);
      }
      outCtx.restore();
    }

    outCtx.restore();
  },
};
