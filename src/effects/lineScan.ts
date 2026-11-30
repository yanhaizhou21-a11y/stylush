import type { Effect, EffectContext, EffectPreset, ParamSchema } from '../core/types';
import { hexToRgb01, runFragmentShader } from '../core/webgl2';

export interface LineScanParams extends Record<string, unknown> {
  mode: 'joyDivision' | 'hatching' | 'stipple';
  density: number;
  amplitude: number;
  lineWidth: number;
  inkColor: string;
  paperColor: string;
  invert: boolean;
}

export const LINE_SCAN_DEFAULTS: LineScanParams = {
  mode: 'joyDivision',
  density: 48,
  amplitude: 65,
  lineWidth: 1.5,
  inkColor: '#fafafa',
  paperColor: '#09090b',
  invert: false,
};

export const LINE_SCAN_SCHEMA: ParamSchema<LineScanParams> = {
  mode: {
    type: 'segmented',
    group: 'Line Engine',
    label: 'Pattern Mode',
    options: [
      { value: 'joyDivision', label: 'Ridges' },
      { value: 'hatching', label: 'Hatching' },
      { value: 'stipple', label: 'Stipple' },
    ],
  },
  density: {
    type: 'slider',
    group: 'Line Engine',
    label: 'Line / Dot Density',
    min: 12,
    max: 120,
    step: 2,
  },
  amplitude: {
    type: 'slider',
    group: 'Line Engine',
    label: 'Ridge Amplitude / Contrast',
    min: 0,
    max: 100,
    step: 1,
    unit: '%',
  },
  lineWidth: {
    type: 'slider',
    group: 'Line Engine',
    label: 'Stroke Weight',
    min: 0.5,
    max: 3.5,
    step: 0.1,
    format: (v) => `${v.toFixed(1)}px`,
  },
  inkColor: {
    type: 'color',
    group: 'Ink & Paper',
    label: 'Ink Color',
    swatches: [
      { value: '#fafafa', label: 'WHITE' },
      { value: '#18181b', label: 'INK' },
      { value: '#38bdf8', label: 'CYAN' },
      { value: '#f59e0b', label: 'AMBER' },
    ],
  },
  paperColor: {
    type: 'color',
    group: 'Ink & Paper',
    label: 'Paper Color',
    swatches: [
      { value: '#09090b', label: 'VOID' },
      { value: '#f4f4f0', label: 'WARM' },
      { value: '#ffffff', label: 'WHITE' },
      { value: '#18181b', label: 'ZINC' },
    ],
  },
  invert: {
    type: 'toggle',
    group: 'Ink & Paper',
    label: 'Invert Luminance',
  },
};

export const LINE_SCAN_PRESETS: ReadonlyArray<EffectPreset<LineScanParams>> = [
  {
    id: 'joyDivision',
    label: 'Joy Division',
    subtitle: 'Oscilloscope ridges',
    params: {
      mode: 'joyDivision',
      density: 52,
      amplitude: 68,
      lineWidth: 1.5,
      inkColor: '#fafafa',
      paperColor: '#09090b',
      invert: false,
    },
  },
  {
    id: 'crossHatch',
    label: 'Etched Cross-Hatch',
    subtitle: '4-angle ink engraving',
    params: {
      mode: 'hatching',
      density: 64,
      amplitude: 60,
      lineWidth: 1.3,
      inkColor: '#18181b',
      paperColor: '#f4f4f0',
      invert: false,
    },
  },
  {
    id: 'fineStipple',
    label: 'Fine Stipple',
    subtitle: 'Stochastic pen dots',
    params: {
      mode: 'stipple',
      density: 84,
      amplitude: 70,
      lineWidth: 1.6,
      inkColor: '#18181b',
      paperColor: '#ffffff',
      invert: false,
    },
  },
  {
    id: 'cyanRidges',
    label: 'Cyan Telemetry',
    subtitle: 'Oscilloscope trace',
    params: {
      mode: 'joyDivision',
      density: 44,
      amplitude: 75,
      lineWidth: 1.4,
      inkColor: '#38bdf8',
      paperColor: '#09090b',
      invert: false,
    },
  },
];

