import { writePsd, type BlendMode as PsdBlendMode, type Layer as PsdLayer } from 'ag-psd';
import type { BrandKit } from '../core/brandKit';
import {
  OVERLAY_TEMPLATE_CATALOG,
  type OverlayCopyState,
  type OverlayTemplateId,
  type OverlayTemplateSettings,
  renderOverlayTemplate,
} from '../core/overlayTemplates';
import { renderLayerStack } from '../core/renderer';
import { createRNG } from '../core/rng';
import type { BlendMode, Layer, Mask } from '../core/types';
import { getEffectById } from '../effects';
import {
  CYANOTYPE_PAPER_HEX,
  type CyanotypeParams,
  renderCyanotypePass,
} from '../effects/cyanotype';

export interface ExportPsdOptions {
  masterSource: ImageBitmap;
  layers: ReadonlyArray<Layer>;
  masksByLayerId: Readonly<Record<string, Mask | null>>;
  width: number;
  height: number;
  filename?: string;
  overlay?: {
    templateId: OverlayTemplateId;
    copy: OverlayCopyState;
    brandKit: BrandKit;
    settings?: OverlayTemplateSettings;
  } | null;
}

export interface PsdLayerMaskInput {
  imageData: ImageData;
  defaultColor?: number;
}

export interface PsdLayerInput {
  name: string;
  imageData: ImageData;
  opacity: number;
  hidden: boolean;
  blendMode: BlendMode;
  mask?: PsdLayerMaskInput;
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

export interface BuildCyanotypePsdLayersOptions {
  width: number;
  height: number;
  paperImageData: ImageData;
  emulsionImageData: ImageData;
  borderMaskImageData?: ImageData;
  opacity: number;
  hidden: boolean;
  blendMode: BlendMode;
}

/**
 * Builds the structured 3-layer PSD stack for a Solar Cyanotype layer:
 * 1. `Paper Margin` (base fill layer)
 * 2. `Cyanotype Emulsion` (toned subject + procedural grain, masked by border when provided)
 * 3. `Brush Border Mask` (grayscale mask reference layer when border is enabled)
 */
export function buildCyanotypePsdLayers({
  paperImageData,
  emulsionImageData,
  borderMaskImageData,
  opacity,
  hidden,
  blendMode,
}: BuildCyanotypePsdLayersOptions): PsdLayerInput[] {
  const result: PsdLayerInput[] = [
    {
      name: 'Paper Margin',
      imageData: paperImageData,
      opacity,
      hidden,
      blendMode,
    },
    {
      name: 'Cyanotype Emulsion',
      imageData: emulsionImageData,
      opacity,
      hidden,
      blendMode,
      mask: borderMaskImageData
        ? {
            imageData: borderMaskImageData,
            defaultColor: 0,
          }
        : undefined,
    },
  ];

  if (borderMaskImageData) {
    result.push({
      name: 'Brush Border Mask',
      imageData: borderMaskImageData,
      opacity: 1,
      hidden: true,
      blendMode: 'normal',
    });
  }

  return result;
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
    mask: item.mask
      ? {
          left: 0,
          top: 0,
          right: width,
          bottom: height,
          defaultColor: item.mask.defaultColor ?? 0,
          imageData: item.mask.imageData,
        }
      : undefined,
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
  overlay,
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

  // 2. Each effect layer rendered non-destructively onto its own PSD layer(s)
  for (const layer of layers) {
    const effect = getEffectById(layer.effectId);
    if (!effect) continue;

    if (layer.effectId === 'cyanotype') {
      const cyanParams = layer.params as CyanotypeParams;
      const paperCanvas = new OffscreenCanvas(width, height);
      const paperCtx = paperCanvas.getContext('2d');
      const emulsionCanvas = new OffscreenCanvas(width, height);
      const emulsionCtx = emulsionCanvas.getContext('2d');
      if (!paperCtx || !emulsionCtx) continue;

      paperCtx.fillStyle = CYANOTYPE_PAPER_HEX;
      paperCtx.fillRect(0, 0, width, height);

      await renderCyanotypePass(
        {
          source: masterSource,
          mask: masksByLayerId[layer.id] ?? null,
          params: cyanParams,
          rng: createRNG(layer.seed),
          out: emulsionCanvas,
          scope: layer.scope,
        },
        1,
      );

      let borderMaskImageData: ImageData | undefined;
      if (cyanParams.borderEnabled) {
        const borderCanvas = new OffscreenCanvas(width, height);
        const borderCtx = borderCanvas.getContext('2d');
        if (borderCtx) {
          await renderCyanotypePass(
            {
              source: masterSource,
              mask: masksByLayerId[layer.id] ?? null,
              params: cyanParams,
              rng: createRNG(layer.seed),
              out: borderCanvas,
              scope: layer.scope,
            },
            2,
          );
          borderMaskImageData = borderCtx.getImageData(0, 0, width, height);
        }
      }

      psdLayers.push(
        ...buildCyanotypePsdLayers({
          width,
          height,
          paperImageData: paperCtx.getImageData(0, 0, width, height),
          emulsionImageData: emulsionCtx.getImageData(0, 0, width, height),
          borderMaskImageData,
          opacity: layer.opacity,
          hidden: !layer.visible,
          blendMode: layer.blendMode,
        }),
      );
      continue;
    }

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

  // 4. Optional Print / Editorial Template overlay as its own toggleable top PSD layer
  if (overlay && overlay.templateId !== 'off') {
    const artCanvas = new OffscreenCanvas(width, height);
    await renderLayerStack({
      source: masterSource,
      layers,
      masksByLayerId,
      out: artCanvas,
    });
    const tplCanvas = new OffscreenCanvas(width, height);
    const tplCtx = tplCanvas.getContext('2d');
    if (tplCtx) {
      renderOverlayTemplate(tplCtx, width, height, {
        templateId: overlay.templateId,
        copy: overlay.copy,
        brandKit: overlay.brandKit,
        artwork: artCanvas,
        settings: overlay.settings,
      });
      const meta = OVERLAY_TEMPLATE_CATALOG.find((t) => t.id === overlay.templateId);
      psdLayers.push({
        name: `Template: ${meta?.label ?? overlay.templateId}`,
        imageData: tplCtx.getImageData(0, 0, width, height),
        opacity: 1,
        hidden: false,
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
