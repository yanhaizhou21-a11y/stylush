import type { Effect, EffectContext, EffectPreset, ParamSchema } from '../core/types';
import { type GlUniformValue, hexToRgb01, runFragmentShader } from '../core/webgl2';

export type DuotoneChannelFilter = 'luma' | 'red' | 'green' | 'blue';
export type DuotoneCurveMode = 'linear' | 'smooth' | 'solarize';

export interface DuotoneParams extends Record<string, unknown> {
  shadowColor: string;
  midColor: string;
  highlightColor: string;
  useMidtone: boolean;
  midPosition: number;
  channelFilter: DuotoneChannelFilter;
  curveMode: DuotoneCurveMode;
  gamma: number;
  contrast: number;
  posterize: number;
  dither: number;
  invert: boolean;
  mix: number;
}

export const DUOTONE_DEFAULTS: DuotoneParams = {
  shadowColor: '#1e1b4b',
  midColor: '#0284c7',
  highlightColor: '#fef3c7',
  useMidtone: false,
  midPosition: 50,
  channelFilter: 'luma',
  curveMode: 'smooth',
  gamma: 1,
  contrast: 115,
  posterize: 0,
  dither: 15,
  invert: false,
  mix: 100,
};

export const DUOTONE_SCHEMA: ParamSchema<DuotoneParams> = {
  shadowColor: {
    type: 'color',
    group: 'Gradient Map',
    label: 'Shadow Ink',
    swatches: [
      { value: '#1e1b4b', label: 'INDIGO' },
      { value: '#18181b', label: 'INK' },
      { value: '#7f1d1d', label: 'OXIDE' },
      { value: '#064e3b', label: 'PINE' },
    ],
  },
  useMidtone: {
    type: 'toggle',
    group: 'Gradient Map',
    label: 'Enable 3-Stop Tritone',
  },
  midColor: {
    type: 'color',
    group: 'Gradient Map',
    label: 'Midtone Stop',
    visibleWhen: (p) => Boolean(p.useMidtone),
    swatches: [
      { value: '#0284c7', label: 'CYAN' },
      { value: '#e11d48', label: 'ROSE' },
      { value: '#d97706', label: 'AMBER' },
      { value: '#65a30d', label: 'LIME' },
    ],
  },
  midPosition: {
    type: 'slider',
    group: 'Gradient Map',
    label: 'Midtone Position',
    min: 20,
    max: 80,
    step: 2,
    unit: '%',
    visibleWhen: (p) => Boolean(p.useMidtone),
  },
  highlightColor: {
    type: 'color',
    group: 'Gradient Map',
    label: 'Highlight Paper',
    swatches: [
      { value: '#fef3c7', label: 'CREAM' },
      { value: '#f4f4f0', label: 'WARM' },
      { value: '#ffffff', label: 'WHITE' },
      { value: '#bae6fd', label: 'ICE' },
    ],
  },
  channelFilter: {
    type: 'segmented',
    group: 'Tone',
    label: 'Channel Filter',
    options: [
      { value: 'luma', label: 'Luma' },
      { value: 'red', label: 'Red' },
      { value: 'green', label: 'Green' },
      { value: 'blue', label: 'Blue' },
    ],
  },
  curveMode: {
    type: 'segmented',
    group: 'Tone',
    label: 'Curve Mode',
    options: [
      { value: 'linear', label: 'Linear' },
      { value: 'smooth', label: 'Smooth' },
      { value: 'solarize', label: 'Solarize' },
    ],
  },
  gamma: {
    type: 'slider',
    group: 'Tone',
    label: 'Gamma',
    min: 0.4,
    max: 2.4,
    step: 0.05,
  },
  contrast: {
    type: 'slider',
    group: 'Tone',
    label: 'Contrast',
    min: 50,
    max: 200,
    step: 5,
    unit: '%',
  },
  posterize: {
    type: 'slider',
    group: 'Tone',
    label: 'Posterize Bands (0 = Off)',
    min: 0,
    max: 16,
    step: 1,
  },
  dither: {
    type: 'slider',
    group: 'Tone',
    label: 'Dither',
    min: 0,
    max: 100,
    step: 5,
    unit: '%',
  },
  invert: {
    type: 'toggle',
    group: 'Tone',
    label: 'Invert Tone',
  },
  mix: {
    type: 'slider',
    group: 'Tone',
    label: 'Effect Mix',
    min: 0,
    max: 100,
    step: 1,
    unit: '%',
  },
};

