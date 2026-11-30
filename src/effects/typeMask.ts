import type { Effect, EffectContext, EffectPreset, ParamSchema } from '../core/types';

export interface TypeMaskParams extends Record<string, unknown> {
  text: string;
  fontSize: number;
  lineHeight: number;
  fontFamily: 'Inter' | 'JetBrains Mono';
  bgColor: string;
  strokeWidth: number;
  strokeColor: string;
  imageZoom: number;
}

export const TYPE_MASK_DEFAULTS: TypeMaskParams = {
  text: 'STYLUSH\nPOSTER\nSTUDIO',
  fontSize: 164,
  lineHeight: 0.9,
  fontFamily: 'Inter',
  bgColor: '#09090b',
  strokeWidth: 0,
  strokeColor: '#fafafa',
  imageZoom: 110,
};

export const TYPE_MASK_SCHEMA: ParamSchema<TypeMaskParams> = {
  text: {
    type: 'text',
    group: 'Typography',
    label: 'Headline Text',
    multiline: true,
    rows: 3,
  },
  fontFamily: {
    type: 'segmented',
    group: 'Typography',
    label: 'Typeface',
    options: [
      { value: 'Inter', label: 'Inter Bold' },
      { value: 'JetBrains Mono', label: 'JetBrains Mono' },
    ],
  },
  fontSize: {
    type: 'slider',
    group: 'Typography',
    label: 'Font Size',
    min: 48,
    max: 260,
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
  bgColor: {
    type: 'color',
    group: 'Mask & Ground',
    label: 'Poster Ground',
    swatches: [
      { value: '#09090b', label: 'VOID' },
      { value: '#f4f4f0', label: 'WARM' },
      { value: '#ffffff', label: 'WHITE' },
      { value: '#1e1b4b', label: 'INDIGO' },
    ],
  },
  imageZoom: {
    type: 'slider',
    group: 'Mask & Ground',
    label: 'Image Fill Zoom',
    min: 100,
    max: 200,
    step: 5,
    unit: '%',
  },
  strokeWidth: {
    type: 'slider',
    group: 'Mask & Ground',
    label: 'Outline Stroke',
    min: 0,
    max: 6,
    step: 0.5,
    unit: 'px',
  },
  strokeColor: {
    type: 'color',
    group: 'Mask & Ground',
    label: 'Stroke Color',
    visibleWhen: (p) => Number(p.strokeWidth) > 0,
    swatches: [
      { value: '#fafafa', label: 'WHITE' },
      { value: '#18181b', label: 'INK' },
      { value: '#38bdf8', label: 'CYAN' },
      { value: '#f59e0b', label: 'AMBER' },
    ],
  },
};

export const TYPE_MASK_PRESETS: ReadonlyArray<EffectPreset<TypeMaskParams>> = [
  {
    id: 'swissPoster',
    label: 'Swiss Poster',
    subtitle: 'Heavy Inter on void',
    params: {
      fontFamily: 'Inter',
      fontSize: 164,
      lineHeight: 0.9,
      bgColor: '#09090b',
      strokeWidth: 0,
      imageZoom: 110,
    },
  },
  {
    id: 'warmCutout',
    label: 'Gallery Paper',
    subtitle: 'Image mask on warm stock',
    params: {
      fontFamily: 'Inter',
      fontSize: 160,
      lineHeight: 0.92,
      bgColor: '#f4f4f0',
      strokeWidth: 1.5,
      strokeColor: '#18181b',
      imageZoom: 120,
    },
  },
  {
    id: 'monoSpecimen',
    label: 'Mono Specimen',
    subtitle: 'JetBrains Mono blocks',
    params: {
      fontFamily: 'JetBrains Mono',
      fontSize: 130,
      lineHeight: 0.95,
      bgColor: '#09090b',
      strokeWidth: 0,
      imageZoom: 115,
    },
  },
  {
    id: 'outlinedFill',
    label: 'Cyan Outline',
    subtitle: 'Crisp hairline framing',
    params: {
      fontFamily: 'Inter',
      fontSize: 170,
      lineHeight: 0.88,
      bgColor: '#1e1b4b',
      strokeWidth: 2.5,
      strokeColor: '#38bdf8',
      imageZoom: 125,
    },
  },
];

export const typeMaskEffect: Effect<TypeMaskParams> = {
  id: 'imageInText',
  name: 'Type Mask',
  category: 'type',
  params: TYPE_MASK_SCHEMA,
  defaults: TYPE_MASK_DEFAULTS,
  presets: TYPE_MASK_PRESETS,

  render(ctx: EffectContext<TypeMaskParams>): void {
    const { params, out, source } = ctx;
    const W = out.width;
    const H = out.height;
    const outCtx = out.getContext('2d');
    if (!outCtx) return;

    const lines = params.text
      .split('\n')
      .map((l) => l.trim())
      .filter(Boolean);
    const scaleFactor = W / 900;
    const fontSize = Math.max(12, params.fontSize * scaleFactor);
    const lineH = fontSize * params.lineHeight;
    const fontSpec = `700 ${fontSize}px "${params.fontFamily}", system-ui, sans-serif`;

    // Render masked image into an isolated layer so background fill doesn't bleed
    const textLayer = new OffscreenCanvas(W, H);
    const tCtx = textLayer.getContext('2d');
    if (!tCtx) return;

    tCtx.font = fontSpec;
    tCtx.textAlign = 'center';
    tCtx.textBaseline = 'middle';
    tCtx.fillStyle = '#ffffff';

    const totalH = (lines.length - 1) * lineH;
    const startY = H * 0.5 - totalH * 0.5;

    for (let i = 0; i < lines.length; i++) {
      tCtx.fillText(lines[i], W * 0.5, startY + i * lineH);
    }

    tCtx.globalCompositeOperation = 'source-atop';
    const zoom = params.imageZoom / 100;
    const drawW = W * zoom;
    const drawH = H * zoom;
    tCtx.drawImage(source, (W - drawW) * 0.5, (H - drawH) * 0.5, drawW, drawH);

    outCtx.clearRect(0, 0, W, H);
    outCtx.fillStyle = params.bgColor;
    outCtx.fillRect(0, 0, W, H);
    outCtx.drawImage(textLayer, 0, 0);

    if (params.strokeWidth > 0) {
      outCtx.save();
      outCtx.font = fontSpec;
      outCtx.textAlign = 'center';
      outCtx.textBaseline = 'middle';
      outCtx.strokeStyle = params.strokeColor;
      outCtx.lineWidth = params.strokeWidth * scaleFactor;
      for (let i = 0; i < lines.length; i++) {
        outCtx.strokeText(lines[i], W * 0.5, startY + i * lineH);
      }
      outCtx.restore();
    }
  },
};
