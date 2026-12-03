import type { Effect, EffectContext, EffectPreset, ParamSchema } from '../core/types';
import { hexToRgb01 } from '../core/webgl2';

export type ExtrudeFontFamily = 'Inter' | 'JetBrains Mono';
export type ExtrudeAlign = 'left' | 'center' | 'right';
export type ExtrudeMode = 'parallel' | 'perspective' | 'isometric';
export type ExtrudeSideStyle = 'smooth' | 'ribbed' | 'wireframe';

export interface ExtrudeTypeParams extends Record<string, unknown> {
  text: string;
  fontFamily: ExtrudeFontFamily;
  fontSize: number;
  lineHeight: number;
  letterSpacing: number;
  align: ExtrudeAlign;
  depth: number;
  angle: number;
  extrudeMode: ExtrudeMode;
  taper: number;
  sideStyle: ExtrudeSideStyle;
  faceColor: string;
  sideColor: string;
  useSideGradient: boolean;
  sideEndColor: string;
  faceOutline: number;
  outlineColor: string;
  highlightEdge: boolean;
  shadowOpacity: number;
  bgOpacity: number;
  bgColor: string;
}

export const EXTRUDE_TYPE_DEFAULTS: ExtrudeTypeParams = {
  text: 'STYLUSH\nVOLUME\n04',
  fontFamily: 'Inter',
  fontSize: 140,
  lineHeight: 0.95,
  letterSpacing: 0,
  align: 'center',
  depth: 36,
  angle: 135,
  extrudeMode: 'parallel',
  taper: 80,
  sideStyle: 'smooth',
  faceColor: '#fafafa',
  sideColor: '#0284c7',
  useSideGradient: false,
  sideEndColor: '#1e1b4b',
  faceOutline: 0,
  outlineColor: '#09090b',
  highlightEdge: false,
  shadowOpacity: 0.5,
  bgOpacity: 0.65,
  bgColor: '#09090b',
};

