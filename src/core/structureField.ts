import { createRNG } from './rng';
import type { LobeSeed, Mask, RgbColor, StructureFieldData } from './types';

export interface StructureScanOptions {
  seed: number;
  sigma: number;
  lobeCount: number;
}

/**
 * Samples a 16x16 grid to detect solid/near-uniform Blank Canvas sources so
 * structure-driven effects can smoothly switch to procedural synthesis in 'auto' mode.
 */
export function detectBlankOrUniformSource(
  rgba: Uint8ClampedArray,
  width: number,
  height: number,
): boolean {
  if (width <= 0 || height <= 0) return true;
  const grid = 16;
  let count = 0;
  let sumLum = 0;
  let sumLumSq = 0;
  let sumR = 0;
  let sumRSq = 0;
  let sumG = 0;
  let sumGSq = 0;
  let sumB = 0;
  let sumBSq = 0;

  for (let gy = 0; gy < grid; gy++) {
    const py = Math.min(height - 1, Math.floor(((gy + 0.5) / grid) * height));
    for (let gx = 0; gx < grid; gx++) {
      const px = Math.min(width - 1, Math.floor(((gx + 0.5) / grid) * width));
      const idx = (py * width + px) * 4;
      const r = rgba[idx] ?? 0;
      const g = rgba[idx + 1] ?? 0;
      const b = rgba[idx + 2] ?? 0;
      const lum = 0.299 * r + 0.587 * g + 0.114 * b;
      sumLum += lum;
      sumLumSq += lum * lum;
      sumR += r;
      sumRSq += r * r;
      sumG += g;
      sumGSq += g * g;
      sumB += b;
      sumBSq += b * b;
      count++;
    }
  }

  if (count === 0) return true;
  const meanLum = sumLum / count;
  const lumStd = Math.sqrt(Math.max(0, sumLumSq / count - meanLum * meanLum));
  const rStd = Math.sqrt(Math.max(0, sumRSq / count - (sumR / count) ** 2));
  const gStd = Math.sqrt(Math.max(0, sumGSq / count - (sumG / count) ** 2));
  const bStd = Math.sqrt(Math.max(0, sumBSq / count - (sumB / count) ** 2));
  const maxChannelStd = Math.max(rStd, gStd, bStd);

  return lumStd < 3.5 && maxChannelStd < 5.0;
}

function gaussianBlur2D(
  src: Float32Array,
  w: number,
  h: number,
  radius: number,
): Float32Array {
  const r = Math.max(1, Math.min(10, Math.round(radius)));
  const sigma = Math.max(0.6, r * 0.55);
  const kernel = new Float32Array(r * 2 + 1);
  let kSum = 0;
  for (let i = -r; i <= r; i++) {
    const v = Math.exp(-(i * i) / (2 * sigma * sigma));
    kernel[i + r] = v;
    kSum += v;
  }
  for (let i = 0; i < kernel.length; i++) kernel[i] /= kSum;

  const tmp = new Float32Array(w * h);
  const dst = new Float32Array(w * h);

  // Horizontal pass
  for (let y = 0; y < h; y++) {
    const row = y * w;
    for (let x = 0; x < w; x++) {
      let acc = 0;
      for (let k = -r; k <= r; k++) {
        const sx = Math.max(0, Math.min(w - 1, x + k));
        acc += src[row + sx] * kernel[k + r];
      }
      tmp[row + x] = acc;
    }
  }

  // Vertical pass
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      let acc = 0;
      for (let k = -r; k <= r; k++) {
        const sy = Math.max(0, Math.min(h - 1, y + k));
        acc += tmp[sy * w + x] * kernel[k + r];
      }
      dst[y * w + x] = acc;
    }
  }

  return dst;
}

/**
 * Computes a smoothed 2D structure tensor eigenvector field (tangents aligned along edges
 * and tonal ridges) at up to 320px max dimension for fast worker execution.
 */
