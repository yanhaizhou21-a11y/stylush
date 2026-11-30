import type { Effect, EffectContext, EffectPreset, ParamSchema } from '../core/types';
import { hexToRgb01, runFragmentShader } from '../core/webgl2';

export interface RisographParams extends Record<string, unknown> {
  ink1: string;
  ink2: string;
  paperColor: string;
  misregX: number;
  misregY: number;
  grain: number;
  contrast: number;
  inkBalance: number;
}

export const RISOGRAPH_DEFAULTS: RisographParams = {
  ink1: '#ff48b0',
  ink2: '#0078bf',
  paperColor: '#f4f4f0',
  misregX: 5,
  misregY: -3,
  grain: 35,
  contrast: 120,
  inkBalance: 50,
};

export const RISOGRAPH_SCHEMA: ParamSchema<RisographParams> = {
  ink1: {
    type: 'color',
    group: 'Spot Inks',
    label: 'Plate 1 Ink (Warm / Mid)',
    swatches: [
      { value: '#ff48b0', label: 'FLUORO PINK' },
      { value: '#ff6c2f', label: 'ORANGE' },
      { value: '#f15060', label: 'BRIGHT RED' },
      { value: '#ffb511', label: 'SUNFLOWER' },
    ],
  },
  ink2: {
    type: 'color',
    group: 'Spot Inks',
    label: 'Plate 2 Ink (Cool / Shadow)',
    swatches: [
      { value: '#0078bf', label: 'BLUE' },
      { value: '#18181b', label: 'BLACK' },
      { value: '#00838a', label: 'TEAL' },
      { value: '#00a95c', label: 'GREEN' },
    ],
  },
  paperColor: {
    type: 'color',
    group: 'Spot Inks',
    label: 'Paper Stock',
    swatches: [
      { value: '#f4f4f0', label: 'WARM' },
      { value: '#ffffff', label: 'WHITE' },
      { value: '#fef3c7', label: 'CREAM' },
      { value: '#dcdcdc', label: 'STONE' },
    ],
  },
  misregX: {
    type: 'slider',
    group: 'Press Registration',
    label: 'Misregistration X',
    min: -24,
    max: 24,
    step: 1,
    unit: 'px',
  },
  misregY: {
    type: 'slider',
    group: 'Press Registration',
    label: 'Misregistration Y',
    min: -24,
    max: 24,
    step: 1,
    unit: 'px',
  },
  grain: {
    type: 'slider',
    group: 'Press Registration',
    label: 'Stencil Ink Grain',
    min: 0,
    max: 100,
    step: 1,
    unit: '%',
  },
  contrast: {
    type: 'slider',
    group: 'Press Registration',
    label: 'Ink Contrast',
    min: 60,
    max: 180,
    step: 5,
    unit: '%',
  },
  inkBalance: {
    type: 'slider',
    group: 'Press Registration',
    label: 'Plate Split Balance',
    min: 10,
    max: 90,
    step: 1,
    unit: '%',
  },
};

export const RISOGRAPH_PRESETS: ReadonlyArray<EffectPreset<RisographParams>> = [
  {
    id: 'pinkBlue',
    label: 'Fluoro Pink + Blue',
    subtitle: 'Classic 2-drum riso',
    params: {
      ink1: '#ff48b0',
      ink2: '#0078bf',
      paperColor: '#f4f4f0',
      misregX: 5,
      misregY: -3,
      grain: 35,
      contrast: 120,
      inkBalance: 50,
    },
  },
  {
    id: 'redBlack',
    label: 'Red + Black Zine',
    subtitle: 'Punk print contrast',
    params: {
      ink1: '#f15060',
      ink2: '#18181b',
      paperColor: '#dcdcdc',
      misregX: -4,
      misregY: 4,
      grain: 45,
      contrast: 130,
      inkBalance: 55,
    },
  },
  {
    id: 'tealSunflower',
    label: 'Teal + Sunflower',
    subtitle: 'Botanical overprint',
    params: {
      ink1: '#ffb511',
      ink2: '#00838a',
      paperColor: '#fef3c7',
      misregX: 6,
      misregY: 2,
      grain: 30,
      contrast: 115,
      inkBalance: 48,
    },
  },
  {
    id: 'greenOrange',
    label: 'Green + Orange',
    subtitle: 'Vibrant poster drum',
    params: {
      ink1: '#ff6c2f',
      ink2: '#00a95c',
      paperColor: '#ffffff',
      misregX: -6,
      misregY: -2,
      grain: 32,
      contrast: 120,
      inkBalance: 52,
    },
  },
];

