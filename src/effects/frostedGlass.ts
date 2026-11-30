import type { Effect, EffectContext, EffectPreset, ParamSchema } from '../core/types';
import { hexToRgb01, runFragmentShader } from '../core/webgl2';

export interface FrostedGlassParams extends Record<string, unknown> {
  layout: 'card' | 'split' | 'strips' | 'pill';
  frost: number;
  refraction: number;
  tint: string;
  tintOpacity: number;
  borderOpacity: number;
  grain: number;
}

export const FROSTED_GLASS_DEFAULTS: FrostedGlassParams = {
  layout: 'card',
  frost: 8,
  refraction: 14,
  tint: '#e4e4e7',
  tintOpacity: 0.2,
  borderOpacity: 0.55,
  grain: 0.06,
};

export const FROSTED_GLASS_SCHEMA: ParamSchema<FrostedGlassParams> = {
  layout: {
    type: 'segmented',
    group: 'Glass Panel',
    label: 'Panel Layout',
    options: [
      { value: 'card', label: 'Card' },
      { value: 'split', label: 'Split' },
      { value: 'strips', label: 'Fluted' },
      { value: 'pill', label: 'Pill' },
    ],
  },
  frost: {
    type: 'slider',
    group: 'Glass Panel',
    label: 'Frost Blur',
    min: 1,
    max: 18,
    step: 1,
    unit: 'px',
  },
  refraction: {
    type: 'slider',
    group: 'Glass Panel',
    label: 'Refraction',
    min: 0,
    max: 40,
    step: 2,
    unit: 'px',
  },
  tint: {
    type: 'color',
    group: 'Surface & Rim',
    label: 'Glass Tint',
    swatches: [
      { value: '#e4e4e7', label: 'ICE' },
      { value: '#38bdf8', label: 'CYAN' },
      { value: '#09090b', label: 'SMOKE' },
      { value: '#fef08a', label: 'AMBER' },
    ],
  },
  tintOpacity: {
    type: 'slider',
    group: 'Surface & Rim',
    label: 'Tint Opacity',
    min: 0,
    max: 0.6,
    step: 0.05,
    format: (v) => `${Math.round(v * 100)}%`,
  },
  borderOpacity: {
    type: 'slider',
    group: 'Surface & Rim',
    label: 'Specular Rim',
    min: 0,
    max: 1,
    step: 0.05,
    format: (v) => `${Math.round(v * 100)}%`,
  },
  grain: {
    type: 'slider',
    group: 'Surface & Rim',
    label: 'Micro Grain',
    min: 0,
    max: 0.25,
    step: 0.01,
    format: (v) => `${Math.round(v * 400)}%`,
  },
};

export const FROSTED_GLASS_PRESETS: ReadonlyArray<EffectPreset<FrostedGlassParams>> = [
  {
    id: 'studio-card',
    label: 'Studio Card',
    subtitle: 'Centered frosted glass pane with crisp rim',
    params: { layout: 'card', frost: 8, refraction: 14, tint: '#e4e4e7', tintOpacity: 0.2, borderOpacity: 0.55, grain: 0.06 },
  },
  {
    id: 'fluted-strips',
    label: 'Fluted Strips',
    subtitle: 'Architectural vertical ribbed glass',
    params: { layout: 'strips', frost: 6, refraction: 28, tint: '#e4e4e7', tintOpacity: 0.15, borderOpacity: 0.45, grain: 0.04 },
  },
  {
    id: 'split-pane',
    label: 'Split Pane',
    subtitle: 'Right-half frosted editorial overlay',
    params: { layout: 'split', frost: 12, refraction: 10, tint: '#38bdf8', tintOpacity: 0.15, borderOpacity: 0.7, grain: 0.05 },
  },
  {
    id: 'smoked-pill',
    label: 'Smoked Pill',
    subtitle: 'Dark smoked capsule glass lens',
    params: { layout: 'pill', frost: 10, refraction: 20, tint: '#09090b', tintOpacity: 0.35, borderOpacity: 0.65, grain: 0.08 },
  },
];

