import type { Effect, EffectContext, EffectPreset, ParamSchema } from '../core/types';
import {
  buildScopeMaskCanvas,
  hexToRgb01,
  runFragmentShader,
} from '../core/webgl2';

export type ErrorDiffusionAlgorithm =
  | 'atkinson'
  | 'floydSteinberg'
  | 'jarvis'
  | 'sierraLite';

export type DitherAlgorithm =
  | ErrorDiffusionAlgorithm
  | 'blueNoise'
  | 'bayer8'
  | 'bayer4'
  | 'mac1bit';

export type DitherPalette =
  | 'mac'
  | 'mono'
  | 'triTone'
  | 'color'
  | 'gameboy'
  | 'amber'
  | 'risoRed'
  | 'newspaper';

export interface DitherParams extends Record<string, unknown> {
  algorithm: DitherAlgorithm;
  pixelScale: number;
  levels: number;
  threshold: number;
  contrast: number;
  gamma: number;
  serpentine: boolean;
  diffusionStrength: number;
  palette: DitherPalette;
  inkColor: string;
  midColor: string;
  paperColor: string;
  invert: boolean;
}

export const DITHER_DEFAULTS: DitherParams = {
  algorithm: 'atkinson',
  pixelScale: 2,
  levels: 2,
  threshold: 0,
  contrast: 115,
  gamma: 1.0,
  serpentine: true,
  diffusionStrength: 100,
  palette: 'mac',
  inkColor: '#18181b',
  midColor: '#0284c7',
  paperColor: '#f4f4f0',
  invert: false,
};

const isErrorDiffusion = (p: Record<string, unknown>): boolean =>
  ['atkinson', 'floydSteinberg', 'jarvis', 'sierraLite'].includes(String(p.algorithm));

export const DITHER_SCHEMA: ParamSchema<DitherParams> = {
  algorithm: {
    type: 'select',
    group: 'Dither',
    label: 'Algorithm',
    options: [
      { value: 'atkinson', label: 'Atkinson (HyperCard Mac)' },
      { value: 'floydSteinberg', label: 'Floyd–Steinberg' },
      { value: 'jarvis', label: 'Jarvis–Judice–Ninke' },
      { value: 'sierraLite', label: 'Sierra Lite' },
      { value: 'blueNoise', label: 'Blue Noise (IGN)' },
      { value: 'bayer8', label: 'Bayer 8×8 Ordered' },
      { value: 'bayer4', label: 'Bayer 4×4 Ordered' },
      { value: 'mac1bit', label: '1-Bit Threshold' },
    ],
  },
  pixelScale: {
    type: 'slider',
    group: 'Dither',
    label: 'Pixel Size',
    min: 1,
    max: 8,
    step: 1,
    unit: 'px',
  },
  levels: {
    type: 'slider',
    group: 'Dither',
    label: 'Color Levels',
    min: 2,
    max: 8,
    step: 1,
  },
  threshold: {
    type: 'slider',
    group: 'Dither',
    label: 'Threshold Bias',
    min: -50,
    max: 50,
    step: 1,
  },
  contrast: {
    type: 'slider',
    group: 'Dither',
    label: 'Contrast',
    min: 50,
    max: 200,
    step: 5,
    unit: '%',
  },
  gamma: {
    type: 'slider',
    group: 'Dither',
    label: 'Midtone Gamma',
    min: 0.4,
    max: 2.4,
    step: 0.05,
  },
  serpentine: {
    type: 'toggle',
    group: 'Dither',
    label: 'Serpentine Scan',
    visibleWhen: isErrorDiffusion,
  },
  diffusionStrength: {
    type: 'slider',
    group: 'Dither',
    label: 'Diffusion Strength',
    min: 0,
    max: 100,
    step: 5,
    unit: '%',
    visibleWhen: isErrorDiffusion,
  },
  palette: {
    type: 'select',
    group: 'Palette',
    label: 'Palette',
    options: [
      { value: 'mac', label: 'Classic Mac (B&W)' },
      { value: 'mono', label: 'Custom Two-Tone' },
      { value: 'triTone', label: 'Custom Tri-Tone' },
      { value: 'color', label: 'Quantized Source Color' },
      { value: 'gameboy', label: 'Pocket Olive (4-Shade)' },
      { value: 'amber', label: 'Amber Phosphor CRT' },
      { value: 'risoRed', label: 'Riso Red Print' },
      { value: 'newspaper', label: 'Newsprint' },
    ],
  },
  inkColor: {
    type: 'color',
    group: 'Palette',
    label: 'Ink Color',
    visibleWhen: (p) => p.palette === 'mono' || p.palette === 'triTone',
    swatches: [
      { value: '#18181b', label: 'INK' },
      { value: '#0284c7', label: 'BLUE' },
      { value: '#dc2626', label: 'RED' },
      { value: '#fafafa', label: 'WHITE' },
    ],
  },
  midColor: {
    type: 'color',
    group: 'Palette',
    label: 'Midtone Color',
    visibleWhen: (p) => p.palette === 'triTone',
    swatches: [
      { value: '#0284c7', label: 'BLUE' },
      { value: '#e11d48', label: 'ROSE' },
      { value: '#d97706', label: 'AMBER' },
      { value: '#16a34a', label: 'GREEN' },
    ],
  },
  paperColor: {
    type: 'color',
    group: 'Palette',
    label: 'Paper Color',
    visibleWhen: (p) => p.palette === 'mono' || p.palette === 'triTone',
    swatches: [
      { value: '#f4f4f0', label: 'WARM' },
      { value: '#ffffff', label: 'WHITE' },
      { value: '#dcdcdc', label: 'STONE' },
      { value: '#09090b', label: 'VOID' },
    ],
  },
  invert: {
    type: 'toggle',
    group: 'Palette',
    label: 'Invert Tone',
  },
};

