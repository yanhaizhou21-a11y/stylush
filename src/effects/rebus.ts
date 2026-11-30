import { REBUS_ICONS, type RebusIcon } from '../assets/rebusIcons';
import type {
  Effect,
  EffectContext,
  EffectPreset,
  ParamSchema,
} from '../core/types';

export type RebusFontFamily = 'serif' | 'Inter' | 'JetBrains Mono';
export type RebusAlignment = 'left' | 'center' | 'justify';
export type RebusAspectRatio = 'source' | '3:4' | '4:5' | '1:1';
export type RebusGroundMode = 'solid' | 'image';
export type RebusIconColorMode = 'ink' | 'accent' | 'palette' | 'sample';

export type RebusToken =
  | { kind: 'text'; text: string }
  | { kind: 'icon'; iconId: number | null; repeat: number };

export interface RebusParams extends Record<string, unknown> {
  text: string;
  fontFamily: RebusFontFamily;
  fontSize: number;
  lineHeight: number;
  alignment: RebusAlignment;
  iconScale: number;
  iconGap: number;
  marginX: number;
  aspectRatio: RebusAspectRatio;
  groundMode: RebusGroundMode;
  paperColor: string;
  textColor: string;
  iconColorMode: RebusIconColorMode;
  accentColor: string;
  secondaryColor: string;
}

const ASPECT_MAP: Readonly<Record<Exclude<RebusAspectRatio, 'source'>, { width: number; height: number }>> = {
  '3:4': { width: 900, height: 1200 },
  '4:5': { width: 960, height: 1200 },
  '1:1': { width: 1080, height: 1080 },
};

const FONT_STACK_MAP: Readonly<Record<RebusFontFamily, string>> = {
  serif: 'Georgia, "Times New Roman", serif',
  Inter: '"Inter", system-ui, sans-serif',
  'JetBrains Mono': '"JetBrains Mono", monospace',
};

const TOKEN_REGEX = /\[(\d*)(?:[xX](\d+))?\]/g;

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

export function parseRebusTokens(input: string): RebusToken[] {
  const tokens: RebusToken[] = [];
  const regex = new RegExp(TOKEN_REGEX.source, 'g');
  let lastIndex = 0;
  let match: RegExpExecArray | null;

  while ((match = regex.exec(input)) !== null) {
    if (match.index > lastIndex) {
      tokens.push({
        kind: 'text',
        text: input.slice(lastIndex, match.index),
      });
    }

    const rawId = match[1];
    const rawRepeat = match[2];
    const iconId =
      rawId !== undefined && rawId.length > 0
        ? clamp(Number.parseInt(rawId, 10), 1, REBUS_ICONS.length)
        : null;
    const repeat =
      rawRepeat !== undefined && rawRepeat.length > 0
        ? clamp(Number.parseInt(rawRepeat, 10), 1, 8)
        : 1;

    tokens.push({ kind: 'icon', iconId, repeat });
    lastIndex = match.index + match[0].length;
  }

  if (lastIndex < input.length) {
    tokens.push({
      kind: 'text',
      text: input.slice(lastIndex),
    });
  }

  return tokens;
}

export function clearRebusTokens(text: string): string {
  return text
    .replace(TOKEN_REGEX, '')
    .replace(/[^\S\r\n]+/g, ' ')
    .replace(/^ +| +$/gm, '')
    .trim();
}

export function autoRebusTokens(text: string): string {
  const clean = clearRebusTokens(text);
  if (!clean) return '';

  const lines = clean.split(/\r?\n/);
  let clusterIndex = 0;

  const tokenizedLines = lines.map((line) => {
    const words = line.trim().split(/\s+/).filter(Boolean);
    if (words.length === 0) return '';
    if (words.length === 1) {
      clusterIndex += 1;
      return `${words[0]} []`;
    }

    const out: string[] = [];
    for (let i = 0; i < words.length; i++) {
      out.push(words[i]);
      const isInterval = (i + 1) % 2 === 0;
      const isLast = i === words.length - 1;
      if (isInterval && !isLast) {
        clusterIndex += 1;
        out.push(clusterIndex % 3 === 0 ? '[x2]' : '[]');
      }
    }
    if (words.length % 2 === 1) {
      out.push('[]');
    }
    return out.join(' ');
  });

  return tokenizedLines.join('\n');
}

