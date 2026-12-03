import type { Effect, EffectContext, EffectPreset, ParamSchema } from '../core/types';
import { type GlUniformValue, hexToRgb01, runFragmentShader } from '../core/webgl2';

export type AuraLayout = 'orbs' | 'mesh' | 'halo' | 'beam';
export type AuraBlendMode = 'screen' | 'overlay' | 'softLight' | 'normal' | 'multiply';

export interface AuraGradientParams extends Record<string, unknown> {
  layout: AuraLayout;
  blendMode: AuraBlendMode;
  colorA: string;
  colorB: string;
  colorC: string;
  bgColor: string;
  spread: number;
  warp: number;
  angle: number;
  centerX: number;
  centerY: number;
  vibrance: number;
  softness: number;
  grain: number;
  sourceMix: number;
}

export const AURA_GRADIENT_DEFAULTS: AuraGradientParams = {
  layout: 'orbs',
  blendMode: 'screen',
  colorA: '#38bdf8',
  colorB: '#f472b6',
  colorC: '#facc15',
  bgColor: '#09090b',
  spread: 0.75,
  warp: 0.8,
  angle: 0,
  centerX: 50,
  centerY: 50,
  vibrance: 110,
  softness: 60,
  grain: 0.12,
  sourceMix: 0.35,
};

