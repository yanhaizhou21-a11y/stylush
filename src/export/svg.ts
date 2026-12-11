import { createRNG } from '../core/rng';
import type { BlendMode, Layer, Mask } from '../core/types';
import { getEffectById } from '../effects';

export interface ExportSvgOptions {
  masterSource: ImageBitmap;
  layers: ReadonlyArray<Layer>;
  masksByLayerId: Readonly<Record<string, Mask | null>>;
  width: number;
  height: number;
}

export interface SvgLayerEntry {
  id: string;
  name: string;
  blendMode: BlendMode;
  opacity: number;
  visible: boolean;
  pngDataUrl: string;
}

export interface BuildLayeredSvgOptions {
  width: number;
  height: number;
  originalPngDataUrl: string;
  layers: ReadonlyArray<SvgLayerEntry>;
}

function bytesToBase64(bytes: Uint8Array): string {
  let binary = '';
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    const chunk = bytes.subarray(i, i + chunkSize);
    binary += String.fromCharCode(...chunk);
  }
  return btoa(binary);
}

function escapeXmlAttr(value: string): string {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('"', '&quot;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;');
}

function sanitizeId(value: string): string {
  return value.replace(/[^a-zA-Z0-9_-]/g, '-');
}

async function canvasToPngDataUrl(canvas: OffscreenCanvas): Promise<string> {
  const pngBlob = await canvas.convertToBlob({ type: 'image/png' });
  const pngBytes = new Uint8Array(await pngBlob.arrayBuffer());
  return `data:image/png;base64,${bytesToBase64(pngBytes)}`;
}

/**
 * Builds a self-contained SVG wrapper embedding a single PNG data URL.
 */
export function buildSvgDocument(
  width: number,
  height: number,
  pngDataUrl: string,
): string {
  const safeW = Math.max(1, Math.round(width));
  const safeH = Math.max(1, Math.round(height));
  const safeHref = escapeXmlAttr(pngDataUrl);

  return [
    `<?xml version="1.0" encoding="UTF-8"?>`,
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${safeW} ${safeH}" width="${safeW}" height="${safeH}">`,
    `  <image href="${safeHref}" width="${safeW}" height="${safeH}" preserveAspectRatio="xMidYMid meet" />`,
    `</svg>`,
  ].join('\n');
}

/**
 * Builds an editable, multi-layer SVG document with named <g> groups for the original
 * source image and each Stylush effect layer (preserving opacity, visibility, and blend mode).
 */
export function buildLayeredSvgDocument({
  width,
  height,
  originalPngDataUrl,
  layers,
}: BuildLayeredSvgOptions): string {
  const safeW = Math.max(1, Math.round(width));
  const safeH = Math.max(1, Math.round(height));

  const lines: string[] = [
    `<?xml version="1.0" encoding="UTF-8"?>`,
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${safeW} ${safeH}" width="${safeW}" height="${safeH}">`,
    `  <g id="source-original" data-name="Original">`,
    `    <image href="${escapeXmlAttr(originalPngDataUrl)}" width="${safeW}" height="${safeH}" preserveAspectRatio="xMidYMid meet" />`,
    `  </g>`,
  ];

  for (const layer of layers) {
    const groupId = `layer-${sanitizeId(layer.id)}`;
    const displayAttr = layer.visible ? '' : ' display="none"';
    const opacityAttr =
      layer.opacity < 1 ? ` opacity="${Math.max(0, Math.min(1, layer.opacity)).toFixed(3)}"` : '';
    const blendStyle =
      layer.blendMode !== 'normal' ? ` style="mix-blend-mode: ${layer.blendMode}"` : '';

    lines.push(
      `  <g id="${groupId}" data-name="${escapeXmlAttr(layer.name)}"${opacityAttr}${displayAttr}${blendStyle}>`,
      `    <image href="${escapeXmlAttr(layer.pngDataUrl)}" width="${safeW}" height="${safeH}" preserveAspectRatio="xMidYMid meet" />`,
      `  </g>`,
    );
  }

  lines.push(`</svg>`);
  return lines.join('\n');
}

/**
 * Renders the original source and each effect layer onto separate OffscreenCanvases
 * and packages them into a layered, editable SVG document.
 */
export async function exportSvg({
  masterSource,
  layers,
  masksByLayerId,
  width,
  height,
}: ExportSvgOptions): Promise<Blob> {
  const safeW = Math.max(1, Math.round(width));
  const safeH = Math.max(1, Math.round(height));

  const sourceCanvas = new OffscreenCanvas(safeW, safeH);
  const sourceCtx = sourceCanvas.getContext('2d');
  if (sourceCtx) {
    sourceCtx.drawImage(masterSource, 0, 0, safeW, safeH);
  }
  const originalPngDataUrl = await canvasToPngDataUrl(sourceCanvas);

  const svgLayers: SvgLayerEntry[] = [];
  for (const layer of layers) {
    const effect = getEffectById(layer.effectId);
    if (!effect) continue;

    const layerCanvas = new OffscreenCanvas(safeW, safeH);
    await effect.render({
      source: masterSource,
      mask: masksByLayerId[layer.id] ?? null,
      params: layer.params,
      rng: createRNG(layer.seed),
      out: layerCanvas,
      scope: layer.scope,
    });

    const pngDataUrl = await canvasToPngDataUrl(layerCanvas);
    svgLayers.push({
      id: layer.id,
      name: layer.name,
      blendMode: layer.blendMode,
      opacity: layer.opacity,
      visible: layer.visible,
      pngDataUrl,
    });
  }

  const svgSource = buildLayeredSvgDocument({
    width: safeW,
    height: safeH,
    originalPngDataUrl,
    layers: svgLayers,
  });

  return new Blob([svgSource], { type: 'image/svg+xml;charset=utf-8' });
}

export async function downloadSvg(
  opts: ExportSvgOptions & { filename?: string },
): Promise<void> {
  const blob = await exportSvg(opts);
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  const firstSeed = opts.layers[0]?.seed ?? 4091;
  link.download = opts.filename ?? `STYLUSH-${firstSeed}.svg`;
  link.href = url;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
