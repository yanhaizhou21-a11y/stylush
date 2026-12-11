import {
  drawTrackedTextLine,
  measureTrackedLineWidth,
  type StudioTypeFont,
} from '../core/typeSdf';
import type { Effect, EffectContext, EffectPreset, ParamSchema } from '../core/types';

export type DepthFontFamily = StudioTypeFont;
export type DepthKickerPos = 'top' | 'bottom';
export type DepthBlendMode = 'normal' | 'screen' | 'overlay' | 'difference';
export type DepthCutoutMode = 'auto-subject' | 'luma-bright' | 'luma-dark' | 'horizon-split';

export interface DepthHeadlineParams extends Record<string, unknown> {
  text: string;
  subtext: string;
  fontFamily: DepthFontFamily;
  fontSize: number;
  lineHeight: number;
  xPos: number;
  yPos: number;
  kickerPos: DepthKickerPos;
  showMastheadRule: boolean;
  tracking: number;
  headlineColor: string;
  blendMode: DepthBlendMode;
  frontOutline: number;
  frontOutlineColor: string;
  subjectShadow: number;
  cutoutMode: DepthCutoutMode;
  threshold: number;
  edgeSoftness: number;
  centerPrior: number;
  depthMix: number;
  backdropDim: number;
  invertMask: boolean;
  previewMask: boolean;
}

export const DEPTH_HEADLINE_DEFAULTS: DepthHeadlineParams = {
  text: 'ARCHIVE\nISSUE 09',
  subtext: 'STYLUSH EDITORIAL // SUBJECT DEPTH',
  fontFamily: 'Clash Grotesk',
  fontSize: 164,
  lineHeight: 0.85,
  xPos: 50,
  yPos: 38,
  kickerPos: 'top',
  showMastheadRule: true,
  tracking: -0.04,
  headlineColor: '#fafafa',
  blendMode: 'normal',
  frontOutline: 0,
  frontOutlineColor: '#fafafa',
  subjectShadow: 45,
  cutoutMode: 'auto-subject',
  threshold: 0.28,
  edgeSoftness: 0.12,
  centerPrior: 55,
  depthMix: 1,
  backdropDim: 16,
  invertMask: false,
  previewMask: false,
};

