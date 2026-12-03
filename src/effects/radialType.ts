import type { Effect, EffectContext, EffectPreset, ParamSchema } from '../core/types';

export type RadialLayout = 'concentric' | 'spiral' | 'ellipse';
export type RadialFontFamily = 'JetBrains Mono' | 'Inter';
export type RadialDirection = 'alternate' | 'clockwise' | 'counter';
export type RadialOrientation = 'outward' | 'inward';

export interface RadialTypeParams extends Record<string, unknown> {
  text: string;
  layout: RadialLayout;
  rings: number;
  radius: number;
  ringSpacing: number;
  ellipseRatio: number;
  fontFamily: RadialFontFamily;
  fontSize: number;
  letterSpacing: number;
  orientation: RadialOrientation;
  strokeOnly: boolean;
  strokeWidth: number;
  centerX: number;
  centerY: number;
  rotation: number;
  direction: RadialDirection;
  inkColor: string;
  useAccent: boolean;
  accentColor: string;
  showGuides: boolean;
  bgOpacity: number;
  bgColor: string;
}

export const RADIAL_TYPE_DEFAULTS: RadialTypeParams = {
  text: 'GENERATIVE GRAPHIC STUDIO • STYLUSH ARCHIVE • ',
  layout: 'concentric',
  rings: 3,
  radius: 36,
  ringSpacing: 1.65,
  ellipseRatio: 68,
  fontFamily: 'JetBrains Mono',
  fontSize: 28,
  letterSpacing: 6,
  orientation: 'outward',
  strokeOnly: false,
  strokeWidth: 1.5,
  centerX: 50,
  centerY: 50,
  rotation: 0,
  direction: 'alternate',
  inkColor: '#fafafa',
  useAccent: false,
  accentColor: '#38bdf8',
  showGuides: true,
  bgOpacity: 100,
  bgColor: '#09090b',
};

export const RADIAL_TYPE_SCHEMA: ParamSchema<RadialTypeParams> = {
  text: {
    type: 'text',
    group: 'Rings',
    label: 'Ring Copy',
    multiline: false,
  },
  layout: {
    type: 'segmented',
    group: 'Rings',
    label: 'Layout Mode',
    options: [
      { value: 'concentric', label: 'Concentric' },
      { value: 'spiral', label: 'Spiral' },
      { value: 'ellipse', label: 'Ellipse' },
    ],
  },
  rings: {
    type: 'slider',
    group: 'Rings',
    label: 'Concentric Rings',
    min: 1,
    max: 6,
    step: 1,
  },
  radius: {
    type: 'slider',
    group: 'Rings',
    label: 'Outer Radius',
    min: 15,
    max: 48,
    step: 1,
    unit: '%',
  },
  ringSpacing: {
    type: 'slider',
    group: 'Rings',
    label: 'Ring Spacing',
    min: 1.1,
    max: 2.6,
    step: 0.05,
  },
  ellipseRatio: {
    type: 'slider',
    group: 'Rings',
    label: 'Ellipse Ratio',
    min: 40,
    max: 100,
    step: 2,
    unit: '%',
    visibleWhen: (p) => p.layout === 'ellipse',
  },
  fontFamily: {
    type: 'segmented',
    group: 'Typography',
    label: 'Font Family',
    options: [
      { value: 'JetBrains Mono', label: 'Mono' },
      { value: 'Inter', label: 'Inter' },
    ],
  },
  fontSize: {
    type: 'slider',
    group: 'Typography',
    label: 'Font Size',
    min: 14,
    max: 56,
    step: 1,
    unit: 'px',
  },
  letterSpacing: {
    type: 'slider',
    group: 'Typography',
    label: 'Letter Spacing',
    min: 0,
    max: 24,
    step: 1,
    unit: 'px',
  },
  orientation: {
    type: 'segmented',
    group: 'Typography',
    label: 'Glyph Orientation',
    options: [
      { value: 'outward', label: 'Outward' },
      { value: 'inward', label: 'Inward' },
    ],
  },
  strokeOnly: {
    type: 'toggle',
    group: 'Typography',
    label: 'Stroke Only',
  },
  strokeWidth: {
    type: 'slider',
    group: 'Typography',
    label: 'Stroke Width',
    min: 0.5,
    max: 4,
    step: 0.5,
    unit: 'px',
    visibleWhen: (p) => Boolean(p.strokeOnly),
  },
  centerX: {
    type: 'slider',
    group: 'Layout',
    label: 'Center X',
    min: 15,
    max: 85,
    step: 1,
    unit: '%',
  },
  centerY: {
    type: 'slider',
    group: 'Layout',
    label: 'Center Y',
    min: 15,
    max: 85,
    step: 1,
    unit: '%',
  },
  rotation: {
    type: 'slider',
    group: 'Layout',
    label: 'Ring Rotation',
    min: 0,
    max: 360,
    step: 5,
    unit: '°',
  },
  direction: {
    type: 'segmented',
    group: 'Layout',
    label: 'Spin Direction',
    options: [
      { value: 'alternate', label: 'Alternate' },
      { value: 'clockwise', label: 'CW' },
      { value: 'counter', label: 'CCW' },
    ],
  },
  inkColor: {
    type: 'color',
    group: 'Layout',
    label: 'Ink Color',
    swatches: [
      { value: '#fafafa', label: 'WHITE' },
      { value: '#18181b', label: 'INK' },
      { value: '#38bdf8', label: 'CYAN' },
      { value: '#f59e0b', label: 'AMBER' },
    ],
  },
  useAccent: {
    type: 'toggle',
    group: 'Layout',
    label: 'Use Accent Color',
  },
  accentColor: {
    type: 'color',
    group: 'Layout',
    label: 'Accent Color',
    swatches: [
      { value: '#38bdf8', label: 'CYAN' },
      { value: '#f59e0b', label: 'AMBER' },
      { value: '#f43f5e', label: 'ROSE' },
      { value: '#a3e635', label: 'LIME' },
    ],
    visibleWhen: (p) => Boolean(p.useAccent),
  },
  showGuides: {
    type: 'toggle',
    group: 'Layout',
    label: 'Show Orbital Hairlines',
  },
  bgOpacity: {
    type: 'slider',
    group: 'Layout',
    label: 'Photo Backdrop Opacity',
    min: 0,
    max: 100,
    step: 1,
    unit: '%',
  },
  bgColor: {
    type: 'color',
    group: 'Layout',
    label: 'Backdrop Color',
    swatches: [
      { value: '#09090b', label: 'VOID' },
      { value: '#18181b', label: 'INK' },
      { value: '#fafafa', label: 'PAPER' },
      { value: '#0c4a6e', label: 'NAVY' },
    ],
    visibleWhen: (p) => Number(p.bgOpacity) < 100,
  },
};

