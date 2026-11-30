import { createRNG } from './rng';
import type {
  CoverTransform,
  CutoutBox,
  Mask,
  MaskCell,
  RegionStats,
  RgbColor,
} from './types';

export interface SubdivisionScanOptions {
  seed: number;
  splitMode: 'bsp' | 'quad';
  maxDepth: number;
  sensitivity: number;
  minCellSize: number;
  isolateBg: boolean;
  bgThreshold: number;
}

export interface CutoutScanOptions {
  seed: number;
  slotCount: number;
  posterWidth: number;
  posterHeight: number;
  splitRatio: number;
  saliencyBias: number;
  cutoutSize: number;
  aspectVariance: number;
  minPadding: number;
  manualCutouts: ReadonlyArray<CutoutBox>;
}

/**
 * Samples border perimeter pixels to estimate dominant backdrop color.
 * Faithful port of reference/object pattern.html L744-766.
 */
export function samplePerimeterBgColor(
  data: Uint8ClampedArray,
  w: number,
  h: number,
): RgbColor {
  if (w <= 0 || h <= 0) {
    return { r: 220, g: 160, b: 105 };
  }

  let rSum = 0;
  let gSum = 0;
  let bSum = 0;
  let count = 0;
  const step = Math.max(4, Math.floor(Math.min(w, h) / 40));

  for (let x = 0; x < w; x += step) {
    const topIdx = x * 4;
    const botIdx = ((h - 1) * w + x) * 4;
    rSum += data[topIdx] + data[botIdx];
    gSum += data[topIdx + 1] + data[botIdx + 1];
    bSum += data[topIdx + 2] + data[botIdx + 2];
    count += 2;
  }

  for (let y = 0; y < h; y += step) {
    const leftIdx = y * w * 4;
    const rightIdx = (y * w + (w - 1)) * 4;
    rSum += data[leftIdx] + data[rightIdx];
    gSum += data[leftIdx + 1] + data[rightIdx + 1];
    bSum += data[leftIdx + 2] + data[rightIdx + 2];
    count += 2;
  }

  if (count === 0) {
    return { r: 220, g: 160, b: 105 };
  }

  return {
    r: rSum / count,
    g: gSum / count,
    b: bSum / count,
  };
}

/**
 * Evaluates luminance variance, color saturation, and distance from sampled background.
 * Faithful port of reference/object pattern.html L772-839.
 */
export function analyzeSubdivisionRegion(
  data: Uint8ClampedArray,
  imgW: number,
  imgH: number,
  bgSampleColor: RgbColor,
  x: number,
  y: number,
  w: number,
  h: number,
): RegionStats {
  const x0 = Math.max(0, Math.floor(x));
  const y0 = Math.max(0, Math.floor(y));
  const x1 = Math.min(imgW, Math.floor(x + w));
  const y1 = Math.min(imgH, Math.floor(y + h));

  const stride = Math.max(2, Math.floor(Math.min(w, h) / 10));
  let rSum = 0;
  let gSum = 0;
  let bSum = 0;
  let lumSum = 0;
  let lumSqSum = 0;
  let bgDistSum = 0;
  let satSum = 0;
  let count = 0;

  for (let py = y0; py < y1; py += stride) {
    const rowOffset = py * imgW;
    for (let px = x0; px < x1; px += stride) {
      const idx = (rowOffset + px) * 4;
      const r = data[idx];
      const g = data[idx + 1];
      const b = data[idx + 2];

      rSum += r;
      gSum += g;
      bSum += b;

      const lum = 0.299 * r + 0.587 * g + 0.114 * b;
      lumSum += lum;
      lumSqSum += lum * lum;

      const dr = r - bgSampleColor.r;
      const dg = g - bgSampleColor.g;
      const db = b - bgSampleColor.b;
      bgDistSum += Math.sqrt(dr * dr + dg * dg + db * db);

      const maxC = Math.max(r, g, b);
      const minC = Math.min(r, g, b);
      satSum += maxC - minC;

      count++;
    }
  }

  if (count === 0) {
    return { variance: 0, saliency: 0, meanLum: 128, avgR: 128, avgG: 128, avgB: 128 };
  }

  const meanLum = lumSum / count;
  const variance = Math.sqrt(Math.max(0, lumSqSum / count - meanLum * meanLum));
  const meanBgDist = bgDistSum / count;
  const meanSat = satSum / count;

  const saliency = meanBgDist * 0.78 + meanSat * 0.35 + variance * 0.45;

  return {
    variance,
    saliency,
    meanLum,
    avgR: rSum / count,
    avgG: gSum / count,
    avgB: bSum / count,
  };
}