export const DUOTONE_PRESETS: ReadonlyArray<EffectPreset<DuotoneParams>> = [
  {
    id: 'cobaltCream',
    label: 'Cobalt & Cream',
    subtitle: 'Editorial classic',
    params: {
      shadowColor: '#1e1b4b',
      highlightColor: '#fef3c7',
      useMidtone: false,
      channelFilter: 'luma',
      curveMode: 'smooth',
      gamma: 1,
      contrast: 120,
      posterize: 0,
      dither: 15,
      invert: false,
      mix: 100,
    },
  },
  {
    id: 'vermilionNight',
    label: 'Vermilion Night',
    subtitle: 'Tritone poster',
    params: {
      shadowColor: '#18181b',
      midColor: '#e11d48',
      highlightColor: '#f4f4f0',
      useMidtone: true,
      midPosition: 48,
      channelFilter: 'luma',
      curveMode: 'smooth',
      gamma: 1,
      contrast: 125,
      posterize: 0,
      dither: 15,
      invert: false,
      mix: 100,
    },
  },
  {
    id: 'solarizeChrome',
    label: 'Solarize Chrome',
    subtitle: 'Sabattier metallic',
    params: {
      shadowColor: '#18181b',
      midColor: '#64748b',
      highlightColor: '#f4f4f0',
      useMidtone: true,
      midPosition: 50,
      channelFilter: 'luma',
      curveMode: 'solarize',
      gamma: 1,
      contrast: 130,
      posterize: 0,
      dither: 15,
      invert: false,
      mix: 100,
    },
  },
  {
    id: 'acidEditorial',
    label: 'Acid Editorial',
    subtitle: '6-band posterize',
    params: {
      shadowColor: '#064e3b',
      midColor: '#65a30d',
      highlightColor: '#fef3c7',
      useMidtone: true,
      midPosition: 52,
      channelFilter: 'luma',
      curveMode: 'linear',
      gamma: 1,
      contrast: 130,
      posterize: 6,
      dither: 10,
      invert: false,
      mix: 100,
    },
  },
  {
    id: 'redFilterNoir',
    label: 'Red Filter Noir',
    subtitle: 'Dramatic skin & sky',
    params: {
      shadowColor: '#18181b',
      highlightColor: '#f4f4f0',
      useMidtone: false,
      channelFilter: 'red',
      curveMode: 'smooth',
      gamma: 0.9,
      contrast: 135,
      posterize: 0,
      dither: 20,
      invert: false,
      mix: 100,
    },
  },
  {
    id: 'blueprint',
    label: 'Blueprint Cyan',
    subtitle: 'Architectural mono',
    params: {
      shadowColor: '#1e1b4b',
      midColor: '#0284c7',
      highlightColor: '#bae6fd',
      useMidtone: true,
      midPosition: 50,
      channelFilter: 'luma',
      curveMode: 'linear',
      gamma: 1,
      contrast: 115,
      posterize: 0,
      dither: 15,
      invert: false,
      mix: 100,
    },
  },
];

const CHANNEL_FILTER_INDEX: Record<DuotoneChannelFilter, number> = {
  luma: 0,
  red: 1,
  green: 2,
  blue: 3,
};

const CURVE_MODE_INDEX: Record<DuotoneCurveMode, number> = {
  linear: 0,
  smooth: 1,
  solarize: 2,
};

