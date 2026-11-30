import {
  computeCoverTransform,
  posterRectToSourceRect,
  runCutoutScan,
} from '../core/scannerAlgorithms';
import type {
  CutoutBox,
  Effect,
  EffectContext,
  EffectPreset,
  ParamSchema,
} from '../core/types';

export type AspectRatioKey = '3:4' | '4:5' | '1:1';

export const ASPECT_MAP: Readonly<Record<AspectRatioKey, { width: number; height: number }>> = {
  '3:4': { width: 900, height: 1200 },
  '4:5': { width: 960, height: 1200 },
  '1:1': { width: 1080, height: 1080 },
};

export interface ManualCutoutOverride {
  rx: number;
  ry: number;
  rw: number;
  rh: number;
}

export interface InlineCutoutParams extends Record<string, unknown> {
  text: string;
  fontSize: number;
  lineHeight: number;
  cutoutScale: number;
  bracketSpacing: number;
  cornerRadius: number;
  paperColor: string;
  inkMode: 'auto' | 'dark' | 'light';

  saliencyBias: number;
  cutoutSize: number;
  aspectVariance: number;
  minPadding: number;
  voidStyle: 'match' | 'outline' | 'dark';
  showIndexTags: boolean;

  aspectRatio: AspectRatioKey;
  splitRatio: number;
  marginX: number;

  manualOverrides: Record<string, ManualCutoutOverride>;
}

export const INLINE_CUTOUT_DEFAULTS: InlineCutoutParams = {
  text: 'Long [] shadows [] stretch [] across [] the [] rhythmic white [] stripes [] of a [] bustling [] city [] tide. []',
  fontSize: 28,
  lineHeight: 2.1,
  cutoutScale: 1.65,
  bracketSpacing: 7,
  cornerRadius: 3,
  paperColor: '#dcdcdc',
  inkMode: 'auto',

  saliencyBias: 85,
  cutoutSize: 1.0,
  aspectVariance: 68,
  minPadding: 18,
  voidStyle: 'match',
  showIndexTags: false,

  aspectRatio: '3:4',
  splitRatio: 50,
  marginX: 8,

  manualOverrides: {},
};