export const DEPTH_HEADLINE_SCHEMA: ParamSchema<DepthHeadlineParams> = {
  text: {
    type: 'text',
    group: 'Editorial Type',
    label: 'Cover Headline',
    multiline: true,
    rows: 2,
  },
  subtext: {
    type: 'text',
    group: 'Editorial Type',
    label: 'Kicker Subtext',
    multiline: false,
  },
  fontFamily: {
    type: 'segmented',
    group: 'Editorial Type',
    label: 'Typeface',
    options: [
      { value: 'Clash Grotesk', label: 'Clash' },
      { value: 'Switzer', label: 'Switzer' },
      { value: 'IBM Plex Mono', label: 'Mono' },
      { value: 'Inter', label: 'Inter' },
      { value: 'JetBrains Mono', label: 'JBM' },
    ],
  },
  fontSize: {
    type: 'slider',
    group: 'Editorial Type',
    label: 'Font Size',
    min: 48,
    max: 260,
    step: 2,
    unit: 'px',
  },
  lineHeight: {
    type: 'slider',
    group: 'Editorial Type',
    label: 'Line Height',
    min: 0.75,
    max: 1.35,
    step: 0.05,
    format: (v) => v.toFixed(2),
  },
  xPos: {
    type: 'slider',
    group: 'Editorial Type',
    label: 'Horizontal Position',
    min: 15,
    max: 85,
    step: 1,
    unit: '%',
  },
  yPos: {
    type: 'slider',
    group: 'Editorial Type',
    label: 'Vertical Position',
    min: 15,
    max: 85,
    step: 1,
    unit: '%',
  },
  kickerPos: {
    type: 'segmented',
    group: 'Editorial Type',
    label: 'Kicker Position',
    options: [
      { value: 'top', label: 'Top' },
      { value: 'bottom', label: 'Bottom' },
    ],
  },
  showMastheadRule: {
    type: 'toggle',
    group: 'Editorial Type',
    label: 'Editorial Rule',
  },
  tracking: {
    type: 'slider',
    group: 'Editorial Type',
    label: 'Letter Tracking',
    min: -0.1,
    max: 0.3,
    step: 0.01,
    format: (v) => `${v >= 0 ? '+' : ''}${v.toFixed(2)}em`,
  },
  headlineColor: {
    type: 'color',
    group: 'Palette',
    label: 'Headline Ink',
    swatches: [
      { value: '#fafafa', label: 'PAPER' },
      { value: '#facc15', label: 'ACID' },
      { value: '#ef4444', label: 'SIGNAL' },
      { value: '#38bdf8', label: 'SKY' },
    ],
  },
  blendMode: {
    type: 'select',
    group: 'Palette',
    label: 'Type Blend',
    options: [
      { value: 'normal', label: 'Normal' },
      { value: 'screen', label: 'Screen' },
      { value: 'overlay', label: 'Overlay' },
      { value: 'difference', label: 'Difference' },
    ],
  },
  frontOutline: {
    type: 'slider',
    group: 'Palette',
    label: 'Front Outline',
    min: 0,
    max: 4,
    step: 0.5,
    unit: 'px',
    format: (v) => `${v.toFixed(1)}px`,
  },
  frontOutlineColor: {
    type: 'color',
    group: 'Palette',
    label: 'Outline Color',
    visibleWhen: (p) => Number(p.frontOutline) > 0,
    swatches: [
      { value: '#fafafa', label: 'PAPER' },
      { value: '#facc15', label: 'ACID' },
      { value: '#ef4444', label: 'SIGNAL' },
      { value: '#09090b', label: 'INK' },
    ],
  },
  cutoutMode: {
    type: 'segmented',
    group: 'Subject Mask',
    label: 'Cutout Mode',
    options: [
      { value: 'auto-subject', label: 'Auto' },
      { value: 'luma-bright', label: 'Bright' },
      { value: 'luma-dark', label: 'Dark' },
      { value: 'horizon-split', label: 'Split' },
    ],
  },
  subjectShadow: {
    type: 'slider',
    group: 'Subject Mask',
    label: 'Letter Cast Shadow',
    min: 0,
    max: 100,
    step: 5,
    unit: '%',
  },
  threshold: {
    type: 'slider',
    group: 'Subject Mask',
    label: 'Cutout Threshold',
    min: 0.05,
    max: 0.65,
    step: 0.01,
    format: (v) => v.toFixed(2),
  },
  edgeSoftness: {
    type: 'slider',
    group: 'Subject Mask',
    label: 'Edge Softness',
    min: 0.02,
    max: 0.35,
    step: 0.01,
    format: (v) => v.toFixed(2),
  },
  centerPrior: {
    type: 'slider',
    group: 'Subject Mask',
    label: 'Center Prior',
    min: 0,
    max: 100,
    step: 5,
    unit: '%',
    visibleWhen: (p) => p.cutoutMode !== 'horizon-split',
  },
  depthMix: {
    type: 'slider',
    group: 'Subject Mask',
    label: 'Subject Overlap',
    min: 0,
    max: 1,
    step: 0.05,
    format: (v) => `${Math.round(v * 100)}%`,
  },
  backdropDim: {
    type: 'slider',
    group: 'Subject Mask',
    label: 'Headline Scrim',
    min: 0,
    max: 60,
    step: 2,
    unit: '%',
  },
  invertMask: {
    type: 'toggle',
    group: 'Subject Mask',
    label: 'Invert Cutout',
  },
  previewMask: {
    type: 'toggle',
    group: 'Subject Mask',
    label: 'Preview Cutout Mask',
  },
};

