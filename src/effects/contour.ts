import type { Effect, EffectContext, EffectPreset, ParamSchema } from '../core/types';
import { hexToRgb01, runFragmentShader } from '../core/webgl2';

export interface ContourParams extends Record<string, unknown> {
  levels: number;
  lineWidth: number;
  smoothness: number;
  colorMode: 'mono' | 'elevation' | 'source';
  lineColor: string;
  bgColor: string;
  mix: number;
}

export const CONTOUR_DEFAULTS: ContourParams = {
  levels: 14,
  lineWidth: 1.4,
  smoothness: 2,
  colorMode: 'mono',
  lineColor: '#18181b',
  bgColor: '#f4f4f0',
  mix: 100,
};

export const CONTOUR_SCHEMA: ParamSchema<ContourParams> = {
  levels: {
    type: 'slider',
    group: 'Topography',
    label: 'Elevation Bands',
    min: 4,
    max: 32,
    step: 1,
  },
  lineWidth: {
    type: 'slider',
    group: 'Topography',
    label: 'Line Weight',
    min: 0.5,
    max: 3.0,
    step: 0.1,
    format: (v) => `${v.toFixed(1)}px`,
  },
  smoothness: {
    type: 'slider',
    group: 'Topography',
    label: 'Pre-Smooth Radius',
    min: 0,
    max: 4,
    step: 0.5,
    unit: 'px',
  },
  colorMode: {
    type: 'segmented',
    group: 'Ink & Ground',
    label: 'Color Mode',
    options: [
      { value: 'mono', label: 'Mono' },
      { value: 'elevation', label: 'Elevation' },
      { value: 'source', label: 'Source' },
    ],
  },
  lineColor: {
    type: 'color',
    group: 'Ink & Ground',
    label: 'Contour Line Color',
    visibleWhen: (p) => p.colorMode === 'mono',
    swatches: [
      { value: '#18181b', label: 'INK' },
      { value: '#0284c7', label: 'CYAN' },
      { value: '#fafafa', label: 'WHITE' },
      { value: '#e11d48', label: 'ROSE' },
    ],
  },
  bgColor: {
    type: 'color',
    group: 'Ink & Ground',
    label: 'Map Ground',
    visibleWhen: (p) => p.colorMode !== 'source',
    swatches: [
      { value: '#f4f4f0', label: 'WARM' },
      { value: '#ffffff', label: 'WHITE' },
      { value: '#09090b', label: 'VOID' },
      { value: '#1e1b4b', label: 'INDIGO' },
    ],
  },
  mix: {
    type: 'slider',
    group: 'Ink & Ground',
    label: 'Effect Mix',
    min: 0,
    max: 100,
    step: 1,
    unit: '%',
  },
};

export const CONTOUR_PRESETS: ReadonlyArray<EffectPreset<ContourParams>> = [
  {
    id: 'topoInk',
    label: 'Topo Ink',
    subtitle: 'Cartographic map lines',
    params: {
      levels: 14,
      lineWidth: 1.4,
      smoothness: 2,
      colorMode: 'mono',
      lineColor: '#18181b',
      bgColor: '#f4f4f0',
      mix: 100,
    },
  },
  {
    id: 'elevationHeat',
    label: 'Elevation Map',
    subtitle: 'Spectral height ramp',
    params: {
      levels: 18,
      lineWidth: 1.2,
      smoothness: 2.5,
      colorMode: 'elevation',
      bgColor: '#09090b',
      mix: 100,
    },
  },
  {
    id: 'whiteBlueprint',
    label: 'White Blueprint',
    subtitle: 'Architectural dark',
    params: {
      levels: 12,
      lineWidth: 1.3,
      smoothness: 2,
      colorMode: 'mono',
      lineColor: '#fafafa',
      bgColor: '#1e1b4b',
      mix: 100,
    },
  },
  {
    id: 'sourceContours',
    label: 'Source Contours',
    subtitle: 'Colored iso-lines',
    params: {
      levels: 16,
      lineWidth: 1.6,
      smoothness: 1.5,
      colorMode: 'source',
      mix: 100,
    },
  },
];

