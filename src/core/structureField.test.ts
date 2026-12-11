import { describe, expect, it } from 'vitest';
import {
  computeStructureTensorField,
  detectBlankOrUniformSource,
  extractSaliencyLobeSeeds,
  runStructureScan,
} from './structureField';

describe('structureField', () => {
  it('detects solid blank sources as uniform and textured photos as non-uniform', () => {
    const w = 32;
    const h = 32;
    const blank = new Uint8ClampedArray(w * h * 4);
    for (let i = 0; i < w * h; i++) {
      blank[i * 4] = 240;
      blank[i * 4 + 1] = 240;
      blank[i * 4 + 2] = 235;
      blank[i * 4 + 3] = 255;
    }
    expect(detectBlankOrUniformSource(blank, w, h)).toBe(true);

    const striped = new Uint8ClampedArray(blank);
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const val = y < h / 2 ? 20 : 230;
        const i = (y * w + x) * 4;
        striped[i] = val;
        striped[i + 1] = val;
        striped[i + 2] = val;
      }
    }
    expect(detectBlankOrUniformSource(striped, w, h)).toBe(false);
  });

  it('computes tangent vectors parallel to horizontal and vertical edges', () => {
    const w = 48;
    const h = 48;
    const horiz = new Uint8ClampedArray(w * h * 4);
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const v = y < 24 ? 20 : 235;
        const i = (y * w + x) * 4;
        horiz[i] = v;
        horiz[i + 1] = v;
        horiz[i + 2] = v;
        horiz[i + 3] = 255;
      }
    }

    const field = computeStructureTensorField(horiz, w, h, 2);
    const midIdx = 24 * field.width + 24;
    expect(Math.abs(field.tangentX[midIdx])).toBeGreaterThan(0.95);
    expect(Math.abs(field.tangentY[midIdx])).toBeLessThan(0.2);
    expect(field.coherence[midIdx]).toBeGreaterThan(0.8);
    expect(field.ridgeEnergy[midIdx]).toBeGreaterThan(0.7);
  });

  it('generates deterministic lobe seeds and structure mask', () => {
    const w = 40;
    const h = 40;
    const rgba = new Uint8ClampedArray(w * h * 4).fill(255);
    const a = extractSaliencyLobeSeeds(rgba, w, h, { r: 255, g: 255, b: 255 }, 12, 4091, true);
    const b = extractSaliencyLobeSeeds(rgba, w, h, { r: 255, g: 255, b: 255 }, 12, 4091, true);
    expect(a).toHaveLength(12);
    expect(a).toEqual(b);

    const mask = runStructureScan(rgba, w, h, { r: 255, g: 255, b: 255 }, {
      seed: 4091,
      sigma: 3,
      lobeCount: 10,
    });
    expect(mask.algorithm).toBe('structure');
    expect(mask.isUniformSource).toBe(true);
    expect(mask.lobeSeeds).toHaveLength(10);
    expect(mask.structureField?.width).toBe(40);
  });
});
