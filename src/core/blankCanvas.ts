import { normalizeHex } from './colorUtils';
import { normalizeWorkingBitmap } from './layerStack';
import { createRNG } from './rng';

export type CanvasFillMode = 'solid' | 'gradient';
export type GradientType = 'linear' | 'radial' | 'conic' | 'mesh';
export type GradientSurfaceEffect = 'clean' | 'grain' | 'halftone' | 'dither' | 'warp';
export type CanvasAspectPreset = '3:4' | '1:1' | '4:5' | '16:9' | '9:16';

export interface GradientColorStop {
  id: string;
  offset: number;
  color: string;
}

export interface CanvasGradientConfig {
  from: string;
  to: string;
  mid: string;
  useMid: boolean;
  stops?: GradientColorStop[];
  type: GradientType;
  angle: number;
  spread: number;
  centerX: number;
  centerY: number;
  effect: GradientSurfaceEffect;
  effectIntensity: number;
}

export interface CanvasBackgroundConfig {
  mode: CanvasFillMode;
  solidColor: string;
  aspect: CanvasAspectPreset;
  gradient: CanvasGradientConfig;
}

export const CANVAS_ASPECT_DIMENSIONS: Record<
  CanvasAspectPreset,
  { width: number; height: number }
> = {
  '3:4': { width: 1200, height: 1600 },
  '1:1': { width: 1200, height: 1200 },
  '4:5': { width: 1200, height: 1500 },
  '16:9': { width: 1600, height: 900 },
  '9:16': { width: 900, height: 1600 },
};

export const DEFAULT_CANVAS_BACKGROUND: CanvasBackgroundConfig = {
  mode: 'solid',
  solidColor: '#ffffff',
  aspect: '3:4',
  gradient: {
    from: '#ffffff',
    to: '#111216',
    mid: '#9984d8',
    useMid: false,
    type: 'linear',
    angle: 135,
    spread: 100,
    centerX: 50,
    centerY: 50,
    effect: 'clean',
    effectIntensity: 35,
  },
};

export function getAspectDimensions(aspect: CanvasAspectPreset): {
  width: number;
  height: number;
} {
  return CANVAS_ASPECT_DIMENSIONS[aspect] ?? CANVAS_ASPECT_DIMENSIONS['3:4'];
}

export interface GradientStop {
  offset: number;
  color: string;
}

export function buildGradientStops(
  gradient: Pick<CanvasGradientConfig, 'from' | 'to' | 'mid' | 'useMid' | 'type' | 'stops'>,
): GradientStop[] {
  if (gradient.stops && gradient.stops.length >= 2) {
    const sorted = [...gradient.stops]
      .map((s) => ({
        offset: Math.max(0, Math.min(1, s.offset)),
        color: normalizeHex(s.color) ?? '#ffffff',
      }))
      .sort((a, b) => a.offset - b.offset);

    if (gradient.type === 'conic') {
      const first = sorted[0]?.color ?? '#ffffff';
      const last = sorted[sorted.length - 1]?.color ?? first;
      if (last.toLowerCase() !== first.toLowerCase()) {
        return [
          ...sorted.map((s) => ({ offset: s.offset * 0.85, color: s.color })),
          { offset: 1, color: first },
        ];
      }
    }
    return sorted;
  }

  const from = normalizeHex(gradient.from) ?? '#ffffff';
  const to = normalizeHex(gradient.to) ?? '#111216';
  const mid = normalizeHex(gradient.mid) ?? '#9984d8';

  if (gradient.type === 'conic') {
    return gradient.useMid
      ? [
          { offset: 0, color: from },
          { offset: 0.35, color: mid },
          { offset: 0.68, color: to },
          { offset: 1, color: from },
        ]
      : [
          { offset: 0, color: from },
          { offset: 0.5, color: to },
          { offset: 1, color: from },
        ];
  }

  return gradient.useMid
    ? [
        { offset: 0, color: from },
        { offset: 0.5, color: mid },
        { offset: 1, color: to },
      ]
    : [
        { offset: 0, color: from },
        { offset: 1, color: to },
      ];
}