export const DEPTH_HEADLINE_PRESETS: ReadonlyArray<EffectPreset<DepthHeadlineParams>> = [
  {
    id: 'vogue-paper',
    label: 'Editorial Paper',
    subtitle: 'Crisp display grotesque behind foreground subject',
    params: {
      fontFamily: 'Clash Grotesk',
      fontSize: 164,
      lineHeight: 0.85,
      xPos: 50,
      yPos: 38,
      kickerPos: 'top',
      showMastheadRule: true,
      tracking: -0.04,
      headlineColor: '#fafafa',
      blendMode: 'normal',
      frontOutline: 0,
      subjectShadow: 45,
      cutoutMode: 'auto-subject',
      threshold: 0.28,
      edgeSoftness: 0.12,
      centerPrior: 55,
      depthMix: 1,
      backdropDim: 16,
      invertMask: false,
      previewMask: false,
    },
  },
  {
    id: 'outline-over-subject',
    label: 'Outline Over Subject',
    subtitle: 'Dual-layer magazine stroke in front of cutout',
    params: {
      fontFamily: 'Clash Grotesk',
      fontSize: 168,
      lineHeight: 0.85,
      xPos: 50,
      yPos: 42,
      kickerPos: 'top',
      showMastheadRule: true,
      tracking: -0.05,
      headlineColor: '#fafafa',
      blendMode: 'normal',
      frontOutline: 2,
      frontOutlineColor: '#fafafa',
      subjectShadow: 50,
      cutoutMode: 'auto-subject',
      threshold: 0.26,
      edgeSoftness: 0.12,
      centerPrior: 55,
      depthMix: 1,
      backdropDim: 18,
      invertMask: false,
      previewMask: false,
    },
  },
  {
    id: 'acid-cover',
    label: 'Acid Cover',
    subtitle: 'High-impact yellow masthead behind silhouette',
    params: {
      fontFamily: 'Switzer',
      fontSize: 172,
      lineHeight: 0.9,
      xPos: 50,
      yPos: 34,
      kickerPos: 'top',
      showMastheadRule: true,
      tracking: -0.06,
      headlineColor: '#facc15',
      blendMode: 'normal',
      frontOutline: 0,
      subjectShadow: 45,
      cutoutMode: 'auto-subject',
      threshold: 0.25,
      edgeSoftness: 0.12,
      centerPrior: 55,
      depthMix: 1,
      backdropDim: 20,
      invertMask: false,
      previewMask: false,
    },
  },
  {
    id: 'signal-split',
    label: 'Signal Red',
    subtitle: 'Red mono cover type tucked behind horizon foreground',
    params: {
      fontFamily: 'IBM Plex Mono',
      fontSize: 140,
      lineHeight: 0.95,
      xPos: 50,
      yPos: 54,
      kickerPos: 'bottom',
      showMastheadRule: true,
      tracking: 0.02,
      headlineColor: '#ef4444',
      blendMode: 'normal',
      frontOutline: 1.5,
      frontOutlineColor: '#ef4444',
      subjectShadow: 40,
      cutoutMode: 'horizon-split',
      threshold: 0.42,
      edgeSoftness: 0.06,
      centerPrior: 50,
      depthMix: 1,
      backdropDim: 14,
      invertMask: false,
      previewMask: false,
    },
  },
  {
    id: 'difference-editorial',
    label: 'Difference Editorial',
    subtitle: 'Inverted blend mode masthead behind dark silhouette',
    params: {
      fontFamily: 'Clash Grotesk',
      fontSize: 168,
      lineHeight: 0.85,
      xPos: 50,
      yPos: 46,
      kickerPos: 'bottom',
      showMastheadRule: false,
      tracking: -0.04,
      headlineColor: '#fafafa',
      blendMode: 'difference',
      frontOutline: 0,
      subjectShadow: 30,
      cutoutMode: 'luma-dark',
      threshold: 0.35,
      edgeSoftness: 0.12,
      centerPrior: 50,
      depthMix: 1,
      backdropDim: 8,
      invertMask: false,
      previewMask: false,
    },
  },
  {
    id: 'ghost-overlay',
    label: 'Translucent Depth',
    subtitle: 'Soft 65% subject overlap over screen-blended headline',
    params: {
      fontFamily: 'Switzer',
      fontSize: 164,
      lineHeight: 0.9,
      xPos: 50,
      yPos: 44,
      kickerPos: 'top',
      showMastheadRule: true,
      tracking: -0.03,
      headlineColor: '#38bdf8',
      blendMode: 'screen',
      frontOutline: 0,
      subjectShadow: 25,
      cutoutMode: 'auto-subject',
      threshold: 0.24,
      edgeSoftness: 0.16,
      centerPrior: 55,
      depthMix: 0.65,
      backdropDim: 14,
      invertMask: false,
      previewMask: false,
    },
  },
];

export interface DepthCutoutUniforms extends Record<string, number> {
  u_threshold: number;
  u_softness: number;
  u_centerPrior: number;
  u_previewMask: number;
}

export function buildDepthCutoutUniforms(
  params: Pick<DepthHeadlineParams, 'threshold' | 'edgeSoftness' | 'centerPrior' | 'previewMask'>,
): DepthCutoutUniforms {
  return {
    u_threshold: params.threshold,
    u_softness: Math.max(0.01, params.edgeSoftness),
    u_centerPrior: Math.max(0, Math.min(1, params.centerPrior / 100)),
    u_previewMask: params.previewMask ? 1 : 0,
  };
}