export function computeStructureTensorField(
  rgba: Uint8ClampedArray,
  width: number,
  height: number,
  sigma = 3,
): StructureFieldData {
  const maxDim = 320;
  const scale = Math.min(1, maxDim / Math.max(1, width, height));
  const fw = Math.max(8, Math.round(width * scale));
  const fh = Math.max(8, Math.round(height * scale));
  const n = fw * fh;

  const luminance = new Float32Array(n);
  for (let y = 0; y < fh; y++) {
    const sy = Math.min(height - 1, Math.floor((y / fh) * height));
    for (let x = 0; x < fw; x++) {
      const sx = Math.min(width - 1, Math.floor((x / fw) * width));
      const idx = (sy * width + sx) * 4;
      const r = (rgba[idx] ?? 0) / 255;
      const g = (rgba[idx + 1] ?? 0) / 255;
      const b = (rgba[idx + 2] ?? 0) / 255;
      luminance[y * fw + x] = 0.299 * r + 0.587 * g + 0.114 * b;
    }
  }

  const jxxRaw = new Float32Array(n);
  const jxyRaw = new Float32Array(n);
  const jyyRaw = new Float32Array(n);
  const gradMag = new Float32Array(n);
  let maxGrad = 1e-5;

  const sampleL = (x: number, y: number): number => {
    const cx = Math.max(0, Math.min(fw - 1, x));
    const cy = Math.max(0, Math.min(fh - 1, y));
    return luminance[cy * fw + cx];
  };

  for (let y = 0; y < fh; y++) {
    for (let x = 0; x < fw; x++) {
      const tl = sampleL(x - 1, y - 1);
      const tc = sampleL(x, y - 1);
      const tr = sampleL(x + 1, y - 1);
      const ml = sampleL(x - 1, y);
      const mr = sampleL(x + 1, y);
      const bl = sampleL(x - 1, y + 1);
      const bc = sampleL(x, y + 1);
      const br = sampleL(x + 1, y + 1);

      const gx = (-tl + tr - 2 * ml + 2 * mr - bl + br) * 0.25;
      const gy = (-tl - 2 * tc - tr + bl + 2 * bc + br) * 0.25;
      const i = y * fw + x;
      jxxRaw[i] = gx * gx;
      jxyRaw[i] = gx * gy;
      jyyRaw[i] = gy * gy;
      const mag = Math.hypot(gx, gy);
      gradMag[i] = mag;
      if (mag > maxGrad) maxGrad = mag;
    }
  }

  const jxx = gaussianBlur2D(jxxRaw, fw, fh, sigma);
  const jxy = gaussianBlur2D(jxyRaw, fw, fh, sigma);
  const jyy = gaussianBlur2D(jyyRaw, fw, fh, sigma);

  const tangentX = new Float32Array(n);
  const tangentY = new Float32Array(n);
  const coherence = new Float32Array(n);
  const ridgeEnergy = new Float32Array(n);

  for (let i = 0; i < n; i++) {
    const xx = jxx[i];
    const xy = jxy[i];
    const yy = jyy[i];
    const diff = xx - yy;
    const disc = Math.sqrt(diff * diff + 4 * xy * xy);
    const trace = xx + yy;

    if (trace < 1e-7) {
      // Smooth fallback flow for flat regions
      const px = i % fw;
      const py = Math.floor(i / fw);
      const fallbackAngle = Math.sin((px / fw) * 3.14) * 0.4 + Math.cos((py / fh) * 3.14) * 0.4;
      tangentX[i] = Math.cos(fallbackAngle);
      tangentY[i] = Math.sin(fallbackAngle);
      coherence[i] = 0;
    } else {
      const gradAngle = 0.5 * Math.atan2(2 * xy, diff);
      const tangentAngle = gradAngle + Math.PI * 0.5;
      tangentX[i] = Math.cos(tangentAngle);
      tangentY[i] = Math.sin(tangentAngle);
      coherence[i] = Math.max(0, Math.min(1, disc / (trace + 1e-6)));
    }
    ridgeEnergy[i] = Math.max(0, Math.min(1, gradMag[i] / maxGrad));
  }

  return {
    width: fw,
    height: fh,
    tangentX,
    tangentY,
    coherence,
    luminance,
    ridgeEnergy,
  };
}

/**
 * Extracts deterministic organic colony lobe seeds from image saliency peaks,
 * or synthesizes a sweeping coral/archipelago cluster when the source is uniform.
 */
