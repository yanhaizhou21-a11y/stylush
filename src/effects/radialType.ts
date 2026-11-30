import type { Effect, EffectContext, EffectPreset, ParamSchema } from '../core/types';

export interface RadialTypeParams extends Record<string, unknown> {
  text: string;
  rings: number;
  radius: number;
  fontSize: number;
  rotation: number;
  letterSpacing: number;
  inkColor: string;
  showGuides: boolean;
  bgOpacity: number;
}

export const RADIAL_TYPE_DEFAULTS: RadialTypeParams = {
  text: 'GENERATIVE GRAPHIC STUDIO • STYLUSH ARCHIVE • ',
  rings: 3,
  radius: 36,
  fontSize: 28,
  rotation: 0,
  letterSpacing: 6,
  inkColor: '#fafafa',
  showGuides: true,
  bgOpacity: 100,
};

export const RADIAL_TYPE_SCHEMA: ParamSchema<RadialTypeParams> = {
  text: {
    type: 'text',
    group: 'Rings',
    label: 'Ring Copy',
    multiline: false,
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
  fontSize: {
    type: 'slider',
    group: 'Rings',
    label: 'Font Size',
    min: 14,
    max: 56,
    step: 1,
    unit: 'px',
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
  letterSpacing: {
    type: 'slider',
    group: 'Layout',
    label: 'Letter Spacing',
    min: 0,
    max: 24,
    step: 1,
    unit: 'px',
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
};

export const RADIAL_TYPE_PRESETS: ReadonlyArray<EffectPreset<RadialTypeParams>> = [
  {
    id: 'orbitalStamp',
    label: 'Orbital Stamp',
    subtitle: '3 concentric rings',
    params: {
      rings: 3,
      radius: 38,
      fontSize: 28,
      rotation: 0,
      letterSpacing: 6,
      inkColor: '#fafafa',
      showGuides: true,
      bgOpacity: 100,
    },
  },
  {
    id: 'concentricHalo',
    label: 'Concentric Halo',
    subtitle: 'Dense 5-ring seal',
    params: {
      rings: 5,
      radius: 44,
      fontSize: 20,
      rotation: 30,
      letterSpacing: 4,
      inkColor: '#38bdf8',
      showGuides: true,
      bgOpacity: 85,
    },
  },
  {
    id: 'darkroomRing',
    label: 'Darkroom Ring',
    subtitle: 'Pure typographic void',
    params: {
      rings: 4,
      radius: 42,
      fontSize: 24,
      rotation: 45,
      letterSpacing: 8,
      inkColor: '#fafafa',
      showGuides: false,
      bgOpacity: 0,
    },
  },
  {
    id: 'swissSeal',
    label: 'Swiss Seal',
    subtitle: 'Single bold ring',
    params: {
      rings: 1,
      radius: 36,
      fontSize: 38,
      rotation: 0,
      letterSpacing: 10,
      inkColor: '#18181b',
      showGuides: true,
      bgOpacity: 100,
    },
  },
];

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
    const ringStep = fontSize * 1.65;
    const baseRot = (params.rotation * Math.PI) / 180;

    outCtx.save();
    outCtx.font = `600 ${fontSize}px "JetBrains Mono", monospace`;
    outCtx.fillStyle = params.inkColor;
    outCtx.strokeStyle = params.inkColor;
    outCtx.textAlign = 'center';
    outCtx.textBaseline = 'middle';

    const cx = W * 0.5;
    const cy = H * 0.5;

    for (let rIdx = 0; rIdx < params.rings; rIdx++) {
      const r = maxR - rIdx * ringStep;
      if (r < fontSize * 1.4) break;

      if (params.showGuides) {
        outCtx.save();
        outCtx.globalAlpha = 0.28;
        outCtx.lineWidth = 1;
        outCtx.beginPath();
        outCtx.arc(cx, cy, r - fontSize * 0.65, 0, Math.PI * 2);
        outCtx.stroke();
        outCtx.restore();
      }

      const circumference = Math.PI * 2 * r;
      const charW = fontSize * 0.62 + params.letterSpacing * scaleFactor;
      const maxChars = Math.max(8, Math.floor(circumference / Math.max(4, charW)));
      const angleStep = (Math.PI * 2) / maxChars;
      const dir = rIdx % 2 === 0 ? 1 : -1;
      const ringOffset = baseRot * dir + rIdx * 0.55;

      for (let i = 0; i < maxChars; i++) {
        const ch = raw[i % raw.length];
        const a = ringOffset + i * angleStep;
        outCtx.save();
        outCtx.translate(cx + Math.cos(a) * r, cy + Math.sin(a) * r);
        outCtx.rotate(a + Math.PI * 0.5);
        outCtx.fillText(ch, 0, 0);
        outCtx.restore();
      }
    }

    outCtx.restore();
  },
};
