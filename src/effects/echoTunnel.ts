import type { Effect, EffectContext, EffectPreset, ParamSchema } from '../core/types';
import { hexToRgb01 } from '../core/webgl2';

export type EchoFontFamily = 'Inter' | 'JetBrains Mono';
export type EchoEasing = 'linear' | 'easeIn' | 'easeOut';
export type EchoColorMode = 'solid' | 'gradient' | 'alternate';
export type EchoHeroStyle = 'fill' | 'outline' | 'both';

export interface EchoTunnelParams extends Record<string, unknown> {
  text: string;
  copies: number;
  scaleStep: number;
  offsetX: number;
  offsetY: number;
  rotationStep: number;
  fontSize: number;
  strokeOnly: boolean;
  inkColor: string;
  accentColor: string;
  bgOpacity: number;
  fontFamily: EchoFontFamily;
  lineHeight: number;
  letterSpacing: number;
  originX: number;
  originY: number;
  easing: EchoEasing;
  colorMode: EchoColorMode;
  heroStyle: EchoHeroStyle;
  strokeWidth: number;
  fadeStrength: number;
  bgColor: string;
}

export const ECHO_TUNNEL_DEFAULTS: EchoTunnelParams = {
  text: 'ECHO',
  copies: 12,
  scaleStep: 86,
  offsetX: 0,
  offsetY: 10,
  rotationStep: 3,
  fontSize: 150,
  strokeOnly: true,
  inkColor: '#fafafa',
  accentColor: '#38bdf8',
  bgOpacity: 100,
  fontFamily: 'Inter',
  lineHeight: 0.9,
  letterSpacing: 0,
  originX: 50,
  originY: 50,
  easing: 'linear',
  colorMode: 'solid',
  heroStyle: 'fill',
  strokeWidth: 2,
  fadeStrength: 80,
  bgColor: '#09090b',
};

