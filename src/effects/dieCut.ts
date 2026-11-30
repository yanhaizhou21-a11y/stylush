import type { Effect, EffectContext, EffectPreset, ParamSchema } from '../core/types';
import { hexToRgb01, runFragmentShader } from '../core/webgl2';

export interface DieCutParams extends Record<string, unknown> {
  outlineWidth: number;
  threshold: number;
  outlineColor: string;
  bgColor: string;
  shadowOffset: number;
  shadowOpacity: number;
  vinylGloss: boolean;
}

export const DIE_CUT_DEFAULTS: DieCutParams = {
  outlineWidth: 14,
  threshold: 28,
  outlineColor: '#ffffff',
  bgColor: '#18181b',
  shadowOffset: 10,
  shadowOpacity: 45,
  vinylGloss: true,
};

export const DIE_CUT_SCHEMA: ParamSchema<DieCutParams> = {
  outlineWidth: {
    type: 'slider',
    group: 'Cutout',
    label: 'Sticker Border Width',
    min: 2,
    max: 32,
    step: 1,
    unit: 'px',
  },
  threshold: {
    type: 'slider',
    group: 'Cutout',
    label: 'Backdrop Isolation Threshold',
    min: 5,
    max: 80,
    step: 1,
  },
  outlineColor: {
    type: 'color',
    group: 'Finish',
    label: 'Sticker Paper Border',
    swatches: [
      { value: '#ffffff', label: 'WHITE' },
      { value: '#f4f4f0', label: 'WARM' },
      { value: '#38bdf8', label: 'CYAN' },
      { value: '#fde047', label: 'ACID' },
    ],
  },
  bgColor: {
    type: 'color',
    group: 'Finish',
    label: 'Stage Backing',
    swatches: [
      { value: '#18181b', label: 'ZINC' },
      { value: '#09090b', label: 'VOID' },
      { value: '#f4f4f0', label: 'WARM' },
      { value: '#0284c7', label: 'BLUE' },
    ],
  },
  shadowOffset: {
    type: 'slider',
    group: 'Finish',
    label: 'Drop Shadow Offset',
    min: 0,
    max: 24,
    step: 1,
    unit: 'px',
  },
  shadowOpacity: {
    type: 'slider',
    group: 'Finish',
    label: 'Shadow Opacity',
    min: 0,
    max: 80,
    step: 1,
    unit: '%',
  },
  vinylGloss: {
    type: 'toggle',
    group: 'Finish',
    label: 'Vinyl Specular Sheen',
  },
};

export const DIE_CUT_PRESETS: ReadonlyArray<EffectPreset<DieCutParams>> = [
  {
    id: 'classicVinyl',
    label: 'Classic White Die-Cut',
    subtitle: 'Matte vinyl sticker',
    params: {
      outlineWidth: 14,
      threshold: 28,
      outlineColor: '#ffffff',
      bgColor: '#18181b',
      shadowOffset: 10,
      shadowOpacity: 45,
      vinylGloss: true,
    },
  },
  {
    id: 'acidSticker',
    label: 'Acid Yellow Cut',
    subtitle: 'High-vis street sticker',
    params: {
      outlineWidth: 18,
      threshold: 30,
      outlineColor: '#fde047',
      bgColor: '#09090b',
      shadowOffset: 14,
      shadowOpacity: 60,
      vinylGloss: true,
    },
  },
  {
    id: 'editorialProof',
    label: 'Editorial Proof',
    subtitle: 'Clean paper cutout',
    params: {
      outlineWidth: 10,
      threshold: 26,
      outlineColor: '#f4f4f0',
      bgColor: '#0284c7',
      shadowOffset: 8,
      shadowOpacity: 35,
      vinylGloss: false,
    },
  },
  {
    id: 'cyanBadge',
    label: 'Cyan Badge',
    subtitle: 'Tight die-cut border',
    params: {
      outlineWidth: 8,
      threshold: 32,
      outlineColor: '#38bdf8',
      bgColor: '#09090b',
      shadowOffset: 6,
      shadowOpacity: 50,
      vinylGloss: true,
    },
  },
];