export const INLINE_CUTOUT_SCHEMA: ParamSchema<InlineCutoutParams> = {
  text: {
    type: 'text',
    group: 'Typography',
    label: 'Tokenized Copy ([] = Cutout)',
    multiline: true,
    rows: 4,
    placeholder: 'Type text with [] where cutouts appear...',
    triggersScan: true,
  },
  fontSize: {
    type: 'slider',
    group: 'Typography',
    label: 'Font Size',
    min: 16,
    max: 54,
    step: 1,
    unit: 'px',
  },
  lineHeight: {
    type: 'slider',
    group: 'Typography',
    label: 'Line Height',
    min: 1.3,
    max: 3.0,
    step: 0.05,
    format: (v) => `${v.toFixed(2)}×`,
  },
  cutoutScale: {
    type: 'slider',
    group: 'Typography',
    label: 'Cutout Height Scale',
    min: 0.9,
    max: 2.6,
    step: 0.05,
    format: (v) => `${v.toFixed(2)}×`,
  },
  bracketSpacing: {
    type: 'slider',
    group: 'Typography',
    label: 'Bracket Spacing',
    min: 2,
    max: 20,
    step: 1,
    unit: 'px',
  },
  cornerRadius: {
    type: 'slider',
    group: 'Typography',
    label: 'Corner Radius',
    min: 0,
    max: 14,
    step: 1,
    unit: 'px',
  },
  paperColor: {
    type: 'color',
    group: 'Typography',
    label: 'Editorial Paper Color',
    swatches: [
      { value: '#dcdcdc', label: 'STONE' },
      { value: '#f4f4f0', label: 'WARM' },
      { value: '#ffffff', label: 'WHITE' },
      { value: '#09090b', label: 'VOID' },
    ],
  },
  inkMode: {
    type: 'segmented',
    group: 'Typography',
    label: 'Text Ink Color',
    options: [
      { value: 'auto', label: 'Auto' },
      { value: 'dark', label: 'Charcoal' },
      { value: 'light', label: 'White' },
    ],
  },

  saliencyBias: {
    type: 'slider',
    group: 'Cutout Scan',
    label: 'Saliency Bias',
    min: 0,
    max: 100,
    step: 1,
    unit: '%',
    triggersScan: true,
  },
  cutoutSize: {
    type: 'slider',
    group: 'Cutout Scan',
    label: 'Cutout Size Scale',
    min: 0.55,
    max: 1.6,
    step: 0.05,
    format: (v) => `${v.toFixed(2)}×`,
    triggersScan: true,
  },
  aspectVariance: {
    type: 'slider',
    group: 'Cutout Scan',
    label: 'Aspect Ratio Variance',
    min: 0,
    max: 100,
    step: 1,
    unit: '%',
    triggersScan: true,
  },
  minPadding: {
    type: 'slider',
    group: 'Cutout Scan',
    label: 'Min Cutout Spacing',
    min: 4,
    max: 56,
    step: 2,
    unit: 'px',
    triggersScan: true,
  },
  voidStyle: {
    type: 'segmented',
    group: 'Cutout Scan',
    label: 'Excised Void Style',
    options: [
      { value: 'match', label: 'Match Paper' },
      { value: 'outline', label: 'Outlined' },
      { value: 'dark', label: 'Dark Void' },
    ],
  },
  showIndexTags: {
    type: 'toggle',
    group: 'Cutout Scan',
    label: 'Show Index Tags',
    description: 'CV crosshairs & monospace IDs',
  },

  aspectRatio: {
    type: 'segmented',
    group: 'Layout',
    label: 'Poster Aspect Ratio',
    triggersScan: true,
    options: [
      { value: '3:4', label: '3:4', sublabel: '900×1200' },
      { value: '4:5', label: '4:5', sublabel: '960×1200' },
      { value: '1:1', label: '1:1', sublabel: '1080×1080' },
    ],
  },
  splitRatio: {
    type: 'slider',
    group: 'Layout',
    label: 'Top / Bottom Split',
    min: 36,
    max: 64,
    step: 1,
    format: (v) => `${v}% / ${100 - v}%`,
    triggersScan: true,
  },
  marginX: {
    type: 'slider',
    group: 'Layout',
    label: 'Editorial Margin',
    min: 4,
    max: 20,
    step: 1,
    unit: '%',
  },
};

export const INLINE_CUTOUT_PRESETS: ReadonlyArray<EffectPreset<InlineCutoutParams>> = [
  {
    id: 'crosswalk',
    label: 'Crosswalk Editorial',
    subtitle: '#dcdcdc · Classic',
    params: {
      paperColor: '#dcdcdc',
      inkMode: 'auto',
      voidStyle: 'match',
      showIndexTags: false,
      cornerRadius: 3,
      fontSize: 28,
      cutoutScale: 1.65,
      aspectVariance: 68,
    },
  },
  {
    id: 'gallery',
    label: 'Gallery White',
    subtitle: '#ffffff · Minimal',
    params: {
      paperColor: '#ffffff',
      inkMode: 'dark',
      voidStyle: 'match',
      showIndexTags: false,
      cornerRadius: 2,
      fontSize: 26,
      cutoutScale: 1.55,
      aspectVariance: 50,
    },
  },
  {
    id: 'darkroom',
    label: 'Darkroom Void',
    subtitle: '#09090b · Inverted',
    params: {
      paperColor: '#09090b',
      inkMode: 'light',
      voidStyle: 'dark',
      showIndexTags: false,
      cornerRadius: 4,
      fontSize: 28,
      cutoutScale: 1.7,
      aspectVariance: 72,
    },
  },
  {
    id: 'telemetry',
    label: 'CV Telemetry',
    subtitle: 'Indexed · Outlines',
    params: {
      paperColor: '#f4f4f0',
      inkMode: 'dark',
      voidStyle: 'outline',
      showIndexTags: true,
      cornerRadius: 2,
      fontSize: 27,
      cutoutScale: 1.65,
      aspectVariance: 65,
    },
  },
];

