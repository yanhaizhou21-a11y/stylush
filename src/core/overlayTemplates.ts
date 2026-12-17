import {
  type BrandKit,
  computeContrastRatio,
  DEFAULT_BRAND_KIT,
} from './brandKit';
import { normalizeHex } from './colorUtils';
import { resolveStudioFontStack } from './typeSdf';

export type OverlayTemplateId =
  | 'off'
  | 'swiss-poster'
  | 'monograph-cover'
  | 'vinyl-jacket'
  | 'brand-specimen'
  | 'gallery-triptych';

export type OverlayThemeMode = 'paper' | 'ink' | 'glass';
export type OverlayAspectPreset = 'auto' | '3:4' | '1:1' | '16:9' | '9:16';
export type OverlayAlign = 'left' | 'center' | 'right';

export interface OverlayTemplateMeta {
  id: OverlayTemplateId;
  index: string;
  label: string;
  category: 'none' | 'poster' | 'editorial' | 'brand';
  defaultAspect: OverlayAspectPreset;
  defaultThemeMode: OverlayThemeMode;
  summary: string;
}

export interface OverlayCopyState {
  eyebrow: string;
  headline: string;
  subcopy: string;
  footer: string;
  ctaLabel: string;
}

export interface OverlayTemplateSettings {
  themeMode: OverlayThemeMode;
  aspect: OverlayAspectPreset;
  marginScale: number;
  typeScale: number;
  align: OverlayAlign;
  scrimStrength: number;
  showMarks: boolean;
  showMonogram: boolean;
}

export const DEFAULT_OVERLAY_COPY: OverlayCopyState = {
  eyebrow: 'NO. 04 / ARCHIVE EDITION',
  headline: 'Forms of Light',
  subcopy: 'Generative print studies rendered locally in browser WebGL2.',
  footer: 'ATELIER MERIDIAN / ZURICH',
  ctaLabel: 'ED. 01',
};

export const DEFAULT_OVERLAY_SETTINGS: OverlayTemplateSettings = {
  themeMode: 'paper',
  aspect: 'auto',
  marginScale: 1,
  typeScale: 1,
  align: 'left',
  scrimStrength: 0.55,
  showMarks: true,
  showMonogram: true,
};

export const OVERLAY_TEMPLATE_CATALOG: ReadonlyArray<OverlayTemplateMeta> = [
  {
    id: 'off',
    index: '00',
    label: 'Canvas Only',
    category: 'none',
    defaultAspect: 'auto',
    defaultThemeMode: 'glass',
    summary: 'Raw artwork with no editorial frame',
  },
  {
    id: 'swiss-poster',
    index: '01',
    label: 'Swiss Poster',
    category: 'poster',
    defaultAspect: '3:4',
    defaultThemeMode: 'glass',
    summary: '12-column hairline grid, tight display lockup, print marks',
  },
  {
    id: 'monograph-cover',
    index: '02',
    label: 'Exhibition Monograph',
    category: 'editorial',
    defaultAspect: '3:4',
    defaultThemeMode: 'paper',
    summary: 'Archival mat frame, inset plate, catalog masthead',
  },
  {
    id: 'vinyl-jacket',
    index: '03',
    label: 'Album Jacket',
    category: 'poster',
    defaultAspect: '1:1',
    defaultThemeMode: 'glass',
    summary: '12-inch sleeve layout with catalog stamp and credits',
  },
  {
    id: 'brand-specimen',
    index: '04',
    label: 'Brand Specimen',
    category: 'brand',
    defaultAspect: '3:4',
    defaultThemeMode: 'paper',
    summary: 'Swiss grid identity sheet with HEX, RGB, and WCAG ratios',
  },
  {
    id: 'gallery-triptych',
    index: '05',
    label: 'Gallery Triptych',
    category: 'editorial',
    defaultAspect: '16:9',
    defaultThemeMode: 'ink',
    summary: 'Three-panel continuous crop across archival mat',
  },
];

const VALID_THEME_MODES: ReadonlySet<OverlayThemeMode> = new Set([
  'paper',
  'ink',
  'glass',
]);
const VALID_ASPECTS: ReadonlySet<OverlayAspectPreset> = new Set([
  'auto',
  '3:4',
  '1:1',
  '16:9',
  '9:16',
]);
const VALID_ALIGNS: ReadonlySet<OverlayAlign> = new Set([
  'left',
  'center',
  'right',
]);

function clampFinite(value: unknown, fallback: number, min: number, max: number): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) return fallback;
  return Math.min(max, Math.max(min, value));
}