const LINE_SCAN_FRAG = `#version 300 es
precision highp float;

in vec2 v_uv;
out vec4 fragColor;

uniform sampler2D u_image;
uniform sampler2D u_mask;
uniform int u_hasMask;
uniform vec2 u_resolution;

uniform float u_mode; // 0=joyDivision, 1=hatching, 2=stipple
uniform float u_density;
uniform float u_amplitude;
uniform float u_lineWidth;
uniform vec3 u_inkColor;
uniform vec3 u_paperColor;
uniform float u_invert;
uniform float u_seed;

float hash12(vec2 p) {
  vec3 p3 = fract(vec3(p.xyx) * 0.1031 + u_seed * 0.013);
  p3 += dot(p3, p3.yzx + 33.33);
  return fract((p3.x + p3.y) * p3.z);
}

float sampleLum(vec2 uv) {
  vec3 c = texture(u_image, clamp(uv, 0.0, 1.0)).rgb;
  float l = dot(c, vec3(0.299, 0.587, 0.114));
  return (u_invert > 0.5) ? (1.0 - l) : l;
}

float hatchPass(vec2 px, float angle, float pitch, float thickness) {
  float c = cos(angle);
  float s = sin(angle);
  vec2 rp = mat2(c, -s, s, c) * px;
  float d = abs(fract(rp.y / pitch) - 0.5) * pitch;
  return 1.0 - smoothstep(thickness * 0.5, thickness * 0.5 + 1.0, d);
}

void main() {
  vec4 orig = texture(u_image, v_uv);
  int mode = int(u_mode + 0.5);
  float inkAmt = 0.0;

  if (mode == 0) {
    // Stacked horizontal luminance ridges with occlusion
    float rowH = u_resolution.y / u_density;
    float baseRow = floor(v_uv.y * u_density);
    float py = v_uv.y * u_resolution.y;
    float maxAmp = rowH * (0.3 + u_amplitude * 2.4);

    vec3 col = u_paperColor;
    // Check current and lower rows that could displace upward into this pixel
    for (int offset = 0; offset <= 4; offset++) {
      float rIdx = baseRow + float(offset);
      if (rIdx < 0.0 || rIdx >= u_density) continue;
      float rowBaseY = (rIdx + 0.5) * rowH;
      float lum = sampleLum(vec2(v_uv.x, (rIdx + 0.5) / u_density));
      float ridgeY = rowBaseY - lum * maxAmp;

      // Occlude lines behind an upper ridge
      if (py >= ridgeY && py <= rowBaseY + rowH) {
        col = u_paperColor;
      }
      float dist = abs(py - ridgeY);
      float stroke = 1.0 - smoothstep(u_lineWidth * 0.5, u_lineWidth * 0.5 + 1.0, dist);
      col = mix(col, u_inkColor, stroke);
    }

    float maskVal = (u_hasMask == 1) ? texture(u_mask, v_uv).r : 1.0;
    fragColor = vec4(mix(orig.rgb, col, maskVal), orig.a);
    return;
  } else if (mode == 1) {
    // 4-angle tonal cross-hatching
    float lum = sampleLum(v_uv);
    float dark = clamp((1.0 - lum) * (0.6 + u_amplitude * 0.9), 0.0, 1.0);
    float pitch = max(3.5, u_resolution.x / (u_density * 2.2));
    vec2 px = v_uv * u_resolution;

    if (dark > 0.15) inkAmt = max(inkAmt, hatchPass(px, 0.785, pitch, u_lineWidth));
    if (dark > 0.38) inkAmt = max(inkAmt, hatchPass(px, -0.785, pitch, u_lineWidth));
    if (dark > 0.62) inkAmt = max(inkAmt, hatchPass(px, 0.0, pitch * 0.9, u_lineWidth));
    if (dark > 0.82) inkAmt = max(inkAmt, hatchPass(px, 1.57, pitch * 0.9, u_lineWidth));
  } else {
    // Stochastic stipple dots
    float lum = sampleLum(v_uv);
    float dark = clamp((1.0 - lum) * (0.6 + u_amplitude * 0.9), 0.0, 1.0);
    float cellSize = max(2.5, u_resolution.x / (u_density * 2.5));
    vec2 grid = floor(v_uv * u_resolution / cellSize);
    vec2 local = fract(v_uv * u_resolution / cellSize) - 0.5;
    vec2 jitter = vec2(hash12(grid), hash12(grid + 13.7)) - 0.5;
    float d = length(local - jitter * 0.45);
    float r = sqrt(dark) * 0.46 * (u_lineWidth / 1.5);
    inkAmt = 1.0 - smoothstep(r - 0.08, r + 0.08, d);
  }

  vec3 outRgb = mix(u_paperColor, u_inkColor, inkAmt);
  float maskVal = (u_hasMask == 1) ? texture(u_mask, v_uv).r : 1.0;
  fragColor = vec4(mix(orig.rgb, outRgb, maskVal), orig.a);
}
`;

export const lineScanEffect: Effect<LineScanParams> = {
  id: 'lineScan',
  name: 'Line Scan',
  category: 'distort',
  params: LINE_SCAN_SCHEMA,
  defaults: LINE_SCAN_DEFAULTS,
  presets: LINE_SCAN_PRESETS,

  render(ctx: EffectContext<LineScanParams>): void {
    const { params } = ctx;
    const modeIdx =
      params.mode === 'joyDivision' ? 0 : params.mode === 'hatching' ? 1 : 2;

    runFragmentShader({
      source: ctx.source,
      fragmentSource: LINE_SCAN_FRAG,
      out: ctx.out,
      mask: ctx.mask,
      scope: ctx.scope,
      uniforms: {
        u_mode: modeIdx,
        u_density: params.density,
        u_amplitude: params.amplitude / 100,
        u_lineWidth: params.lineWidth,
        u_inkColor: hexToRgb01(params.inkColor),
        u_paperColor: hexToRgb01(params.paperColor),
        u_invert: params.invert ? 1 : 0,
        u_seed: ctx.rng() * 1000,
      },
    });
  },
};