export const EXTRUDE_TYPE_SCHEMA: ParamSchema<ExtrudeTypeParams> = {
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
    label: 'Font Family',
    options: [
      { value: 'Inter', label: 'Inter' },
      { value: 'JetBrains Mono', label: 'JetBrains Mono' },
    ],
  },
  fontSize: {
    type: 'slider',
    group: 'Typography',
    label: 'Font Size',
    min: 40,
    max: 240,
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
  depth: {
    type: 'slider',
    group: 'Extrusion',
    label: 'Extrude Depth',
    min: 6,
    max: 90,
    step: 2,
    unit: 'px',
  },
  angle: {
    type: 'slider',
    group: 'Extrusion',
    label: 'Extrude Angle',
    min: -180,
    max: 180,
    step: 5,
    unit: '°',
  },
  extrudeMode: {
    type: 'segmented',
    group: 'Extrusion',
    label: 'Extrude Mode',
    options: [
      { value: 'parallel', label: 'Parallel' },
      { value: 'perspective', label: 'Perspective' },
      { value: 'isometric', label: 'Isometric' },
    ],
  },
  taper: {
    type: 'slider',
    group: 'Extrusion',
    label: 'Back Taper',
    min: 50,
    max: 100,
    step: 2,
    unit: '%',
    visibleWhen: (p) => p.extrudeMode === 'perspective',
  },
  sideStyle: {
    type: 'segmented',
    group: 'Extrusion',
    label: 'Side Style',
    options: [
      { value: 'smooth', label: 'Smooth' },
      { value: 'ribbed', label: 'Ribbed' },
      { value: 'wireframe', label: 'Wireframe' },
    ],
  },
  faceColor: {
    type: 'color',
    group: 'Palette',
    label: 'Face Color',
    swatches: [
      { value: '#fafafa', label: 'WHITE' },
      { value: '#facc15', label: 'ACID' },
      { value: '#38bdf8', label: 'SKY' },
      { value: '#18181b', label: 'INK' },
    ],
  },
  sideColor: {
    type: 'color',
    group: 'Palette',
    label: 'Side Wall',
    swatches: [
      { value: '#0284c7', label: 'COBALT' },
      { value: '#dc2626', label: 'CRIMSON' },
      { value: '#16a34a', label: 'EMERALD' },
      { value: '#52525b', label: 'SLATE' },
    ],
  },
  useSideGradient: {
    type: 'toggle',
    group: 'Palette',
    label: 'Side Gradient',
  },
  sideEndColor: {
    type: 'color',
    group: 'Palette',
    label: 'Side Back Color',
    visibleWhen: (p) => Boolean(p.useSideGradient),
    swatches: [
      { value: '#1e1b4b', label: 'INDIGO' },
      { value: '#450a0a', label: 'OXBLOOD' },
      { value: '#052e16', label: 'PINE' },
      { value: '#09090b', label: 'VOID' },
    ],
  },
  faceOutline: {
    type: 'slider',
    group: 'Palette',
    label: 'Face Outline',
    min: 0,
    max: 6,
    step: 0.5,
    unit: 'px',
  },
  outlineColor: {
    type: 'color',
    group: 'Palette',
    label: 'Outline Color',
    visibleWhen: (p) => Number(p.faceOutline) > 0,
    swatches: [
      { value: '#09090b', label: 'VOID' },
      { value: '#fafafa', label: 'WHITE' },
      { value: '#38bdf8', label: 'SKY' },
      { value: '#facc15', label: 'ACID' },
    ],
  },
  highlightEdge: {
    type: 'toggle',
    group: 'Palette',
    label: 'Edge Highlight',
  },
  shadowOpacity: {
    type: 'slider',
    group: 'Backdrop',
    label: 'Drop Shadow',
    min: 0,
    max: 1,
    step: 0.05,
    format: (v) => `${Math.round(v * 100)}%`,
  },
  bgOpacity: {
    type: 'slider',
    group: 'Backdrop',
    label: 'Image Opacity',
    min: 0,
    max: 1,
    step: 0.05,
    format: (v) => `${Math.round(v * 100)}%`,
  },
  bgColor: {
    type: 'color',
    group: 'Backdrop',
    label: 'Backdrop Color',
    visibleWhen: (p) => Number(p.bgOpacity) < 1,
    swatches: [
      { value: '#09090b', label: 'VOID' },
      { value: '#18181b', label: 'ZINC' },
      { value: '#0c4a6e', label: 'ABYSS' },
      { value: '#fafafa', label: 'PAPER' },
    ],
  },
};

