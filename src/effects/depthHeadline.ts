import type { Effect, EffectContext, EffectPreset, ParamSchema } from '../core/types';
import { runFragmentShader } from '../core/webgl2';

export type DepthFontFamily = 'Inter' | 'JetBrains Mono';
export type DepthKickerPos = 'top' | 'bottom';
export type DepthBlendMode = 'normal' | 'screen' | 'overlay' | 'difference';

export interface DepthHeadlineParams extends Record<string, unknown> {
  text: string;
  subtext: string;
  fontFamily: DepthFontFamily;
  fontSize: number;
  lineHeight: number;
  xPos: number;
  yPos: number;
  kickerPos: DepthKickerPos;
  tracking: number;
  headlineColor: string;
  blendMode: DepthBlendMode;
  frontOutline: number;
  frontOutlineColor: string;
  subjectShadow: number;
  threshold: number;
  edgeSoftness: number;
  centerPrior: number;
  depthMix: number;
  backdropDim: number;
  previewMask: boolean;
}

export const DEPTH_HEADLINE_DEFAULTS: DepthHeadlineParams = {
  text: 'ARCHIVE\nISSUE 09',
  subtext: 'STYLUSH EDITORIAL // SUBJECT DEPTH',
  fontFamily: 'Inter',
  fontSize: 156,
  lineHeight: 0.9,
  xPos: 50,
  yPos: 42,
  kickerPos: 'top',
  tracking: -0.04,
  headlineColor: '#fafafa',
  blendMode: 'normal',
  frontOutline: 0,
  frontOutlineColor: '#fafafa',
  subjectShadow: 35,
  threshold: 0.22,
  edgeSoftness: 0.14,
  centerPrior: 50,
  depthMix: 1,
  backdropDim: 14,
  previewMask: false,
};

