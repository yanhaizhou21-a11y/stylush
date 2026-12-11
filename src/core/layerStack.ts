import { getEffectById } from '../effects';
import { sanitizeParams } from './paramSchema';
import type { Layer } from './types';

let layerCounter = 1;

export function createLayerId(): string {
  return `layer-${Date.now().toString(36)}-${layerCounter++}`;
}

export function cloneLayers(layers: ReadonlyArray<Layer>): Layer[] {
  return layers.map((l) => ({
    ...l,
    params: structuredClone(l.params),
  }));
}

export function createLayer(
  effectId: string,
  seed?: number,
  partialParams?: Partial<Record<string, unknown>>,
): Layer {
  const effect = getEffectById(effectId);
  if (!effect) {
    throw new Error(`Unknown effect: ${effectId}`);
  }

  const defaultSeed = effectId === 'inlineCutout' ? 402819 : 4091;
  const params = partialParams
    ? sanitizeParams(effect.params, effect.defaults, partialParams)
    : { ...effect.defaults };

  return {
    id: createLayerId(),
    effectId: effect.id,
    name: effect.name,
    visible: true,
    opacity: 1,
    blendMode: 'normal',
    scope: 'whole',
    seed: seed ?? defaultSeed,
    params,
  };
}

export function reorderLayers(
  layers: ReadonlyArray<Layer>,
  fromIndex: number,
  toIndex: number,
): Layer[] {
  if (
    fromIndex < 0 ||
    fromIndex >= layers.length ||
    toIndex < 0 ||
    toIndex >= layers.length ||
    fromIndex === toIndex
  ) {
    return [...layers];
  }
  const copy = [...layers];
  const [moved] = copy.splice(fromIndex, 1);
  copy.splice(toIndex, 0, moved);
  return copy;
}

/**
 * Resolves output canvas dimensions.
 * If any visible inlineCutout layer exists, adopts its poster dimensions;
 * otherwise uses the source image dimensions.
 */
export function resolveCanvasSize(
  sourceWidth: number,
  sourceHeight: number,
  layers: ReadonlyArray<Layer>,
): { width: number; height: number } {
  for (let i = layers.length - 1; i >= 0; i--) {
    const layer = layers[i];
    if (!layer.visible) continue;
    const effect = getEffectById(layer.effectId);
    if (effect?.getCanvasSize) {
      return effect.getCanvasSize(sourceWidth, sourceHeight, layer.params);
    }
  }
  return {
    width: Math.max(1, sourceWidth),
    height: Math.max(1, sourceHeight),
  };
}

/**
 * Derives a <=1200px max-edge working ImageBitmap from the immutable masterSource.
 * Never mutates the master ImageBitmap.
 */
export async function normalizeWorkingBitmap(
  master: ImageBitmap,
  maxEdge = 1200,
): Promise<ImageBitmap> {
  let w = master.width;
  let h = master.height;

  if (w <= maxEdge && h <= maxEdge) {
    return createImageBitmap(master);
  }

  const ratio = Math.min(maxEdge / w, maxEdge / h);
  w = Math.max(1, Math.round(w * ratio));
  h = Math.max(1, Math.round(h * ratio));

  const canvas = new OffscreenCanvas(w, h);
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Failed to acquire 2D context for working bitmap normalization');
  }
  ctx.drawImage(master, 0, 0, w, h);
  return createImageBitmap(canvas);
}
