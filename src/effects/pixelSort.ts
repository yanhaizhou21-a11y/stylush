import type { Effect, EffectContext, EffectPreset, ParamSchema } from '../core/types';
import { buildScopeMaskCanvas } from '../core/webgl2';

export type PixelSortAxis = 'vertical' | 'horizontal' | 'angle';
export type PixelSortScanMode = 'threshold' | 'edges';
export type PixelSortThresholdBy = 'luminance' | 'saturation' | 'hue' | 'red' | 'green' | 'blue';
export type PixelSortBy = 'luminance' | 'hue' | 'saturation' | 'intensity';
export type PixelSortOrder = 'asc' | 'desc' | 'mirror';
export type PixelKeyMode = PixelSortThresholdBy | PixelSortBy;

export interface PixelSortParams extends Record<string, unknown> {
  axis: PixelSortAxis;
  angle: number;
  scanMode: PixelSortScanMode;
  thresholdBy: PixelSortThresholdBy;
  edgeThreshold: number;
  sortBy: PixelSortBy;
  sortOrder: PixelSortOrder;
  thresholdLow: number;
  thresholdHigh: number;
  invertMask: boolean;
  minSpan: number;
  maxSpan: number;
  spanJitter: number;
  previewMask: boolean;
  mix: number;
}

