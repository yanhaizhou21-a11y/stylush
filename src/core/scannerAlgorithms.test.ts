import { describe, expect, it } from 'vitest';
import {
  runCutoutScan,
  runSubdivisionScan,
  samplePerimeterBgColor,
} from './scannerAlgorithms';

function createSyntheticBuffer(w: number, h: number): Uint8ClampedArray {
  const data = new Uint8ClampedArray(w * h * 4);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const idx = (y * w + x) * 4;
      // Uniform light perimeter, high-contrast colorful subject in center
      const inCenter =
        x > w * 0.25 && x < w * 0.75 && y > h * 0.25 && y < h * 0.75;
      if (inCenter) {
        data[idx] = (x * 13) % 255;
        data[idx + 1] = (y * 17) % 255;
        data[idx + 2] = ((x + y) * 7) % 255;
        data[idx + 3] = 255;
      } else {
        data[idx] = 230;
        data[idx + 1] = 230;
        data[idx + 2] = 230;
        data[idx + 3] = 255;
      }
    }
  }
  return data;
}

describe('scannerAlgorithms', () => {
  const W = 240;
  const H = 320;
  const buf = createSyntheticBuffer(W, H);

  it('samplePerimeterBgColor detects uniform border tone', () => {
    const bg = samplePerimeterBgColor(buf, W, H);
    expect(bg.r).toBeCloseTo(230, 1);
    expect(bg.g).toBeCloseTo(230, 1);
    expect(bg.b).toBeCloseTo(230, 1);
  });

  it('runSubdivisionScan produces deterministic Mask with cells for bsp and quad', () => {
    const bg = samplePerimeterBgColor(buf, W, H);
    const bsp1 = runSubdivisionScan(buf, W, H, bg, {
      seed: 4091,
      splitMode: 'bsp',
      maxDepth: 5,
      sensitivity: 68,
      minCellSize: 24,
      isolateBg: true,
      bgThreshold: 34,
    });
    const bsp2 = runSubdivisionScan(buf, W, H, bg, {
      seed: 4091,
      splitMode: 'bsp',
      maxDepth: 5,
      sensitivity: 68,
      minCellSize: 24,
      isolateBg: true,
      bgThreshold: 34,
    });

    expect(bsp1.algorithm).toBe('subdivision');
    expect(bsp1.cells.length).toBeGreaterThan(4);
    expect(bsp1.cells).toEqual(bsp2.cells);
    expect(bsp1.cells.some((c) => c.isBackground)).toBe(true);
    expect(bsp1.cells.some((c) => !c.isBackground)).toBe(true);

    const quad = runSubdivisionScan(buf, W, H, bg, {
      seed: 4091,
      splitMode: 'quad',
      maxDepth: 5,
      sensitivity: 68,
      minCellSize: 24,
      isolateBg: false,
      bgThreshold: 34,
    });
    expect(quad.cells.length).toBeGreaterThan(4);
    expect(quad.cells.every((c) => !c.isBackground)).toBe(true);
  });

  it('runCutoutScan produces deterministic cutouts within bottom half and preserves manual cutouts', () => {
    const mask1 = runCutoutScan(buf, W, H, {
      seed: 402819,
      slotCount: 6,
      posterWidth: 900,
      posterHeight: 1200,
      splitRatio: 0.5,
      saliencyBias: 0.85,
      cutoutSize: 1.0,
      aspectVariance: 0.68,
      minPadding: 18,
      manualCutouts: [],
    });

    const mask2 = runCutoutScan(buf, W, H, {
      seed: 402819,
      slotCount: 6,
      posterWidth: 900,
      posterHeight: 1200,
      splitRatio: 0.5,
      saliencyBias: 0.85,
      cutoutSize: 1.0,
      aspectVariance: 0.68,
      minPadding: 18,
      manualCutouts: [],
    });

    expect(mask1.algorithm).toBe('cutout');
    expect(mask1.cutouts).toHaveLength(6);
    expect(mask1.cutouts).toEqual(mask2.cutouts);
    expect(mask1.coverTransform).not.toBeNull();

    for (const c of mask1.cutouts) {
      expect(c.rx).toBeGreaterThanOrEqual(0);
      expect(c.ry).toBeGreaterThanOrEqual(600);
      expect(c.rx + c.rw).toBeLessThanOrEqual(900);
      expect(c.ry + c.rh).toBeLessThanOrEqual(1200);
    }

    const manualBox = { ...mask1.cutouts[0], rx: 40, ry: 640, manual: true };
    const withManual = runCutoutScan(buf, W, H, {
      seed: 402819,
      slotCount: 6,
      posterWidth: 900,
      posterHeight: 1200,
      splitRatio: 0.5,
      saliencyBias: 0.85,
      cutoutSize: 1.0,
      aspectVariance: 0.68,
      minPadding: 18,
      manualCutouts: [manualBox],
    });
    expect(withManual.cutouts[0].manual).toBe(true);
    expect(withManual.cutouts[0].rx).toBe(40);
    expect(withManual.cutouts[0].ry).toBe(640);
  });
});
