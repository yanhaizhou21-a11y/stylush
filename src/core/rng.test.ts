import { describe, expect, it } from 'vitest';
import { createRNG } from './rng';

function referenceMulberry32First3(seed: number): [number, number, number] {
  let a = seed >>> 0;
  const next = () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  return [next(), next(), next()];
}

describe('createRNG (Mulberry32)', () => {
  it('is deterministic for the same seed across independent runs', () => {
    const r1 = createRNG(4091);
    const r2 = createRNG(4091);

    const seq1 = Array.from({ length: 50 }, () => r1());
    const seq2 = Array.from({ length: 50 }, () => r2());

    expect(seq1).toEqual(seq2);
  });

  it('produces distinct sequences for different seeds', () => {
    const r1 = createRNG(4091);
    const r2 = createRNG(4092);

    const seq1 = Array.from({ length: 10 }, () => r1());
    const seq2 = Array.from({ length: 10 }, () => r2());

    expect(seq1).not.toEqual(seq2);
  });

  it('yields values strictly within [0, 1) over 1000 samples', () => {
    const rng = createRNG(402819);
    for (let i = 0; i < 1000; i++) {
      const v = rng();
      expect(v).toBeGreaterThanOrEqual(0);
      expect(v).toBeLessThan(1);
    }
  });

  it('matches reference Mulberry32 golden sequences for 4091 and 402819', () => {
    for (const seed of [4091, 402819]) {
      const rng = createRNG(seed);
      const actual: [number, number, number] = [rng(), rng(), rng()];
      expect(actual).toEqual(referenceMulberry32First3(seed));
    }
  });
});