/**
 * Adaptive Quadtree / Asymmetric BSP subdivision scanner.
 * Faithful port of reference/object pattern.html L842-917.
 */
export function runSubdivisionScan(
  data: Uint8ClampedArray,
  w: number,
  h: number,
  bgSampleColor: RgbColor,
  opts: SubdivisionScanOptions,
): Mask {
  const rng = createRNG(opts.seed);
  const cells: MaskCell[] = [];

  const varThreshold = 58 - opts.sensitivity * 0.55;
  const bgCut = opts.bgThreshold * 1.45;

  function subdivide(rx: number, ry: number, rw: number, rh: number, depth: number): void {
    const stats = analyzeSubdivisionRegion(data, w, h, bgSampleColor, rx, ry, rw, rh);
    const isBackground = opts.isolateBg && stats.saliency < bgCut && stats.variance < 16;

    const canSplitSize = Math.min(rw, rh) >= opts.minCellSize * 1.65;
    const shouldSplit =
      depth < opts.maxDepth &&
      canSplitSize &&
      (depth < 2 || (!isBackground && (stats.variance > varThreshold || (depth < 4 && rng() < 0.42))));

    if (!shouldSplit) {
      cells.push({
        x: Math.floor(rx),
        y: Math.floor(ry),
        w: Math.ceil(rw),
        h: Math.ceil(rh),
        depth,
        isBackground,
        stats,
        rand: rng(),
        rand2: rng(),
        rand3: rng(),
      });
      return;
    }

    if (opts.splitMode === 'quad') {
      const hw = rw / 2;
      const hh = rh / 2;
      subdivide(rx, ry, hw, hh, depth + 1);
      subdivide(rx + hw, ry, rw - hw, hh, depth + 1);
      subdivide(rx, ry + hh, hw, rh - hh, depth + 1);
      subdivide(rx + hw, ry + hh, rw - hw, rh - hh, depth + 1);
    } else {
      const aspect = rw / rh;
      let splitVert: boolean;
      if (aspect > 1.35) splitVert = true;
      else if (aspect < 0.65) splitVert = false;
      else splitVert = rng() < 0.54;

      const ratio = 0.34 + rng() * 0.32;

      if (splitVert) {
        const w1 = Math.floor(rw * ratio);
        const w2 = rw - w1;
        subdivide(rx, ry, w1, rh, depth + 1);
        subdivide(rx + w1, ry, w2, rh, depth + 1);
      } else {
        const h1 = Math.floor(rh * ratio);
        const h2 = rh - h1;
        subdivide(rx, ry, rw, h1, depth + 1);
        subdivide(rx, ry + h1, rw, h2, depth + 1);
      }
    }
  }

  if (w > 0 && h > 0) {
    subdivide(0, 0, w, h, 0);
  }

  return {
    algorithm: 'subdivision',
    width: w,
    height: h,
    bgSampleColor,
    cells,
    cutouts: [],
    coverTransform: null,
  };
}

/**
 * Strided pixel saliency analyzer for cutout search.
 * Faithful port of reference/IMAGE PATTERN.html L1005-1062.
 */
