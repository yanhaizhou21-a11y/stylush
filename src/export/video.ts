import { renderLayerStack } from '../core/renderer';
import type { Layer, Mask } from '../core/types';

export interface ExportWebmOptions {
  masterSource: ImageBitmap;
  layers: ReadonlyArray<Layer>;
  masksByLayerId: Readonly<Record<string, Mask | null>>;
  width: number;
  height: number;
  frames?: number;
  fps?: number;
  filename?: string;
  onProgress?: (frame: number, total: number) => void;
}

function pickWebmMimeType(): string {
  if (typeof MediaRecorder === 'undefined') {
    throw new Error('MediaRecorder is not supported in this browser.');
  }
  const candidates = [
    'video/webm;codecs=vp9',
    'video/webm;codecs=vp8',
    'video/webm',
  ];
  for (const mime of candidates) {
    if (MediaRecorder.isTypeSupported(mime)) {
      return mime;
    }
  }
  return 'video/webm';
}

/**
 * Renders a deterministic seed-stepped animation loop to WebM via MediaRecorder.
 */
export async function exportAnimatedWebm({
  masterSource,
  layers,
  masksByLayerId,
  width,
  height,
  frames = 24,
  fps = 12,
  filename,
  onProgress,
}: ExportWebmOptions): Promise<void> {
  const mimeType = pickWebmMimeType();

  const stage = document.createElement('canvas');
  stage.width = width;
  stage.height = height;
  const stageCtx = stage.getContext('2d');
  if (!stageCtx) {
    throw new Error('Failed to create 2D canvas context for WebM export.');
  }

  const offscreen = new OffscreenCanvas(width, height);
  const stream = stage.captureStream(fps);
  const chunks: BlobPart[] = [];

  const recorder = new MediaRecorder(stream, {
    mimeType,
    videoBitsPerSecond: 6_000_000,
  });

  const stopped = new Promise<Blob>((resolve, reject) => {
    recorder.ondataavailable = (ev) => {
      if (ev.data && ev.data.size > 0) {
        chunks.push(ev.data);
      }
    };
    recorder.onerror = () => reject(new Error('MediaRecorder failed during WebM capture.'));
    recorder.onstop = () => {
      resolve(new Blob(chunks, { type: mimeType }));
    };
  });

  recorder.start();
  const frameDelayMs = Math.max(16, Math.round(1000 / fps));

  for (let f = 0; f < frames; f++) {
    const steppedLayers = layers.map((l) => ({
      ...l,
      seed: l.seed + f * 7,
    }));

    await renderLayerStack({
      source: masterSource,
      layers: steppedLayers,
      masksByLayerId,
      out: offscreen,
    });

    stageCtx.clearRect(0, 0, width, height);
    stageCtx.drawImage(offscreen, 0, 0, width, height);
    onProgress?.(f + 1, frames);

    await new Promise((r) => setTimeout(r, frameDelayMs));
  }

  recorder.stop();
  const blob = await stopped;

  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  const firstSeed = layers[0]?.seed ?? 4091;
  link.download = filename ?? `STYLUSH-${firstSeed}-loop.webm`;
  link.href = url;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