function hexToRgba(hex: string, alpha = 1): string {
  const clean = (normalizeHex(hex) ?? '#000000').slice(1);
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

function clampByte(n: number): number {
  return n < 0 ? 0 : n > 255 ? 255 : Math.round(n);
}

const BAYER_4X4 = [
  [0, 8, 2, 10],
  [12, 4, 14, 6],
  [3, 11, 1, 9],
  [15, 7, 13, 5],
];

function applyGradientSurfaceEffect(
  ctx: OffscreenCanvasRenderingContext2D,
  width: number,
  height: number,
  gradient: CanvasGradientConfig,
  seed: number,
): void {
  const amount = Math.max(0, Math.min(1, gradient.effectIntensity / 100));
  if (gradient.effect === 'clean' || amount <= 0) return;

  const img = ctx.getImageData(0, 0, width, height);
  const data = img.data;

  if (gradient.effect === 'grain') {
    const rng = createRNG(seed);
    const amp = amount * 58;
    for (let i = 0; i < data.length; i += 4) {
      const n = (rng() - 0.5) * amp;
      data[i] = clampByte(data[i] + n);
      data[i + 1] = clampByte(data[i + 1] + n);
      data[i + 2] = clampByte(data[i + 2] + n);
    }
    ctx.putImageData(img, 0, 0);
    return;
  }

  if (gradient.effect === 'dither') {
    const levels = 4;
    for (let y = 0; y < height; y++) {
      const row = BAYER_4X4[y & 3];
      for (let x = 0; x < width; x++) {
        const idx = (y * width + x) * 4;
        const threshold = (row[x & 3] / 16 - 0.5) * (255 / levels);
        for (let c = 0; c < 3; c++) {
          const orig = data[idx + c];
          const quantized =
            Math.round(
              Math.max(0, Math.min(255, orig + threshold)) / (255 / levels),
            ) *
            (255 / levels);
          data[idx + c] = clampByte(orig * (1 - amount) + quantized * amount);
        }
      }
    }
    ctx.putImageData(img, 0, 0);
    return;
  }

  if (gradient.effect === 'halftone') {
    const cell = Math.max(8, Math.round(18 - amount * 8));
    const half = cell * 0.5;
    const maxR = half * 0.92;
    const rad = (gradient.angle * Math.PI) / 180;
    const cos = Math.cos(rad);
    const sin = Math.sin(rad);

    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        const rx = x * cos + y * sin;
        const ry = -x * sin + y * cos;
        const cx = ((rx % cell) + cell) % cell - half;
        const cy = ((ry % cell) + cell) % cell - half;
        const dist = Math.hypot(cx, cy);

        const idx = (y * width + x) * 4;
        const lum =
          (0.2126 * data[idx] + 0.7152 * data[idx + 1] + 0.0722 * data[idx + 2]) /
          255;
        const dotRadius = (1 - lum) * maxR;
        const edge = Math.max(0, Math.min(1, 1 - (dist - dotRadius) / 1.5));
        const targetFactor = 1 - edge * 0.78 * amount;

        data[idx] = clampByte(data[idx] * targetFactor);
        data[idx + 1] = clampByte(data[idx + 1] * targetFactor);
        data[idx + 2] = clampByte(data[idx + 2] * targetFactor);
      }
    }
    ctx.putImageData(img, 0, 0);
    return;
  }

  if (gradient.effect === 'warp') {
    const copy = new Uint8ClampedArray(data);
    const freq = (2 * Math.PI) / Math.max(120, Math.min(width, height) * 0.42);
    const disp = amount * Math.min(width, height) * 0.08;
    const phase = (gradient.angle * Math.PI) / 180;

    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        const dx = Math.sin(y * freq + phase) * disp;
        const dy = Math.cos(x * freq - phase) * disp;
        const sx = Math.max(0, Math.min(width - 1, Math.round(x + dx)));
        const sy = Math.max(0, Math.min(height - 1, Math.round(y + dy)));
        const dstIdx = (y * width + x) * 4;
        const srcIdx = (sy * width + sx) * 4;
        data[dstIdx] = copy[srcIdx];
        data[dstIdx + 1] = copy[srcIdx + 1];
        data[dstIdx + 2] = copy[srcIdx + 2];
        data[dstIdx + 3] = copy[srcIdx + 3];
      }
    }
    ctx.putImageData(img, 0, 0);
  }
}