export type TextToken =
  | { type: 'slot'; slotIndex: number }
  | { type: 'word'; text: string };

/**
 * Splits raw copy around `[]` tokens while keeping `[]` as explicit slots.
 * Faithful port of reference/IMAGE PATTERN.html L979-1000.
 */
export function parseTextTokens(rawText: string): {
  tokens: TextToken[];
  slotCount: number;
} {
  const tokens: TextToken[] = [];
  const parts = rawText.split(/(\[\])/g);
  let slotCounter = 0;

  for (let i = 0; i < parts.length; i++) {
    const part = parts[i];
    if (!part) continue;

    if (part === '[]') {
      tokens.push({ type: 'slot', slotIndex: slotCounter++ });
    } else {
      const words = part.trim().split(/\s+/).filter(Boolean);
      for (let w = 0; w < words.length; w++) {
        tokens.push({ type: 'word', text: words[w] });
      }
    }
  }
  return { tokens, slotCount: slotCounter };
}

export function autoBracketsPerWord(text: string): string {
  const cleaned = text.replace(/\[\]/g, ' ').trim();
  if (!cleaned) return '';
  return cleaned
    .split(/\s+/)
    .filter(Boolean)
    .map((w) => `${w} []`)
    .join(' ');
}

export function clearBrackets(text: string): string {
  return text.replace(/\s*\[\]\s*/g, ' ').replace(/\s+/g, ' ').trim();
}

export function hitTestCutout(
  cutouts: ReadonlyArray<CutoutBox>,
  px: number,
  py: number,
): number {
  for (let i = cutouts.length - 1; i >= 0; i--) {
    const c = cutouts[i];
    if (px >= c.rx && px <= c.rx + c.rw && py >= c.ry && py <= c.ry + c.rh) {
      return i;
    }
  }
  return -1;
}

function getEffectiveInkColor(
  inkMode: InlineCutoutParams['inkMode'],
  paperColor: string,
): string {
  if (inkMode === 'dark') return '#18181b';
  if (inkMode === 'light') return '#fafafa';
  const hex = paperColor.replace('#', '');
  const r = parseInt(hex.substring(0, 2), 16) || 0;
  const g = parseInt(hex.substring(2, 4), 16) || 0;
  const b = parseInt(hex.substring(4, 6), 16) || 0;
  const lum = 0.299 * r + 0.587 * g + 0.114 * b;
  return lum > 140 ? '#18181b' : '#fafafa';
}

function drawRoundedRectPath(
  ctx: OffscreenCanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
): void {
  const radius = Math.min(r, w * 0.5, h * 0.5);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.lineTo(x + w - radius, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + radius);
  ctx.lineTo(x + w, y + h - radius);
  ctx.quadraticCurveTo(x + w, y + h, x + w - radius, y + h);
  ctx.lineTo(x + radius, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - radius);
  ctx.lineTo(x, y + radius);
  ctx.quadraticCurveTo(x, y, x + radius, y);
  ctx.closePath();
}

export function applyManualOverrides(
  cutouts: ReadonlyArray<CutoutBox>,
  overrides: Record<string, ManualCutoutOverride>,
  sourceW: number,
  sourceH: number,
  posterW: number,
  posterH: number,
  splitRatio: number,
): CutoutBox[] {
  const ct = computeCoverTransform(sourceW, sourceH, posterW, posterH, splitRatio);
  return cutouts.map((c, idx) => {
    const ov = overrides[String(idx)];
    if (!ov) return c;
    const rx = Math.max(ct.destX + 2, Math.min(ct.destX + ct.destW - ov.rw - 2, ov.rx));
    const ry = Math.max(ct.destY + 2, Math.min(ct.destY + ct.destH - ov.rh - 2, ov.ry));
    const src = posterRectToSourceRect(ct, rx, ry, ov.rw, ov.rh);
    return {
      ...c,
      rx: Math.round(rx),
      ry: Math.round(ry),
      rw: ov.rw,
      rh: ov.rh,
      ...src,
      manual: true,
    };
  });
}