export const EXTRUDE_TYPE_PRESETS: ReadonlyArray<EffectPreset<ExtrudeTypeParams>> = [
  {
    id: 'cobalt-block',
    label: 'Cobalt Block',
    subtitle: 'Crisp white face with deep blue wall',
    params: {
      depth: 36,
      angle: 135,
      fontSize: 140,
      fontFamily: 'Inter',
      align: 'center',
      extrudeMode: 'parallel',
      sideStyle: 'smooth',
      useSideGradient: false,
      faceColor: '#fafafa',
      sideColor: '#0284c7',
      faceOutline: 0,
      highlightEdge: false,
      shadowOpacity: 0.5,
      bgOpacity: 0.65,
      bgColor: '#09090b',
    },
  },
  {
    id: 'perspective-monolith',
    label: 'Perspective Monolith',
    subtitle: 'Tapered 3D depth with indigo gradient',
    params: {
      depth: 56,
      angle: 120,
      fontSize: 144,
      fontFamily: 'Inter',
      align: 'center',
      extrudeMode: 'perspective',
      taper: 70,
      sideStyle: 'smooth',
      useSideGradient: true,
      faceColor: '#fafafa',
      sideColor: '#38bdf8',
      sideEndColor: '#1e1b4b',
      faceOutline: 0,
      highlightEdge: true,
      shadowOpacity: 0.65,
      bgOpacity: 0.4,
      bgColor: '#09090b',
    },
  },
  {
    id: 'acid-isometric',
    label: 'Acid Isometric',
    subtitle: 'High-contrast yellow slab in isometric projection',
    params: {
      depth: 48,
      angle: 45,
      fontSize: 132,
      fontFamily: 'Inter',
      align: 'center',
      extrudeMode: 'isometric',
      sideStyle: 'smooth',
      useSideGradient: false,
      faceColor: '#facc15',
      sideColor: '#16a34a',
      faceOutline: 2,
      outlineColor: '#09090b',
      highlightEdge: false,
      shadowOpacity: 0.65,
      bgOpacity: 0.45,
      bgColor: '#09090b',
    },
  },
  {
    id: 'ribbed-brutalist',
    label: 'Ribbed Brutalist',
    subtitle: 'Monospace left-aligned ribbed extrusion',
    params: {
      depth: 52,
      angle: 135,
      fontSize: 136,
      fontFamily: 'JetBrains Mono',
      align: 'left',
      extrudeMode: 'parallel',
      sideStyle: 'ribbed',
      useSideGradient: false,
      faceColor: '#fafafa',
      sideColor: '#52525b',
      faceOutline: 1.5,
      outlineColor: '#09090b',
      highlightEdge: true,
      shadowOpacity: 0.6,
      bgOpacity: 0.25,
      bgColor: '#09090b',
    },
  },
  {
    id: 'crimson-monolith',
    label: 'Crimson Monolith',
    subtitle: 'Heavy downward extrusion with oxblood fade',
    params: {
      depth: 64,
      angle: 90,
      fontSize: 148,
      fontFamily: 'Inter',
      align: 'center',
      extrudeMode: 'parallel',
      sideStyle: 'smooth',
      useSideGradient: true,
      faceColor: '#fafafa',
      sideColor: '#dc2626',
      sideEndColor: '#450a0a',
      faceOutline: 0,
      highlightEdge: true,
      shadowOpacity: 0.75,
      bgOpacity: 0.35,
      bgColor: '#09090b',
    },
  },
  {
    id: 'wireframe-3d',
    label: 'Wireframe 3D',
    subtitle: 'Hollow vector slices with perspective taper',
    params: {
      depth: 44,
      angle: -135,
      fontSize: 138,
      fontFamily: 'JetBrains Mono',
      align: 'center',
      extrudeMode: 'perspective',
      taper: 76,
      sideStyle: 'wireframe',
      useSideGradient: true,
      faceColor: '#18181b',
      sideColor: '#38bdf8',
      sideEndColor: '#1e1b4b',
      faceOutline: 2,
      outlineColor: '#38bdf8',
      highlightEdge: false,
      shadowOpacity: 0.35,
      bgOpacity: 0.2,
      bgColor: '#09090b',
    },
  },
];

export interface ExtrudeSliceInput {
  steps: number;
  dx: number;
  dy: number;
  extrudeMode: ExtrudeMode;
  taper: number;
  sideColor: string;
  sideEndColor: string;
  useSideGradient: boolean;
  sideStyle: ExtrudeSideStyle;
}

export interface ExtrudeSlice {
  t: number;
  offsetX: number;
  offsetY: number;
  scale: number;
  r: number;
  g: number;
  b: number;
  color: string;
}