export const DITHER_PRESETS: ReadonlyArray<EffectPreset<DitherParams>> = [
  {
    id: 'macClassic',
    label: '1-Bit Classic Mac',
    subtitle: 'Atkinson crisp bitmap',
    params: {
      algorithm: 'atkinson',
      pixelScale: 2,
      levels: 2,
      threshold: 4,
      contrast: 120,
      gamma: 1.0,
      serpentine: true,
      diffusionStrength: 100,
      palette: 'mac',
      invert: false,
    },
  },
  {
    id: 'floydPrint',
    label: 'Floyd–Steinberg',
    subtitle: 'Fine editorial grain',
    params: {
      algorithm: 'floydSteinberg',
      pixelScale: 2,
      levels: 2,
      threshold: 0,
      contrast: 115,
      gamma: 1.0,
      serpentine: true,
      diffusionStrength: 100,
      palette: 'newspaper',
      invert: false,
    },
  },
  {
    id: 'risoBlueNoise',
    label: 'Riso Blue Noise',
    subtitle: 'Organic stochastic print',
    params: {
      algorithm: 'blueNoise',
      pixelScale: 2,
      levels: 3,
      threshold: 0,
      contrast: 110,
      gamma: 1.05,
      palette: 'risoRed',
      invert: false,
    },
  },
  {
    id: 'sierraEditorial',
    label: 'Sierra Editorial',
    subtitle: 'Lightweight newsprint',
    params: {
      algorithm: 'sierraLite',
      pixelScale: 2,
      levels: 2,
      threshold: 0,
      contrast: 120,
      gamma: 0.95,
      serpentine: true,
      diffusionStrength: 90,
      palette: 'mono',
      inkColor: '#18181b',
      paperColor: '#f4f4f0',
      invert: false,
    },
  },
  {
    id: 'triTonePoster',
    label: 'Tri-Tone Poster',
    subtitle: 'Jarvis 3-stop screenprint',
    params: {
      algorithm: 'jarvis',
      pixelScale: 2,
      levels: 3,
      threshold: 0,
      contrast: 115,
      gamma: 1.0,
      serpentine: true,
      diffusionStrength: 100,
      palette: 'triTone',
      inkColor: '#18181b',
      midColor: '#0284c7',
      paperColor: '#f4f4f0',
      invert: false,
    },
  },
  {
    id: 'pocketOlive',
    label: 'Pocket Olive',
    subtitle: '4-shade LCD matrix',
    params: {
      algorithm: 'bayer4',
      pixelScale: 3,
      levels: 4,
      threshold: 0,
      contrast: 120,
      gamma: 1.0,
      palette: 'gameboy',
      invert: false,
    },
  },
];

