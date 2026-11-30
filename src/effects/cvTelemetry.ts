import type { Effect, EffectContext, EffectPreset, ParamSchema } from '../core/types';

export interface CvTelemetryParams extends Record<string, unknown> {
  density: number;
  hudColor: string;
  accentColor: string;
  lineWidth: number;
  showCrosshairs: boolean;
  showLabels: boolean;
  showConnectors: boolean;
  dimBackground: number;
}

export const CV_TELEMETRY_DEFAULTS: CvTelemetryParams = {
  density: 9,
  hudColor: '#38bdf8',
  accentColor: '#facc15',
  lineWidth: 1.5,
  showCrosshairs: true,
  showLabels: true,
  showConnectors: true,
  dimBackground: 0.15,
};

export const CV_TELEMETRY_SCHEMA: ParamSchema<CvTelemetryParams> = {
  density: {
    type: 'slider',
    group: 'Telemetry Nodes',
    label: 'Target Density',
    min: 3,
    max: 24,
    step: 1,
  },
  lineWidth: {
    type: 'slider',
    group: 'Telemetry Nodes',
    label: 'Stroke Width',
    min: 1,
    max: 4,
    step: 0.5,
    unit: 'px',
  },
  hudColor: {
    type: 'color',
    group: 'Palette',
    label: 'HUD Primary',
    swatches: [
      { value: '#38bdf8', label: 'CYAN' },
      { value: '#22c55e', label: 'RADAR' },
      { value: '#fafafa', label: 'WHITE' },
      { value: '#f97316', label: 'AMBER' },
    ],
  },
  accentColor: {
    type: 'color',
    group: 'Palette',
    label: 'Lock Accent',
    swatches: [
      { value: '#facc15', label: 'SOLAR' },
      { value: '#ef4444', label: 'ALERT' },
      { value: '#38bdf8', label: 'CYAN' },
      { value: '#fafafa', label: 'WHITE' },
    ],
  },
  showCrosshairs: {
    type: 'toggle',
    group: 'HUD Elements',
    label: 'Center Crosshairs',
  },
  showLabels: {
    type: 'toggle',
    group: 'HUD Elements',
    label: 'Data Tags',
  },
  showConnectors: {
    type: 'toggle',
    group: 'HUD Elements',
    label: 'Node Connectors',
  },
  dimBackground: {
    type: 'slider',
    group: 'Backdrop',
    label: 'Dim Scrim',
    min: 0,
    max: 0.6,
    step: 0.05,
    format: (v) => `${Math.round(v * 100)}%`,
  },
};

export const CV_TELEMETRY_PRESETS: ReadonlyArray<EffectPreset<CvTelemetryParams>> = [
  {
    id: 'tactical-cyan',
    label: 'Tactical Cyan',
    subtitle: 'Sky telemetry boxes with solar lock tags',
    params: {
      density: 9,
      hudColor: '#38bdf8',
      accentColor: '#facc15',
      lineWidth: 1.5,
      showCrosshairs: true,
      showLabels: true,
      showConnectors: true,
      dimBackground: 0.15,
    },
  },
  {
    id: 'thermal-amber',
    label: 'Thermal Amber',
    subtitle: 'Dense amber tracking with red alerts',
    params: {
      density: 15,
      hudColor: '#f97316',
      accentColor: '#ef4444',
      lineWidth: 1.5,
      showCrosshairs: true,
      showLabels: true,
      showConnectors: true,
      dimBackground: 0.25,
    },
  },
  {
    id: 'monochrome-white',
    label: 'Monochrome White',
    subtitle: 'Clean editorial white CV overlay',
    params: {
      density: 8,
      hudColor: '#fafafa',
      accentColor: '#fafafa',
      lineWidth: 1,
      showCrosshairs: true,
      showLabels: true,
      showConnectors: false,
      dimBackground: 0.1,
    },
  },
  {
    id: 'minimal-reticle',
    label: 'Minimal Reticle',
    subtitle: 'Sparse boxes without text clutter',
    params: {
      density: 5,
      hudColor: '#22c55e',
      accentColor: '#facc15',
      lineWidth: 2,
      showCrosshairs: true,
      showLabels: false,
      showConnectors: true,
      dimBackground: 0.2,
    },
  },
];

interface TargetBox {
  x: number;
  y: number;
  w: number;
  h: number;
  conf: number;
  locked: boolean;
}

