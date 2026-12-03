import type { Effect, EffectContext, EffectPreset, ParamSchema } from '../core/types';
import { type GlUniformValue, hexToRgb01, runFragmentShader } from '../core/webgl2';

export type RisographScreenType = 'grain' | 'halftone' | 'stochastic';
export type RisographSeparation = 'tonal' | 'chroma' | 'splitRgb';

export interface RisographParams extends Record<string, unknown> {
  ink1: string;
  ink2: string;
  useInk3: boolean;
  ink3: string;
  paperColor: string;
  separation: RisographSeparation;
  screenType: RisographScreenType;
  screenScale: number;
  misregX: number;
  misregY: number;
  grain: number;
  contrast: number;
  inkBalance: number;
  inkDensity: number;
  paperTexture: number;
}

export const RISOGRAPH_DEFAULTS: RisographParams = {
  ink1: '#ff48b0',
  ink2: '#0078bf',
  useInk3: false,
  ink3: '#ffb511',
  paperColor: '#f4f4f0',
  separation: 'tonal',
  screenType: 'grain',
  screenScale: 3,
  misregX: 5,
  misregY: -3,
  grain: 35,
  contrast: 120,
  inkBalance: 50,
  inkDensity: 95,
  paperTexture: 30,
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
  useInk3: {
    type: 'toggle',
    group: 'Spot Inks',
    label: '3rd Ink Drum',
  },
  ink3: {
    type: 'color',
    group: 'Spot Inks',
    label: 'Plate 3 Ink (Accent)',
    visibleWhen: (p) => Boolean(p.useInk3),
    swatches: [
      { value: '#ffb511', label: 'SUNFLOWER' },
      { value: '#ff48b0', label: 'FLUORO PINK' },
      { value: '#00a95c', label: 'GREEN' },
      { value: '#0078bf', label: 'BLUE' },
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
  separation: {
    type: 'segmented',
    group: 'Screen & Separation',
    label: 'Color Separation',
    options: [
      { value: 'tonal', label: 'Tonal' },
      { value: 'chroma', label: 'Chroma' },
      { value: 'splitRgb', label: 'Split RGB' },
    ],
  },
  screenType: {
    type: 'segmented',
    group: 'Screen & Separation',
    label: 'Screen Type',
    options: [
      { value: 'grain', label: 'Grain' },
      { value: 'halftone', label: 'Halftone' },
      { value: 'stochastic', label: 'Stochastic' },
    ],
  },
  screenScale: {
    type: 'slider',
    group: 'Screen & Separation',
    label: 'Screen Scale',
    min: 1,
    max: 8,
    step: 0.5,
    unit: 'px',
    visibleWhen: (p) => p.screenType !== 'grain',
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
  inkDensity: {
    type: 'slider',
    group: 'Press Registration',
    label: 'Ink Density',
    min: 50,
    max: 120,
    step: 5,
    unit: '%',
  },
  paperTexture: {
    type: 'slider',
    group: 'Press Registration',
    label: 'Paper Fiber Texture',
    min: 0,
    max: 100,
    step: 5,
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
      useInk3: false,
      paperColor: '#f4f4f0',
      separation: 'tonal',
      screenType: 'grain',
      misregX: 5,
      misregY: -3,
      grain: 35,
      contrast: 120,
      inkBalance: 50,
      inkDensity: 95,
      paperTexture: 30,
    },
  },
  {
    id: 'threeDrumZine',
    label: '3-Drum CMY Zine',
    subtitle: 'Pink + Blue + Sunflower',
    params: {
      ink1: '#ff48b0',
      ink2: '#0078bf',
      useInk3: true,
      ink3: '#ffb511',
      paperColor: '#f4f4f0',
      separation: 'chroma',
      screenType: 'stochastic',
      screenScale: 2.5,
      misregX: 6,
      misregY: -4,
      grain: 28,
      contrast: 125,
      inkBalance: 50,
      inkDensity: 95,
      paperTexture: 35,
    },
  },
  {
    id: 'halftoneRisograph',
    label: 'Halftone Risograph',
    subtitle: 'Angled dot screen drums',
    params: {
      ink1: '#ff6c2f',
      ink2: '#0078bf',
      useInk3: false,
      paperColor: '#ffffff',
      separation: 'tonal',
      screenType: 'halftone',
      screenScale: 4,
      misregX: 4,
      misregY: 3,
      grain: 20,
      contrast: 125,
      inkBalance: 52,
      inkDensity: 100,
      paperTexture: 25,
    },
  },
  {
    id: 'redBlack',
    label: 'Red + Black Zine',
    subtitle: 'Punk print contrast',
    params: {
      ink1: '#f15060',
      ink2: '#18181b',
      useInk3: false,
      paperColor: '#dcdcdc',
      separation: 'tonal',
      screenType: 'grain',
      misregX: -4,
      misregY: 4,
      grain: 45,
      contrast: 130,
      inkBalance: 55,
      inkDensity: 100,
      paperTexture: 40,
    },
  },
  {
    id: 'tealSunflower',
    label: 'Teal + Sunflower',
    subtitle: 'Botanical overprint',
    params: {
      ink1: '#ffb511',
      ink2: '#00838a',
      useInk3: false,
      paperColor: '#fef3c7',
      separation: 'chroma',
      screenType: 'stochastic',
      screenScale: 2,
      misregX: 6,
      misregY: 2,
      grain: 30,
      contrast: 115,
      inkBalance: 48,
      inkDensity: 90,
      paperTexture: 35,
    },
  },
  {
    id: 'greenOrange',
    label: 'Green + Orange',
    subtitle: 'Vibrant poster drum',
    params: {
      ink1: '#ff6c2f',
      ink2: '#00a95c',
      useInk3: true,
      ink3: '#0078bf',
      paperColor: '#ffffff',
      separation: 'splitRgb',
      screenType: 'halftone',
      screenScale: 3.5,
      misregX: -6,
      misregY: -2,
      grain: 32,
      contrast: 120,
      inkBalance: 52,
      inkDensity: 95,
      paperTexture: 25,
    },
  },
];

const SCREEN_TYPE_INDEX: Record<RisographScreenType, number> = {
  grain: 0,
  halftone: 1,
  stochastic: 2,
};

const SEPARATION_INDEX: Record<RisographSeparation, number> = {
  tonal: 0,
  chroma: 1,
  splitRgb: 2,
};

export interface RisographUniforms extends Record<string, GlUniformValue> {
  u_ink1: [number, number, number];
  u_ink2: [number, number, number];
  u_ink3: [number, number, number];
  u_useInk3: number;
  u_paper: [number, number, number];
  u_misreg: [number, number];
  u_grain: number;
  u_contrast: number;
  u_balance: number;
  u_screenType: number;
  u_screenScale: number;
  u_separation: number;
  u_inkDensity: number;
  u_paperTexture: number;
  u_seed: number;
}

export function buildRisographUniforms(
  params: RisographParams,
  seed = 0,
): RisographUniforms {
  return {
    u_ink1: hexToRgb01(params.ink1),
    u_ink2: hexToRgb01(params.ink2),
    u_ink3: hexToRgb01(params.ink3),
    u_useInk3: params.useInk3 ? 1 : 0,
    u_paper: hexToRgb01(params.paperColor),
    u_misreg: [params.misregX, params.misregY],
    u_grain: params.grain / 100,
    u_contrast: params.contrast / 100,
    u_balance: params.inkBalance / 100,
    u_screenType: SCREEN_TYPE_INDEX[params.screenType] ?? 0,
    u_screenScale: params.screenScale,
    u_separation: SEPARATION_INDEX[params.separation] ?? 0,
    u_inkDensity: params.inkDensity / 100,
    u_paperTexture: params.paperTexture / 100,
    u_seed: seed,
  };
}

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
uniform vec3 u_ink3;
uniform float u_useInk3;
uniform vec3 u_paper;
uniform vec2 u_misreg;
uniform float u_grain;
uniform float u_contrast;
uniform float u_balance;
uniform float u_screenType;
uniform float u_screenScale;
uniform float u_separation;
uniform float u_inkDensity;
uniform float u_paperTexture;
uniform float u_seed;

float hash12(vec2 p) {
  vec3 p3 = fract(vec3(p.xyx) * 0.1031 + u_seed * 0.019);
  p3 += dot(p3, p3.yzx + 33.33);
  return fract((p3.x + p3.y) * p3.z);
}

float applyContrast(float v) {
  return clamp((v - 0.5) * u_contrast + 0.5, 0.0, 1.0);
}

float getLum(vec3 c) {
  return dot(c, vec3(0.299, 0.587, 0.114));
}

float applyScreen(float plate, vec2 px, float angleDeg, vec2 seedOffset) {
  if (u_screenType < 0.5) {
    // 0: Classic stencil ink grain
    float n = hash12(px + seedOffset);
    return clamp(plate + (n - 0.5) * u_grain * 0.42, 0.0, 1.0);
  }
  if (u_screenType < 1.5) {
    // 1: Halftone rotated dot screens (15 / 75 / 45 deg per drum)
    float rad = radians(angleDeg);
    float c = cos(rad);
    float s = sin(rad);
    vec2 rpx = mat2(c, -s, s, c) * px;
    float cellSize = max(u_screenScale * 2.0, 2.0);
    vec2 cellId = floor(rpx / cellSize);
    vec2 cellUv = fract(rpx / cellSize) - 0.5;
    float dist = length(cellUv) * 1.41421356;
    float jitter = (hash12(cellId + seedOffset) - 0.5) * u_grain * 0.25;
    float radius = pow(max(clamp(plate, 0.0, 1.0), 0.0001), 0.5);
    return smoothstep(radius + 0.12, radius - 0.12, dist - jitter);
  }
  // 2: Stochastic crisp stipple
  float stepPx = max(u_screenScale * 0.5, 1.0);
  vec2 spx = floor(px / stepPx);
  float n = hash12(spx + seedOffset);
  float jitter = (hash12(px + seedOffset * 1.7) - 0.5) * u_grain * 0.25;
  float threshold = clamp(plate + jitter, 0.0, 1.0);
  return smoothstep(n - 0.08, n + 0.08, threshold);
}

void main() {
  vec4 orig = texture(u_image, v_uv);
  vec2 uv1 = v_uv;
  vec2 uv2 = clamp(v_uv + u_misreg / u_resolution, 0.0, 1.0);
  vec2 misreg3 = vec2(-u_misreg.y, u_misreg.x * 0.7);
  vec2 uv3 = clamp(v_uv + misreg3 / u_resolution, 0.0, 1.0);

  vec3 s1 = texture(u_image, uv1).rgb;
  vec3 s2 = texture(u_image, uv2).rgb;
  vec3 s3 = texture(u_image, uv3).rgb;

  float plate1 = 0.0;
  float plate2 = 0.0;
  float plate3 = 0.0;

  if (u_separation < 0.5) {
    // 0: Tonal separation
    float lum1 = applyContrast(getLum(s1));
    float lum2 = applyContrast(getLum(s2));
    float lum3 = applyContrast(getLum(s3));

    float sat1 = max(s1.r, max(s1.g, s1.b)) - min(s1.r, min(s1.g, s1.b));
    float sat3 = max(s3.r, max(s3.g, s3.b)) - min(s3.r, min(s3.g, s3.b));

    plate1 = clamp((1.0 - lum1) * (0.7 + sat1 * 0.65) * (1.25 - u_balance * 0.5), 0.0, 1.0);
    plate2 = clamp(smoothstep(u_balance + 0.25, 0.05, lum2), 0.0, 1.0);
    plate3 = clamp(smoothstep(0.88, 0.25, lum3) * (0.45 + sat3 * 0.85) * (1.0 - plate2 * 0.45), 0.0, 1.0);
  } else if (u_separation < 1.5) {
    // 1: Chroma separation (warm vs cool hues)
    float lum1 = applyContrast(getLum(s1));
    float lum2 = applyContrast(getLum(s2));
    float lum3 = applyContrast(getLum(s3));

    float sat1 = max(s1.r, max(s1.g, s1.b)) - min(s1.r, min(s1.g, s1.b));
    float sat2 = max(s2.r, max(s2.g, s2.b)) - min(s2.r, min(s2.g, s2.b));

    float warm1 = clamp((s1.r - s1.b) * 0.75 + 0.5, 0.0, 1.0);
    float cool2 = clamp((s2.b - s2.r) * 0.75 + 0.5, 0.0, 1.0);
    float midHue3 = clamp(s3.g - 0.5 * abs(s3.r - s3.b) + 0.5, 0.0, 1.0);

    plate1 = clamp((1.0 - lum1) * mix(1.0 - u_balance * 0.4, warm1 * 1.35, clamp(sat1 * 2.2, 0.0, 1.0)) * (1.2 - u_balance * 0.4), 0.0, 1.0);
    plate2 = clamp((1.0 - lum2) * mix(u_balance * 0.9, cool2 * 1.35, clamp(sat2 * 2.2, 0.0, 1.0)) * (0.7 + u_balance * 0.6), 0.0, 1.0);
    plate3 = clamp((1.0 - lum3) * midHue3 * 0.85, 0.0, 1.0);
  } else {
    // 2: Split RGB separation
    float r1 = applyContrast(s1.r);
    float g2 = applyContrast(s2.g);
    float b3 = applyContrast(s3.b);

    plate1 = clamp((1.0 - r1) * (1.25 - u_balance * 0.5), 0.0, 1.0);
    plate2 = clamp((1.0 - g2) * (0.75 + u_balance * 0.5), 0.0, 1.0);
    plate3 = clamp((1.0 - b3) * 0.9, 0.0, 1.0);
  }

  vec2 px = floor(v_uv * u_resolution);
  plate1 = applyScreen(plate1, px, 15.0, vec2(0.0, 0.0));
  plate2 = applyScreen(plate2, px, 75.0, vec2(37.0, 17.0));
  plate3 = applyScreen(plate3, px, 45.0, vec2(91.0, 61.0));

  // Tactile uncoated paper fiber weave
  float fiberX = sin(px.x * 0.45 + hash12(vec2(floor(px.y * 0.5), 11.0)) * 3.14159);
  float fiberY = sin(px.y * 0.45 + hash12(vec2(floor(px.x * 0.5), 29.0)) * 3.14159);
  float micro = hash12(px + vec2(71.0, 53.0)) - 0.5;
  float paperWeave = ((fiberX * 0.25 + fiberY * 0.25) * 0.03 + micro * 0.07) * u_paperTexture;
  vec3 paper = clamp(u_paper + vec3(paperWeave), 0.0, 1.0);

  // Overprint multiply over paper stock
  float density = clamp(u_inkDensity, 0.0, 1.3);
  vec3 afterInk1 = paper * mix(vec3(1.0), u_ink1, clamp(plate1 * 0.92 * density, 0.0, 1.0));
  vec3 afterBoth = afterInk1 * mix(vec3(1.0), u_ink2, clamp(plate2 * 0.95 * density, 0.0, 1.0));
  vec3 finalRiso = afterBoth;
  if (u_useInk3 > 0.5) {
    finalRiso = afterBoth * mix(vec3(1.0), u_ink3, clamp(plate3 * 0.90 * density, 0.0, 1.0));
  }

  float maskVal = (u_hasMask == 1) ? texture(u_mask, v_uv).r : 1.0;
  fragColor = vec4(mix(orig.rgb, finalRiso, maskVal), orig.a);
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
    runFragmentShader({
      source: ctx.source,
      fragmentSource: RISOGRAPH_FRAG,
      out: ctx.out,
      mask: ctx.mask,
      scope: ctx.scope,
      uniforms: buildRisographUniforms(ctx.params, ctx.rng() * 1000),
    });
  },
};