const BAYER_FRAG = `#version 300 es
precision highp float;

in vec2 v_uv;
out vec4 fragColor;

uniform sampler2D u_image;
uniform sampler2D u_mask;
uniform int u_hasMask;
uniform vec2 u_resolution;

uniform float u_alg;       // 0=bayer4, 1=bayer8, 2=mac1bit, 3=blueNoise
uniform float u_pixelScale;
uniform float u_levels;
uniform float u_threshold;
uniform float u_contrast;
uniform float u_gamma;
uniform float u_invert;
uniform float u_palette;   // 0=mono, 1=color, 2=mac, 3=gameboy, 4=amber, 5=triTone, 6=risoRed, 7=newspaper
uniform vec3 u_inkColor;
uniform vec3 u_midColor;
uniform vec3 u_paperColor;

float bayer2(vec2 a) {
  vec2 b = floor(a);
  return fract(dot(b, vec2(0.5, b.y * 0.75)));
}

float bayer4(vec2 p) {
  vec2 P = mod(floor(p), 4.0);
  return (bayer2(P) * 4.0 + bayer2(floor(P * 0.5))) / 4.0;
}

float bayer8(vec2 p) {
  vec2 P = mod(floor(p), 8.0);
  return (bayer4(P) * 16.0 + bayer2(floor(P * 0.25))) / 16.0;
}

float ign(vec2 p) {
  vec3 magic = vec3(0.06711056, 0.00583715, 52.9829189);
  return fract(magic.z * fract(dot(p, magic.xy)));
}

float blueNoiseIgn(vec2 p) {
  float n1 = ign(p);
  float n2 = ign(p + vec2(17.0, 31.0));
  return 0.5 * (n1 + n2);
}

vec3 ramp3(vec3 c0, vec3 c1, vec3 c2, float t) {
  if (t < 0.5) {
    return mix(c0, c1, t * 2.0);
  }
  return mix(c1, c2, (t - 0.5) * 2.0);
}

vec3 mapTonePalette(float t, float pal) {
  if (pal > 1.5 && pal < 2.5) {
    // Classic Mac
    return mix(vec3(0.06, 0.06, 0.07), vec3(0.97, 0.97, 0.96), t);
  }
  if (pal > 2.5 && pal < 3.5) {
    // 4-shade GameBoy olive
    if (t < 0.25) return vec3(0.06, 0.22, 0.06);
    if (t < 0.55) return vec3(0.19, 0.38, 0.19);
    if (t < 0.82) return vec3(0.55, 0.67, 0.06);
    return vec3(0.61, 0.74, 0.06);
  }
  if (pal > 3.5 && pal < 4.5) {
    // Amber CRT
    return mix(vec3(0.07, 0.04, 0.01), vec3(1.0, 0.71, 0.16), t);
  }
  if (pal > 4.5 && pal < 5.5) {
    // Tri-Tone
    return ramp3(u_inkColor, u_midColor, u_paperColor, t);
  }
  if (pal > 5.5 && pal < 6.5) {
    // Riso Red: #16161a -> #e11d48 -> #f5f0e6
    return ramp3(
      vec3(0.08627, 0.08627, 0.10196),
      vec3(0.88235, 0.11373, 0.28235),
      vec3(0.96078, 0.94118, 0.90196),
      t
    );
  }
  if (pal > 6.5) {
    // Newspaper: #1c1e21 -> #e4e2dc
    return mix(vec3(0.10980, 0.11765, 0.12941), vec3(0.89412, 0.88627, 0.86275), t);
  }
  return mix(u_inkColor, u_paperColor, t);
}

void main() {
  vec2 px = v_uv * u_resolution;
  vec2 cellCoord = floor(px / u_pixelScale);
  vec2 sampleUv = (cellCoord + 0.5) * u_pixelScale / u_resolution;

  vec4 orig = texture(u_image, v_uv);
  vec3 src = texture(u_image, clamp(sampleUv, 0.0, 1.0)).rgb;
  vec3 adjusted = clamp((src - 0.5) * u_contrast + 0.5 + u_threshold, 0.0, 1.0);
  adjusted = pow(adjusted, vec3(1.0 / max(0.05, u_gamma)));
  if (u_invert > 0.5) {
    adjusted = 1.0 - adjusted;
  }

  float m = 0.5;
  if (u_alg < 0.5) {
    m = bayer4(cellCoord);
  } else if (u_alg < 1.5) {
    m = bayer8(cellCoord);
  } else if (u_alg < 2.5) {
    m = 0.5;
  } else {
    m = blueNoiseIgn(cellCoord);
  }

  float steps = max(1.0, u_levels - 1.0);
  vec3 outRgb;

  if (u_palette > 0.5 && u_palette < 1.5) {
    outRgb = clamp(floor(adjusted * steps + m) / steps, 0.0, 1.0);
  } else {
    float lum = dot(adjusted, vec3(0.299, 0.587, 0.114));
    float q = clamp(floor(lum * steps + m) / steps, 0.0, 1.0);
    outRgb = mapTonePalette(q, u_palette);
  }

  float maskVal = (u_hasMask == 1) ? texture(u_mask, v_uv).r : 1.0;
  fragColor = vec4(mix(orig.rgb, outRgb, maskVal), orig.a);
}
`;