const FROSTED_FRAG = `#version 300 es
precision highp float;

in vec2 v_uv;
out vec4 fragColor;

uniform sampler2D u_image;
uniform sampler2D u_mask;
uniform int u_hasMask;
uniform vec2 u_resolution;

uniform float u_layout;
uniform float u_frost;
uniform float u_refraction;
uniform vec3 u_tint;
uniform float u_tintOpacity;
uniform float u_borderOpacity;
uniform float u_grain;

float hash21(vec2 p) {
  p = fract(p * vec2(234.34, 435.345));
  p += dot(p, p + 34.23);
  return fract(p.x * p.y);
}

float sdRoundBox(vec2 p, vec2 b, float r) {
  vec2 q = abs(p) - b + r;
  return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r;
}

void main() {
  vec4 sharp = texture(u_image, v_uv);
  vec2 aspect = vec2(u_resolution.x / max(1.0, u_resolution.y), 1.0);
  vec2 p = (v_uv - 0.5) * aspect;

  int layoutMode = int(u_layout + 0.5);
  float d = 1.0;
  vec2 refractDir = vec2(0.0);

  if (layoutMode == 0) {
    // Card
    d = sdRoundBox(p, vec2(0.32 * aspect.x, 0.30), 0.045);
    refractDir = normalize(p + 0.0001) * smoothstep(-0.08, 0.0, d);
  } else if (layoutMode == 1) {
    // Split right half
    d = -(v_uv.x - 0.5);
    refractDir = vec2(-1.0, 0.0) * smoothstep(-0.06, 0.0, d);
  } else if (layoutMode == 2) {
    // Fluted vertical strips
    float cols = 14.0;
    float f = fract(v_uv.x * cols) - 0.5;
    d = abs(f) - 0.44;
    refractDir = vec2(f * 2.0, 0.0);
  } else {
    // Wide pill
    d = sdRoundBox(p, vec2(0.38 * aspect.x, 0.16), 0.15);
    refractDir = normalize(p + 0.0001) * smoothstep(-0.08, 0.0, d);
  }

  float inside = 1.0 - smoothstep(-0.004, 0.004, d);
  float rim = exp(-abs(d) * 260.0) * u_borderOpacity;

  vec2 px = 1.0 / u_resolution;
  vec2 baseUv = clamp(v_uv + refractDir * (u_refraction * px), 0.0, 1.0);

  vec3 blurSum = vec3(0.0);
  float total = 0.0;
  float r = max(1.0, u_frost);
  for (int ix = -2; ix <= 2; ix++) {
    for (int iy = -2; iy <= 2; iy++) {
      vec2 off = vec2(float(ix), float(iy)) * r * 0.6 * px;
      blurSum += texture(u_image, clamp(baseUv + off, 0.0, 1.0)).rgb;
      total += 1.0;
    }
  }
  vec3 frosted = blurSum / max(1.0, total);
  float g = (hash21(v_uv * u_resolution) - 0.5) * u_grain;
  frosted = mix(frosted, u_tint, u_tintOpacity) + g;
  frosted = clamp(frosted + rim * vec3(0.95, 0.98, 1.0), 0.0, 1.0);

  vec3 outRgb = mix(sharp.rgb, frosted, inside);
  outRgb = clamp(outRgb + rim * (1.0 - inside) * 0.5, 0.0, 1.0);

  fragColor = vec4(outRgb, sharp.a);
}
`;

export const frostedGlassEffect: Effect<FrostedGlassParams> = {
  id: 'frostedGlass',
  name: 'Frosted Glass',
  category: 'overlay',
  params: FROSTED_GLASS_SCHEMA,
  defaults: FROSTED_GLASS_DEFAULTS,
  presets: FROSTED_GLASS_PRESETS,
  render(ctx: EffectContext<FrostedGlassParams>): void {
    const p = ctx.params;
    const layoutIdx =
      p.layout === 'card' ? 0 : p.layout === 'split' ? 1 : p.layout === 'strips' ? 2 : 3;

    runFragmentShader({
      source: ctx.source,
      fragmentSource: FROSTED_FRAG,
      out: ctx.out,
      mask: ctx.mask,
      scope: ctx.scope,
      uniforms: {
        u_layout: layoutIdx,
        u_frost: p.frost,
        u_refraction: p.refraction,
        u_tint: hexToRgb01(p.tint),
        u_tintOpacity: p.tintOpacity,
        u_borderOpacity: p.borderOpacity,
        u_grain: p.grain,
      },
    });
  },
};