export function sanitizeOverlaySettings(
  current: OverlayTemplateSettings,
  patch?: Partial<OverlayTemplateSettings>,
): OverlayTemplateSettings {
  const merged = patch ? { ...current, ...patch } : current;
  return {
    themeMode: VALID_THEME_MODES.has(merged.themeMode)
      ? merged.themeMode
      : DEFAULT_OVERLAY_SETTINGS.themeMode,
    aspect: VALID_ASPECTS.has(merged.aspect)
      ? merged.aspect
      : DEFAULT_OVERLAY_SETTINGS.aspect,
    marginScale: clampFinite(merged.marginScale, DEFAULT_OVERLAY_SETTINGS.marginScale, 0.5, 1.6),
    typeScale: clampFinite(merged.typeScale, DEFAULT_OVERLAY_SETTINGS.typeScale, 0.7, 1.5),
    align: VALID_ALIGNS.has(merged.align) ? merged.align : DEFAULT_OVERLAY_SETTINGS.align,
    scrimStrength: clampFinite(merged.scrimStrength, DEFAULT_OVERLAY_SETTINGS.scrimStrength, 0, 1),
    showMarks: typeof merged.showMarks === 'boolean' ? merged.showMarks : DEFAULT_OVERLAY_SETTINGS.showMarks,
    showMonogram:
      typeof merged.showMonogram === 'boolean'
        ? merged.showMonogram
        : DEFAULT_OVERLAY_SETTINGS.showMonogram,
  };
}

export interface TemplateFrameRect {
  x: number;
  y: number;
  w: number;
  h: number;
  unit: number;
  isLetterboxed: boolean;
}

const ASPECT_NUMERICS: Record<Exclude<OverlayAspectPreset, 'auto'>, number> = {
  '3:4': 3 / 4,
  '1:1': 1,
  '16:9': 16 / 9,
  '9:16': 9 / 16,
};

export function computeTemplateFrame(
  width: number,
  height: number,
  aspect: OverlayAspectPreset,
): TemplateFrameRect {
  const safeW = Math.max(1, width);
  const safeH = Math.max(1, height);
  if (aspect === 'auto') {
    return {
      x: 0,
      y: 0,
      w: safeW,
      h: safeH,
      unit: Math.min(safeW, safeH) / 1000,
      isLetterboxed: false,
    };
  }

  const targetRatio = ASPECT_NUMERICS[aspect];
  const outerPad = Math.min(safeW, safeH) * 0.045;
  const availW = Math.max(1, safeW - outerPad * 2);
  const availH = Math.max(1, safeH - outerPad * 2);

  let fw = availW;
  let fh = fw / targetRatio;
  if (fh > availH) {
    fh = availH;
    fw = fh * targetRatio;
  }

  const fx = (safeW - fw) * 0.5;
  const fy = (safeH - fh) * 0.5;

  return {
    x: fx,
    y: fy,
    w: fw,
    h: fh,
    unit: Math.min(fw, fh) / 1000,
    isLetterboxed: true,
  };
}

interface ResolvedPalette {
  outerMat: string;
  sheetBg: string;
  ink: string;
  muted: string;
  rule: string;
  accent: string;
  onImageInk: string;
  onImageMuted: string;
  onImageRule: string;
}

function resolveTemplatePalette(
  kit: BrandKit,
  themeMode: OverlayThemeMode,
): ResolvedPalette {
  const accent = normalizeHex(kit.palette.accent) ?? '#ff6a00';
  const kitGround = normalizeHex(kit.palette.ground) ?? '#f5f2eb';
  const kitInk = normalizeHex(kit.palette.ink) ?? '#111321';

  if (themeMode === 'ink') {
    return {
      outerMat: '#070708',
      sheetBg: '#0e0e10',
      ink: '#f5f2eb',
      muted: 'rgba(245, 242, 235, 0.66)',
      rule: 'rgba(245, 242, 235, 0.2)',
      accent,
      onImageInk: '#f5f2eb',
      onImageMuted: 'rgba(245, 242, 235, 0.78)',
      onImageRule: 'rgba(245, 242, 235, 0.3)',
    };
  }

  if (themeMode === 'glass') {
    return {
      outerMat: '#0b0a09',
      sheetBg: '#0b0a09',
      ink: '#f5f2eb',
      muted: 'rgba(245, 242, 235, 0.74)',
      rule: 'rgba(245, 242, 235, 0.28)',
      accent,
      onImageInk: '#f5f2eb',
      onImageMuted: 'rgba(245, 242, 235, 0.78)',
      onImageRule: 'rgba(245, 242, 235, 0.34)',
    };
  }

  // 'paper': crisp archival light stock honoring BrandKit ground & ink
  return {
    outerMat: '#e6e3dc',
    sheetBg: kitGround,
    ink: kitInk,
    muted: 'rgba(17, 19, 33, 0.62)',
    rule: 'rgba(17, 19, 33, 0.18)',
    accent,
    onImageInk: '#f5f2eb',
    onImageMuted: 'rgba(245, 242, 235, 0.8)',
    onImageRule: 'rgba(245, 242, 235, 0.34)',
  };
}

