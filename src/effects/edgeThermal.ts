import type { Effect, EffectContext, EffectPreset, ParamSchema } from '../core/types';
import { runFragmentShader } from '../core/webgl2';

export interface EdgeThermalParams extends Record<string, unknown> {
  mode: 'edge' | 'thermal' | 'cyanotype';
  sensitivity: number;
  contrast: number;
  invert: boolean;
  mix: number;
}

export const EDGE_THERMAL_DEFAULTS: EdgeThermalParams = {
  mode: 'thermal',
  sensitivity: 100,
  contrast: 120,
  invert: false,
  mix: 100,
};

export const EDGE_THERMAL_SCHEMA: ParamSchema<EdgeThermalParams> = {
  mode: {
    type: 'segmented',
    group: 'Spectrum',
    label: 'Render Mode',
    options: [
      { value: 'thermal', label: 'Thermal' },
      { value: 'cyanotype', label: 'Cyanotype' },
      { value: 'edge', label: 'Sobel Edge' },
    ],
  },
  sensitivity: {
    type: 'slider',
    group: 'Spectrum',
    label: 'Edge Sensitivity / Gain',
    min: 20,
    max: 200,
    step: 5,
    unit: '%',
  },
  contrast: {
    type: 'slider',
    group: 'Spectrum',
    label: 'Contrast',
    min: 60,
    max: 180,
    step: 5,
    unit: '%',
  },
  invert: {
    type: 'toggle',
    group: 'Spectrum',
    label: 'Invert Tone',
  },
  mix: {
    type: 'slider',
    group: 'Spectrum',
    label: 'Effect Mix',
    min: 0,
    max: 100,
    step: 1,
    unit: '%',
  },
};

export const EDGE_THERMAL_PRESETS: ReadonlyArray<EffectPreset<EdgeThermalParams>> = [
  {
    id: 'flirThermal',
    label: 'FLIR Thermal',
    subtitle: '5-stop infrared heat',
    params: { mode: 'thermal', sensitivity: 105, contrast: 120, invert: false, mix: 100 },
  },
  {
    id: 'cyanotype',
    label: 'Cyanotype Sun',
    subtitle: 'Prussian blue print',
    params: { mode: 'cyanotype', sensitivity: 100, contrast: 125, invert: false, mix: 100 },
  },
  {
    id: 'sobelInk',
    label: 'Sobel Ink Edge',
    subtitle: 'Architectural linework',
    params: { mode: 'edge', sensitivity: 120, contrast: 130, invert: true, mix: 100 },
  },
  {
    id: 'neonWireframe',
    label: 'Neon Wireframe',
    subtitle: 'Darkroom edge trace',
    params: { mode: 'edge', sensitivity: 135, contrast: 140, invert: false, mix: 100 },
  },
];