export const REBUS_DEFAULTS: RebusParams = {
  text: 'design [1] your\nroom [14x4]\n[8] visualize\nit with any [22]\n[31x3] real-\nworld\nfurniture [45]',
  fontFamily: 'serif',
  fontSize: 64,
  lineHeight: 1.3,
  alignment: 'left',
  iconScale: 1.15,
  iconGap: 6,
  marginX: 10,
  aspectRatio: '3:4',
  groundMode: 'solid',
  paperColor: '#f2f2ef',
  textColor: '#161618',
  iconColorMode: 'palette',
  accentColor: '#15803d',
  secondaryColor: '#dc2626',
};

export const REBUS_SCHEMA: ParamSchema<RebusParams> = {
  text: {
    type: 'text',
    group: 'Typography',
    label: 'Rebus Copy',
    multiline: true,
    rows: 4,
    placeholder: 'Use [], [x3], [12], or [12x4] for inline icons...',
  },
  fontFamily: {
    type: 'segmented',
    group: 'Typography',
    label: 'Font Family',
    options: [
      { value: 'serif', label: 'Serif' },
      { value: 'Inter', label: 'Inter' },
      { value: 'JetBrains Mono', label: 'Mono' },
    ],
  },
  fontSize: {
    type: 'slider',
    group: 'Typography',
    label: 'Font Size',
    min: 24,
    max: 120,
    step: 2,
    unit: 'px',
  },
  lineHeight: {
    type: 'slider',
    group: 'Typography',
    label: 'Line Height',
    min: 1.05,
    max: 2.0,
    step: 0.05,
    format: (v) => `${v.toFixed(2)}×`,
  },
  alignment: {
    type: 'segmented',
    group: 'Layout',
    label: 'Alignment',
    options: [
      { value: 'left', label: 'Left' },
      { value: 'center', label: 'Center' },
      { value: 'justify', label: 'Justify' },
    ],
  },
  iconScale: {
    type: 'slider',
    group: 'Icons',
    label: 'Icon Scale',
    min: 0.7,
    max: 2.0,
    step: 0.05,
    format: (v) => `${v.toFixed(2)}×`,
  },
  iconGap: {
    type: 'slider',
    group: 'Icons',
    label: 'Icon Gap',
    min: 0,
    max: 24,
    step: 1,
    unit: 'px',
  },
  marginX: {
    type: 'slider',
    group: 'Layout',
    label: 'Horizontal Margin',
    min: 4,
    max: 22,
    step: 1,
    unit: '%',
  },
  aspectRatio: {
    type: 'segmented',
    group: 'Layout',
    label: 'Aspect Ratio',
    options: [
      { value: 'source', label: 'Source' },
      { value: '3:4', label: '3:4' },
      { value: '4:5', label: '4:5' },
      { value: '1:1', label: '1:1' },
    ],
  },
  groundMode: {
    type: 'segmented',
    group: 'Color & Ground',
    label: 'Ground',
    options: [
      { value: 'solid', label: 'Solid' },
      { value: 'image', label: 'Image' },
    ],
  },
  paperColor: {
    type: 'color',
    group: 'Color & Ground',
    label: 'Paper Color',
    visibleWhen: (p) => p.groundMode === 'solid',
    swatches: [
      { value: '#f2f2ef', label: 'WARM PAPER' },
      { value: '#fafafa', label: 'WHITE' },
      { value: '#111113', label: 'OBSIDIAN' },
      { value: '#e7e5e4', label: 'STONE' },
    ],
  },
  textColor: {
    type: 'color',
    group: 'Color & Ground',
    label: 'Text Color',
    swatches: [
      { value: '#161618', label: 'INK' },
      { value: '#fafafa', label: 'WHITE' },
      { value: '#18181b', label: 'CHARCOAL' },
    ],
  },
  iconColorMode: {
    type: 'segmented',
    group: 'Icons',
    label: 'Icon Color',
    options: [
      { value: 'ink', label: 'Ink' },
      { value: 'accent', label: 'Accent' },
      { value: 'palette', label: 'Palette' },
      { value: 'sample', label: 'Sample' },
    ],
  },
  accentColor: {
    type: 'color',
    group: 'Color & Ground',
    label: 'Accent Color',
    swatches: [
      { value: '#15803d', label: 'FOREST' },
      { value: '#38bdf8', label: 'COBALT' },
      { value: '#facc15', label: 'YELLOW' },
    ],
  },
  secondaryColor: {
    type: 'color',
    group: 'Color & Ground',
    label: 'Secondary Color',
    swatches: [
      { value: '#dc2626', label: 'VERMILION' },
      { value: '#f97316', label: 'ORANGE' },
      { value: '#a855f7', label: 'VIOLET' },
    ],
  },
};