const CONTOUR_FRAG = `#version 300 es
precision highp float;

in vec2 v_uv;
out vec4 fragColor;

uniform sampler2D u_image;
uniform sampler2D u_mask;
uniform int u_hasMask;
uniform vec2 u_resolution;

uniform float u_levels;
uniform float u_lineWidth;
uniform float u_smooth;
uniform float u_colorMode; // 0=mono, 1=elevation, 2=source
uniform vec3 u_lineColor;
uniform vec3 u_bgColor;
uniform float u_mix;

float sampleLum(vec2 uv) {
  vec3 c = texture(u_image, clamp(uv, 0.0, 1.0)).rgb;
  return dot(c, vec3(0.299, 0.587, 0.114));
}

vec3 elevationPalette(float t) {
  vec3 a = vec3(0.15, 0.35, 0.85);
  vec3 b = vec3(0.10, 0.82, 0.65);
  vec3 c = vec3(0.98, 0.80, 0.20);
  vec3 d = vec3(0.95, 0.25, 0.35);
  if (t < 0.33) return mix(a, b, t / 0.33);
  if (t < 0.66) return mix(b, c, (t - 0.33) / 0.33);
  return mix(c, d, (t - 0.66) / 0.34);
}

void main() {
  vec4 orig = texture(u_image, v_uv);
  vec2 px = u_smooth / u_resolution;

  float lum = sampleLum(v_uv);
  if (u_smooth > 0.05) {
    lum = (
      sampleLum(v_uv) * 4.0 +
      sampleLum(v_uv + vec2(px.x, 0.0)) +
      sampleLum(v_uv - vec2(px.x, 0.0)) +
      sampleLum(v_uv + vec2(0.0, px.y)) +
      sampleLum(v_uv - vec2(0.0, px.y)) +
      sampleLum(v_uv + vec2(px.x, px.y)) * 0.5 +
      sampleLum(v_uv + vec2(-px.x, px.y)) * 0.5 +
      sampleLum(v_uv + vec2(px.x, -px.y)) * 0.5 +
      sampleLum(v_uv + vec2(-px.x, -px.y)) * 0.5
    ) / 10.0;
  }

  float scaled = lum * u_levels;
  float distToLine = abs(fract(scaled - 0.5) - 0.5);
  float fw = max(fwidth(scaled), 0.0001);
  float line = 1.0 - smoothstep(0.0, fw * u_lineWidth, distToLine);

  vec3 fg = u_lineColor;
  vec3 bg = u_bgColor;
  if (u_colorMode > 0.5 && u_colorMode < 1.5) {
    fg = elevationPalette(lum);
  } else if (u_colorMode >= 1.5) {
    fg = orig.rgb;
    bg = orig.rgb * 0.12;
  }

  vec3 outRgb = mix(bg, fg, line);
  float maskVal = (u_hasMask == 1) ? texture(u_mask, v_uv).r : 1.0;
  fragColor = vec4(mix(orig.rgb, outRgb, u_mix * maskVal), orig.a);
}
`;

export const contourEffect: Effect<ContourParams> = {
  id: 'contour',
  name: 'Contour',
  category: 'distort',
  params: CONTOUR_SCHEMA,
  defaults: CONTOUR_DEFAULTS,
  presets: CONTOUR_PRESETS,

  render(ctx: EffectContext<ContourParams>): void {
    const { params } = ctx;
    const colorModeIdx =
      params.colorMode === 'mono' ? 0 : params.colorMode === 'elevation' ? 1 : 2;

    runFragmentShader({
      source: ctx.source,
      fragmentSource: CONTOUR_FRAG,
      out: ctx.out,
      mask: ctx.mask,
      scope: ctx.scope,
      uniforms: {
        u_levels: params.levels,
        u_lineWidth: params.lineWidth,
        u_smooth: params.smoothness,
        u_colorMode: colorModeIdx,
        u_lineColor: hexToRgb01(params.lineColor),
        u_bgColor: hexToRgb01(params.bgColor),
        u_mix: params.mix / 100,
      },
    });
  },
};
