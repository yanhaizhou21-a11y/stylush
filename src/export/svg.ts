import type { Layer, Mask } from '../core/types';

export interface ExportSvgOptions {
  layers: ReadonlyArray<Layer>;
  masksByLayerId: Readonly<Record<string, Mask | null>>;
  width: number;
  height: number;
}

/**
 * Phase 3/4 backlog stub: vector SVG export for contour, line-scan, and type layers.
 */
export async function exportSvg(_opts: ExportSvgOptions): Promise<Blob> {
  throw new Error('SVG export is scheduled for Phase 3/4 (see docs/ROADMAP.md).');
}