function lerpRgb(
  c0: [number, number, number],
  c1: [number, number, number],
  t: number,
  out: [number, number, number],
): [number, number, number] {
  out[0] = Math.round((c0[0] + (c1[0] - c0[0]) * t) * 255);
  out[1] = Math.round((c0[1] + (c1[1] - c0[1]) * t) * 255);
  out[2] = Math.round((c0[2] + (c1[2] - c0[2]) * t) * 255);
  return out;
}

function ramp3Rgb(
  c0: [number, number, number],
  c1: [number, number, number],
  c2: [number, number, number],
  t: number,
  out: [number, number, number],
): [number, number, number] {
  if (t < 0.5) {
    return lerpRgb(c0, c1, t * 2, out);
  }
  return lerpRgb(c1, c2, (t - 0.5) * 2, out);
}

const MAC_INK: [number, number, number] = [0.06, 0.06, 0.07];
const MAC_PAPER: [number, number, number] = [0.97, 0.97, 0.96];
const AMBER_INK: [number, number, number] = [0.07, 0.04, 0.01];
const AMBER_PAPER: [number, number, number] = [1.0, 0.71, 0.16];

const RISO_C0: [number, number, number] = [22 / 255, 22 / 255, 26 / 255];
const RISO_C1: [number, number, number] = [225 / 255, 29 / 255, 72 / 255];
const RISO_C2: [number, number, number] = [245 / 255, 240 / 255, 230 / 255];

const NEWSPAPER_C0: [number, number, number] = [28 / 255, 30 / 255, 33 / 255];
const NEWSPAPER_C1: [number, number, number] = [228 / 255, 226 / 255, 220 / 255];