type Ctx2D = CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D;

function drawCoverImage(
  ctx: Ctx2D,
  artwork: HTMLCanvasElement | OffscreenCanvas | ImageBitmap,
  dx: number,
  dy: number,
  dw: number,
  dh: number,
  panX = 0.5,
  panY = 0.5,
): void {
  const sw = artwork.width || 1;
  const sh = artwork.height || 1;
  const sRatio = sw / sh;
  const dRatio = dw / Math.max(1, dh);
  let sx = 0;
  let sy = 0;
  let cw = sw;
  let ch = sh;
  if (sRatio > dRatio) {
    cw = sh * dRatio;
    sx = (sw - cw) * panX;
  } else {
    ch = sw / dRatio;
    sy = (sh - ch) * panY;
  }
  ctx.drawImage(artwork, sx, sy, cw, ch, dx, dy, dw, dh);
}

function wrapAlignedText(
  ctx: Ctx2D,
  text: string,
  x: number,
  y: number,
  maxWidth: number,
  lineHeight: number,
  align: OverlayAlign,
  maxLines = 4,
): number {
  const words = text.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return y;

  const lines: string[] = [];
  let line = '';
  for (let i = 0; i < words.length; i++) {
    const candidate = line ? `${line} ${words[i]}` : words[i];
    if (ctx.measureText(candidate).width > maxWidth && line) {
      lines.push(line);
      if (lines.length >= maxLines - 1) {
        line = words.slice(i).join(' ');
        break;
      }
      line = words[i];
    } else {
      line = candidate;
    }
  }
  if (line) lines.push(line);

  const prevAlign = ctx.textAlign;
  ctx.textAlign = align;
  const drawX =
    align === 'center' ? x + maxWidth * 0.5 : align === 'right' ? x + maxWidth : x;

  let curY = y;
  for (const l of lines) {
    ctx.fillText(l, drawX, curY, maxWidth);
    curY += lineHeight;
  }
  ctx.textAlign = prevAlign;
  return curY;
}

function drawCropAndRegistrationMarks(
  ctx: Ctx2D,
  x: number,
  y: number,
  w: number,
  h: number,
  u: number,
  color: string,
): void {
  const tick = Math.max(8, 16 * u);
  const gap = Math.max(3, 5 * u);
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = Math.max(1, 1.2 * u);

  // Corner L crop ticks
  const corners: ReadonlyArray<[number, number, number, number]> = [
    [x, y, -1, -1],
    [x + w, y, 1, -1],
    [x, y + h, -1, 1],
    [x + w, y + h, 1, 1],
  ];
  for (const [cx, cy, dx, dy] of corners) {
    ctx.beginPath();
    ctx.moveTo(cx + dx * gap, cy);
    ctx.lineTo(cx + dx * (gap + tick), cy);
    ctx.moveTo(cx, cy + dy * gap);
    ctx.lineTo(cx, cy + dy * (gap + tick));
    ctx.stroke();
  }

  // Center top and bottom registration crosshairs
  const r = Math.max(4, 6 * u);
  const centers: ReadonlyArray<[number, number]> = [
    [x + w * 0.5, y - gap - r * 1.4],
    [x + w * 0.5, y + h + gap + r * 1.4],
  ];
  for (const [rx, ry] of centers) {
    ctx.beginPath();
    ctx.arc(rx, ry, r, 0, Math.PI * 2);
    ctx.moveTo(rx - r * 1.7, ry);
    ctx.lineTo(rx + r * 1.7, ry);
    ctx.moveTo(rx, ry - r * 1.7);
    ctx.lineTo(rx, ry + r * 1.7);
    ctx.stroke();
  }

  ctx.restore();
}

function drawMonogramSeal(
  ctx: Ctx2D,
  x: number,
  y: number,
  size: number,
  monogram: string,
  font: BrandKit['typography']['displayFont'],
  fill: string,
  textFill: string,
): void {
  ctx.save();
  ctx.fillStyle = fill;
  ctx.fillRect(x, y, size, size);
  ctx.fillStyle = textFill;
  ctx.font = resolveStudioFontStack(font, '700', size * 0.42);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText((monogram || 'ST').slice(0, 3).toUpperCase(), x + size * 0.5, y + size * 0.52);
  ctx.restore();
}

function hexRgbLabel(hex: string): string {
  const clean = (normalizeHex(hex) ?? '#000000').slice(1);
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  return `${r} ${g} ${b}`;
}

export interface RenderOverlayOptions {
  templateId: OverlayTemplateId;
  copy: OverlayCopyState;
  brandKit: BrandKit;
  artwork: HTMLCanvasElement | OffscreenCanvas | ImageBitmap;
  settings?: Partial<OverlayTemplateSettings>;
}