export const RADIAL_TYPE_PRESETS: ReadonlyArray<EffectPreset<RadialTypeParams>> = [
  {
    id: 'orbitalStamp',
    label: 'Orbital Stamp',
    subtitle: '3 concentric rings',
    params: {
      layout: 'concentric',
      rings: 3,
      radius: 38,
      ringSpacing: 1.65,
      fontSize: 28,
      rotation: 0,
      letterSpacing: 6,
      inkColor: '#fafafa',
      strokeOnly: false,
      useAccent: false,
      showGuides: true,
      bgOpacity: 100,
    },
  },
  {
    id: 'spiralVortex',
    label: 'Spiral Vortex',
    subtitle: 'Archimedean 4-turn spiral',
    params: {
      layout: 'spiral',
      rings: 4,
      radius: 42,
      ringSpacing: 1.45,
      fontFamily: 'JetBrains Mono',
      fontSize: 22,
      rotation: 0,
      direction: 'clockwise',
      orientation: 'outward',
      letterSpacing: 4,
      inkColor: '#fafafa',
      useAccent: true,
      accentColor: '#38bdf8',
      strokeOnly: false,
      showGuides: true,
      bgOpacity: 75,
      bgColor: '#09090b',
    },
  },
  {
    id: 'concentricHalo',
    label: 'Concentric Halo',
    subtitle: 'Dense 5-ring seal',
    params: {
      layout: 'concentric',
      rings: 5,
      radius: 44,
      ringSpacing: 1.5,
      fontSize: 20,
      rotation: 30,
      letterSpacing: 4,
      inkColor: '#38bdf8',
      useAccent: false,
      strokeOnly: false,
      showGuides: true,
      bgOpacity: 85,
      bgColor: '#09090b',
    },
  },
  {
    id: 'swissSeal',
    label: 'Swiss Seal',
    subtitle: 'Single bold ring',
    params: {
      layout: 'concentric',
      rings: 1,
      radius: 36,
      fontFamily: 'Inter',
      fontSize: 38,
      rotation: 0,
      letterSpacing: 10,
      inkColor: '#18181b',
      useAccent: false,
      strokeOnly: false,
      showGuides: true,
      bgOpacity: 100,
    },
  },
  {
    id: 'ellipseBadge',
    label: 'Ellipse Badge',
    subtitle: '68% orbital ellipse',
    params: {
      layout: 'ellipse',
      rings: 2,
      radius: 42,
      ringSpacing: 1.7,
      ellipseRatio: 68,
      fontFamily: 'Inter',
      fontSize: 26,
      rotation: 0,
      orientation: 'outward',
      letterSpacing: 6,
      inkColor: '#fafafa',
      strokeOnly: true,
      strokeWidth: 1.5,
      useAccent: false,
      showGuides: true,
      bgOpacity: 80,
      bgColor: '#09090b',
    },
  },
  {
    id: 'darkroomRing',
    label: 'Darkroom Ring',
    subtitle: 'Pure typographic void',
    params: {
      layout: 'concentric',
      rings: 4,
      radius: 42,
      ringSpacing: 1.65,
      fontSize: 24,
      rotation: 45,
      letterSpacing: 8,
      inkColor: '#fafafa',
      useAccent: false,
      strokeOnly: false,
      showGuides: false,
      bgOpacity: 0,
      bgColor: '#09090b',
    },
  },
];

