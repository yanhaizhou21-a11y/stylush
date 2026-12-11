import { type BrandKit, DEFAULT_BRAND_KIT } from './brandKit';
import { normalizeHex } from './colorUtils';
import { resolveStudioFontStack } from './typeSdf';

export type OverlayTemplateId =
  | 'off'
  | 'brand-guidelines'
  | 'brand-spread'
  | 'poster-trio'
  | 'editorial-grid'
  | 'report-cover'
  | 'split-banner'
  | 'site-hero'
  | 'social-deck';

export interface OverlayTemplateMeta {
  id: OverlayTemplateId;
  label: string;
  category: 'none' | 'brand' | 'editorial' | 'web';
  summary: string;
}

export interface OverlayCopyState {
  eyebrow: string;
  headline: string;
  subcopy: string;
  footer: string;
  ctaLabel: string;
}

export const DEFAULT_OVERLAY_COPY: OverlayCopyState = {
  eyebrow: 'ISSUE 01 / VISUAL SYSTEM',
  headline: 'Generative graphic craft for print and screen.',
  subcopy: 'Non-destructive layer pipelines and deterministic seeds built in the browser.',
  footer: 'Atelier Meridian Archive',
  ctaLabel: 'Explore System',
};

export const OVERLAY_TEMPLATE_CATALOG: ReadonlyArray<OverlayTemplateMeta> = [
  { id: 'off', label: 'Pattern only', category: 'none', summary: 'Raw generative canvas without UI frame' },
  { id: 'brand-guidelines', label: 'Brand Guidelines', category: 'brand', summary: 'Palette HEX specs, type scale, mark & artwork lockup' },
  { id: 'brand-spread', label: 'Brand Spread', category: 'brand', summary: 'Two-column studio identity presentation card' },
  { id: 'poster-trio', label: 'Poster Trio', category: 'editorial', summary: 'Three-panel gallery triptych with framing margins' },
  { id: 'editorial-grid', label: 'Editorial Grid', category: 'editorial', summary: 'Swiss index masthead with hairline rules' },
  { id: 'report-cover', label: 'Report Cover', category: 'editorial', summary: 'Publication cover framing live artwork' },
  { id: 'split-banner', label: 'Split Banner', category: 'web', summary: 'Asymmetric 50/50 brand card + artwork panel' },
  { id: 'site-hero', label: 'Site Hero', category: 'web', summary: 'Minimal browser hero card atop live canvas' },
  { id: 'social-deck', label: 'Carousel Deck', category: 'brand', summary: 'Four-tile campaign slide sheet' },
];

type Ctx2D = CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D;

function roundRectPath(
  ctx: Ctx2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
): void {
  const rad = Math.min(r, w * 0.5, h * 0.5);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.arcTo(x + w, y, x + w, y + h, rad);
  ctx.arcTo(x + w, y + h, x, y + h, rad);
  ctx.arcTo(x, y + h, x, y, rad);
  ctx.arcTo(x, y, x + w, y, rad);
  ctx.closePath();
}

function drawCoverImage(
  ctx: Ctx2D,
  artwork: HTMLCanvasElement | OffscreenCanvas | ImageBitmap,
  dx: number,
  dy: number,
  dw: number,
  dh: number,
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
    sx = (sw - cw) * 0.5;
  } else {
    ch = sw / dRatio;
    sy = (sh - ch) * 0.5;
  }
  ctx.drawImage(artwork, sx, sy, cw, ch, dx, dy, dw, dh);
}

function wrapText(
  ctx: Ctx2D,
  text: string,
  x: number,
  y: number,
  maxWidth: number,
  lineHeight: number,
  maxLines = 4,
): number {
  const words = text.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return y;
  let line = '';
  let curY = y;
  let linesDrawn = 0;
  for (let i = 0; i < words.length; i++) {
    const candidate = line ? `${line} ${words[i]}` : words[i];
    if (ctx.measureText(candidate).width > maxWidth && line) {
      ctx.fillText(line, x, curY);
      curY += lineHeight;
      linesDrawn++;
      if (linesDrawn >= maxLines - 1) {
        line = words.slice(i).join(' ');
        break;
      }
      line = words[i];
    } else {
      line = candidate;
    }
  }
  if (line) {
    ctx.fillText(line, x, curY, maxWidth);
    curY += lineHeight;
  }
  return curY;
}