export function computeExtrudeSlices(input: ExtrudeSliceInput): ExtrudeSlice[] {
  const steps = Math.max(1, Math.round(input.steps));
  const [frontR, frontG, frontB] = hexToRgb01(input.sideColor);
  const [backR, backG, backB] = hexToRgb01(input.sideEndColor);
  const backScale = Math.max(0.5, Math.min(1, input.taper / 100));
  const bandPeriod = Math.max(2, Math.round(steps / 10));

  const slices: ExtrudeSlice[] = [];
  for (let s = steps; s >= 1; s--) {
    const t = 1 - s / steps;
    const scale =
      input.extrudeMode === 'perspective'
        ? backScale + (1 - backScale) * t
        : 1;

    const baseR = input.useSideGradient ? backR + (frontR - backR) * t : frontR;
    const baseG = input.useSideGradient ? backG + (frontG - backG) * t : frontG;
    const baseB = input.useSideGradient ? backB + (frontB - backB) * t : frontB;

    let shade = 0.28 + 0.72 * t;
    if (input.sideStyle === 'ribbed') {
      const isBrightBand = Math.floor((steps - s) / bandPeriod) % 2 === 0;
      shade *= isBrightBand ? 1.05 : 0.45;
    }

    const r = Math.max(0, Math.min(255, Math.round(baseR * shade * 255)));
    const g = Math.max(0, Math.min(255, Math.round(baseG * shade * 255)));
    const b = Math.max(0, Math.min(255, Math.round(baseB * shade * 255)));

    slices.push({
      t,
      offsetX: input.dx * s,
      offsetY: input.dy * s,
      scale,
      r,
      g,
      b,
      color: `rgb(${r}, ${g}, ${b})`,
    });
  }

  return slices;
}

function drawTextLine(
  ctx: OffscreenCanvasRenderingContext2D,
  text: string,
  anchorX: number,
  y: number,
  align: ExtrudeAlign,
  letterSpacing: number,
  mode: 'fill' | 'stroke',
): void {
  if (letterSpacing === 0 || text.length <= 1) {
    ctx.textAlign = align;
    if (mode === 'fill') {
      ctx.fillText(text, anchorX, y);
    } else {
      ctx.strokeText(text, anchorX, y);
    }
    return;
  }

  const chars = Array.from(text);
  const widths = chars.map((ch) => ctx.measureText(ch).width);
  const totalWidth =
    widths.reduce((sum, w) => sum + w, 0) +
    letterSpacing * Math.max(0, chars.length - 1);

  let cursorX = anchorX;
  if (align === 'center') {
    cursorX = anchorX - totalWidth * 0.5;
  } else if (align === 'right') {
    cursorX = anchorX - totalWidth;
  }

  ctx.textAlign = 'left';
  for (let i = 0; i < chars.length; i++) {
    if (mode === 'fill') {
      ctx.fillText(chars[i], cursorX, y);
    } else {
      ctx.strokeText(chars[i], cursorX, y);
    }
    cursorX += widths[i] + letterSpacing;
  }
}

function drawLines(
  ctx: OffscreenCanvasRenderingContext2D,
  lines: string[],
  anchorX: number,
  startY: number,
  lineH: number,
  align: ExtrudeAlign,
  letterSpacing: number,
  mode: 'fill' | 'stroke',
): void {
  for (let i = 0; i < lines.length; i++) {
    drawTextLine(ctx, lines[i], anchorX, startY + i * lineH, align, letterSpacing, mode);
  }
}

