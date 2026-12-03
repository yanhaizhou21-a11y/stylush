import type { Effect, EffectContext, EffectPreset, ParamSchema } from '../core/types';
import { hexToRgb01, runFragmentShader, type GlUniformValue } from '../core/webgl2';

export type AsciiCharset =
  | 'ascii'
  | 'dense70'
  | 'blocks'
  | 'mixed'
  | 'dots'
  | 'braille'
  | 'minimal'
  | 'binary'
  | 'katakana'
  | 'custom';

export type AsciiPalette =
  | 'mono'
  | 'source'
  | 'terminal'
  | 'amber'
  | 'c64'
  | 'pico8'
  | 'gameboy'
  | 'blueprint'
  | 'vintage'
  | 'duotone';

export type AsciiDither = 'none' | 'bayer8' | 'hlines';
export type AsciiEdgeMode = 'off' | 'boost' | 'sobel-glyphs' | 'edges-only';
export type AsciiGlyphWeight = 'regular' | 'bold';

export interface AsciiParams extends Record<string, unknown> {
  cellSize: number;
  cellAspect: number;
  charset: AsciiCharset;
  customChars: string;
  glyphWeight: AsciiGlyphWeight;
  palette: AsciiPalette;
  dither: AsciiDither;
  edgeMode: AsciiEdgeMode;
  edgeThreshold: number;
  contrast: number;
  gamma: number;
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
  cellAspect: 0.62,
  charset: 'ascii',
  customChars: ' .:-=+*#%@',
  glyphWeight: 'bold',
  palette: 'source',
  dither: 'none',
  edgeMode: 'sobel-glyphs',
  edgeThreshold: 28,
  contrast: 120,
  gamma: 1.0,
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
  // Character & Grid
  charset: {
    type: 'select',
    group: 'Character & Grid',
    label: 'Character Mode',
    options: [
      { value: 'ascii', label: 'ASCII Standard (20-Step Calibrated)' },
      { value: 'dense70', label: 'ASCII Dense (70-Step Photographic)' },
      { value: 'blocks', label: 'Block Shading (Gapless)' },
      { value: 'mixed', label: 'Mixed Glyphs (.·:;-+=*#%░▒▓█)' },
      { value: 'dots', label: 'Dot Matrix (·•●◉)' },
      { value: 'braille', label: 'Braille 2x4 HD' },
      { value: 'minimal', label: 'Minimal Punctuation (.:/X#)' },
      { value: 'binary', label: 'Binary Matrix (0 1)' },
      { value: 'katakana', label: 'Katakana Matrix' },
      { value: 'custom', label: 'Custom Ramp' },
    ],
  },
  customChars: {
    type: 'text',
    group: 'Character & Grid',
    label: 'Custom Ramp (Light to Dark)',
    multiline: false,
    placeholder: ' .:-=+*#%@',
    visibleWhen: (p) => p.charset === 'custom',
  },
  cellSize: {
    type: 'slider',
    group: 'Character & Grid',
    label: 'Glyph Cell Size',
    min: 4,
    max: 28,
    step: 1,
    unit: 'px',
  },
  cellAspect: {
    type: 'slider',
    group: 'Character & Grid',
    label: 'Cell Aspect',
    min: 0.46,
    max: 1.0,
    step: 0.02,
    format: (v) => v.toFixed(2),
    visibleWhen: (p) => p.charset !== 'blocks',
  },
  glyphWeight: {
    type: 'segmented',
    group: 'Character & Grid',
    label: 'Glyph Weight',
    options: [
      { value: 'regular', label: 'Regular' },
      { value: 'bold', label: 'Bold' },
    ],
    visibleWhen: (p) => p.charset !== 'blocks' && p.charset !== 'braille',
  },
  invert: {
    type: 'toggle',
    group: 'Character & Grid',
    label: 'Bright = Dense Glyphs',
  },