export function analyzeCutoutRegion(
  data: Uint8ClampedArray,
  sourceW: number,
  sourceH: number,
  x: number,
  y: number,
  w: number,
  h: number,
): { variance: number; satDelta: number; contrast: number; saliency: number } {
  if (w <= 0 || h <= 0 || sourceW <= 0 || sourceH <= 0) {
    return { variance: 0, satDelta: 0, contrast: 0, saliency: 0 };
  }

  const x0 = Math.max(0, Math.floor(x));
  const y0 = Math.max(0, Math.floor(y));
  const x1 = Math.min(sourceW - 1, Math.floor(x + w));
  const y1 = Math.min(sourceH - 1, Math.floor(y + h));

  const stepX = Math.max(2, Math.floor((x1 - x0) / 14));
  const stepY = Math.max(2, Math.floor((y1 - y0) / 14));

  let count = 0;
  let sumLum = 0;
  let sumLumSq = 0;
  let sumSat = 0;
  let sumEdge = 0;

  for (let py = y0; py <= y1; py += stepY) {
    let prevLum = -1;
    for (let px = x0; px <= x1; px += stepX) {
      const idx = (py * sourceW + px) * 4;
      const r = data[idx];
      const g = data[idx + 1];
      const b = data[idx + 2];

      const lum = 0.299 * r + 0.587 * g + 0.114 * b;
      const maxC = r > g ? (r > b ? r : b) : g > b ? g : b;
      const minC = r < g ? (r < b ? r : b) : g < b ? g : b;
      const sat = maxC - minC;

      sumLum += lum;
      sumLumSq += lum * lum;
      sumSat += sat;

      if (prevLum >= 0) {
        sumEdge += Math.abs(lum - prevLum);
      }
      prevLum = lum;
      count++;
    }
  }

  if (count === 0) {
    return { variance: 0, satDelta: 0, contrast: 0, saliency: 0 };
  }

  const meanLum = sumLum / count;
  const variance = Math.sqrt(Math.max(0, sumLumSq / count - meanLum * meanLum)) / 128;
  const satDelta = sumSat / count / 255;
  const contrast = sumEdge / count / 128;
  const saliency = Math.min(1, variance * 0.45 + satDelta * 0.42 + contrast * 0.35);

  return { variance, satDelta, contrast, saliency };
}

/**
 * Computes cover-fit mapping for the bottom photo region.
 * Faithful port of reference/IMAGE PATTERN.html L1067-1101.
 */
export function computeCoverTransform(
  sourceW: number,
  sourceH: number,
  posterW: number,
  posterH: number,
  splitRatio: number,
): CoverTransform {
  const splitY = Math.round(posterH * splitRatio);
  const destW = posterW;
  const destH = posterH - splitY;

  const srcAspect = sourceW / Math.max(1, sourceH);
  const destAspect = destW / Math.max(1, destH);

  let cropW = sourceW;
  let cropH = sourceH;
  let cropX = 0;
  let cropY = 0;

  if (srcAspect > destAspect) {
    cropW = sourceH * destAspect;
    cropX = (sourceW - cropW) * 0.5;
  } else {
    cropH = sourceW / destAspect;
    cropY = (sourceH - cropH) * 0.5;
  }

  return {
    cropX,
    cropY,
    cropW,
    cropH,
    destX: 0,
    destY: splitY,
    destW,
    destH,
  };
}

export function posterRectToSourceRect(
  ct: CoverTransform,
  rx: number,
  ry: number,
  rw: number,
  rh: number,
): { sx: number; sy: number; sw: number; sh: number } {
  const scaleX = ct.cropW / ct.destW;
  const scaleY = ct.cropH / ct.destH;
  return {
    sx: ct.cropX + (rx - ct.destX) * scaleX,
    sy: ct.cropY + (ry - ct.destY) * scaleY,
    sw: rw * scaleX,
    sh: rh * scaleY,
  };
}

/**
 * Saliency-guided non-overlapping cutout search.
 * Faithful port of reference/IMAGE PATTERN.html L1115-1229.
 */
