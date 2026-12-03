import type { Effect, EffectContext, EffectPreset, ParamSchema } from '../core/types';
import { type GlUniformValue, hexToRgb01, runFragmentShader } from '../core/webgl2';

export type TypeWarpMode =
  | 'bulge'
  | 'pinch'
  | 'wave'
  | 'stretch'
  | 'swirl'
  | 'arc'
  | 'perspective';

export interface TypeWarpParams extends Record<string, unknown> {
  text: string;
  fontFamily: 'Inter' | 'JetBrains Mono';
  fontSize: number;
  lineHeight: number;
  letterSpacing: number;
  inkColor: string;
  strokeOnly: boolean;
  strokeWidth: number;
  mode: TypeWarpMode;
  strength: number;
  frequency: number;
  phase: number;
  angle: number;
  centerX: number;
  centerY: number;
  chromaticOffset: number;
  bgOpacity: number;
  bgColor: string;
}

export const TYPE_WARP_DEFAULTS: TypeWarpParams = {
  text: 'LIQUID\nTYPE\nWARP',
  fontFamily: 'Inter',
  fontSize: 136,
  lineHeight: 0.95,
  letterSpacing: 0,
  inkColor: '#fafafa',
  strokeOnly: false,
  strokeWidth: 2,
  mode: 'bulge',
  strength: 55,
  frequency: 3,
  phase: 0,
  angle: 0,
  centerX: 50,
  centerY: 50,
  chromaticOffset: 0,
  bgOpacity: 100,
  bgColor: '#09090b',
};