export const DEPTH_HEADLINE_SCHEMA: ParamSchema<DepthHeadlineParams> = {
  text: {
    type: 'text',
    group: 'Editorial Type',
    label: 'Cover Headline',
    multiline: true,
    rows: 2,
  },
  subtext: {
    type: 'text',
    group: 'Editorial Type',
    label: 'Kicker Subtext',
    multiline: false,
  },
  fontFamily: {
    type: 'segmented',
    group: 'Editorial Type',
    label: 'Typeface',
    options: [
      { value: 'Inter', label: 'Inter' },
      { value: 'JetBrains Mono', label: 'JetBrains Mono' },
    ],
  },
  fontSize: {
    type: 'slider',
    group: 'Editorial Type',
    label: 'Font Size',
    min: 48,
    max: 260,
    step: 2,
    unit: 'px',
  },
  lineHeight: {
    type: 'slider',
    group: 'Editorial Type',
    label: 'Line Height',
    min: 0.75,
    max: 1.35,
    step: 0.05,
    format: (v) => v.toFixed(2),
  },
  xPos: {
    type: 'slider',
    group: 'Editorial Type',
    label: 'Horizontal Position',
    min: 15,
    max: 85,
    step: 1,
    unit: '%',
  },
  yPos: {
    type: 'slider',
    group: 'Editorial Type',
    label: 'Vertical Position',
    min: 15,
    max: 85,
    step: 1,
    unit: '%',
  },
  kickerPos: {
    type: 'segmented',
    group: 'Editorial Type',
    label: 'Kicker Position',
    options: [
      { value: 'top', label: 'Top' },
      { value: 'bottom', label: 'Bottom' },
    ],
  },
  tracking: {
    type: 'slider',
    group: 'Editorial Type',
    label: 'Letter Tracking',
    min: -0.1,
    max: 0.3,
    step: 0.01,
    format: (v) => `${v >= 0 ? '+' : ''}${v.toFixed(2)}em`,
  },
  headlineColor: {
    type: 'color',
    group: 'Palette',
    label: 'Headline Ink',
    swatches: [
      { value: '#fafafa', label: 'PAPER' },
      { value: '#facc15', label: 'ACID' },
      { value: '#ef4444', label: 'SIGNAL' },
      { value: '#38bdf8', label: 'SKY' },
    ],
  },
  blendMode: {
    type: 'select',
    group: 'Palette',
    label: 'Type Blend',
    options: [
      { value: 'normal', label: 'Normal' },
      { value: 'screen', label: 'Screen' },
      { value: 'overlay', label: 'Overlay' },
      { value: 'difference', label: 'Difference' },
    ],
  },
  frontOutline: {
    type: 'slider',
    group: 'Palette',
    label: 'Front Outline',
    min: 0,
    max: 4,
    step: 0.5,
    unit: 'px',
    format: (v) => `${v.toFixed(1)}px`,
  },
  frontOutlineColor: {
    type: 'color',
    group: 'Palette',
    label: 'Outline Color',
    visibleWhen: (p) => Number(p.frontOutline) > 0,
    swatches: [
      { value: '#fafafa', label: 'PAPER' },
      { value: '#facc15', label: 'ACID' },
      { value: '#ef4444', label: 'SIGNAL' },
      { value: '#09090b', label: 'INK' },
    ],
  },
  subjectShadow: {
    type: 'slider',
    group: 'Subject Mask',
    label: 'Subject Shadow',
    min: 0,
    max: 100,
    step: 5,
    unit: '%',
  },
  threshold: {
    type: 'slider',
    group: 'Subject Mask',
    label: 'Cutout Threshold',
    min: 0.05,
    max: 0.65,
    step: 0.01,
    format: (v) => v.toFixed(2),
  },
  edgeSoftness: {
    type: 'slider',
    group: 'Subject Mask',
    label: 'Edge Softness',
    min: 0.02,
    max: 0.35,
    step: 0.01,
    format: (v) => v.toFixed(2),
  },
  centerPrior: {
    type: 'slider',
    group: 'Subject Mask',
    label: 'Center Prior',
    min: 0,
    max: 100,
    step: 5,
    unit: '%',
  },
  depthMix: {
    type: 'slider',
    group: 'Subject Mask',
    label: 'Subject Overlap',
    min: 0,
    max: 1,
    step: 0.05,
    format: (v) => `${Math.round(v * 100)}%`,
  },
  backdropDim: {
    type: 'slider',
    group: 'Subject Mask',
    label: 'Backdrop Dim',
    min: 0,
    max: 60,
    step: 2,
    unit: '%',
  },
  previewMask: {
    type: 'toggle',
    group: 'Subject Mask',
    label: 'Preview Cutout Mask',
  },
};

