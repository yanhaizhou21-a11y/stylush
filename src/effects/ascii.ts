import type { Effect, EffectContext, EffectPreset, ParamSchema } from '../core/types';
import { hexToRgb01, runFragmentShader } from '../core/webgl2';

export type AsciiCharset =
  | 'ascii'
  | 'blocks'
  | 'mixed'
  | 'dots'
  | 'braille'
  | 'minimal'
  | 'binary';

export type AsciiPalette =
  | 'mono'
  | 'source'
  | 'terminal'
  | 'c64'
  | 'pico8'
  | 'blueprint'
  | 'vintage';

export type AsciiDither = 'none' | 'bayer8' | 'hlines';

export interface AsciiParams extends Record<string, unknown> {
  cellSize: number;
  charset: AsciiCharset;
  palette: AsciiPalette;
  dither: AsciiDither;
  contrast: number;
  brightness: number;
  saturation: number;
  edgeBoost: number;
  photoBleed: number;
  shadowCutoff: number;
  invert: boolean;
  fgColor: string;
  bgColor: string;
  scanlines: number;
  curvature: number;
  bloom: number;
  grain: number;
  vignette: number;
}

export const ASCII_DEFAULTS: AsciiParams = {
  cellSize: 10,
  charset: 'ascii',
  palette: 'source',
  dither: 'none',
  contrast: 120,
  brightness: 0,
  saturation: 115,
  edgeBoost: 25,
  photoBleed: 22,
  shadowCutoff: 0,
  invert: true,
  fgColor: '#f4f4f0',
  bgColor: '#09090b',
  scanlines: 0,
  curvature: 0,
  bloom: 0,
  grain: 0,
  vignette: 0,
};

export const ASCII_SCHEMA: ParamSchema<AsciiParams> = {
  charset: {
    type: 'select',
    group: 'Matrix',
    label: 'Character Mode',
    options: [
      { value: 'ascii', label: 'ASCII Characters (20-Step Calibrated)' },
      { value: 'blocks', label: 'Block Shading (Gapless ░▒▓█)' },
      { value: 'mixed', label: 'Mixed Glyphs (.·:;-+=*#%░▒▓█)' },
      { value: 'dots', label: 'Dot Matrix (·•●◉)' },
      { value: 'braille', label: 'Braille 2×4 HD (⠀⠁⠃⠇⠿⣿)' },
      { value: 'minimal', label: 'Minimal Punctuation (.:/X#)' },
      { value: 'binary', label: 'Binary Matrix (0 1)' },
    ],
  },
  cellSize: {
    type: 'slider',
    group: 'Matrix',
    label: 'Glyph Cell Size',
    min: 4,
    max: 28,
    step: 1,
    unit: 'px',
  },
  dither: {
    type: 'segmented',
    group: 'Matrix',
    label: 'Dither Mode',
    options: [
      { value: 'none', label: 'None' },
      { value: 'bayer8', label: 'Bayer 8×8' },
      { value: 'hlines', label: 'H-Lines' },
    ],
  },
  contrast: {
    type: 'slider',
    group: 'Matrix',
    label: 'Luminance Contrast',
    min: 50,
    max: 220,
    step: 5,
    unit: '%',
  },
  brightness: {
    type: 'slider',
    group: 'Matrix',
    label: 'Brightness',
    min: -50,
    max: 50,
    step: 2,
    unit: '%',
  },
  saturation: {
    type: 'slider',
    group: 'Matrix',
    label: 'Color Saturation',
    min: 0,
    max: 200,
    step: 5,
    unit: '%',
  },
  edgeBoost: {
    type: 'slider',
    group: 'Matrix',
    label: 'Edge Detail',
    min: 0,
    max: 100,
    step: 5,
    unit: '%',
  },
  photoBleed: {
    type: 'slider',
    group: 'Matrix',
    label: 'Photo Bleed / Cell BG',
    min: 0,
    max: 100,
    step: 2,
    unit: '%',
  },
  shadowCutoff: {
    type: 'slider',
    group: 'Matrix',
    label: 'Shadow Cutoff',
    min: 0,
    max: 60,
    step: 2,
    unit: '%',
  },
  invert: {
    type: 'toggle',
    group: 'Matrix',
    label: 'Bright = Dense Glyphs',
  },
  palette: {
    type: 'select',
    group: 'Palette & Ink',
    label: 'Color Palette',
    options: [
      { value: 'source', label: 'Source True Color' },
      { value: 'mono', label: 'Mono Custom Ink' },
      { value: 'terminal', label: 'Phosphor Terminal' },
      { value: 'c64', label: 'Commodore 64 (16-Color)' },
      { value: 'pico8', label: 'PICO-8 (16-Color)' },
      { value: 'blueprint', label: 'Blueprint Cyan' },
      { value: 'vintage', label: 'Vintage Warm' },
    ],
  },
  fgColor: {
    type: 'color',
    group: 'Palette & Ink',
    label: 'Glyph Color',
    visibleWhen: (p) => p.palette === 'mono',
    swatches: [
      { value: '#f4f4f0', label: 'WARM' },
      { value: '#18181b', label: 'INK' },
      { value: '#38bdf8', label: 'SKY' },
      { value: '#22c55e', label: 'PHOSPHOR' },
    ],
  },
  bgColor: {
    type: 'color',
    group: 'Palette & Ink',
    label: 'Background Color',
    visibleWhen: (p) => p.palette === 'mono' || p.palette === 'source',
    swatches: [
      { value: '#09090b', label: 'VOID' },
      { value: '#f4f4f0', label: 'WARM' },
      { value: '#ffffff', label: 'WHITE' },
      { value: '#18181b', label: 'ZINC' },
    ],
  },
  scanlines: {
    type: 'slider',
    group: 'CRT & Atmosphere',
    label: 'CRT Scanlines',
    min: 0,
    max: 100,
    step: 5,
    unit: '%',
  },
  curvature: {
    type: 'slider',
    group: 'CRT & Atmosphere',
    label: 'CRT Curvature',
    min: 0,
    max: 100,
    step: 5,
    unit: '%',
  },
  bloom: {
    type: 'slider',
    group: 'CRT & Atmosphere',
    label: 'Phosphor Glow',
    min: 0,
    max: 100,
    step: 5,
    unit: '%',
  },
  grain: {
    type: 'slider',
    group: 'CRT & Atmosphere',
    label: 'Film Grain',
    min: 0,
    max: 100,
    step: 5,
    unit: '%',
  },
  vignette: {
    type: 'slider',
    group: 'CRT & Atmosphere',
    label: 'Vignette',
    min: 0,
    max: 100,
    step: 5,
    unit: '%',
  },
};

