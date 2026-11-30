import { writePsd, type BlendMode as PsdBlendMode, type Layer as PsdLayer } from 'ag-psd';
import { createRNG } from '../core/rng';
import type { BlendMode, Layer, Mask } from '../core/types';
import { getEffectById } from '../effects';

export interface ExportPsdOptions {
  masterSource: ImageBitmap;
  layers: ReadonlyArray<Layer>;
  masksByLayerId: Readonly<Record<string, Mask | null>>;
  width: number;
  height: number;
  filename?: string;
}

export interface PsdLayerInput {
  name: string;
  imageData: ImageData;
  opacity: number;
  hidden: boolean;
  blendMode: BlendMode;
}

function mapBlendMode(mode: BlendMode): PsdBlendMode {
  switch (mode) {
    case 'multiply':
      return 'multiply';
    case 'screen':
      return 'screen';
    case 'overlay':
      return 'overlay';
    default:
      return 'normal';
  }
}

/**
 * Pure PSD binary builder using ag-psd `writePsd`.
 */
export function composePsdDocument(
  width: number,
  height: number,
  psdLayers: ReadonlyArray<PsdLayerInput>,
): ArrayBuffer {
  const children: PsdLayer[] = psdLayers.map((item) => ({
    name: item.name,
    opacity: Math.max(0, Math.min(1, item.opacity)),
    hidden: item.hidden,
    blendMode: mapBlendMode(item.blendMode),
    left: 0,
    top: 0,
    right: width,
    bottom: height,
    imageData: item.imageData,
  }));

  return writePsd({
    width,
    height,
    children,
  });
}

export async function buildLayeredPsdBuffer({
  masterSource,
  layers,
  masksByLayerId,
  width,
  height,
}: ExportPsdOptions): Promise<ArrayBuffer> {
  const psdLayers: PsdLayerInput[] = [];

  // 1. Original immutable source as bottom base layer
  const baseCanvas = new OffscreenCanvas(width, height);
  const baseCtx = baseCanvas.getContext('2d');
  if (baseCtx) {
    baseCtx.drawImage(masterSource, 0, 0, width, height);
    psdLayers.push({
      name: 'Original Source',
      imageData: baseCtx.getImageData(0, 0, width, height),
      opacity: 1,
      hidden: false,
      blendMode: 'normal',
    });
  }

  // 2. Each effect layer rendered non-destructively onto its own PSD layer
  for (const layer of layers) {
    const effect = getEffectById(layer.effectId);
    if (!effect) continue;
    const layerCanvas = new OffscreenCanvas(width, height);
    const layerCtx = layerCanvas.getContext('2d');
    if (!layerCtx) continue;

    await effect.render({
      source: masterSource,
      mask: masksByLayerId[layer.id] ?? null,
      params: layer.params,
      rng: createRNG(layer.seed),
      out: layerCanvas,
      scope: layer.scope,
    });

    psdLayers.push({
      name: layer.name,
      imageData: layerCtx.getImageData(0, 0, width, height),
      opacity: layer.opacity,
      hidden: !layer.visible,
      blendMode: layer.blendMode,
    });
  }

  // 3. Optional Subject Cutout layer if any mask has salient cells
  const firstMaskWithCells = Object.values(masksByLayerId).find(
    (m) => m && m.cells.some((c) => !c.isBackground),
  );
  if (firstMaskWithCells) {
    const cutoutCanvas = new OffscreenCanvas(width, height);
    const cutoutCtx = cutoutCanvas.getContext('2d');
    if (cutoutCtx) {
      const sx = width / Math.max(1, firstMaskWithCells.width);
      const sy = height / Math.max(1, firstMaskWithCells.height);
      cutoutCtx.save();
      cutoutCtx.beginPath();
      for (const cell of firstMaskWithCells.cells) {
        if (!cell.isBackground) {
          cutoutCtx.rect(cell.x * sx, cell.y * sy, cell.w * sx, cell.h * sy);
        }
      }
      cutoutCtx.clip();
      cutoutCtx.drawImage(masterSource, 0, 0, width, height);
      cutoutCtx.restore();
      psdLayers.push({
        name: 'Subject Cutout',
        imageData: cutoutCtx.getImageData(0, 0, width, height),
        opacity: 1,
        hidden: true,
        blendMode: 'normal',
      });
    }
  }

  return composePsdDocument(width, height, psdLayers);
}

/**
 * Exports a layered PSD containing the original source, each effect layer,
 * and an optional subject cutout layer via ag-psd.
 */
export async function exportLayeredPsd(opts: ExportPsdOptions): Promise<Blob> {
  const buffer = await buildLayeredPsdBuffer(opts);
  return new Blob([buffer], { type: 'application/octet-stream' });
}

export async function downloadLayeredPsd(opts: ExportPsdOptions): Promise<void> {
  const blob = await exportLayeredPsd(opts);
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  const firstSeed = opts.layers[0]?.seed ?? 4091;
  link.download = opts.filename ?? `STYLUSH-${firstSeed}.psd`;
  link.href = url;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
