import type { Effect, EffectContext, EffectPreset, ParamSchema } from '../core/types';
import { runFragmentShader } from '../core/webgl2';

export interface VhsXeroxParams extends Record<string, unknown> {
  mode: 'vhs' | 'crt' | 'xerox' | 'datamosh';
  intensity: number;
  scanlines: number;
  jitter: number;
  contrast: number;
  mix: number;
}

export const VHS_XEROX_DEFAULTS: VhsXeroxParams = {
  mode: 'vhs',
  intensity: 55,
  scanlines: 45,
  jitter: 35,
  contrast: 120,
  mix: 100,
};

export const VHS_XEROX_SCHEMA: ParamSchema<VhsXeroxParams> = {
  mode: {
    type: 'segmented',
    group: 'Signal',
    label: 'Analog Mode',
    options: [
      { value: 'vhs', label: 'VHS' },
      { value: 'crt', label: 'CRT' },
      { value: 'xerox', label: 'Xerox' },
      { value: 'datamosh', label: 'Mosh' },
    ],
  },
  intensity: {
    type: 'slider',
    group: 'Signal',
    label: 'Effect Intensity',
    min: 0,
    max: 100,
    step: 1,
    unit: '%',
  },
  scanlines: {
    type: 'slider',
    group: 'Signal',
    label: 'Scanline Depth',
    min: 0,
    max: 100,
    step: 1,
    unit: '%',
    visibleWhen: (p) => p.mode === 'vhs' || p.mode === 'crt',
  },
  jitter: {
    type: 'slider',
    group: 'Signal',
    label: 'Line Jitter / Block Shift',
    min: 0,
    max: 100,
    step: 1,
    unit: '%',
  },
  contrast: {
    type: 'slider',
    group: 'Tone',
    label: 'Signal Contrast',
    min: 60,
    max: 220,
    step: 5,
    unit: '%',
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

export const VHS_XEROX_PRESETS: ReadonlyArray<EffectPreset<VhsXeroxParams>> = [
  {
    id: 'vhsTracking',
    label: 'VHS Tracking',
    subtitle: 'Tape tear + chroma bleed',
    params: { mode: 'vhs', intensity: 60, scanlines: 45, jitter: 42, contrast: 115, mix: 100 },
  },
  {
    id: 'crtMonitor',
    label: 'CRT Monitor',
    subtitle: 'Phosphor triad + curve',
    params: { mode: 'crt', intensity: 65, scanlines: 60, jitter: 15, contrast: 125, mix: 100 },
  },
  {
    id: 'zineXerox',
    label: 'Zine Xerox',
    subtitle: 'High-contrast toner grit',
    params: { mode: 'xerox', intensity: 70, jitter: 25, contrast: 175, mix: 100 },
  },
  {
    id: 'datamoshSlices',
    label: 'Datamosh Slices',
    subtitle: 'Displaced macroblocks',
    params: { mode: 'datamosh', intensity: 75, jitter: 70, contrast: 115, mix: 100 },
  },
];

const VHS_XEROX_FRAG = `#version 300 es
precision highp float;

in vec2 v_uv;
out vec4 fragColor;

uniform sampler2D u_image;
uniform sampler2D u_mask;
uniform int u_hasMask;
uniform vec2 u_resolution;

uniform float u_mode; // 0=vhs, 1=crt, 2=xerox, 3=datamosh
uniform float u_intensity;
uniform float u_scanlines;
uniform float u_jitter;
uniform float u_contrast;
uniform float u_mix;
uniform float u_seed;

float hash12(vec2 p) {
  vec3 p3 = fract(vec3(p.xyx) * 0.1031 + u_seed * 0.017);
  p3 += dot(p3, p3.yzx + 33.33);
  return fract((p3.x + p3.y) * p3.z);
}

void main() {
  vec4 orig = texture(u_image, v_uv);
  int mode = int(u_mode + 0.5);
  vec2 uv = v_uv;
  vec3 col = orig.rgb;

  if (mode == 0) {
    // VHS tracking tear & chroma shift
    float band = floor(v_uv.y * 140.0);
    float tear = (hash12(vec2(band, 3.1)) - 0.5) * 0.04 * u_jitter * u_intensity;
    float wave = sin(v_uv.y * 28.0 + u_seed) * 0.005 * u_jitter;
    uv.x = clamp(uv.x + tear + wave, 0.0, 1.0);
    float chroma = 0.009 * u_intensity;
    float r = texture(u_image, clamp(uv + vec2(chroma, 0.0), 0.0, 1.0)).r;
    float g = texture(u_image, uv).g;
    float b = texture(u_image, clamp(uv - vec2(chroma, 0.0), 0.0, 1.0)).b;
    col = vec3(r, g, b);
    float scan = 1.0 - (0.35 * u_scanlines) * (0.5 + 0.5 * sin(v_uv.y * u_resolution.y * 1.1));
    float snow = (hash12(floor(v_uv * u_resolution)) - 0.5) * 0.12 * u_intensity;
    col = col * scan + snow;
  } else if (mode == 1) {
    // CRT barrel distortion + RGB phosphor triad
    vec2 centered = v_uv * 2.0 - 1.0;
    float r2 = dot(centered, centered);
    centered *= 1.0 + 0.12 * u_intensity * r2;
    vec2 crtUv = centered * 0.5 + 0.5;
    if (crtUv.x < 0.0 || crtUv.x > 1.0 || crtUv.y < 0.0 || crtUv.y > 1.0) {
      col = vec3(0.03);
    } else {
      float sub = 0.003 * u_intensity;
      col = vec3(
        texture(u_image, clamp(crtUv + vec2(sub, 0.0), 0.0, 1.0)).r,
        texture(u_image, crtUv).g,
        texture(u_image, clamp(crtUv - vec2(sub, 0.0), 0.0, 1.0)).b
      );
      float triad = mod(floor(v_uv.x * u_resolution.x), 3.0);
      vec3 maskRgb = triad < 0.5 ? vec3(1.15, 0.85, 0.85) : triad < 1.5 ? vec3(0.85, 1.15, 0.85) : vec3(0.85, 0.85, 1.15);
      col *= mix(vec3(1.0), maskRgb, u_intensity * 0.65);
      float scan = 1.0 - (0.45 * u_scanlines) * (0.5 + 0.5 * sin(v_uv.y * u_resolution.y * 1.4));
      col *= scan;
    }
  } else if (mode == 2) {
    // Xerox photocopy threshold + toner grit
    vec2 px = floor(v_uv * u_resolution);
    float lum = dot(col, vec3(0.299, 0.587, 0.114));
    float grit = (hash12(px) - 0.5) * 0.35 * u_intensity;
    float paperGrit = (hash12(floor(px * 0.5)) - 0.5) * 0.18 * u_jitter;
    float bw = smoothstep(0.46 - 0.12 * u_intensity, 0.54 + 0.12 * u_intensity, lum + grit + paperGrit);
    col = mix(vec3(0.06, 0.06, 0.07), vec3(0.95, 0.94, 0.91), bw);
  } else {
    // Datamosh horizontal macroblock displacement
    vec2 block = floor(v_uv * vec2(18.0, 42.0));
    float trigger = step(1.0 - 0.45 * u_intensity, hash12(block + 9.2));
    float shiftX = (hash12(block + 1.7) - 0.5) * 0.22 * u_jitter * trigger;
    float shiftY = (hash12(block + 5.3) - 0.5) * 0.03 * u_jitter * trigger;
    vec2 mUv = clamp(v_uv + vec2(shiftX, shiftY), 0.0, 1.0);
    col = texture(u_image, mUv).rgb;
    if (trigger > 0.5 && hash12(block + 2.4) > 0.65) {
      col = col.brg;
    }
  }

  col = clamp((col - 0.5) * u_contrast + 0.5, 0.0, 1.0);
  float maskVal = (u_hasMask == 1) ? texture(u_mask, v_uv).r : 1.0;
  fragColor = vec4(mix(orig.rgb, col, u_mix * maskVal), orig.a);
}
`;

export const vhsXeroxEffect: Effect<VhsXeroxParams> = {
  id: 'vhsXerox',
  name: 'VHS & Xerox',
  category: 'distort',
  params: VHS_XEROX_SCHEMA,
  defaults: VHS_XEROX_DEFAULTS,
  presets: VHS_XEROX_PRESETS,

  render(ctx: EffectContext<VhsXeroxParams>): void {
    const { params } = ctx;
    const modeIdx =
      params.mode === 'vhs'
        ? 0
        : params.mode === 'crt'
          ? 1
          : params.mode === 'xerox'
            ? 2
            : 3;

    runFragmentShader({
      source: ctx.source,
      fragmentSource: VHS_XEROX_FRAG,
      out: ctx.out,
      mask: ctx.mask,
      scope: ctx.scope,
      uniforms: {
        u_mode: modeIdx,
        u_intensity: params.intensity / 100,
        u_scanlines: params.scanlines / 100,
        u_jitter: params.jitter / 100,
        u_contrast: params.contrast / 100,
        u_mix: params.mix / 100,
        u_seed: ctx.rng() * 1000,
      },
    });
  },
};