export const ASCII_PRESETS: ReadonlyArray<EffectPreset<AsciiParams>> = [
  {
    id: 'noir',
    label: 'Noir',
    subtitle: 'High-contrast B&W ASCII with film grain & vignette',
    params: {
      charset: 'ascii',
      palette: 'mono',
      dither: 'none',
      cellSize: 9,
      contrast: 150,
      brightness: 4,
      saturation: 0,
      edgeBoost: 35,
      photoBleed: 16,
      shadowCutoff: 6,
      invert: true,
      fgColor: '#f4f4f0',
      bgColor: '#09090b',
      scanlines: 0,
      curvature: 0,
      bloom: 10,
      grain: 40,
      vignette: 60,
    },
  },
  {
    id: 'memento',
    label: 'Memento',
    subtitle: 'Retro Commodore 64 16-color block dither',
    params: {
      charset: 'blocks',
      palette: 'c64',
      dither: 'bayer8',
      cellSize: 10,
      contrast: 118,
      brightness: 4,
      saturation: 120,
      edgeBoost: 20,
      photoBleed: 30,
      shadowCutoff: 0,
      invert: true,
      scanlines: 15,
      curvature: 0,
      bloom: 0,
      grain: 0,
      vignette: 15,
    },
  },
  {
    id: 'cumulus',
    label: 'Cumulus',
    subtitle: 'Bayer-8 dither with PICO-8 color palette',
    params: {
      charset: 'mixed',
      palette: 'pico8',
      dither: 'bayer8',
      cellSize: 9,
      contrast: 115,
      brightness: 4,
      saturation: 120,
      edgeBoost: 25,
      photoBleed: 26,
      shadowCutoff: 0,
      invert: true,
      scanlines: 0,
      curvature: 0,
      bloom: 10,
      grain: 0,
      vignette: 0,
    },
  },
  {
    id: 'blueprint',
    label: 'Blueprint',
    subtitle: 'Technical drafting cyan schematic',
    params: {
      charset: 'ascii',
      palette: 'blueprint',
      dither: 'none',
      cellSize: 8,
      contrast: 135,
      brightness: 6,
      saturation: 100,
      edgeBoost: 55,
      photoBleed: 18,
      shadowCutoff: 8,
      invert: true,
      scanlines: 0,
      curvature: 0,
      bloom: 12,
      grain: 0,
      vignette: 15,
    },
  },
  {
    id: 'retroCrt',
    label: 'Retro CRT',
    subtitle: 'Curved phosphor monitor with scanlines & glow',
    params: {
      charset: 'ascii',
      palette: 'terminal',
      dither: 'none',
      cellSize: 9,
      contrast: 135,
      brightness: 4,
      saturation: 100,
      edgeBoost: 30,
      photoBleed: 18,
      shadowCutoff: 4,
      invert: true,
      scanlines: 55,
      curvature: 30,
      bloom: 45,
      grain: 15,
      vignette: 35,
    },
  },
  {
    id: 'bonsai',
    label: 'Bonsai',
    subtitle: 'Horizontal line dither in warm vintage tones',
    params: {
      charset: 'dots',
      palette: 'vintage',
      dither: 'hlines',
      cellSize: 10,
      contrast: 125,
      brightness: 4,
      saturation: 105,
      edgeBoost: 25,
      photoBleed: 24,
      shadowCutoff: 4,
      invert: true,
      scanlines: 0,
      curvature: 0,
      bloom: 0,
      grain: 25,
      vignette: 25,
    },
  },
  {
    id: 'brailleHd',
    label: 'Braille HD',
    subtitle: '2×4 sub-cell Unicode Braille high-detail matrix',
    params: {
      charset: 'braille',
      palette: 'source',
      dither: 'bayer8',
      cellSize: 10,
      contrast: 125,
      brightness: 4,
      saturation: 120,
      edgeBoost: 35,
      photoBleed: 18,
      shadowCutoff: 6,
      invert: true,
      bgColor: '#09090b',
      scanlines: 0,
      curvature: 0,
      bloom: 15,
      grain: 0,
      vignette: 0,
    },
  },
  {
    id: 'swissMono',
    label: 'Swiss Mono',
    subtitle: 'Crisp dark glyphs on warm archival stock',
    params: {
      charset: 'ascii',
      palette: 'mono',
      dither: 'none',
      cellSize: 9,
      contrast: 125,
      brightness: 0,
      saturation: 0,
      edgeBoost: 30,
      photoBleed: 18,
      shadowCutoff: 0,
      invert: false,
      fgColor: '#18181b',
      bgColor: '#f4f4f0',
      scanlines: 0,
      curvature: 0,
      bloom: 0,
      grain: 0,
      vignette: 0,
    },
  },
];

