import type { Effect, EffectContext, EffectPreset, ParamSchema } from '../core/types';
import { buildScopeMaskCanvas } from '../core/webgl2';

export interface TypeMaskParams extends Record<string, unknown> {
  text: string;
  fontSize: number;
  lineHeight: number;
  fontFamily: 'Inter' | 'JetBrains Mono';
  fontWeight: '500' | '700' | '900';
  letterSpacing: number;
  align: 'left' | 'center' | 'right';
  offsetX: number;
  offsetY: number;
  uppercase: boolean;
  invertMask: boolean;
  bgColor: string;
  bgOpacity: number;
  strokeWidth: number;
  strokeColor: string;
  imageZoom: number;
  imageOffsetX: number;
  imageOffsetY: number;
}

export const TYPE_MASK_DEFAULTS: TypeMaskParams = {
  text: 'STYLUSH\nPOSTER\nSTUDIO',
  fontSize: 164,
  lineHeight: 0.9,
  fontFamily: 'Inter',
  fontWeight: '700',
  letterSpacing: 0,
  align: 'center',
  offsetX: 0,
  offsetY: 0,
  uppercase: false,
  invertMask: false,
  bgColor: '#09090b',
  bgOpacity: 100,
  strokeWidth: 0,
  strokeColor: '#fafafa',
  imageZoom: 110,
  imageOffsetX: 0,
  imageOffsetY: 0,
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
      { value: 'Inter', label: 'Inter' },
      { value: 'JetBrains Mono', label: 'JetBrains Mono' },
    ],
  },
  fontWeight: {
    type: 'segmented',
    group: 'Typography',
    label: 'Weight',
    options: [
      { value: '500', label: '500' },
      { value: '700', label: '700' },
      { value: '900', label: '900' },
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
  letterSpacing: {
    type: 'slider',
    group: 'Typography',
    label: 'Tracking',
    min: -10,
    max: 40,
    step: 1,
    unit: 'px',
  },
  align: {
    type: 'segmented',
    group: 'Typography',
    label: 'Alignment',
    options: [
      { value: 'left', label: 'Left' },
      { value: 'center', label: 'Center' },
      { value: 'right', label: 'Right' },
    ],
  },
  offsetX: {
    type: 'slider',
    group: 'Typography',
    label: 'Text Offset X',
    min: -40,
    max: 40,
    step: 1,
    unit: '%',
  },
  offsetY: {
    type: 'slider',
    group: 'Typography',
    label: 'Text Offset Y',
    min: -40,
    max: 40,
    step: 1,
    unit: '%',
  },
  uppercase: {
    type: 'toggle',
    group: 'Typography',
    label: 'Uppercase',
  },
  invertMask: {
    type: 'toggle',
    group: 'Mask & Ground',
    label: 'Invert Mask',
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
  bgOpacity: {
    type: 'slider',
    group: 'Mask & Ground',
    label: 'Ground Opacity',
    min: 0,
    max: 100,
    step: 1,
    unit: '%',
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
  imageOffsetX: {
    type: 'slider',
    group: 'Mask & Ground',
    label: 'Image Pan X',
    min: -50,
    max: 50,
    step: 1,
    unit: '%',
  },
  imageOffsetY: {
    type: 'slider',
    group: 'Mask & Ground',
    label: 'Image Pan Y',
    min: -50,
    max: 50,
    step: 1,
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
      fontWeight: '900',
      fontSize: 164,
      lineHeight: 0.9,
      letterSpacing: -2,
      align: 'center',
      uppercase: false,
      invertMask: false,
      bgColor: '#09090b',
      bgOpacity: 100,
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
      fontWeight: '700',
      fontSize: 160,
      lineHeight: 0.9,
      letterSpacing: 0,
      align: 'center',
      uppercase: false,
      invertMask: false,
      bgColor: '#f4f4f0',
      bgOpacity: 100,
      strokeWidth: 1.5,
      strokeColor: '#18181b',
      imageZoom: 120,
    },
  },
  {
    id: 'invertedStencil',
    label: 'Inverted Stencil',
    subtitle: 'Knockout type over full photo',
    params: {
      fontFamily: 'Inter',
      fontWeight: '900',
      fontSize: 168,
      lineHeight: 0.85,
      letterSpacing: 2,
      align: 'center',
      uppercase: true,
      invertMask: true,
      bgColor: '#09090b',
      bgOpacity: 100,
      strokeWidth: 0,
      imageZoom: 110,
    },
  },
  {
    id: 'monoSpecimen',
    label: 'Mono Specimen',
    subtitle: 'JetBrains Mono blocks',
    params: {
      fontFamily: 'JetBrains Mono',
      fontWeight: '700',
      fontSize: 130,
      lineHeight: 0.95,
      letterSpacing: 4,
      align: 'left',
      uppercase: false,
      invertMask: false,
      bgColor: '#09090b',
      bgOpacity: 100,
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
      fontWeight: '700',
      fontSize: 170,
      lineHeight: 0.9,
      letterSpacing: 0,
      align: 'center',
      uppercase: false,
      invertMask: false,
      bgColor: '#1e1b4b',
      bgOpacity: 100,
      strokeWidth: 2.5,
      strokeColor: '#38bdf8',
      imageZoom: 125,
    },
  },
  {
    id: 'ghostPhoto',
    label: 'Ghost Photo',
    subtitle: 'Translucent ground veil',
    params: {
      fontFamily: 'Inter',
      fontWeight: '900',
      fontSize: 164,
      lineHeight: 0.9,
      letterSpacing: 1,
      align: 'center',
      uppercase: false,
      invertMask: false,
      bgColor: '#09090b',
      bgOpacity: 70,
      strokeWidth: 1,
      strokeColor: '#fafafa',
      imageZoom: 115,
    },
  },
];

export interface TypeMaskLayout {
  lines: string[];
  scaleFactor: number;
  fontSize: number;
  lineHeightPx: number;
  letterSpacingPx: number;
  fontSpec: string;
  align: 'left' | 'center' | 'right';
  anchorX: number;
  startY: number;
  lineYs: number[];
  strokeWidthPx: number;
  imageRect: {
    x: number;
    y: number;
    width: number;
    height: number;
  };
}

const ALIGN_ANCHOR_RATIO: Record<'left' | 'center' | 'right', number> = {
  left: 0.08,
  center: 0.5,
  right: 0.92,
};

/**
 * Computes pure layout geometry for the Type Mask effect so typography
 * alignment, tracking, offsets, and image pan/zoom are deterministic and testable.
 */
export function computeTypeMaskLayout(
  params: TypeMaskParams,
  width: number,
  height: number,
): TypeMaskLayout {
  const lines = params.text
    .split('\n')
    .map((l) => (params.uppercase ? l.trim().toUpperCase() : l.trim()))
    .filter(Boolean);

  const scaleFactor = width / 900;
  const fontSize = Math.max(12, params.fontSize * scaleFactor);
  const lineHeightPx = fontSize * params.lineHeight;
  const letterSpacingPx = params.letterSpacing * scaleFactor;
  const fontSpec = `${params.fontWeight} ${fontSize}px "${params.fontFamily}", system-ui, sans-serif`;

  const anchorX =
    width * ALIGN_ANCHOR_RATIO[params.align] + (params.offsetX / 100) * width;
  const totalH = Math.max(0, lines.length - 1) * lineHeightPx;
  const startY =
    height * 0.5 - totalH * 0.5 + (params.offsetY / 100) * height;
  const lineYs = lines.map((_, i) => startY + i * lineHeightPx);

  const zoom = params.imageZoom / 100;
  const imageW = width * zoom;
  const imageH = height * zoom;
  const imageX = (width - imageW) * 0.5 + (params.imageOffsetX / 100) * width;
  const imageY = (height - imageH) * 0.5 + (params.imageOffsetY / 100) * height;

  return {
    lines,
    scaleFactor,
    fontSize,
    lineHeightPx,
    letterSpacingPx,
    fontSpec,
    align: params.align,
    anchorX,
    startY,
    lineYs,
    strokeWidthPx: params.strokeWidth * scaleFactor,
    imageRect: {
      x: imageX,
      y: imageY,
      width: imageW,
      height: imageH,
    },
  };
}

/**
 * Draws a single line of text with manual character tracking so letterSpacing
 * behaves consistently across all Canvas 2D implementations.
 */
export function drawTrackedText(
  ctx: OffscreenCanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  letterSpacing: number,
  align: 'left' | 'center' | 'right',
  mode: 'fill' | 'stroke',
): void {
  if (!text) return;

  const chars = Array.from(text);
  if (letterSpacing === 0 || chars.length <= 1) {
    ctx.save();
    ctx.textAlign = align;
    if (mode === 'fill') {
      ctx.fillText(text, x, y);
    } else {
      ctx.strokeText(text, x, y);
    }
    ctx.restore();
    return;
  }

  const widths = chars.map((ch) => ctx.measureText(ch).width);
  const totalWidth =
    widths.reduce((sum, w) => sum + w, 0) + letterSpacing * (chars.length - 1);

  let curX = x;
  if (align === 'center') {
    curX = x - totalWidth * 0.5;
  } else if (align === 'right') {
    curX = x - totalWidth;
  }

  ctx.save();
  ctx.textAlign = 'left';
  for (let i = 0; i < chars.length; i++) {
    if (mode === 'fill') {
      ctx.fillText(chars[i], curX, y);
    } else {
      ctx.strokeText(chars[i], curX, y);
    }
    curX += widths[i] + letterSpacing;
  }
  ctx.restore();
}

function renderTypeMaskLayer(
  targetCtx: OffscreenCanvasRenderingContext2D,
  source: ImageBitmap,
  params: TypeMaskParams,
  layout: TypeMaskLayout,
  width: number,
  height: number,
): void {
  const { imageRect, lines, lineYs, anchorX, letterSpacingPx, fontSpec } = layout;

  const textLayer = new OffscreenCanvas(width, height);
  const tCtx = textLayer.getContext('2d');
  if (!tCtx) return;

  tCtx.font = fontSpec;
  tCtx.textBaseline = 'middle';
  tCtx.fillStyle = '#ffffff';

  for (let i = 0; i < lines.length; i++) {
    drawTrackedText(
      tCtx,
      lines[i],
      anchorX,
      lineYs[i],
      letterSpacingPx,
      layout.align,
      'fill',
    );
  }

  tCtx.globalCompositeOperation = 'source-atop';
  if (params.invertMask) {
    tCtx.fillStyle = params.bgColor;
    tCtx.fillRect(0, 0, width, height);
  } else {
    tCtx.drawImage(
      source,
      imageRect.x,
      imageRect.y,
      imageRect.width,
      imageRect.height,
    );
  }

  targetCtx.clearRect(0, 0, width, height);

  const bgAlpha = Math.max(0, Math.min(1, params.bgOpacity / 100));

  if (params.invertMask) {
    targetCtx.drawImage(
      source,
      imageRect.x,
      imageRect.y,
      imageRect.width,
      imageRect.height,
    );
    if (bgAlpha > 0) {
      targetCtx.save();
      targetCtx.globalAlpha = bgAlpha;
      targetCtx.drawImage(textLayer, 0, 0);
      targetCtx.restore();
    }
  } else {
    if (bgAlpha < 1) {
      targetCtx.drawImage(
        source,
        imageRect.x,
        imageRect.y,
        imageRect.width,
        imageRect.height,
      );
    }
    if (bgAlpha > 0) {
      targetCtx.save();
      targetCtx.globalAlpha = bgAlpha;
      targetCtx.fillStyle = params.bgColor;
      targetCtx.fillRect(0, 0, width, height);
      targetCtx.restore();
    }
    targetCtx.drawImage(textLayer, 0, 0);
  }

  if (layout.strokeWidthPx > 0) {
    targetCtx.save();
    targetCtx.font = fontSpec;
    targetCtx.textBaseline = 'middle';
    targetCtx.strokeStyle = params.strokeColor;
    targetCtx.lineWidth = layout.strokeWidthPx;
    targetCtx.lineJoin = 'round';
    targetCtx.miterLimit = 2;
    for (let i = 0; i < lines.length; i++) {
      drawTrackedText(
        targetCtx,
        lines[i],
        anchorX,
        lineYs[i],
        letterSpacingPx,
        layout.align,
        'stroke',
      );
    }
    targetCtx.restore();
  }
}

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

    const layout = computeTypeMaskLayout(params, W, H);
    const maskCanvas = buildScopeMaskCanvas(ctx.mask, ctx.scope, W, H);

    if (!maskCanvas) {
      renderTypeMaskLayer(outCtx, source, params, layout, W, H);
      return;
    }

    const composed = new OffscreenCanvas(W, H);
    const cCtx = composed.getContext('2d');
    if (!cCtx) return;

    renderTypeMaskLayer(cCtx, source, params, layout, W, H);
    cCtx.globalCompositeOperation = 'destination-in';
    cCtx.drawImage(maskCanvas, 0, 0);

    outCtx.clearRect(0, 0, W, H);
    outCtx.drawImage(source, 0, 0, W, H);
    outCtx.drawImage(composed, 0, 0);
  },
};