export const AURA_GRADIENT_SCHEMA: ParamSchema<AuraGradientParams> = {
  layout: {
    type: 'segmented',
    group: 'Layout & Blend',
    label: 'Aura Layout',
    options: [
      { value: 'orbs', label: 'Orbs' },
      { value: 'mesh', label: 'Mesh' },
      { value: 'halo', label: 'Halo' },
      { value: 'beam', label: 'Beam' },
    ],
  },
  blendMode: {
    type: 'select',
    group: 'Layout & Blend',
    label: 'Blend Mode',
    options: [
      { value: 'screen', label: 'Screen' },
      { value: 'overlay', label: 'Overlay' },
      { value: 'softLight', label: 'Soft Light' },
      { value: 'normal', label: 'Normal' },
      { value: 'multiply', label: 'Multiply' },
    ],
  },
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
  angle: {
    type: 'slider',
    group: 'Field & Texture',
    label: 'Field Angle',
    min: 0,
    max: 360,
    step: 5,
    unit: '°',
    format: (v) => `${Math.round(v)}°`,
  },
  centerX: {
    type: 'slider',
    group: 'Field & Texture',
    label: 'Center X',
    min: 15,
    max: 85,
    step: 1,
    unit: '%',
    format: (v) => `${Math.round(v)}%`,
  },
  centerY: {
    type: 'slider',
    group: 'Field & Texture',
    label: 'Center Y',
    min: 15,
    max: 85,
    step: 1,
    unit: '%',
    format: (v) => `${Math.round(v)}%`,
  },
  vibrance: {
    type: 'slider',
    group: 'Field & Texture',
    label: 'Vibrance',
    min: 50,
    max: 180,
    step: 5,
    unit: '%',
    format: (v) => `${Math.round(v)}%`,
  },
  softness: {
    type: 'slider',
    group: 'Field & Texture',
    label: 'Softness',
    min: 20,
    max: 100,
    step: 5,
    unit: '%',
    format: (v) => `${Math.round(v)}%`,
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
      layout: 'orbs',
      blendMode: 'screen',
      colorA: '#38bdf8',
      colorB: '#f472b6',
      colorC: '#facc15',
      bgColor: '#09090b',
      spread: 0.75,
      warp: 0.8,
      angle: 0,
      centerX: 50,
      centerY: 50,
      vibrance: 110,
      softness: 60,
      grain: 0.12,
      sourceMix: 0.35,
    },
  },
  {
    id: 'subject-halo',
    label: 'Subject Halo',
    subtitle: 'Centered violet and sky spotlight ring',
    params: {
      layout: 'halo',
      blendMode: 'softLight',
      colorA: '#a855f7',
      colorB: '#38bdf8',
      colorC: '#fafafa',
      bgColor: '#09090b',
      spread: 0.7,
      warp: 0.4,
      angle: 0,
      centerX: 50,
      centerY: 45,
      vibrance: 120,
      softness: 75,
      grain: 0.08,
      sourceMix: 0.55,
    },
  },
  {
    id: 'prism-beam',
    label: 'Prism Beam',
    subtitle: 'Diagonal spectral light shafts across frame',
    params: {
      layout: 'beam',
      blendMode: 'screen',
      colorA: '#38bdf8',
      colorB: '#f472b6',
      colorC: '#facc15',
      bgColor: '#0f172a',
      spread: 0.85,
      warp: 0.3,
      angle: 35,
      centerX: 45,
      centerY: 50,
      vibrance: 135,
      softness: 45,
      grain: 0.1,
      sourceMix: 0.5,
    },
  },
  {
    id: 'acid-mesh',
    label: 'Acid Mesh',
    subtitle: 'High-energy lime and cyan gradient field',
    params: {
      layout: 'mesh',
      blendMode: 'overlay',
      colorA: '#22c55e',
      colorB: '#06b6d4',
      colorC: '#facc15',
      bgColor: '#09090b',
      spread: 0.9,
      warp: 1.2,
      angle: 15,
      centerX: 50,
      centerY: 50,
      vibrance: 140,
      softness: 65,
      grain: 0.16,
      sourceMix: 0.25,
    },
  },
  {
    id: 'thermal-mist',
    label: 'Thermal Mist',
    subtitle: 'Signal red, ember, and white glow',
    params: {
      layout: 'orbs',
      blendMode: 'screen',
      colorA: '#ef4444',
      colorB: '#f97316',
      colorC: '#fafafa',
      bgColor: '#0f172a',
      spread: 0.65,
      warp: 1.4,
      angle: 330,
      centerX: 55,
      centerY: 45,
      vibrance: 125,
      softness: 70,
      grain: 0.1,
      sourceMix: 0.4,
    },
  },
  {
    id: 'noir-halo',
    label: 'Noir Halo',
    subtitle: 'Subtle monochrome paper & charcoal mist',
    params: {
      layout: 'halo',
      blendMode: 'multiply',
      colorA: '#a855f7',
      colorB: '#06b6d4',
      colorC: '#fafafa',
      bgColor: '#f4f4f0',
      spread: 0.85,
      warp: 0.5,
      angle: 0,
      centerX: 50,
      centerY: 50,
      vibrance: 85,
      softness: 80,
      grain: 0.18,
      sourceMix: 0.5,
    },
  },
];

const LAYOUT_INDEX: Record<AuraLayout, number> = {
  orbs: 0,
  mesh: 1,
  halo: 2,
  beam: 3,
};

const BLEND_MODE_INDEX: Record<AuraBlendMode, number> = {
  screen: 0,
  overlay: 1,
  softLight: 2,
  normal: 3,
  multiply: 4,
};

export function buildAuraUniforms(
  params: AuraGradientParams,
  seedOffset: [number, number] = [0, 0],
): Record<string, GlUniformValue> {
  return {
    u_layout: LAYOUT_INDEX[params.layout] ?? 0,
    u_blendMode: BLEND_MODE_INDEX[params.blendMode] ?? 0,
    u_colorA: hexToRgb01(params.colorA),
    u_colorB: hexToRgb01(params.colorB),
    u_colorC: hexToRgb01(params.colorC),
    u_bgColor: hexToRgb01(params.bgColor),
    u_spread: params.spread,
    u_warp: params.warp,
    u_angleRad: (params.angle * Math.PI) / 180,
    u_centerX: params.centerX / 100,
    u_centerY: params.centerY / 100,
    u_vibrance: params.vibrance / 100,
    u_softness: params.softness / 100,
    u_grain: params.grain,
    u_sourceMix: params.sourceMix,
    u_seedOffset: seedOffset,
  };
}

