import type { Effect, EffectContext, EffectPreset, ParamSchema } from '../core/types';
import { hexToRgb01 } from '../core/webgl2';

export type StrokeRepeatDirection = 'both' | 'down' | 'up';
export type StrokeRepeatFontFamily = 'Inter' | 'JetBrains Mono';
export type StrokeRepeatAlign = 'left' | 'center' | 'right';
export type StrokeRepeatEasing = 'linear' | 'easeOut';
export type StrokeRepeatHeroStyle = 'fill' | 'outline' | 'hollow';

export interface StrokeRepeatParams extends Record<string, unknown> {
  text: string;
  direction: StrokeRepeatDirection;
  repeats: number;
  stepY: number;
  stepX: number;
  scaleStep: number;
  easing: StrokeRepeatEasing;
  fadeStrength: number;
  fontSize: number;
  fontFamily: StrokeRepeatFontFamily;
  align: StrokeRepeatAlign;
  letterSpacing: number;
  strokeWidth: number;
  heroStyle: StrokeRepeatHeroStyle;
  inkColor: string;
  useAccent: boolean;
  accentColor: string;
  bgOpacity: number;
  bgColor: string;
}

export const STROKE_REPEAT_DEFAULTS: StrokeRepeatParams = {
  text: 'MODERN FORM',
  direction: 'both',
  repeats: 4,
  stepY: 34,
  stepX: 0,
  scaleStep: 100,
  easing: 'linear',
  fadeStrength: 85,
  fontSize: 108,
  fontFamily: 'Inter',
  align: 'center',
  letterSpacing: 0,
  strokeWidth: 2,
  heroStyle: 'fill',
  inkColor: '#fafafa',
  useAccent: false,
  accentColor: '#38bdf8',
  bgOpacity: 100,
  bgColor: '#09090b',
};

export const STROKE_REPEAT_SCHEMA: ParamSchema<StrokeRepeatParams> = {
  text: {
    type: 'text',
    group: 'Stack',
    label: 'Headline Copy',
    multiline: true,
    rows: 2,
  },
  direction: {
    type: 'segmented',
    group: 'Stack',
    label: 'Direction',
    options: [
      { value: 'both', label: 'Both' },
      { value: 'down', label: 'Down' },
      { value: 'up', label: 'Up' },
    ],
  },
  repeats: {
    type: 'slider',
    group: 'Stack',
    label: 'Outline Repeats (Each Side)',
    min: 1,
    max: 10,
    step: 1,
  },
  stepY: {
    type: 'slider',
    group: 'Stack',
    label: 'Vertical Step',
    min: 8,
    max: 60,
    step: 2,
    unit: 'px',
  },
  stepX: {
    type: 'slider',
    group: 'Stack',
    label: 'Horizontal Slant',
    min: -24,
    max: 24,
    step: 2,
    unit: 'px',
  },
  scaleStep: {
    type: 'slider',
    group: 'Stack',
    label: 'Step Scale',
    min: 85,
    max: 110,
    step: 1,
    unit: '%',
  },
  easing: {
    type: 'segmented',
    group: 'Stack',
    label: 'Spacing Curve',
    options: [
      { value: 'linear', label: 'Linear' },
      { value: 'easeOut', label: 'Ease Out' },
    ],
  },
  fadeStrength: {
    type: 'slider',
    group: 'Stack',
    label: 'Fade Strength',
    min: 0,
    max: 100,
    step: 5,
    unit: '%',
  },
  fontSize: {
    type: 'slider',
    group: 'Style',
    label: 'Font Size',
    min: 40,
    max: 180,
    step: 2,
    unit: 'px',
  },
  fontFamily: {
    type: 'segmented',
    group: 'Style',
    label: 'Typeface',
    options: [
      { value: 'Inter', label: 'Sans' },
      { value: 'JetBrains Mono', label: 'Mono' },
    ],
  },
  align: {
    type: 'segmented',
    group: 'Style',
    label: 'Alignment',
    options: [
      { value: 'left', label: 'Left' },
      { value: 'center', label: 'Center' },
      { value: 'right', label: 'Right' },
    ],
  },
  letterSpacing: {
    type: 'slider',
    group: 'Style',
    label: 'Letter Spacing',
    min: -8,
    max: 30,
    step: 1,
    unit: 'px',
  },
  strokeWidth: {
    type: 'slider',
    group: 'Style',
    label: 'Stroke Weight',
    min: 1,
    max: 6,
    step: 0.5,
    unit: 'px',
  },
  heroStyle: {
    type: 'segmented',
    group: 'Style',
    label: 'Hero Style',
    options: [
      { value: 'fill', label: 'Fill' },
      { value: 'outline', label: 'Outline' },
      { value: 'hollow', label: 'Hollow' },
    ],
  },
  inkColor: {
    type: 'color',
    group: 'Style',
    label: 'Ink Color',
    swatches: [
      { value: '#fafafa', label: 'WHITE' },
      { value: '#18181b', label: 'INK' },
      { value: '#38bdf8', label: 'CYAN' },
      { value: '#fde047', label: 'ACID' },
    ],
  },
  useAccent: {
    type: 'toggle',
    group: 'Style',
    label: 'Accent Gradient',
  },
  accentColor: {
    type: 'color',
    group: 'Style',
    label: 'Accent Color',
    visibleWhen: (p) => Boolean(p.useAccent),
    swatches: [
      { value: '#38bdf8', label: 'CYAN' },
      { value: '#fde047', label: 'ACID' },
      { value: '#f43f5e', label: 'ROSE' },
      { value: '#fafafa', label: 'WHITE' },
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
      { value: '#18181b', label: 'ZINC' },
      { value: '#fafafa', label: 'PAPER' },
      { value: '#1e1b4b', label: 'INDIGO' },
    ],
  },
};