export function runCutoutScan(
  data: Uint8ClampedArray,
  sourceW: number,
  sourceH: number,
  opts: CutoutScanOptions,
): Mask {
  const ct = computeCoverTransform(
    sourceW,
    sourceH,
    opts.posterWidth,
    opts.posterHeight,
    opts.splitRatio,
  );
  const rng = createRNG(opts.seed);
  const pad = opts.minPadding;
  const edgeMargin = 16;

  const existingManual = new Map<number, CutoutBox>();
  for (const c of opts.manualCutouts) {
    if (c.manual) {
      existingManual.set(c.id, c);
    }
  }

  const placed: CutoutBox[] = [];
  const baseDim = Math.min(ct.destW, ct.destH) * 0.135 * opts.cutoutSize;

  for (let i = 0; i < opts.slotCount; i++) {
    const manualBox = existingManual.get(i);
    if (manualBox) {
      const rx = Math.max(
        ct.destX + 6,
        Math.min(ct.destX + ct.destW - manualBox.rw - 6, manualBox.rx),
      );
      const ry = Math.max(
        ct.destY + 6,
        Math.min(ct.destY + ct.destH - manualBox.rh - 6, manualBox.ry),
      );
      const src = posterRectToSourceRect(ct, rx, ry, manualBox.rw, manualBox.rh);
      placed.push({
        ...manualBox,
        id: i,
        rx,
        ry,
        ...src,
      });
      continue;
    }

    const v = opts.aspectVariance;
    let aspect = 1.0;
    const roll = rng();
    if (roll < 0.42) {
      aspect = 1.0 + (0.35 + rng() * 0.55) * v;
    } else if (roll < 0.72) {
      aspect = 1.0 / (1.0 + (0.28 + rng() * 0.48) * v);
    } else {
      aspect = 0.92 + rng() * 0.24;
    }

    const sizeJitter = 0.84 + rng() * 0.34;
    const rw = Math.round(
      Math.max(32, Math.min(ct.destW * 0.28, baseDim * Math.sqrt(aspect) * sizeJitter)),
    );
    const rh = Math.round(
      Math.max(32, Math.min(ct.destH * 0.32, (baseDim / Math.sqrt(aspect)) * sizeJitter)),
    );

    let bestCandidate: CutoutBox | null = null;
    let bestScore = -Infinity;
    const candidateTries = 34;

    for (let t = 0; t < candidateTries; t++) {
      const rx = Math.round(
        ct.destX + edgeMargin + rng() * Math.max(1, ct.destW - rw - edgeMargin * 2),
      );
      const ry = Math.round(
        ct.destY + edgeMargin + rng() * Math.max(1, ct.destH - rh - edgeMargin * 2),
      );

      let overlaps = false;
      for (let p = 0; p < placed.length; p++) {
        const b = placed[p];
        if (
          rx < b.rx + b.rw + pad &&
          rx + rw + pad > b.rx &&
          ry < b.ry + b.rh + pad &&
          ry + rh + pad > b.ry
        ) {
          overlaps = true;
          break;
        }
      }
      if (overlaps && t < candidateTries - 6) continue;

      const src = posterRectToSourceRect(ct, rx, ry, rw, rh);
      const metrics = analyzeCutoutRegion(data, sourceW, sourceH, src.sx, src.sy, src.sw, src.sh);

      const score =
        metrics.saliency * opts.saliencyBias +
        rng() * (1 - opts.saliencyBias * 0.75) -
        (overlaps ? 0.65 : 0);

      if (score > bestScore) {
        bestScore = score;
        bestCandidate = {
          id: i,
          rx,
          ry,
          rw,
          rh,
          ...src,
          saliency: metrics.saliency,
          manual: false,
        };
      }
    }

    if (bestCandidate) {
      placed.push(bestCandidate);
    }
  }

  return {
    algorithm: 'cutout',
    width: sourceW,
    height: sourceH,
    bgSampleColor: { r: 0, g: 0, b: 0 },
    cells: [],
    cutouts: placed,
    coverTransform: ct,
  };
}