export function extractSaliencyLobeSeeds(
  rgba: Uint8ClampedArray,
  width: number,
  height: number,
  bgSampleColor: RgbColor,
  count: number,
  seed: number,
  isUniform = false,
): LobeSeed[] {
  const rng = createRNG(seed ^ 0x51f23a);
  const targetCount = Math.max(4, Math.min(48, Math.round(count)));

  if (isUniform || width <= 0 || height <= 0) {
    // Procedural curving archipelago cluster (inspired by layered bioluminescent reefs)
    const seeds: LobeSeed[] = [];
    const spineAngle = (rng() - 0.5) * 0.9 - 0.55;
    const cosA = Math.cos(spineAngle);
    const sinA = Math.sin(spineAngle);
    for (let i = 0; i < targetCount; i++) {
      const t = i / Math.max(1, targetCount - 1);
      const along = (t - 0.45) * 0.78;
      const curve = Math.sin(t * Math.PI * 1.65) * 0.14 + (rng() - 0.5) * 0.24;
      const x = Math.max(0.12, Math.min(0.88, 0.54 + along * cosA - curve * sinA));
      const y = Math.max(0.12, Math.min(0.88, 0.5 + along * sinA + curve * cosA));
      const radius = 0.11 + (1 - Math.abs(t - 0.5)) * 0.09 + rng() * 0.07;
      seeds.push({
        x,
        y,
        radius,
        weight: 0.65 + rng() * 0.35,
        depthIndex: t,
      });
    }
    return seeds;
  }

  // Coarse saliency scoring grid
  const gw = 72;
  const gh = Math.max(24, Math.round((72 * height) / Math.max(1, width)));
  const score = new Float32Array(gw * gh);

  for (let y = 0; y < gh; y++) {
    const sy = Math.min(height - 1, Math.floor(((y + 0.5) / gh) * height));
    for (let x = 0; x < gw; x++) {
      const sx = Math.min(width - 1, Math.floor(((x + 0.5) / gw) * width));
      const idx = (sy * width + sx) * 4;
      const r = rgba[idx] ?? 0;
      const g = rgba[idx + 1] ?? 0;
      const b = rgba[idx + 2] ?? 0;
      const bgDist =
        Math.hypot(r - bgSampleColor.r, g - bgSampleColor.g, b - bgSampleColor.b) /
        442;
      const sat = (Math.max(r, g, b) - Math.min(r, g, b)) / 255;
      const lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
      const centerDist = Math.hypot(x / gw - 0.5, y / gh - 0.5);
      const prior = Math.max(0, 1 - centerDist * 1.15) * 0.22;
      score[y * gw + x] = bgDist * 0.55 + sat * 0.25 + lum * 0.15 + prior + rng() * 0.04;
    }
  }

  // Greedy non-maximum suppression
  const minSpacing = Math.max(0.06, 0.45 / Math.sqrt(targetCount));
  const candidates: Array<{ x: number; y: number; s: number }> = [];
  for (let y = 1; y < gh - 1; y++) {
    for (let x = 1; x < gw - 1; x++) {
      candidates.push({
        x: (x + 0.5) / gw,
        y: (y + 0.5) / gh,
        s: score[y * gw + x],
      });
    }
  }
  candidates.sort((a, b) => b.s - a.s);

  const chosen: LobeSeed[] = [];
  for (let i = 0; i < candidates.length && chosen.length < targetCount; i++) {
    const c = candidates[i];
    let tooClose = false;
    for (let j = 0; j < chosen.length; j++) {
      if (Math.hypot(c.x - chosen[j].x, c.y - chosen[j].y) < minSpacing) {
        tooClose = true;
        break;
      }
    }
    if (tooClose) continue;
    chosen.push({
      x: c.x,
      y: c.y,
      radius: 0.1 + Math.min(0.14, c.s * 0.12) + rng() * 0.05,
      weight: Math.max(0.35, Math.min(1, c.s)),
      depthIndex: chosen.length / Math.max(1, targetCount - 1),
    });
  }

  while (chosen.length < targetCount) {
    const t = chosen.length / Math.max(1, targetCount - 1);
    chosen.push({
      x: 0.15 + rng() * 0.7,
      y: 0.15 + rng() * 0.7,
      radius: 0.1 + rng() * 0.08,
      weight: 0.5 + rng() * 0.4,
      depthIndex: t,
    });
  }

  return chosen;
}

export function runStructureScan(
  rgba: Uint8ClampedArray,
  width: number,
  height: number,
  bgSampleColor: RgbColor,
  opts: StructureScanOptions,
): Mask {
  const isUniformSource = detectBlankOrUniformSource(rgba, width, height);
  const structureField = computeStructureTensorField(rgba, width, height, opts.sigma);
  const lobeSeeds = extractSaliencyLobeSeeds(
    rgba,
    width,
    height,
    bgSampleColor,
    opts.lobeCount,
    opts.seed,
    isUniformSource,
  );

  return {
    algorithm: 'structure',
    width,
    height,
    bgSampleColor,
    cells: [],
    cutouts: [],
    coverTransform: null,
    structureField,
    lobeSeeds,
    isUniformSource,
  };
}
