import type { Effect, EffectContext, EffectPreset, ParamSchema } from '../core/types';
import { runFragmentShader } from '../core/webgl2';

export interface RgbSplitParams extends Record<string, unknown> {
  mode: 'radial' | 'linear' | 'prism' | 'scanline';
  amount: number;
  samples: number;
  angle: number;
  falloff: number;
  centerX: number;
  centerY: number;
  curvature: number;
  scanlineDensity: number;
  scanlineJitter: number;
  channels: 'rb' | 'rg' | 'gb' | 'cmy';
  gateMode: 'none' | 'edges' | 'highlights';
  gateThreshold: number;
  previewGate: boolean;
  edgeMode: 'clamp' | 'mirror' | 'wrap';
  mix: number;
}

export const RGB_SPLIT_DEFAULTS: RgbSplitParams = {
  mode: 'radial',
  amount: 16,
  samples: 5,
  angle: 0,
  falloff: 65,
  centerX: 50,
  centerY: 50,
  curvature: 0,
  scanlineDensity: 24,
  scanlineJitter: 60,
  channels: 'rb',
  gateMode: 'none',
  gateThreshold: 35,
  previewGate: false,
  edgeMode: 'mirror',
  mix: 100,
};

export const RGB_SPLIT_SCHEMA: ParamSchema<RgbSplitParams> = {
  mode: {
    type: 'select',
    group: 'Aberration',
    label: 'Dispersion Mode',
    options: [
      { value: 'radial', label: 'Radial' },
      { value: 'linear', label: 'Linear' },
      { value: 'prism', label: 'Prism' },
      { value: 'scanline', label: 'Scanline' },
    ],
  },
  amount: {
    type: 'slider',
    group: 'Aberration',
    label: 'Channel Offset',
    min: 0,
    max: 80,
    step: 1,
    unit: 'px',
  },
  samples: {
    type: 'slider',
    group: 'Aberration',
    label: 'Spectral Taps',
    min: 1,
    max: 9,
    step: 2,
  },
  angle: {
    type: 'slider',
    group: 'Aberration',
    label: 'Shift Angle',
    min: 0,
    max: 360,
    step: 5,
    unit: '°',
    visibleWhen: (p) => p.mode === 'linear' || p.mode === 'prism',
  },
  falloff: {
    type: 'slider',
    group: 'Aberration',
    label: 'Edge Falloff',
    min: 0,
    max: 100,
    step: 1,
    unit: '%',
    visibleWhen: (p) => p.mode === 'radial',
  },
  centerX: {
    type: 'slider',
    group: 'Aberration',
    label: 'Focal Center X',
    min: 0,
    max: 100,
    step: 1,
    unit: '%',
    visibleWhen: (p) => p.mode === 'radial',
  },
  centerY: {
    type: 'slider',
    group: 'Aberration',
    label: 'Focal Center Y',
    min: 0,
    max: 100,
    step: 1,
    unit: '%',
    visibleWhen: (p) => p.mode === 'radial',
  },
  curvature: {
    type: 'slider',
    group: 'Aberration',
    label: 'Lens Curvature',
    min: -50,
    max: 50,
    step: 1,
    unit: '%',
    visibleWhen: (p) => p.mode === 'radial',
  },
  scanlineDensity: {
    type: 'slider',
    group: 'Aberration',
    label: 'Scanline Density',
    min: 4,
    max: 80,
    step: 2,
    visibleWhen: (p) => p.mode === 'scanline',
  },
  scanlineJitter: {
    type: 'slider',
    group: 'Aberration',
    label: 'Scanline Jitter',
    min: 0,
    max: 100,
    step: 5,
    unit: '%',
    visibleWhen: (p) => p.mode === 'scanline',
  },
  channels: {
    type: 'segmented',
    group: 'Channels',
    label: 'Channel Pair',
    options: [
      { value: 'rb', label: 'R / B' },
      { value: 'rg', label: 'R / G' },
      { value: 'gb', label: 'G / B' },
      { value: 'cmy', label: 'CMY' },
    ],
  },
  gateMode: {
    type: 'segmented',
    group: 'Gating',
    label: 'Gate Mode',
    options: [
      { value: 'none', label: 'None' },
      { value: 'edges', label: 'Edges' },
      { value: 'highlights', label: 'Highlights' },
    ],
  },
  gateThreshold: {
    type: 'slider',
    group: 'Gating',
    label: 'Gate Threshold',
    min: 0,
    max: 100,
    step: 1,
    unit: '%',
    visibleWhen: (p) => p.gateMode !== 'none',
  },
  previewGate: {
    type: 'toggle',
    group: 'Gating',
    label: 'Preview Gate Mask',
    visibleWhen: (p) => p.gateMode !== 'none',
  },
  edgeMode: {
    type: 'segmented',
    group: 'Output',
    label: 'Edge Sampling',
    options: [
      { value: 'clamp', label: 'Clamp' },
      { value: 'mirror', label: 'Mirror' },
      { value: 'wrap', label: 'Wrap' },
    ],
  },
  mix: {
    type: 'slider',
    group: 'Output',
    label: 'Effect Mix',
    min: 0,
    max: 100,
    step: 1,
    unit: '%',
  },
};

