import { normalizeWorkingBitmap, resolveCanvasSize } from '../core/layerStack';
import { renderLayerStack } from '../core/renderer';
import type { Layer } from '../core/types';

export interface BatchPresetExportOptions {
  files: FileList | ReadonlyArray<File>;
  layers: ReadonlyArray<Layer>;
  scale?: 1 | 2;
  onProgress?: (done: number, total: number) => void;
}

export interface BatchPresetResult {
  succeeded: number;
  failed: number;
}

function triggerBlobDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.download = filename;
  link.href = url;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

/**
 * Applies the current layer stack preset non-destructively across multiple image files
 * and downloads each rendered PNG without mutating the active studio image.
 */
export async function runBatchPresetExport({
  files,
  layers,
  scale = 1,
  onProgress,
}: BatchPresetExportOptions): Promise<BatchPresetResult> {
  const list = Array.from(files).filter((f) => f.type.startsWith('image/'));
  let succeeded = 0;
  let failed = 0;

  for (let i = 0; i < list.length; i++) {
    const file = list[i];
    let rawBitmap: ImageBitmap | null = null;
    let working: ImageBitmap | null = null;

    try {
      rawBitmap = await createImageBitmap(file);
      working = await normalizeWorkingBitmap(rawBitmap, 1600 * scale);
      const { width, height } = resolveCanvasSize(working.width, working.height, layers);
      const out = new OffscreenCanvas(width, height);

      await renderLayerStack({
        source: working,
        layers,
        masksByLayerId: {},
        out,
      });

      const blob = await out.convertToBlob({ type: 'image/png' });
      const baseName = file.name.replace(/\.[^.]+$/, '') || `image-${i + 1}`;
      triggerBlobDownload(blob, `STYLUSH-batch-${baseName}.png`);
      succeeded += 1;
    } catch {
      failed += 1;
    } finally {
      rawBitmap?.close();
      working?.close();
      onProgress?.(i + 1, list.length);
    }
  }

  return { succeeded, failed };
}