export interface DepthHeadlineLayout {
  scale: number;
  pxSize: number;
  lineH: number;
  lines: string[];
  centerX: number;
  centerY: number;
  startY: number;
  endY: number;
  subtext: string;
  subSize: number;
  kickerY: number;
  kickerPos: DepthKickerPos;
}

export function computeDepthHeadlineLayout(
  width: number,
  height: number,
  params: Pick<
    DepthHeadlineParams,
    'text' | 'subtext' | 'fontSize' | 'lineHeight' | 'xPos' | 'yPos' | 'kickerPos'
  >,
): DepthHeadlineLayout {
  const scale = width / 900;
  const pxSize = Math.max(18, params.fontSize * scale);
  const lineH = pxSize * params.lineHeight;
  const lines = params.text
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean);
  const lineCount = Math.max(1, lines.length);
  const centerX = (params.xPos / 100) * width;
  const centerY = (params.yPos / 100) * height;
  const startY = centerY - (lineCount - 1) * lineH * 0.5;
  const endY = startY + (lineCount - 1) * lineH;
  const subtext = params.subtext.trim();
  const subSize = Math.max(10, 14 * scale);
  const kickerY = params.kickerPos === 'bottom' ? endY + lineH * 0.68 : startY - lineH * 0.68;

  return {
    scale,
    pxSize,
    lineH,
    lines,
    centerX,
    centerY,
    startY,
    endY,
    subtext,
    subSize,
    kickerY,
    kickerPos: params.kickerPos,
  };
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const span = Math.max(1e-4, edge1 - edge0);
  const t = Math.max(0, Math.min(1, (x - edge0) / span));
  return t * t * (3 - 2 * t);
}

function rgbToYCbCr(r: number, g: number, b: number): [number, number, number] {
  const y = 0.299 * r + 0.587 * g + 0.114 * b;
  const cb = (b - y) * 0.564 + 0.5;
  const cr = (r - y) * 0.713 + 0.5;
  return [y, cb, cr];
}

/**
 * Computes a clean, border-connected geodesic foreground alpha mask (0..255)
 * without Swiss-cheese holes or noisy background speckles.
 */
