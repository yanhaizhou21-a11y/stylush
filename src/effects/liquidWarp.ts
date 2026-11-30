import type { Effect, EffectContext, EffectPreset, ParamSchema } from '../core/types';
import { runFragmentShader } from '../core/webgl2';

export interface LiquidWarpParams extends Record<string, unknown> {
  mode: 'liquid' | 'wave' | 'ripple' | 'glass';
  strength: number;
  scale: number;
  angle: number;
  chromatic: number;
  mix: number;
}

export const LIQUID_WARP_DEFAULTS: LiquidWarpParams = {
  mode: 'liquid',
  strength: 38,
  scale: 8,
  angle: 0,
  chromatic: 6,
  mix: 100,
};

export const LIQUID_WARP_SCHEMA: ParamSchema<LiquidWarpParams> = {
  mode: {
    type: 'segmented',
    group: 'Displacement',
    label: 'Warp Mode',
    options: [
      { value: 'liquid', label: 'Liquid' },
      { value: 'glass', label: 'Glass' },
      { value: 'ripple', label: 'Ripple' },
      { value: 'wave', label: 'Wave' },
    ],
  },
  strength: {
    type: 'slider',
    group: 'Displacement',
    label: 'Warp Strength',
    min: 0,
    max: 100,
    step: 1,
    unit: '%',
  },
  scale: {
    type: 'slider',
    group: 'Displacement',
    label: 'Frequency / Rib Count',
    min: 1,
    max: 30,
    step: 0.5,
  },
  angle: {
    type: 'slider',
    group: 'Displacement',
    label: 'Axis Angle',
    min: 0,
    max: 360,
    step: 5,
    unit: '°',
    visibleWhen: (p) => p.mode !== 'ripple',
  },
  chromatic: {
    type: 'slider',
    group: 'Optics',
    label: 'Refraction Dispersion',
    min: 0,
    max: 20,
    step: 1,
    unit: 'px',
  },
  mix: {
    type: 'slider',
    group: 'Optics',
    label: 'Effect Mix',
    min: 0,
    max: 100,
    step: 1,
    unit: '%',
  },
};

export const LIQUID_WARP_PRESETS: ReadonlyArray<EffectPreset<LiquidWarpParams>> = [
  {
    id: 'liquidMelt',
    label: 'Liquid Melt',
    subtitle: 'Organic fBM warp',
    params: { mode: 'liquid', strength: 42, scale: 7, angle: 0, chromatic: 6, mix: 100 },
  },
  {
    id: 'flutedGlass',
    label: 'Fluted Glass',
    subtitle: 'Architectural reed refraction',
    params: { mode: 'glass', strength: 55, scale: 18, angle: 0, chromatic: 10, mix: 100 },
  },
  {
    id: 'waterRipple',
    label: 'Water Ripple',
    subtitle: 'Concentric shockwave',
    params: { mode: 'ripple', strength: 35, scale: 12, chromatic: 5, mix: 100 },
  },
  {
    id: 'sineWave',
    label: 'Sine Wave',
    subtitle: 'Clean ribbon distortion',
    params: { mode: 'wave', strength: 30, scale: 9, angle: 45, chromatic: 3, mix: 100 },
  },
];

