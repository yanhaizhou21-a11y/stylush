import * as Comlink from 'comlink';
import type { BrandKit } from '../core/brandKit';
import {
  type OverlayCopyState,
  type OverlayTemplateId,
  type OverlayTemplateSettings,
  renderOverlayTemplate,
} from '../core/overlayTemplates';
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

export interface ExportOverlayConfig {
  templateId: OverlayTemplateId;
  copy: OverlayCopyState;
  brandKit: BrandKit;
  settings?: OverlayTemplateSettings;
}

export interface ExportPngOptions {
  masterSource: ImageBitmap;
  layers: ReadonlyArray<Layer>;
  masksByLayerId: Readonly<Record<string, Mask | null>>;
  baseWidth: number;
  baseHeight: number;
  scale: 1 | 2 | 4;
  filename?: string;
  overlay?: ExportOverlayConfig | null;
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
  overlay,
}: ExportPngOptions): Promise<void> {
  const remote = getExportWorker();
  const clone = await createImageBitmap(masterSource);

  let blob = await remote.exportPng(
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

  if (overlay && overlay.templateId !== 'off') {
    const artBitmap = await createImageBitmap(blob);
    try {
      const comp = new OffscreenCanvas(artBitmap.width, artBitmap.height);
      const cCtx = comp.getContext('2d');
      if (cCtx) {
        cCtx.drawImage(artBitmap, 0, 0);
        renderOverlayTemplate(cCtx, artBitmap.width, artBitmap.height, {
          templateId: overlay.templateId,
          copy: overlay.copy,
          brandKit: overlay.brandKit,
          artwork: artBitmap,
          settings: overlay.settings,
        });
        blob = await comp.convertToBlob({ type: 'image/png' });
      }
    } finally {
      artBitmap.close();
    }
  }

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
