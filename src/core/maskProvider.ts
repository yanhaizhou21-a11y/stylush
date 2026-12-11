import * as Comlink from 'comlink';
import type {
  CutoutScanRequest,
  ScanWorkerApi,
  StructureScanRequest,
  SubdivisionScanRequest,
} from '../workers/scan.worker';
import type { Mask, RgbColor } from './types';

export class MaskProvider {
  private worker: Worker;
  private remote: Comlink.Remote<ScanWorkerApi>;
  private latestSeqByKey = new Map<string, number>();
  private uploadedSourceId: number | null = null;

  constructor() {
    this.worker = new Worker(new URL('../workers/scan.worker.ts', import.meta.url), {
      type: 'module',
    });
    this.remote = Comlink.wrap<ScanWorkerApi>(this.worker);
  }

  async ensureSource(
    sourceId: number,
    bitmap: ImageBitmap,
  ): Promise<{ width: number; height: number; bgSampleColor: RgbColor } | null> {
    if (this.uploadedSourceId === sourceId) {
      return null;
    }
    const clone = await createImageBitmap(bitmap);
    const meta = await this.remote.setSource(sourceId, Comlink.transfer(clone, [clone]));
    this.uploadedSourceId = sourceId;
    return meta;
  }

  async scanSubdivision(
    key: string,
    req: SubdivisionScanRequest,
  ): Promise<Mask | null> {
    const seq = (this.latestSeqByKey.get(key) ?? 0) + 1;
    this.latestSeqByKey.set(key, seq);

    const mask = await this.remote.scanSubdivision(req);
    if (this.latestSeqByKey.get(key) !== seq) {
      return null;
    }
    return mask;
  }

  async scanCutouts(
    key: string,
    req: CutoutScanRequest,
  ): Promise<Mask | null> {
    const seq = (this.latestSeqByKey.get(key) ?? 0) + 1;
    this.latestSeqByKey.set(key, seq);

    const mask = await this.remote.scanCutouts(req);
    if (this.latestSeqByKey.get(key) !== seq) {
      return null;
    }
    return mask;
  }

  async scanStructure(
    key: string,
    req: StructureScanRequest,
  ): Promise<Mask | null> {
    const seq = (this.latestSeqByKey.get(key) ?? 0) + 1;
    this.latestSeqByKey.set(key, seq);

    const mask = await this.remote.scanStructure(req);
    if (this.latestSeqByKey.get(key) !== seq) {
      return null;
    }
    return mask;
  }

  dispose(): void {
    this.latestSeqByKey.clear();
    this.uploadedSourceId = null;
    void this.remote.dispose();
    this.worker.terminate();
  }
}
