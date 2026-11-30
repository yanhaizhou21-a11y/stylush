import type { Effect, EffectContext, EffectPreset, ParamSchema } from '../core/types';
import { hexToRgb01, runFragmentShader } from '../core/webgl2';

export interface TypeWarpParams extends Record<string, unknown> {
  text: string;
  mode: 'bulge' | 'pinch' | 'wave' | 'stretch';
  strength: number;
  frequency: number;
  fontSize: number;
  inkColor: string;
  bgOpacity: number;
}

export const TYPE_WARP_DEFAULTS: TypeWarpParams = {
  text: 'LIQUID\nTYPE\nWARP',
  mode: 'bulge',
  strength: 55,
  frequency: 3,
  fontSize: 136,
  inkColor: '#fafafa',
  bgOpacity: 100,
};

export const TYPE_WARP_SCHEMA: ParamSchema<TypeWarpParams> = {
  text: {
    type: 'text',
    group: 'Copy',
    label: 'Headline Text',
    multiline: true,
    rows: 3,
  },
  fontSize: {
    type: 'slider',
    group: 'Copy',
    label: 'Font Size',
    min: 48,
    max: 200,
    step: 2,
    unit: 'px',
  },
  inkColor: {
    type: 'color',
    group: 'Copy',
    label: 'Ink Color',
    swatches: [
      { value: '#fafafa', label: 'WHITE' },
      { value: '#18181b', label: 'INK' },
      { value: '#38bdf8', label: 'CYAN' },
      { value: '#fde047', label: 'ACID' },
    ],
  },
  mode: {
    type: 'segmented',
    group: 'Warp',
    label: 'Distortion Mode',
    options: [
      { value: 'bulge', label: 'Bulge' },
      { value: 'pinch', label: 'Pinch' },
      { value: 'wave', label: 'Wave' },
      { value: 'stretch', label: 'Stretch' },
    ],
  },
  strength: {
    type: 'slider',
    group: 'Warp',
    label: 'Warp Strength',
    min: 0,
    max: 100,
    step: 1,
    unit: '%',
  },
  frequency: {
    type: 'slider',
    group: 'Warp',
    label: 'Wave Cycles',
    min: 1,
    max: 10,
    step: 0.5,
    visibleWhen: (p) => p.mode === 'wave' || p.mode === 'stretch',
  },
  bgOpacity: {
    type: 'slider',
    group: 'Warp',
    label: 'Photo Backdrop Opacity',
    min: 0,
    max: 100,
    step: 1,
    unit: '%',
  },
};

export const TYPE_WARP_PRESETS: ReadonlyArray<EffectPreset<TypeWarpParams>> = [
  {
    id: 'opticalBulge',
    label: 'Optical Bulge',
    subtitle: 'Fisheye lens swell',
    params: { mode: 'bulge', strength: 60, fontSize: 136, inkColor: '#fafafa', bgOpacity: 100 },
  },
  {
    id: 'centerPinch',
    label: 'Center Pinch',
    subtitle: 'Hourglass compression',
    params: { mode: 'pinch', strength: 65, fontSize: 140, inkColor: '#38bdf8', bgOpacity: 100 },
  },
  {
    id: 'flagWave',
    label: 'Flag Wave',
    subtitle: 'Kinetic sine ripple',
    params: { mode: 'wave', strength: 50, frequency: 3, fontSize: 128, inkColor: '#fde047', bgOpacity: 90 },
  },
  {
    id: 'variableStretch',
    label: 'Variable Stretch',
    subtitle: 'Vertical typographic pull',
    params: { mode: 'stretch', strength: 70, frequency: 2, fontSize: 132, inkColor: '#18181b', bgOpacity: 100 },
  },
];