const CHARSETS: Readonly<Record<Exclude<AsciiCharset, 'braille' | 'blocks'>, string>> = {
  ascii: " .'`:-~+=*xX%#&8@MW$",
  mixed: ' .·:;-+=*#%░▒▓█',
  dots: ' .·•●◉',
  minimal: ' .:/X#',
  binary: ' 01',
};

const atlasCache = new Map<string, OffscreenCanvas>();

function getGlyphAtlas(charsetKey: AsciiCharset): {
  atlas: OffscreenCanvas;
  count: number;
} {
  const effectiveKey: Exclude<AsciiCharset, 'braille' | 'blocks'> =
    charsetKey === 'braille' || charsetKey === 'blocks' ? 'ascii' : charsetKey;
  const ramp = CHARSETS[effectiveKey];
  const count = ramp.length;
  const cached = atlasCache.get(effectiveKey);
  if (cached) return { atlas: cached, count };

  // Tight 0.625 monospace cell aspect (20x32) so characters pack cleanly without horizontal gaps
  const glyphW = 20;
  const glyphH = 32;
  const canvas = new OffscreenCanvas(glyphW * count, glyphH);
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#000000';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = '#ffffff';
    ctx.font = '600 26px "JetBrains Mono", monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    for (let i = 0; i < count; i++) {
      ctx.fillText(ramp[i], i * glyphW + glyphW * 0.5, glyphH * 0.53);
    }
  }

  atlasCache.set(effectiveKey, canvas);
  return { atlas: canvas, count };
}