export function computeSubjectAlphaMask(
  rgba: Uint8ClampedArray,
  width: number,
  height: number,
  options: {
    mode: DepthCutoutMode;
    threshold: number;
    edgeSoftness: number;
    centerPrior: number;
    invertMask: boolean;
  },
): Uint8ClampedArray {
  const n = width * height;
  const raw = new Float32Array(n);
  const softness = Math.max(0.01, options.edgeSoftness);
  const cpWeight = Math.max(0, Math.min(1, options.centerPrior / 100));

  if (options.mode === 'horizon-split') {
    const splitY = 1 - options.threshold;
    for (let y = 0; y < height; y++) {
      const ny = y / Math.max(1, height - 1);
      const val = smoothstep(splitY - softness * 0.5, splitY + softness * 0.5, ny);
      for (let x = 0; x < width; x++) {
        raw[y * width + x] = val;
      }
    }
  } else if (options.mode === 'luma-bright' || options.mode === 'luma-dark') {
    for (let y = 0; y < height; y++) {
      const dy = y / Math.max(1, height - 1) - 0.54;
      for (let x = 0; x < width; x++) {
        const idx = y * width + x;
        const c = idx * 4;
        const lum =
          (0.299 * (rgba[c] ?? 0) + 0.587 * (rgba[c + 1] ?? 0) + 0.114 * (rgba[c + 2] ?? 0)) /
          255;
        const dx = x / Math.max(1, width - 1) - 0.5;
        const prior = Math.max(0, 1 - Math.hypot(dx * 1.15, dy * 0.9) * 1.35) * cpWeight * 0.25;
        const base = options.mode === 'luma-dark' ? 1 - lum : lum;
        raw[idx] = smoothstep(options.threshold, options.threshold + softness, base + prior);
      }
    }
  } else {
    // auto-subject: perceptual YCbCr perimeter model + 4-sweep geodesic propagation
    const ys = new Float32Array(n);
    const cbs = new Float32Array(n);
    const crs = new Float32Array(n);

    for (let i = 0; i < n; i++) {
      const c = i * 4;
      const [y, cb, cr] = rgbToYCbCr(
        (rgba[c] ?? 0) / 255,
        (rgba[c + 1] ?? 0) / 255,
        (rgba[c + 2] ?? 0) / 255,
      );
      ys[i] = y;
      cbs[i] = cb;
      crs[i] = cr;
    }

    // 3-cluster perimeter background model (top, left, right border regions)
    const sampleRegionAvg = (
      xStart: number,
      xEnd: number,
      yStart: number,
      yEnd: number,
    ): [number, number, number] => {
      let sY = 0;
      let sCb = 0;
      let sCr = 0;
      let cnt = 0;
      for (let y = yStart; y < yEnd; y++) {
        for (let x = xStart; x < xEnd; x++) {
          const idx = y * width + x;
          sY += ys[idx];
          sCb += cbs[idx];
          sCr += crs[idx];
          cnt++;
        }
      }
      const d = Math.max(1, cnt);
      return [sY / d, sCb / d, sCr / d];
    };

    const topCluster = sampleRegionAvg(0, width, 0, 1);
    const leftCluster = sampleRegionAvg(0, 1, 1, Math.max(2, Math.floor(height * 0.85)));
    const rightCluster = sampleRegionAvg(
      Math.max(0, width - 1),
      width,
      1,
      Math.max(2, Math.floor(height * 0.85)),
    );
    const clusters = [topCluster, leftCluster, rightCluster];
    const bgY = (topCluster[0] + leftCluster[0] + rightCluster[0]) / 3;
    const bgCb = (topCluster[1] + leftCluster[1] + rightCluster[1]) / 3;
    const bgCr = (topCluster[2] + leftCluster[2] + rightCluster[2]) / 3;

    const minClusterDist = (idx: number): number => {
      let best = 1e9;
      for (let c = 0; c < clusters.length; c++) {
        const [cy, ccb, ccr] = clusters[c];
        const d = Math.hypot(
          (ys[idx] - cy) * 0.82,
          (cbs[idx] - ccb) * 1.25,
          (crs[idx] - ccr) * 1.25,
        );
        if (d < best) best = d;
      }
      return best;
    };

    const colorDist = (i: number, j: number): number => {
      const dy = ys[i] - ys[j];
      const dcb = cbs[i] - cbs[j];
      const dcr = crs[i] - crs[j];
      return Math.sqrt(dy * dy * 0.65 + dcb * dcb * 1.4 + dcr * dcr * 1.4);
    };

    const geo = new Float32Array(n).fill(4);
    // Seed top, left, right borders proportional to how well they match estimated background
    for (let x = 0; x < width; x++) {
      const d = Math.hypot((ys[x] - bgY) * 0.8, cbs[x] - bgCb, crs[x] - bgCr);
      geo[x] = d < 0.25 ? d * 0.4 : 0.6;
    }
    for (let y = 0; y < height; y++) {
      const l = y * width;
      const r = y * width + (width - 1);
      const dl = Math.hypot((ys[l] - bgY) * 0.8, cbs[l] - bgCb, crs[l] - bgCr);
      const dr = Math.hypot((ys[r] - bgY) * 0.8, cbs[r] - bgCb, crs[r] - bgCr);
      geo[l] = Math.min(geo[l], dl < 0.25 ? dl * 0.4 : 0.6);
      geo[r] = Math.min(geo[r], dr < 0.25 ? dr * 0.4 : 0.6);
    }

    // 4 directional Chamfer geodesic sweeps keep interior holes filled
    const relax = (idx: number, nb: number, stepScale: number) => {
      const candidate = geo[nb] + colorDist(idx, nb) * stepScale;
      if (candidate < geo[idx]) geo[idx] = candidate;
    };

    for (let pass = 0; pass < 2; pass++) {
      for (let y = 1; y < height; y++) {
        for (let x = 1; x < width; x++) {
          const i = y * width + x;
          relax(i, i - 1, 1.0);
          relax(i, i - width, 1.0);
          relax(i, i - width - 1, 1.35);
        }
      }
      for (let y = height - 2; y >= 0; y--) {
        for (let x = width - 2; x >= 0; x--) {
          const i = y * width + x;
          relax(i, i + 1, 1.0);
          relax(i, i + width, 1.0);
          relax(i, i + width + 1, 1.35);
        }
      }
    }

    for (let y = 0; y < height; y++) {
      const ny = y / Math.max(1, height - 1) - 0.56;
      for (let x = 0; x < width; x++) {
        const i = y * width + x;
        const nx = x / Math.max(1, width - 1) - 0.5;
        const bgDiff = minClusterDist(i);
        const prior = Math.max(0, 1 - Math.hypot(nx * 1.15, ny * 0.88) * 1.28) * cpWeight * 0.26;
        const score = Math.min(1, geo[i] * 0.72 + bgDiff * 0.65 + prior);
        raw[i] = smoothstep(options.threshold, options.threshold + softness, score);
      }
    }
  }

  // Edge-aware guided refinement on >=32px working masks; 3x3 box smooth on tiny synthetic arrays
  const refined = new Float32Array(n);
  if (width >= 32 && height >= 32 && options.mode !== 'horizon-split') {
    const r = 4;
    const eps = 0.004;
    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        let sumI = 0;
        let sumP = 0;
        let sumII = 0;
        let sumIP = 0;
        let cnt = 0;
        const y0 = Math.max(0, y - r);
        const y1 = Math.min(height - 1, y + r);
        const x0 = Math.max(0, x - r);
        const x1 = Math.min(width - 1, x + r);
        for (let yy = y0; yy <= y1; yy += 2) {
          for (let xx = x0; xx <= x1; xx += 2) {
            const idx = yy * width + xx;
            const c = idx * 4;
            const I =
              (0.299 * (rgba[c] ?? 0) + 0.587 * (rgba[c + 1] ?? 0) + 0.114 * (rgba[c + 2] ?? 0)) /
              255;
            const P = raw[idx];
            sumI += I;
            sumP += P;
            sumII += I * I;
            sumIP += I * P;
            cnt++;
          }
        }
        const meanI = sumI / cnt;
        const meanP = sumP / cnt;
        const varI = sumII / cnt - meanI * meanI;
        const covIP = sumIP / cnt - meanI * meanP;
        const a = covIP / (varI + eps);
        const b = meanP - a * meanI;
        const cIdx = (y * width + x) * 4;
        const centerI =
          (0.299 * (rgba[cIdx] ?? 0) +
            0.587 * (rgba[cIdx + 1] ?? 0) +
            0.114 * (rgba[cIdx + 2] ?? 0)) /
          255;
        refined[y * width + x] = Math.max(0, Math.min(1, a * centerI + b));
      }
    }
  } else {
    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        let acc = 0;
        let cnt = 0;
        for (let oy = -1; oy <= 1; oy++) {
          const yy = y + oy;
          if (yy < 0 || yy >= height) continue;
          for (let ox = -1; ox <= 1; ox++) {
            const xx = x + ox;
            if (xx < 0 || xx >= width) continue;
            acc += raw[yy * width + xx];
            cnt++;
          }
        }
        refined[y * width + x] = acc / Math.max(1, cnt);
      }
    }
  }

  const out = new Uint8ClampedArray(n);
  for (let i = 0; i < n; i++) {
    const finalAlpha = options.invertMask ? 1 - refined[i] : refined[i];
    out[i] = Math.max(0, Math.min(255, Math.round(finalAlpha * 255)));
  }

  return out;
}

