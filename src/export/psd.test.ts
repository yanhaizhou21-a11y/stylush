import { readPsd } from 'ag-psd';
import { describe, expect, it } from 'vitest';
import { buildCyanotypePsdLayers, composePsdDocument } from './psd';
import { buildSvgDocument } from './svg';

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

  it('exports structured 3-layer cyanotype PSD stack with Paper Margin, Cyanotype Emulsion mask, and Brush Border Mask', () => {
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

    const cyanotypeLayers = buildCyanotypePsdLayers({
      width,
      height,
      paperImageData: makePixels(244, 245, 240, 255),
      emulsionImageData: makePixels(10, 35, 66, 255),
      borderMaskImageData: makePixels(255, 255, 255, 255),
      opacity: 1,
      hidden: false,
      blendMode: 'normal',
    });

    const buffer = composePsdDocument(width, height, [
      {
        name: 'Original Source',
        imageData: makePixels(120, 120, 120, 255),
        opacity: 1,
        hidden: false,
        blendMode: 'normal',
      },
      ...cyanotypeLayers,
    ]);

    const parsed = readPsd(buffer, { skipLayerImageData: true, skipCompositeImageData: true });
    expect(parsed.children?.map((c) => c.name)).toEqual([
      'Original Source',
      'Paper Margin',
      'Cyanotype Emulsion',
      'Brush Border Mask',
    ]);
    expect(parsed.children?.[2]?.mask).toBeDefined();
    expect(parsed.children?.[3]?.hidden).toBe(true);
  });
});

describe('SVG export document builder', () => {
  it('wraps rasterized PNG data URI inside a valid aspect-ratio SVG', () => {
    const svg = buildSvgDocument(800, 1000, 'data:image/png;base64,AAAA');
    expect(svg).toContain('xmlns="http://www.w3.org/2000/svg"');
    expect(svg).toContain('viewBox="0 0 800 1000"');
    expect(svg).toContain('width="800" height="1000"');
    expect(svg).toContain('href="data:image/png;base64,AAAA"');
  });
});