const ASCII_FRAG = `#version 300 es
precision highp float;

in vec2 v_uv;
out vec4 fragColor;

uniform sampler2D u_image;
uniform sampler2D u_mask;
uniform sampler2D u_extra;
uniform int u_hasMask;
uniform vec2 u_resolution;

uniform float u_cellSize;
uniform float u_glyphCount;
uniform float u_renderMode; // 0=atlas, 1=blocks, 2=braille
uniform float u_palette;    // 0=mono, 1=source, 2=terminal, 3=c64, 4=pico8, 5=blueprint, 6=vintage
uniform float u_dither;     // 0=none, 1=bayer8, 2=hlines
uniform vec3 u_fgColor;
uniform vec3 u_bgColor;
uniform float u_contrast;
uniform float u_brightness;
uniform float u_saturation;
uniform float u_edgeBoost;
uniform float u_photoBleed;
uniform float u_shadowCutoff;
uniform float u_invert;
uniform float u_scanlines;
uniform float u_curvature;
uniform float u_bloom;
uniform float u_grain;
uniform float u_vignette;
uniform float u_seed;

float hash12(vec2 p) {
  vec3 p3 = fract(vec3(p.xyx) * 0.1031 + u_seed * 0.017);
  p3 += dot(p3, p3.yzx + 33.33);
  return fract((p3.x + p3.y) * p3.z);
}

float bayer8(vec2 p) {
  int x = int(mod(p.x, 8.0));
  int y = int(mod(p.y, 8.0));
  int idx = 0;
  for (int b = 0; b < 3; b++) {
    int xb = (x >> (2 - b)) & 1;
    int yb = (y >> (2 - b)) & 1;
    int q = (xb ^ yb) * 2 + yb;
    idx = idx * 4 + q;
  }
  return (float(idx) + 0.5) / 64.0;
}

vec3 adjustColor(vec3 c) {
  c = clamp(c + u_brightness, 0.0, 1.0);
  c = clamp((c - 0.5) * u_contrast + 0.5, 0.0, 1.0);
  float l = dot(c, vec3(0.299, 0.587, 0.114));
  return clamp(mix(vec3(l), c, u_saturation), 0.0, 1.0);
}

vec3 sampleBox4(vec2 cellIdx, vec2 cellDim) {
  vec2 uv00 = clamp((cellIdx + vec2(0.25, 0.25)) * cellDim / u_resolution, 0.0, 1.0);
  vec2 uv10 = clamp((cellIdx + vec2(0.75, 0.25)) * cellDim / u_resolution, 0.0, 1.0);
  vec2 uv01 = clamp((cellIdx + vec2(0.25, 0.75)) * cellDim / u_resolution, 0.0, 1.0);
  vec2 uv11 = clamp((cellIdx + vec2(0.75, 0.75)) * cellDim / u_resolution, 0.0, 1.0);
  vec3 avg = (
    texture(u_image, uv00).rgb +
    texture(u_image, uv10).rgb +
    texture(u_image, uv01).rgb +
    texture(u_image, uv11).rgb
  ) * 0.25;

  if (u_edgeBoost > 0.001) {
    vec2 centerUv = clamp((cellIdx + 0.5) * cellDim / u_resolution, 0.0, 1.0);
    vec2 stepUv = cellDim / u_resolution;
    vec3 nAvg = (
      texture(u_image, clamp(centerUv + vec2(stepUv.x, 0.0), 0.0, 1.0)).rgb +
      texture(u_image, clamp(centerUv - vec2(stepUv.x, 0.0), 0.0, 1.0)).rgb +
      texture(u_image, clamp(centerUv + vec2(0.0, stepUv.y), 0.0, 1.0)).rgb +
      texture(u_image, clamp(centerUv - vec2(0.0, stepUv.y), 0.0, 1.0)).rgb
    ) * 0.25;
    avg = clamp(avg + (avg - nAvg) * (u_edgeBoost * 1.4), 0.0, 1.0);
  }
  return adjustColor(avg);
}

vec3 nearestC64(vec3 c) {
  vec3 pal[16];
  pal[0]  = vec3(0.000, 0.000, 0.000);
  pal[1]  = vec3(1.000, 1.000, 1.000);
  pal[2]  = vec3(0.533, 0.000, 0.000);
  pal[3]  = vec3(0.667, 1.000, 0.933);
  pal[4]  = vec3(0.800, 0.267, 0.800);
  pal[5]  = vec3(0.000, 0.800, 0.333);
  pal[6]  = vec3(0.000, 0.000, 0.667);
  pal[7]  = vec3(0.933, 0.933, 0.467);
  pal[8]  = vec3(0.867, 0.533, 0.333);
  pal[9]  = vec3(0.400, 0.267, 0.000);
  pal[10] = vec3(1.000, 0.467, 0.467);
  pal[11] = vec3(0.200, 0.200, 0.200);
  pal[12] = vec3(0.467, 0.467, 0.467);
  pal[13] = vec3(0.667, 1.000, 0.400);
  pal[14] = vec3(0.000, 0.533, 1.000);
  pal[15] = vec3(0.733, 0.733, 0.733);

  vec3 best = pal[0];
  float bestD = 999.0;
  for (int i = 0; i < 16; i++) {
    vec3 diff = c - pal[i];
    float d = dot(diff, diff);
    if (d < bestD) {
      bestD = d;
      best = pal[i];
    }
  }
  return best;
}

vec3 nearestPico8(vec3 c) {
  vec3 pal[16];
  pal[0]  = vec3(0.000, 0.000, 0.000);
  pal[1]  = vec3(0.114, 0.169, 0.325);
  pal[2]  = vec3(0.494, 0.145, 0.325);
  pal[3]  = vec3(0.000, 0.529, 0.318);
  pal[4]  = vec3(0.671, 0.322, 0.212);
  pal[5]  = vec3(0.373, 0.341, 0.310);
  pal[6]  = vec3(0.761, 0.765, 0.780);
  pal[7]  = vec3(1.000, 0.945, 0.910);
  pal[8]  = vec3(1.000, 0.000, 0.302);
  pal[9]  = vec3(1.000, 0.639, 0.000);
  pal[10] = vec3(1.000, 0.925, 0.153);
  pal[11] = vec3(0.000, 0.894, 0.212);
  pal[12] = vec3(0.161, 0.678, 1.000);
  pal[13] = vec3(0.514, 0.463, 0.612);
  pal[14] = vec3(1.000, 0.467, 0.659);
  pal[15] = vec3(1.000, 0.800, 0.667);

  vec3 best = pal[0];
  float bestD = 999.0;
  for (int i = 0; i < 16; i++) {
    vec3 diff = c - pal[i];
    float d = dot(diff, diff);
    if (d < bestD) {
      bestD = d;
      best = pal[i];
    }
  }
  return best;
}

vec3 vintageTone(vec3 c, float lum) {
  vec3 shadow = vec3(0.14, 0.12, 0.10);
  vec3 mid = vec3(0.56, 0.48, 0.34);
  vec3 hi = vec3(0.94, 0.88, 0.74);
  vec3 tinted = mix(shadow, mid, smoothstep(0.0, 0.55, lum));
  tinted = mix(tinted, hi, smoothstep(0.45, 1.0, lum));
  return mix(tinted, c * vec3(1.05, 0.98, 0.82), 0.35);
}

void main() {
  vec4 orig = texture(u_image, v_uv);

  // Optional CRT barrel curvature
  vec2 uv = v_uv;
  float outside = 0.0;
  if (u_curvature > 0.001) {
    vec2 centered = uv * 2.0 - 1.0;
    float r2 = dot(centered, centered);
    centered *= 1.0 + (u_curvature * 0.24) * r2;
    uv = centered * 0.5 + 0.5;
    if (uv.x < 0.0 || uv.x > 1.0 || uv.y < 0.0 || uv.y > 1.0) {
      outside = 1.0;
    }
  }

  vec2 clampedUv = clamp(uv, 0.0, 1.0);
  vec2 px = clampedUv * u_resolution;

  // Tight monospace cell dimensions (0.625 aspect for text/braille, 1.0 for blocks)
  int rMode = int(u_renderMode + 0.5);
  vec2 cellDim = (rMode == 1)
    ? vec2(u_cellSize, u_cellSize)
    : vec2(max(3.0, u_cellSize * 0.625), u_cellSize);

  vec2 cellIdx = floor(px / cellDim);
  vec2 cellUv = fract(px / cellDim);

  vec3 cellSrc = sampleBox4(cellIdx, cellDim);
  float lum = dot(cellSrc, vec3(0.299, 0.587, 0.114));

  float ditherBias = 0.0;
  if (u_dither > 0.5 && u_dither < 1.5) {
    ditherBias = (bayer8(cellIdx) - 0.5) * 0.24;
  } else if (u_dither >= 1.5) {
    float rowWave = mod(cellIdx.y, 2.0) * 2.0 - 1.0;
    ditherBias = rowWave * 0.10;
  }

  float glyphAlpha = 0.0;

  if (rMode == 2) {
    // True 2x4 Braille sub-cell sampling
    vec2 subGrid = vec2(2.0, 4.0);
    vec2 subIdx = floor(cellUv * subGrid);
    vec2 subUv = fract(cellUv * subGrid);
    vec2 subSampleUv = clamp(
      (cellIdx * cellDim + ((subIdx + 0.5) / subGrid) * cellDim) / u_resolution,
      0.0,
      1.0
    );
    vec3 subSrc = adjustColor(texture(u_image, subSampleUv).rgb);
    float subLum = dot(subSrc, vec3(0.299, 0.587, 0.114));
    float subDither = (u_dither > 0.5) ? (bayer8(cellIdx * subGrid + subIdx) - 0.5) * 0.28 : 0.0;
    float activeLum = (u_invert > 0.5) ? subLum : (1.0 - subLum);
    float dotOn = step(max(0.18, u_shadowCutoff), activeLum + subDither);
    float dist = length(subUv - 0.5);
    glyphAlpha = dotOn * (1.0 - smoothstep(0.28, 0.42, dist));
  } else if (rMode == 1) {
    // Procedural 100% gapless 5-level shade blocks (empty, 25%, 50%, 75%, solid)
    float lumDithered = clamp(lum + ditherBias, 0.0, 1.0);
    float density = (u_invert > 0.5) ? lumDithered : (1.0 - lumDithered);
    if (lum < u_shadowCutoff) {
      density = 0.0;
    }
    int level = int(clamp(floor(density * 5.0), 0.0, 4.0));
    vec2 sub = floor(cellUv * 4.0);
    float checker2 = mod(sub.x + sub.y, 2.0);
    float checker4 = (mod(sub.x, 2.0) == 0.0 && mod(sub.y, 2.0) == 0.0) ? 1.0 : 0.0;
    if (level == 0) glyphAlpha = 0.0;
    else if (level == 1) glyphAlpha = checker4;
    else if (level == 2) glyphAlpha = checker2;
    else if (level == 3) glyphAlpha = 1.0 - checker4;
    else glyphAlpha = 1.0;
  } else {
    // Tight 0.625 atlas glyphs
    float lumDithered = clamp(lum + ditherBias, 0.0, 1.0);
    float density = (u_invert > 0.5) ? lumDithered : (1.0 - lumDithered);
    if (lum < u_shadowCutoff) {
      density = 0.0;
    }
    float gIdx = clamp(floor(density * u_glyphCount), 0.0, u_glyphCount - 1.0);
    vec2 atlasUv = vec2((gIdx + cellUv.x) / u_glyphCount, cellUv.y);
    glyphAlpha = texture(u_extra, atlasUv).r;
  }

  // Palette mapping
  vec3 fg = u_fgColor;
  vec3 bg = u_bgColor;
  int palMode = int(u_palette + 0.5);

  if (palMode == 1) {
    fg = cellSrc;
  } else if (palMode == 2) {
    fg = vec3(0.18, 0.96, 0.45);
    bg = vec3(0.025, 0.045, 0.035);
  } else if (palMode == 3) {
    fg = nearestC64(clamp(cellSrc + ditherBias, 0.0, 1.0));
    bg = vec3(0.06, 0.06, 0.14);
  } else if (palMode == 4) {
    fg = nearestPico8(clamp(cellSrc + ditherBias, 0.0, 1.0));
    bg = vec3(0.08, 0.10, 0.18);
  } else if (palMode == 5) {
    bg = vec3(0.043, 0.118, 0.231);
    fg = mix(vec3(0.35, 0.72, 0.96), vec3(0.92, 0.98, 1.0), lum);
  } else if (palMode == 6) {
    bg = vec3(0.12, 0.10, 0.08);
    fg = vintageTone(cellSrc, lum);
  }

  // Subtle tonal shading on mono/terminal/blueprint/vintage inks so midtones stay legible
  if (palMode != 1 && palMode != 3 && palMode != 4) {
    float shade = (u_invert > 0.5) ? (0.35 + 0.65 * lum) : (0.35 + 0.65 * (1.0 - lum));
    fg = mix(bg, fg, shade);
  }

  // Photo Bleed / Cell Background tint so original photo reads cleanly underneath glyphs
  vec3 cellBg = mix(bg, cellSrc * 0.42 + bg * 0.15, u_photoBleed);
  vec3 outRgb = mix(cellBg, fg, glyphAlpha);

  if (u_bloom > 0.001) {
    outRgb += fg * glyphAlpha * u_bloom * 0.45;
  }

  if (u_scanlines > 0.001) {
    float scan = 0.5 + 0.5 * sin(px.y * 3.14159 * 0.95);
    outRgb *= 1.0 - u_scanlines * 0.42 * scan;
  }

  if (u_grain > 0.001) {
    float n = (hash12(px) - 0.5) * u_grain * 0.28;
    outRgb += n;
  }

  if (u_vignette > 0.001) {
    float d = length(clampedUv - 0.5) * 1.4142;
    float vig = smoothstep(0.45, 1.15, d);
    outRgb *= 1.0 - vig * u_vignette * 0.78;
  }

  outRgb = mix(clamp(outRgb, 0.0, 1.0), vec3(0.02), outside);

  float maskVal = (u_hasMask == 1) ? texture(u_mask, v_uv).r : 1.0;
  fragColor = vec4(mix(orig.rgb, outRgb, maskVal), orig.a);
}
`;

