import type { Effect, EffectContext, EffectPreset, ParamSchema } from '../core/types';
import { runFragmentShader } from '../core/webgl2';

export type GrainStock = 'cotton' | 'laid' | 'newsprint' | 'canvas';

export interface GrainParams extends Record<string, unknown> {
  intensity: number;
  grainSize: number;
  paperStrength: number;
  monochrome: boolean;
  vignette: number;
  warmth: number;
  stock: GrainStock;
  fade: number;
  halation: number;
  shadowGrain: number;
  dust: number;
}

export const GRAIN_DEFAULTS: GrainParams = {
  intensity: 28,
  grainSize: 1.5,
  paperStrength: 35,
  monochrome: true,
  vignette: 22,
  warmth: 8,
  stock: 'cotton',
  fade: 0,
  halation: 0,
  shadowGrain: 50,
  dust: 0,
};

export const GRAIN_SCHEMA: ParamSchema<GrainParams> = {
  intensity: {
    type: 'slider',
    group: 'Film Grain',
    label: 'Grain Intensity',
    min: 0,
    max: 100,
    step: 1,
    unit: '%',
  },
  grainSize: {
    type: 'slider',
    group: 'Film Grain',
    label: 'Grain Clump Size',
    min: 1,
    max: 4,
    step: 0.25,
    format: (v) => `${v.toFixed(2)}×`,
  },
  shadowGrain: {
    type: 'slider',
    group: 'Film Grain',
    label: 'Shadow Grain Weight',
    min: 0,
    max: 100,
    step: 5,
    unit: '%',
  },
  monochrome: {
    type: 'toggle',
    group: 'Film Grain',
    label: 'Monochrome Silver Grain',
  },
  stock: {
    type: 'select',
    group: 'Paper & Tone',
    label: 'Paper Stock',
    options: [
      { value: 'cotton', label: 'Cotton Rag' },
      { value: 'laid', label: 'Laid Ribbed' },
      { value: 'newsprint', label: 'Newsprint Pulp' },
      { value: 'canvas', label: 'Canvas Weave' },
    ],
  },
  paperStrength: {
    type: 'slider',
    group: 'Paper & Tone',
    label: 'Paper Fiber Texture',
    min: 0,
    max: 100,
    step: 1,
    unit: '%',
  },
  fade: {
    type: 'slider',
    group: 'Paper & Tone',
    label: 'Matte Black Fade',
    min: 0,
    max: 40,
    step: 2,
    unit: '%',
  },
  vignette: {
    type: 'slider',
    group: 'Paper & Tone',
    label: 'Edge Vignette',
    min: 0,
    max: 100,
    step: 1,
    unit: '%',
  },
  warmth: {
    type: 'slider',
    group: 'Paper & Tone',
    label: 'Paper Warmth',
    min: -50,
    max: 50,
    step: 1,
  },
  halation: {
    type: 'slider',
    group: 'Analog Artifacts',
    label: '35mm Halation',
    min: 0,
    max: 100,
    step: 5,
    unit: '%',
  },
  dust: {
    type: 'slider',
    group: 'Analog Artifacts',
    label: 'Analog Dust Specks',
    min: 0,
    max: 100,
    step: 5,
    unit: '%',
  },
};

export const GRAIN_PRESETS: ReadonlyArray<EffectPreset<GrainParams>> = [
  {
    id: 'film35mm',
    label: '35mm Film',
    subtitle: 'Natural silver halide',
    params: {
      intensity: 26,
      grainSize: 1.5,
      paperStrength: 20,
      monochrome: true,
      vignette: 25,
      warmth: 6,
      stock: 'cotton',
      fade: 4,
      halation: 10,
      shadowGrain: 50,
      dust: 10,
    },
  },
  {
    id: 'cinestillHalation',
    label: 'CineStill Halation',
    subtitle: 'Tungsten red-orange bloom',
    params: {
      intensity: 32,
      grainSize: 1.5,
      paperStrength: 10,
      monochrome: false,
      vignette: 28,
      warmth: 10,
      stock: 'cotton',
      fade: 8,
      halation: 70,
      shadowGrain: 60,
      dust: 15,
    },
  },
  {
    id: 'heavyCotton',
    label: 'Heavy Cotton',
    subtitle: 'Tactile stock fibers',
    params: {
      intensity: 18,
      grainSize: 1.25,
      paperStrength: 75,
      monochrome: true,
      vignette: 12,
      warmth: 16,
      stock: 'cotton',
      fade: 2,
      halation: 0,
      shadowGrain: 45,
      dust: 5,
    },
  },
  {
    id: 'laidStationery',
    label: 'Laid Stationery',
    subtitle: 'Fine horizontal ribs',
    params: {
      intensity: 14,
      grainSize: 1.25,
      paperStrength: 65,
      monochrome: true,
      vignette: 16,
      warmth: 18,
      stock: 'laid',
      fade: 6,
      halation: 0,
      shadowGrain: 40,
      dust: 5,
    },
  },
  {
    id: 'warmEditorial',
    label: 'Warm Editorial',
    subtitle: 'Soft sepia print',
    params: {
      intensity: 22,
      grainSize: 1.5,
      paperStrength: 45,
      monochrome: false,
      vignette: 32,
      warmth: 24,
      stock: 'newsprint',
      fade: 12,
      halation: 15,
      shadowGrain: 55,
      dust: 20,
    },
  },
  {
    id: 'highIso',
    label: 'High-ISO Push',
    subtitle: 'Coarse 3200 ASA',
    params: {
      intensity: 65,
      grainSize: 2.5,
      paperStrength: 15,
      monochrome: true,
      vignette: 40,
      warmth: -8,
      stock: 'newsprint',
      fade: 10,
      halation: 5,
      shadowGrain: 80,
      dust: 35,
    },
  },
];