export const STROKE_REPEAT_PRESETS: ReadonlyArray<EffectPreset<StrokeRepeatParams>> = [
  {
    id: 'posterStack',
    label: 'Poster Stack',
    subtitle: 'Symmetric outline ribs',
    params: {
      direction: 'both',
      repeats: 4,
      stepY: 34,
      stepX: 0,
      scaleStep: 100,
      easing: 'linear',
      fadeStrength: 85,
      fontSize: 108,
      fontFamily: 'Inter',
      align: 'center',
      letterSpacing: 0,
      strokeWidth: 2,
      heroStyle: 'fill',
      inkColor: '#fafafa',
      useAccent: false,
      bgOpacity: 100,
    },
  },
  {
    id: 'staircase',
    label: 'Staircase Outline',
    subtitle: 'Diagonal kinetic stack',
    params: {
      direction: 'both',
      repeats: 5,
      stepY: 28,
      stepX: 12,
      scaleStep: 100,
      easing: 'linear',
      fadeStrength: 85,
      fontSize: 96,
      fontFamily: 'Inter',
      align: 'center',
      letterSpacing: 2,
      strokeWidth: 2,
      heroStyle: 'fill',
      inkColor: '#38bdf8',
      useAccent: false,
      bgOpacity: 90,
      bgColor: '#09090b',
    },
  },
  {
    id: 'taperedRibs',
    label: 'Tapered Ribs',
    subtitle: 'Perspective scale decay',
    params: {
      direction: 'down',
      repeats: 7,
      stepY: 24,
      stepX: 0,
      scaleStep: 92,
      easing: 'easeOut',
      fadeStrength: 80,
      fontSize: 112,
      fontFamily: 'Inter',
      align: 'center',
      letterSpacing: 4,
      strokeWidth: 2,
      heroStyle: 'hollow',
      inkColor: '#fafafa',
      useAccent: false,
      bgOpacity: 0,
      bgColor: '#09090b',
    },
  },
  {
    id: 'acidSignal',
    label: 'Acid Signal',
    subtitle: 'High-contrast void',
    params: {
      direction: 'both',
      repeats: 6,
      stepY: 24,
      stepX: 0,
      scaleStep: 100,
      easing: 'linear',
      fadeStrength: 90,
      fontSize: 112,
      fontFamily: 'JetBrains Mono',
      align: 'center',
      letterSpacing: 6,
      strokeWidth: 1.5,
      heroStyle: 'fill',
      inkColor: '#fde047',
      useAccent: false,
      bgOpacity: 0,
      bgColor: '#09090b',
    },
  },
  {
    id: 'duotoneDrop',
    label: 'Duotone Drop',
    subtitle: 'Ink-to-accent cascade',
    params: {
      direction: 'down',
      repeats: 6,
      stepY: 22,
      stepX: 8,
      scaleStep: 96,
      easing: 'linear',
      fadeStrength: 75,
      fontSize: 108,
      fontFamily: 'Inter',
      align: 'left',
      letterSpacing: 0,
      strokeWidth: 2,
      heroStyle: 'fill',
      inkColor: '#fafafa',
      useAccent: true,
      accentColor: '#38bdf8',
      bgOpacity: 80,
      bgColor: '#09090b',
    },
  },
  {
    id: 'minimalGhost',
    label: 'Minimal Ghost',
    subtitle: '2 delicate ribs',
    params: {
      direction: 'both',
      repeats: 2,
      stepY: 42,
      stepX: 0,
      scaleStep: 100,
      easing: 'linear',
      fadeStrength: 70,
      fontSize: 116,
      fontFamily: 'Inter',
      align: 'center',
      letterSpacing: 8,
      strokeWidth: 1.5,
      heroStyle: 'outline',
      inkColor: '#18181b',
      useAccent: false,
      bgOpacity: 100,
    },
  },
];

