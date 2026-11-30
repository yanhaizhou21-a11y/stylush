import type { Effect, EffectContext, EffectPreset, ParamSchema } from '../core/types';

export interface StrokeRepeatParams extends Record<string, unknown> {
  text: string;
  repeats: number;
  stepY: number;
  stepX: number;
  fontSize: number;
  strokeWidth: number;
  inkColor: string;
  bgOpacity: number;
}

export const STROKE_REPEAT_DEFAULTS: StrokeRepeatParams = {
  text: 'MODERN FORM',
  repeats: 4,
  stepY: 34,
  stepX: 0,
  fontSize: 108,
  strokeWidth: 2,
  inkColor: '#fafafa',
  bgOpacity: 100,
};

export const STROKE_REPEAT_SCHEMA: ParamSchema<StrokeRepeatParams> = {
  text: {
    type: 'text',
    group: 'Stack',
    label: 'Headline Copy',
    multiline: false,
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
  fontSize: {
    type: 'slider',
    group: 'Style',
    label: 'Font Size',
    min: 40,
    max: 180,
    step: 2,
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
  bgOpacity: {
    type: 'slider',
    group: 'Style',
    label: 'Photo Backdrop Opacity',
    min: 0,
    max: 100,
    step: 1,
    unit: '%',
  },
};

export const STROKE_REPEAT_PRESETS: ReadonlyArray<EffectPreset<StrokeRepeatParams>> = [
  {
    id: 'posterStack',
    label: 'Poster Stack',
    subtitle: 'Symmetric outline ribs',
    params: {
      repeats: 4,
      stepY: 34,
      stepX: 0,
      fontSize: 108,
      strokeWidth: 2,
      inkColor: '#fafafa',
      bgOpacity: 100,
    },
  },
  {
    id: 'staircase',
    label: 'Staircase Outline',
    subtitle: 'Diagonal kinetic stack',
    params: {
      repeats: 5,
      stepY: 28,
      stepX: 12,
      fontSize: 96,
      strokeWidth: 2,
      inkColor: '#38bdf8',
      bgOpacity: 90,
    },
  },
  {
    id: 'acidSignal',
    label: 'Acid Signal',
    subtitle: 'High-contrast void',
    params: {
      repeats: 6,
      stepY: 24,
      stepX: 0,
      fontSize: 112,
      strokeWidth: 1.5,
      inkColor: '#fde047',
      bgOpacity: 0,
    },
  },
  {
    id: 'minimalGhost',
    label: 'Minimal Ghost',
    subtitle: '2 delicate ribs',
    params: {
      repeats: 2,
      stepY: 42,
      stepX: 0,
      fontSize: 116,
      strokeWidth: 1.5,
      inkColor: '#18181b',
      bgOpacity: 100,
    },
  },
];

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
    if (params.bgOpacity > 0) {
      outCtx.save();
      outCtx.globalAlpha = params.bgOpacity / 100;
      outCtx.drawImage(source, 0, 0, W, H);
      outCtx.restore();
    } else {
      outCtx.fillStyle = '#09090b';
      outCtx.fillRect(0, 0, W, H);
    }

    const label = params.text.trim() || 'MODERN FORM';
    const scaleFactor = W / 900;
    const fontSize = Math.max(14, params.fontSize * scaleFactor);

    outCtx.save();
    outCtx.font = `700 ${fontSize}px "Inter", system-ui, sans-serif`;
    outCtx.textAlign = 'center';
    outCtx.textBaseline = 'middle';
    outCtx.strokeStyle = params.inkColor;
    outCtx.fillStyle = params.inkColor;
    outCtx.lineWidth = params.strokeWidth * scaleFactor;

    const cx = W * 0.5;
    const cy = H * 0.5;

    for (let i = params.repeats; i >= 1; i--) {
      const alpha = Math.max(0.12, 1 - (i / (params.repeats + 1)) * 0.85);
      const dx = i * params.stepX * scaleFactor;
      const dy = i * params.stepY * scaleFactor;

      outCtx.save();
      outCtx.globalAlpha = alpha;
      outCtx.strokeText(label, cx - dx, cy - dy);
      outCtx.strokeText(label, cx + dx, cy + dy);
      outCtx.restore();
    }

    outCtx.globalAlpha = 1;
    outCtx.fillText(label, cx, cy);
    outCtx.restore();
  },
};