export const RGB_SPLIT_PRESETS: ReadonlyArray<EffectPreset<RgbSplitParams>> = [
  {
    id: 'radialLens',
    label: 'Radial Lens',
    subtitle: 'Optical edge fringe',
    params: {
      mode: 'radial',
      amount: 18,
      samples: 5,
      falloff: 70,
      centerX: 50,
      centerY: 50,
      curvature: 15,
      channels: 'rb',
      gateMode: 'none',
      edgeMode: 'mirror',
      mix: 100,
    },
  },
  {
    id: 'anamorphicEdge',
    label: 'Anamorphic Edge',
    subtitle: 'Highlight-gated flare',
    params: {
      mode: 'linear',
      amount: 26,
      samples: 7,
      angle: 0,
      channels: 'rb',
      gateMode: 'highlights',
      gateThreshold: 55,
      previewGate: false,
      edgeMode: 'mirror',
      mix: 100,
    },
  },
  {
    id: 'prismSpectral',
    label: 'Prism Spectral',
    subtitle: '9-tap 3-way dispersion',
    params: {
      mode: 'prism',
      amount: 30,
      samples: 9,
      angle: 35,
      channels: 'rb',
      gateMode: 'none',
      edgeMode: 'mirror',
      mix: 100,
    },
  },
  {
    id: 'scanlineTear',
    label: 'Scanline Tear',
    subtitle: 'Seeded VHS glitch bands',
    params: {
      mode: 'scanline',
      amount: 28,
      samples: 1,
      scanlineDensity: 32,
      scanlineJitter: 75,
      channels: 'rb',
      gateMode: 'none',
      edgeMode: 'wrap',
      mix: 100,
    },
  },
  {
    id: 'cmyPressDrift',
    label: 'CMY Press Drift',
    subtitle: 'Offset print registration',
    params: {
      mode: 'linear',
      amount: 6,
      samples: 1,
      angle: 20,
      channels: 'cmy',
      gateMode: 'edges',
      gateThreshold: 25,
      previewGate: false,
      edgeMode: 'clamp',
      mix: 90,
    },
  },
  {
    id: 'glitchShift',
    label: 'Glitch Shift',
    subtitle: 'Crisp horizontal split',
    params: {
      mode: 'linear',
      amount: 24,
      samples: 1,
      angle: 0,
      channels: 'rb',
      gateMode: 'none',
      edgeMode: 'wrap',
      mix: 100,
    },
  },
];

export interface SpectralTapWeight {
  t: number;
  r: number;
  g: number;
  b: number;
}

/**
 * Computes normalized per-channel spectral tap weights for a given sample count (1..9).
 * Weights for each channel sum to 1.0 so average brightness is strictly preserved.
 */
export function computeSpectralTapWeights(samples: number): SpectralTapWeight[] {
  const count = Math.max(1, Math.min(9, Math.round(samples)));
  if (count === 1) {
    return [{ t: 0, r: 1, g: 1, b: 1 }];
  }

  const raw: SpectralTapWeight[] = [];
  let sumR = 0;
  let sumG = 0;
  let sumB = 0;

  for (let i = 0; i < count; i++) {
    const t = (i / (count - 1)) * 2 - 1;
    const r = Math.exp(-Math.pow((t - 0.85) / 0.65, 2));
    const g = Math.exp(-Math.pow(t / 0.55, 2));
    const b = Math.exp(-Math.pow((t + 0.85) / 0.65, 2));
    sumR += r;
    sumG += g;
    sumB += b;
    raw.push({ t, r, g, b });
  }

  return raw.map((tap) => ({
    t: tap.t,
    r: tap.r / sumR,
    g: tap.g / sumG,
    b: tap.b / sumB,
  }));
}