export interface StrokeRepeatStep {
  index: number;
  direction: -1 | 1;
  dx: number;
  dy: number;
  scale: number;
  alpha: number;
  colorMix: number;
}

export type StrokeRepeatStepInput = Pick<
  StrokeRepeatParams,
  'repeats' | 'stepX' | 'stepY' | 'direction' | 'scaleStep' | 'easing' | 'fadeStrength'
>;

export function computeStrokeRepeatSteps(
  params: StrokeRepeatStepInput,
  scaleFactor = 1,
): StrokeRepeatStep[] {
  const repeats = Math.max(1, Math.round(params.repeats));
  const fadeRatio = Math.max(0, Math.min(1, params.fadeStrength / 100));
  const scaleRatio = params.scaleStep / 100;
  const steps: StrokeRepeatStep[] = [];

  for (let i = repeats; i >= 1; i--) {
    const t = i / repeats;
    const easedIndex =
      params.easing === 'easeOut' ? (1 - (1 - t) * (1 - t)) * repeats : i;
    const dxAbs = easedIndex * params.stepX * scaleFactor;
    const dyAbs = easedIndex * params.stepY * scaleFactor;
    const scale = Math.pow(scaleRatio, i);
    const alpha = Math.max(0, Math.min(1, 1 - (i / (repeats + 1)) * fadeRatio));

    if (params.direction === 'both' || params.direction === 'up') {
      steps.push({
        index: i,
        direction: -1,
        dx: -dxAbs,
        dy: -dyAbs,
        scale,
        alpha,
        colorMix: t,
      });
    }
    if (params.direction === 'both' || params.direction === 'down') {
      steps.push({
        index: i,
        direction: 1,
        dx: dxAbs,
        dy: dyAbs,
        scale,
        alpha,
        colorMix: t,
      });
    }
  }

  return steps;
}

function lerpHexColor(inkHex: string, accentHex: string, t: number): string {
  const [r1, g1, b1] = hexToRgb01(inkHex);
  const [r2, g2, b2] = hexToRgb01(accentHex);
  const r = Math.round((r1 + (r2 - r1) * t) * 255);
  const g = Math.round((g1 + (g2 - g1) * t) * 255);
  const b = Math.round((b1 + (b2 - b1) * t) * 255);
  return `rgb(${r}, ${g}, ${b})`;
}

function drawTextLine(
  ctx: OffscreenCanvasRenderingContext2D,
  line: string,
  x: number,
  y: number,
  letterSpacingPx: number,
  align: StrokeRepeatAlign,
  mode: 'fill' | 'stroke',
): void {
  if (letterSpacingPx === 0) {
    ctx.textAlign = align;
    if (mode === 'fill') {
      ctx.fillText(line, x, y);
    } else {
      ctx.strokeText(line, x, y);
    }
    return;
  }

  const chars = Array.from(line);
  if (chars.length === 0) return;

  const widths = chars.map((ch) => ctx.measureText(ch).width);
  const totalWidth =
    widths.reduce((sum, w) => sum + w, 0) + letterSpacingPx * (chars.length - 1);

  let cursorX = x;
  if (align === 'center') {
    cursorX = x - totalWidth / 2;
  } else if (align === 'right') {
    cursorX = x - totalWidth;
  }

  ctx.save();
  ctx.textAlign = 'left';
  for (let i = 0; i < chars.length; i++) {
    if (mode === 'fill') {
      ctx.fillText(chars[i], cursorX, y);
    } else {
      ctx.strokeText(chars[i], cursorX, y);
    }
    cursorX += widths[i] + letterSpacingPx;
  }
  ctx.restore();
}