export function mapTonePaletteRgb(
  t: number,
  palette: DitherPalette,
  ink: [number, number, number],
  mid: [number, number, number],
  paper: [number, number, number],
  out: [number, number, number] = [0, 0, 0],
): [number, number, number] {
  const clamped = Math.max(0, Math.min(1, t));
  if (palette === 'mac') {
    return lerpRgb(MAC_INK, MAC_PAPER, clamped, out);
  }
  if (palette === 'gameboy') {
    if (clamped < 0.25) {
      out[0] = 15;
      out[1] = 56;
      out[2] = 15;
    } else if (clamped < 0.55) {
      out[0] = 48;
      out[1] = 98;
      out[2] = 48;
    } else if (clamped < 0.82) {
      out[0] = 139;
      out[1] = 172;
      out[2] = 15;
    } else {
      out[0] = 155;
      out[1] = 188;
      out[2] = 15;
    }
    return out;
  }
  if (palette === 'amber') {
    return lerpRgb(AMBER_INK, AMBER_PAPER, clamped, out);
  }
  if (palette === 'triTone') {
    return ramp3Rgb(ink, mid, paper, clamped, out);
  }
  if (palette === 'risoRed') {
    return ramp3Rgb(RISO_C0, RISO_C1, RISO_C2, clamped, out);
  }
  if (palette === 'newspaper') {
    return lerpRgb(NEWSPAPER_C0, NEWSPAPER_C1, clamped, out);
  }
  if (palette === 'color') {
    const v = Math.round(clamped * 255);
    out[0] = v;
    out[1] = v;
    out[2] = v;
    return out;
  }
  return lerpRgb(ink, paper, clamped, out);
}

export interface DiffuseBufferOptions {
  algorithm: ErrorDiffusionAlgorithm;
  levels: number;
  serpentine: boolean;
  diffusionStrength: number;
}

/**
 * Quantizes and propagates error across a single-channel [0, 1] buffer in-place.
 * Uses inline kernel offsets with zero per-pixel closure allocations.
 */
export function diffuseLuminanceBuffer(
  buf: Float32Array,
  gw: number,
  gh: number,
  options: DiffuseBufferOptions,
): Float32Array {
  const steps = Math.max(1, options.levels - 1);
  const strength = Math.max(0, Math.min(1, options.diffusionStrength / 100));
  const alg = options.algorithm;

  for (let y = 0; y < gh; y++) {
    const reverse = options.serpentine && (y & 1) === 1;
    const dir = reverse ? -1 : 1;
    const startX = reverse ? gw - 1 : 0;
    const endX = reverse ? -1 : gw;
    const rowOffset = y * gw;
    const hasY1 = y + 1 < gh;
    const hasY2 = y + 2 < gh;
    const row1 = rowOffset + gw;
    const row2 = rowOffset + gw * 2;

    for (let x = startX; x !== endX; x += dir) {
      const i = rowOffset + x;
      const oldVal = Math.max(0, Math.min(1, buf[i]));
      const q = Math.round(oldVal * steps) / steps;
      buf[i] = q;

      const err = (oldVal - q) * strength;
      if (err === 0) continue;

      const xP1 = x + dir;
      const xP2 = x + dir * 2;
      const xM1 = x - dir;
      const xM2 = x - dir * 2;

      if (alg === 'atkinson') {
        const w = err * (1 / 8);
        if (xP1 >= 0 && xP1 < gw) buf[rowOffset + xP1] += w;
        if (xP2 >= 0 && xP2 < gw) buf[rowOffset + xP2] += w;
        if (hasY1) {
          if (xM1 >= 0 && xM1 < gw) buf[row1 + xM1] += w;
          buf[row1 + x] += w;
          if (xP1 >= 0 && xP1 < gw) buf[row1 + xP1] += w;
        }
        if (hasY2) {
          buf[row2 + x] += w;
        }
      } else if (alg === 'floydSteinberg') {
        if (xP1 >= 0 && xP1 < gw) buf[rowOffset + xP1] += err * (7 / 16);
        if (hasY1) {
          if (xM1 >= 0 && xM1 < gw) buf[row1 + xM1] += err * (3 / 16);
          buf[row1 + x] += err * (5 / 16);
          if (xP1 >= 0 && xP1 < gw) buf[row1 + xP1] += err * (1 / 16);
        }
      } else if (alg === 'jarvis') {
        if (xP1 >= 0 && xP1 < gw) buf[rowOffset + xP1] += err * (7 / 48);
        if (xP2 >= 0 && xP2 < gw) buf[rowOffset + xP2] += err * (5 / 48);
        if (hasY1) {
          if (xM2 >= 0 && xM2 < gw) buf[row1 + xM2] += err * (3 / 48);
          if (xM1 >= 0 && xM1 < gw) buf[row1 + xM1] += err * (5 / 48);
          buf[row1 + x] += err * (7 / 48);
          if (xP1 >= 0 && xP1 < gw) buf[row1 + xP1] += err * (5 / 48);
          if (xP2 >= 0 && xP2 < gw) buf[row1 + xP2] += err * (3 / 48);
        }
        if (hasY2) {
          if (xM2 >= 0 && xM2 < gw) buf[row2 + xM2] += err * (1 / 48);
          if (xM1 >= 0 && xM1 < gw) buf[row2 + xM1] += err * (3 / 48);
          buf[row2 + x] += err * (5 / 48);
          if (xP1 >= 0 && xP1 < gw) buf[row2 + xP1] += err * (3 / 48);
          if (xP2 >= 0 && xP2 < gw) buf[row2 + xP2] += err * (1 / 48);
        }
      } else {
        // sierraLite
        if (xP1 >= 0 && xP1 < gw) buf[rowOffset + xP1] += err * 0.5;
        if (hasY1) {
          if (xM1 >= 0 && xM1 < gw) buf[row1 + xM1] += err * 0.25;
          buf[row1 + x] += err * 0.25;
        }
      }
    }
  }

  return buf;
}