export const REBUS_PRESETS: ReadonlyArray<EffectPreset<RebusParams>> = [
  {
    id: 'editorial-poster',
    label: 'Editorial Poster',
    subtitle: 'Warm paper, serif & dual-ink glyphs',
    params: {
      fontFamily: 'serif',
      groundMode: 'solid',
      paperColor: '#f2f2ef',
      textColor: '#161618',
      iconColorMode: 'palette',
      accentColor: '#15803d',
      secondaryColor: '#dc2626',
      alignment: 'left',
    },
  },
  {
    id: 'swiss-dark',
    label: 'Swiss Dark',
    subtitle: 'Obsidian ground with Inter & signal palette',
    params: {
      fontFamily: 'Inter',
      groundMode: 'solid',
      paperColor: '#111113',
      textColor: '#f4f4f0',
      iconColorMode: 'palette',
      accentColor: '#38bdf8',
      secondaryColor: '#ef4444',
      alignment: 'left',
    },
  },
  {
    id: 'photo-overlay',
    label: 'Photo Overlay',
    subtitle: 'Full-bleed image ground with sampled glyphs',
    params: {
      fontFamily: 'Inter',
      groundMode: 'image',
      textColor: '#fafafa',
      iconColorMode: 'sample',
      alignment: 'center',
    },
  },
  {
    id: 'monochrome-index',
    label: 'Monochrome Index',
    subtitle: 'JetBrains Mono justified ink specimen',
    params: {
      fontFamily: 'JetBrains Mono',
      groundMode: 'solid',
      paperColor: '#fafafa',
      textColor: '#18181b',
      iconColorMode: 'ink',
      alignment: 'justify',
    },
  },
];

type LineItem =
  | { kind: 'word'; text: string; width: number }
  | { kind: 'icon'; iconId: number | null; repeat: number; width: number };

interface WrappedLine {
  items: LineItem[];
  width: number;
  isParagraphEnd: boolean;
}

interface SourceCoverRect {
  sx: number;
  sy: number;
  sw: number;
  sh: number;
}

function computeSourceCoverRect(
  sourceW: number,
  sourceH: number,
  destW: number,
  destH: number,
): SourceCoverRect {
  const srcAspect = sourceW / Math.max(1, sourceH);
  const dstAspect = destW / Math.max(1, destH);
  let sx = 0;
  let sy = 0;
  let sw = sourceW;
  let sh = sourceH;

  if (srcAspect > dstAspect) {
    sw = sourceH * dstAspect;
    sx = (sourceW - sw) * 0.5;
  } else {
    sh = sourceW / dstAspect;
    sy = (sourceH - sh) * 0.5;
  }

  return { sx, sy, sw, sh };
}

function createSourceSampler(
  source: ImageBitmap,
  cover: SourceCoverRect,
): (normX: number, normY: number) => string {
  const maxDim = 256;
  const scale = Math.min(1, maxDim / Math.max(1, source.width, source.height));
  const sampleW = Math.max(1, Math.round(source.width * scale));
  const sampleH = Math.max(1, Math.round(source.height * scale));
  const canvas = new OffscreenCanvas(sampleW, sampleH);
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) {
    return () => '#161618';
  }
  ctx.drawImage(source, 0, 0, sampleW, sampleH);
  const data = ctx.getImageData(0, 0, sampleW, sampleH).data;

  return (normX: number, normY: number): string => {
    const nx = clamp(normX, 0, 1);
    const ny = clamp(normY, 0, 1);
    const srcX = cover.sx + nx * cover.sw;
    const srcY = cover.sy + ny * cover.sh;
    const px = clamp(Math.floor((srcX / source.width) * sampleW), 0, sampleW - 1);
    const py = clamp(Math.floor((srcY / source.height) * sampleH), 0, sampleH - 1);
    const idx = (py * sampleW + px) * 4;
    const r = data[idx] ?? 22;
    const g = data[idx + 1] ?? 22;
    const b = data[idx + 2] ?? 24;
    return `rgb(${r}, ${g}, ${b})`;
  };
}