export const DEPTH_HEADLINE_PRESETS: ReadonlyArray<EffectPreset<DepthHeadlineParams>> = [
  {
    id: 'vogue-paper',
    label: 'Editorial Paper',
    subtitle: 'Crisp white serif-scale sans behind subject',
    params: {
      fontFamily: 'Inter',
      fontSize: 156,
      lineHeight: 0.9,
      xPos: 50,
      yPos: 42,
      kickerPos: 'top',
      tracking: -0.04,
      headlineColor: '#fafafa',
      blendMode: 'normal',
      frontOutline: 0,
      subjectShadow: 35,
      threshold: 0.22,
      edgeSoftness: 0.14,
      centerPrior: 50,
      depthMix: 1,
      backdropDim: 14,
      previewMask: false,
    },
  },
  {
    id: 'outline-over-subject',
    label: 'Outline Over Subject',
    subtitle: 'Dual-layer magazine stroke in front of cutout',
    params: {
      fontFamily: 'Inter',
      fontSize: 164,
      lineHeight: 0.85,
      xPos: 50,
      yPos: 44,
      kickerPos: 'top',
      tracking: -0.05,
      headlineColor: '#fafafa',
      blendMode: 'normal',
      frontOutline: 2,
      frontOutlineColor: '#fafafa',
      subjectShadow: 45,
      threshold: 0.22,
      edgeSoftness: 0.12,
      centerPrior: 50,
      depthMix: 1,
      backdropDim: 18,
      previewMask: false,
    },
  },
  {
    id: 'acid-cover',
    label: 'Acid Cover',
    subtitle: 'High-impact yellow masthead',
    params: {
      fontFamily: 'Inter',
      fontSize: 172,
      lineHeight: 0.9,
      xPos: 50,
      yPos: 34,
      kickerPos: 'top',
      tracking: -0.06,
      headlineColor: '#facc15',
      blendMode: 'normal',
      frontOutline: 0,
      subjectShadow: 40,
      threshold: 0.2,
      edgeSoftness: 0.14,
      centerPrior: 50,
      depthMix: 1,
      backdropDim: 16,
      previewMask: false,
    },
  },
  {
    id: 'signal-split',
    label: 'Signal Red',
    subtitle: 'Red cover type tucked behind foreground',
    params: {
      fontFamily: 'JetBrains Mono',
      fontSize: 144,
      lineHeight: 0.95,
      xPos: 50,
      yPos: 54,
      kickerPos: 'bottom',
      tracking: 0.02,
      headlineColor: '#ef4444',
      blendMode: 'normal',
      frontOutline: 1.5,
      frontOutlineColor: '#ef4444',
      subjectShadow: 35,
      threshold: 0.24,
      edgeSoftness: 0.14,
      centerPrior: 50,
      depthMix: 0.95,
      backdropDim: 14,
      previewMask: false,
    },
  },
  {
    id: 'difference-editorial',
    label: 'Difference Editorial',
    subtitle: 'Inverted blend mode masthead behind cutout',
    params: {
      fontFamily: 'Inter',
      fontSize: 168,
      lineHeight: 0.85,
      xPos: 50,
      yPos: 48,
      kickerPos: 'bottom',
      tracking: -0.04,
      headlineColor: '#fafafa',
      blendMode: 'difference',
      frontOutline: 0,
      subjectShadow: 25,
      threshold: 0.22,
      edgeSoftness: 0.14,
      centerPrior: 50,
      depthMix: 1,
      backdropDim: 8,
      previewMask: false,
    },
  },
  {
    id: 'ghost-overlay',
    label: 'Translucent Depth',
    subtitle: 'Soft 60% subject overlap over headline',
    params: {
      fontFamily: 'Inter',
      fontSize: 164,
      lineHeight: 0.9,
      xPos: 50,
      yPos: 45,
      kickerPos: 'top',
      tracking: -0.03,
      headlineColor: '#38bdf8',
      blendMode: 'screen',
      frontOutline: 0,
      subjectShadow: 20,
      threshold: 0.18,
      edgeSoftness: 0.18,
      centerPrior: 50,
      depthMix: 0.6,
      backdropDim: 14,
      previewMask: false,
    },
  },
];

const SUBJECT_CUTOUT_FRAG = `#version 300 es
precision highp float;

in vec2 v_uv;
out vec4 fragColor;

uniform sampler2D u_image;
uniform sampler2D u_mask;
uniform int u_hasMask;
uniform float u_threshold;
uniform float u_softness;
uniform float u_centerPrior;
uniform float u_previewMask;

void main() {
  vec4 src = texture(u_image, v_uv);
  float alpha = 0.0;

  if (u_hasMask == 1) {
    float m = texture(u_mask, v_uv).r;
    float lo = u_threshold * 0.7;
    float hi = min(0.99, lo + max(0.01, u_softness));
    alpha = smoothstep(lo, hi, m);
  } else {
    // Perimeter-color-distance saliency fallback when no worker mask is attached
    vec3 bg0 = texture(u_image, vec2(0.03, 0.03)).rgb;
    vec3 bg1 = texture(u_image, vec2(0.97, 0.03)).rgb;
    vec3 bg2 = texture(u_image, vec2(0.03, 0.97)).rgb;
    vec3 bg3 = texture(u_image, vec2(0.97, 0.97)).rgb;
    vec3 bg4 = texture(u_image, vec2(0.50, 0.03)).rgb;
    vec3 bg5 = texture(u_image, vec2(0.03, 0.50)).rgb;
    vec3 bg6 = texture(u_image, vec2(0.97, 0.50)).rgb;
    vec3 bg7 = texture(u_image, vec2(0.50, 0.97)).rgb;

    float dMin = min(
      min(distance(src.rgb, bg0), distance(src.rgb, bg1)),
      min(distance(src.rgb, bg2), distance(src.rgb, bg3))
    );
    float dEdge = min(
      min(distance(src.rgb, bg4), distance(src.rgb, bg5)),
      min(distance(src.rgb, bg6), distance(src.rgb, bg7))
    );
    float dist = mix(dMin, dEdge, 0.45);

    vec2 centered = (v_uv - 0.5) * vec2(1.1, 0.95);
    float centerPrior = 1.0 - smoothstep(0.28, 0.75, length(centered));
    float score = dist + centerPrior * (u_centerPrior * 0.28);

    alpha = smoothstep(u_threshold, u_threshold + max(0.01, u_softness), score);
  }

  if (u_previewMask > 0.5) {
    fragColor = vec4(0.22, 0.74, 0.97, alpha * 0.65);
    return;
  }

  fragColor = vec4(src.rgb, src.a * alpha);
}
`;

