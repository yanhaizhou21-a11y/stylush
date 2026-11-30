import type { Effect, EffectContext, EffectPreset, ParamSchema } from '../core/types';
import { hexToRgb01, runFragmentShader } from '../core/webgl2';

export interface DuotoneParams extends Record<string, unknown> {
  shadowColor: string;
  midColor: string;
  highlightColor: string;
  useMidtone: boolean;
  contrast: number;
  posterize: number;
  mix: number;
}

export const DUOTONE_DEFAULTS: DuotoneParams = {
  shadowColor: '#1e1b4b',
  midColor: '#0284c7',
  highlightColor: '#fef3c7',
  useMidtone: false,
  contrast: 115,
  posterize: 0,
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
      contrast: 120,
      posterize: 0,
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
      contrast: 125,
      posterize: 0,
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
      contrast: 130,
      posterize: 6,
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
      contrast: 115,
      posterize: 0,
      mix: 100,
    },
  },
];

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
uniform float u_contrast;
uniform float u_posterize;
uniform float u_mix;

void main() {
  vec4 src = texture(u_image, v_uv);
  float lum = dot(src.rgb, vec3(0.299, 0.587, 0.114));
  lum = clamp((lum - 0.5) * u_contrast + 0.5, 0.0, 1.0);

  if (u_posterize >= 2.0) {
    float bands = u_posterize - 1.0;
    lum = floor(lum * bands + 0.5) / bands;
  }

  vec3 mapped;
  if (u_useMid > 0.5) {
    mapped = (lum < 0.5)
      ? mix(u_shadow, u_mid, lum * 2.0)
      : mix(u_mid, u_highlight, (lum - 0.5) * 2.0);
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
    const { params } = ctx;
    runFragmentShader({
      source: ctx.source,
      fragmentSource: DUOTONE_FRAG,
      out: ctx.out,
      mask: ctx.mask,
      scope: ctx.scope,
      uniforms: {
        u_shadow: hexToRgb01(params.shadowColor),
        u_mid: hexToRgb01(params.midColor),
        u_highlight: hexToRgb01(params.highlightColor),
        u_useMid: params.useMidtone ? 1 : 0,
        u_contrast: params.contrast / 100,
        u_posterize: params.posterize,
        u_mix: params.mix / 100,
      },
    });
  },
};