const LIQUID_WARP_FRAG = `#version 300 es
precision highp float;

in vec2 v_uv;
out vec4 fragColor;

uniform sampler2D u_image;
uniform sampler2D u_mask;
uniform int u_hasMask;
uniform vec2 u_resolution;

uniform float u_mode; // 0=liquid, 1=wave, 2=ripple, 3=glass
uniform float u_strength;
uniform float u_scale;
uniform float u_angleRad;
uniform float u_chromatic;
uniform float u_mix;
uniform float u_seed;

float hash12(vec2 p) {
  vec3 p3 = fract(vec3(p.xyx) * 0.1031 + u_seed * 0.013);
  p3 += dot(p3, p3.yzx + 33.33);
  return fract((p3.x + p3.y) * p3.z);
}

float noise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(hash12(i), hash12(i + vec2(1.0, 0.0)), f.x),
    mix(hash12(i + vec2(0.0, 1.0)), hash12(i + vec2(1.0, 1.0)), f.x),
    f.y
  );
}

float fbm(vec2 p) {
  float v = 0.0;
  float a = 0.5;
  for (int i = 0; i < 4; i++) {
    v += a * noise(p);
    p = p * 2.03 + vec2(13.1, 7.7);
    a *= 0.5;
  }
  return v;
}

vec2 rotate2d(vec2 p, float a) {
  float c = cos(a);
  float s = sin(a);
  return mat2(c, -s, s, c) * p;
}

void main() {
  vec4 orig = texture(u_image, v_uv);
  int mode = int(u_mode + 0.5);
  vec2 disp = vec2(0.0);
  float amp = u_strength * 0.08;

  if (mode == 0) {
    vec2 p = v_uv * u_scale;
    float nx = fbm(p + vec2(1.7, 9.2)) - 0.5;
    float ny = fbm(p + vec2(8.3, 2.8)) - 0.5;
    disp = vec2(nx, ny) * amp * 1.4;
  } else if (mode == 1) {
    vec2 rp = rotate2d(v_uv - 0.5, u_angleRad);
    float w = sin(rp.y * u_scale * 3.14159);
    disp = rotate2d(vec2(w * amp * 0.5, 0.0), -u_angleRad);
  } else if (mode == 2) {
    vec2 d = v_uv - 0.5;
    float dist = length(d);
    vec2 dir = dist > 0.0001 ? d / dist : vec2(0.0);
    float w = sin(dist * u_scale * 6.28318);
    disp = dir * w * amp * 0.45 * exp(-dist * 1.5);
  } else {
    // Fluted glass ribs
    vec2 rp = rotate2d(v_uv - 0.5, u_angleRad);
    float rib = fract(rp.x * u_scale * 2.0) - 0.5;
    disp = rotate2d(vec2(rib * amp * 0.65, 0.0), -u_angleRad);
  }

  vec2 chrom = (u_chromatic / u_resolution) * (length(disp) * 18.0 + 0.35);
  vec2 uvR = clamp(v_uv + disp + chrom, 0.0, 1.0);
  vec2 uvG = clamp(v_uv + disp, 0.0, 1.0);
  vec2 uvB = clamp(v_uv + disp - chrom, 0.0, 1.0);

  vec3 warped = vec3(
    texture(u_image, uvR).r,
    texture(u_image, uvG).g,
    texture(u_image, uvB).b
  );

  float maskVal = (u_hasMask == 1) ? texture(u_mask, v_uv).r : 1.0;
  fragColor = vec4(mix(orig.rgb, warped, u_mix * maskVal), orig.a);
}
`;

export const liquidWarpEffect: Effect<LiquidWarpParams> = {
  id: 'displacement',
  name: 'Liquid Warp',
  category: 'distort',
  params: LIQUID_WARP_SCHEMA,
  defaults: LIQUID_WARP_DEFAULTS,
  presets: LIQUID_WARP_PRESETS,

  render(ctx: EffectContext<LiquidWarpParams>): void {
    const { params } = ctx;
    const modeIdx =
      params.mode === 'liquid'
        ? 0
        : params.mode === 'wave'
          ? 1
          : params.mode === 'ripple'
            ? 2
            : 3;

    runFragmentShader({
      source: ctx.source,
      fragmentSource: LIQUID_WARP_FRAG,
      out: ctx.out,
      mask: ctx.mask,
      scope: ctx.scope,
      uniforms: {
        u_mode: modeIdx,
        u_strength: params.strength / 100,
        u_scale: params.scale,
        u_angleRad: (params.angle * Math.PI) / 180,
        u_chromatic: params.chromatic,
        u_mix: params.mix / 100,
        u_seed: ctx.rng() * 1000,
      },
    });
  },
};