export const extrudeTypeEffect: Effect<ExtrudeTypeParams> = {
  id: 'extrudeType',
  name: '3D Extrude',
  category: 'type',
  params: EXTRUDE_TYPE_SCHEMA,
  defaults: EXTRUDE_TYPE_DEFAULTS,
  presets: EXTRUDE_TYPE_PRESETS,
  render(ctx: EffectContext<ExtrudeTypeParams>) {
    const { width, height } = ctx.out;
    const outCtx = ctx.out.getContext('2d');
    if (!outCtx) return;

    const p = ctx.params;
    outCtx.clearRect(0, 0, width, height);
    outCtx.fillStyle = p.bgColor;
    outCtx.fillRect(0, 0, width, height);

    if (p.bgOpacity > 0) {
      outCtx.save();
      outCtx.globalAlpha = p.bgOpacity;
      outCtx.drawImage(ctx.source, 0, 0, width, height);
      outCtx.restore();
    }

    const lines = p.text
      .split('\n')
      .map((l) => l.trim())
      .filter(Boolean);
    if (lines.length === 0) return;

    const scale = width / 900;
    const pxSize = Math.max(16, p.fontSize * scale);
    const lineH = pxSize * p.lineHeight;
    const startY = height * 0.5 - ((lines.length - 1) * lineH) * 0.5;
    const anchorX =
      p.align === 'left'
        ? width * 0.08
        : p.align === 'right'
          ? width * 0.92
          : width * 0.5;
    const spacingPx = p.letterSpacing * scale;

    const rad = (p.angle * Math.PI) / 180;
    const dx = Math.cos(rad);
    const dy = Math.sin(rad);
    const steps = Math.max(1, Math.round(p.depth * scale));

    const fontStack =
      p.fontFamily === 'JetBrains Mono'
        ? `"JetBrains Mono", ui-monospace, monospace`
        : `"Inter", system-ui, sans-serif`;

    outCtx.save();
    outCtx.font = `800 ${pxSize}px ${fontStack}`;
    outCtx.textBaseline = 'middle';
    outCtx.lineJoin = 'round';

    if (p.extrudeMode === 'isometric') {
      outCtx.translate(width * 0.5, height * 0.5);
      outCtx.transform(1, -0.22, 0.32, 0.92, 0, 0);
      outCtx.translate(-width * 0.5, -height * 0.5);
    }

    const slices = computeExtrudeSlices({
      steps,
      dx,
      dy,
      extrudeMode: p.extrudeMode,
      taper: p.taper,
      sideColor: p.sideColor,
      sideEndColor: p.sideEndColor,
      useSideGradient: p.useSideGradient,
      sideStyle: p.sideStyle,
    });

    if (p.shadowOpacity > 0 && slices.length > 0) {
      outCtx.save();
      outCtx.shadowColor = `rgba(0, 0, 0, ${p.shadowOpacity})`;
      outCtx.shadowBlur = Math.max(8, 22 * scale);
      outCtx.shadowOffsetX = dx * (steps + 8 * scale);
      outCtx.shadowOffsetY = dy * (steps + 8 * scale);
      outCtx.fillStyle = slices[0].color;
      drawLines(outCtx, lines, anchorX, startY, lineH, p.align, spacingPx, 'fill');
      outCtx.restore();
    }

    const wireframeLineWidth = Math.max(1, 1.5 * scale);
    for (let i = 0; i < slices.length; i++) {
      const slice = slices[i];
      outCtx.save();
      if (slice.scale !== 1) {
        outCtx.translate(width * 0.5 + slice.offsetX, height * 0.5 + slice.offsetY);
        outCtx.scale(slice.scale, slice.scale);
        outCtx.translate(-width * 0.5, -height * 0.5);
      } else {
        outCtx.translate(slice.offsetX, slice.offsetY);
      }

      if (p.sideStyle === 'wireframe') {
        outCtx.strokeStyle = slice.color;
        outCtx.lineWidth = wireframeLineWidth;
        drawLines(outCtx, lines, anchorX, startY, lineH, p.align, spacingPx, 'stroke');
      } else {
        outCtx.fillStyle = slice.color;
        drawLines(outCtx, lines, anchorX, startY, lineH, p.align, spacingPx, 'fill');
      }
      outCtx.restore();
    }

    if (p.highlightEdge) {
      outCtx.save();
      outCtx.translate(-dx * 0.75 * scale, -dy * 0.75 * scale);
      outCtx.strokeStyle = 'rgba(255, 255, 255, 0.5)';
      outCtx.lineWidth = Math.max(1, 1.5 * scale);
      drawLines(outCtx, lines, anchorX, startY, lineH, p.align, spacingPx, 'stroke');
      outCtx.restore();
    }

    outCtx.fillStyle = p.faceColor;
    drawLines(outCtx, lines, anchorX, startY, lineH, p.align, spacingPx, 'fill');

    if (p.faceOutline > 0) {
      outCtx.strokeStyle = p.outlineColor;
      outCtx.lineWidth = Math.max(0.5, p.faceOutline * scale);
      drawLines(outCtx, lines, anchorX, startY, lineH, p.align, spacingPx, 'stroke');
    }

    outCtx.restore();
  },
};