const RISOGRAPH_FRAG = `#version 300 es
precision highp float;

in vec2 v_uv;
out vec4 fragColor;

uniform sampler2D u_image;
uniform sampler2D u_mask;
uniform int u_hasMask;
uniform vec2 u_resolution;

uniform vec3 u_ink1;
uniform vec3 u_ink2;
uniform vec3 u_paper;
uniform vec2 u_misreg;
uniform float u_grain;
uniform float u_contrast;
uniform float u_balance;
uniform float u_seed;

float hash12(vec2 p) {
  vec3 p3 = fract(vec3(p.xyx) * 0.1031 + u_seed * 0.019);
  p3 += dot(p3, p3.yzx + 33.33);
  return fract((p3.x + p3.y) * p3.z);
}

void main() {
  vec4 orig = texture(u_image, v_uv);
  vec2 uv1 = v_uv;
  vec2 uv2 = clamp(v_uv + u_misreg / u_resolution, 0.0, 1.0);

  vec3 s1 = texture(u_image, uv1).rgb;
  vec3 s2 = texture(u_image, uv2).rgb;

  float lum1 = clamp((dot(s1, vec3(0.299, 0.587, 0.114)) - 0.5) * u_contrast + 0.5, 0.0, 1.0);
  float lum2 = clamp((dot(s2, vec3(0.299, 0.587, 0.114)) - 0.5) * u_contrast + 0.5, 0.0, 1.0);

  // Separate tonal plates: Ink 1 carries mid/warm highlights, Ink 2 carries deep shadows
  float sat1 = max(s1.r, max(s1.g, s1.b)) - min(s1.r, min(s1.g, s1.b));
  float plate1 = clamp((1.0 - lum1) * (0.7 + sat1 * 0.65) * (1.25 - u_balance * 0.5), 0.0, 1.0);
  float plate2 = clamp(smoothstep(u_balance + 0.25, 0.05, lum2), 0.0, 1.0);

  // Stochastic stencil dot grain
  vec2 px = floor(v_uv * u_resolution);
  float n1 = hash12(px);
  float n2 = hash12(px + vec2(37.0, 17.0));
  plate1 = clamp(plate1 + (n1 - 0.5) * u_grain * 0.42, 0.0, 1.0);
  plate2 = clamp(plate2 + (n2 - 0.5) * u_grain * 0.42, 0.0, 1.0);

  // Overprint multiply over paper stock
  vec3 afterInk1 = u_paper * mix(vec3(1.0), u_ink1, plate1 * 0.92);
  vec3 afterBoth = afterInk1 * mix(vec3(1.0), u_ink2, plate2 * 0.95);

  float maskVal = (u_hasMask == 1) ? texture(u_mask, v_uv).r : 1.0;
  fragColor = vec4(mix(orig.rgb, afterBoth, maskVal), orig.a);
}
`;

export const risographEffect: Effect<RisographParams> = {
  id: 'risograph',
  name: 'Risograph',
  category: 'color',
  params: RISOGRAPH_SCHEMA,
  defaults: RISOGRAPH_DEFAULTS,
  presets: RISOGRAPH_PRESETS,

  render(ctx: EffectContext<RisographParams>): void {
    const { params } = ctx;
    runFragmentShader({
      source: ctx.source,
      fragmentSource: RISOGRAPH_FRAG,
      out: ctx.out,
      mask: ctx.mask,
      scope: ctx.scope,
      uniforms: {
        u_ink1: hexToRgb01(params.ink1),
        u_ink2: hexToRgb01(params.ink2),
        u_paper: hexToRgb01(params.paperColor),
        u_misreg: [params.misregX, params.misregY],
        u_grain: params.grain / 100,
        u_contrast: params.contrast / 100,
        u_balance: params.inkBalance / 100,
        u_seed: ctx.rng() * 1000,
      },
    });
  },
};
