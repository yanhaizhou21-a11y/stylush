import type { Effect, EffectContext, EffectPreset, ParamSchema } from '../core/types';
import { runFragmentShader } from '../core/webgl2';

export interface SlitScanVariantsParams extends Record<string, unknown> {
  mode: 'radial' | 'diagonal' | 'timeOffset';
  slits: number;
  spread: number;
  angle: number;
  wave: number;
  chroma: number;
}

export const SLIT_SCAN_VARIANTS_DEFAULTS: SlitScanVariantsParams = {
  mode: 'radial',
  slits: 28,
  spread: 0.18,
  angle: 35,
  wave: 0.35,
  chroma: 0.2,
};

export const SLIT_SCAN_VARIANTS_SCHEMA: ParamSchema<SlitScanVariantsParams> = {
  mode: {
    type: 'segmented',
    group: 'Slit Geometry',
    label: 'Scan Mode',
    options: [
      { value: 'radial', label: 'Radial' },
      { value: 'diagonal', label: 'Diagonal' },
      { value: 'timeOffset', label: 'Time-Offset' },
    ],
  },
  slits: {
    type: 'slider',
    group: 'Slit Geometry',
    label: 'Slit Count',
    min: 6,
    max: 80,
    step: 2,
  },
  spread: {
    type: 'slider',
    group: 'Slit Geometry',
    label: 'Smear Spread',
    min: 0.02,
    max: 0.5,
    step: 0.02,
    format: (v) => `${Math.round(v * 100)}%`,
  },
  angle: {
    type: 'slider',
    group: 'Slit Geometry',
    label: 'Axis Angle',
    min: -180,
    max: 180,
    step: 5,
    unit: '°',
  },
  wave: {
    type: 'slider',
    group: 'Modulation',
    label: 'Wave Drift',
    min: 0,
    max: 1,
    step: 0.05,
    format: (v) => `${Math.round(v * 100)}%`,
  },
  chroma: {
    type: 'slider',
    group: 'Modulation',
    label: 'RGB Offset',
    min: 0,
    max: 1,
    step: 0.05,
    format: (v) => `${Math.round(v * 100)}%`,
  },
};

export const SLIT_SCAN_VARIANTS_PRESETS: ReadonlyArray<EffectPreset<SlitScanVariantsParams>> = [
  {
    id: 'radial-vortex',
    label: 'Radial Vortex',
    subtitle: 'Concentric slit rings with subtle wave twist',
    params: { mode: 'radial', slits: 28, spread: 0.18, angle: 35, wave: 0.35, chroma: 0.2 },
  },
  {
    id: 'diagonal-shear',
    label: 'Diagonal Shear',
    subtitle: '45-degree quantized slit smear',
    params: { mode: 'diagonal', slits: 36, spread: 0.22, angle: 45, wave: 0.2, chroma: 0.3 },
  },
  {
    id: 'time-offset-bands',
    label: 'Time-Offset Bands',
    subtitle: 'Horizontal shutter-lag slices',
    params: { mode: 'timeOffset', slits: 48, spread: 0.24, angle: 0, wave: 0.55, chroma: 0.15 },
  },
  {
    id: 'chromatic-ribbon',
    label: 'Chromatic Ribbon',
    subtitle: 'High-chroma diagonal ribbons',
    params: { mode: 'diagonal', slits: 18, spread: 0.34, angle: -25, wave: 0.7, chroma: 0.75 },
  },
];

const SLIT_SCAN_FRAG = `#version 300 es
precision highp float;

in vec2 v_uv;
out vec4 fragColor;

uniform sampler2D u_image;
uniform sampler2D u_mask;
uniform int u_hasMask;
uniform vec2 u_resolution;

uniform float u_mode;
uniform float u_slits;
uniform float u_spread;
uniform float u_angleRad;
uniform float u_wave;
uniform float u_chroma;
uniform float u_seedPhase;

void main() {
  int mode = int(u_mode + 0.5);
  vec2 uv = v_uv;
  vec2 delta = vec2(0.0);

  if (mode == 0) {
    // Radial concentric slit rings
    vec2 c = v_uv - 0.5;
    float r = length(c);
    float theta = atan(c.y, c.x);
    float ringIdx = floor(r * u_slits);
    float ringQ = (ringIdx + 0.5) / max(1.0, u_slits);
    float waveShift = sin(ringIdx * 1.7 + u_seedPhase + theta * 2.0) * u_spread * u_wave;
    float rot = theta + u_angleRad * 0.5 + waveShift * 2.4;
    vec2 target = vec2(0.5) + vec2(cos(rot), sin(rot)) * mix(r, ringQ, 0.45);
    delta = target - v_uv;
  } else if (mode == 1) {
    // Diagonal rotated bands
    float ca = cos(u_angleRad);
    float sa = sin(u_angleRad);
    vec2 p = v_uv - 0.5;
    vec2 rot = vec2(p.x * ca - p.y * sa, p.x * sa + p.y * ca);
    float bandIdx = floor((rot.y + 0.5) * u_slits);
    float offset = sin(bandIdx * 1.37 + u_seedPhase) * u_spread * (0.4 + 0.6 * u_wave);
    rot.x += offset;
    vec2 back = vec2(rot.x * ca + rot.y * sa, -rot.x * sa + rot.y * ca) + 0.5;
    delta = back - v_uv;
  } else {
    // Horizontal time-offset shutter bands
    float bandIdx = floor(v_uv.y * u_slits);
    float t = sin(bandIdx * 0.93 + u_seedPhase) + 0.5 * cos(bandIdx * 2.11 - u_seedPhase);
    float shift = t * u_spread * (0.35 + 0.65 * u_wave);
    delta = vec2(shift, 0.0);
  }

  vec2 sampleUv = clamp(uv + delta, 0.0, 1.0);
  vec2 chrOff = normalize(delta + vec2(0.0001, 0.0)) * (u_chroma * 0.022);

  float rCh = texture(u_image, clamp(sampleUv + chrOff, 0.0, 1.0)).r;
  float gCh = texture(u_image, sampleUv).g;
  float bCh = texture(u_image, clamp(sampleUv - chrOff, 0.0, 1.0)).b;
  float aCh = texture(u_image, sampleUv).a;

  fragColor = vec4(rCh, gCh, bCh, aCh);
}
`;

export const slitScanVariantsEffect: Effect<SlitScanVariantsParams> = {
  id: 'slitScanVariants',
  name: 'Slit-Scan Variants',
  category: 'distort',
  params: SLIT_SCAN_VARIANTS_SCHEMA,
  defaults: SLIT_SCAN_VARIANTS_DEFAULTS,
  presets: SLIT_SCAN_VARIANTS_PRESETS,
  render(ctx: EffectContext<SlitScanVariantsParams>): void {
    const p = ctx.params;
    const modeIdx = p.mode === 'radial' ? 0 : p.mode === 'diagonal' ? 1 : 2;
    const seedPhase = ctx.rng() * Math.PI * 2;

    runFragmentShader({
      source: ctx.source,
      fragmentSource: SLIT_SCAN_FRAG,
      out: ctx.out,
      mask: ctx.mask,
      scope: ctx.scope,
      uniforms: {
        u_mode: modeIdx,
        u_slits: p.slits,
        u_spread: p.spread,
        u_angleRad: (p.angle * Math.PI) / 180,
        u_wave: p.wave,
        u_chroma: p.chroma,
        u_seedPhase: seedPhase,
      },
    });
  },
};
