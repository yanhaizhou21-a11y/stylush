import type { Effect, EffectContext, EffectPreset, ParamSchema } from '../core/types';
import { runFragmentShader } from '../core/webgl2';

export interface KaleidoscopeParams extends Record<string, unknown> {
  mode: 'kaleidoscope' | 'mirrorTile' | 'radialZoom' | 'echoTrail';
  segments: number;
  rotation: number;
  zoom: number;
  trailStrength: number;
  mix: number;
}

export const KALEIDOSCOPE_DEFAULTS: KaleidoscopeParams = {
  mode: 'kaleidoscope',
  segments: 8,
  rotation: 15,
  zoom: 105,
  trailStrength: 55,
  mix: 100,
};

export const KALEIDOSCOPE_SCHEMA: ParamSchema<KaleidoscopeParams> = {
  mode: {
    type: 'segmented',
    group: 'Symmetry',
    label: 'Optic Mode',
    options: [
      { value: 'kaleidoscope', label: 'Prism' },
      { value: 'mirrorTile', label: 'Mirror' },
      { value: 'radialZoom', label: 'Zoom' },
      { value: 'echoTrail', label: 'Echo' },
    ],
  },
  segments: {
    type: 'slider',
    group: 'Symmetry',
    label: 'Segments / Tiles',
    min: 2,
    max: 16,
    step: 1,
    visibleWhen: (p) => p.mode === 'kaleidoscope' || p.mode === 'mirrorTile',
  },
  rotation: {
    type: 'slider',
    group: 'Symmetry',
    label: 'Rotation / Trail Angle',
    min: 0,
    max: 360,
    step: 5,
    unit: '°',
    visibleWhen: (p) => p.mode !== 'radialZoom',
  },
  zoom: {
    type: 'slider',
    group: 'Optics',
    label: 'Optical Scale',
    min: 50,
    max: 200,
    step: 5,
    unit: '%',
  },
  trailStrength: {
    type: 'slider',
    group: 'Optics',
    label: 'Burst / Echo Intensity',
    min: 0,
    max: 100,
    step: 1,
    unit: '%',
    visibleWhen: (p) => p.mode === 'radialZoom' || p.mode === 'echoTrail',
  },
  mix: {
    type: 'slider',
    group: 'Optics',
    label: 'Effect Mix',
    min: 0,
    max: 100,
    step: 1,
    unit: '%',
  },
};

export const KALEIDOSCOPE_PRESETS: ReadonlyArray<EffectPreset<KaleidoscopeParams>> = [
  {
    id: 'prism8',
    label: '8-Fold Prism',
    subtitle: 'Polar mirror mandala',
    params: { mode: 'kaleidoscope', segments: 8, rotation: 15, zoom: 105, mix: 100 },
  },
  {
    id: 'mirrorTile',
    label: 'Quad Mirror Tile',
    subtitle: 'Seamless reflected grid',
    params: { mode: 'mirrorTile', segments: 3, rotation: 0, zoom: 100, mix: 100 },
  },
  {
    id: 'radialZoom',
    label: 'Radial Zoom Burst',
    subtitle: 'Multi-tap lens rush',
    params: { mode: 'radialZoom', zoom: 120, trailStrength: 75, mix: 100 },
  },
  {
    id: 'echoGhost',
    label: 'Echo Ghost Trail',
    subtitle: 'Directional motion blur',
    params: { mode: 'echoTrail', rotation: 25, zoom: 100, trailStrength: 70, mix: 100 },
  },
];