function renderInlineTypography(
  ctx: OffscreenCanvasRenderingContext2D,
  source: ImageBitmap,
  cutouts: ReadonlyArray<CutoutBox>,
  W: number,
  splitY: number,
  params: InlineCutoutParams,
): void {
  const { tokens } = parseTextTokens(params.text);
  if (tokens.length === 0) return;

  const inkColor = getEffectiveInkColor(params.inkMode, params.paperColor);
  const fontSize = params.fontSize;
  const lineHeightPx = fontSize * params.lineHeight;
  const padX = W * (params.marginX / 100);
  const maxLineW = W - padX * 2;
  const spaceW = fontSize * 0.28;
  const bracketPad = params.bracketSpacing;

  ctx.save();
  ctx.font = `400 ${fontSize}px "Inter", system-ui, sans-serif`;
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';

  const openBracketW = ctx.measureText('[').width;
  const closeBracketW = ctx.measureText(']').width;

  type MeasuredToken =
    | { type: 'word'; text: string; width: number }
    | { type: 'slot'; slotIndex: number; imgW: number; imgH: number; width: number };

  const measured: MeasuredToken[] = tokens.map((tok) => {
    if (tok.type === 'word') {
      return {
        type: 'word',
        text: tok.text,
        width: ctx.measureText(tok.text).width,
      };
    }
    const cutout = cutouts[tok.slotIndex];
    const imgH = fontSize * params.cutoutScale;
    let imgW = imgH * 1.25;
    if (cutout && cutout.rh > 0) {
      const aspect = cutout.rw / cutout.rh;
      const clampedAspect = Math.max(0.55, Math.min(2.1, aspect));
      imgW = imgH * clampedAspect;
    }
    const totalW = openBracketW + bracketPad + imgW + bracketPad + closeBracketW;
    return {
      type: 'slot',
      slotIndex: tok.slotIndex,
      imgW,
      imgH,
      width: totalW,
    };
  });

  const lines: Array<{ items: MeasuredToken[]; width: number }> = [];
  let currentLine: MeasuredToken[] = [];
  let currentW = 0;

  for (let i = 0; i < measured.length; i++) {
    const item = measured[i];
    const gap = currentLine.length > 0 ? spaceW : 0;

    if (currentLine.length > 0 && currentW + gap + item.width > maxLineW) {
      lines.push({ items: currentLine, width: currentW });
      currentLine = [item];
      currentW = item.width;
    } else {
      currentLine.push(item);
      currentW += gap + item.width;
    }
  }
  if (currentLine.length > 0) {
    lines.push({ items: currentLine, width: currentW });
  }

  const totalBlockH = (lines.length - 1) * lineHeightPx;
  const startY = splitY * 0.5 - totalBlockH * 0.5;

  for (let l = 0; l < lines.length; l++) {
    const line = lines[l];
    let cursorX = (W - line.width) * 0.5;
    const centerY = startY + l * lineHeightPx;

    for (let k = 0; k < line.items.length; k++) {
      const item = line.items[k];
      if (k > 0) cursorX += spaceW;

      if (item.type === 'word') {
        ctx.fillStyle = inkColor;
        ctx.font = `400 ${fontSize}px "Inter", system-ui, sans-serif`;
        ctx.fillText(item.text, cursorX, centerY);
        cursorX += item.width;
      } else {
        ctx.fillStyle = inkColor;
        ctx.font = `400 ${fontSize}px "Inter", system-ui, sans-serif`;
        ctx.fillText('[', cursorX, centerY);

        const imgX = cursorX + openBracketW + bracketPad;
        const imgY = centerY - item.imgH * 0.5;
        const cutout = cutouts[item.slotIndex];

        if (cutout) {
          ctx.save();
          drawRoundedRectPath(ctx, imgX, imgY, item.imgW, item.imgH, params.cornerRadius);
          ctx.clip();
          ctx.drawImage(
            source,
            cutout.sx,
            cutout.sy,
            cutout.sw,
            cutout.sh,
            imgX,
            imgY,
            item.imgW,
            item.imgH,
          );
          ctx.restore();

          ctx.save();
          drawRoundedRectPath(ctx, imgX, imgY, item.imgW, item.imgH, params.cornerRadius);
          ctx.strokeStyle =
            inkColor === '#fafafa' ? 'rgba(255,255,255,0.14)' : 'rgba(0,0,0,0.14)';
          ctx.lineWidth = 1;
          ctx.stroke();
          ctx.restore();

          if (params.showIndexTags) {
            ctx.save();
            ctx.font = '600 9px "JetBrains Mono", monospace';
            ctx.fillStyle = '#0284c7';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'bottom';
            ctx.fillText(
              String(item.slotIndex + 1).padStart(2, '0'),
              imgX + item.imgW * 0.5,
              imgY - 3,
            );
            ctx.restore();
          }
        }

        const closeX = imgX + item.imgW + bracketPad;
        ctx.fillStyle = inkColor;
        ctx.font = `400 ${fontSize}px "Inter", system-ui, sans-serif`;
        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle';
        ctx.fillText(']', closeX, centerY);

        cursorX += item.width;
      }
    }
  }

  ctx.restore();
}