const DIE_CUT_FRAG = `#version 300 es
precision highp float;

in vec2 v_uv;
out vec4 fragColor;

uniform sampler2D u_image;
uniform sampler2D u_mask;
uniform int u_hasMask;
uniform vec2 u_resolution;

uniform float u_outlineWidth;
uniform float u_threshold;
uniform vec3 u_outlineColor;
uniform vec3 u_bgColor;
uniform float u_shadowOffset;
uniform float u_shadowOpacity;
uniform float u_vinylGloss;

float subjectMask(vec2 uv) {
  vec2 cuv = clamp(uv, 0.0, 1.0);
  if (u_hasMask == 1) {
    return step(0.5, texture(u_mask, cuv).r);
  }
  // Estimate backdrop color from image corners
  vec3 bg = (
    texture(u_image, vec2(0.02, 0.02)).rgb +
    texture(u_image, vec2(0.98, 0.02)).rgb +
    texture(u_image, vec2(0.02, 0.98)).rgb +
    texture(u_image, vec2(0.98, 0.98)).rgb
  ) * 0.25;
  vec3 c = texture(u_image, cuv).rgb;
  float d = length(c - bg);
  return smoothstep(u_threshold * 0.85, u_threshold * 1.15, d);
}

float dilatedMask(vec2 uv, float radiusPx) {
  if (radiusPx <= 0.5) return subjectMask(uv);
  float m = subjectMask(uv);
  vec2 px = radiusPx / u_resolution;
  for (int i = 0; i < 16; i++) {
    float a = float(i) * 0.3926991;
    vec2 dir = vec2(cos(a), sin(a));
    m = max(m, subjectMask(uv + dir * px));
    m = max(m, subjectMask(uv + dir * px * 0.55));
  }
  return m;
}

void main() {
  vec4 orig = texture(u_image, v_uv);
  float subj = subjectMask(v_uv);
  float border = dilatedMask(v_uv, u_outlineWidth);

  vec2 shadowUv = v_uv - vec2(u_shadowOffset) / u_resolution;
  float shadow = dilatedMask(shadowUv, u_outlineWidth);

  vec3 col = u_bgColor;
  col = mix(col, col * (1.0 - u_shadowOpacity), shadow * (1.0 - border));
  col = mix(col, u_outlineColor, border);
  col = mix(col, orig.rgb, subj);

  if (u_vinylGloss > 0.5 && border > 0.2) {
    float diag = sin((v_uv.x * 1.4 + v_uv.y * 0.8) * 9.0);
    float sheen = smoothstep(0.75, 0.98, diag) * 0.14;
    col = clamp(col + sheen * border, 0.0, 1.0);
  }

  fragColor = vec4(col, 1.0);
}
`;

export const dieCutEffect: Effect<DieCutParams> = {
  id: 'dieCut',
  name: 'Die-Cut Sticker',
  category: 'overlay',
  params: DIE_CUT_SCHEMA,
  defaults: DIE_CUT_DEFAULTS,
  presets: DIE_CUT_PRESETS,

  render(ctx: EffectContext<DieCutParams>): void {
    const { params } = ctx;
    runFragmentShader({
      source: ctx.source,
      fragmentSource: DIE_CUT_FRAG,
      out: ctx.out,
      mask: ctx.mask,
      scope: ctx.scope,
      uniforms: {
        u_outlineWidth: params.outlineWidth,
        u_threshold: params.threshold / 100,
        u_outlineColor: hexToRgb01(params.outlineColor),
        u_bgColor: hexToRgb01(params.bgColor),
        u_shadowOffset: params.shadowOffset,
        u_shadowOpacity: params.shadowOpacity / 100,
        u_vinylGloss: params.vinylGloss ? 1 : 0,
      },
    });
  },
};
