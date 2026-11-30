import type { Effect, EffectContext, EffectPreset, ParamSchema } from '../core/types';

export interface SwissGridParams extends Record<string, unknown> {
  columns: number;
  rows: number;
  margin: number;
  accentColor: string;
  guideColor: string;
  guideOpacity: number;
  blocks: number;
  title: string;
  showRegistration: boolean;
}

export const SWISS_GRID_DEFAULTS: SwissGridParams = {
  columns: 6,
  rows: 8,
  margin: 40,
  accentColor: '#ef4444',
  guideColor: '#fafafa',
  guideOpacity: 0.45,
  blocks: 3,
  title: 'GRID SYSTEM // 05',
  showRegistration: true,
};

export const SWISS_GRID_SCHEMA: ParamSchema<SwissGridParams> = {
  columns: {
    type: 'slider',
    group: 'Modular Grid',
    label: 'Columns',
    min: 2,
    max: 12,
    step: 1,
  },
  rows: {
    type: 'slider',
    group: 'Modular Grid',
    label: 'Rows',
    min: 2,
    max: 12,
    step: 1,
  },
  margin: {
    type: 'slider',
    group: 'Modular Grid',
    label: 'Outer Margin',
    min: 12,
    max: 96,
    step: 4,
    unit: 'px',
  },
  blocks: {
    type: 'slider',
    group: 'Bauhaus Blocks',
    label: 'Accent Blocks',
    min: 0,
    max: 8,
    step: 1,
  },
  accentColor: {
    type: 'color',
    group: 'Bauhaus Blocks',
    label: 'Accent Color',
    swatches: [
      { value: '#ef4444', label: 'SWISS RED' },
      { value: '#38bdf8', label: 'COBALT' },
      { value: '#facc15', label: 'BAUHAUS' },
      { value: '#18181b', label: 'INK' },
    ],
  },
  guideColor: {
    type: 'color',
    group: 'Guides & Marks',
    label: 'Guide Color',
    swatches: [
      { value: '#fafafa', label: 'WHITE' },
      { value: '#18181b', label: 'INK' },
      { value: '#38bdf8', label: 'BLUEPRINT' },
      { value: '#facc15', label: 'YELLOW' },
    ],
  },
  guideOpacity: {
    type: 'slider',
    group: 'Guides & Marks',
    label: 'Guide Opacity',
    min: 0.05,
    max: 0.9,
    step: 0.05,
    format: (v) => `${Math.round(v * 100)}%`,
  },
  title: {
    type: 'text',
    group: 'Guides & Marks',
    label: 'Index Header',
    multiline: false,
  },
  showRegistration: {
    type: 'toggle',
    group: 'Guides & Marks',
    label: 'Crop Marks',
  },
};

export const SWISS_GRID_PRESETS: ReadonlyArray<EffectPreset<SwissGridParams>> = [
  {
    id: 'bauhaus-red',
    label: 'Bauhaus Red',
    subtitle: '6x8 Swiss grid with red modular blocks',
    params: {
      columns: 6,
      rows: 8,
      margin: 40,
      accentColor: '#ef4444',
      guideColor: '#fafafa',
      guideOpacity: 0.45,
      blocks: 3,
      showRegistration: true,
    },
  },
  {
    id: 'zurich-mono',
    label: 'Zurich Mono',
    subtitle: 'Strict ink guides on light poster stock',
    params: {
      columns: 4,
      rows: 6,
      margin: 56,
      accentColor: '#18181b',
      guideColor: '#18181b',
      guideOpacity: 0.55,
      blocks: 2,
      showRegistration: true,
    },
  },
  {
    id: 'cobalt-editorial',
    label: 'Cobalt Editorial',
    subtitle: '12-column editorial layout with sky blocks',
    params: {
      columns: 12,
      rows: 10,
      margin: 32,
      accentColor: '#38bdf8',
      guideColor: '#fafafa',
      guideOpacity: 0.35,
      blocks: 5,
      showRegistration: true,
    },
  },
  {
    id: 'clean-blueprint',
    label: 'Clean Blueprint',
    subtitle: 'Pure architectural grid without accent blocks',
    params: {
      columns: 8,
      rows: 10,
      margin: 44,
      accentColor: '#facc15',
      guideColor: '#38bdf8',
      guideOpacity: 0.65,
      blocks: 0,
      showRegistration: true,
    },
  },
];

