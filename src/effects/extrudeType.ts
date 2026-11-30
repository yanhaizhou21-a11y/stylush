import type { Effect, EffectContext, EffectPreset, ParamSchema } from '../core/types';
import { hexToRgb01 } from '../core/webgl2';

export interface ExtrudeTypeParams extends Record<string, unknown> {
  text: string;
  depth: number;
  angle: number;
  fontSize: number;
  faceColor: string;
  sideColor: string;
  shadowOpacity: number;
  bgOpacity: number;
}

export const EXTRUDE_TYPE_DEFAULTS: ExtrudeTypeParams = {
  text: 'STYLUSH\nVOLUME\n04',
  depth: 36,
  angle: 135,
  fontSize: 140,
  faceColor: '#fafafa',
  sideColor: '#0284c7',
  shadowOpacity: 0.5,
  bgOpacity: 0.65,
};

export const EXTRUDE_TYPE_SCHEMA: ParamSchema<ExtrudeTypeParams> = {
  text: {
    type: 'text',
    group: 'Typography',
    label: 'Headline Text',
    multiline: true,
    rows: 3,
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
};

export const EXTRUDE_TYPE_PRESETS: ReadonlyArray<EffectPreset<ExtrudeTypeParams>> = [
  {
    id: 'cobalt-block',
    label: 'Cobalt Block',
    subtitle: 'Crisp white face with deep blue wall',
    params: { depth: 36, angle: 135, fontSize: 140, faceColor: '#fafafa', sideColor: '#0284c7', shadowOpacity: 0.5, bgOpacity: 0.65 },
  },
  {
    id: 'acid-isometric',
    label: 'Acid Isometric',
    subtitle: 'High-contrast yellow slab',
    params: { depth: 48, angle: 45, fontSize: 132, faceColor: '#facc15', sideColor: '#16a34a', shadowOpacity: 0.65, bgOpacity: 0.45 },
  },
  {
    id: 'crimson-monolith',
    label: 'Crimson Monolith',
    subtitle: 'Heavy downward extrusion',
    params: { depth: 64, angle: 90, fontSize: 148, faceColor: '#fafafa', sideColor: '#dc2626', shadowOpacity: 0.75, bgOpacity: 0.35 },
  },
  {
    id: 'stark-slate',
    label: 'Stark Slate',
    subtitle: 'Architectural greyscale block',
    params: { depth: 28, angle: -135, fontSize: 144, faceColor: '#fafafa', sideColor: '#52525b', shadowOpacity: 0.4, bgOpacity: 0.2 },
  },
];

function shadedSideColor(hex: string, t: number): string {
  const [r, g, b] = hexToRgb01(hex);
  const shade = 0.28 + 0.72 * t;
  const ri = Math.max(0, Math.min(255, Math.round(r * shade * 255)));
  const gi = Math.max(0, Math.min(255, Math.round(g * shade * 255)));
  const bi = Math.max(0, Math.min(255, Math.round(b * shade * 255)));
  return `rgb(${ri}, ${gi}, ${bi})`;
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
    outCtx.fillStyle = '#09090b';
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
    const lineH = pxSize * 0.94;
    const startY = height * 0.5 - ((lines.length - 1) * lineH) * 0.5;
    const rad = (p.angle * Math.PI) / 180;
    const dx = Math.cos(rad);
    const dy = Math.sin(rad);
    const steps = Math.max(1, Math.round(p.depth * scale));

    outCtx.save();
    outCtx.font = `800 ${pxSize}px "Inter", system-ui, sans-serif`;
    outCtx.textAlign = 'center';
    outCtx.textBaseline = 'middle';
    outCtx.lineJoin = 'round';

    if (p.shadowOpacity > 0) {
      outCtx.save();
      outCtx.shadowColor = `rgba(0, 0, 0, ${p.shadowOpacity})`;
      outCtx.shadowBlur = Math.max(8, 22 * scale);
      outCtx.shadowOffsetX = dx * (steps + 8 * scale);
      outCtx.shadowOffsetY = dy * (steps + 8 * scale);
      outCtx.fillStyle = shadedSideColor(p.sideColor, 0.1);
      for (let i = 0; i < lines.length; i++) {
        outCtx.fillText(lines[i], width * 0.5, startY + i * lineH);
      }
      outCtx.restore();
    }

    for (let s = steps; s >= 1; s--) {
      const t = 1 - s / steps;
      outCtx.fillStyle = shadedSideColor(p.sideColor, t);
      const ox = dx * s;
      const oy = dy * s;
      for (let i = 0; i < lines.length; i++) {
        outCtx.fillText(lines[i], width * 0.5 + ox, startY + i * lineH + oy);
      }
    }

    outCtx.fillStyle = p.faceColor;
    for (let i = 0; i < lines.length; i++) {
      outCtx.fillText(lines[i], width * 0.5, startY + i * lineH);
    }

    outCtx.restore();
  },
};
