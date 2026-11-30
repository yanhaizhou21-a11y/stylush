import { generateBotanicalDemo, generateCrosswalkDemo } from '../core/demoImages';
import { createLayer, resolveCanvasSize } from '../core/layerStack';
import { renderLayerStack } from '../core/renderer';
import {
  runCutoutScan,
  runSubdivisionScan,
  samplePerimeterBgColor,
} from '../core/scannerAlgorithms';
import type { Mask } from '../core/types';
import type { FragmentSlitParams } from '../effects/fragmentSlit';
import {
  ASPECT_MAP,
  parseTextTokens,
  type InlineCutoutParams,
} from '../effects/inlineCutout';
import { TOOL_CATALOG } from './toolCatalog';

const previewCache = new Map<string, string>();
const inflightCache = new Map<string, Promise<string | null>>();

function computePreviewMask(
  source: ImageBitmap,
  effectId: string,
  seed: number,
  params: Record<string, unknown>,
): Mask | null {
  const tmp = new OffscreenCanvas(source.width, source.height);
  const ctx = tmp.getContext('2d', { willReadFrequently: true });
  if (!ctx) return null;
  ctx.drawImage(source, 0, 0);
  const imgData = ctx.getImageData(0, 0, source.width, source.height);

  if (effectId === 'fragmentSlit') {
    const p = params as FragmentSlitParams;
    const bgSample = samplePerimeterBgColor(imgData.data, source.width, source.height);
    return runSubdivisionScan(imgData.data, source.width, source.height, bgSample, {
      seed,
      splitMode: p.splitMode,
      maxDepth: p.maxDepth,
      sensitivity: p.sensitivity,
      minCellSize: p.minCellSize,
      isolateBg: p.isolateBg,
      bgThreshold: p.bgThreshold,
    });
  }

  if (effectId === 'inlineCutout') {
    const p = params as InlineCutoutParams;
    const dims = ASPECT_MAP[p.aspectRatio] ?? ASPECT_MAP['3:4'];
    const { slotCount } = parseTextTokens(p.text);
    return runCutoutScan(imgData.data, source.width, source.height, {
      seed,
      slotCount,
      posterWidth: dims.width,
      posterHeight: dims.height,
      splitRatio: p.splitRatio / 100,
      saliencyBias: p.saliencyBias / 100,
      cutoutSize: p.cutoutSize,
      aspectVariance: p.aspectVariance / 100,
      minPadding: p.minPadding,
      manualCutouts: [],
    });
  }

  return null;
}

/**
 * Generates a real rendered thumbnail for a live effect using the actual
 * layer renderer and procedural demo image, cached in memory.
 */
export function getEffectPreviewUrl(effectId: string): Promise<string | null> {
  const cached = previewCache.get(effectId);
  if (cached) return Promise.resolve(cached);

  const existing = inflightCache.get(effectId);
  if (existing) return existing;

  const task = (async (): Promise<string | null> => {
    try {
      if (typeof document !== 'undefined' && document.fonts) {
        await document.fonts.ready;
      }

      const catalogEntry = TOOL_CATALOG.find(
        (item) => item.effectId === effectId || item.id === effectId,
      );
      const source =
        catalogEntry?.defaultDemo === 'crosswalk'
          ? await generateCrosswalkDemo()
          : await generateBotanicalDemo();

      const layer = createLayer(effectId);
      const mask = computePreviewMask(source, effectId, layer.seed, layer.params);
      const size = resolveCanvasSize(source.width, source.height, [layer]);

      const fullCanvas = new OffscreenCanvas(size.width, size.height);
      await renderLayerStack({
        source,
        layers: [layer],
        masksByLayerId: { [layer.id]: mask },
        out: fullCanvas,
      });

      const thumbW = 360;
      const thumbH = Math.round((size.height / size.width) * thumbW);
      const thumbCanvas = new OffscreenCanvas(thumbW, thumbH);
      const thumbCtx = thumbCanvas.getContext('2d');
      if (thumbCtx) {
        thumbCtx.drawImage(fullCanvas, 0, 0, thumbW, thumbH);
      }

      source.close();
      const blob = await thumbCanvas.convertToBlob({ type: 'image/png' });
      const url = URL.createObjectURL(blob);
      previewCache.set(effectId, url);
      return url;
    } catch {
      return null;
    } finally {
      inflightCache.delete(effectId);
    }
  })();

  inflightCache.set(effectId, task);
  return task;
}
