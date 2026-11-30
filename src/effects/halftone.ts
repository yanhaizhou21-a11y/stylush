import type { Effect, EffectContext, EffectPreset, ParamSchema } from '../core/types';
import { hexToRgb01, runFragmentShader } from '../core/webgl2';

export interface HalftoneParams extends Record<string, unknown> {
  mode: 'dot' | 'line' | 'cmyk' | 'mezzotint';
  dotSize: number;
  angle: number;
  contrast: number;
  colorMode: 'mono' | 'color';
  inkColor: string;
  paperColor: string;
  mix: number;
}

export const HALFTONE_DEFAULTS: HalftoneParams = {
  mode: 'dot',
  dotSize: 10,
  angle: 45,
  contrast: 115,
  colorMode: 'mono',
  inkColor: '#18181b',
  paperColor: '#f4f4f0',
  mix: 100,
};

export const HALFTONE_SCHEMA: ParamSchema<HalftoneParams> = {
  mode: {
    type: 'segmented',
    group: 'Screen',
    label: 'Screen Type',
    options: [
      { value: 'dot', label: 'Dot' },
      { value: 'line', label: 'Line' },
      { value: 'cmyk', label: 'CMYK' },
      { value: 'mezzotint', label: 'Mezzo' },
    ],
  },
  dotSize: {
    type: 'slider',
    group: 'Screen',
    label: 'Dot / Line Pitch',
    min: 3,
    max: 28,
    step: 1,
    unit: 'px',
  },
  angle: {
    type: 'slider',
    group: 'Screen',
    label: 'Screen Angle',
    min: 0,
    max: 90,
    step: 1,
    unit: '°',
    visibleWhen: (p) => p.mode !== 'cmyk' && p.mode !== 'mezzotint',
  },
  contrast: {
    type: 'slider',
    group: 'Screen',
    label: 'Tonal Contrast',
    min: 50,
    max: 200,
    step: 5,
    unit: '%',
  },
  colorMode: {
    type: 'segmented',
    group: 'Ink & Paper',
    label: 'Color Mode',
    visibleWhen: (p) => p.mode !== 'cmyk',
    options: [
      { value: 'mono', label: 'Mono Ink' },
      { value: 'color', label: 'Source Color' },
    ],
  },
  inkColor: {
    type: 'color',
    group: 'Ink & Paper',
    label: 'Ink Color',
    visibleWhen: (p) => p.mode !== 'cmyk' && p.colorMode === 'mono',
    swatches: [
      { value: '#18181b', label: 'INK' },
      { value: '#0284c7', label: 'CYAN' },
      { value: '#dc2626', label: 'RED' },
      { value: '#fafafa', label: 'WHITE' },
    ],
  },
  paperColor: {
    type: 'color',
    group: 'Ink & Paper',
    label: 'Paper Stock',
    swatches: [
      { value: '#f4f4f0', label: 'WARM' },
      { value: '#ffffff', label: 'WHITE' },
      { value: '#dcdcdc', label: 'STONE' },
      { value: '#09090b', label: 'VOID' },
    ],
  },
  mix: {
    type: 'slider',
    group: 'Ink & Paper',
    label: 'Effect Mix',
    min: 0,
    max: 100,
    step: 1,
    unit: '%',
  },
};

export const HALFTONE_PRESETS: ReadonlyArray<EffectPreset<HalftoneParams>> = [
  {
    id: 'newsprint',
    label: 'Classic Newsprint',
    subtitle: '45° dot screen',
    params: {
      mode: 'dot',
      dotSize: 9,
      angle: 45,
      contrast: 120,
      colorMode: 'mono',
      inkColor: '#18181b',
      paperColor: '#f4f4f0',
      mix: 100,
    },
  },
  {
    id: 'cmyk',
    label: 'CMYK Rosette',
    subtitle: '4-plate offset',
    params: {
      mode: 'cmyk',
      dotSize: 8,
      contrast: 110,
      paperColor: '#ffffff',
      mix: 100,
    },
  },
  {
    id: 'engraving',
    label: 'Line Engraving',
    subtitle: 'Parallel screen',
    params: {
      mode: 'line',
      dotSize: 7,
      angle: 30,
      contrast: 130,
      colorMode: 'mono',
      inkColor: '#18181b',
      paperColor: '#dcdcdc',
      mix: 100,
    },
  },
  {
    id: 'mezzotint',
    label: 'Mezzotint Grain',
    subtitle: 'Stochastic stipple',
    params: {
      mode: 'mezzotint',
      dotSize: 4,
      contrast: 125,
      colorMode: 'mono',
      inkColor: '#18181b',
      paperColor: '#f4f4f0',
      mix: 100,
    },
  },
];