  // Tone & Edge Detection
  edgeMode: {
    type: 'segmented',
    group: 'Tone & Edge Detection',
    label: 'Edge Mode',
    options: [
      { value: 'off', label: 'Off' },
      { value: 'boost', label: 'Boost' },
      { value: 'sobel-glyphs', label: 'Sobel' },
      { value: 'edges-only', label: 'Wire' },
    ],
  },
  edgeThreshold: {
    type: 'slider',
    group: 'Tone & Edge Detection',
    label: 'Edge Threshold',
    min: 5,
    max: 85,
    step: 1,
    unit: '%',
    visibleWhen: (p) => p.edgeMode === 'sobel-glyphs' || p.edgeMode === 'edges-only',
  },
  edgeBoost: {
    type: 'slider',
    group: 'Tone & Edge Detection',
    label: 'Edge Sharpness',
    min: 0,
    max: 100,
    step: 5,
    unit: '%',
    visibleWhen: (p) => p.edgeMode === 'boost' || p.edgeMode === 'sobel-glyphs',
  },
  dither: {
    type: 'segmented',
    group: 'Tone & Edge Detection',
    label: 'Dither Mode',
    options: [
      { value: 'none', label: 'None' },
      { value: 'bayer8', label: 'Bayer 8x8' },
      { value: 'hlines', label: 'H-Lines' },
    ],
  },
  contrast: {
    type: 'slider',
    group: 'Tone & Edge Detection',
    label: 'Luminance Contrast',
    min: 50,
    max: 220,
    step: 5,
    unit: '%',
  },
  gamma: {
    type: 'slider',
    group: 'Tone & Edge Detection',
    label: 'Gamma Curve',
    min: 0.4,
    max: 2.4,
    step: 0.05,
    format: (v) => v.toFixed(2),
  },
  brightness: {
    type: 'slider',
    group: 'Tone & Edge Detection',
    label: 'Brightness',
    min: -50,
    max: 50,
    step: 2,
    unit: '%',
  },
  shadowCutoff: {
    type: 'slider',
    group: 'Tone & Edge Detection',
    label: 'Shadow Cutoff',
    min: 0,
    max: 60,
    step: 2,
    unit: '%',
  },
  photoBleed: {
    type: 'slider',
    group: 'Tone & Edge Detection',
    label: 'Photo Bleed / Cell BG',
    min: 0,
    max: 100,
    step: 2,
    unit: '%',
  },

  // Color & Palette
  palette: {
    type: 'select',
    group: 'Color & Palette',
    label: 'Color Palette',
    options: [
      { value: 'source', label: 'Source True Color' },
      { value: 'mono', label: 'Mono Custom Ink' },
      { value: 'duotone', label: 'Duotone Ink Ramp' },
      { value: 'terminal', label: 'Phosphor Green CRT' },
      { value: 'amber', label: 'Amber Phosphor (IBM 5151)' },
      { value: 'c64', label: 'Commodore 64 (16-Color)' },
      { value: 'pico8', label: 'PICO-8 (16-Color)' },
      { value: 'gameboy', label: 'Game Boy DMG (4-Tone)' },
      { value: 'blueprint', label: 'Blueprint Cyan' },
      { value: 'vintage', label: 'Vintage Warm' },
    ],
  },
  saturation: {
    type: 'slider',
    group: 'Color & Palette',
    label: 'Color Saturation',
    min: 0,
    max: 200,
    step: 5,
    unit: '%',
    visibleWhen: (p) =>
      p.palette === 'source' ||
      p.palette === 'c64' ||
      p.palette === 'pico8' ||
      p.palette === 'vintage',
  },
  fgColor: {
    type: 'color',
    group: 'Color & Palette',
    label: 'Glyph Color',
    visibleWhen: (p) => p.palette === 'mono' || p.palette === 'duotone',
    swatches: [
      { value: '#f4f4f0', label: 'WARM' },
      { value: '#18181b', label: 'INK' },
      { value: '#38bdf8', label: 'SKY' },
      { value: '#22c55e', label: 'PHOSPHOR' },
      { value: '#ffb000', label: 'AMBER' },
    ],
  },
  bgColor: {
    type: 'color',
    group: 'Color & Palette',
    label: 'Background Color',
    visibleWhen: (p) =>
      p.palette === 'mono' || p.palette === 'source' || p.palette === 'duotone',
    swatches: [
      { value: '#09090b', label: 'VOID' },
      { value: '#f4f4f0', label: 'WARM' },
      { value: '#ffffff', label: 'WHITE' },
      { value: '#18181b', label: 'ZINC' },
    ],
  },