export const ECHO_TUNNEL_SCHEMA: ParamSchema<EchoTunnelParams> = {
  text: {
    type: 'text',
    group: 'Tunnel',
    label: 'Headline Copy',
    multiline: true,
    rows: 2,
  },
  copies: {
    type: 'slider',
    group: 'Tunnel',
    label: 'Echo Layers',
    min: 3,
    max: 24,
    step: 1,
  },
  scaleStep: {
    type: 'slider',
    group: 'Tunnel',
    label: 'Step Scale',
    min: 60,
    max: 96,
    step: 1,
    unit: '%',
  },
  offsetX: {
    type: 'slider',
    group: 'Tunnel',
    label: 'Drift X',
    min: -40,
    max: 40,
    step: 2,
    unit: 'px',
  },
  offsetY: {
    type: 'slider',
    group: 'Tunnel',
    label: 'Drift Y',
    min: -40,
    max: 40,
    step: 2,
    unit: 'px',
  },
  rotationStep: {
    type: 'slider',
    group: 'Tunnel',
    label: 'Twist Per Step',
    min: -15,
    max: 15,
    step: 1,
    unit: '°',
  },
  originX: {
    type: 'slider',
    group: 'Tunnel',
    label: 'Origin X',
    min: 15,
    max: 85,
    step: 1,
    unit: '%',
  },
  originY: {
    type: 'slider',
    group: 'Tunnel',
    label: 'Origin Y',
    min: 15,
    max: 85,
    step: 1,
    unit: '%',
  },
  easing: {
    type: 'segmented',
    group: 'Tunnel',
    label: 'Depth Easing',
    options: [
      { value: 'linear', label: 'Linear' },
      { value: 'easeIn', label: 'Ease In' },
      { value: 'easeOut', label: 'Ease Out' },
    ],
  },
  fontFamily: {
    type: 'segmented',
    group: 'Typography',
    label: 'Typeface',
    options: [
      { value: 'Inter', label: 'Inter' },
      { value: 'JetBrains Mono', label: 'JetBrains Mono' },
    ],
  },
  fontSize: {
    type: 'slider',
    group: 'Style',
    label: 'Base Font Size',
    min: 40,
    max: 180,
    step: 2,
    unit: 'px',
  },
  lineHeight: {
    type: 'slider',
    group: 'Typography',
    label: 'Line Height',
    min: 0.75,
    max: 1.4,
    step: 0.05,
    format: (v) => `${v.toFixed(2)}×`,
  },
  letterSpacing: {
    type: 'slider',
    group: 'Typography',
    label: 'Letter Spacing',
    min: -8,
    max: 30,
    step: 1,
    unit: 'px',
  },
  heroStyle: {
    type: 'segmented',
    group: 'Style',
    label: 'Hero Layer',
    options: [
      { value: 'fill', label: 'Fill' },
      { value: 'outline', label: 'Outline' },
      { value: 'both', label: 'Both' },
    ],
  },
  strokeOnly: {
    type: 'toggle',
    group: 'Style',
    label: 'Outline Echoes',
  },
  strokeWidth: {
    type: 'slider',
    group: 'Style',
    label: 'Stroke Width',
    min: 0.5,
    max: 6,
    step: 0.5,
    unit: 'px',
  },
  colorMode: {
    type: 'segmented',
    group: 'Style',
    label: 'Echo Color Mode',
    options: [
      { value: 'solid', label: 'Solid' },
      { value: 'gradient', label: 'Gradient' },
      { value: 'alternate', label: 'Alternate' },
    ],
  },
  fadeStrength: {
    type: 'slider',
    group: 'Style',
    label: 'Depth Fade',
    min: 0,
    max: 100,
    step: 5,
    unit: '%',
  },
  inkColor: {
    type: 'color',
    group: 'Style',
    label: 'Hero Ink',
    swatches: [
      { value: '#fafafa', label: 'WHITE' },
      { value: '#18181b', label: 'INK' },
      { value: '#38bdf8', label: 'CYAN' },
      { value: '#fde047', label: 'ACID' },
    ],
  },
  accentColor: {
    type: 'color',
    group: 'Style',
    label: 'Depth Echo Color',
    swatches: [
      { value: '#38bdf8', label: 'CYAN' },
      { value: '#fafafa', label: 'WHITE' },
      { value: '#e11d48', label: 'ROSE' },
      { value: '#18181b', label: 'INK' },
    ],
  },
  bgOpacity: {
    type: 'slider',
    group: 'Style',
    label: 'Photo Backdrop Opacity',
    min: 0,
    max: 100,
    step: 1,
    unit: '%',
  },
  bgColor: {
    type: 'color',
    group: 'Style',
    label: 'Backdrop Color',
    visibleWhen: (p) => Number(p.bgOpacity) < 100,
    swatches: [
      { value: '#09090b', label: 'VOID' },
      { value: '#18181b', label: 'INK' },
      { value: '#f4f4f0', label: 'WARM' },
      { value: '#ffffff', label: 'WHITE' },
    ],
  },
};

