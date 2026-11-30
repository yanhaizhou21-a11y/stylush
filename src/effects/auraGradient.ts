import type { Effect, EffectContext, EffectPreset, ParamSchema } from '../core/types';
import { hexToRgb01, runFragmentShader } from '../core/webgl2';

export interface AuraGradientParams extends Record<string, unknown> {
  colorA: string;
  colorB: string;
  colorC: string;
  bgColor: string;
  spread: number;
  warp: number;
  grain: number;
  sourceMix: number;
}

export const AURA_GRADIENT_DEFAULTS: AuraGradientParams = {
  colorA: '#38bdf8',
  colorB: '#f472b6',
  colorC: '#facc15',
  bgColor: '#09090b',
  spread: 0.75,
  warp: 0.8,
  grain: 0.12,
  sourceMix: 0.35,
};

export const AURA_GRADIENT_SCHEMA: ParamSchema<AuraGradientParams> = {
  colorA: {
    type: 'color',
    group: 'Aura Orbs',
    label: 'Primary Orb',
    swatches: [
      { value: '#38bdf8', label: 'SKY' },
      { value: '#a855f7', label: 'VIOLET' },
      { value: '#22c55e', label: 'ACID' },
      { value: '#ef4444', label: 'SIGNAL' },
    ],
  },
  colorB: {
    type: 'color',
    group: 'Aura Orbs',
    label: 'Secondary Orb',
    swatches: [
      { value: '#f472b6', label: 'ROSE' },
      { value: '#f97316', label: 'EMBER' },
      { value: '#06b6d4', label: 'CYAN' },
      { value: '#eab308', label: 'GOLD' },
    ],
  },
  colorC: {
    type: 'color',
    group: 'Aura Orbs',
    label: 'Core Highlight',
    swatches: [
      { value: '#facc15', label: 'SOLAR' },
      { value: '#fafafa', label: 'WHITE' },
      { value: '#60a5fa', label: 'BLUE' },
      { value: '#fb7185', label: 'CORAL' },
    ],
  },
  bgColor: {
    type: 'color',
    group: 'Aura Orbs',
    label: 'Base Ground',
    swatches: [
      { value: '#09090b', label: 'VOID' },
      { value: '#18181b', label: 'CHARCOAL' },
      { value: '#f4f4f0', label: 'PAPER' },
      { value: '#0f172a', label: 'NAVY' },
    ],
  },
  spread: {
    type: 'slider',
    group: 'Field & Texture',
    label: 'Orb Spread',
    min: 0.2,
    max: 1.5,
    step: 0.05,
    format: (v) => v.toFixed(2),
  },
  warp: {
    type: 'slider',
    group: 'Field & Texture',
    label: 'Domain Warp',
    min: 0,
    max: 2,
    step: 0.1,
    format: (v) => v.toFixed(1),
  },
  grain: {
    type: 'slider',
    group: 'Field & Texture',
    label: 'Film Grain',
    min: 0,
    max: 0.4,
    step: 0.02,
    format: (v) => `${Math.round(v * 250)}%`,
  },
  sourceMix: {
    type: 'slider',
    group: 'Field & Texture',
    label: 'Source Blend',
    min: 0,
    max: 1,
    step: 0.05,
    format: (v) => `${Math.round(v * 100)}%`,
  },
};

export const AURA_GRADIENT_PRESETS: ReadonlyArray<EffectPreset<AuraGradientParams>> = [
  {
    id: 'vapor-aura',
    label: 'Vapor Aura',
    subtitle: 'Sky, rose, and solar mesh over dark ground',
    params: {
      colorA: '#38bdf8',
      colorB: '#f472b6',
      colorC: '#facc15',
      bgColor: '#09090b',
      spread: 0.75,
      warp: 0.8,
      grain: 0.12,
      sourceMix: 0.35,
    },
  },
  {
    id: 'acid-mesh',
    label: 'Acid Mesh',
    subtitle: 'High-energy lime and cyan gradient field',
    params: {
      colorA: '#22c55e',
      colorB: '#06b6d4',
      colorC: '#facc15',
      bgColor: '#09090b',
      spread: 0.9,
      warp: 1.2,
      grain: 0.16,
      sourceMix: 0.25,
    },
  },
  {
    id: 'thermal-mist',
    label: 'Thermal Mist',
    subtitle: 'Signal red, ember, and violet glow',
    params: {
      colorA: '#ef4444',
      colorB: '#f97316',
      colorC: '#fafafa',
      bgColor: '#0f172a',
      spread: 0.65,
      warp: 1.4,
      grain: 0.1,
      sourceMix: 0.4,
    },
  },
  {
    id: 'noir-halo',
    label: 'Noir Halo',
    subtitle: 'Subtle monochrome paper & charcoal mist',
    params: {
      colorA: '#a855f7',
      colorB: '#06b6d4',
      colorC: '#fafafa',
      bgColor: '#f4f4f0',
      spread: 0.85,
      warp: 0.5,
      grain: 0.18,
      sourceMix: 0.5,
    },
  },
];