function resolveIcon(iconId: number | null, rng: () => number): RebusIcon {
  if (iconId !== null) {
    const idx = clamp(iconId - 1, 0, REBUS_ICONS.length - 1);
    return REBUS_ICONS[idx];
  }
  const randIdx = clamp(Math.floor(rng() * REBUS_ICONS.length), 0, REBUS_ICONS.length - 1);
  return REBUS_ICONS[randIdx];
}

function buildWrappedLines(
  ctx: OffscreenCanvasRenderingContext2D,
  tokens: ReadonlyArray<RebusToken>,
  maxLineW: number,
  spaceW: number,
  iconBoxSize: number,
  iconGap: number,
): WrappedLine[] {
  const paragraphs: LineItem[][] = [[]];

  for (const token of tokens) {
    if (token.kind === 'text') {
      const segments = token.text.split(/\r?\n/);
      for (let s = 0; s < segments.length; s++) {
        if (s > 0) {
          paragraphs.push([]);
        }
        const words = segments[s].trim().split(/\s+/).filter(Boolean);
        const currentPara = paragraphs[paragraphs.length - 1];
        for (const word of words) {
          currentPara.push({
            kind: 'word',
            text: word,
            width: ctx.measureText(word).width,
          });
        }
      }
    } else {
      const clusterW =
        token.repeat * iconBoxSize + Math.max(0, token.repeat - 1) * iconGap;
      paragraphs[paragraphs.length - 1].push({
        kind: 'icon',
        iconId: token.iconId,
        repeat: token.repeat,
        width: clusterW,
      });
    }
  }

  const lines: WrappedLine[] = [];

  for (const para of paragraphs) {
    if (para.length === 0) {
      lines.push({ items: [], width: 0, isParagraphEnd: true });
      continue;
    }

    let currentItems: LineItem[] = [];
    let currentW = 0;

    for (const item of para) {
      const gap = currentItems.length > 0 ? spaceW : 0;
      if (currentItems.length > 0 && currentW + gap + item.width > maxLineW) {
        lines.push({
          items: currentItems,
          width: currentW,
          isParagraphEnd: false,
        });
        currentItems = [item];
        currentW = item.width;
      } else {
        currentItems.push(item);
        currentW += gap + item.width;
      }
    }

    if (currentItems.length > 0) {
      lines.push({
        items: currentItems,
        width: currentW,
        isParagraphEnd: true,
      });
    }
  }

  return lines;
}