const STOCK_INDEX: Record<GrainStock, number> = {
  cotton: 0,
  laid: 1,
  newsprint: 2,
  canvas: 3,
};

export function stockToIndex(stock: GrainStock): number {
  return STOCK_INDEX[stock] ?? 0;
}

export function buildGrainUniforms(
  params: GrainParams,
  seed: number,
): Record<string, number> {
  return {
    u_intensity: params.intensity / 100,
    u_grainSize: params.grainSize,
    u_paper: params.paperStrength / 100,
    u_mono: params.monochrome ? 1 : 0,
    u_vignette: params.vignette / 100,
    u_warmth: params.warmth / 100,
    u_stock: stockToIndex(params.stock),
    u_fade: params.fade / 100,
    u_halation: params.halation / 100,
    u_shadowGrain: params.shadowGrain / 100,
    u_dust: params.dust / 100,
    u_seed: seed,
  };
}

const GRAIN_FRAG = `#version 300 es
precision highp float;

in vec2 v_uv;
out vec4 fragColor;

uniform sampler2D u_image;
uniform sampler2D u_mask;
uniform int u_hasMask;
uniform vec2 u_resolution;

uniform float u_intensity;
uniform float u_grainSize;
uniform float u_paper;
uniform float u_mono;
uniform float u_vignette;
uniform float u_warmth;
uniform float u_stock;
uniform float u_fade;
uniform float u_halation;
uniform float u_shadowGrain;
uniform float u_dust;
uniform float u_seed;

float hash12(vec2 p) {
  vec3 p3 = fract(vec3(p.xyx) * 0.1031 + u_seed * 0.017);
  p3 += dot(p3, p3.yzx + 33.33);
  return fract((p3.x + p3.y) * p3.z);
}

float valueNoise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  float a = hash12(i);
  float b = hash12(i + vec2(1.0, 0.0));
  float c = hash12(i + vec2(0.0, 1.0));
  float d = hash12(i + vec2(1.0, 1.0));
  return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
}

float samplePaperStock(vec2 px, float stock) {
  if (stock < 0.5) {
    // 0: Cotton rag
    float fiberH = valueNoise(px * vec2(0.12, 0.45));
    float fiberV = valueNoise(px * vec2(0.45, 0.12));
    float fine = valueNoise(px * 0.65 + 17.3);
    return (fiberH * 0.4 + fiberV * 0.4 + fine * 0.2) - 0.5;
  } else if (stock < 1.5) {
    // 1: Laid fine horizontal ribbed lines
    float rib = sin(px.y * 1.45 + valueNoise(px * 0.08) * 1.2) * 0.5 + 0.5;
    float chain = smoothstep(0.92, 1.0, sin(px.x * 0.14) * 0.5 + 0.5) * 0.25;
    float micro = valueNoise(px * vec2(0.25, 0.7)) - 0.5;
    return (rib - 0.5) * 0.7 + chain + micro * 0.35;
  } else if (stock < 2.5) {
    // 2: Newsprint coarse speckled pulp
    float pulp = valueNoise(px * 0.22);
    float coarse = valueNoise(px * 0.55 + 41.7);
    float speck = hash12(floor(px * 0.75) + 9.1);
    float fleck = (speck > 0.94) ? -0.35 : (speck < 0.04 ? 0.22 : 0.0);
    return (pulp * 0.55 + coarse * 0.45 - 0.5) * 1.15 + fleck;
  } else {
    // 3: Canvas cross-weave
    float warp = sin(px.x * 0.95) * 0.5 + 0.5;
    float weft = sin(px.y * 0.95) * 0.5 + 0.5;
    float weave = (warp * 0.5 + weft * 0.5) - 0.5;
    float threadNoise = valueNoise(px * 0.35) - 0.5;
    return weave * 0.85 + threadNoise * 0.3;
  }
}

void main() {
  vec4 src = texture(u_image, v_uv);
  vec2 px = v_uv * u_resolution;
  vec2 gp = floor(px / max(1.0, u_grainSize));

  vec3 grain;
  if (u_mono > 0.5) {
    float n = (hash12(gp) + hash12(gp + 19.3) - 1.0);
    grain = vec3(n);
  } else {
    grain = vec3(
      hash12(gp + vec2(1.1, 3.7)) - 0.5,
      hash12(gp + vec2(7.3, 2.9)) - 0.5,
      hash12(gp + vec2(5.7, 9.1)) - 0.5
    ) * 1.6;
  }

  float paperTex = samplePaperStock(px, u_stock) * u_paper * 0.24;

  // Luminance-weighted grain response: midtone-centered at 0.5, shadow-shifted above 0.5
  float lum = dot(src.rgb, vec3(0.299, 0.587, 0.114));
  float midWeight = 1.0 - abs(lum - 0.5) * 0.85;
  float cleanShadowWeight = smoothstep(0.05, 0.55, lum) * (1.0 - smoothstep(0.7, 1.0, lum) * 0.5);
  float heavyShadowWeight = 1.0 - smoothstep(0.1, 0.9, lum) * 0.85;
  float grainWeight = (u_shadowGrain < 0.5)
    ? mix(cleanShadowWeight, midWeight, u_shadowGrain * 2.0)
    : mix(midWeight, heavyShadowWeight, (u_shadowGrain - 0.5) * 2.0);

  vec3 col = src.rgb + grain * (u_intensity * 0.28 * grainWeight) + paperTex;

  // 4-tap 35mm highlight halation bloom above 0.72 luma
  if (u_halation > 0.001) {
    vec2 hOff = (1.0 / max(u_resolution, vec2(1.0))) * 3.5;
    vec3 lumaW = vec3(0.299, 0.587, 0.114);
    float l0 = dot(texture(u_image, clamp(v_uv + vec2(hOff.x, hOff.y), 0.0, 1.0)).rgb, lumaW);
    float l1 = dot(texture(u_image, clamp(v_uv + vec2(-hOff.x, hOff.y), 0.0, 1.0)).rgb, lumaW);
    float l2 = dot(texture(u_image, clamp(v_uv + vec2(hOff.x, -hOff.y), 0.0, 1.0)).rgb, lumaW);
    float l3 = dot(texture(u_image, clamp(v_uv + vec2(-hOff.x, -hOff.y), 0.0, 1.0)).rgb, lumaW);
    float hi = (max(0.0, l0 - 0.72) + max(0.0, l1 - 0.72) + max(0.0, l2 - 0.72) + max(0.0, l3 - 0.72)) * 0.25;
    float halationMask = clamp(hi / 0.28, 0.0, 1.0);
    col += vec3(1.0, 0.28, 0.08) * (halationMask * u_halation * 0.85);
  }

  // Seeded sparse bright/dark analog dust specks
  if (u_dust > 0.001) {
    vec2 dustCell = floor(px * 0.5);
    float dRand = hash12(dustCell + vec2(37.1, 91.7) + u_seed * 0.13);
    float thresh = 1.0 - u_dust * 0.0035;
    if (dRand > thresh) {
      float polarity = hash12(dustCell + vec2(12.3, 45.6));
      float strength = (dRand - thresh) / max(0.0001, 1.0 - thresh);
      float speck = (polarity > 0.45) ? (0.45 * strength) : (-0.4 * strength);
      col += vec3(speck);
    }
  }

  // Matte black lift
  col = col * (1.0 - u_fade) + u_fade;

  // Warmth shift
  col.r += u_warmth * 0.18;
  col.b -= u_warmth * 0.18;

  // Radial vignette
  float dist = length((v_uv - 0.5) * vec2(1.15, 1.0));
  float vig = smoothstep(0.35, 0.95, dist) * u_vignette * 0.65;
  col *= (1.0 - vig);

  col = clamp(col, 0.0, 1.0);
  float maskVal = (u_hasMask == 1) ? texture(u_mask, v_uv).r : 1.0;
  fragColor = vec4(mix(src.rgb, col, maskVal), src.a);
}
`;

export const grainEffect: Effect<GrainParams> = {
  id: 'grain',
  name: 'Grain & Paper',
  category: 'color',
  params: GRAIN_SCHEMA,
  defaults: GRAIN_DEFAULTS,
  presets: GRAIN_PRESETS,

  render(ctx: EffectContext<GrainParams>): void {
    runFragmentShader({
      source: ctx.source,
      fragmentSource: GRAIN_FRAG,
      out: ctx.out,
      mask: ctx.mask,
      scope: ctx.scope,
      uniforms: buildGrainUniforms(ctx.params, ctx.rng() * 1000),
    });
  },
};