export interface RgbSplitUniforms extends Record<string, number> {
  u_mode: number;
  u_amount: number;
  u_samples: number;
  u_angleRad: number;
  u_falloff: number;
  u_centerX: number;
  u_centerY: number;
  u_curvature: number;
  u_scanlineDensity: number;
  u_scanlineJitter: number;
  u_channels: number;
  u_gateMode: number;
  u_gateThreshold: number;
  u_previewGate: number;
  u_edgeMode: number;
  u_mix: number;
  u_seed: number;
}

const MODE_INDEX: Record<RgbSplitParams['mode'], number> = {
  linear: 0,
  radial: 1,
  prism: 2,
  scanline: 3,
};

const CHANNELS_INDEX: Record<RgbSplitParams['channels'], number> = {
  rb: 0,
  rg: 1,
  gb: 2,
  cmy: 3,
};

const GATE_MODE_INDEX: Record<RgbSplitParams['gateMode'], number> = {
  none: 0,
  edges: 1,
  highlights: 2,
};

const EDGE_MODE_INDEX: Record<RgbSplitParams['edgeMode'], number> = {
  clamp: 0,
  mirror: 1,
  wrap: 2,
};

export function buildRgbSplitUniforms(
  params: RgbSplitParams,
  seed = 0,
): RgbSplitUniforms {
  return {
    u_mode: MODE_INDEX[params.mode] ?? 1,
    u_amount: params.amount,
    u_samples: Math.max(1, Math.min(9, Math.round(params.samples))),
    u_angleRad: (params.angle * Math.PI) / 180,
    u_falloff: params.falloff / 100,
    u_centerX: params.centerX / 100,
    u_centerY: params.centerY / 100,
    u_curvature: params.curvature / 100,
    u_scanlineDensity: params.scanlineDensity,
    u_scanlineJitter: params.scanlineJitter / 100,
    u_channels: CHANNELS_INDEX[params.channels] ?? 0,
    u_gateMode: GATE_MODE_INDEX[params.gateMode] ?? 0,
    u_gateThreshold: params.gateThreshold / 100,
    u_previewGate: params.previewGate ? 1 : 0,
    u_edgeMode: EDGE_MODE_INDEX[params.edgeMode] ?? 1,
    u_mix: params.mix / 100,
    u_seed: seed,
  };
}