const AURA_FRAG = `#version 300 es
precision highp float;

in vec2 v_uv;
out vec4 fragColor;

uniform sampler2D u_image;
uniform sampler2D u_mask;
uniform int u_hasMask;
uniform vec2 u_resolution;

uniform vec3 u_colorA;
uniform vec3 u_colorB;
uniform vec3 u_colorC;
uniform vec3 u_bgColor;
uniform float u_spread;
uniform float u_warp;
uniform float u_grain;
uniform float u_sourceMix;
uniform vec2 u_seedOffset;

float hash21(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}

void main() {
  vec4 src = texture(u_image, v_uv);

  vec2 aspect = vec2(u_resolution.x / max(1.0, u_resolution.y), 1.0);
  vec2 p = (v_uv - 0.5) * aspect;

  vec2 w = vec2(
    sin(p.y * 4.5 + u_seedOffset.x * 6.283) + cos(p.x * 3.1 - u_seedOffset.y * 6.283),
    cos(p.x * 4.2 + u_seedOffset.y * 6.283) - sin(p.y * 3.7 + u_seedOffset.x * 6.283)
  ) * 0.14 * u_warp;
  vec2 q = p + w;

  vec2 cA = (vec2(cos(u_seedOffset.x * 6.283), sin(u_seedOffset.x * 6.283)) * 0.28) * aspect;
  vec2 cB = (vec2(cos(u_seedOffset.y * 6.283 + 2.1), sin(u_seedOffset.y * 6.283 + 2.1)) * 0.30) * aspect;
  vec2 cC = (vec2(sin((u_seedOffset.x + u_seedOffset.y) * 3.14), cos((u_seedOffset.x - u_seedOffset.y) * 3.14)) * 0.20) * aspect;

  float k = max(0.15, u_spread);
  float wA = exp(-dot(q - cA, q - cA) / (k * k * 0.35));
  float wB = exp(-dot(q - cB, q - cB) / (k * k * 0.35));
  float wC = exp(-dot(q - cC, q - cC) / (k * k * 0.25));

  vec3 col = u_bgColor;
  col = mix(col, u_colorA, clamp(wA, 0.0, 1.0));
  col = mix(col, u_colorB, clamp(wB, 0.0, 1.0));
  col = mix(col, u_colorC, clamp(wC * 0.85, 0.0, 1.0));

  vec3 screened = 1.0 - (1.0 - col) * (1.0 - src.rgb);
  vec3 blended = mix(col, mix(src.rgb, screened, 0.65), u_sourceMix);

  float n = (hash21(v_uv * u_resolution + u_seedOffset * 100.0) - 0.5) * u_grain;
  vec3 finalRgb = clamp(blended + n, 0.0, 1.0);

  fragColor = vec4(finalRgb, src.a);
}
`;

export const auraGradientEffect: Effect<AuraGradientParams> = {
  id: 'auraGradient',
  name: 'Aura Gradient',
  category: 'color',
  params: AURA_GRADIENT_SCHEMA,
  defaults: AURA_GRADIENT_DEFAULTS,
  presets: AURA_GRADIENT_PRESETS,
  render(ctx: EffectContext<AuraGradientParams>): void {
    const p = ctx.params;
    const sx = ctx.rng();
    const sy = ctx.rng();

    runFragmentShader({
      source: ctx.source,
      fragmentSource: AURA_FRAG,
      out: ctx.out,
      mask: ctx.mask,
      scope: ctx.scope,
      uniforms: {
        u_colorA: hexToRgb01(p.colorA),
        u_colorB: hexToRgb01(p.colorB),
        u_colorC: hexToRgb01(p.colorC),
        u_bgColor: hexToRgb01(p.bgColor),
        u_spread: p.spread,
        u_warp: p.warp,
        u_grain: p.grain,
        u_sourceMix: p.sourceMix,
        u_seedOffset: [sx, sy],
      },
    });
  },
};