const HALFTONE_FRAG = `#version 300 es
precision highp float;

in vec2 v_uv;
out vec4 fragColor;

uniform sampler2D u_image;
uniform sampler2D u_mask;
uniform int u_hasMask;
uniform vec2 u_resolution;

uniform float u_mode;       // 0=dot, 1=line, 2=cmyk, 3=mezzotint
uniform float u_dotSize;
uniform float u_angleRad;
uniform float u_contrast;
uniform float u_colorMode;  // 0=mono, 1=color
uniform vec3 u_inkColor;
uniform vec3 u_paperColor;
uniform float u_mix;
uniform float u_seed;

float hash12(vec2 p) {
  vec3 p3 = fract(vec3(p.xyx) * 0.1031 + u_seed * 0.013);
  p3 += dot(p3, p3.yzx + 33.33);
  return fract((p3.x + p3.y) * p3.z);
}

vec2 rotate2d(vec2 p, float a) {
  float c = cos(a);
  float s = sin(a);
  return mat2(c, -s, s, c) * p;
}

float dotPattern(vec2 px, float angle, float pitch, float coverage) {
  vec2 rp = rotate2d(px, angle) / pitch;
  vec2 cell = fract(rp) - 0.5;
  float dist = length(cell);
  float radius = sqrt(clamp(coverage, 0.0, 1.0)) * 0.72;
  float aa = 1.25 / pitch;
  return 1.0 - smoothstep(radius - aa, radius + aa, dist);
}

float linePattern(vec2 px, float angle, float pitch, float coverage) {
  vec2 rp = rotate2d(px, angle) / pitch;
  float dist = abs(fract(rp.y) - 0.5);
  float halfW = clamp(coverage, 0.0, 1.0) * 0.52;
  float aa = 1.1 / pitch;
  return 1.0 - smoothstep(halfW - aa, halfW + aa, dist);
}

void main() {
  vec4 src = texture(u_image, v_uv);
  vec3 adjusted = clamp((src.rgb - 0.5) * u_contrast + 0.5, 0.0, 1.0);
  vec2 px = v_uv * u_resolution;

  vec3 outRgb = adjusted;

  int mode = int(u_mode + 0.5);
  int colorMode = int(u_colorMode + 0.5);

  if (mode == 2) {
    // CMYK 4-plate rosette
    float k = 1.0 - max(adjusted.r, max(adjusted.g, adjusted.b));
    float denom = max(1.0 - k, 0.001);
    float c = (1.0 - adjusted.r - k) / denom;
    float m = (1.0 - adjusted.g - k) / denom;
    float y = (1.0 - adjusted.b - k) / denom;

    float cDot = dotPattern(px, radians(15.0), u_dotSize, c);
    float mDot = dotPattern(px, radians(75.0), u_dotSize, m);
    float yDot = dotPattern(px, radians(0.0), u_dotSize, y);
    float kDot = dotPattern(px, radians(45.0), u_dotSize, k);

    vec3 cmykColor = u_paperColor;
    cmykColor *= mix(vec3(1.0), vec3(0.0, 0.85, 0.95), cDot);
    cmykColor *= mix(vec3(1.0), vec3(0.95, 0.05, 0.65), mDot);
    cmykColor *= mix(vec3(1.0), vec3(0.98, 0.92, 0.05), yDot);
    cmykColor *= mix(vec3(1.0), vec3(0.12, 0.12, 0.14), kDot);
    outRgb = cmykColor;
  } else {
    float lum = dot(adjusted, vec3(0.299, 0.587, 0.114));
    float inkAmt = 1.0 - lum;
    float screen = 0.0;

    if (mode == 0) {
      screen = dotPattern(px, u_angleRad, u_dotSize, inkAmt);
    } else if (mode == 1) {
      screen = linePattern(px, u_angleRad, u_dotSize, inkAmt);
    } else {
      vec2 grid = floor(px / max(1.0, u_dotSize * 0.45));
      float n = hash12(grid);
      screen = step(n, inkAmt);
    }

    vec3 fg = (colorMode == 1) ? adjusted : u_inkColor;
    outRgb = mix(u_paperColor, fg, screen);
  }

  float maskVal = (u_hasMask == 1) ? texture(u_mask, v_uv).r : 1.0;
  vec3 finalRgb = mix(src.rgb, outRgb, u_mix * maskVal);
  fragColor = vec4(finalRgb, src.a);
}
`;

export const halftoneEffect: Effect<HalftoneParams> = {
  id: 'halftone',
  name: 'Halftone',
  category: 'pixel',
  params: HALFTONE_SCHEMA,
  defaults: HALFTONE_DEFAULTS,
  presets: HALFTONE_PRESETS,

  render(ctx: EffectContext<HalftoneParams>): void {
    const { params } = ctx;
    const modeIndex =
      params.mode === 'dot'
        ? 0
        : params.mode === 'line'
          ? 1
          : params.mode === 'cmyk'
            ? 2
            : 3;

    runFragmentShader({
      source: ctx.source,
      fragmentSource: HALFTONE_FRAG,
      out: ctx.out,
      mask: ctx.mask,
      scope: ctx.scope,
      uniforms: {
        u_mode: modeIndex,
        u_dotSize: params.dotSize,
        u_angleRad: (params.angle * Math.PI) / 180,
        u_contrast: params.contrast / 100,
        u_colorMode: params.colorMode === 'color' ? 1 : 0,
        u_inkColor: hexToRgb01(params.inkColor),
        u_paperColor: hexToRgb01(params.paperColor),
        u_mix: params.mix / 100,
        u_seed: ctx.rng() * 1000,
      },
    });
  },
};