export interface DepthCutoutUniforms extends Record<string, number> {
  u_threshold: number;
  u_softness: number;
  u_centerPrior: number;
  u_previewMask: number;
}

export function buildDepthCutoutUniforms(
  params: Pick<DepthHeadlineParams, 'threshold' | 'edgeSoftness' | 'centerPrior' | 'previewMask'>,
): DepthCutoutUniforms {
  return {
    u_threshold: params.threshold,
    u_softness: Math.max(0.01, params.edgeSoftness),
    u_centerPrior: Math.max(0, Math.min(1, params.centerPrior / 100)),
    u_previewMask: params.previewMask ? 1 : 0,
  };
}

export interface DepthHeadlineLayout {
  scale: number;
  pxSize: number;
  lineH: number;
  lines: string[];
  centerX: number;
  centerY: number;
  startY: number;
  endY: number;
  subtext: string;
  subSize: number;
  kickerY: number;
  kickerPos: DepthKickerPos;
}

export function computeDepthHeadlineLayout(
  width: number,
  height: number,
  params: Pick<
    DepthHeadlineParams,
    'text' | 'subtext' | 'fontSize' | 'lineHeight' | 'xPos' | 'yPos' | 'kickerPos'
  >,
): DepthHeadlineLayout {
  const scale = width / 900;
  const pxSize = Math.max(18, params.fontSize * scale);
  const lineH = pxSize * params.lineHeight;
  const lines = params.text
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean);
  const lineCount = Math.max(1, lines.length);
  const centerX = (params.xPos / 100) * width;
  const centerY = (params.yPos / 100) * height;
  const startY = centerY - ((lineCount - 1) * lineH) * 0.5;
  const endY = startY + (lineCount - 1) * lineH;
  const subtext = params.subtext.trim();
  const subSize = Math.max(10, 14 * scale);
  const kickerY = params.kickerPos === 'bottom' ? endY + lineH * 0.68 : startY - lineH * 0.68;

  return {
    scale,
    pxSize,
    lineH,
    lines,
    centerX,
    centerY,
    startY,
    endY,
    subtext,
    subSize,
    kickerY,
    kickerPos: params.kickerPos,
  };
}

function getHeadlineFont(fontFamily: DepthFontFamily, pxSize: number): string {
  if (fontFamily === 'JetBrains Mono') {
    return `800 ${pxSize}px "JetBrains Mono", monospace`;
  }
  return `900 ${pxSize}px "Inter", system-ui, sans-serif`;
}

function drawTrackedLine(
  ctx: OffscreenCanvasRenderingContext2D,
  line: string,
  centerX: number,
  y: number,
  pxSize: number,
  trackingEm: number,
  mode: 'fill' | 'stroke' = 'fill',
): void {
  if (Math.abs(trackingEm) < 0.001) {
    if (mode === 'stroke') {
      ctx.strokeText(line, centerX, y);
    } else {
      ctx.fillText(line, centerX, y);
    }
    return;
  }
  const extra = trackingEm * pxSize;
  const chars = Array.from(line);
  const widths = chars.map((ch) => ctx.measureText(ch).width);
  const totalWidth =
    widths.reduce((acc, w) => acc + w, 0) + Math.max(0, chars.length - 1) * extra;
  let cursorX = centerX - totalWidth * 0.5;
  ctx.save();
  ctx.textAlign = 'left';
  for (let i = 0; i < chars.length; i++) {
    if (mode === 'stroke') {
      ctx.strokeText(chars[i], cursorX, y);
    } else {
      ctx.fillText(chars[i], cursorX, y);
    }
    cursorX += widths[i] + extra;
  }
  ctx.restore();
}