export const ECHO_TUNNEL_PRESETS: ReadonlyArray<EffectPreset<EchoTunnelParams>> = [
  {
    id: 'depthVortex',
    label: 'Depth Vortex',
    subtitle: 'Twisted outline tunnel',
    params: {
      copies: 14,
      scaleStep: 86,
      offsetX: 0,
      offsetY: 8,
      rotationStep: 4,
      fontSize: 150,
      fontFamily: 'Inter',
      easing: 'easeOut',
      colorMode: 'gradient',
      heroStyle: 'fill',
      strokeOnly: true,
      strokeWidth: 2,
      fadeStrength: 80,
      inkColor: '#fafafa',
      accentColor: '#38bdf8',
      bgOpacity: 100,
    },
  },
  {
    id: 'brutalistStack',
    label: 'Brutalist Stack',
    subtitle: 'Alternating mono tower',
    params: {
      text: 'BRUTAL\nSTACK',
      copies: 10,
      scaleStep: 90,
      offsetX: 0,
      offsetY: 16,
      rotationStep: 0,
      fontSize: 128,
      fontFamily: 'JetBrains Mono',
      lineHeight: 0.9,
      letterSpacing: -2,
      easing: 'linear',
      colorMode: 'alternate',
      heroStyle: 'both',
      strokeOnly: false,
      strokeWidth: 2.5,
      fadeStrength: 55,
      inkColor: '#fafafa',
      accentColor: '#18181b',
      bgOpacity: 100,
    },
  },
  {
    id: 'neonGradientTunnel',
    label: 'Neon Gradient',
    subtitle: 'Accelerated acid-to-rose warp',
    params: {
      copies: 16,
      scaleStep: 85,
      offsetX: 6,
      offsetY: 10,
      rotationStep: 5,
      fontSize: 144,
      fontFamily: 'Inter',
      easing: 'easeIn',
      colorMode: 'gradient',
      heroStyle: 'fill',
      strokeOnly: true,
      strokeWidth: 2,
      fadeStrength: 85,
      inkColor: '#fde047',
      accentColor: '#e11d48',
      bgOpacity: 60,
      bgColor: '#09090b',
    },
  },
  {
    id: 'diagonalCascade',
    label: 'Diagonal Cascade',
    subtitle: 'Stepped poster trail',
    params: {
      copies: 10,
      scaleStep: 90,
      offsetX: 16,
      offsetY: 16,
      rotationStep: 0,
      originX: 35,
      originY: 35,
      fontSize: 136,
      fontFamily: 'Inter',
      easing: 'linear',
      colorMode: 'gradient',
      heroStyle: 'fill',
      strokeOnly: false,
      fadeStrength: 75,
      inkColor: '#18181b',
      accentColor: '#e11d48',
      bgOpacity: 100,
    },
  },
  {
    id: 'wireframeTunnel',
    label: 'Wireframe Void',
    subtitle: 'Zero-backdrop tunnel',
    params: {
      copies: 18,
      scaleStep: 88,
      offsetX: 0,
      offsetY: 0,
      rotationStep: 0,
      originX: 50,
      originY: 50,
      fontSize: 160,
      fontFamily: 'Inter',
      easing: 'easeOut',
      colorMode: 'solid',
      heroStyle: 'outline',
      strokeOnly: true,
      strokeWidth: 1.5,
      fadeStrength: 85,
      inkColor: '#fafafa',
      accentColor: '#fafafa',
      bgOpacity: 0,
      bgColor: '#09090b',
    },
  },
  {
    id: 'editorialEcho',
    label: 'Editorial Echo',
    subtitle: 'Vertical drop tunnel',
    params: {
      copies: 9,
      scaleStep: 92,
      offsetX: 0,
      offsetY: 22,
      rotationStep: 0,
      fontSize: 140,
      fontFamily: 'Inter',
      easing: 'linear',
      colorMode: 'solid',
      heroStyle: 'fill',
      strokeOnly: true,
      strokeWidth: 2,
      fadeStrength: 70,
      inkColor: '#18181b',
      accentColor: '#18181b',
      bgOpacity: 100,
    },
  },
];

export interface EchoStepInput {
  index: number;
  copies: number;
  scaleStep: number;
  offsetX: number;
  offsetY: number;
  rotationStep: number;
  easing: EchoEasing;
  fadeStrength: number;
  colorMode: EchoColorMode;
  inkColor: string;
  accentColor: string;
  scaleFactor?: number;
}

export interface EchoStepResult {
  rawT: number;
  easedT: number;
  scale: number;
  dx: number;
  dy: number;
  rotationRad: number;
  alpha: number;
  color: string;
}

