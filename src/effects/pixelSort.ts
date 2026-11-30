import type { Effect, EffectContext, EffectPreset, ParamSchema } from '../core/types';
import { buildScopeMaskCanvas } from '../core/webgl2';

export interface PixelSortParams extends Record<string, unknown> {
  axis: 'vertical' | 'horizontal';
  sortBy: 'luminance' | 'hue' | 'saturation';
  thresholdLow: number;
  thresholdHigh: number;
  reverse: boolean;
  maxSpan: number;
  mix: number;
}

export const PIXEL_SORT_DEFAULTS: PixelSortParams = {
  axis: 'vertical',
  sortBy: 'luminance',
  thresholdLow: 24,
  thresholdHigh: 82,
  reverse: false,
  maxSpan: 240,
  mix: 100,
};

export const PIXEL_SORT_SCHEMA: ParamSchema<PixelSortParams> = {
  axis: {
    type: 'segmented',
    group: 'Sort',
    label: 'Sort Axis',
    options: [
      { value: 'vertical', label: 'Vertical' },
      { value: 'horizontal', label: 'Horizontal' },
    ],
  },
  sortBy: {
    type: 'segmented',
    group: 'Sort',
    label: 'Sort Key',
    options: [
      { value: 'luminance', label: 'Luminance' },
      { value: 'hue', label: 'Hue' },
      { value: 'saturation', label: 'Saturation' },
    ],
  },
  thresholdLow: {
    type: 'slider',
    group: 'Thresholds',
    label: 'Low Threshold',
    min: 0,
    max: 100,
    step: 1,
    unit: '%',
  },
  thresholdHigh: {
    type: 'slider',
    group: 'Thresholds',
    label: 'High Threshold',
    min: 0,
    max: 100,
    step: 1,
    unit: '%',
  },
  maxSpan: {
    type: 'slider',
    group: 'Thresholds',
    label: 'Max Span Length',
    min: 20,
    max: 600,
    step: 10,
    unit: 'px',
  },
  reverse: {
    type: 'toggle',
    group: 'Sort',
    label: 'Reverse Sort Direction',
  },
  mix: {
    type: 'slider',
    group: 'Thresholds',
    label: 'Effect Mix',
    min: 0,
    max: 100,
    step: 1,
    unit: '%',
  },
};

export const PIXEL_SORT_PRESETS: ReadonlyArray<EffectPreset<PixelSortParams>> = [
  {
    id: 'verticalMelt',
    label: 'Vertical Melt',
    subtitle: 'Classic luminance drip',
    params: {
      axis: 'vertical',
      sortBy: 'luminance',
      thresholdLow: 24,
      thresholdHigh: 82,
      reverse: false,
      maxSpan: 240,
      mix: 100,
    },
  },
  {
    id: 'horizontalStreak',
    label: 'Horizontal Streak',
    subtitle: 'Motion smear bands',
    params: {
      axis: 'horizontal',
      sortBy: 'luminance',
      thresholdLow: 20,
      thresholdHigh: 78,
      reverse: false,
      maxSpan: 320,
      mix: 100,
    },
  },
  {
    id: 'hueCascade',
    label: 'Hue Cascade',
    subtitle: 'Chromatic spectrum',
    params: {
      axis: 'vertical',
      sortBy: 'hue',
      thresholdLow: 18,
      thresholdHigh: 88,
      reverse: false,
      maxSpan: 280,
      mix: 100,
    },
  },
  {
    id: 'highlightDrip',
    label: 'Highlight Drip',
    subtitle: 'Reversed brights',
    params: {
      axis: 'vertical',
      sortBy: 'luminance',
      thresholdLow: 45,
      thresholdHigh: 96,
      reverse: true,
      maxSpan: 180,
      mix: 100,
    },
  },
];

const sourcePixelCache = new WeakMap<ImageBitmap, ImageData>();

function getScaledSourcePixels(
  source: ImageBitmap,
  width: number,
  height: number,
): Uint8ClampedArray {
  if (source.width === width && source.height === height) {
    const cached = sourcePixelCache.get(source);
    if (cached) return new Uint8ClampedArray(cached.data);
  }
  const c = new OffscreenCanvas(width, height);
  const ctx = c.getContext('2d', { willReadFrequently: true });
  if (!ctx) return new Uint8ClampedArray(width * height * 4);
  ctx.drawImage(source, 0, 0, width, height);
  const imgData = ctx.getImageData(0, 0, width, height);
  if (source.width === width && source.height === height) {
    sourcePixelCache.set(source, imgData);
  }
  return new Uint8ClampedArray(imgData.data);
}