export const PIXEL_SORT_DEFAULTS: PixelSortParams = {
  axis: 'vertical',
  angle: 45,
  scanMode: 'threshold',
  thresholdBy: 'luminance',
  edgeThreshold: 28,
  sortBy: 'luminance',
  sortOrder: 'asc',
  thresholdLow: 24,
  thresholdHigh: 82,
  invertMask: false,
  minSpan: 4,
  maxSpan: 240,
  spanJitter: 0,
  previewMask: false,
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
      { value: 'angle', label: 'Angle' },
    ],
  },
  angle: {
    type: 'slider',
    group: 'Sort',
    label: 'Angle',
    min: 0,
    max: 360,
    step: 5,
    unit: '°',
    visibleWhen: (p) => p.axis === 'angle',
  },
  sortBy: {
    type: 'select',
    group: 'Sort',
    label: 'Sort Key',
    options: [
      { value: 'luminance', label: 'Luminance' },
      { value: 'hue', label: 'Hue' },
      { value: 'saturation', label: 'Saturation' },
      { value: 'intensity', label: 'Intensity' },
    ],
  },
  sortOrder: {
    type: 'segmented',
    group: 'Sort',
    label: 'Sort Order',
    options: [
      { value: 'asc', label: 'Asc' },
      { value: 'desc', label: 'Desc' },
      { value: 'mirror', label: 'Mirror' },
    ],
  },
  scanMode: {
    type: 'segmented',
    group: 'Detection',
    label: 'Scan Mode',
    options: [
      { value: 'threshold', label: 'Threshold' },
      { value: 'edges', label: 'Edges' },
    ],
  },
  thresholdBy: {
    type: 'select',
    group: 'Detection',
    label: 'Threshold Key',
    options: [
      { value: 'luminance', label: 'Luminance' },
      { value: 'saturation', label: 'Saturation' },
      { value: 'hue', label: 'Hue' },
      { value: 'red', label: 'Red' },
      { value: 'green', label: 'Green' },
      { value: 'blue', label: 'Blue' },
    ],
    visibleWhen: (p) => p.scanMode === 'threshold',
  },
  thresholdLow: {
    type: 'slider',
    group: 'Detection',
    label: 'Low Threshold',
    min: 0,
    max: 100,
    step: 1,
    unit: '%',
    visibleWhen: (p) => p.scanMode === 'threshold',
  },
  thresholdHigh: {
    type: 'slider',
    group: 'Detection',
    label: 'High Threshold',
    min: 0,
    max: 100,
    step: 1,
    unit: '%',
    visibleWhen: (p) => p.scanMode === 'threshold',
  },
  edgeThreshold: {
    type: 'slider',
    group: 'Detection',
    label: 'Edge Threshold',
    min: 5,
    max: 100,
    step: 1,
    unit: '%',
    visibleWhen: (p) => p.scanMode === 'edges',
  },
  invertMask: {
    type: 'toggle',
    group: 'Detection',
    label: 'Invert Mask',
  },
  minSpan: {
    type: 'slider',
    group: 'Spans',
    label: 'Min Span Length',
    min: 2,
    max: 64,
    step: 2,
    unit: 'px',
  },
  maxSpan: {
    type: 'slider',
    group: 'Spans',
    label: 'Max Span Length',
    min: 20,
    max: 600,
    step: 10,
    unit: 'px',
  },
  spanJitter: {
    type: 'slider',
    group: 'Spans',
    label: 'Span Jitter',
    min: 0,
    max: 100,
    step: 5,
    unit: '%',
  },
  previewMask: {
    type: 'toggle',
    group: 'Output',
    label: 'Preview Mask',
  },
  mix: {
    type: 'slider',
    group: 'Output',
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
      scanMode: 'threshold',
      thresholdBy: 'luminance',
      sortBy: 'luminance',
      sortOrder: 'asc',
      thresholdLow: 24,
      thresholdHigh: 82,
      invertMask: false,
      minSpan: 4,
      maxSpan: 240,
      spanJitter: 0,
      previewMask: false,
      mix: 100,
    },
  },
  {
    id: 'aeEdgeMelt',
    label: 'AE Edge Melt',
    subtitle: 'Sobel edge-bounded drip',
    params: {
      axis: 'vertical',
      scanMode: 'edges',
      edgeThreshold: 24,
      sortBy: 'luminance',
      sortOrder: 'desc',
      invertMask: false,
      minSpan: 6,
      maxSpan: 280,
      spanJitter: 20,
      previewMask: false,
      mix: 100,
    },
  },
  {
    id: 'diagonalDrift',
    label: 'Diagonal Drift',
    subtitle: '45° angled pixel smear',
    params: {
      axis: 'angle',
      angle: 45,
      scanMode: 'threshold',
      thresholdBy: 'luminance',
      sortBy: 'intensity',
      sortOrder: 'asc',
      thresholdLow: 20,
      thresholdHigh: 85,
      invertMask: false,
      minSpan: 4,
      maxSpan: 260,
      spanJitter: 15,
      previewMask: false,
      mix: 100,
    },
  },
  {
    id: 'hueCascade',
    label: 'Hue Cascade',
    subtitle: 'Chromatic spectrum',
    params: {
      axis: 'vertical',
      scanMode: 'threshold',
      thresholdBy: 'saturation',
      sortBy: 'hue',
      sortOrder: 'asc',
      thresholdLow: 18,
      thresholdHigh: 90,
      invertMask: false,
      minSpan: 4,
      maxSpan: 300,
      spanJitter: 0,
      previewMask: false,
      mix: 100,
    },
  },
  {
    id: 'mirrorPrism',
    label: 'Mirror Prism',
    subtitle: 'Symmetric center-peaked sort',
    params: {
      axis: 'horizontal',
      scanMode: 'edges',
      edgeThreshold: 30,
      sortBy: 'intensity',
      sortOrder: 'mirror',
      invertMask: false,
      minSpan: 8,
      maxSpan: 320,
      spanJitter: 10,
      previewMask: false,
      mix: 100,
    },
  },
  {
    id: 'horizontalStreak',
    label: 'Horizontal Streak',
    subtitle: 'Motion smear bands',
    params: {
      axis: 'horizontal',
      scanMode: 'threshold',
      thresholdBy: 'luminance',
      sortBy: 'luminance',
      sortOrder: 'asc',
      thresholdLow: 20,
      thresholdHigh: 78,
      invertMask: false,
      minSpan: 4,
      maxSpan: 340,
      spanJitter: 0,
      previewMask: false,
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

/**
 * Computes an integer 0..255 key byte for sorting or thresholding with zero allocations.
 */
export function computeKeyByte(
  r: number,
  g: number,
  b: number,
  mode: PixelKeyMode,
): number {
  switch (mode) {
    case 'red':
      return r & 0xff;
    case 'green':
      return g & 0xff;
    case 'blue':
      return b & 0xff;
    case 'luminance':
      return (77 * r + 150 * g + 29 * b) >> 8;
    case 'intensity':
      return ((r + g + b) / 3 + 0.5) | 0;
    case 'saturation': {
      const max = r > g ? (r > b ? r : b) : g > b ? g : b;
      const min = r < g ? (r < b ? r : b) : g < b ? g : b;
      if (max === 0) return 0;
      return (((max - min) * 255) / max + 0.5) | 0;
    }
    case 'hue': {
      const max = r > g ? (r > b ? r : b) : g > b ? g : b;
      const min = r < g ? (r < b ? r : b) : g < b ? g : b;
      const d = max - min;
      if (d === 0) return 0;
      let h: number;
      if (max === r) h = (g - b) / d + (g < b ? 6 : 0);
      else if (max === g) h = (b - r) / d + 2;
      else h = (r - g) / d + 4;
      const byte = ((h * 255) / 6 + 0.5) | 0;
      return byte > 255 ? 255 : byte;
    }
  }
}

/**
 * Computes a binary sortable mask (1 = sortable, 0 = span boundary) using
 * integer luminance and a 3x3 Sobel |Gx| + |Gy| gradient without Math.sqrt.
 */
export function computeSobelEdgeMask(
  rgba: Uint8ClampedArray,
  width: number,
  height: number,
  edgeThreshold: number,
  invertMask: boolean,
): Uint8Array {
  const total = width * height;
  const lum = new Uint8Array(total);
  for (let i = 0; i < total; i++) {
    const off = i * 4;
    lum[i] = (77 * rgba[off] + 150 * rgba[off + 1] + 29 * rgba[off + 2]) >> 8;
  }

  const mask = new Uint8Array(total);
  const threshold = edgeThreshold * 10.2;
  const defaultVal = invertMask ? 0 : 1;

  if (width < 3 || height < 3) {
    mask.fill(defaultVal);
    return mask;
  }

  // Top & bottom border rows
  mask.fill(defaultVal, 0, width);
  mask.fill(defaultVal, (height - 1) * width, total);

  for (let y = 1; y < height - 1; y++) {
    const row = y * width;
    mask[row] = defaultVal;
    mask[row + width - 1] = defaultVal;

    const prev = row - width;
    const next = row + width;

    for (let x = 1; x < width - 1; x++) {
      const p00 = lum[prev + x - 1];
      const p01 = lum[prev + x];
      const p02 = lum[prev + x + 1];
      const p10 = lum[row + x - 1];
      const p12 = lum[row + x + 1];
      const p20 = lum[next + x - 1];
      const p21 = lum[next + x];
      const p22 = lum[next + x + 1];

      const gx = -p00 + p02 - (p10 << 1) + (p12 << 1) - p20 + p22;
      const gy = -p00 - (p01 << 1) - p02 + p20 + (p21 << 1) + p22;
      const grad = (gx < 0 ? -gx : gx) + (gy < 0 ? -gy : gy);

      const isEdge = grad >= threshold;
      mask[row + x] = invertMask ? (isEdge ? 1 : 0) : isEdge ? 0 : 1;
    }
  }

  return mask;
}

/**
 * O(n) 256-bucket stable Counting Sort on a 32-bit RGBA pixel span.
 * Accepts optional pre-allocated scratch buffers for zero-GC inner loops.
 */
export function countingSortSpan(
  pixels: Uint32Array,
  keys: Uint8Array,
  start: number,
  end: number,
  order: PixelSortOrder,
  countsScratch?: Int32Array,
  tempPixelsScratch?: Uint32Array,
): void {
  const len = end - start;
  if (len <= 1) return;

  const counts = countsScratch ?? new Int32Array(256);
  const tempPixels = tempPixelsScratch ?? new Uint32Array(len);

  counts.fill(0);
  for (let i = start; i < end; i++) {
    counts[keys[i]]++;
  }

  let acc = 0;
  if (order === 'desc') {
    for (let b = 255; b >= 0; b--) {
      const c = counts[b];
      counts[b] = acc;
      acc += c;
    }
  } else {
    for (let b = 0; b < 256; b++) {
      const c = counts[b];
      counts[b] = acc;
      acc += c;
    }
  }

  for (let i = start; i < end; i++) {
    const k = keys[i];
    tempPixels[counts[k]++] = pixels[i];
  }

  if (order === 'mirror') {
    let lo = 0;
    let hi = len - 1;
    for (let i = 0; i < len; i++) {
      if ((i & 1) === 0) {
        pixels[start + lo++] = tempPixels[i];
      } else {
        pixels[start + hi--] = tempPixels[i];
      }
    }
  } else {
    for (let i = 0; i < len; i++) {
      pixels[start + i] = tempPixels[i];
    }
  }
}

interface SortBufferOptions {
  bytes: Uint8ClampedArray;
  width: number;
  height: number;
  vertical: boolean;
  params: PixelSortParams;
  rng: () => number;
}

function sortPixelBuffer(opts: SortBufferOptions): Uint8Array | null {
  const { bytes, width, height, vertical, params, rng } = opts;
  const pixels32 = new Uint32Array(bytes.buffer, bytes.byteOffset, width * height);

  const lowByte = Math.round((Math.min(params.thresholdLow, params.thresholdHigh) / 100) * 255);
  const highByte = Math.round((Math.max(params.thresholdLow, params.thresholdHigh) / 100) * 255);
  const minSpan = Math.max(2, Math.round(params.minSpan));
  const maxSpan = Math.max(minSpan, Math.round(params.maxSpan));
  const jitterFrac = Math.max(0, Math.min(1, params.spanJitter / 100));

  const edgeMask =
    params.scanMode === 'edges'
      ? computeSobelEdgeMask(bytes, width, height, params.edgeThreshold, params.invertMask)
      : null;

  const spanOverlay = params.previewMask ? new Uint8Array(width * height) : null;

  const lineLen = vertical ? height : width;
  const lineCount = vertical ? width : height;
  const lineKeys = new Uint8Array(lineLen);
  const lineSortable = new Uint8Array(lineLen);
  const linePixels = vertical ? new Uint32Array(lineLen) : pixels32;

  const counts = new Int32Array(256);
  const tempPixels = new Uint32Array(lineLen);

  for (let outer = 0; outer < lineCount; outer++) {
    for (let inner = 0; inner < lineLen; inner++) {
      const pIdx = vertical ? inner * width + outer : outer * width + inner;
      const byteOff = pIdx * 4;
      const a = bytes[byteOff + 3];

      if (vertical) {
        linePixels[inner] = pixels32[pIdx];
      }

      if (a === 0) {
        lineSortable[inner] = 0;
        lineKeys[inner] = 0;
        continue;
      }

      const r = bytes[byteOff];
      const g = bytes[byteOff + 1];
      const b = bytes[byteOff + 2];

      lineKeys[inner] = computeKeyByte(r, g, b, params.sortBy);

      if (edgeMask) {
        lineSortable[inner] = edgeMask[pIdx];
      } else {
        const threshVal = computeKeyByte(r, g, b, params.thresholdBy);
        const inRange = threshVal >= lowByte && threshVal <= highByte;
        lineSortable[inner] = params.invertMask ? (inRange ? 0 : 1) : inRange ? 1 : 0;
      }
    }

    const baseOffset = vertical ? 0 : outer * width;
    let pos = 0;
    while (pos < lineLen) {
      if (lineSortable[pos] === 0) {
        pos++;
        continue;
      }
      const start = pos;
      const effMax =
        jitterFrac > 0
          ? Math.max(minSpan, Math.round(maxSpan * (1 - jitterFrac * rng())))
          : maxSpan;

      while (pos < lineLen && pos - start < effMax && lineSortable[pos] === 1) {
        pos++;
      }

      const spanLen = pos - start;
      if (spanLen >= minSpan) {
        countingSortSpan(
          linePixels,
          lineKeys,
          baseOffset + start,
          baseOffset + pos,
          params.sortOrder,
          counts,
          tempPixels,
        );

        if (spanOverlay) {
          for (let k = start; k < pos; k++) {
            const pIdx = vertical ? k * width + outer : outer * width + k;
            spanOverlay[pIdx] = 1;
          }
        }
      }
    }

    if (vertical) {
      for (let inner = 0; inner < lineLen; inner++) {
        pixels32[inner * width + outer] = linePixels[inner];
      }
    }
  }

  return spanOverlay;
}

function applyPreviewOverlay(
  bytes: Uint8ClampedArray,
  spanOverlay: Uint8Array,
  scanMode: PixelSortScanMode,
): void {
  // Coral for threshold spans, cyan for edge-detected spans
  const ovR = scanMode === 'edges' ? 56 : 255;
  const ovG = scanMode === 'edges' ? 217 : 102;
  const ovB = scanMode === 'edges' ? 245 : 86;
  const ovAlpha = 0.62;
  const invAlpha = 1 - ovAlpha;

  for (let i = 0; i < spanOverlay.length; i++) {
    const off = i * 4;
    if (bytes[off + 3] === 0) continue;

    // Dim base image
    const dimR = bytes[off] * 0.35;
    const dimG = bytes[off + 1] * 0.35;
    const dimB = bytes[off + 2] * 0.35;

    if (spanOverlay[i] === 1) {
      bytes[off] = Math.round(dimR * invAlpha + ovR * ovAlpha);
      bytes[off + 1] = Math.round(dimG * invAlpha + ovG * ovAlpha);
      bytes[off + 2] = Math.round(dimB * invAlpha + ovB * ovAlpha);
    } else {
      bytes[off] = Math.round(dimR);
      bytes[off + 1] = Math.round(dimG);
      bytes[off + 2] = Math.round(dimB);
    }
  }
}

export const pixelSortEffect: Effect<PixelSortParams> = {
  id: 'pixelSort',
  name: 'Pixel Sort',
  category: 'pixel',
  params: PIXEL_SORT_SCHEMA,
  defaults: PIXEL_SORT_DEFAULTS,
  presets: PIXEL_SORT_PRESETS,

  render(ctx: EffectContext<PixelSortParams>): void {
    const { params, out, source, rng } = ctx;
    const W = out.width;
    const H = out.height;
    const outCtx = out.getContext('2d');
    if (!outCtx) return;

    const sortedCanvas = new OffscreenCanvas(W, H);
    const sCtx = sortedCanvas.getContext('2d');
    if (!sCtx) return;

    const mix = Math.max(0, Math.min(1, params.mix / 100));

    if (params.axis === 'angle') {
      const diag = Math.ceil(Math.hypot(W, H));
      const rotCanvas = new OffscreenCanvas(diag, diag);
      const rotCtx = rotCanvas.getContext('2d', { willReadFrequently: true });
      if (!rotCtx) return;

      const rad = (params.angle * Math.PI) / 180;
      rotCtx.clearRect(0, 0, diag, diag);
      rotCtx.save();
      rotCtx.translate(diag / 2, diag / 2);
      rotCtx.rotate(-rad);
      rotCtx.drawImage(source, -W / 2, -H / 2, W, H);
      rotCtx.restore();

      const rotImg = rotCtx.getImageData(0, 0, diag, diag);
      const spanOverlay = sortPixelBuffer({
        bytes: rotImg.data,
        width: diag,
        height: diag,
        vertical: false,
        params,
        rng,
      });

      if (params.previewMask && spanOverlay) {
        applyPreviewOverlay(rotImg.data, spanOverlay, params.scanMode);
      }

      rotCtx.putImageData(rotImg, 0, 0);

      sCtx.clearRect(0, 0, W, H);
      if (mix < 1 && !params.previewMask) {
        sCtx.drawImage(source, 0, 0, W, H);
        sCtx.globalAlpha = mix;
      }
      sCtx.save();
      sCtx.translate(W / 2, H / 2);
      sCtx.rotate(rad);
      sCtx.drawImage(rotCanvas, -diag / 2, -diag / 2);
      sCtx.restore();
      sCtx.globalAlpha = 1;
    } else {
      const srcBytes = getScaledSourcePixels(source, W, H);
      const sortedBytes = new Uint8ClampedArray(srcBytes);

      const spanOverlay = sortPixelBuffer({
        bytes: sortedBytes,
        width: W,
        height: H,
        vertical: params.axis === 'vertical',
        params,
        rng,
      });

      if (params.previewMask && spanOverlay) {
        applyPreviewOverlay(sortedBytes, spanOverlay, params.scanMode);
      } else if (mix < 1) {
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

      sCtx.putImageData(new ImageData(sortedBytes, W, H), 0, 0);
    }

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
