import { readPsd } from 'ag-psd';
import { describe, expect, it } from 'vitest';
import { composePsdDocument } from './psd';

describe('layered PSD export', () => {
  it('writes a valid 8BPS PSD binary preserving layers, opacity, and blend modes', () => {
    const width = 4;
    const height = 4;
    const makePixels = (r: number, g: number, b: number, a: number): ImageData => {
      const data = new Uint8ClampedArray(width * height * 4);
      for (let i = 0; i < data.length; i += 4) {
        data[i] = r;
        data[i + 1] = g;
        data[i + 2] = b;
        data[i + 3] = a;
      }
      return { width, height, data, colorSpace: 'srgb' } as ImageData;
    };

    const buffer = composePsdDocument(width, height, [
      {
        name: 'Original Source',
        imageData: makePixels(20, 20, 24, 255),
        opacity: 1,
        hidden: false,
        blendMode: 'normal',
      },
      {
        name: 'Swiss Grid',
        imageData: makePixels(239, 68, 68, 255),
        opacity: 0.8,
        hidden: false,
        blendMode: 'multiply',
      },
    ]);

    const bytes = new Uint8Array(buffer);
    // PSD signature: '8BPS'
    expect(bytes[0]).toBe(0x38);
    expect(bytes[1]).toBe(0x42);
    expect(bytes[2]).toBe(0x50);
    expect(bytes[3]).toBe(0x53);

    const parsed = readPsd(buffer, { skipLayerImageData: true, skipCompositeImageData: true });
    expect(parsed.width).toBe(width);
    expect(parsed.height).toBe(height);
    expect(parsed.children?.map((c) => c.name)).toEqual([
      'Original Source',
      'Swiss Grid',
    ]);
    expect(parsed.children?.[1]?.blendMode).toBe('multiply');
    expect(parsed.children?.[1]?.opacity).toBeCloseTo(0.8, 1);
  });
});
