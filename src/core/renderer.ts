import { getEffectById } from '../effects';
import { createRNG } from './rng';
import type { BlendMode, Layer, Mask } from './types';

export interface RenderStackOptions {
  source: ImageBitmap;
  layers: ReadonlyArray<Layer>;
  masksByLayerId: Readonly<Record<string, Mask | null>>;
  out: OffscreenCanvas;
  showOriginal?: boolean;
}

function toCompositeOp(mode: BlendMode): GlobalCompositeOperation {
  switch (mode) {
    case 'normal':
      return 'source-over';
    case 'multiply':
      return 'multiply';
    case 'screen':
      return 'screen';
    case 'overlay':
      return 'overlay';
  }
}

let scratchCanvas: OffscreenCanvas | null = null;

function getScratchCanvas(width: number, height: number): OffscreenCanvas {
  if (!scratchCanvas) {
    scratchCanvas = new OffscreenCanvas(width, height);
  } else {
    if (scratchCanvas.width !== width) scratchCanvas.width = width;
    if (scratchCanvas.height !== height) scratchCanvas.height = height;
  }
  return scratchCanvas;
}

/**
 * Renders the full non-destructive layer stack onto `out` (OffscreenCanvas).
 * Safe for both main thread and Web Worker execution.
 */
export async function renderLayerStack({
  source,
  layers,
  masksByLayerId,
  out,
  showOriginal = false,
}: RenderStackOptions): Promise<void> {
  const outCtx = out.getContext('2d');
  if (!outCtx) return;

  const W = out.width;
  const H = out.height;
  outCtx.clearRect(0, 0, W, H);

  if (showOriginal) {
    // Draw source centered/contained if canvas aspect differs, or full-bleed if matching
    const srcAspect = source.width / Math.max(1, source.height);
    const dstAspect = W / Math.max(1, H);
    if (Math.abs(srcAspect - dstAspect) < 0.01) {
      outCtx.drawImage(source, 0, 0, W, H);
    } else {
      // Cover-fit so original comparison matches poster framing
      let cropW = source.width;
      let cropH = source.height;
      let cropX = 0;
      let cropY = 0;
      if (srcAspect > dstAspect) {
        cropW = source.height * dstAspect;
        cropX = (source.width - cropW) * 0.5;
      } else {
        cropH = source.width / dstAspect;
        cropY = (source.height - cropH) * 0.5;
      }
      outCtx.drawImage(source, cropX, cropY, cropW, cropH, 0, 0, W, H);
    }
    return;
  }

  const visibleLayers = layers.filter((l) => l.visible);
  if (visibleLayers.length === 0) {
    outCtx.drawImage(source, 0, 0, W, H);
    return;
  }

  const scratch = getScratchCanvas(W, H);

  for (let i = 0; i < visibleLayers.length; i++) {
    const layer = visibleLayers[i];
    const effect = getEffectById(layer.effectId);
    if (!effect) continue;

    const scratchCtx = scratch.getContext('2d');
    if (scratchCtx) {
      scratchCtx.clearRect(0, 0, W, H);
    }

    await effect.render({
      source,
      mask: masksByLayerId[layer.id] ?? null,
      params: layer.params,
      rng: createRNG(layer.seed),
      out: scratch,
      scope: layer.scope,
    });

    outCtx.save();
    outCtx.globalAlpha = Math.max(0, Math.min(1, layer.opacity));
    outCtx.globalCompositeOperation = toCompositeOp(layer.blendMode);
    outCtx.drawImage(scratch, 0, 0);
    outCtx.restore();
  }
}