function applyEasing(t: number, easing: EchoEasing): number {
  const clamped = Math.max(0, Math.min(1, t));
  switch (easing) {
    case 'easeIn':
      return clamped * clamped;
    case 'easeOut':
      return 1 - (1 - clamped) * (1 - clamped);
    case 'linear':
    default:
      return clamped;
  }
}

function interpolateHexColor(hexA: string, hexB: string, t: number): string {
  const [r1, g1, b1] = hexToRgb01(hexA);
  const [r2, g2, b2] = hexToRgb01(hexB);
  const clamped = Math.max(0, Math.min(1, t));
  const r = Math.round((r1 + (r2 - r1) * clamped) * 255);
  const g = Math.round((g1 + (g2 - g1) * clamped) * 255);
  const b = Math.round((b1 + (b2 - b1) * clamped) * 255);
  return `rgb(${r}, ${g}, ${b})`;
}

/**
 * Computes the transform, opacity, and color for a single echo tunnel layer.
 */
export function computeEchoStep(input: EchoStepInput): EchoStepResult {
  const maxStep = Math.max(1, input.copies - 1);
  const rawT = input.copies <= 1 ? 0 : Math.max(0, Math.min(1, input.index / maxStep));
  const easedT = applyEasing(rawT, input.easing);
  const progress = easedT * maxStep;
  const scaleFactor = input.scaleFactor ?? 1;

  const scale = Math.pow(input.scaleStep / 100, progress);
  const dx = progress * input.offsetX * scaleFactor;
  const dy = progress * input.offsetY * scaleFactor;
  const rotationRad = progress * ((input.rotationStep * Math.PI) / 180);

  const fade = Math.max(0, Math.min(1, input.fadeStrength / 100));
  const alpha = input.index === 0 ? 1 : Math.max(0, Math.min(1, 1 - easedT * fade));

  let color = input.accentColor;
  if (input.index === 0) {
    color = input.inkColor;
  } else if (input.colorMode === 'gradient') {
    color = interpolateHexColor(input.inkColor, input.accentColor, easedT);
  } else if (input.colorMode === 'alternate') {
    color = input.index % 2 === 0 ? input.inkColor : input.accentColor;
  }

  return {
    rawT,
    easedT,
    scale,
    dx,
    dy,
    rotationRad,
    alpha,
    color,
  };
}

function drawTrackedLine(
  ctx: OffscreenCanvasRenderingContext2D,
  text: string,
  centerX: number,
  centerY: number,
  letterSpacing: number,
  mode: 'fill' | 'stroke',
): void {
  if (!text) return;

  const chars = Array.from(text);
  if (letterSpacing === 0 || chars.length <= 1) {
    ctx.save();
    ctx.textAlign = 'center';
    if (mode === 'fill') {
      ctx.fillText(text, centerX, centerY);
    } else {
      ctx.strokeText(text, centerX, centerY);
    }
    ctx.restore();
    return;
  }

  const widths = chars.map((ch) => ctx.measureText(ch).width);
  const totalWidth =
    widths.reduce((sum, w) => sum + w, 0) + letterSpacing * (chars.length - 1);
  let curX = centerX - totalWidth * 0.5;

  ctx.save();
  ctx.textAlign = 'left';
  for (let i = 0; i < chars.length; i++) {
    if (mode === 'fill') {
      ctx.fillText(chars[i], curX, centerY);
    } else {
      ctx.strokeText(chars[i], curX, centerY);
    }
    curX += widths[i] + letterSpacing;
  }
  ctx.restore();
}

function drawMultiline(
  ctx: OffscreenCanvasRenderingContext2D,
  lines: string[],
  lineHeightPx: number,
  letterSpacingPx: number,
  mode: 'fill' | 'stroke',
): void {
  const startY = -((lines.length - 1) * lineHeightPx) * 0.5;
  for (let l = 0; l < lines.length; l++) {
    drawTrackedLine(ctx, lines[l], 0, startY + l * lineHeightPx, letterSpacingPx, mode);
  }
}