export interface RadialGlyphTransformInput {
  layout: RadialLayout;
  cx: number;
  cy: number;
  rx: number;
  ry: number;
  angle: number;
  orientation: RadialOrientation;
}

export interface RadialGlyphTransform {
  x: number;
  y: number;
  rotation: number;
}

/**
 * Computes glyph position and tangent rotation for concentric, spiral, and ellipse layouts.
 */
export function computeRadialGlyphTransform(
  input: RadialGlyphTransformInput,
): RadialGlyphTransform {
  const { layout, cx, cy, rx, ry, angle, orientation } = input;
  const x = cx + rx * Math.cos(angle);
  const y = cy + ry * Math.sin(angle);
  const baseTangent =
    layout === 'ellipse'
      ? Math.atan2(ry * Math.cos(angle), -rx * Math.sin(angle))
      : angle + Math.PI * 0.5;
  const rotation = orientation === 'inward' ? baseTangent + Math.PI : baseTangent;
  return { x, y, rotation };
}

/**
 * Computes the radius at normalized progress `t` in [0, 1] along an Archimedean spiral.
 */
export function computeSpiralRadius(
  progress: number,
  outerRadius: number,
  innerRadius: number,
): number {
  const t = Math.min(1, Math.max(0, progress));
  return outerRadius - (outerRadius - innerRadius) * t;
}

function resolveRingDirection(direction: RadialDirection, rIdx: number): number {
  if (direction === 'clockwise') return 1;
  if (direction === 'counter') return -1;
  return rIdx % 2 === 0 ? 1 : -1;
}

function ellipseCircumference(rx: number, ry: number): number {
  const sum = rx + ry;
  if (sum <= 0) return 0;
  const h = Math.pow(rx - ry, 2) / Math.pow(sum, 2);
  return Math.PI * sum * (1 + (3 * h) / (10 + Math.sqrt(4 - 3 * h)));
}