const AURA_FRAG = `#version 300 es
precision highp float;

in vec2 v_uv;
out vec4 fragColor;

uniform sampler2D u_image;
uniform sampler2D u_mask;
uniform int u_hasMask;
uniform vec2 u_resolution;

uniform float u_layout;
uniform float u_blendMode;
uniform vec3 u_colorA;
uniform vec3 u_colorB;
uniform vec3 u_colorC;
uniform vec3 u_bgColor;
uniform float u_spread;
uniform float u_warp;
uniform float u_angleRad;
uniform float u_centerX;
uniform float u_centerY;
uniform float u_vibrance;
uniform float u_softness;
uniform float u_grain;
uniform float u_sourceMix;
uniform vec2 u_seedOffset;

float hash21(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}

vec3 applyBlend(vec3 base, vec3 blend, int mode) {
  if (mode == 0) {
    // screen
    return 1.0 - (1.0 - base) * (1.0 - blend);
  }
  if (mode == 1) {
    // overlay
    return mix(
      2.0 * base * blend,
      1.0 - 2.0 * (1.0 - base) * (1.0 - blend),
      step(0.5, base)
    );
  }
  if (mode == 2) {
    // softLight (Pegtop)
    return (1.0 - 2.0 * blend) * base * base + 2.0 * blend * base;
  }
  if (mode == 3) {
    // normal
    return base;
  }
  // 4: multiply
  return base * blend;
}

void main() {
  vec4 src = texture(u_image, v_uv);

  vec2 aspect = vec2(u_resolution.x / max(1.0, u_resolution.y), 1.0);
  vec2 center = vec2(u_centerX, u_centerY);
  vec2 p = (v_uv - center) * aspect;

  float ca = cos(u_angleRad);
  float sa = sin(u_angleRad);
  vec2 pr = vec2(p.x * ca - p.y * sa, p.x * sa + p.y * ca);

  vec2 w = vec2(
    sin(pr.y * 4.5 + u_seedOffset.x * 6.283) + cos(pr.x * 3.1 - u_seedOffset.y * 6.283),
    cos(pr.x * 4.2 + u_seedOffset.y * 6.283) - sin(pr.y * 3.7 + u_seedOffset.x * 6.283)
  ) * 0.14 * u_warp;
  vec2 q = pr + w;

  float soft = max(0.2, u_softness);
  int layoutMode = int(u_layout + 0.5);
  vec3 col = u_bgColor;

  if (layoutMode == 0) {
    // orbs
    vec2 cA = (vec2(cos(u_seedOffset.x * 6.283), sin(u_seedOffset.x * 6.283)) * 0.28) * aspect;
    vec2 cB = (vec2(cos(u_seedOffset.y * 6.283 + 2.1), sin(u_seedOffset.y * 6.283 + 2.1)) * 0.30) * aspect;
    vec2 cC = (vec2(sin((u_seedOffset.x + u_seedOffset.y) * 3.14), cos((u_seedOffset.x - u_seedOffset.y) * 3.14)) * 0.20) * aspect;

    float k = max(0.15, u_spread) * (0.65 + soft * 0.65);
    float wA = exp(-dot(q - cA, q - cA) / (k * k * 0.35));
    float wB = exp(-dot(q - cB, q - cB) / (k * k * 0.35));
    float wC = exp(-dot(q - cC, q - cC) / (k * k * 0.25));

    col = mix(col, u_colorA, clamp(wA, 0.0, 1.0));
    col = mix(col, u_colorB, clamp(wB, 0.0, 1.0));
    col = mix(col, u_colorC, clamp(wC * 0.85, 0.0, 1.0));
  } else if (layoutMode == 1) {
    // mesh: smooth 4-corner fluid mesh
    float spreadInv = 1.0 / max(0.25, u_spread);
    vec2 uvMesh = q * spreadInv * (1.15 - soft * 0.35) + 0.5;
    vec2 f = clamp(uvMesh, 0.0, 1.0);
    vec2 sm = f * f * (3.0 - 2.0 * f);
    vec3 topRow = mix(u_colorA, u_colorB, sm.x);
    vec3 botRow = mix(u_bgColor, u_colorC, sm.x);
    col = mix(topRow, botRow, sm.y);
    float core = exp(-dot(q, q) / max(0.04, u_spread * u_spread * (0.25 + soft * 0.4)));
    col = mix(col, u_colorC, clamp(core * 0.35, 0.0, 1.0));
  } else if (layoutMode == 2) {
    // halo: centered aura ring/spotlight
    float r = length(q);
    float radius = 0.28 * max(0.2, u_spread);
    float falloff = max(0.04, 0.12 + soft * 0.38) * max(0.3, u_spread);
    float coreSpot = exp(-(r * r) / max(0.01, falloff * falloff * 0.45));
    float ringA = exp(-((r - radius * 0.65) * (r - radius * 0.65)) / max(0.01, falloff * falloff * 0.35));
    float ringB = exp(-((r - radius * 1.15) * (r - radius * 1.15)) / max(0.01, falloff * falloff * 0.55));
    col = mix(col, u_colorB, clamp(ringB, 0.0, 1.0));
    col = mix(col, u_colorA, clamp(ringA, 0.0, 1.0));
    col = mix(col, u_colorC, clamp(coreSpot * 0.9, 0.0, 1.0));
  } else {
    // beam: diagonal prism light shafts
    float d = (q.x + q.y) * 0.7071;
    float t = (q.y - q.x) * 0.7071;
    float beamWidth = max(0.04, (0.10 + soft * 0.28) * max(0.25, u_spread));
    float shaftA = exp(-((d + 0.12 * u_spread) * (d + 0.12 * u_spread)) / (beamWidth * beamWidth));
    float shaftB = exp(-((d - 0.14 * u_spread) * (d - 0.14 * u_spread)) / (beamWidth * beamWidth * 1.15));
    float shaftC = exp(-(d * d) / (beamWidth * beamWidth * 0.45));
    float axial = exp(-(t * t) / max(0.08, u_spread * u_spread * (0.4 + soft * 0.8)));
    col = mix(col, u_colorA, clamp(shaftA * axial, 0.0, 1.0));
    col = mix(col, u_colorB, clamp(shaftB * axial, 0.0, 1.0));
    col = mix(col, u_colorC, clamp(shaftC * axial * 0.9, 0.0, 1.0));
  }

  // Vibrance saturation boost around luminance
  float lum = dot(col, vec3(0.2126, 0.7152, 0.0722));
  col = clamp(mix(vec3(lum), col, u_vibrance), 0.0, 1.0);

  int blendMode = int(u_blendMode + 0.5);
  vec3 modeBlended = applyBlend(src.rgb, col, blendMode);
  vec3 blended = mix(col, modeBlended, u_sourceMix);

  float n = (hash21(v_uv * u_resolution + u_seedOffset * 100.0) - 0.5) * u_grain;
  vec3 finalRgb = clamp(blended + n, 0.0, 1.0);

  float maskVal = u_hasMask == 1 ? texture(u_mask, v_uv).r : 1.0;
  fragColor = vec4(mix(src.rgb, finalRgb, maskVal), src.a);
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
    const sx = ctx.rng();
    const sy = ctx.rng();

    runFragmentShader({
      source: ctx.source,
      fragmentSource: AURA_FRAG,
      out: ctx.out,
      mask: ctx.mask,
      scope: ctx.scope,
      uniforms: buildAuraUniforms(ctx.params, [sx, sy]),
    });
  },
};