function drawMultilineBlock(
  ctx: OffscreenCanvasRenderingContext2D,
  lines: string[],
  lineHeight: number,
  letterSpacingPx: number,
  align: StrokeRepeatAlign,
  mode: 'fill' | 'stroke',
): void {
  const halfSpan = ((lines.length - 1) * lineHeight) / 2;
  for (let i = 0; i < lines.length; i++) {
    const y = i * lineHeight - halfSpan;
    drawTextLine(ctx, lines[i], 0, y, letterSpacingPx, align, mode);
  }
}

export const strokeRepeatEffect: Effect<StrokeRepeatParams> = {
  id: 'strokeRepeat',
  name: 'Stroke Repeat',
  category: 'type',
  params: STROKE_REPEAT_SCHEMA,
  defaults: STROKE_REPEAT_DEFAULTS,
  presets: STROKE_REPEAT_PRESETS,

  render(ctx: EffectContext<StrokeRepeatParams>): void {
    const { params, out, source } = ctx;
    const W = out.width;
    const H = out.height;
    const outCtx = out.getContext('2d');
    if (!outCtx) return;

    outCtx.clearRect(0, 0, W, H);
    if (params.bgOpacity < 100) {
      outCtx.fillStyle = params.bgColor || '#09090b';
      outCtx.fillRect(0, 0, W, H);
    }
    if (params.bgOpacity > 0) {
      outCtx.save();
      outCtx.globalAlpha = params.bgOpacity / 100;
      outCtx.drawImage(source, 0, 0, W, H);
      outCtx.restore();
    }

    const rawText = params.text.trim() ? params.text : 'MODERN FORM';
    const lines = rawText.split(/\r?\n/);
    const scaleFactor = W / 900;
    const fontSize = Math.max(14, params.fontSize * scaleFactor);
    const lineHeight = fontSize * 1.12;
    const letterSpacingPx = params.letterSpacing * scaleFactor;
    const fontStack =
      params.fontFamily === 'JetBrains Mono'
        ? '"JetBrains Mono", ui-monospace, monospace'
        : '"Inter", system-ui, sans-serif';

    outCtx.save();
    outCtx.font = `700 ${fontSize}px ${fontStack}`;
    outCtx.textBaseline = 'middle';
    outCtx.lineJoin = 'round';
    outCtx.lineWidth = params.strokeWidth * scaleFactor;

    const anchorX =
      params.align === 'left' ? W * 0.1 : params.align === 'right' ? W * 0.9 : W * 0.5;
    const anchorY = H * 0.5;

    const steps = computeStrokeRepeatSteps(params, scaleFactor);
    for (const step of steps) {
      const ribColor = params.useAccent
        ? lerpHexColor(params.inkColor, params.accentColor, step.colorMix)
        : params.inkColor;

      outCtx.save();
      outCtx.globalAlpha = step.alpha;
      outCtx.strokeStyle = ribColor;
      outCtx.translate(anchorX + step.dx, anchorY + step.dy);
      if (step.scale !== 1) {
        outCtx.scale(step.scale, step.scale);
      }
      drawMultilineBlock(outCtx, lines, lineHeight, letterSpacingPx, params.align, 'stroke');
      outCtx.restore();
    }

    outCtx.save();
    outCtx.globalAlpha = 1;
    outCtx.translate(anchorX, anchorY);
    if (params.heroStyle === 'fill') {
      outCtx.fillStyle = params.inkColor;
      drawMultilineBlock(outCtx, lines, lineHeight, letterSpacingPx, params.align, 'fill');
    } else if (params.heroStyle === 'outline') {
      outCtx.strokeStyle = params.inkColor;
      drawMultilineBlock(outCtx, lines, lineHeight, letterSpacingPx, params.align, 'stroke');
    } else {
      outCtx.fillStyle = params.bgColor || '#09090b';
      drawMultilineBlock(outCtx, lines, lineHeight, letterSpacingPx, params.align, 'fill');
      outCtx.strokeStyle = params.inkColor;
      drawMultilineBlock(outCtx, lines, lineHeight, letterSpacingPx, params.align, 'stroke');
    }
    outCtx.restore();

    outCtx.restore();
  },
};
