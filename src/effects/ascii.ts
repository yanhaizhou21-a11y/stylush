import type { Effect, EffectContext, EffectPreset, ParamSchema } from '../core/types';
import { hexToRgb01, runFragmentShader } from '../core/webgl2';

export interface AsciiParams extends Record<string, unknown> {
  cellSize: number;
  charset: 'dense' | 'blocks' | 'minimal' | 'binary';
  colorMode: 'mono' | 'source' | 'terminal';
  fgColor: string;
  bgColor: string;
  contrast: number;
  invert: boolean;
}

export const ASCII_DEFAULTS: AsciiParams = {
  cellSize: 10,
  charset: 'dense',
  colorMode: 'mono',
  fgColor: '#18181b',
  bgColor: '#f4f4f0',
  contrast: 120,
  invert: false,
};

export const ASCII_SCHEMA: ParamSchema<AsciiParams> = {
  cellSize: {
    type: 'slider',
    group: 'Matrix',
    label: 'Glyph Cell Size',
    min: 6,
    max: 24,
    step: 1,
    unit: 'px',
  },
  charset: {
    type: 'select',
    group: 'Matrix',
    label: 'Character Ramp',
    options: [
      { value: 'dense', label: 'Dense Editorial (.:-=+*#%@)' },
      { value: 'blocks', label: 'Block Shading (░▒▓█)' },
      { value: 'minimal', label: 'Minimal Punctuation (. : / X)' },
      { value: 'binary', label: 'Binary Matrix (0 1)' },
    ],
  },
  contrast: {
    type: 'slider',
    group: 'Matrix',
    label: 'Luminance Contrast',
    min: 50,
    max: 200,
    step: 5,
    unit: '%',
  },
  invert: {
    type: 'toggle',
    group: 'Matrix',
    label: 'Invert Density Ramp',
  },
  colorMode: {
    type: 'segmented',
    group: 'Ink & Ground',
    label: 'Color Mode',
    options: [
      { value: 'mono', label: 'Mono' },
      { value: 'source', label: 'Source' },
      { value: 'terminal', label: 'Terminal' },
    ],
  },
  fgColor: {
    type: 'color',
    group: 'Ink & Ground',
    label: 'Glyph Color',
    visibleWhen: (p) => p.colorMode === 'mono',
    swatches: [
      { value: '#18181b', label: 'INK' },
      { value: '#fafafa', label: 'WHITE' },
      { value: '#38bdf8', label: 'SKY' },
      { value: '#22c55e', label: 'PHOSPHOR' },
    ],
  },
  bgColor: {
    type: 'color',
    group: 'Ink & Ground',
    label: 'Background Color',
    visibleWhen: (p) => p.colorMode !== 'terminal',
    swatches: [
      { value: '#f4f4f0', label: 'WARM' },
      { value: '#09090b', label: 'VOID' },
      { value: '#ffffff', label: 'WHITE' },
      { value: '#18181b', label: 'ZINC' },
    ],
  },
};

export const ASCII_PRESETS: ReadonlyArray<EffectPreset<AsciiParams>> = [
  {
    id: 'swissMono',
    label: 'Swiss Mono',
    subtitle: 'Dark glyphs on warm paper',
    params: {
      cellSize: 10,
      charset: 'dense',
      colorMode: 'mono',
      fgColor: '#18181b',
      bgColor: '#f4f4f0',
      contrast: 120,
      invert: false,
    },
  },
  {
    id: 'colorBlocks',
    label: 'Color Blocks',
    subtitle: 'Source-tinted shade',
    params: {
      cellSize: 12,
      charset: 'blocks',
      colorMode: 'source',
      bgColor: '#09090b',
      contrast: 115,
      invert: true,
    },
  },
  {
    id: 'phosphorTerminal',
    label: 'Phosphor CRT',
    subtitle: 'Green terminal matrix',
    params: {
      cellSize: 9,
      charset: 'dense',
      colorMode: 'terminal',
      contrast: 130,
      invert: true,
    },
  },
  {
    id: 'binaryMatrix',
    label: 'Binary Matrix',
    subtitle: '0 / 1 bit stream',
    params: {
      cellSize: 10,
      charset: 'binary',
      colorMode: 'mono',
      fgColor: '#38bdf8',
      bgColor: '#09090b',
      contrast: 125,
      invert: true,
    },
  },
];

const CHARSETS: Readonly<Record<AsciiParams['charset'], string>> = {
  dense: ' .:-=+*#%@',
  blocks: ' ░▒▓█',
  minimal: ' .:/X#',
  binary: ' 01',
};

const atlasCache = new Map<string, OffscreenCanvas>();

function getGlyphAtlas(charsetKey: AsciiParams['charset']): {
  atlas: OffscreenCanvas;
  count: number;
} {
  const ramp = CHARSETS[charsetKey];
  const count = ramp.length;
  const cached = atlasCache.get(charsetKey);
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

  atlasCache.set(charsetKey, canvas);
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
uniform float u_colorMode; // 0=mono, 1=source, 2=terminal
uniform vec3 u_fgColor;
uniform vec3 u_bgColor;
uniform float u_contrast;
uniform float u_invert;

void main() {
  vec4 orig = texture(u_image, v_uv);
  vec2 px = v_uv * u_resolution;
  vec2 cellIdx = floor(px / u_cellSize);
  vec2 cellUv = fract(px / u_cellSize);
  vec2 sampleUv = clamp((cellIdx + 0.5) * u_cellSize / u_resolution, 0.0, 1.0);

  vec3 cellSrc = texture(u_image, sampleUv).rgb;
  float lum = dot(cellSrc, vec3(0.299, 0.587, 0.114));
  lum = clamp((lum - 0.5) * u_contrast + 0.5, 0.0, 1.0);
  float density = (u_invert > 0.5) ? lum : (1.0 - lum);

  float gIdx = clamp(floor(density * u_glyphCount), 0.0, u_glyphCount - 1.0);
  vec2 atlasUv = vec2((gIdx + cellUv.x) / u_glyphCount, cellUv.y);
  float glyphAlpha = texture(u_extra, atlasUv).r;

  vec3 fg = u_fgColor;
  vec3 bg = u_bgColor;
  if (u_colorMode > 0.5 && u_colorMode < 1.5) {
    fg = cellSrc;
  } else if (u_colorMode >= 1.5) {
    fg = vec3(0.18, 0.96, 0.45);
    bg = vec3(0.03, 0.05, 0.04);
  }

  vec3 outRgb = mix(bg, fg, glyphAlpha);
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
    const colorModeIdx =
      params.colorMode === 'mono' ? 0 : params.colorMode === 'source' ? 1 : 2;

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
        u_colorMode: colorModeIdx,
        u_fgColor: hexToRgb01(params.fgColor),
        u_bgColor: hexToRgb01(params.bgColor),
        u_contrast: params.contrast / 100,
        u_invert: params.invert ? 1 : 0,
      },
    });
  },
};