function adjustChannel(
  byteVal: number,
  contrast: number,
  bias: number,
  invGamma: number,
  invert: boolean,
): number {
  let v = (byteVal / 255 - 0.5) * contrast + 0.5 + bias;
  if (v < 0) v = 0;
  else if (v > 1) v = 1;
  if (invGamma !== 1) {
    v = Math.pow(v, invGamma);
  }
  return invert ? 1 - v : v;
}

function renderErrorDiffusion(ctx: EffectContext<DitherParams>): void {
  const { params, out, source } = ctx;
  const W = out.width;
  const H = out.height;
  const scale = Math.max(1, Math.round(params.pixelScale));
  const gw = Math.max(1, Math.floor(W / scale));
  const gh = Math.max(1, Math.floor(H / scale));

  const gridCanvas = new OffscreenCanvas(gw, gh);
  const gCtx = gridCanvas.getContext('2d', { willReadFrequently: true });
  if (!gCtx) return;
  gCtx.drawImage(source, 0, 0, gw, gh);
  const imgData = gCtx.getImageData(0, 0, gw, gh);
  const px = imgData.data;

  const contrast = params.contrast / 100;
  const bias = params.threshold / 100;
  const invGamma = 1 / Math.max(0.05, params.gamma);
  const invert = Boolean(params.invert);
  const diffOpts: DiffuseBufferOptions = {
    algorithm: params.algorithm as ErrorDiffusionAlgorithm,
    levels: params.levels,
    serpentine: Boolean(params.serpentine),
    diffusionStrength: params.diffusionStrength,
  };

  const count = gw * gh;

  if (params.palette === 'color') {
    const bufR = new Float32Array(count);
    const bufG = new Float32Array(count);
    const bufB = new Float32Array(count);

    for (let i = 0; i < count; i++) {
      const idx = i * 4;
      bufR[i] = adjustChannel(px[idx], contrast, bias, invGamma, invert);
      bufG[i] = adjustChannel(px[idx + 1], contrast, bias, invGamma, invert);
      bufB[i] = adjustChannel(px[idx + 2], contrast, bias, invGamma, invert);
    }

    diffuseLuminanceBuffer(bufR, gw, gh, diffOpts);
    diffuseLuminanceBuffer(bufG, gw, gh, diffOpts);
    diffuseLuminanceBuffer(bufB, gw, gh, diffOpts);

    for (let i = 0; i < count; i++) {
      const idx = i * 4;
      px[idx] = Math.round(bufR[i] * 255);
      px[idx + 1] = Math.round(bufG[i] * 255);
      px[idx + 2] = Math.round(bufB[i] * 255);
      px[idx + 3] = 255;
    }
  } else {
    // Potato-laptop optimization: single Float32Array luminance buffer
    const lumBuf = new Float32Array(count);
    for (let i = 0; i < count; i++) {
      const idx = i * 4;
      const r = adjustChannel(px[idx], contrast, bias, invGamma, invert);
      const g = adjustChannel(px[idx + 1], contrast, bias, invGamma, invert);
      const b = adjustChannel(px[idx + 2], contrast, bias, invGamma, invert);
      lumBuf[i] = Math.max(0, Math.min(1, 0.299 * r + 0.587 * g + 0.114 * b));
    }

    diffuseLuminanceBuffer(lumBuf, gw, gh, diffOpts);

    const ink = hexToRgb01(params.inkColor);
    const mid = hexToRgb01(params.midColor);
    const paper = hexToRgb01(params.paperColor);
    const rgbOut: [number, number, number] = [0, 0, 0];

    for (let i = 0; i < count; i++) {
      const idx = i * 4;
      mapTonePaletteRgb(
        lumBuf[i],
        params.palette,
        ink,
        mid,
        paper,
        rgbOut,
      );
      px[idx] = rgbOut[0];
      px[idx + 1] = rgbOut[1];
      px[idx + 2] = rgbOut[2];
      px[idx + 3] = 255;
    }
  }

  gCtx.putImageData(imgData, 0, 0);

  const outCtx = out.getContext('2d');
  if (!outCtx) return;

  outCtx.clearRect(0, 0, W, H);
  const maskCanvas = buildScopeMaskCanvas(ctx.mask, ctx.scope, W, H);

  if (!maskCanvas) {
    outCtx.save();
    outCtx.imageSmoothingEnabled = false;
    outCtx.drawImage(gridCanvas, 0, 0, W, H);
    outCtx.restore();
    return;
  }

  // Composite scoped dither over original image
  outCtx.drawImage(source, 0, 0, W, H);
  const ditheredFull = new OffscreenCanvas(W, H);
  const dCtx = ditheredFull.getContext('2d');
  if (!dCtx) return;
  dCtx.imageSmoothingEnabled = false;
  dCtx.drawImage(gridCanvas, 0, 0, W, H);
  dCtx.globalCompositeOperation = 'destination-in';
  dCtx.drawImage(maskCanvas, 0, 0);
  outCtx.drawImage(ditheredFull, 0, 0);
}