  // CRT & Atmosphere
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
    subtitle: 'High-contrast B&W ASCII with Sobel contours & film grain',
    params: {
      charset: 'ascii',
      palette: 'mono',
      dither: 'none',
      edgeMode: 'sobel-glyphs',
      edgeThreshold: 30,
      cellSize: 9,
      contrast: 150,
      gamma: 1.0,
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
    id: 'asciiKnight',
    label: 'Sobel Knight',
    subtitle: 'Directional edge glyphs (- | / \\) with 70-step tonal ramp',
    params: {
      charset: 'dense70',
      palette: 'source',
      dither: 'none',
      edgeMode: 'sobel-glyphs',
      edgeThreshold: 24,
      cellSize: 9,
      cellAspect: 0.6,
      glyphWeight: 'bold',
      contrast: 125,
      gamma: 1.05,
      brightness: 2,
      saturation: 120,
      edgeBoost: 30,
      photoBleed: 14,
      shadowCutoff: 4,
      invert: true,
      bgColor: '#09090b',
      scanlines: 0,
      curvature: 0,
      bloom: 10,
      grain: 0,
      vignette: 15,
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
      edgeMode: 'boost',
      cellSize: 10,
      contrast: 120,
      gamma: 1.0,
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
      edgeMode: 'boost',
      cellSize: 9,
      contrast: 115,
      gamma: 1.0,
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
    subtitle: 'Technical Sobel wireframe schematic in blueprint cyan',
    params: {
      charset: 'ascii',
      palette: 'blueprint',
      dither: 'none',
      edgeMode: 'edges-only',
      edgeThreshold: 20,
      cellSize: 8,
      contrast: 135,
      gamma: 1.0,
      brightness: 6,
      saturation: 100,
      edgeBoost: 55,
      photoBleed: 12,
      shadowCutoff: 8,
      invert: true,
      scanlines: 0,
      curvature: 0,
      bloom: 15,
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
      edgeMode: 'sobel-glyphs',
      edgeThreshold: 32,
      cellSize: 9,
      contrast: 135,
      gamma: 1.0,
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
    id: 'amberTerminal',
    label: 'Amber 5151',
    subtitle: 'Warm amber monochrome monitor with directional edge lock',
    params: {
      charset: 'ascii',
      palette: 'amber',
      dither: 'none',
      edgeMode: 'sobel-glyphs',
      edgeThreshold: 26,
      cellSize: 9,
      contrast: 140,
      gamma: 1.1,
      brightness: 2,
      edgeBoost: 30,
      photoBleed: 10,
      shadowCutoff: 6,
      invert: true,
      scanlines: 40,
      curvature: 20,
      bloom: 35,
      grain: 10,
      vignette: 30,
    },
  },
  {
    id: 'cyberKatakana',
    label: 'Katakana Matrix',
    subtitle: 'Japanese katakana density cascade with phosphor bloom',
    params: {
      charset: 'katakana',
      palette: 'terminal',
      dither: 'none',
      edgeMode: 'sobel-glyphs',
      edgeThreshold: 26,
      cellSize: 11,
      cellAspect: 0.72,
      contrast: 130,
      gamma: 1.05,
      brightness: 0,
      edgeBoost: 25,
      photoBleed: 12,
      shadowCutoff: 8,
      invert: true,
      scanlines: 25,
      curvature: 0,
      bloom: 40,
      grain: 10,
      vignette: 25,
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
      edgeMode: 'boost',
      cellSize: 10,
      contrast: 125,
      gamma: 1.0,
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
    subtitle: '2x4 sub-cell Unicode Braille high-detail matrix',
    params: {
      charset: 'braille',
      palette: 'source',
      dither: 'bayer8',
      edgeMode: 'boost',
      cellSize: 10,
      contrast: 125,
      gamma: 1.0,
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
      edgeMode: 'sobel-glyphs',
      edgeThreshold: 28,
      cellSize: 9,
      contrast: 125,
      gamma: 1.0,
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

const CHARSETS: Readonly<Record<Exclude<AsciiCharset, 'braille' | 'blocks' | 'custom'>, string>> = {
  ascii: " .'`:-~+=*xX%#&8@MW$",
  dense70: " .'`^\",:;Il!i><~+_-?][}{1)(|\\/tfjrxnuvczXYUJCLQ0OZmwqpdbkhao*#MW&8%B@$",
  mixed: ' .·:;-+=*#%░▒▓█',
  dots: ' .·•●◉',
  minimal: ' .:/X#',
  binary: ' 01',
  katakana: ' ・ｦｧｨｩｪｫｬｭｮｯｱｲｳｴｵｶｷｸｹｺｻｼｽｾｿﾀﾁﾂﾃﾄﾅﾆﾇﾈﾉﾊﾋﾌﾍﾎﾏﾐﾑﾒﾓﾔﾕﾖﾗﾘﾙﾚﾛﾜﾝ',
};

const EDGE_GLYPHS = '-|/\\';

/**
 * Resolves the active character density ramp (light -> dense) for atlas rendering.
 */
export function resolveCharsetRamp(charset: AsciiCharset, customChars: string): string {
  if (charset === 'custom') {
    const trimmed = customChars.replace(/[\r\n]/g, '');
    return trimmed.length >= 2 ? trimmed : ' .:-=+*#%@';
  }
  if (charset === 'braille' || charset === 'blocks') {
    return CHARSETS.ascii;
  }
  return CHARSETS[charset];
}

const atlasCache = new Map<string, OffscreenCanvas>();

function getGlyphAtlas(
  charsetKey: AsciiCharset,
  glyphWeight: AsciiGlyphWeight,
  customChars: string,
): {
  atlas: OffscreenCanvas;
  rampCount: number;
  totalSlots: number;
} {
  const ramp = resolveCharsetRamp(charsetKey, customChars);
  const rampCount = ramp.length;
  const fullRamp = `${ramp}${EDGE_GLYPHS}`;
  const totalSlots = fullRamp.length;
  const cacheKey = `${charsetKey}:${glyphWeight}:${ramp}`;

  const cached = atlasCache.get(cacheKey);
  if (cached) return { atlas: cached, rampCount, totalSlots };

  if (atlasCache.size >= 24) {
    const firstKey = atlasCache.keys().next().value;
    if (firstKey !== undefined) atlasCache.delete(firstKey);
  }

  const glyphW = 20;
  const glyphH = 32;
  const canvas = new OffscreenCanvas(glyphW * totalSlots, glyphH);
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#000000';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = '#ffffff';
    const weightNum = glyphWeight === 'bold' ? 700 : 500;
    ctx.font = `${weightNum} 25px "IBM Plex Mono", "JetBrains Mono", monospace`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    for (let i = 0; i < totalSlots; i++) {
      ctx.fillText(fullRamp[i], i * glyphW + glyphW * 0.5, glyphH * 0.53);
    }
  }

  atlasCache.set(cacheKey, canvas);
  return { atlas: canvas, rampCount, totalSlots };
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
uniform float u_cellAspect;
uniform float u_glyphCount;
uniform float u_totalSlots;
uniform float u_renderMode;    // 0=atlas, 1=blocks, 2=braille
uniform float u_palette;       // 0..9
uniform float u_dither;        // 0=none, 1=bayer8, 2=hlines
uniform float u_edgeMode;      // 0=off, 1=boost, 2=sobel-glyphs, 3=edges-only
uniform float u_edgeThreshold; // 0.05..0.85
uniform float u_gamma;         // 0.4..2.4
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
  c = pow(max(c, vec3(0.0)), vec3(1.0 / max(0.2, u_gamma)));
  c = clamp((c - 0.5) * u_contrast + 0.5, 0.0, 1.0);
  float l = dot(c, vec3(0.299, 0.587, 0.114));
  return clamp(mix(vec3(l), c, u_saturation), 0.0, 1.0);
}

float sampleCellLumRaw(vec2 uv) {
  vec3 c = texture(u_image, clamp(uv, 0.0, 1.0)).rgb;
  return dot(c, vec3(0.299, 0.587, 0.114));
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

  if (u_edgeMode > 0.5 && u_edgeBoost > 0.001) {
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

// 3x3 Sobel gradient across cell centers returning (mag, edgeSlotOffset 0..3 for - | / \\)
vec2 computeSobelCell(vec2 cellIdx, vec2 cellDim) {
  vec2 centerUv = clamp((cellIdx + 0.5) * cellDim / u_resolution, 0.0, 1.0);
  vec2 stepUv = cellDim / u_resolution;

  float tl = sampleCellLumRaw(centerUv + vec2(-stepUv.x, -stepUv.y));
  float tc = sampleCellLumRaw(centerUv + vec2(0.0, -stepUv.y));
  float tr = sampleCellLumRaw(centerUv + vec2(stepUv.x, -stepUv.y));
  float ml = sampleCellLumRaw(centerUv + vec2(-stepUv.x, 0.0));
  float mr = sampleCellLumRaw(centerUv + vec2(stepUv.x, 0.0));
  float bl = sampleCellLumRaw(centerUv + vec2(-stepUv.x, stepUv.y));
  float bc = sampleCellLumRaw(centerUv + vec2(0.0, stepUv.y));
  float br = sampleCellLumRaw(centerUv + vec2(stepUv.x, stepUv.y));

  float gx = -tl + tr - 2.0 * ml + 2.0 * mr - bl + br;
  float gy = -tl - 2.0 * tc - tr + bl + 2.0 * bc + br;
  float mag = clamp(length(vec2(gx, gy)) * 0.5, 0.0, 1.0);

  // Quantize gradient angle in [0, PI) to directional contour glyph: 0='-', 1='|', 2='/', 3='\\'
  float theta = mod(atan(gy, gx) + 3.14159265, 3.14159265);
  float slot = 1.0; // '|'
  if (theta >= 0.3927 && theta < 1.1781) {
    slot = 2.0; // '/'
  } else if (theta >= 1.1781 && theta < 1.9635) {
    slot = 0.0; // '-'
  } else if (theta >= 1.9635 && theta < 2.7489) {
    slot = 3.0; // '\\'
  }
  return vec2(mag, slot);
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

vec3 gameboyTone(float lum) {
  if (lum < 0.25) return vec3(0.059, 0.220, 0.059);
  if (lum < 0.50) return vec3(0.188, 0.384, 0.188);
  if (lum < 0.75) return vec3(0.545, 0.675, 0.059);
  return vec3(0.608, 0.737, 0.059);
}

void main() {
  vec4 orig = texture(u_image, v_uv);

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

  int rMode = int(u_renderMode + 0.5);
  vec2 cellDim = (rMode == 1)
    ? vec2(u_cellSize, u_cellSize)
    : vec2(max(3.0, u_cellSize * u_cellAspect), u_cellSize);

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

  vec2 sobel = (u_edgeMode >= 1.5) ? computeSobelCell(cellIdx, cellDim) : vec2(0.0);
  bool isStrongEdge = (u_edgeMode >= 1.5) && (sobel.x > u_edgeThreshold);

  float glyphAlpha = 0.0;

  if (rMode == 2) {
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
    float gIdx = 0.0;
    bool drawCell = true;
    if (isStrongEdge) {
      gIdx = u_glyphCount + sobel.y;
    } else if (u_edgeMode >= 2.5) {
      drawCell = false;
    } else {
      float lumDithered = clamp(lum + ditherBias, 0.0, 1.0);
      float density = (u_invert > 0.5) ? lumDithered : (1.0 - lumDithered);
      if (lum < u_shadowCutoff) {
        density = 0.0;
      }
      gIdx = clamp(floor(density * u_glyphCount), 0.0, u_glyphCount - 1.0);
    }

    if (drawCell) {
      vec2 atlasUv = vec2((gIdx + cellUv.x) / u_totalSlots, cellUv.y);
      glyphAlpha = texture(u_extra, atlasUv).r;
    }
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
  } else if (palMode == 7) {
    fg = vec3(1.00, 0.69, 0.00);
    bg = vec3(0.04, 0.028, 0.008);
  } else if (palMode == 8) {
    bg = vec3(0.059, 0.220, 0.059);
    fg = gameboyTone(lum);
  } else if (palMode == 9) {
    fg = mix(u_bgColor, u_fgColor, smoothstep(0.12, 0.88, lum));
  }

  if (palMode != 1 && palMode != 3 && palMode != 4 && palMode != 8 && palMode != 9) {
    float shade = (u_invert > 0.5) ? (0.35 + 0.65 * lum) : (0.35 + 0.65 * (1.0 - lum));
    if (isStrongEdge) shade = max(shade, 0.9);
    fg = mix(bg, fg, shade);
  }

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

const PALETTE_INDEX: Readonly<Record<AsciiPalette, number>> = {
  mono: 0,
  source: 1,
  terminal: 2,
  c64: 3,
  pico8: 4,
  blueprint: 5,
  vintage: 6,
  amber: 7,
  gameboy: 8,
  duotone: 9,
};

const EDGE_MODE_INDEX: Readonly<Record<AsciiEdgeMode, number>> = {
  off: 0,
  boost: 1,
  'sobel-glyphs': 2,
  'edges-only': 3,
};

const DITHER_INDEX: Readonly<Record<AsciiDither, number>> = {
  none: 0,
  bayer8: 1,
  hlines: 2,
};

/**
 * Maps AsciiParams to WebGL2 fragment shader uniforms.
 */
export function buildAsciiUniforms(
  params: AsciiParams,
  rampCount: number,
  seed: number,
): Record<string, GlUniformValue> {
  const renderModeIdx = params.charset === 'blocks' ? 1 : params.charset === 'braille' ? 2 : 0;

  return {
    u_cellSize: params.cellSize,
    u_cellAspect: params.cellAspect,
    u_glyphCount: rampCount,
    u_totalSlots: rampCount + EDGE_GLYPHS.length,
    u_renderMode: renderModeIdx,
    u_palette: PALETTE_INDEX[params.palette],
    u_dither: DITHER_INDEX[params.dither],
    u_edgeMode: EDGE_MODE_INDEX[params.edgeMode],
    u_edgeThreshold: params.edgeThreshold / 100,
    u_gamma: params.gamma,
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
    u_seed: seed,
  };
}

export const asciiEffect: Effect<AsciiParams> = {
  id: 'ascii',
  name: 'ASCII Mode',
  category: 'type',
  params: ASCII_SCHEMA,
  defaults: ASCII_DEFAULTS,
  presets: ASCII_PRESETS,

  render(ctx: EffectContext<AsciiParams>): void {
    const { params } = ctx;
    const { atlas, rampCount } = getGlyphAtlas(
      params.charset,
      params.glyphWeight,
      params.customChars,
    );

    runFragmentShader({
      source: ctx.source,
      fragmentSource: ASCII_FRAG,
      out: ctx.out,
      mask: ctx.mask,
      scope: ctx.scope,
      extraTexture: atlas,
      extraNearest: true,
      uniforms: buildAsciiUniforms(params, rampCount, ctx.rng() * 1000),
    });
  },
};
