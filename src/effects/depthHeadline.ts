import type { Effect, EffectContext, EffectPreset, ParamSchema } from '../core/types';
import { runFragmentShader } from '../core/webgl2';

export interface DepthHeadlineParams extends Record<string, unknown> {
  text: string;
  subtext: string;
  fontSize: number;
  yPos: number;
  tracking: number;
  headlineColor: string;
  threshold: number;
  depthMix: number;
}

export const DEPTH_HEADLINE_DEFAULTS: DepthHeadlineParams = {
  text: 'ARCHIVE\nISSUE 09',
  subtext: 'STYLUSH EDITORIAL // SUBJECT DEPTH',
  fontSize: 156,
  yPos: 42,
  tracking: -0.04,
  headlineColor: '#fafafa',
  threshold: 0.22,
  depthMix: 1,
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
  fontSize: {
    type: 'slider',
    group: 'Editorial Type',
    label: 'Font Size',
    min: 48,
    max: 260,
    step: 2,
    unit: 'px',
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
  threshold: {
    type: 'slider',
    group: 'Subject Mask',
    label: 'Cutout Threshold',
    min: 0.05,
    max: 0.65,
    step: 0.01,
    format: (v) => v.toFixed(2),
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
};

export const DEPTH_HEADLINE_PRESETS: ReadonlyArray<EffectPreset<DepthHeadlineParams>> = [
  {
    id: 'vogue-paper',
    label: 'Editorial Paper',
    subtitle: 'Crisp white serif-scale sans behind subject',
    params: { fontSize: 156, yPos: 42, tracking: -0.04, headlineColor: '#fafafa', threshold: 0.22, depthMix: 1 },
  },
  {
    id: 'acid-cover',
    label: 'Acid Cover',
    subtitle: 'High-impact yellow masthead',
    params: { fontSize: 172, yPos: 34, tracking: -0.06, headlineColor: '#facc15', threshold: 0.2, depthMix: 1 },
  },
  {
    id: 'signal-split',
    label: 'Signal Red',
    subtitle: 'Red cover type tucked behind foreground',
    params: { fontSize: 144, yPos: 54, tracking: 0.02, headlineColor: '#ef4444', threshold: 0.24, depthMix: 0.95 },
  },
  {
    id: 'ghost-overlay',
    label: 'Translucent Depth',
    subtitle: 'Soft 60% subject overlap over headline',
    params: { fontSize: 164, yPos: 45, tracking: -0.03, headlineColor: '#38bdf8', threshold: 0.18, depthMix: 0.6 },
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

void main() {
  vec4 src = texture(u_image, v_uv);

  if (u_hasMask == 1) {
    float m = texture(u_mask, v_uv).r;
    float alpha = smoothstep(u_threshold * 0.7, min(0.99, u_threshold * 0.7 + 0.18), m);
    fragColor = vec4(src.rgb, src.a * alpha);
    return;
  }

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
  float score = dist + centerPrior * 0.14;

  float alpha = smoothstep(u_threshold, u_threshold + 0.14, score);
  fragColor = vec4(src.rgb, src.a * alpha);
}
`;

function drawTrackedLine(
  ctx: OffscreenCanvasRenderingContext2D,
  line: string,
  centerX: number,
  y: number,
  pxSize: number,
  trackingEm: number,
): void {
  if (Math.abs(trackingEm) < 0.001) {
    ctx.fillText(line, centerX, y);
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
    ctx.fillText(chars[i], cursorX, y);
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
    outCtx.clearRect(0, 0, width, height);
    outCtx.drawImage(ctx.source, 0, 0, width, height);

    outCtx.fillStyle = 'rgba(9, 9, 11, 0.14)';
    outCtx.fillRect(0, 0, width, height);

    const scale = width / 900;
    const pxSize = Math.max(18, p.fontSize * scale);
    const lineH = pxSize * 0.9;
    const lines = p.text
      .split('\n')
      .map((l) => l.trim())
      .filter(Boolean);
    const centerY = (p.yPos / 100) * height;
    const startY = centerY - ((Math.max(1, lines.length) - 1) * lineH) * 0.5;

    outCtx.save();
    outCtx.fillStyle = p.headlineColor;
    outCtx.textAlign = 'center';
    outCtx.textBaseline = 'middle';

    if (p.subtext.trim()) {
      const subSize = Math.max(10, 14 * scale);
      outCtx.font = `600 ${subSize}px "JetBrains Mono", monospace`;
      const kickerY = startY - lineH * 0.68;
      drawTrackedLine(outCtx, p.subtext.trim().toUpperCase(), width * 0.5, kickerY, subSize, 0.18);
    }

    outCtx.font = `900 ${pxSize}px "Inter", system-ui, sans-serif`;
    for (let i = 0; i < lines.length; i++) {
      drawTrackedLine(outCtx, lines[i], width * 0.5, startY + i * lineH, pxSize, p.tracking);
    }
    outCtx.restore();

    if (p.depthMix > 0) {
      const fgCanvas = new OffscreenCanvas(width, height);
      runFragmentShader({
        source: ctx.source,
        fragmentSource: SUBJECT_CUTOUT_FRAG,
        out: fgCanvas,
        mask: ctx.mask,
        scope: ctx.scope,
        uniforms: {
          u_threshold: p.threshold,
        },
      });
      outCtx.save();
      outCtx.globalAlpha = p.depthMix;
      outCtx.drawImage(fgCanvas, 0, 0, width, height);
      outCtx.restore();
    }
  },
};
