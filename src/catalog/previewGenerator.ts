import { generateBotanicalDemo, generateCrosswalkDemo } from '../core/demoImages';
import { createLayer, resolveCanvasSize } from '../core/layerStack';
import { renderLayerStack } from '../core/renderer';

const previewCache = new Map<string, string>();
const inflightCache = new Map<string, Promise<string | null>>();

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
      const source =
        effectId === 'inlineCutout'
          ? await generateCrosswalkDemo()
          : await generateBotanicalDemo();

      const layer = createLayer(effectId);
      const size = resolveCanvasSize(source.width, source.height, [layer]);

      const fullCanvas = new OffscreenCanvas(size.width, size.height);
      await renderLayerStack({
        source,
        layers: [layer],
        masksByLayerId: {},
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
