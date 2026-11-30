import * as Comlink from 'comlink';
import type { Layer, Mask } from '../core/types';
import type { ExportWorkerApi } from './exportTypes';

let exportWorker: Worker | null = null;
let exportRemote: Comlink.Remote<ExportWorkerApi> | null = null;

function getExportWorker(): Comlink.Remote<ExportWorkerApi> {
  if (!exportWorker || !exportRemote) {
    exportWorker = new Worker(
      new URL('../workers/export.worker.ts', import.meta.url),
      { type: 'module' },
    );
    exportRemote = Comlink.wrap<ExportWorkerApi>(exportWorker);
  }
  return exportRemote;
}

export interface ExportPngOptions {
  masterSource: ImageBitmap;
  layers: ReadonlyArray<Layer>;
  masksByLayerId: Readonly<Record<string, Mask | null>>;
  baseWidth: number;
  baseHeight: number;
  scale: 1 | 2 | 4;
  filename?: string;
}

/**
 * Exports the non-destructive layer stack as a PNG via export.worker.ts
 * without blocking the main thread or mutating masterSource.
 */
export async function exportCanvasPng({
  masterSource,
  layers,
  masksByLayerId,
  baseWidth,
  baseHeight,
  scale,
  filename,
}: ExportPngOptions): Promise<void> {
  const remote = getExportWorker();
  const clone = await createImageBitmap(masterSource);

  const blob = await remote.exportPng(
    Comlink.transfer(
      {
        source: clone,
        layers,
        masksByLayerId,
        baseWidth,
        baseHeight,
        scale,
      },
      [clone],
    ),
  );

  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  const firstSeed = layers[0]?.seed ?? 4091;
  link.download = filename ?? `STYLUSH-${firstSeed}-${scale}x.png`;
  link.href = url;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