/** Converts DuotoneParams into normalized WebGL2 shader uniforms. */
export function buildDuotoneUniforms(
  params: DuotoneParams,
): Record<string, GlUniformValue> {
  return {
    u_shadow: hexToRgb01(params.shadowColor),
    u_mid: hexToRgb01(params.midColor),
    u_highlight: hexToRgb01(params.highlightColor),
    u_useMid: params.useMidtone ? 1 : 0,
    u_midPos: Math.min(0.8, Math.max(0.2, params.midPosition / 100)),
    u_channelFilter: CHANNEL_FILTER_INDEX[params.channelFilter] ?? 0,
    u_curveMode: CURVE_MODE_INDEX[params.curveMode] ?? 1,
    u_gamma: Math.max(0.1, params.gamma),
    u_contrast: params.contrast / 100,
    u_posterize: params.posterize,
    u_dither: Math.min(1, Math.max(0, params.dither / 100)),
    u_invert: params.invert ? 1 : 0,
    u_mix: params.mix / 100,
  };
}

const DUOTONE_FRAG = `#version 300 es
precision highp float;

in vec2 v_uv;
out vec4 fragColor;

uniform sampler2D u_image;
uniform sampler2D u_mask;
uniform int u_hasMask;

uniform vec3 u_shadow;
uniform vec3 u_mid;
uniform vec3 u_highlight;
uniform float u_useMid;
uniform float u_midPos;
uniform float u_channelFilter;
uniform float u_curveMode;
uniform float u_gamma;
uniform float u_contrast;
uniform float u_posterize;
uniform float u_dither;
uniform float u_invert;
uniform float u_mix;

float ign(vec2 p) {
  vec3 magic = vec3(0.06711056, 0.00583715, 52.9829189);
  return fract(magic.z * fract(dot(p, magic.xy)));
}

void main() {
  vec4 src = texture(u_image, v_uv);

  float lum;
  if (u_channelFilter < 0.5) {
    lum = dot(src.rgb, vec3(0.299, 0.587, 0.114));
  } else if (u_channelFilter < 1.5) {
    lum = src.r;
  } else if (u_channelFilter < 2.5) {
    lum = src.g;
  } else {
    lum = src.b;
  }

  lum = clamp(lum, 0.0, 1.0);
  lum = pow(max(lum, 0.0001), 1.0 / max(0.1, u_gamma));
  lum = clamp((lum - 0.5) * u_contrast + 0.5, 0.0, 1.0);

  if (u_invert > 0.5) {
    lum = 1.0 - lum;
  }

  if (u_curveMode > 0.5 && u_curveMode < 1.5) {
    lum = smoothstep(0.0, 1.0, lum);
  } else if (u_curveMode >= 1.5) {
    lum = 1.0 - abs(lum * 2.0 - 1.0);
  }

  float triDither = ign(gl_FragCoord.xy) - ign(gl_FragCoord.xy + vec2(17.0, 31.0));
  lum = clamp(lum + triDither * (u_dither * 0.04), 0.0, 1.0);

  if (u_posterize >= 2.0) {
    float bands = u_posterize - 1.0;
    lum = floor(lum * bands + 0.5) / bands;
  }

  vec3 mapped;
  if (u_useMid > 0.5) {
    float mp = clamp(u_midPos, 0.2, 0.8);
    mapped = (lum < mp)
      ? mix(u_shadow, u_mid, lum / mp)
      : mix(u_mid, u_highlight, (lum - mp) / (1.0 - mp));
  } else {
    mapped = mix(u_shadow, u_highlight, lum);
  }

  float maskVal = (u_hasMask == 1) ? texture(u_mask, v_uv).r : 1.0;
  fragColor = vec4(mix(src.rgb, mapped, u_mix * maskVal), src.a);
}
`;

export const duotoneEffect: Effect<DuotoneParams> = {
  id: 'duotone',
  name: 'Duotone',
  category: 'color',
  params: DUOTONE_SCHEMA,
  defaults: DUOTONE_DEFAULTS,
  presets: DUOTONE_PRESETS,

  render(ctx: EffectContext<DuotoneParams>): void {
    runFragmentShader({
      source: ctx.source,
      fragmentSource: DUOTONE_FRAG,
      out: ctx.out,
      mask: ctx.mask,
      scope: ctx.scope,
      uniforms: buildDuotoneUniforms(ctx.params),
    });
  },
};