export const radialTypeEffect: Effect<RadialTypeParams> = {
  id: 'radialType',
  name: 'Radial Type',
  category: 'type',
  params: RADIAL_TYPE_SCHEMA,
  defaults: RADIAL_TYPE_DEFAULTS,
  presets: RADIAL_TYPE_PRESETS,

  render(ctx: EffectContext<RadialTypeParams>): void {
    const { params, out, source } = ctx;
    const W = out.width;
    const H = out.height;
    const outCtx = out.getContext('2d');
    if (!outCtx) return;

    outCtx.clearRect(0, 0, W, H);
    if (params.bgOpacity < 100) {
      outCtx.save();
      outCtx.fillStyle = params.bgColor;
      outCtx.fillRect(0, 0, W, H);
      outCtx.restore();
    }
    if (params.bgOpacity > 0) {
      outCtx.save();
      outCtx.globalAlpha = params.bgOpacity / 100;
      outCtx.drawImage(source, 0, 0, W, H);
      outCtx.restore();
    }

    const raw = params.text.trim() || 'STYLUSH ';
    const scaleFactor = Math.min(W, H) / 900;
    const fontSize = Math.max(10, params.fontSize * scaleFactor);
    const maxR = Math.min(W, H) * (params.radius / 100);
    const ringStep = fontSize * params.ringSpacing;
    const baseRot = (params.rotation * Math.PI) / 180;
    const charW = fontSize * 0.62 + params.letterSpacing * scaleFactor;
    const fontStack =
      params.fontFamily === 'Inter'
        ? `600 ${fontSize}px "Inter", sans-serif`
        : `600 ${fontSize}px "JetBrains Mono", monospace`;

    outCtx.save();
    outCtx.font = fontStack;
    outCtx.textAlign = 'center';
    outCtx.textBaseline = 'middle';
    if (params.strokeOnly) {
      outCtx.lineJoin = 'round';
      outCtx.lineWidth = Math.max(0.5, params.strokeWidth * scaleFactor);
    }

    const cx = W * (params.centerX / 100);
    const cy = H * (params.centerY / 100);

    const drawGlyph = (ch: string, x: number, y: number, rot: number, color: string) => {
      outCtx.save();
      outCtx.translate(x, y);
      outCtx.rotate(rot);
      if (params.strokeOnly) {
        outCtx.strokeStyle = color;
        outCtx.strokeText(ch, 0, 0);
      } else {
        outCtx.fillStyle = color;
        outCtx.fillText(ch, 0, 0);
      }
      outCtx.restore();
    };

    if (params.layout === 'spiral') {
      const minR = fontSize * 1.4;
      const innerR = Math.max(minR, maxR - params.rings * ringStep);
      const totalTurns = Math.max(1, params.rings);
      const totalAngle = totalTurns * Math.PI * 2;
      const spiralDir = params.direction === 'counter' ? -1 : 1;

      if (params.showGuides && maxR >= minR) {
        outCtx.save();
        outCtx.globalAlpha = 0.28;
        outCtx.lineWidth = 1;
        outCtx.strokeStyle = params.inkColor;
        outCtx.beginPath();
        const steps = Math.max(64, totalTurns * 72);
        for (let s = 0; s <= steps; s++) {
          const t = s / steps;
          const r = computeSpiralRadius(t, maxR, innerR) - fontSize * 0.65;
          if (r < 2) break;
          const a = baseRot + spiralDir * t * totalAngle;
          const gx = cx + Math.cos(a) * r;
          const gy = cy + Math.sin(a) * r;
          if (s === 0) outCtx.moveTo(gx, gy);
          else outCtx.lineTo(gx, gy);
        }
        outCtx.stroke();
        outCtx.restore();
      }

      let theta = 0;
      let glyphIdx = 0;
      while (theta < totalAngle) {
        const t = theta / totalAngle;
        const r = computeSpiralRadius(t, maxR, innerR);
        if (r < minR) break;

        const a = baseRot + spiralDir * theta;
        const turnIdx = Math.floor(theta / (Math.PI * 2));
        const glyphColor =
          params.useAccent && turnIdx % 2 === 1 ? params.accentColor : params.inkColor;
        const { x, y, rotation } = computeRadialGlyphTransform({
          layout: 'spiral',
          cx,
          cy,
          rx: r,
          ry: r,
          angle: a,
          orientation: params.orientation,
        });
        drawGlyph(raw[glyphIdx % raw.length], x, y, rotation, glyphColor);

        theta += Math.max(4, charW) / Math.max(fontSize, r);
        glyphIdx++;
      }

      outCtx.restore();
      return;
    }

    const ellipseScale = params.layout === 'ellipse' ? params.ellipseRatio / 100 : 1;

    for (let rIdx = 0; rIdx < params.rings; rIdx++) {
      const r = maxR - rIdx * ringStep;
      const rx = r;
      const ry = r * ellipseScale;
      if (ry < fontSize * 1.4) break;

      const ringColor =
        params.useAccent && rIdx % 2 === 1 ? params.accentColor : params.inkColor;

      if (params.showGuides) {
        outCtx.save();
        outCtx.globalAlpha = 0.28;
        outCtx.lineWidth = 1;
        outCtx.strokeStyle = ringColor;
        outCtx.beginPath();
        if (params.layout === 'ellipse') {
          outCtx.ellipse(
            cx,
            cy,
            Math.max(1, rx - fontSize * 0.65),
            Math.max(1, ry - fontSize * 0.65),
            0,
            0,
            Math.PI * 2,
          );
        } else {
          outCtx.arc(cx, cy, r - fontSize * 0.65, 0, Math.PI * 2);
        }
        outCtx.stroke();
        outCtx.restore();
      }

      const circumference =
        params.layout === 'ellipse' ? ellipseCircumference(rx, ry) : Math.PI * 2 * r;
      const maxChars = Math.max(8, Math.floor(circumference / Math.max(4, charW)));
      const angleStep = (Math.PI * 2) / maxChars;
      const dir = resolveRingDirection(params.direction, rIdx);
      const ringOffset = baseRot * dir + rIdx * 0.55;

      for (let i = 0; i < maxChars; i++) {
        const ch = raw[i % raw.length];
        const a = ringOffset + i * angleStep;
        const { x, y, rotation } = computeRadialGlyphTransform({
          layout: params.layout,
          cx,
          cy,
          rx,
          ry,
          angle: a,
          orientation: params.orientation,
        });
        drawGlyph(ch, x, y, rotation, ringColor);
      }
    }

    outCtx.restore();
  },
};