const KALEIDOSCOPE_FRAG = `#version 300 es
precision highp float;

in vec2 v_uv;
out vec4 fragColor;

uniform sampler2D u_image;
uniform sampler2D u_mask;
uniform int u_hasMask;

uniform float u_mode; // 0=kaleidoscope, 1=mirrorTile, 2=radialZoom, 3=echoTrail
uniform float u_segments;
uniform float u_rotRad;
uniform float u_zoom;
uniform float u_trail;
uniform float u_mix;

void main() {
  vec4 orig = texture(u_image, v_uv);
  int mode = int(u_mode + 0.5);
  vec3 col = orig.rgb;

  if (mode == 0) {
    vec2 p = (v_uv - 0.5) / max(0.1, u_zoom);
    float r = length(p);
    float a = atan(p.y, p.x) + u_rotRad;
    float sector = 6.2831853 / max(2.0, u_segments);
    a = mod(a, sector);
    a = abs(a - sector * 0.5);
    vec2 kUv = vec2(cos(a), sin(a)) * r + 0.5;
    col = texture(u_image, clamp(kUv, 0.0, 1.0)).rgb;
  } else if (mode == 1) {
    float c = cos(u_rotRad);
    float s = sin(u_rotRad);
    vec2 p = mat2(c, -s, s, c) * (v_uv - 0.5) / max(0.1, u_zoom) + 0.5;
    vec2 t = p * max(1.0, u_segments);
    vec2 idx = floor(t);
    vec2 f = fract(t);
    if (mod(idx.x, 2.0) > 0.5) f.x = 1.0 - f.x;
    if (mod(idx.y, 2.0) > 0.5) f.y = 1.0 - f.y;
    col = texture(u_image, clamp(f, 0.0, 1.0)).rgb;
  } else if (mode == 2) {
    // 10-tap radial zoom burst
    vec2 dir = v_uv - 0.5;
    vec3 acc = vec3(0.0);
    float totalW = 0.0;
    float spread = 0.25 * u_trail * u_zoom;
    for (int i = 0; i < 10; i++) {
      float t = float(i) / 9.0;
      float w = 1.0 - t * 0.6;
      vec2 suv = clamp(0.5 + dir * (1.0 - t * spread), 0.0, 1.0);
      acc += texture(u_image, suv).rgb * w;
      totalW += w;
    }
    col = acc / totalW;
  } else {
    // 8-tap directional ghost echo trail
    vec2 dir = vec2(cos(u_rotRad), sin(u_rotRad)) * 0.08 * u_trail;
    vec3 acc = orig.rgb;
    float totalW = 1.0;
    for (int i = 1; i <= 7; i++) {
      float t = float(i) / 7.0;
      float w = (1.0 - t * 0.75) * 0.65;
      vec2 suv = clamp(v_uv - dir * t, 0.0, 1.0);
      acc += texture(u_image, suv).rgb * w;
      totalW += w;
    }
    col = acc / totalW;
  }

  float maskVal = (u_hasMask == 1) ? texture(u_mask, v_uv).r : 1.0;
  fragColor = vec4(mix(orig.rgb, col, u_mix * maskVal), orig.a);
}
`;

export const kaleidoscopeEffect: Effect<KaleidoscopeParams> = {
  id: 'kaleidoscope',
  name: 'Kaleidoscope',
  category: 'distort',
  params: KALEIDOSCOPE_SCHEMA,
  defaults: KALEIDOSCOPE_DEFAULTS,
  presets: KALEIDOSCOPE_PRESETS,

  render(ctx: EffectContext<KaleidoscopeParams>): void {
    const { params } = ctx;
    const modeIdx =
      params.mode === 'kaleidoscope'
        ? 0
        : params.mode === 'mirrorTile'
          ? 1
          : params.mode === 'radialZoom'
            ? 2
            : 3;

    runFragmentShader({
      source: ctx.source,
      fragmentSource: KALEIDOSCOPE_FRAG,
      out: ctx.out,
      mask: ctx.mask,
      scope: ctx.scope,
      uniforms: {
        u_mode: modeIdx,
        u_segments: params.segments,
        u_rotRad: (params.rotation * Math.PI) / 180,
        u_zoom: params.zoom / 100,
        u_trail: params.trailStrength / 100,
        u_mix: params.mix / 100,
      },
    });
  },
};