function getHeadlineFont(fontFamily: DepthFontFamily, pxSize: number): string {
  if (fontFamily === 'JetBrains Mono' || fontFamily === 'IBM Plex Mono') {
    const face = fontFamily === 'IBM Plex Mono' ? '"IBM Plex Mono"' : '"JetBrains Mono"';
    return `700 ${pxSize}px ${face}, monospace`;
  }
  const face =
    fontFamily === 'Clash Grotesk'
      ? '"Clash Grotesk", "Switzer"'
      : fontFamily === 'Switzer'
        ? '"Switzer"'
        : '"Inter"';
  return `800 ${pxSize}px ${face}, system-ui, sans-serif`;
}

function measureTrackedLine(
  ctx: OffscreenCanvasRenderingContext2D,
  line: string,
  pxSize: number,
  trackingEm: number,
): number {
  return measureTrackedLineWidth(ctx, line, trackingEm * pxSize);
}

function drawTrackedLine(
  ctx: OffscreenCanvasRenderingContext2D,
  line: string,
  centerX: number,
  y: number,
  pxSize: number,
  trackingEm: number,
  mode: 'fill' | 'stroke' = 'fill',
): void {
  drawTrackedTextLine(ctx, line, centerX, y, trackingEm * pxSize, 'center', mode);
}