function hexRgbLabel(hex: string): string {
  const clean = (normalizeHex(hex) ?? '#000000').slice(1);
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  return `${r}, ${g}, ${b}`;
}

export interface RenderOverlayOptions {
  templateId: OverlayTemplateId;
  copy: OverlayCopyState;
  brandKit: BrandKit;
  artwork: HTMLCanvasElement | OffscreenCanvas | ImageBitmap;
}

/**
 * Composites an editable Overlay Card or Brand Guidelines Sheet onto `ctx` at `(width, height)`.
 * Pure Canvas 2D so live stage previews and 1x/2x/4x exports produce identical results.
 */
export function renderOverlayTemplate(
  ctx: Ctx2D,
  width: number,
  height: number,
  opts: RenderOverlayOptions,
): void {
  const { templateId, copy, artwork } = opts;
  const kit = opts.brandKit ?? DEFAULT_BRAND_KIT;
  if (templateId === 'off') return;

  const s = Math.min(width, height) / 900;
  const pad = 42 * s;
  const { ground, surface, ink, primary, accent } = kit.palette;
  const disp = kit.typography.displayFont;
  const body = kit.typography.bodyFont;
  const mono = kit.typography.monoFont;

  ctx.save();
  ctx.textBaseline = 'top';

  if (templateId === 'brand-guidelines') {
    // Full Swiss Brand Guidelines Specimen Sheet
    ctx.fillStyle = ground;
    ctx.fillRect(0, 0, width, height);

    const cardX = pad;
    const cardY = pad;
    const cardW = width - pad * 2;
    const cardH = height - pad * 2;
    ctx.fillStyle = surface;
    roundRectPath(ctx, cardX, cardY, cardW, cardH, 20 * s);
    ctx.fill();
    ctx.strokeStyle = 'rgba(17, 19, 33, 0.12)';
    ctx.lineWidth = Math.max(1, 1.5 * s);
    ctx.stroke();

    const innerPad = 36 * s;
    const ix = cardX + innerPad;
    const iy = cardY + innerPad;
    const iw = cardW - innerPad * 2;

    // Header row: Monogram lockup + Brand Name + Guidelines Index
    const badgeSize = 44 * s;
    ctx.fillStyle = ink;
    roundRectPath(ctx, ix, iy, badgeSize, badgeSize, 10 * s);
    ctx.fill();
    ctx.fillStyle = surface;
    ctx.font = resolveStudioFontStack(disp, '700', 18 * s);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText((kit.monogram || 'ST').slice(0, 3).toUpperCase(), ix + badgeSize * 0.5, iy + badgeSize * 0.5);

    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillStyle = ink;
    ctx.font = resolveStudioFontStack(disp, '600', 26 * s);
    ctx.fillText(kit.name || 'Brand System', ix + badgeSize + 16 * s, iy + 2 * s);
    ctx.fillStyle = ink;
    ctx.globalAlpha = 0.65;
    ctx.font = resolveStudioFontStack(mono, '500', 12 * s);
    ctx.fillText(`BRAND GUIDELINES / ${kit.website || 'SPECIMEN 01'}`, ix + badgeSize + 16 * s, iy + 31 * s);
    ctx.globalAlpha = 1;

    // Divider
    const div1Y = iy + badgeSize + 22 * s;
    ctx.strokeStyle = 'rgba(17, 19, 33, 0.12)';
    ctx.beginPath();
    ctx.moveTo(ix, div1Y);
    ctx.lineTo(ix + iw, div1Y);
    ctx.stroke();

    // Artwork Pattern Specimen Box
    const artY = div1Y + 22 * s;
    const artH = cardH * 0.36;
    ctx.save();
    roundRectPath(ctx, ix, artY, iw, artH, 14 * s);
    ctx.clip();
    drawCoverImage(ctx, artwork, ix, artY, iw, artH);
    ctx.restore();
    ctx.strokeStyle = 'rgba(17, 19, 33, 0.14)';
    roundRectPath(ctx, ix, artY, iw, artH, 14 * s);
    ctx.stroke();

    // Color Palette Swatches (5 tokens)
    const palY = artY + artH + 24 * s;
    ctx.fillStyle = ink;
    ctx.globalAlpha = 0.6;
    ctx.font = resolveStudioFontStack(mono, '600', 11 * s);
    ctx.fillText('01 / COLOR SYSTEM', ix, palY);
    ctx.globalAlpha = 1;

    const swatches: ReadonlyArray<[string, string]> = [
      ['GROUND', ground],
      ['SURFACE', surface],
      ['INK', ink],
      ['PRIMARY', primary],
      ['ACCENT', accent],
    ];
    const swGap = 12 * s;
    const swW = (iw - swGap * 4) / 5;
    const swH = 62 * s;
    const swY = palY + 20 * s;

    for (let i = 0; i < swatches.length; i++) {
      const [label, hex] = swatches[i];
      const sx = ix + i * (swW + swGap);
      ctx.fillStyle = hex;
      roundRectPath(ctx, sx, swY, swW, swH, 10 * s);
      ctx.fill();
      ctx.strokeStyle = 'rgba(17, 19, 33, 0.16)';
      ctx.stroke();

      ctx.fillStyle = ink;
      ctx.font = resolveStudioFontStack(mono, '600', 11 * s);
      ctx.fillText(label, sx, swY + swH + 8 * s);
      ctx.globalAlpha = 0.7;
      ctx.font = resolveStudioFontStack(mono, '400', 10 * s);
      ctx.fillText(hex.toUpperCase(), sx, swY + swH + 23 * s);
      ctx.fillText(hexRgbLabel(hex), sx, swY + swH + 36 * s);
      ctx.globalAlpha = 1;
    }

    // Typography Scale Specimen
    const typeY = swY + swH + 64 * s;
    ctx.fillStyle = ink;
    ctx.globalAlpha = 0.6;
    ctx.font = resolveStudioFontStack(mono, '600', 11 * s);
    ctx.fillText('02 / TYPOGRAPHY SPECIMEN', ix, typeY);
    ctx.globalAlpha = 1;

    ctx.fillStyle = ink;
    ctx.font = resolveStudioFontStack(disp, '700', 30 * s);
    ctx.fillText(`Aa Bb Cc  ${disp}`, ix, typeY + 20 * s, iw);

    ctx.globalAlpha = 0.78;
    ctx.font = resolveStudioFontStack(body, '400', 15 * s);
    wrapText(ctx, `${body}: ${kit.tagline || copy.subcopy}`, ix, typeY + 58 * s, iw, 20 * s, 2);

    ctx.globalAlpha = 0.6;
    ctx.font = resolveStudioFontStack(mono, '500', 11 * s);
    ctx.fillText(`MONO READOUT: ${mono.toUpperCase()} / 0123456789`, ix, cardY + cardH - innerPad - 12 * s);
    ctx.restore();
    return;
  }

  if (templateId === 'brand-spread') {
    const cardW = width - pad * 2;
    const cardH = Math.min(height * 0.56, 540 * s);
    const cardX = pad;
    const cardY = (height - cardH) * 0.5;
    ctx.fillStyle = surface;
    roundRectPath(ctx, cardX, cardY, cardW, cardH, 20 * s);
    ctx.fill();

    const half = cardW * 0.5;
    ctx.save();
    roundRectPath(ctx, cardX + 16 * s, cardY + 16 * s, half - 24 * s, cardH - 32 * s, 14 * s);
    ctx.clip();
    drawCoverImage(ctx, artwork, cardX + 16 * s, cardY + 16 * s, half - 24 * s, cardH - 32 * s);
    ctx.restore();

    const tx = cardX + half + 12 * s;
    const tw = half - 36 * s;
    ctx.fillStyle = primary;
    ctx.font = resolveStudioFontStack(mono, '600', 11 * s);
    ctx.fillText(copy.eyebrow.toUpperCase(), tx, cardY + 36 * s, tw);

    ctx.fillStyle = ink;
    ctx.font = resolveStudioFontStack(disp, '700', 32 * s);
    const nextY = wrapText(ctx, copy.headline, tx, cardY + 62 * s, tw, 36 * s, 4);

    ctx.globalAlpha = 0.75;
    ctx.font = resolveStudioFontStack(body, '400', 15 * s);
    wrapText(ctx, copy.subcopy, tx, nextY + 14 * s, tw, 21 * s, 4);

    ctx.globalAlpha = 0.6;
    ctx.font = resolveStudioFontStack(mono, '500', 11 * s);
    ctx.fillText(kit.name, tx, cardY + cardH - 42 * s, tw);
    ctx.restore();
    return;
  }

  if (templateId === 'poster-trio') {
    const gap = 16 * s;
    const panelW = (width - pad * 2 - gap * 2) / 3;
    const panelH = height - pad * 3.2;
    const topY = pad * 1.4;
    ctx.fillStyle = ground;
    ctx.fillRect(0, 0, width, height);

    for (let i = 0; i < 3; i++) {
      const px = pad + i * (panelW + gap);
      ctx.save();
      roundRectPath(ctx, px, topY, panelW, panelH, 12 * s);
      ctx.clip();
      const zoomOffset = (i - 1) * 40 * s;
      drawCoverImage(ctx, artwork, px - zoomOffset * 0.5, topY, panelW + Math.abs(zoomOffset), panelH);
      ctx.restore();
    }

    ctx.fillStyle = ink;
    ctx.font = resolveStudioFontStack(mono, '600', 12 * s);
    ctx.fillText(copy.eyebrow, pad, pad * 0.65);
    ctx.font = resolveStudioFontStack(disp, '600', 22 * s);
    ctx.fillText(copy.headline, pad, height - pad * 1.15, width - pad * 2);
    ctx.restore();
    return;
  }

  if (templateId === 'editorial-grid') {
    // Crisp Swiss masthead & footer lines over full-bleed artwork
    ctx.fillStyle = 'rgba(17, 19, 33, 0.22)';
    ctx.fillRect(0, 0, width, height);
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.55)';
    ctx.lineWidth = Math.max(1, 1.5 * s);
    ctx.strokeRect(pad, pad, width - pad * 2, height - pad * 2);

    ctx.fillStyle = '#ffffff';
    ctx.font = resolveStudioFontStack(mono, '600', 13 * s);
    ctx.fillText(copy.eyebrow.toUpperCase(), pad + 24 * s, pad + 24 * s);

    ctx.font = resolveStudioFontStack(disp, '700', 52 * s);
    wrapText(ctx, copy.headline, pad + 24 * s, pad + 56 * s, width - pad * 2 - 48 * s, 54 * s, 3);

    const footY = height - pad - 44 * s;
    ctx.beginPath();
    ctx.moveTo(pad, footY - 14 * s);
    ctx.lineTo(width - pad, footY - 14 * s);
    ctx.stroke();
    ctx.font = resolveStudioFontStack(mono, '500', 12 * s);
    ctx.fillText(copy.footer, pad + 24 * s, footY);
    ctx.restore();
    return;
  }

  if (templateId === 'report-cover') {
    const cardX = pad;
    const cardY = pad;
    const cardW = width - pad * 2;
    const cardH = height - pad * 2;
    ctx.fillStyle = surface;
    roundRectPath(ctx, cardX, cardY, cardW, cardH, 16 * s);
    ctx.fill();

    const ip = 32 * s;
    ctx.fillStyle = ink;
    ctx.font = resolveStudioFontStack(mono, '600', 12 * s);
    ctx.fillText(copy.eyebrow.toUpperCase(), cardX + ip, cardY + ip);

    ctx.font = resolveStudioFontStack(disp, '700', 42 * s);
    const nextY = wrapText(ctx, copy.headline, cardX + ip, cardY + ip + 28 * s, cardW - ip * 2, 46 * s, 3);

    const artY = nextY + 20 * s;
    const artH = cardY + cardH - artY - ip - 32 * s;
    ctx.save();
    roundRectPath(ctx, cardX + ip, artY, cardW - ip * 2, Math.max(80 * s, artH), 12 * s);
    ctx.clip();
    drawCoverImage(ctx, artwork, cardX + ip, artY, cardW - ip * 2, Math.max(80 * s, artH));
    ctx.restore();

    ctx.fillStyle = ink;
    ctx.globalAlpha = 0.7;
    ctx.font = resolveStudioFontStack(mono, '500', 12 * s);
    ctx.fillText(copy.footer, cardX + ip, cardY + cardH - ip - 14 * s);
    ctx.restore();
    return;
  }

  if (templateId === 'split-banner') {
    const cardW = width - pad * 2;
    const cardH = height * 0.44;
    const cardX = pad;
    const cardY = (height - cardH) * 0.5;
    ctx.fillStyle = surface;
    roundRectPath(ctx, cardX, cardY, cardW, cardH, 18 * s);
    ctx.fill();

    const leftW = cardW * 0.48;
    ctx.save();
    roundRectPath(ctx, cardX, cardY, leftW, cardH, 18 * s);
    ctx.clip();
    drawCoverImage(ctx, artwork, cardX, cardY, leftW, cardH);
    ctx.restore();

    const tx = cardX + leftW + 28 * s;
    const tw = cardW - leftW - 52 * s;
    ctx.fillStyle = ink;
    ctx.font = resolveStudioFontStack(disp, '700', 30 * s);
    const nextY = wrapText(ctx, copy.headline, tx, cardY + 34 * s, tw, 34 * s, 3);

    ctx.globalAlpha = 0.72;
    ctx.font = resolveStudioFontStack(body, '400', 14 * s);
    wrapText(ctx, copy.subcopy, tx, nextY + 10 * s, tw, 20 * s, 3);

    ctx.globalAlpha = 1;
    const btnW = Math.min(tw, 168 * s);
    const btnH = 40 * s;
    const btnY = cardY + cardH - 32 * s - btnH;
    ctx.fillStyle = ink;
    roundRectPath(ctx, tx, btnY, btnW, btnH, 999);
    ctx.fill();
    ctx.fillStyle = surface;
    ctx.font = resolveStudioFontStack(body, '600', 13 * s);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(copy.ctaLabel || 'Explore', tx + btnW * 0.5, btnY + btnH * 0.5);
    ctx.restore();
    return;
  }

  if (templateId === 'site-hero') {
    const cardW = width * 0.76;
    const cardH = height * 0.46;
    const cardX = (width - cardW) * 0.5;
    const cardY = (height - cardH) * 0.5;

    ctx.fillStyle = 'rgba(255, 255, 255, 0.94)';
    roundRectPath(ctx, cardX, cardY, cardW, cardH, 22 * s);
    ctx.fill();

    const ip = 36 * s;
    ctx.fillStyle = '#111321';
    ctx.font = resolveStudioFontStack(mono, '600', 12 * s);
    ctx.fillText(kit.name.toUpperCase(), cardX + ip, cardY + ip);

    ctx.font = resolveStudioFontStack(disp, '700', 36 * s);
    const nextY = wrapText(ctx, copy.headline, cardX + ip, cardY + ip + 28 * s, cardW - ip * 2, 40 * s, 3);

    ctx.fillStyle = '#3f4459';
    ctx.font = resolveStudioFontStack(body, '400', 15 * s);
    wrapText(ctx, copy.subcopy, cardX + ip, nextY + 12 * s, cardW - ip * 2, 21 * s, 3);

    const btnW = 164 * s;
    const btnH = 42 * s;
    const btnY = cardY + cardH - ip - btnH;
    ctx.fillStyle = '#111321';
    roundRectPath(ctx, cardX + ip, btnY, btnW, btnH, 10 * s);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.font = resolveStudioFontStack(body, '600', 13 * s);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(copy.ctaLabel || 'Open Studio', cardX + ip + btnW * 0.5, btnY + btnH * 0.5);
    ctx.restore();
    return;
  }

  // social-deck: 2x2 slide grid over ground
  ctx.fillStyle = ground;
  ctx.fillRect(0, 0, width, height);
  const gap = 18 * s;
  const tileW = (width - pad * 2 - gap) * 0.5;
  const tileH = (height - pad * 2 - gap) * 0.5;
  const titles = [copy.eyebrow, copy.headline, copy.subcopy, copy.footer];

  for (let i = 0; i < 4; i++) {
    const col = i % 2;
    const row = Math.floor(i / 2);
    const tx = pad + col * (tileW + gap);
    const ty = pad + row * (tileH + gap);

    ctx.save();
    roundRectPath(ctx, tx, ty, tileW, tileH, 14 * s);
    ctx.clip();
    if (i === 0 || i === 3) {
      drawCoverImage(ctx, artwork, tx, ty, tileW, tileH);
      ctx.fillStyle = 'rgba(17, 19, 33, 0.35)';
      ctx.fillRect(tx, ty, tileW, tileH);
      ctx.fillStyle = '#ffffff';
    } else {
      ctx.fillStyle = surface;
      ctx.fillRect(tx, ty, tileW, tileH);
      ctx.fillStyle = ink;
    }
    ctx.font = resolveStudioFontStack(disp, '600', 22 * s);
    wrapText(ctx, titles[i] || kit.name, tx + 22 * s, ty + 24 * s, tileW - 44 * s, 26 * s, 4);
    ctx.font = resolveStudioFontStack(mono, '500', 11 * s);
    ctx.fillText(`0${i + 1}`, tx + 22 * s, ty + tileH - 30 * s);
    ctx.restore();
  }

  ctx.restore();
}