function renderTextCanvas(
  width: number,
  height: number,
  text: string,
  fontSize: number,
): OffscreenCanvas {
  const canvas = new OffscreenCanvas(width, height);
  const ctx = canvas.getContext('2d');
  if (!ctx) return canvas;

  const lines = text
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean);
  const scaleFactor = width / 900;
  const pxSize = Math.max(16, fontSize * scaleFactor);
  const lineH = pxSize * 0.94;

  ctx.clearRect(0, 0, width, height);
  ctx.fillStyle = '#ffffff';
  ctx.font = `700 ${pxSize}px "Inter", system-ui, sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  const totalH = (lines.length - 1) * lineH;
  const startY = height * 0.5 - totalH * 0.5;
  for (let i = 0; i < lines.length; i++) {
    ctx.fillText(lines[i], width * 0.5, startY + i * lineH);
  }
  return canvas;
}

const TYPE_WARP_FRAG = `#version 300 es
precision highp float;

in vec2 v_uv;
out vec4 fragColor;

uniform sampler2D u_image;
uniform sampler2D u_extra;
uniform sampler2D u_mask;
uniform int u_hasMask;

uniform float u_mode; // 0=bulge, 1=pinch, 2=wave, 3=stretch
uniform float u_strength;
uniform float u_freq;
uniform vec3 u_inkColor;
uniform float u_bgOpacity;

void main() {
  vec4 bg = texture(u_image, v_uv);
  vec3 base = mix(vec3(0.035, 0.035, 0.045), bg.rgb, u_bgOpacity);

  int mode = int(u_mode + 0.5);
  vec2 uv = v_uv;

  if (mode == 0 || mode == 1) {
    vec2 p = v_uv - 0.5;
    float r = length(p);
    float maxR = 0.7071;
    if (r < maxR && r > 0.0001) {
      float rn = r / maxR;
      float factor = (mode == 0)
        ? pow(rn, 1.0 + u_strength * 1.15)
        : pow(rn, 1.0 / (1.0 + u_strength * 1.15));
      uv = 0.5 + (p / r) * factor * maxR;
    }
  } else if (mode == 2) {
    uv.y += sin(v_uv.x * u_freq * 6.28318) * u_strength * 0.09;
    uv.x += cos(v_uv.y * u_freq * 3.14159) * u_strength * 0.03;
  } else {
    float pull = sin(v_uv.x * u_freq * 3.14159) * u_strength * 0.38;
    uv.y = 0.5 + (v_uv.y - 0.5) / max(0.25, 1.0 + pull);
  }

  float alpha = 0.0;
  if (uv.x >= 0.0 && uv.x <= 1.0 && uv.y >= 0.0 && uv.y <= 1.0) {
    alpha = texture(u_extra, uv).a;
  }

  vec3 outRgb = mix(base, u_inkColor, alpha);
  float maskVal = (u_hasMask == 1) ? texture(u_mask, v_uv).r : 1.0;
  fragColor = vec4(mix(bg.rgb, outRgb, maskVal), bg.a);
}
`;

export const typeWarpEffect: Effect<TypeWarpParams> = {
  id: 'typeWarp',
  name: 'Type Warp',
  category: 'type',
  params: TYPE_WARP_SCHEMA,
  defaults: TYPE_WARP_DEFAULTS,
  presets: TYPE_WARP_PRESETS,

  render(ctx: EffectContext<TypeWarpParams>): void {
    const { params, out } = ctx;
    const textCanvas = renderTextCanvas(
      out.width,
      out.height,
      params.text,
      params.fontSize,
    );
    const modeIdx =
      params.mode === 'bulge'
        ? 0
        : params.mode === 'pinch'
          ? 1
          : params.mode === 'wave'
            ? 2
            : 3;

    runFragmentShader({
      source: ctx.source,
      fragmentSource: TYPE_WARP_FRAG,
      out,
      mask: ctx.mask,
      scope: ctx.scope,
      extraTexture: textCanvas,
      uniforms: {
        u_mode: modeIdx,
        u_strength: params.strength / 100,
        u_freq: params.frequency,
        u_inkColor: hexToRgb01(params.inkColor),
        u_bgOpacity: params.bgOpacity / 100,
      },
    });
  },
};