export const depthHeadlineEffect: Effect<DepthHeadlineParams> = {
  id: 'depthHeadline',
  name: 'Depth Headline',
  category: 'type',
  params: DEPTH_HEADLINE_SCHEMA,
  defaults: DEPTH_HEADLINE_DEFAULTS,
  presets: DEPTH_HEADLINE_PRESETS,
  render(ctx: EffectContext<DepthHeadlineParams>) {
    const { width, height } = ctx.out;
    const outCtx = ctx.out.getContext('2d');
    if (!outCtx) return;

    const p = ctx.params;
    const layout = computeDepthHeadlineLayout(width, height, p);

    outCtx.clearRect(0, 0, width, height);
    outCtx.drawImage(ctx.source, 0, 0, width, height);

    // 1. Subtle localized editorial scrim behind the headline band (avoids hard cutout brightness jumps)
    const dimAlpha = Math.max(0, Math.min(0.75, p.backdropDim / 100));
    if (dimAlpha > 0) {
      const bandRadius = Math.max(height * 0.25, layout.lines.length * layout.lineH * 1.1);
      const grad = outCtx.createLinearGradient(
        0,
        Math.max(0, layout.centerY - bandRadius),
        0,
        Math.min(height, layout.centerY + bandRadius),
      );
      grad.addColorStop(0, 'rgba(9, 9, 11, 0)');
      grad.addColorStop(0.5, `rgba(9, 9, 11, ${dimAlpha})`);
      grad.addColorStop(1, 'rgba(9, 9, 11, 0)');
      outCtx.fillStyle = grad;
      outCtx.fillRect(0, 0, width, height);
    }

    // 2. Build clean 480px border-connected foreground mask at working resolution
    let maskCanvas: OffscreenCanvas | null = null;
    if (p.depthMix > 0 || p.previewMask) {
      const maxDim = 480;
      const mScale = Math.min(1, maxDim / Math.max(width, height));
      const mw = Math.max(16, Math.round(width * mScale));
      const mh = Math.max(16, Math.round(height * mScale));
      const sampleCanvas = new OffscreenCanvas(mw, mh);
      const sCtx = sampleCanvas.getContext('2d');
      if (sCtx) {
        sCtx.drawImage(ctx.source, 0, 0, mw, mh);
        const srcData = sCtx.getImageData(0, 0, mw, mh).data;
        const alphaBytes = computeSubjectAlphaMask(srcData, mw, mh, {
          mode: p.cutoutMode,
          threshold: p.threshold,
          edgeSoftness: p.edgeSoftness,
          centerPrior: p.centerPrior,
          invertMask: p.invertMask,
        });

        maskCanvas = new OffscreenCanvas(mw, mh);
        const mCtx = maskCanvas.getContext('2d');
        if (mCtx) {
          const outMask = mCtx.createImageData(mw, mh);
          for (let i = 0; i < alphaBytes.length; i++) {
            const pIdx = i * 4;
            outMask.data[pIdx] = 0;
            outMask.data[pIdx + 1] = 0;
            outMask.data[pIdx + 2] = 0;
            outMask.data[pIdx + 3] = alphaBytes[i];
          }
          mCtx.putImageData(outMask, 0, 0);
        }
      }
    }

    // 3. Auto-fit headline size so wide copy never clips off canvas edges
    const fitProbe = new OffscreenCanvas(16, 16).getContext('2d');
    let fittedPx = layout.pxSize;
    if (fitProbe && layout.lines.length > 0) {
      fitProbe.font = getHeadlineFont(p.fontFamily, fittedPx);
      const widest = Math.max(
        ...layout.lines.map((line) => measureTrackedLine(fitProbe, line, fittedPx, p.tracking)),
      );
      if (widest > width * 0.92 && widest > 0) {
        fittedPx *= (width * 0.92) / widest;
      }
    }
    const fittedLineH = fittedPx * p.lineHeight;
    const fittedStartY = layout.centerY - (layout.lines.length - 1) * fittedLineH * 0.5;
    const fittedEndY = fittedStartY + (layout.lines.length - 1) * fittedLineH;
    const fittedKickerY =
      layout.kickerPos === 'bottom'
        ? fittedEndY + fittedLineH * 0.68
        : fittedStartY - fittedLineH * 0.68;
    const headlineFont = getHeadlineFont(p.fontFamily, fittedPx);

    // 4. Render headline + kicker onto dedicated text layer, then cast subject shadow strictly onto letters
    const textCanvas = new OffscreenCanvas(width, height);
    const tCtx = textCanvas.getContext('2d');
    if (tCtx) {
      tCtx.fillStyle = p.headlineColor;
      tCtx.textAlign = 'center';
      tCtx.textBaseline = 'middle';

      if (layout.subtext) {
        tCtx.font = `600 ${layout.subSize}px "IBM Plex Mono", "JetBrains Mono", monospace`;
        drawTrackedLine(
          tCtx,
          layout.subtext.toUpperCase(),
          layout.centerX,
          fittedKickerY,
          layout.subSize,
          0.18,
        );
        if (p.showMastheadRule) {
          const ruleY =
            layout.kickerPos === 'bottom'
              ? fittedKickerY - layout.subSize * 1.15
              : fittedKickerY + layout.subSize * 1.15;
          const ruleW = Math.min(width * 0.56, Math.max(160 * layout.scale, fittedPx * 2.2));
          tCtx.save();
          tCtx.globalAlpha = 0.55;
          tCtx.fillRect(layout.centerX - ruleW * 0.5, ruleY, ruleW, Math.max(1, 1.5 * layout.scale));
          tCtx.restore();
        }
      }

      tCtx.font = headlineFont;
      for (let i = 0; i < layout.lines.length; i++) {
        drawTrackedLine(
          tCtx,
          layout.lines[i],
          layout.centerX,
          fittedStartY + i * fittedLineH,
          fittedPx,
          p.tracking,
        );
      }

      // Feathered multi-tap directional cast shadow strictly onto headline pixels
      if (maskCanvas && p.subjectShadow > 0 && p.depthMix > 0 && !p.previewMask) {
        const shadowStrength = Math.max(0, Math.min(0.85, (p.subjectShadow / 100) * 0.78));
        tCtx.save();
        tCtx.globalCompositeOperation = 'source-atop';
        const offsets: ReadonlyArray<[number, number, number]> = [
          [-7 * layout.scale, 6 * layout.scale, 0.14],
          [-4 * layout.scale, 10 * layout.scale, 0.22],
          [0, 12 * layout.scale, 0.28],
          [0, 18 * layout.scale, 0.18],
          [4 * layout.scale, 10 * layout.scale, 0.22],
          [7 * layout.scale, 6 * layout.scale, 0.14],
        ];
        for (const [ox, oy, weight] of offsets) {
          tCtx.globalAlpha = shadowStrength * weight;
          tCtx.drawImage(maskCanvas, ox, oy, width, height);
        }
        tCtx.restore();
      }

      outCtx.save();
      outCtx.globalCompositeOperation = p.blendMode === 'normal' ? 'source-over' : p.blendMode;
      outCtx.drawImage(textCanvas, 0, 0);
      outCtx.restore();
    }

    // 5. Composite crisp foreground subject over headline (or cyan rubylith mask preview)
    if (maskCanvas && (p.depthMix > 0 || p.previewMask)) {
      if (p.previewMask) {
        const previewCanvas = new OffscreenCanvas(width, height);
        const pCtx = previewCanvas.getContext('2d');
        if (pCtx) {
          pCtx.fillStyle = 'rgba(56, 189, 248, 0.65)';
          pCtx.fillRect(0, 0, width, height);
          pCtx.globalCompositeOperation = 'destination-in';
          pCtx.drawImage(maskCanvas, 0, 0, width, height);
          outCtx.drawImage(previewCanvas, 0, 0);
        }
      } else {
        const fgCanvas = new OffscreenCanvas(width, height);
        const fgCtx = fgCanvas.getContext('2d');
        if (fgCtx) {
          fgCtx.drawImage(ctx.source, 0, 0, width, height);
          fgCtx.globalCompositeOperation = 'destination-in';
          fgCtx.drawImage(maskCanvas, 0, 0, width, height);

          outCtx.save();
          outCtx.globalAlpha = p.depthMix;
          outCtx.drawImage(fgCanvas, 0, 0, width, height);
          outCtx.restore();
        }
      }
    }

    // 6. Optional front outline stroke in front of subject
    if (p.frontOutline > 0 && !p.previewMask) {
      outCtx.save();
      outCtx.strokeStyle = p.frontOutlineColor;
      outCtx.lineWidth = Math.max(0.5, p.frontOutline * layout.scale);
      outCtx.lineJoin = 'round';
      outCtx.miterLimit = 2;
      outCtx.textAlign = 'center';
      outCtx.textBaseline = 'middle';
      outCtx.font = headlineFont;
      for (let i = 0; i < layout.lines.length; i++) {
        drawTrackedLine(
          outCtx,
          layout.lines[i],
          layout.centerX,
          fittedStartY + i * fittedLineH,
          fittedPx,
          p.tracking,
          'stroke',
        );
      }
      outCtx.restore();
    }
  },
};