export const asciiEffect: Effect<AsciiParams> = {
  id: 'ascii',
  name: 'ASCII Mode',
  category: 'type',
  params: ASCII_SCHEMA,
  defaults: ASCII_DEFAULTS,
  presets: ASCII_PRESETS,

  render(ctx: EffectContext<AsciiParams>): void {
    const { params } = ctx;
    const { atlas, count } = getGlyphAtlas(params.charset);

    const renderModeIdx =
      params.charset === 'blocks' ? 1 : params.charset === 'braille' ? 2 : 0;

    const paletteIdx =
      params.palette === 'mono'
        ? 0
        : params.palette === 'source'
          ? 1
          : params.palette === 'terminal'
            ? 2
            : params.palette === 'c64'
              ? 3
              : params.palette === 'pico8'
                ? 4
                : params.palette === 'blueprint'
                  ? 5
                  : 6;

    const ditherIdx =
      params.dither === 'none' ? 0 : params.dither === 'bayer8' ? 1 : 2;

    runFragmentShader({
      source: ctx.source,
      fragmentSource: ASCII_FRAG,
      out: ctx.out,
      mask: ctx.mask,
      scope: ctx.scope,
      extraTexture: atlas,
      extraNearest: true,
      uniforms: {
        u_cellSize: params.cellSize,
        u_glyphCount: count,
        u_renderMode: renderModeIdx,
        u_palette: paletteIdx,
        u_dither: ditherIdx,
        u_fgColor: hexToRgb01(params.fgColor),
        u_bgColor: hexToRgb01(params.bgColor),
        u_contrast: params.contrast / 100,
        u_brightness: params.brightness / 100,
        u_saturation: params.saturation / 100,
        u_edgeBoost: params.edgeBoost / 100,
        u_photoBleed: params.photoBleed / 100,
        u_shadowCutoff: params.shadowCutoff / 100,
        u_invert: params.invert ? 1 : 0,
        u_scanlines: params.scanlines / 100,
        u_curvature: params.curvature / 100,
        u_bloom: params.bloom / 100,
        u_grain: params.grain / 100,
        u_vignette: params.vignette / 100,
        u_seed: ctx.rng() * 1000,
      },
    });
  },
};