export const depthHeadlineEffect: Effect<DepthHeadlineParams> = {
  id: 'depthHeadline',
  name: 'Depth Headline',
  category: 'type',
  params: DEPTH_HEADLINE_SCHEMA,
  defaults: DEPTH_HEADLINE_DEFAULTS,
  presets: DEPTH_HEADLINE_PRESETS,
  render(ctx: EffectContext<DepthHeadlineParams>) {
    const { width, height } = ctx.out;
    const outCtx = ctx.out.getContext('2d');
    if (!outCtx) return;

    const p = ctx.params;
    const layout = computeDepthHeadlineLayout(width, height, p);
    const headlineFont = getHeadlineFont(p.fontFamily, layout.pxSize);

    outCtx.clearRect(0, 0, width, height);
    outCtx.drawImage(ctx.source, 0, 0, width, height);

    const dimAlpha = Math.max(0, Math.min(1, p.backdropDim / 100));
    if (dimAlpha > 0) {
      outCtx.fillStyle = `rgba(9, 9, 11, ${dimAlpha})`;
      outCtx.fillRect(0, 0, width, height);
    }

    outCtx.save();
    outCtx.globalCompositeOperation = p.blendMode === 'normal' ? 'source-over' : p.blendMode;
    outCtx.fillStyle = p.headlineColor;
    outCtx.textAlign = 'center';
    outCtx.textBaseline = 'middle';

    if (layout.subtext) {
      outCtx.font = `600 ${layout.subSize}px "JetBrains Mono", monospace`;
      drawTrackedLine(
        outCtx,
        layout.subtext.toUpperCase(),
        layout.centerX,
        layout.kickerY,
        layout.subSize,
        0.18,
      );
    }

    outCtx.font = headlineFont;
    for (let i = 0; i < layout.lines.length; i++) {
      drawTrackedLine(
        outCtx,
        layout.lines[i],
        layout.centerX,
        layout.startY + i * layout.lineH,
        layout.pxSize,
        p.tracking,
      );
    }
    outCtx.restore();

    if (p.depthMix > 0 || p.previewMask) {
      const fgCanvas = new OffscreenCanvas(width, height);
      runFragmentShader({
        source: ctx.source,
        fragmentSource: SUBJECT_CUTOUT_FRAG,
        out: fgCanvas,
        mask: ctx.mask,
        scope: ctx.scope,
        uniforms: buildDepthCutoutUniforms(p),
      });
      outCtx.save();
      outCtx.globalAlpha = p.previewMask ? 1 : p.depthMix;
      if (!p.previewMask && p.subjectShadow > 0) {
        const shadowAlpha = Math.max(0, Math.min(1, p.subjectShadow / 100));
        outCtx.shadowColor = `rgba(0, 0, 0, ${shadowAlpha})`;
        outCtx.shadowBlur = 24 * layout.scale;
        outCtx.shadowOffsetX = 0;
        outCtx.shadowOffsetY = 8 * layout.scale;
      }
      outCtx.drawImage(fgCanvas, 0, 0, width, height);
      outCtx.restore();
    }

    if (p.frontOutline > 0 && !p.previewMask) {
      outCtx.save();
      outCtx.strokeStyle = p.frontOutlineColor;
      outCtx.lineWidth = Math.max(0.5, p.frontOutline * layout.scale);
      outCtx.lineJoin = 'round';
      outCtx.miterLimit = 2;
      outCtx.textAlign = 'center';
      outCtx.textBaseline = 'middle';
      outCtx.font = headlineFont;
      for (let i = 0; i < layout.lines.length; i++) {
        drawTrackedLine(
          outCtx,
          layout.lines[i],
          layout.centerX,
          layout.startY + i * layout.lineH,
          layout.pxSize,
          p.tracking,
          'stroke',
        );
      }
      outCtx.restore();
    }
  },
};