function drawGradientFill(
  ctx: OffscreenCanvasRenderingContext2D,
  width: number,
  height: number,
  gradient: CanvasGradientConfig,
): void {
  const stops = buildGradientStops(gradient);
  const spreadFactor = Math.max(0.2, Math.min(1.5, gradient.spread / 100));
  const cx = (gradient.centerX / 100) * width;
  const cy = (gradient.centerY / 100) * height;

  if (gradient.type === 'linear') {
    const rad = ((gradient.angle - 90) * Math.PI) / 180;
    const halfSpan =
      (Math.abs(width * Math.cos(rad)) + Math.abs(height * Math.sin(rad))) *
      0.5 *
      spreadFactor;
    const mx = width * 0.5;
    const my = height * 0.5;
    const x0 = mx - Math.cos(rad) * halfSpan;
    const y0 = my - Math.sin(rad) * halfSpan;
    const x1 = mx + Math.cos(rad) * halfSpan;
    const y1 = my + Math.sin(rad) * halfSpan;

    const grad = ctx.createLinearGradient(x0, y0, x1, y1);
    for (const s of stops) grad.addColorStop(s.offset, s.color);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, width, height);
    return;
  }

  if (gradient.type === 'radial') {
    const maxR = Math.hypot(width, height) * 0.65 * spreadFactor;
    const grad = ctx.createRadialGradient(cx, cy, 0, cx, cy, maxR);
    for (const s of stops) grad.addColorStop(s.offset, s.color);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, width, height);
    return;
  }

  if (gradient.type === 'conic') {
    const rad = (gradient.angle * Math.PI) / 180;
    const grad = ctx.createConicGradient(rad, cx, cy);
    for (const s of stops) grad.addColorStop(s.offset, s.color);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, width, height);
    return;
  }

  // Mesh: smooth multi-point radial blooms controlled by angle & spread
  const baseHex = stops[0]?.color ?? normalizeHex(gradient.from) ?? '#ffffff';
  const midHex =
    stops.length > 2
      ? stops[Math.floor(stops.length / 2)].color
      : gradient.useMid
        ? normalizeHex(gradient.mid) ?? '#9984d8'
        : stops[stops.length - 1]?.color ?? '#111216';
  const endHex = stops[stops.length - 1]?.color ?? normalizeHex(gradient.to) ?? '#111216';

  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, width, height);

  const angleRad = (gradient.angle * Math.PI) / 180;
  const radius = Math.max(width, height) * 0.72 * spreadFactor;
  const blobs = [
    {
      x: cx + Math.cos(angleRad) * width * 0.28,
      y: cy + Math.sin(angleRad) * height * 0.28,
      color: endHex,
      alpha: 0.92,
      r: radius,
    },
    {
      x: cx + Math.cos(angleRad + 2.15) * width * 0.3,
      y: cy + Math.sin(angleRad + 2.15) * height * 0.3,
      color: midHex,
      alpha: 0.78,
      r: radius * 0.88,
    },
    {
      x: cx + Math.cos(angleRad + 4.2) * width * 0.26,
      y: cy + Math.sin(angleRad + 4.2) * height * 0.26,
      color: stops[1]?.color ?? baseHex,
      alpha: 0.65,
      r: radius * 0.75,
    },
  ];

  for (const b of blobs) {
    const g = ctx.createRadialGradient(b.x, b.y, 0, b.x, b.y, b.r);
    g.addColorStop(0, hexToRgba(b.color, b.alpha));
    g.addColorStop(0.55, hexToRgba(b.color, b.alpha * 0.35));
    g.addColorStop(1, hexToRgba(b.color, 0));
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, width, height);
  }
}

/**
 * Renders the customizable Blank Canvas (1 Solid color or 1 Gradient + Surface Effect)
 * into master and working ImageBitmaps so all Stylush effects and exporters treat it as a source.
 */
export async function renderBlankCanvasBitmap(
  config: CanvasBackgroundConfig,
  seed = 4091,
): Promise<{
  master: ImageBitmap;
  working: ImageBitmap;
  width: number;
  height: number;
}> {
  const { width, height } = getAspectDimensions(config.aspect);
  const canvas = new OffscreenCanvas(width, height);
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) {
    throw new Error('Failed to acquire 2D context for blank canvas');
  }

  if (config.mode === 'solid') {
    ctx.fillStyle = normalizeHex(config.solidColor) ?? '#ffffff';
    ctx.fillRect(0, 0, width, height);
  } else {
    drawGradientFill(ctx, width, height, config.gradient);
    applyGradientSurfaceEffect(ctx, width, height, config.gradient, seed);
  }

  const master = await createImageBitmap(canvas);
  const working = await normalizeWorkingBitmap(master, 1200);
  return { master, working, width, height };
}
