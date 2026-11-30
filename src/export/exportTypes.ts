import type { Layer, Mask } from '../core/types';

export interface ExportPngRequest {
  source: ImageBitmap;
  layers: ReadonlyArray<Layer>;
  masksByLayerId: Readonly<Record<string, Mask | null>>;
  baseWidth: number;
  baseHeight: number;
  scale: 1 | 2 | 4;
}

export interface ExportWorkerApi {
  exportPng(req: ExportPngRequest): Promise<Blob>;
}