export const RGB_SPLIT_FRAG = `#version 300 es
precision highp float;

in vec2 v_uv;
out vec4 fragColor;

uniform sampler2D u_image;
uniform sampler2D u_mask;
uniform int u_hasMask;
uniform vec2 u_resolution;

uniform float u_mode; // 0=linear, 1=radial, 2=prism, 3=scanline
uniform float u_amount;
uniform float u_samples;
uniform float u_angleRad;
uniform float u_falloff;
uniform float u_centerX;
uniform float u_centerY;
uniform float u_curvature;
uniform float u_scanlineDensity;
uniform float u_scanlineJitter;
uniform float u_channels; // 0=rb, 1=rg, 2=gb, 3=cmy
uniform float u_gateMode; // 0=none, 1=edges, 2=highlights
uniform float u_gateThreshold;
uniform float u_previewGate;
uniform float u_edgeMode; // 0=clamp, 1=mirror, 2=wrap
uniform float u_mix;
uniform float u_seed;

vec2 applyEdgeMode(vec2 uv) {
  if (u_edgeMode < 0.5) {
    return clamp(uv, 0.0, 1.0);
  } else if (u_edgeMode < 1.5) {
    vec2 m = mod(uv, 2.0);
    return vec2(
      m.x > 1.0 ? 2.0 - m.x : m.x,
      m.y > 1.0 ? 2.0 - m.y : m.y
    );
  } else {
    return fract(uv);
  }
}

vec3 sampleSafe(vec2 uv) {
  return texture(u_image, applyEdgeMode(uv)).rgb;
}

float luma(vec3 c) {
  return dot(c, vec3(0.2126, 0.7152, 0.0722));
}

float computeGate(vec3 origRgb) {
  if (u_gateMode < 0.5) {
    return 1.0;
  } else if (u_gateMode < 1.5) {
    vec2 texel = 1.0 / max(u_resolution, vec2(1.0));
    float l00 = luma(texture(u_image, clamp(v_uv + vec2(-texel.x, -texel.y), 0.0, 1.0)).rgb);
    float l10 = luma(texture(u_image, clamp(v_uv + vec2(0.0, -texel.y), 0.0, 1.0)).rgb);
    float l20 = luma(texture(u_image, clamp(v_uv + vec2(texel.x, -texel.y), 0.0, 1.0)).rgb);
    float l01 = luma(texture(u_image, clamp(v_uv + vec2(-texel.x, 0.0), 0.0, 1.0)).rgb);
    float l21 = luma(texture(u_image, clamp(v_uv + vec2(texel.x, 0.0), 0.0, 1.0)).rgb);
    float l02 = luma(texture(u_image, clamp(v_uv + vec2(-texel.x, texel.y), 0.0, 1.0)).rgb);
    float l12 = luma(texture(u_image, clamp(v_uv + vec2(0.0, texel.y), 0.0, 1.0)).rgb);
    float l22 = luma(texture(u_image, clamp(v_uv + vec2(texel.x, texel.y), 0.0, 1.0)).rgb);
    float gx = -l00 - 2.0 * l01 - l02 + l20 + 2.0 * l21 + l22;
    float gy = -l00 - 2.0 * l10 - l20 + l02 + 2.0 * l12 + l22;
    float edgeMag = clamp(length(vec2(gx, gy)) * 0.5, 0.0, 1.0);
    float lo = u_gateThreshold * 0.6;
    return smoothstep(lo, min(1.0, lo + 0.25), edgeMag);
  } else {
    float lum = luma(origRgb);
    return smoothstep(u_gateThreshold, min(1.0, u_gateThreshold + 0.2), lum);
  }
}

void main() {
  vec4 orig = texture(u_image, v_uv);
  float maskVal = (u_hasMask == 1) ? texture(u_mask, v_uv).r : 1.0;
  float gate = computeGate(orig.rgb);

  if (u_gateMode > 0.5 && u_previewGate > 0.5) {
    vec3 previewCol = mix(orig.rgb * 0.25, vec3(0.15, 0.95, 0.85), gate);
    fragColor = vec4(mix(orig.rgb, previewCol, maskVal), orig.a);
    return;
  }

  vec2 pxOffset = u_amount / max(u_resolution, vec2(1.0));
  vec2 dir = vec2(cos(u_angleRad), sin(u_angleRad));

  vec2 baseOffset = vec2(0.0);
  vec2 shiftR = vec2(0.0);
  vec2 shiftG = vec2(0.0);
  vec2 shiftB = vec2(0.0);

  if (u_mode < 0.5) {
    // Linear
    baseOffset = dir * pxOffset;
  } else if (u_mode < 1.5) {
    // Radial with focal center & curvature
    vec2 center = vec2(u_centerX, u_centerY);
    vec2 fromCenter = v_uv - center;
    vec2 aspectScale = vec2(u_resolution.x / max(1.0, u_resolution.y), 1.0);
    vec2 scaled = fromCenter * aspectScale;
    float dist = length(scaled) * 2.0;
    float falloffStrength = mix(1.0, pow(max(clamp(dist, 0.0, 1.5), 0.0001), 1.6), u_falloff);
    float r2 = dot(scaled, scaled);
    float curvFactor = 1.0 + u_curvature * r2 * 2.0;
    vec2 radialDir = (length(fromCenter) > 0.0001) ? normalize(fromCenter) : vec2(0.0);
    baseOffset = radialDir * pxOffset * falloffStrength * curvFactor;
  } else if (u_mode < 2.5) {
    // Prism 3-way 120 deg dispersion
    float a1 = u_angleRad;
    float a2 = u_angleRad + 2.0943951;
    float a3 = u_angleRad + 4.1887902;
    shiftR = vec2(cos(a1), sin(a1)) * pxOffset;
    shiftG = vec2(cos(a2), sin(a2)) * pxOffset * 0.65;
    shiftB = vec2(cos(a3), sin(a3)) * pxOffset;
    baseOffset = dir * pxOffset;
  } else {
    // Seeded Scanline
    float band = floor(v_uv.y * u_scanlineDensity);
    float hash1 = fract(sin(band * 127.1 + u_seed * 311.7) * 43758.5453123);
    float hash2 = fract(sin(band * 269.5 + u_seed * 183.3) * 24634.6345123);
    float tearGate = step(1.0 - u_scanlineJitter * 0.85, hash1);
    float signedMag = (hash2 * 2.0 - 1.0) * mix(0.25, 1.6, tearGate);
    baseOffset = vec2(signedMag, 0.0) * pxOffset;
  }

  // Channel pairing for non-prism modes (or prism with channel pair remap)
  if (u_mode < 1.5 || u_mode > 2.5) {
    if (u_channels < 0.5) {
      // rb
      shiftR = baseOffset;
      shiftG = vec2(0.0);
      shiftB = -baseOffset;
    } else if (u_channels < 1.5) {
      // rg
      shiftR = baseOffset;
      shiftG = -baseOffset;
      shiftB = vec2(0.0);
    } else if (u_channels < 2.5) {
      // gb
      shiftR = vec2(0.0);
      shiftG = baseOffset;
      shiftB = -baseOffset;
    } else {
      // cmy: 3-plate offset (cyan, magenta, yellow)
      vec2 perp = vec2(-baseOffset.y, baseOffset.x);
      shiftR = baseOffset;
      shiftG = perp * 0.75 - baseOffset * 0.35;
      shiftB = -baseOffset;
    }
  }

  vec3 splitRgb;
  if (u_samples < 1.5) {
    float r = sampleSafe(v_uv + shiftR).r;
    float g = sampleSafe(v_uv + shiftG).g;
    float b = sampleSafe(v_uv + shiftB).b;
    splitRgb = vec3(r, g, b);
  } else {
    vec3 accum = vec3(0.0);
    vec3 weightSum = vec3(0.0);
    for (int i = 0; i < 9; i++) {
      if (float(i) >= u_samples) break;
      float t = (float(i) / max(1.0, u_samples - 1.0)) * 2.0 - 1.0;
      float dR = (t - 0.85) / 0.65;
      float dG = t / 0.55;
      float dB = (t + 0.85) / 0.65;
      float wR = exp(-(dR * dR));
      float wG = exp(-(dG * dG));
      float wB = exp(-(dB * dB));

      vec2 tapUv;
      vec3 w;
      if (u_channels < 0.5) {
        tapUv = v_uv + mix(shiftB, shiftR, t * 0.5 + 0.5);
        w = vec3(wR, wG, wB);
      } else if (u_channels < 1.5) {
        tapUv = v_uv + mix(shiftG, shiftR, t * 0.5 + 0.5);
        w = vec3(wR, wB, wG);
      } else if (u_channels < 2.5) {
        tapUv = v_uv + mix(shiftB, shiftG, t * 0.5 + 0.5);
        w = vec3(wG, wR, wB);
      } else {
        vec2 cmyUv = t >= 0.0
          ? mix(shiftG, shiftR, t)
          : mix(shiftG, shiftB, -t);
        tapUv = v_uv + cmyUv;
        w = vec3(wR, wG, wB);
      }

      accum += sampleSafe(tapUv) * w;
      weightSum += w;
    }
    splitRgb = accum / max(weightSum, vec3(0.0001));
  }

  fragColor = vec4(mix(orig.rgb, splitRgb, u_mix * maskVal * gate), orig.a);
}
`;

export const rgbSplitEffect: Effect<RgbSplitParams> = {
  id: 'rgbSplit',
  name: 'RGB Split',
  category: 'color',
  params: RGB_SPLIT_SCHEMA,
  defaults: RGB_SPLIT_DEFAULTS,
  presets: RGB_SPLIT_PRESETS,

  render(ctx: EffectContext<RgbSplitParams>): void {
    const seed = ctx.rng();
    const uniforms = buildRgbSplitUniforms(ctx.params, seed);

    runFragmentShader({
      source: ctx.source,
      fragmentSource: RGB_SPLIT_FRAG,
      out: ctx.out,
      mask: ctx.mask,
      scope: ctx.scope,
      uniforms,
    });
  },
};
