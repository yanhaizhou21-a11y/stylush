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
  palette: 'mono',
  dither: 'none',
  contrast: 120,
  shadowCutoff: 0,
  invert: false,
  fgColor: '#18181b',
  bgColor: '#f4f4f0',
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
      { value: 'ascii', label: 'ASCII Characters (.:-=+*#%@)' },
      { value: 'blocks', label: 'Block Shading (░▒▓█)' },
      { value: 'mixed', label: 'Mixed Glyphs (.·:░-+=▒*#%▓█)' },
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
    label: 'Invert Density Ramp',
  },
  palette: {
    type: 'select',
    group: 'Palette & Ink',
    label: 'Color Palette',
    options: [
      { value: 'mono', label: 'Mono Custom Ink' },
      { value: 'source', label: 'Source True Color' },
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
      { value: '#18181b', label: 'INK' },
      { value: '#fafafa', label: 'WHITE' },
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
      { value: '#f4f4f0', label: 'WARM' },
      { value: '#09090b', label: 'VOID' },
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
      contrast: 155,
      shadowCutoff: 8,
      invert: true,
      fgColor: '#f4f4f0',
      bgColor: '#09090b',
      scanlines: 0,
      curvature: 0,
      bloom: 10,
      grain: 45,
      vignette: 65,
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
      contrast: 115,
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
      contrast: 110,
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
      contrast: 130,
      shadowCutoff: 12,
      invert: true,
      scanlines: 0,
      curvature: 0,
      bloom: 10,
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
      contrast: 130,
      shadowCutoff: 6,
      invert: true,
      scanlines: 55,
      curvature: 35,
      bloom: 45,
      grain: 15,
      vignette: 40,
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
      contrast: 120,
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
      shadowCutoff: 8,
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
      cellSize: 10,
      contrast: 120,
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

const CHARSETS: Readonly<Record<Exclude<AsciiCharset, 'braille'>, string>> = {
  ascii: ' .:-=+*#%@',
  blocks: ' ░▒▓█',
  mixed: ' .·:░-+=▒*#%▓█',
  dots: ' .·•●◉',
  minimal: ' .:/X#',
  binary: ' 01',
};

const atlasCache = new Map<string, OffscreenCanvas>();

function getGlyphAtlas(charsetKey: AsciiCharset): {
  atlas: OffscreenCanvas;
  count: number;
} {
  const effectiveKey: Exclude<AsciiCharset, 'braille'> =
    charsetKey === 'braille' ? 'ascii' : charsetKey;
  const ramp = CHARSETS[effectiveKey];
  const count = ramp.length;
  const cached = atlasCache.get(effectiveKey);
  if (cached) return { atlas: cached, count };

  const glyphSize = 32;
  const canvas = new OffscreenCanvas(glyphSize * count, glyphSize);
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#000000';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = '#ffffff';
    ctx.font = '600 24px "JetBrains Mono", monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    for (let i = 0; i < count; i++) {
      ctx.fillText(ramp[i], i * glyphSize + glyphSize * 0.5, glyphSize * 0.52);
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
uniform float u_isBraille;
uniform float u_palette; // 0=mono, 1=source, 2=terminal, 3=c64, 4=pico8, 5=blueprint, 6=vintage
uniform float u_dither;  // 0=none, 1=bayer8, 2=hlines
uniform vec3 u_fgColor;
uniform vec3 u_bgColor;
uniform float u_contrast;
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
  // Recursive 8x8 Bayer value via bit interleaving
  for (int b = 0; b < 3; b++) {
    int xb = (x >> (2 - b)) & 1;
    int yb = (y >> (2 - b)) & 1;
    int q = (xb ^ yb) * 2 + yb;
    idx = idx * 4 + q;
  }
  return (float(idx) + 0.5) / 64.0;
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
  vec2 cellIdx = floor(px / u_cellSize);
  vec2 cellUv = fract(px / u_cellSize);
  vec2 sampleUv = clamp((cellIdx + 0.5) * u_cellSize / u_resolution, 0.0, 1.0);

  vec3 cellSrc = texture(u_image, sampleUv).rgb;
  float rawLum = dot(cellSrc, vec3(0.299, 0.587, 0.114));
  float lum = clamp((rawLum - 0.5) * u_contrast + 0.5, 0.0, 1.0);

  // Apply optional dither offset
  float ditherBias = 0.0;
  if (u_dither > 0.5 && u_dither < 1.5) {
    ditherBias = (bayer8(cellIdx) - 0.5) * 0.24;
  } else if (u_dither >= 1.5) {
    float rowWave = mod(cellIdx.y, 2.0) * 2.0 - 1.0;
    ditherBias = rowWave * 0.10;
  }

  float glyphAlpha = 0.0;

  if (u_isBraille > 0.5) {
    // True 2x4 Braille sub-cell sampling
    vec2 subGrid = vec2(2.0, 4.0);
    vec2 subIdx = floor(cellUv * subGrid);
    vec2 subUv = fract(cellUv * subGrid);
    vec2 subSampleUv = clamp(
      (cellIdx * u_cellSize + ((subIdx + 0.5) / subGrid) * u_cellSize) / u_resolution,
      0.0,
      1.0
    );
    vec3 subSrc = texture(u_image, subSampleUv).rgb;
    float subLum = clamp((dot(subSrc, vec3(0.299, 0.587, 0.114)) - 0.5) * u_contrast + 0.5, 0.0, 1.0);
    float subDither = (u_dither > 0.5) ? (bayer8(cellIdx * subGrid + subIdx) - 0.5) * 0.28 : 0.0;
    float activeLum = (u_invert > 0.5) ? subLum : (1.0 - subLum);
    float dotOn = step(max(0.22, u_shadowCutoff), activeLum + subDither);
    float dist = length(subUv - 0.5);
    float circle = 1.0 - smoothstep(0.28, 0.42, dist);
    glyphAlpha = dotOn * circle;
  } else {
    float lumDithered = clamp(lum + ditherBias, 0.0, 1.0);
    float density = (u_invert > 0.5) ? lumDithered : (1.0 - lumDithered);
    if (rawLum < u_shadowCutoff) {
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
    // source
    fg = cellSrc;
  } else if (palMode == 2) {
    // terminal
    fg = vec3(0.18, 0.96, 0.45);
    bg = vec3(0.025, 0.045, 0.035);
  } else if (palMode == 3) {
    // c64
    fg = nearestC64(clamp(cellSrc + ditherBias, 0.0, 1.0));
    bg = vec3(0.06, 0.06, 0.14);
  } else if (palMode == 4) {
    // pico8
    fg = nearestPico8(clamp(cellSrc + ditherBias, 0.0, 1.0));
    bg = vec3(0.08, 0.10, 0.18);
  } else if (palMode == 5) {
    // blueprint
    bg = vec3(0.043, 0.118, 0.231);
    fg = mix(vec3(0.35, 0.72, 0.96), vec3(0.90, 0.97, 1.0), lum);
  } else if (palMode == 6) {
    // vintage
    bg = vec3(0.12, 0.10, 0.08);
    fg = vintageTone(cellSrc, lum);
  }

  vec3 outRgb = mix(bg, fg, glyphAlpha);

  // Phosphor bloom
  if (u_bloom > 0.001) {
    outRgb += fg * glyphAlpha * u_bloom * 0.45;
  }

  // CRT scanlines
  if (u_scanlines > 0.001) {
    float scan = 0.5 + 0.5 * sin(px.y * 3.14159 * 0.95);
    outRgb *= 1.0 - u_scanlines * 0.42 * scan;
  }

  // Film grain
  if (u_grain > 0.001) {
    float n = (hash12(px) - 0.5) * u_grain * 0.28;
    outRgb += n;
  }

  // Vignette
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
        u_isBraille: params.charset === 'braille' ? 1 : 0,
        u_palette: paletteIdx,
        u_dither: ditherIdx,
        u_fgColor: hexToRgb01(params.fgColor),
        u_bgColor: hexToRgb01(params.bgColor),
        u_contrast: params.contrast / 100,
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