/**
 * Composites a modular print or editorial template onto `ctx` at `(width, height)`.
 * Pure Canvas 2D so live stage previews, 1x/2x/4x raster exports, and PSD layers match identically.
 */
export function renderOverlayTemplate(
  ctx: Ctx2D,
  width: number,
  height: number,
  opts: RenderOverlayOptions,
): void {
  const { templateId, copy, artwork } = opts;
  if (templateId === 'off') return;

  const kit = opts.brandKit ?? DEFAULT_BRAND_KIT;
  const settings = sanitizeOverlaySettings(DEFAULT_OVERLAY_SETTINGS, opts.settings);
  const pal = resolveTemplatePalette(kit, settings.themeMode);
  const frame = computeTemplateFrame(width, height, settings.aspect);
  const { x: fx, y: fy, w: fw, h: fh, unit: u } = frame;
  const margin = Math.round(52 * u * settings.marginScale);
  const disp = kit.typography.displayFont;
  const body = kit.typography.bodyFont;
  const mono = kit.typography.monoFont;

  ctx.save();
  ctx.textBaseline = 'top';

  // If letterboxed to a fixed print/social ratio, fill archival outer mat first
  if (frame.isLetterboxed) {
    ctx.fillStyle = pal.outerMat;
    ctx.fillRect(0, 0, width, height);
  }

  // 01. SWISS POSTER (12-col hairline grid + tight display lockup + auto-contrast scrim)
  if (templateId === 'swiss-poster') {
    const isFullBleed = settings.themeMode === 'glass';
    ctx.save();
    ctx.beginPath();
    ctx.rect(fx, fy, fw, fh);
    ctx.clip();

    if (isFullBleed) {
      drawCoverImage(ctx, artwork, fx, fy, fw, fh);
      const sAmt = settings.scrimStrength;
      if (sAmt > 0.01) {
        const topGrad = ctx.createLinearGradient(0, fy, 0, fy + fh * 0.42);
        topGrad.addColorStop(0, `rgba(11, 10, 9, ${(0.72 * sAmt).toFixed(3)})`);
        topGrad.addColorStop(1, 'rgba(11, 10, 9, 0)');
        ctx.fillStyle = topGrad;
        ctx.fillRect(fx, fy, fw, fh * 0.42);

        const botGrad = ctx.createLinearGradient(0, fy + fh * 0.46, 0, fy + fh);
        botGrad.addColorStop(0, 'rgba(11, 10, 9, 0)');
        botGrad.addColorStop(1, `rgba(11, 10, 9, ${(0.88 * sAmt).toFixed(3)})`);
        ctx.fillStyle = botGrad;
        ctx.fillRect(fx, fy + fh * 0.46, fw, fh * 0.54);
      }
    } else {
      ctx.fillStyle = pal.sheetBg;
      ctx.fillRect(fx, fy, fw, fh);
      const artTop = fy + margin + 46 * u;
      const artH = fh * 0.54;
      drawCoverImage(ctx, artwork, fx + margin, artTop, fw - margin * 2, artH);
      ctx.strokeStyle = pal.rule;
      ctx.lineWidth = Math.max(1, 1.1 * u);
      ctx.strokeRect(fx + margin, artTop, fw - margin * 2, artH);
    }

    const fg = isFullBleed ? pal.onImageInk : pal.ink;
    const fgMuted = isFullBleed ? pal.onImageMuted : pal.muted;
    const fgRule = isFullBleed ? pal.onImageRule : pal.rule;

    const ix = fx + margin;
    const iw = fw - margin * 2;

    // 12-column Swiss guide hairlines (ultra subtle when marks enabled)
    if (settings.showMarks) {
      ctx.save();
      ctx.strokeStyle = fgRule;
      ctx.globalAlpha = 0.35;
      ctx.lineWidth = Math.max(0.75, 0.8 * u);
      for (let col = 1; col < 12; col++) {
        const gx = ix + (iw / 12) * col;
        ctx.beginPath();
        ctx.moveTo(gx, fy + margin);
        ctx.lineTo(gx, fy + fh - margin);
        ctx.stroke();
      }
      ctx.restore();
    }

    // Top Swiss masthead strip
    const topY = fy + margin;
    ctx.fillStyle = fgMuted;
    ctx.font = resolveStudioFontStack(mono, '500', 13 * u * settings.typeScale);
    ctx.fillText(copy.eyebrow.toUpperCase(), ix, topY, iw * 0.72);

    ctx.textAlign = 'right';
    ctx.fillStyle = fg;
    ctx.fillText((copy.ctaLabel || '01').toUpperCase(), ix + iw, topY, iw * 0.25);
    ctx.textAlign = 'left';

    ctx.strokeStyle = fgRule;
    ctx.lineWidth = Math.max(1, 1.2 * u);
    ctx.beginPath();
    ctx.moveTo(ix, topY + 26 * u);
    ctx.lineTo(ix + iw, topY + 26 * u);
    ctx.stroke();

    // Oversized Swiss Display Headline in lower editorial zone
    const headlineSize = Math.round((fw > fh ? 74 : 92) * u * settings.typeScale);
    const headlineY = isFullBleed
      ? fy + fh - margin - headlineSize * 2.45 - 64 * u
      : fy + margin + 46 * u + fh * 0.54 + 28 * u;

    ctx.fillStyle = fg;
    ctx.font = resolveStudioFontStack(disp, '700', headlineSize);
    const afterHeadlineY = wrapAlignedText(
      ctx,
      copy.headline,
      ix,
      headlineY,
      iw,
      headlineSize * 0.94,
      settings.align,
      3,
    );

    // Subcopy locked cleanly under headline
    const subSize = Math.round(18 * u * settings.typeScale);
    ctx.fillStyle = fgMuted;
    ctx.font = resolveStudioFontStack(body, '400', subSize);
    wrapAlignedText(
      ctx,
      copy.subcopy,
      ix,
      afterHeadlineY + 14 * u,
      Math.min(iw, iw * 0.78),
      subSize * 1.4,
      settings.align,
      2,
    );

    // Bottom architectural rule + colophon + monogram
    const footY = fy + fh - margin - 20 * u;
    ctx.strokeStyle = fgRule;
    ctx.beginPath();
    ctx.moveTo(ix, footY - 14 * u);
    ctx.lineTo(ix + iw, footY - 14 * u);
    ctx.stroke();

    ctx.fillStyle = fgMuted;
    ctx.font = resolveStudioFontStack(mono, '500', 12 * u);
    ctx.fillText(copy.footer.toUpperCase(), ix, footY, iw * 0.72);

    if (settings.showMonogram) {
      const mSize = 26 * u;
      drawMonogramSeal(
        ctx,
        ix + iw - mSize,
        footY - 6 * u,
        mSize,
        kit.monogram,
        disp,
        fg,
        isFullBleed ? '#0b0a09' : pal.sheetBg,
      );
    }

    ctx.restore();
    if (settings.showMarks && frame.isLetterboxed) {
      drawCropAndRegistrationMarks(ctx, fx, fy, fw, fh, u, pal.ink);
    }
    ctx.restore();
    return;
  }

  // 02. EXHIBITION MONOGRAPH COVER (Museum mat + inset artwork + crisp typographic colophon)
  if (templateId === 'monograph-cover') {
    ctx.save();
    ctx.beginPath();
    ctx.rect(fx, fy, fw, fh);
    ctx.clip();

    const sheetBg = settings.themeMode === 'glass' ? '#0e0e10' : pal.sheetBg;
    const fg = settings.themeMode === 'glass' ? '#f5f2eb' : pal.ink;
    const fgMuted = settings.themeMode === 'glass' ? 'rgba(245,242,235,0.68)' : pal.muted;
    const fgRule = settings.themeMode === 'glass' ? 'rgba(245,242,235,0.2)' : pal.rule;

    ctx.fillStyle = sheetBg;
    ctx.fillRect(fx, fy, fw, fh);

    const ix = fx + margin;
    const iw = fw - margin * 2;
    const topY = fy + margin;

    // Top museum header
    ctx.fillStyle = fgMuted;
    ctx.font = resolveStudioFontStack(mono, '500', 12 * u * settings.typeScale);
    ctx.fillText(copy.eyebrow.toUpperCase(), ix, topY, iw * 0.65);

    ctx.textAlign = 'right';
    ctx.fillText((kit.website || copy.ctaLabel || 'VOL. I').toUpperCase(), ix + iw, topY, iw * 0.32);
    ctx.textAlign = 'left';

    // Inset framed plate
    const plateTop = topY + 34 * u;
    const plateH = Math.max(120 * u, fh - margin * 2 - 210 * u * settings.typeScale);
    drawCoverImage(ctx, artwork, ix, plateTop, iw, plateH);
    ctx.strokeStyle = fgRule;
    ctx.lineWidth = Math.max(1, 1.2 * u);
    ctx.strokeRect(ix, plateTop, iw, plateH);

    // Monograph title block beneath plate
    const titleY = plateTop + plateH + 28 * u;
    const titleSize = Math.round(48 * u * settings.typeScale);
    ctx.fillStyle = fg;
    ctx.font = resolveStudioFontStack(disp, '600', titleSize);
    const afterTitle = wrapAlignedText(
      ctx,
      copy.headline,
      ix,
      titleY,
      iw,
      titleSize * 1.04,
      settings.align,
      2,
    );

    ctx.fillStyle = fgMuted;
    ctx.font = resolveStudioFontStack(body, '400', 16 * u * settings.typeScale);
    wrapAlignedText(
      ctx,
      copy.subcopy,
      ix,
      afterTitle + 10 * u,
      iw,
      22 * u * settings.typeScale,
      settings.align,
      2,
    );

    // Bottom catalog stamp
    const footY = fy + fh - margin - 14 * u;
    ctx.strokeStyle = fgRule;
    ctx.beginPath();
    ctx.moveTo(ix, footY - 12 * u);
    ctx.lineTo(ix + iw, footY - 12 * u);
    ctx.stroke();

    ctx.fillStyle = fgMuted;
    ctx.font = resolveStudioFontStack(mono, '500', 11 * u);
    ctx.fillText(copy.footer.toUpperCase(), ix, footY, iw * 0.72);

    if (settings.showMonogram) {
      ctx.textAlign = 'right';
      ctx.fillStyle = pal.accent;
      ctx.fillText((kit.monogram || 'ST').toUpperCase(), ix + iw, footY);
      ctx.textAlign = 'left';
    }

    ctx.restore();
    if (settings.showMarks && frame.isLetterboxed) {
      drawCropAndRegistrationMarks(ctx, fx, fy, fw, fh, u, pal.ink);
    }
    ctx.restore();
    return;
  }

  // 03. ALBUM / VINYL JACKET (12" sleeve geometry with sharp catalog typography)
  if (templateId === 'vinyl-jacket') {
    ctx.save();
    ctx.beginPath();
    ctx.rect(fx, fy, fw, fh);
    ctx.clip();

    const isFullBleed = settings.themeMode === 'glass';
    const sleevePad = isFullBleed ? 0 : Math.round(28 * u * settings.marginScale);

    if (!isFullBleed) {
      ctx.fillStyle = pal.sheetBg;
      ctx.fillRect(fx, fy, fw, fh);
    }

    const artX = fx + sleevePad;
    const artY = fy + sleevePad;
    const artW = fw - sleevePad * 2;
    const artH = fh - sleevePad * 2;
    drawCoverImage(ctx, artwork, artX, artY, artW, artH);

    // Directional contrast scrim over artwork
    const sAmt = Math.max(0.15, settings.scrimStrength);
    const botGrad = ctx.createLinearGradient(0, artY + artH * 0.45, 0, artY + artH);
    botGrad.addColorStop(0, 'rgba(10, 9, 8, 0)');
    botGrad.addColorStop(1, `rgba(10, 9, 8, ${(0.86 * sAmt).toFixed(3)})`);
    ctx.fillStyle = botGrad;
    ctx.fillRect(artX, artY + artH * 0.45, artW, artH * 0.55);

    const topGrad = ctx.createLinearGradient(0, artY, 0, artY + artH * 0.25);
    topGrad.addColorStop(0, `rgba(10, 9, 8, ${(0.58 * sAmt).toFixed(3)})`);
    topGrad.addColorStop(1, 'rgba(10, 9, 8, 0)');
    ctx.fillStyle = topGrad;
    ctx.fillRect(artX, artY, artW, artH * 0.25);

    const innerPad = Math.round(42 * u * settings.marginScale);
    const tx = artX + innerPad;
    const tw = artW - innerPad * 2;

    // Top sleeve stamp
    ctx.fillStyle = pal.onImageMuted;
    ctx.font = resolveStudioFontStack(mono, '600', 12 * u * settings.typeScale);
    ctx.fillText(copy.eyebrow.toUpperCase(), tx, artY + innerPad, tw * 0.65);

    if (settings.showMonogram) {
      const mSize = 30 * u;
      drawMonogramSeal(
        ctx,
        tx + tw - mSize,
        artY + innerPad - 4 * u,
        mSize,
        kit.monogram,
        disp,
        '#f5f2eb',
        '#0b0a09',
      );
    }

    // Subtle sleeve inner border
    if (settings.showMarks) {
      ctx.strokeStyle = 'rgba(245, 242, 235, 0.22)';
      ctx.lineWidth = Math.max(1, 1 * u);
      ctx.strokeRect(
        artX + innerPad * 0.45,
        artY + innerPad * 0.45,
        artW - innerPad * 0.9,
        artH - innerPad * 0.9,
      );
    }

    // Oversized album title + credits line
    const titleSize = Math.round(68 * u * settings.typeScale);
    const titleY = artY + artH - innerPad - titleSize * 1.9 - 38 * u;
    ctx.fillStyle = pal.onImageInk;
    ctx.font = resolveStudioFontStack(disp, '700', titleSize);
    wrapAlignedText(ctx, copy.headline, tx, titleY, tw, titleSize * 0.94, settings.align, 2);

    const footY = artY + artH - innerPad - 16 * u;
    ctx.fillStyle = pal.onImageMuted;
    ctx.font = resolveStudioFontStack(mono, '500', 12 * u);
    ctx.fillText(copy.footer.toUpperCase(), tx, footY, tw * 0.68);
    ctx.textAlign = 'right';
    ctx.fillText((copy.ctaLabel || 'SIDE A / 33 RPM').toUpperCase(), tx + tw, footY, tw * 0.3);
    ctx.textAlign = 'left';

    ctx.restore();
    if (settings.showMarks && frame.isLetterboxed) {
      drawCropAndRegistrationMarks(ctx, fx, fy, fw, fh, u, pal.ink);
    }
    ctx.restore();
    return;
  }

  // 04. BRAND SPECIMEN SHEET (Architectural Swiss identity board, zero SaaS rounded cards)
  if (templateId === 'brand-specimen') {
    ctx.save();
    ctx.beginPath();
    ctx.rect(fx, fy, fw, fh);
    ctx.clip();

    const sheetBg = settings.themeMode === 'ink' ? '#0e0e10' : pal.sheetBg;
    const fg = settings.themeMode === 'ink' ? '#f5f2eb' : pal.ink;
    const fgMuted = settings.themeMode === 'ink' ? 'rgba(245,242,235,0.65)' : pal.muted;
    const fgRule = settings.themeMode === 'ink' ? 'rgba(245,242,235,0.18)' : pal.rule;

    ctx.fillStyle = sheetBg;
    ctx.fillRect(fx, fy, fw, fh);

    const ix = fx + margin;
    const iw = fw - margin * 2;
    let curY = fy + margin;

    // Header: Monogram square + Brand name + URL/Spec
    const seal = 44 * u;
    if (settings.showMonogram) {
      drawMonogramSeal(ctx, ix, curY, seal, kit.monogram, disp, fg, sheetBg);
    }
    const nameX = settings.showMonogram ? ix + seal + 16 * u : ix;
    ctx.fillStyle = fg;
    ctx.font = resolveStudioFontStack(disp, '700', 26 * u * settings.typeScale);
    ctx.fillText(kit.name || 'Brand System', nameX, curY + 2 * u, iw * 0.6);

    ctx.fillStyle = fgMuted;
    ctx.font = resolveStudioFontStack(mono, '500', 11 * u);
    ctx.fillText(`SPECIMEN / ${(kit.website || copy.eyebrow).toUpperCase()}`, nameX, curY + 31 * u, iw * 0.6);

    ctx.textAlign = 'right';
    ctx.fillText('IDENTITY SYSTEM 01', ix + iw, curY + 14 * u);
    ctx.textAlign = 'left';

    curY += seal + 20 * u;
    ctx.strokeStyle = fgRule;
    ctx.lineWidth = Math.max(1, 1.1 * u);
    ctx.beginPath();
    ctx.moveTo(ix, curY);
    ctx.lineTo(ix + iw, curY);
    ctx.stroke();

    // Artwork specimen plate (sharp architectural rectangle, zero pill radius)
    curY += 20 * u;
    const artH = fh * 0.34;
    drawCoverImage(ctx, artwork, ix, curY, iw, artH);
    ctx.strokeStyle = fgRule;
    ctx.strokeRect(ix, curY, iw, artH);

    // 01 / Color Palette Strip with HEX, RGB & WCAG contrast ratio
    curY += artH + 24 * u;
    ctx.fillStyle = fgMuted;
    ctx.font = resolveStudioFontStack(mono, '600', 11 * u);
    ctx.fillText('01 / COLOR SYSTEM & CONTRAST', ix, curY);

    curY += 20 * u;
    const swatches: ReadonlyArray<[string, string]> = [
      ['GROUND', kit.palette.ground],
      ['SURFACE', kit.palette.surface],
      ['INK', kit.palette.ink],
      ['PRIMARY', kit.palette.primary],
      ['ACCENT', kit.palette.accent],
    ];
    const swGap = 10 * u;
    const swW = (iw - swGap * 4) / 5;
    const swH = 56 * u;

    for (let i = 0; i < swatches.length; i++) {
      const [label, hex] = swatches[i];
      const sx = ix + i * (swW + swGap);
      ctx.fillStyle = hex;
      ctx.fillRect(sx, curY, swW, swH);
      ctx.strokeStyle = fgRule;
      ctx.strokeRect(sx, curY, swW, swH);

      const ratio = computeContrastRatio(hex, kit.palette.ground);
      ctx.fillStyle = fg;
      ctx.font = resolveStudioFontStack(mono, '600', 10 * u);
      ctx.fillText(label, sx, curY + swH + 8 * u, swW);
      ctx.fillStyle = fgMuted;
      ctx.font = resolveStudioFontStack(mono, '400', 9.5 * u);
      ctx.fillText(hex.toUpperCase(), sx, curY + swH + 22 * u, swW);
      ctx.fillText(`RGB ${hexRgbLabel(hex)}`, sx, curY + swH + 35 * u, swW);
      ctx.fillText(`${ratio.toFixed(1)}:1`, sx, curY + swH + 48 * u, swW);
    }

    // 02 / Typography Specimen Scale
    curY += swH + 74 * u;
    ctx.strokeStyle = fgRule;
    ctx.beginPath();
    ctx.moveTo(ix, curY - 12 * u);
    ctx.lineTo(ix + iw, curY - 12 * u);
    ctx.stroke();

    ctx.fillStyle = fgMuted;
    ctx.font = resolveStudioFontStack(mono, '600', 11 * u);
    ctx.fillText('02 / TYPOGRAPHY SPECIMEN', ix, curY);

    ctx.fillStyle = fg;
    ctx.font = resolveStudioFontStack(disp, '700', 36 * u * settings.typeScale);
    ctx.fillText(`Aa Bb Cc  ${disp}`, ix, curY + 20 * u, iw);

    ctx.fillStyle = fgMuted;
    ctx.font = resolveStudioFontStack(body, '400', 15 * u * settings.typeScale);
    wrapAlignedText(
      ctx,
      `${body} / ${kit.tagline || copy.subcopy}`,
      ix,
      curY + 66 * u,
      iw,
      21 * u,
      'left',
      2,
    );

    ctx.font = resolveStudioFontStack(mono, '500', 11 * u);
    ctx.fillText(
      `${mono.toUpperCase()} / 0123456789 / ${copy.footer.toUpperCase()}`,
      ix,
      fy + fh - margin - 14 * u,
      iw,
    );

    ctx.restore();
    if (settings.showMarks && frame.isLetterboxed) {
      drawCropAndRegistrationMarks(ctx, fx, fy, fw, fh, u, pal.ink);
    }
    ctx.restore();
    return;
  }

  // 05. GALLERY TRIPTYCH (Three continuous archival plates with gallery colophon)
  ctx.save();
  ctx.beginPath();
  ctx.rect(fx, fy, fw, fh);
  ctx.clip();

  const sheetBg = settings.themeMode === 'glass' ? '#0e0e10' : pal.sheetBg;
  const fg = settings.themeMode === 'glass' ? '#f5f2eb' : pal.ink;
  const fgMuted = settings.themeMode === 'glass' ? 'rgba(245,242,235,0.66)' : pal.muted;
  const fgRule = settings.themeMode === 'glass' ? 'rgba(245,242,235,0.2)' : pal.rule;

  ctx.fillStyle = sheetBg;
  ctx.fillRect(fx, fy, fw, fh);

  const ix = fx + margin;
  const iw = fw - margin * 2;
  const topY = fy + margin;
  const gap = Math.max(10, 18 * u * settings.marginScale);
  const panelW = (iw - gap * 2) / 3;
  const headerH = 32 * u;
  const footerH = 88 * u * settings.typeScale;
  const panelTop = topY + headerH;
  const panelH = Math.max(100 * u, fh - margin * 2 - headerH - footerH);

  // Top gallery strip
  ctx.fillStyle = fgMuted;
  ctx.font = resolveStudioFontStack(mono, '500', 12 * u);
  ctx.fillText(copy.eyebrow.toUpperCase(), ix, topY, iw * 0.65);
  ctx.textAlign = 'right';
  ctx.fillText('TRIPTYCH 01 / 02 / 03', ix + iw, topY);
  ctx.textAlign = 'left';

  // Three continuous cropped plates panning left -> center -> right
  const panStops = [0.15, 0.5, 0.85];
  for (let i = 0; i < 3; i++) {
    const px = ix + i * (panelW + gap);
    drawCoverImage(ctx, artwork, px, panelTop, panelW, panelH, panStops[i], 0.5);
    ctx.strokeStyle = fgRule;
    ctx.lineWidth = Math.max(1, 1 * u);
    ctx.strokeRect(px, panelTop, panelW, panelH);

    ctx.fillStyle = fgMuted;
    ctx.font = resolveStudioFontStack(mono, '500', 10 * u);
    ctx.fillText(`PLATE 0${i + 1}`, px, panelTop + panelH + 10 * u);
  }

  // Bottom exhibition title + colophon
  const titleY = panelTop + panelH + 34 * u;
  ctx.fillStyle = fg;
  ctx.font = resolveStudioFontStack(disp, '600', 28 * u * settings.typeScale);
  wrapAlignedText(ctx, copy.headline, ix, titleY, iw * 0.68, 32 * u, settings.align, 1);

  ctx.textAlign = 'right';
  ctx.fillStyle = fgMuted;
  ctx.font = resolveStudioFontStack(mono, '500', 11 * u);
  ctx.fillText(copy.footer.toUpperCase(), ix + iw, titleY + 10 * u, iw * 0.3);
  ctx.textAlign = 'left';

  ctx.restore();
  if (settings.showMarks && frame.isLetterboxed) {
    drawCropAndRegistrationMarks(ctx, fx, fy, fw, fh, u, pal.ink);
  }
  ctx.restore();
}