export const TYPE_WARP_SCHEMA: ParamSchema<TypeWarpParams> = {
  text: {
    type: 'text',
    group: 'Copy',
    label: 'Headline Text',
    multiline: true,
    rows: 3,
  },
  fontFamily: {
    type: 'segmented',
    group: 'Copy',
    label: 'Typeface',
    options: [
      { value: 'Inter', label: 'Inter' },
      { value: 'JetBrains Mono', label: 'JetBrains Mono' },
    ],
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
  lineHeight: {
    type: 'slider',
    group: 'Copy',
    label: 'Line Height',
    min: 0.75,
    max: 1.4,
    step: 0.05,
    format: (v) => `${v.toFixed(2)}×`,
  },
  letterSpacing: {
    type: 'slider',
    group: 'Copy',
    label: 'Letter Spacing',
    min: -8,
    max: 30,
    step: 1,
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
  strokeOnly: {
    type: 'toggle',
    group: 'Copy',
    label: 'Stroke Only',
  },
  strokeWidth: {
    type: 'slider',
    group: 'Copy',
    label: 'Stroke Width',
    min: 1,
    max: 6,
    step: 0.5,
    unit: 'px',
    visibleWhen: (p) => Boolean(p.strokeOnly),
  },
  mode: {
    type: 'select',
    group: 'Warp',
    label: 'Distortion Mode',
    options: [
      { value: 'bulge', label: 'Bulge' },
      { value: 'pinch', label: 'Pinch' },
      { value: 'wave', label: 'Wave' },
      { value: 'stretch', label: 'Stretch' },
      { value: 'swirl', label: 'Swirl' },
      { value: 'arc', label: 'Arc' },
      { value: 'perspective', label: 'Perspective' },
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
  phase: {
    type: 'slider',
    group: 'Warp',
    label: 'Phase',
    min: 0,
    max: 360,
    step: 5,
    unit: '°',
    visibleWhen: (p) => p.mode === 'wave' || p.mode === 'stretch' || p.mode === 'arc',
  },
  angle: {
    type: 'slider',
    group: 'Warp',
    label: 'Angle',
    min: 0,
    max: 360,
    step: 5,
    unit: '°',
    visibleWhen: (p) =>
      p.mode === 'wave' || p.mode === 'stretch' || p.mode === 'arc' || p.mode === 'perspective',
  },
  centerX: {
    type: 'slider',
    group: 'Warp',
    label: 'Center X',
    min: 15,
    max: 85,
    step: 1,
    unit: '%',
    visibleWhen: (p) => p.mode === 'bulge' || p.mode === 'pinch' || p.mode === 'swirl',
  },
  centerY: {
    type: 'slider',
    group: 'Warp',
    label: 'Center Y',
    min: 15,
    max: 85,
    step: 1,
    unit: '%',
    visibleWhen: (p) => p.mode === 'bulge' || p.mode === 'pinch' || p.mode === 'swirl',
  },
  chromaticOffset: {
    type: 'slider',
    group: 'Warp',
    label: 'Chromatic Fringe',
    min: 0,
    max: 12,
    step: 0.5,
    unit: 'px',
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
  bgColor: {
    type: 'color',
    group: 'Warp',
    label: 'Backdrop Color',
    visibleWhen: (p) => Number(p.bgOpacity) < 100,
    swatches: [
      { value: '#09090b', label: 'VOID' },
      { value: '#f4f4f0', label: 'WARM' },
      { value: '#1e1b4b', label: 'INDIGO' },
      { value: '#18181b', label: 'INK' },
    ],
  },
};

export const TYPE_WARP_PRESETS: ReadonlyArray<EffectPreset<TypeWarpParams>> = [
  {
    id: 'opticalBulge',
    label: 'Optical Bulge',
    subtitle: 'Fisheye lens swell',
    params: {
      mode: 'bulge',
      strength: 60,
      centerX: 50,
      centerY: 50,
      fontSize: 136,
      inkColor: '#fafafa',
      strokeOnly: false,
      chromaticOffset: 0,
      bgOpacity: 100,
    },
  },
  {
    id: 'vortexSwirl',
    label: 'Vortex Swirl',
    subtitle: 'Spiral radial twist',
    params: {
      mode: 'swirl',
      strength: 65,
      centerX: 50,
      centerY: 50,
      fontSize: 132,
      inkColor: '#38bdf8',
      chromaticOffset: 2.5,
      bgOpacity: 85,
      bgColor: '#09090b',
    },
  },
  {
    id: 'kineticArc',
    label: 'Kinetic Arc',
    subtitle: 'Bent headline arch',
    params: {
      mode: 'arc',
      strength: 70,
      phase: 0,
      angle: 0,
      fontSize: 128,
      inkColor: '#fafafa',
      strokeOnly: true,
      strokeWidth: 2.5,
      bgOpacity: 100,
    },
  },
  {
    id: 'perspectiveTilt',
    label: 'Perspective Tilt',
    subtitle: 'Keystone depth plane',
    params: {
      mode: 'perspective',
      strength: 75,
      angle: 350,
      fontFamily: 'JetBrains Mono',
      fontSize: 124,
      inkColor: '#fde047',
      chromaticOffset: 1.5,
      bgOpacity: 90,
      bgColor: '#09090b',
    },
  },
  {
    id: 'flagWave',
    label: 'Flag Wave',
    subtitle: 'Kinetic sine ripple',
    params: {
      mode: 'wave',
      strength: 50,
      frequency: 3,
      phase: 45,
      angle: 0,
      fontSize: 128,
      inkColor: '#fde047',
      bgOpacity: 90,
      bgColor: '#09090b',
    },
  },
  {
    id: 'variableStretch',
    label: 'Variable Stretch',
    subtitle: 'Vertical typographic pull',
    params: {
      mode: 'stretch',
      strength: 70,
      frequency: 2,
      phase: 0,
      angle: 0,
      fontSize: 132,
      inkColor: '#18181b',
      bgOpacity: 100,
    },
  },
];

const MODE_INDEX_MAP: Record<TypeWarpMode, number> = {
  bulge: 0,
  pinch: 1,
  wave: 2,
  stretch: 3,
  swirl: 4,
  arc: 5,
  perspective: 6,
};

export interface TypeWarpUniforms extends Record<string, GlUniformValue> {
  u_mode: number;
  u_strength: number;
  u_freq: number;
  u_phaseRad: number;
  u_angleRad: number;
  u_centerX: number;
  u_centerY: number;
  u_chromatic: number;
  u_inkColor: [number, number, number];
  u_bgColor: [number, number, number];
  u_bgOpacity: number;
}

export function buildTypeWarpUniforms(params: TypeWarpParams): TypeWarpUniforms {
  const modeIdx = MODE_INDEX_MAP[params.mode] ?? 0;
  return {
    u_mode: modeIdx,
    u_strength: Math.max(0, Math.min(1, params.strength / 100)),
    u_freq: Math.max(1, Math.min(10, params.frequency)),
    u_phaseRad: (params.phase * Math.PI) / 180,
    u_angleRad: (params.angle * Math.PI) / 180,
    u_centerX: Math.max(0.15, Math.min(0.85, params.centerX / 100)),
    u_centerY: Math.max(0.15, Math.min(0.85, params.centerY / 100)),
    u_chromatic: Math.max(0, Math.min(12, params.chromaticOffset)),
    u_inkColor: hexToRgb01(params.inkColor),
    u_bgColor: hexToRgb01(params.bgColor),
    u_bgOpacity: Math.max(0, Math.min(1, params.bgOpacity / 100)),
  };
}

function drawTrackedLine(
  ctx: OffscreenCanvasRenderingContext2D,
  line: string,
  centerX: number,
  y: number,
  tracking: number,
  strokeOnly: boolean,
): void {
  if (Math.abs(tracking) < 0.01) {
    ctx.textAlign = 'center';
    if (strokeOnly) {
      ctx.strokeText(line, centerX, y);
    } else {
      ctx.fillText(line, centerX, y);
    }
    return;
  }

  const chars = [...line];
  if (chars.length === 0) return;

  const widths = chars.map((ch) => ctx.measureText(ch).width);
  const totalWidth =
    widths.reduce((sum, w) => sum + w, 0) + tracking * Math.max(0, chars.length - 1);

  ctx.textAlign = 'left';
  let cursorX = centerX - totalWidth * 0.5;
  for (let i = 0; i < chars.length; i++) {
    if (strokeOnly) {
      ctx.strokeText(chars[i], cursorX, y);
    } else {
      ctx.fillText(chars[i], cursorX, y);
    }
    cursorX += widths[i] + tracking;
  }
}

function renderTextCanvas(
  width: number,
  height: number,
  params: TypeWarpParams,
): OffscreenCanvas {
  const canvas = new OffscreenCanvas(width, height);
  const ctx = canvas.getContext('2d');
  if (!ctx) return canvas;

  const lines = params.text
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean);
  const scaleFactor = width / 900;
  const pxSize = Math.max(16, params.fontSize * scaleFactor);
  const lineH = pxSize * params.lineHeight;
  const tracking = params.letterSpacing * scaleFactor;
  const fontStack =
    params.fontFamily === 'JetBrains Mono'
      ? '"JetBrains Mono", ui-monospace, monospace'
      : '"Inter", system-ui, sans-serif';

  ctx.clearRect(0, 0, width, height);
  ctx.font = `700 ${pxSize}px ${fontStack}`;
  ctx.textBaseline = 'middle';

  if (params.strokeOnly) {
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = Math.max(1, params.strokeWidth * scaleFactor);
    ctx.lineJoin = 'round';
    ctx.miterLimit = 2;
  } else {
    ctx.fillStyle = '#ffffff';
  }

  const totalH = (lines.length - 1) * lineH;
  const startY = height * 0.5 - totalH * 0.5;
  for (let i = 0; i < lines.length; i++) {
    drawTrackedLine(ctx, lines[i], width * 0.5, startY + i * lineH, tracking, params.strokeOnly);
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
uniform vec2 u_resolution;

uniform float u_mode; // 0=bulge, 1=pinch, 2=wave, 3=stretch, 4=swirl, 5=arc, 6=perspective
uniform float u_strength;
uniform float u_freq;
uniform float u_phaseRad;
uniform float u_angleRad;
uniform float u_centerX;
uniform float u_centerY;
uniform float u_chromatic;
uniform vec3 u_inkColor;
uniform vec3 u_bgColor;
uniform float u_bgOpacity;

vec2 rotate2d(vec2 p, float a) {
  float c = cos(a);
  float s = sin(a);
  return vec2(p.x * c - p.y * s, p.x * s + p.y * c);
}

float sampleText(vec2 coord) {
  if (coord.x < 0.0 || coord.x > 1.0 || coord.y < 0.0 || coord.y > 1.0) {
    return 0.0;
  }
  return texture(u_extra, coord).a;
}

void main() {
  vec4 bg = texture(u_image, v_uv);
  vec3 base = mix(u_bgColor, bg.rgb, u_bgOpacity);

  int mode = int(u_mode + 0.5);
  vec2 uv = v_uv;

  if (mode == 0 || mode == 1) {
    vec2 center = vec2(u_centerX, u_centerY);
    vec2 p = v_uv - center;
    float r = length(p);
    float maxR = 0.7071;
    if (r < maxR && r > 0.0001) {
      float rn = max(r / maxR, 0.0001);
      float factor = (mode == 0)
        ? pow(rn, 1.0 + u_strength * 1.15)
        : pow(rn, 1.0 / (1.0 + u_strength * 1.15));
      uv = center + (p / r) * factor * maxR;
    }
  } else if (mode == 4) {
    vec2 center = vec2(u_centerX, u_centerY);
    vec2 p = v_uv - center;
    float r = length(p);
    float maxR = 0.7071;
    if (r < maxR && r > 0.0001) {
      float t = max(1.0 - r / maxR, 0.0001);
      float theta = pow(t, 1.6) * u_strength * 3.14159;
      uv = center + rotate2d(p, theta);
    }
  } else {
    vec2 rp = rotate2d(v_uv - 0.5, -u_angleRad) + 0.5;
    vec2 w = rp;

    if (mode == 2) {
      w.y += sin(rp.x * u_freq * 6.28318 + u_phaseRad) * u_strength * 0.09;
      w.x += cos(rp.y * u_freq * 3.14159 + u_phaseRad) * u_strength * 0.03;
    } else if (mode == 3) {
      float pull = sin(rp.x * u_freq * 3.14159 + u_phaseRad) * u_strength * 0.38;
      w.y = 0.5 + (rp.y - 0.5) / max(0.25, 1.0 + pull);
    } else if (mode == 5) {
      float dx = rp.x - 0.5;
      float bend = (dx * dx * 4.0 - 0.35) * u_strength * 0.45 * cos(u_phaseRad);
      w.y += bend;
    } else {
      float tilt = u_strength * 0.55;
      float dy = rp.y - 0.5;
      float scaleX = max(0.25, 1.0 + dy * tilt);
      float scaleY = max(0.35, 1.0 + dy * tilt * 0.45);
      w.x = 0.5 + (rp.x - 0.5) / scaleX;
      w.y = 0.5 + dy / scaleY;
    }

    uv = rotate2d(w - 0.5, u_angleRad) + 0.5;
  }

  vec3 outRgb;
  if (u_chromatic > 0.001) {
    vec2 shiftDir = vec2(cos(u_angleRad), sin(u_angleRad));
    vec2 shift = shiftDir * (u_chromatic / max(u_resolution, vec2(1.0)));
    float aR = sampleText(uv + shift);
    float aG = sampleText(uv);
    float aB = sampleText(uv - shift);
    outRgb = vec3(
      mix(base.r, u_inkColor.r, aR),
      mix(base.g, u_inkColor.g, aG),
      mix(base.b, u_inkColor.b, aB)
    );
  } else {
    float alpha = sampleText(uv);
    outRgb = mix(base, u_inkColor, alpha);
  }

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
    const textCanvas = renderTextCanvas(out.width, out.height, params);

    runFragmentShader({
      source: ctx.source,
      fragmentSource: TYPE_WARP_FRAG,
      out,
      mask: ctx.mask,
      scope: ctx.scope,
      extraTexture: textCanvas,
      uniforms: buildTypeWarpUniforms(params),
    });
  },
};
