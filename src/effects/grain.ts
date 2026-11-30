import type { Effect, EffectContext, EffectPreset, ParamSchema } from '../core/types';
import { runFragmentShader } from '../core/webgl2';

export interface GrainParams extends Record<string, unknown> {
  intensity: number;
  grainSize: number;
  paperStrength: number;
  monochrome: boolean;
  vignette: number;
  warmth: number;
}

export const GRAIN_DEFAULTS: GrainParams = {
  intensity: 28,
  grainSize: 1.5,
  paperStrength: 35,
  monochrome: true,
  vignette: 22,
  warmth: 8,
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
  monochrome: {
    type: 'toggle',
    group: 'Film Grain',
    label: 'Monochrome Silver Grain',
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
    },
  },
];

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

  // Procedural multi-octave paper fiber texture
  float fiberH = valueNoise(px * vec2(0.12, 0.45));
  float fiberV = valueNoise(px * vec2(0.45, 0.12));
  float paperTex = ((fiberH + fiberV) * 0.5 - 0.5) * u_paper * 0.24;

  // Midtone-weighted grain response (like real film)
  float lum = dot(src.rgb, vec3(0.299, 0.587, 0.114));
  float midWeight = 1.0 - abs(lum - 0.5) * 0.85;

  vec3 col = src.rgb + grain * (u_intensity * 0.28 * midWeight) + paperTex;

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
    const { params } = ctx;
    runFragmentShader({
      source: ctx.source,
      fragmentSource: GRAIN_FRAG,
      out: ctx.out,
      mask: ctx.mask,
      scope: ctx.scope,
      uniforms: {
        u_intensity: params.intensity / 100,
        u_grainSize: params.grainSize,
        u_paper: params.paperStrength / 100,
        u_mono: params.monochrome ? 1 : 0,
        u_vignette: params.vignette / 100,
        u_warmth: params.warmth / 100,
        u_seed: ctx.rng() * 1000,
      },
    });
  },
};