function computeSortKey(
  r: number,
  g: number,
  b: number,
  sortBy: PixelSortParams['sortBy'],
): number {
  if (sortBy === 'luminance') {
    return (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  }
  const rf = r / 255;
  const gf = g / 255;
  const bf = b / 255;
  const max = Math.max(rf, gf, bf);
  const min = Math.min(rf, gf, bf);
  const d = max - min;

  if (sortBy === 'saturation') {
    return max === 0 ? 0 : d / max;
  }

  // Hue
  if (d === 0) return 0;
  let h = 0;
  if (max === rf) h = ((gf - bf) / d + (gf < bf ? 6 : 0)) / 6;
  else if (max === gf) h = ((bf - rf) / d + 2) / 6;
  else h = ((rf - gf) / d + 4) / 6;
  return h;
}

export const pixelSortEffect: Effect<PixelSortParams> = {
  id: 'pixelSort',
  name: 'Pixel Sort',
  category: 'pixel',
  params: PIXEL_SORT_SCHEMA,
  defaults: PIXEL_SORT_DEFAULTS,
  presets: PIXEL_SORT_PRESETS,

  render(ctx: EffectContext<PixelSortParams>): void {
    const { params, out, source } = ctx;
    const W = out.width;
    const H = out.height;
    const outCtx = out.getContext('2d');
    if (!outCtx) return;

    const srcBytes = getScaledSourcePixels(source, W, H);
    const sortedBytes = new Uint8ClampedArray(srcBytes);

    const low = Math.min(params.thresholdLow, params.thresholdHigh) / 100;
    const high = Math.max(params.thresholdLow, params.thresholdHigh) / 100;
    const reverse = params.reverse;
    const maxSpan = Math.max(4, Math.round(params.maxSpan));

    const sortSpan = (indices: number[], keys: number[], start: number, end: number) => {
      const len = end - start;
      if (len <= 1) return;

      const items = new Array<{ r: number; g: number; b: number; a: number; k: number }>(
        len,
      );
      for (let i = 0; i < len; i++) {
        const idx = indices[start + i];
        items[i] = {
          r: sortedBytes[idx],
          g: sortedBytes[idx + 1],
          b: sortedBytes[idx + 2],
          a: sortedBytes[idx + 3],
          k: keys[start + i],
        };
      }

      items.sort((a, b) => (reverse ? b.k - a.k : a.k - b.k));

      for (let i = 0; i < len; i++) {
        const idx = indices[start + i];
        sortedBytes[idx] = items[i].r;
        sortedBytes[idx + 1] = items[i].g;
        sortedBytes[idx + 2] = items[i].b;
        sortedBytes[idx + 3] = items[i].a;
      }
    };

    if (params.axis === 'horizontal') {
      const indices = new Array<number>(W);
      const keys = new Array<number>(W);
      const lums = new Array<number>(W);

      for (let y = 0; y < H; y++) {
        for (let x = 0; x < W; x++) {
          const idx = (y * W + x) * 4;
          const r = sortedBytes[idx];
          const g = sortedBytes[idx + 1];
          const b = sortedBytes[idx + 2];
          indices[x] = idx;
          lums[x] = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
          keys[x] = computeSortKey(r, g, b, params.sortBy);
        }

        let x = 0;
        while (x < W) {
          if (lums[x] < low || lums[x] > high) {
            x++;
            continue;
          }
          const start = x;
          while (x < W && x - start < maxSpan && lums[x] >= low && lums[x] <= high) {
            x++;
          }
          sortSpan(indices, keys, start, x);
        }
      }
    } else {
      const indices = new Array<number>(H);
      const keys = new Array<number>(H);
      const lums = new Array<number>(H);

      for (let x = 0; x < W; x++) {
        for (let y = 0; y < H; y++) {
          const idx = (y * W + x) * 4;
          const r = sortedBytes[idx];
          const g = sortedBytes[idx + 1];
          const b = sortedBytes[idx + 2];
          indices[y] = idx;
          lums[y] = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
          keys[y] = computeSortKey(r, g, b, params.sortBy);
        }

        let y = 0;
        while (y < H) {
          if (lums[y] < low || lums[y] > high) {
            y++;
            continue;
          }
          const start = y;
          while (y < H && y - start < maxSpan && lums[y] >= low && lums[y] <= high) {
            y++;
          }
          sortSpan(indices, keys, start, y);
        }
      }
    }

    const mix = params.mix / 100;
    if (mix < 1) {
      for (let i = 0; i < sortedBytes.length; i += 4) {
        sortedBytes[i] = Math.round(srcBytes[i] + (sortedBytes[i] - srcBytes[i]) * mix);
        sortedBytes[i + 1] = Math.round(
          srcBytes[i + 1] + (sortedBytes[i + 1] - srcBytes[i + 1]) * mix,
        );
        sortedBytes[i + 2] = Math.round(
          srcBytes[i + 2] + (sortedBytes[i + 2] - srcBytes[i + 2]) * mix,
        );
      }
    }

    const sortedCanvas = new OffscreenCanvas(W, H);
    const sCtx = sortedCanvas.getContext('2d');
    if (!sCtx) return;
    sCtx.putImageData(new ImageData(sortedBytes, W, H), 0, 0);

    outCtx.clearRect(0, 0, W, H);
    const maskCanvas = buildScopeMaskCanvas(ctx.mask, ctx.scope, W, H);
    if (!maskCanvas) {
      outCtx.drawImage(sortedCanvas, 0, 0);
      return;
    }

    outCtx.drawImage(source, 0, 0, W, H);
    sCtx.globalCompositeOperation = 'destination-in';
    sCtx.drawImage(maskCanvas, 0, 0);
    outCtx.drawImage(sortedCanvas, 0, 0);
  },
};
