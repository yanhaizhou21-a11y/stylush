import type { Layer, Mask } from '../core/types';

export interface ExportPsdOptions {
  masterSource: ImageBitmap;
  layers: ReadonlyArray<Layer>;
  masksByLayerId: Readonly<Record<string, Mask | null>>;
  width: number;
  height: number;
}

/**
 * Phase 5 backlog stub: layered PSD export via ag-psd (subject, effect, text, bg).
 */
export async function exportLayeredPsd(_opts: ExportPsdOptions): Promise<Blob> {
  throw new Error('Layered PSD export is scheduled for Phase 5 (see docs/ROADMAP.md).');
}