export const inlineCutoutEffect: Effect<InlineCutoutParams> = {
  id: 'inlineCutout',
  name: 'Inline Cutout',
  category: 'type',
  scanAlgorithm: 'cutout',
  params: INLINE_CUTOUT_SCHEMA,
  defaults: INLINE_CUTOUT_DEFAULTS,
  presets: INLINE_CUTOUT_PRESETS,

  getCanvasSize(_sourceWidth: number, _sourceHeight: number, params: InlineCutoutParams) {
    return ASPECT_MAP[params.aspectRatio] ?? ASPECT_MAP['3:4'];
  },

  render(ctx: EffectContext<InlineCutoutParams>): void {
    const outCtx = ctx.out.getContext('2d');
    if (!outCtx) return;

    const dims = ASPECT_MAP[ctx.params.aspectRatio] ?? ASPECT_MAP['3:4'];
    const W = dims.width;
    const H = dims.height;
    const splitRatio = ctx.params.splitRatio / 100;
    const { slotCount } = parseTextTokens(ctx.params.text);

    let baseCutouts: ReadonlyArray<CutoutBox>;
    if (
      ctx.mask &&
      ctx.mask.algorithm === 'cutout' &&
      ctx.mask.coverTransform &&
      ctx.mask.coverTransform.destW === W &&
      ctx.mask.coverTransform.destY === Math.round(H * splitRatio) &&
      ctx.mask.cutouts.length === slotCount
    ) {
      baseCutouts = ctx.mask.cutouts;
    } else {
      const tmp = new OffscreenCanvas(ctx.source.width, ctx.source.height);
      const tmpCtx = tmp.getContext('2d', { willReadFrequently: true });
      if (!tmpCtx) return;
      tmpCtx.drawImage(ctx.source, 0, 0);
      const imgData = tmpCtx.getImageData(0, 0, ctx.source.width, ctx.source.height);
      const fallback = runCutoutScan(imgData.data, ctx.source.width, ctx.source.height, {
        seed: Math.floor(ctx.rng() * 1000000) || 402819,
        slotCount,
        posterWidth: W,
        posterHeight: H,
        splitRatio,
        saliencyBias: ctx.params.saliencyBias / 100,
        cutoutSize: ctx.params.cutoutSize,
        aspectVariance: ctx.params.aspectVariance / 100,
        minPadding: ctx.params.minPadding,
        manualCutouts: [],
      });
      baseCutouts = fallback.cutouts;
    }

    const ct = computeCoverTransform(ctx.source.width, ctx.source.height, W, H, splitRatio);
    const cutouts = applyManualOverrides(
      baseCutouts,
      ctx.params.manualOverrides,
      ctx.source.width,
      ctx.source.height,
      W,
      H,
      splitRatio,
    ).map((c) => ({
      ...c,
      ...posterRectToSourceRect(ct, c.rx, c.ry, c.rw, c.rh),
    }));

    const splitY = ct.destY;

    outCtx.clearRect(0, 0, ctx.out.width, ctx.out.height);
    outCtx.save();

    if (ctx.out.width !== W || ctx.out.height !== H) {
      outCtx.scale(ctx.out.width / W, ctx.out.height / H);
    }

    if (ctx.scope !== 'subject') {
      // 1. TOP HALF: Editorial Matte Paper Background
      outCtx.fillStyle = ctx.params.paperColor;
      outCtx.fillRect(0, 0, W, splitY);

      // 2. BOTTOM HALF: Source Photograph (Cover-fit)
      outCtx.save();
      outCtx.beginPath();
      outCtx.rect(ct.destX, ct.destY, ct.destW, ct.destH);
      outCtx.clip();

      outCtx.drawImage(
        ctx.source,
        ct.cropX,
        ct.cropY,
        ct.cropW,
        ct.cropH,
        ct.destX,
        ct.destY,
        ct.destW,
        ct.destH,
      );

      // 3. EXCISE CUTOUTS FROM BOTTOM HALF
      if (ctx.scope !== 'background') {
        for (let i = 0; i < cutouts.length; i++) {
          const c = cutouts[i];
          if (ctx.params.voidStyle === 'match') {
            outCtx.fillStyle = ctx.params.paperColor;
            outCtx.fillRect(c.rx, c.ry, c.rw, c.rh);
          } else if (ctx.params.voidStyle === 'dark') {
            outCtx.fillStyle = '#09090b';
            outCtx.fillRect(c.rx, c.ry, c.rw, c.rh);
          } else if (ctx.params.voidStyle === 'outline') {
            outCtx.fillStyle = 'rgba(244, 244, 240, 0.88)';
            outCtx.fillRect(c.rx, c.ry, c.rw, c.rh);
            outCtx.strokeStyle = '#18181b';
            outCtx.lineWidth = 1.5;
            outCtx.strokeRect(c.rx + 0.75, c.ry + 0.75, c.rw - 1.5, c.rh - 1.5);
          }

          if (ctx.params.showIndexTags) {
            const idxLabel = String(i + 1).padStart(2, '0');
            outCtx.strokeStyle = '#38bdf8';
            outCtx.lineWidth = 1;
            outCtx.strokeRect(c.rx + 0.5, c.ry + 0.5, c.rw - 1, c.rh - 1);

            outCtx.fillStyle = '#09090b';
            outCtx.fillRect(c.rx, c.ry, 26, 15);
            outCtx.fillStyle = '#38bdf8';
            outCtx.font = '600 10px "JetBrains Mono", monospace';
            outCtx.textAlign = 'left';
            outCtx.textBaseline = 'top';
            outCtx.fillText(idxLabel, c.rx + 5, c.ry + 3);
          }
        }
      }

      outCtx.restore();
    }

    // 4. TOP HALF: INLINE BRACKET CUTOUT TYPOGRAPHY
    if (ctx.scope !== 'background') {
      renderInlineTypography(outCtx, ctx.source, cutouts, W, splitY, ctx.params);
    }

    outCtx.restore();
  },
};
