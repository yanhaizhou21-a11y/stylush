import * as Comlink from 'comlink';
import {
  runCutoutScan,
  runSubdivisionScan,
  samplePerimeterBgColor,
} from '../core/scannerAlgorithms';
import { runStructureScan } from '../core/structureField';
import type { CutoutBox, Mask, RgbColor } from '../core/types';

export interface SubdivisionScanRequest {
  sourceId: number;
  seed: number;
  splitMode: 'bsp' | 'quad';
  maxDepth: number;
  sensitivity: number;
  minCellSize: number;
  isolateBg: boolean;
  bgThreshold: number;
}

export interface CutoutScanRequest {
  sourceId: number;
  seed: number;
  slotCount: number;
  posterWidth: number;
  posterHeight: number;
  splitRatio: number;
  saliencyBias: number;
  cutoutSize: number;
  aspectVariance: number;
  minPadding: number;
  manualCutouts: ReadonlyArray<CutoutBox>;
}

export interface StructureScanRequest {
  sourceId: number;
  seed: number;
  sigma: number;
  lobeCount: number;
}

export interface ScanWorkerApi {
  setSource(
    sourceId: number,
    bitmap: ImageBitmap,
  ): { width: number; height: number; bgSampleColor: RgbColor };
  scanSubdivision(req: SubdivisionScanRequest): Mask;
  scanCutouts(req: CutoutScanRequest): Mask;
  scanStructure(req: StructureScanRequest): Mask;
  dispose(): void;
}

interface CachedSource {
  sourceId: number;
  width: number;
  height: number;
  data: Uint8ClampedArray;
  bgSampleColor: RgbColor;
}

let cachedSource: CachedSource | null = null;

const api: ScanWorkerApi = {
  setSource(sourceId, bitmap) {
    const width = bitmap.width;
    const height = bitmap.height;
    const canvas = new OffscreenCanvas(width, height);
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    if (!ctx) {
      bitmap.close();
      throw new Error('Failed to acquire 2D context in scan worker');
    }

    ctx.drawImage(bitmap, 0, 0);
    bitmap.close();

    const imageData = ctx.getImageData(0, 0, width, height);
    const bgSampleColor = samplePerimeterBgColor(imageData.data, width, height);

    cachedSource = {
      sourceId,
      width,
      height,
      data: imageData.data,
      bgSampleColor,
    };

    return { width, height, bgSampleColor };
  },

  scanSubdivision(req) {
    if (!cachedSource || cachedSource.sourceId !== req.sourceId) {
      throw new Error(`Scan source ${req.sourceId} not loaded in worker`);
    }
    return runSubdivisionScan(
      cachedSource.data,
      cachedSource.width,
      cachedSource.height,
      cachedSource.bgSampleColor,
      req,
    );
  },

  scanCutouts(req) {
    if (!cachedSource || cachedSource.sourceId !== req.sourceId) {
      throw new Error(`Scan source ${req.sourceId} not loaded in worker`);
    }
    return runCutoutScan(
      cachedSource.data,
      cachedSource.width,
      cachedSource.height,
      req,
    );
  },

  scanStructure(req) {
    if (!cachedSource || cachedSource.sourceId !== req.sourceId) {
      throw new Error(`Scan source ${req.sourceId} not loaded in worker`);
    }
    const mask = runStructureScan(
      cachedSource.data,
      cachedSource.width,
      cachedSource.height,
      cachedSource.bgSampleColor,
      {
        seed: req.seed,
        sigma: req.sigma,
        lobeCount: req.lobeCount,
      },
    );
    const sf = mask.structureField;
    if (sf) {
      return Comlink.transfer(mask, [
        sf.tangentX.buffer,
        sf.tangentY.buffer,
        sf.coherence.buffer,
        sf.luminance.buffer,
        sf.ridgeEnergy.buffer,
      ]);
    }
    return mask;
  },

  dispose() {
    cachedSource = null;
  },
};

Comlink.expose(api);