export const cvTelemetryEffect: Effect<CvTelemetryParams> = {
  id: 'cvTelemetry',
  name: 'CV HUD',
  category: 'overlay',
  params: CV_TELEMETRY_SCHEMA,
  defaults: CV_TELEMETRY_DEFAULTS,
  presets: CV_TELEMETRY_PRESETS,
  render(ctx: EffectContext<CvTelemetryParams>): void {
    const { width, height } = ctx.out;
    const outCtx = ctx.out.getContext('2d');
    if (!outCtx) return;

    const p = ctx.params;
    const scale = width / 900;

    outCtx.clearRect(0, 0, width, height);
    outCtx.drawImage(ctx.source, 0, 0, width, height);

    if (p.dimBackground > 0) {
      outCtx.fillStyle = `rgba(9, 9, 11, ${p.dimBackground})`;
      outCtx.fillRect(0, 0, width, height);
    }

    const boxes: TargetBox[] = [];
    const maskCells = ctx.mask?.cells?.filter((c) => !c.isBackground) ?? [];
    const targetCount = Math.max(1, Math.round(p.density));

    if (maskCells.length > 0 && ctx.mask) {
      const sx = width / Math.max(1, ctx.mask.width);
      const sy = height / Math.max(1, ctx.mask.height);
      const stride = Math.max(1, Math.floor(maskCells.length / targetCount));
      for (let i = 0; i < maskCells.length && boxes.length < targetCount; i += stride) {
        const c = maskCells[i];
        boxes.push({
          x: c.x * sx,
          y: c.y * sy,
          w: Math.max(24 * scale, c.w * sx),
          h: Math.max(24 * scale, c.h * sy),
          conf: 0.82 + ctx.rng() * 0.17,
          locked: boxes.length % 3 === 0,
        });
      }
    }

    const phi = 0.61803398875;
    while (boxes.length < targetCount) {
      const idx = boxes.length;
      const gx = ((idx * phi + ctx.rng() * 0.35) % 0.72) + 0.08;
      const gy = ((idx * phi * 1.37 + ctx.rng() * 0.35) % 0.72) + 0.08;
      const bw = (0.09 + ctx.rng() * 0.16) * width;
      const bh = (0.09 + ctx.rng() * 0.18) * height;
      boxes.push({
        x: gx * width,
        y: gy * height,
        w: bw,
        h: bh,
        conf: 0.76 + ctx.rng() * 0.23,
        locked: idx % 3 === 0,
      });
    }

    const lw = Math.max(1, p.lineWidth * scale);
    outCtx.save();
    outCtx.lineWidth = lw;

    if (p.showConnectors && boxes.length > 1) {
      outCtx.save();
      outCtx.strokeStyle = p.hudColor;
      outCtx.globalAlpha = 0.55;
      outCtx.setLineDash([4 * scale, 4 * scale]);
      outCtx.beginPath();
      for (let i = 0; i < boxes.length; i++) {
        const cx = boxes[i].x + boxes[i].w * 0.5;
        const cy = boxes[i].y + boxes[i].h * 0.5;
        if (i === 0) outCtx.moveTo(cx, cy);
        else outCtx.lineTo(cx, cy);
      }
      outCtx.stroke();
      outCtx.restore();
    }

    const fontPx = Math.max(9, Math.round(10 * scale));
    outCtx.font = `600 ${fontPx}px "JetBrains Mono", monospace`;
    outCtx.textBaseline = 'bottom';

    for (let i = 0; i < boxes.length; i++) {
      const b = boxes[i];
      const color = b.locked ? p.accentColor : p.hudColor;
      const corner = Math.min(b.w, b.h) * 0.24;

      outCtx.strokeStyle = color;
      outCtx.globalAlpha = 0.22;
      outCtx.strokeRect(b.x, b.y, b.w, b.h);

      outCtx.globalAlpha = 0.95;
      outCtx.beginPath();
      // Top-left
      outCtx.moveTo(b.x, b.y + corner);
      outCtx.lineTo(b.x, b.y);
      outCtx.lineTo(b.x + corner, b.y);
      // Top-right
      outCtx.moveTo(b.x + b.w - corner, b.y);
      outCtx.lineTo(b.x + b.w, b.y);
      outCtx.lineTo(b.x + b.w, b.y + corner);
      // Bottom-right
      outCtx.moveTo(b.x + b.w, b.y + b.h - corner);
      outCtx.lineTo(b.x + b.w, b.y + b.h);
      outCtx.lineTo(b.x + b.w - corner, b.y + b.h);
      // Bottom-left
      outCtx.moveTo(b.x + corner, b.y + b.h);
      outCtx.lineTo(b.x, b.y + b.h);
      outCtx.lineTo(b.x, b.y + b.h - corner);
      outCtx.stroke();

      if (p.showCrosshairs) {
        const cx = b.x + b.w * 0.5;
        const cy = b.y + b.h * 0.5;
        const arm = 6 * scale;
        outCtx.beginPath();
        outCtx.moveTo(cx - arm, cy);
        outCtx.lineTo(cx + arm, cy);
        outCtx.moveTo(cx, cy - arm);
        outCtx.lineTo(cx, cy + arm);
        outCtx.stroke();
      }

      if (p.showLabels) {
        const idStr = `ID-${String(i + 1).padStart(2, '0')} // ${b.conf.toFixed(2)}`;
        const padX = 4 * scale;
        const tagW = outCtx.measureText(idStr).width + padX * 2;
        const tagH = fontPx + 4 * scale;
        const tagY = Math.max(tagH, b.y);
        outCtx.fillStyle = 'rgba(9, 9, 11, 0.78)';
        outCtx.fillRect(b.x, tagY - tagH, tagW, tagH);
        outCtx.fillStyle = color;
        outCtx.fillText(idStr, b.x + padX, tagY - 2 * scale);
      }
    }

    // Perimeter ruler ticks
    outCtx.strokeStyle = p.hudColor;
    outCtx.globalAlpha = 0.5;
    const tickCount = 24;
    for (let t = 1; t < tickCount; t++) {
      const tx = (t / tickCount) * width;
      const tickLen = t % 4 === 0 ? 10 * scale : 5 * scale;
      outCtx.beginPath();
      outCtx.moveTo(tx, 0);
      outCtx.lineTo(tx, tickLen);
      outCtx.moveTo(tx, height);
      outCtx.lineTo(tx, height - tickLen);
      outCtx.stroke();
    }

    outCtx.restore();
  },
};