export const echoTunnelEffect: Effect<EchoTunnelParams> = {
  id: 'echoTunnel',
  name: 'Echo Tunnel',
  category: 'type',
  params: ECHO_TUNNEL_SCHEMA,
  defaults: ECHO_TUNNEL_DEFAULTS,
  presets: ECHO_TUNNEL_PRESETS,

  render(ctx: EffectContext<EchoTunnelParams>): void {
    const { params, out, source } = ctx;
    const W = out.width;
    const H = out.height;
    const outCtx = out.getContext('2d');
    if (!outCtx) return;

    outCtx.clearRect(0, 0, W, H);
    if (params.bgOpacity < 100) {
      outCtx.fillStyle = params.bgColor;
      outCtx.fillRect(0, 0, W, H);
    }
    if (params.bgOpacity > 0) {
      outCtx.save();
      outCtx.globalAlpha = params.bgOpacity / 100;
      outCtx.drawImage(source, 0, 0, W, H);
      outCtx.restore();
    }

    const rawText = params.text.trim() ? params.text : 'ECHO';
    const lines = rawText.split(/\r?\n/);
    const scaleFactor = W / 900;
    const baseSize = Math.max(16, params.fontSize * scaleFactor);
    const lineHeightPx = baseSize * params.lineHeight;
    const letterSpacingPx = params.letterSpacing * scaleFactor;
    const originPxX = (W * params.originX) / 100;
    const originPxY = (H * params.originY) / 100;
    const fontStack =
      params.fontFamily === 'JetBrains Mono'
        ? '"JetBrains Mono", ui-monospace, monospace'
        : '"Inter", system-ui, sans-serif';

    outCtx.save();
    outCtx.font = `700 ${baseSize}px ${fontStack}`;
    outCtx.textAlign = 'center';
    outCtx.textBaseline = 'middle';
    outCtx.lineJoin = 'round';

    // Draw back-to-front so hero text sits cleanly on top
    for (let i = params.copies - 1; i >= 0; i--) {
      const step = computeEchoStep({
        index: i,
        copies: params.copies,
        scaleStep: params.scaleStep,
        offsetX: params.offsetX,
        offsetY: params.offsetY,
        rotationStep: params.rotationStep,
        easing: params.easing,
        fadeStrength: params.fadeStrength,
        colorMode: params.colorMode,
        inkColor: params.inkColor,
        accentColor: params.accentColor,
        scaleFactor,
      });

      const lineW = Math.max(
        0.5,
        (params.strokeWidth * scaleFactor) / Math.max(0.2, step.scale),
      );

      outCtx.save();
      outCtx.translate(originPxX + step.dx, originPxY + step.dy);
      outCtx.rotate(step.rotationRad);
      outCtx.scale(step.scale, step.scale);
      outCtx.globalAlpha = step.alpha;

      if (i === 0) {
        if (params.heroStyle === 'fill' || params.heroStyle === 'both') {
          outCtx.fillStyle = step.color;
          drawMultiline(outCtx, lines, lineHeightPx, letterSpacingPx, 'fill');
        }
        if (params.heroStyle === 'outline' || params.heroStyle === 'both') {
          outCtx.strokeStyle =
            params.heroStyle === 'both' ? params.accentColor : step.color;
          outCtx.lineWidth = lineW;
          drawMultiline(outCtx, lines, lineHeightPx, letterSpacingPx, 'stroke');
        }
      } else if (params.strokeOnly) {
        outCtx.strokeStyle = step.color;
        outCtx.lineWidth = lineW;
        drawMultiline(outCtx, lines, lineHeightPx, letterSpacingPx, 'stroke');
      } else {
        outCtx.fillStyle = step.color;
        drawMultiline(outCtx, lines, lineHeightPx, letterSpacingPx, 'fill');
      }
      outCtx.restore();
    }

    outCtx.restore();
  },
};