export const swissGridEffect: Effect<SwissGridParams> = {
  id: 'swissGrid',
  name: 'Swiss Grid',
  category: 'overlay',
  params: SWISS_GRID_SCHEMA,
  defaults: SWISS_GRID_DEFAULTS,
  presets: SWISS_GRID_PRESETS,
  render(ctx: EffectContext<SwissGridParams>): void {
    const { width, height } = ctx.out;
    const outCtx = ctx.out.getContext('2d');
    if (!outCtx) return;

    const p = ctx.params;
    const scale = width / 900;
    const margin = Math.max(8, p.margin * scale);
    const cols = Math.max(1, Math.round(p.columns));
    const rows = Math.max(1, Math.round(p.rows));
    const innerW = Math.max(1, width - margin * 2);
    const innerH = Math.max(1, height - margin * 2);
    const cellW = innerW / cols;
    const cellH = innerH / rows;

    outCtx.clearRect(0, 0, width, height);
    outCtx.drawImage(ctx.source, 0, 0, width, height);

    // Seeded translucent Bauhaus accent blocks
    if (p.blocks > 0) {
      outCtx.save();
      outCtx.fillStyle = p.accentColor;
      for (let i = 0; i < p.blocks; i++) {
        const col = Math.floor(ctx.rng() * cols);
        const row = Math.floor(ctx.rng() * rows);
        const spanC = 1 + Math.floor(ctx.rng() * Math.min(2, cols - col));
        const spanR = 1 + Math.floor(ctx.rng() * Math.min(2, rows - row));
        outCtx.globalAlpha = 0.22 + ctx.rng() * 0.25;
        outCtx.fillRect(
          margin + col * cellW,
          margin + row * cellH,
          spanC * cellW,
          spanR * cellH,
        );
      }
      outCtx.restore();
    }

    // Hairline grid guides
    outCtx.save();
    outCtx.strokeStyle = p.guideColor;
    outCtx.globalAlpha = p.guideOpacity;
    outCtx.lineWidth = Math.max(1, scale);

    outCtx.strokeRect(margin, margin, innerW, innerH);
    for (let c = 1; c < cols; c++) {
      const x = margin + c * cellW;
      outCtx.beginPath();
      outCtx.moveTo(x, margin);
      outCtx.lineTo(x, margin + innerH);
      outCtx.stroke();
    }
    for (let r = 1; r < rows; r++) {
      const y = margin + r * cellH;
      outCtx.beginPath();
      outCtx.moveTo(margin, y);
      outCtx.lineTo(margin + innerW, y);
      outCtx.stroke();
    }

    // Corner crop / registration marks
    if (p.showRegistration) {
      const mark = Math.min(18 * scale, margin * 0.55);
      const corners: ReadonlyArray<[number, number, number, number]> = [
        [margin, margin, -1, -1],
        [margin + innerW, margin, 1, -1],
        [margin, margin + innerH, -1, 1],
        [margin + innerW, margin + innerH, 1, 1],
      ];
      for (const [cx, cy, dx, dy] of corners) {
        outCtx.beginPath();
        outCtx.moveTo(cx, cy + dy * 4 * scale);
        outCtx.lineTo(cx, cy + dy * (4 * scale + mark));
        outCtx.moveTo(cx + dx * 4 * scale, cy);
        outCtx.lineTo(cx + dx * (4 * scale + mark), cy);
        outCtx.stroke();
      }
    }

    // Swiss index header & footer metadata
    const fontPx = Math.max(9, Math.round(11 * scale));
    outCtx.fillStyle = p.guideColor;
    outCtx.globalAlpha = Math.min(1, p.guideOpacity + 0.35);
    outCtx.font = `600 ${fontPx}px "JetBrains Mono", monospace`;
    outCtx.textBaseline = 'bottom';
    outCtx.textAlign = 'left';
    if (p.title.trim()) {
      outCtx.fillText(p.title.trim().toUpperCase(), margin, Math.max(fontPx + 4, margin - 8 * scale));
    }
    outCtx.textAlign = 'right';
    outCtx.fillText(
      `${cols}×${rows} MODULAR`,
      margin + innerW,
      Math.max(fontPx + 4, margin - 8 * scale),
    );
    outCtx.restore();
  },
};