export const rebusEffect: Effect<RebusParams> = {
  id: 'rebus',
  name: 'Rebus',
  category: 'type',
  params: REBUS_SCHEMA,
  defaults: REBUS_DEFAULTS,
  presets: REBUS_PRESETS,

  getCanvasSize(sourceWidth: number, sourceHeight: number, params: RebusParams) {
    if (params.aspectRatio === 'source') {
      return {
        width: Math.max(1, sourceWidth),
        height: Math.max(1, sourceHeight),
      };
    }
    return ASPECT_MAP[params.aspectRatio] ?? ASPECT_MAP['3:4'];
  },

  render(ctx: EffectContext<RebusParams>): void {
    const outCtx = ctx.out.getContext('2d');
    if (!outCtx) return;

    const dims = this.getCanvasSize!(ctx.source.width, ctx.source.height, ctx.params);
    const W = dims.width;
    const H = dims.height;
    const cover = computeSourceCoverRect(ctx.source.width, ctx.source.height, W, H);

    outCtx.clearRect(0, 0, ctx.out.width, ctx.out.height);
    outCtx.save();

    if (ctx.out.width !== W || ctx.out.height !== H) {
      outCtx.scale(ctx.out.width / W, ctx.out.height / H);
    }

    if (ctx.scope !== 'subject') {
      if (ctx.params.groundMode === 'image') {
        outCtx.drawImage(
          ctx.source,
          cover.sx,
          cover.sy,
          cover.sw,
          cover.sh,
          0,
          0,
          W,
          H,
        );
      } else {
        outCtx.fillStyle = ctx.params.paperColor;
        outCtx.fillRect(0, 0, W, H);
      }
    }

    if (ctx.scope === 'background') {
      outCtx.restore();
      return;
    }

    const fontSize = ctx.params.fontSize;
    const fontStack = FONT_STACK_MAP[ctx.params.fontFamily] ?? FONT_STACK_MAP.serif;
    outCtx.font = `400 ${fontSize}px ${fontStack}`;
    outCtx.textBaseline = 'middle';
    outCtx.textAlign = 'left';

    const marginPx = (ctx.params.marginX / 100) * W;
    const maxLineW = Math.max(40, W - marginPx * 2);
    const spaceW = outCtx.measureText(' ').width;
    const iconBoxSize = fontSize * ctx.params.iconScale;
    const iconGap = ctx.params.iconGap;

    const tokens = parseRebusTokens(ctx.params.text);
    const lines = buildWrappedLines(
      outCtx,
      tokens,
      maxLineW,
      spaceW,
      iconBoxSize,
      iconGap,
    );

    if (lines.length === 0) {
      outCtx.restore();
      return;
    }

    const lineHeightPx = fontSize * ctx.params.lineHeight;
    const totalSpan = (lines.length - 1) * lineHeightPx;
    const startY = H * 0.5 - totalSpan * 0.5;

    const sampleColor =
      ctx.params.iconColorMode === 'sample'
        ? createSourceSampler(ctx.source, cover)
        : null;

    const paletteColors = [
      ctx.params.accentColor,
      ctx.params.secondaryColor,
      ctx.params.textColor,
    ];
    let iconColorIndex = 0;

    for (let l = 0; l < lines.length; l++) {
      const line = lines[l];
      if (line.items.length === 0) continue;

      const centerY = startY + l * lineHeightPx;
      let cursorX = marginPx;
      let itemGap = spaceW;

      if (ctx.params.alignment === 'center') {
        cursorX = (W - line.width) * 0.5;
      } else if (
        ctx.params.alignment === 'justify' &&
        !line.isParagraphEnd &&
        line.items.length > 1
      ) {
        const extra = Math.max(0, maxLineW - line.width);
        itemGap = spaceW + extra / (line.items.length - 1);
      }

      for (let k = 0; k < line.items.length; k++) {
        const item = line.items[k];
        if (k > 0) cursorX += itemGap;

        if (item.kind === 'word') {
          outCtx.fillStyle = ctx.params.textColor;
          outCtx.fillText(item.text, cursorX, centerY);
          cursorX += item.width;
        } else {
          for (let r = 0; r < item.repeat; r++) {
            const icon = resolveIcon(item.iconId, ctx.rng);
            const ix = cursorX + r * (iconBoxSize + iconGap);
            const iy = centerY - iconBoxSize * 0.5;

            let fill: string;
            switch (ctx.params.iconColorMode) {
              case 'ink':
                fill = ctx.params.textColor;
                break;
              case 'accent':
                fill = ctx.params.accentColor;
                break;
              case 'palette':
                fill = paletteColors[iconColorIndex % paletteColors.length];
                break;
              case 'sample':
                fill = sampleColor
                  ? sampleColor((ix + iconBoxSize * 0.5) / W, centerY / H)
                  : ctx.params.textColor;
                break;
            }
            iconColorIndex += 1;

            outCtx.save();
            outCtx.translate(ix, iy);
            const scale = iconBoxSize / 256;
            outCtx.scale(scale, scale);
            outCtx.fillStyle = fill;
            outCtx.fill(new Path2D(icon.path));
            outCtx.restore();
          }
          cursorX += item.width;
        }
      }
    }

    outCtx.restore();
  },
};