const EDGE_THERMAL_FRAG = `#version 300 es
precision highp float;

in vec2 v_uv;
out vec4 fragColor;

uniform sampler2D u_image;
uniform sampler2D u_mask;
uniform int u_hasMask;
uniform vec2 u_resolution;

uniform float u_mode; // 0=edge, 1=thermal, 2=cyanotype
uniform float u_sensitivity;
uniform float u_contrast;
uniform float u_invert;
uniform float u_mix;

float sampleLum(vec2 uv) {
  vec3 c = texture(u_image, clamp(uv, 0.0, 1.0)).rgb;
  return dot(c, vec3(0.299, 0.587, 0.114));
}

vec3 thermalRamp(float t) {
  vec3 c0 = vec3(0.05, 0.03, 0.18);
  vec3 c1 = vec3(0.42, 0.04, 0.58);
  vec3 c2 = vec3(0.92, 0.22, 0.18);
  vec3 c3 = vec3(0.98, 0.78, 0.12);
  vec3 c4 = vec3(0.99, 0.99, 0.92);
  if (t < 0.25) return mix(c0, c1, t / 0.25);
  if (t < 0.50) return mix(c1, c2, (t - 0.25) / 0.25);
  if (t < 0.75) return mix(c2, c3, (t - 0.50) / 0.25);
  return mix(c3, c4, (t - 0.75) / 0.25);
}

void main() {
  vec4 orig = texture(u_image, v_uv);
  int mode = int(u_mode + 0.5);
  vec3 col = orig.rgb;

  if (mode == 0) {
    vec2 px = 1.0 / u_resolution;
    float tl = sampleLum(v_uv + vec2(-px.x, -px.y));
    float tc = sampleLum(v_uv + vec2(0.0, -px.y));
    float tr = sampleLum(v_uv + vec2(px.x, -px.y));
    float ml = sampleLum(v_uv + vec2(-px.x, 0.0));
    float mr = sampleLum(v_uv + vec2(px.x, 0.0));
    float bl = sampleLum(v_uv + vec2(-px.x, px.y));
    float bc = sampleLum(v_uv + vec2(0.0, px.y));
    float br = sampleLum(v_uv + vec2(px.x, px.y));

    float gx = -tl - 2.0 * ml - bl + tr + 2.0 * mr + br;
    float gy = -tl - 2.0 * tc - tr + bl + 2.0 * bc + br;
    float mag = clamp(length(vec2(gx, gy)) * u_sensitivity * 1.4, 0.0, 1.0);
    mag = clamp((mag - 0.5) * u_contrast + 0.5, 0.0, 1.0);
    if (u_invert > 0.5) {
      col = mix(vec3(0.96, 0.96, 0.94), vec3(0.09, 0.09, 0.11), mag);
    } else {
      col = mix(vec3(0.04, 0.04, 0.05), vec3(0.22, 0.74, 0.97), mag);
    }
  } else if (mode == 1) {
    float lum = sampleLum(v_uv);
    lum = clamp((lum - 0.5) * u_contrast + 0.5, 0.0, 1.0);
    lum = clamp(lum * (0.65 + u_sensitivity * 0.35), 0.0, 1.0);
    if (u_invert > 0.5) lum = 1.0 - lum;
    col = thermalRamp(lum);
  } else {
    // Prussian blue cyanotype sun-print
    float lum = sampleLum(v_uv);
    lum = clamp((lum - 0.5) * u_contrast + 0.5, 0.0, 1.0);
    if (u_invert > 0.5) lum = 1.0 - lum;
    vec3 prussian = vec3(0.04, 0.14, 0.34);
    vec3 midBlue = vec3(0.11, 0.36, 0.65);
    vec3 paper = vec3(0.95, 0.96, 0.94);
    col = (lum < 0.55)
      ? mix(prussian, midBlue, lum / 0.55)
      : mix(midBlue, paper, (lum - 0.55) / 0.45);
  }

  float maskVal = (u_hasMask == 1) ? texture(u_mask, v_uv).r : 1.0;
  fragColor = vec4(mix(orig.rgb, col, u_mix * maskVal), orig.a);
}
`;

export const edgeThermalEffect: Effect<EdgeThermalParams> = {
  id: 'edgeThermal',
  name: 'Edge & Thermal',
  category: 'color',
  params: EDGE_THERMAL_SCHEMA,
  defaults: EDGE_THERMAL_DEFAULTS,
  presets: EDGE_THERMAL_PRESETS,

  render(ctx: EffectContext<EdgeThermalParams>): void {
    const { params } = ctx;
    const modeIdx =
      params.mode === 'edge' ? 0 : params.mode === 'thermal' ? 1 : 2;

    runFragmentShader({
      source: ctx.source,
      fragmentSource: EDGE_THERMAL_FRAG,
      out: ctx.out,
      mask: ctx.mask,
      scope: ctx.scope,
      uniforms: {
        u_mode: modeIdx,
        u_sensitivity: params.sensitivity / 100,
        u_contrast: params.contrast / 100,
        u_invert: params.invert ? 1 : 0,
        u_mix: params.mix / 100,
      },
    });
  },
};