const GPU_ALG_INDEX: Record<string, number> = {
  bayer4: 0,
  bayer8: 1,
  mac1bit: 2,
  blueNoise: 3,
};

const PALETTE_INDEX: Record<DitherPalette, number> = {
  mono: 0,
  color: 1,
  mac: 2,
  gameboy: 3,
  amber: 4,
  triTone: 5,
  risoRed: 6,
  newspaper: 7,
};

export const ditherEffect: Effect<DitherParams> = {
  id: 'dither',
  name: 'Dither',
  category: 'pixel',
  params: DITHER_SCHEMA,
  defaults: DITHER_DEFAULTS,
  presets: DITHER_PRESETS,

  render(ctx: EffectContext<DitherParams>): void {
    const { params } = ctx;
    if (
      params.algorithm === 'floydSteinberg' ||
      params.algorithm === 'atkinson' ||
      params.algorithm === 'jarvis' ||
      params.algorithm === 'sierraLite'
    ) {
      renderErrorDiffusion(ctx);
      return;
    }

    runFragmentShader({
      source: ctx.source,
      fragmentSource: BAYER_FRAG,
      out: ctx.out,
      mask: ctx.mask,
      scope: ctx.scope,
      uniforms: {
        u_alg: GPU_ALG_INDEX[params.algorithm] ?? 2,
        u_pixelScale: params.pixelScale,
        u_levels: params.levels,
        u_threshold: params.threshold / 100,
        u_contrast: params.contrast / 100,
        u_gamma: params.gamma,
        u_invert: params.invert ? 1 : 0,
        u_palette: PALETTE_INDEX[params.palette] ?? 2,
        u_inkColor: hexToRgb01(params.inkColor),
        u_midColor: hexToRgb01(params.midColor),
        u_paperColor: hexToRgb01(params.paperColor),
      },
    });
  },
};
