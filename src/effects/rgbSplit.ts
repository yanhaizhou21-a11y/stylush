import type { Effect, EffectContext, EffectPreset, ParamSchema } from '../core/types';
import { runFragmentShader } from '../core/webgl2';

export interface RgbSplitParams extends Record<string, unknown> {
  mode: 'linear' | 'radial' | 'prism';
  amount: number;
  angle: number;
  falloff: number;
  mix: number;
}

export const RGB_SPLIT_DEFAULTS: RgbSplitParams = {
  mode: 'radial',
  amount: 16,
  angle: 0,
  falloff: 65,
  mix: 100,
};

export const RGB_SPLIT_SCHEMA: ParamSchema<RgbSplitParams> = {
  mode: {
    type: 'segmented',
    group: 'Aberration',
    label: 'Dispersion Mode',
    options: [
      { value: 'radial', label: 'Radial' },
      { value: 'linear', label: 'Linear' },
      { value: 'prism', label: 'Prism' },
    ],
  },
  amount: {
    type: 'slider',
    group: 'Aberration',
    label: 'Channel Offset',
    min: 0,
    max: 60,
    step: 1,
    unit: 'px',
  },
  angle: {
    type: 'slider',
    group: 'Aberration',
    label: 'Shift Angle',
    min: 0,
    max: 360,
    step: 5,
    unit: '°',
    visibleWhen: (p) => p.mode !== 'radial',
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
  mix: {
    type: 'slider',
    group: 'Aberration',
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
    params: { mode: 'radial', amount: 18, falloff: 70, mix: 100 },
  },
  {
    id: 'glitchShift',
    label: 'Horizontal Glitch',
    subtitle: 'Crisp RGB tear',
    params: { mode: 'linear', amount: 24, angle: 0, mix: 100 },
  },
  {
    id: 'prismDispersion',
    label: 'Prism Dispersion',
    subtitle: 'Multi-tap spectral',
    params: { mode: 'prism', amount: 28, angle: 35, mix: 100 },
  },
  {
    id: 'subtlePrint',
    label: 'Subtle Registration',
    subtitle: '3px press drift',
    params: { mode: 'linear', amount: 4, angle: 20, mix: 90 },
  },
];

const RGB_SPLIT_FRAG = `#version 300 es
precision highp float;

in vec2 v_uv;
out vec4 fragColor;

uniform sampler2D u_image;
uniform sampler2D u_mask;
uniform int u_hasMask;
uniform vec2 u_resolution;

uniform float u_mode; // 0=linear, 1=radial, 2=prism
uniform float u_amount;
uniform float u_angleRad;
uniform float u_falloff;
uniform float u_mix;

void main() {
  vec4 orig = texture(u_image, v_uv);
  vec2 pxOffset = u_amount / u_resolution;
  vec2 dir = vec2(cos(u_angleRad), sin(u_angleRad));

  vec2 shiftR = vec2(0.0);
  vec2 shiftG = vec2(0.0);
  vec2 shiftB = vec2(0.0);

  if (u_mode < 0.5) {
    // Linear
    shiftR = dir * pxOffset;
    shiftB = -dir * pxOffset;
  } else if (u_mode < 1.5) {
    // Radial
    vec2 fromCenter = v_uv - 0.5;
    float dist = length(fromCenter) * 2.0;
    float strength = mix(1.0, pow(clamp(dist, 0.0, 1.4), 1.6), u_falloff);
    vec2 radialDir = (dist > 0.0001) ? normalize(fromCenter) : vec2(0.0);
    shiftR = radialDir * pxOffset * strength;
    shiftB = -radialDir * pxOffset * strength;
  } else {
    // Prism 3-way 120 deg dispersion
    float a1 = u_angleRad;
    float a2 = u_angleRad + 2.0943951;
    float a3 = u_angleRad + 4.1887902;
    shiftR = vec2(cos(a1), sin(a1)) * pxOffset;
    shiftG = vec2(cos(a2), sin(a2)) * pxOffset * 0.65;
    shiftB = vec2(cos(a3), sin(a3)) * pxOffset;
  }

  float r = texture(u_image, clamp(v_uv + shiftR, 0.0, 1.0)).r;
  float g = texture(u_image, clamp(v_uv + shiftG, 0.0, 1.0)).g;
  float b = texture(u_image, clamp(v_uv + shiftB, 0.0, 1.0)).b;
  vec3 splitRgb = vec3(r, g, b);

  float maskVal = (u_hasMask == 1) ? texture(u_mask, v_uv).r : 1.0;
  fragColor = vec4(mix(orig.rgb, splitRgb, u_mix * maskVal), orig.a);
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
    const { params } = ctx;
    const modeIdx =
      params.mode === 'linear' ? 0 : params.mode === 'radial' ? 1 : 2;

    runFragmentShader({
      source: ctx.source,
      fragmentSource: RGB_SPLIT_FRAG,
      out: ctx.out,
      mask: ctx.mask,
      scope: ctx.scope,
      uniforms: {
        u_mode: modeIdx,
        u_amount: params.amount,
        u_angleRad: (params.angle * Math.PI) / 180,
        u_falloff: params.falloff / 100,
        u_mix: params.mix / 100,
      },
    });
  },
};
