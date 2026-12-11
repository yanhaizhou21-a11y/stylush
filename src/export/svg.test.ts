import { describe, expect, it } from 'vitest';
import { buildLayeredSvgDocument } from './svg';

describe('buildLayeredSvgDocument', () => {
  it('emits named <g> groups for source and each layer with blend mode and visibility', () => {
    const svg = buildLayeredSvgDocument({
      width: 800,
      height: 1000,
      originalPngDataUrl: 'data:image/png;base64,AAA=',
      layers: [
        {
          id: 'l1',
          name: 'Halftone Grid',
          blendMode: 'multiply',
          opacity: 0.75,
          visible: true,
          pngDataUrl: 'data:image/png;base64,BBB=',
        },
        {
          id: 'l2',
          name: 'Hidden Grain',
          blendMode: 'normal',
          opacity: 1,
          visible: false,
          pngDataUrl: 'data:image/png;base64,CCC=',
        },
      ],
    });

    expect(svg).toContain('viewBox="0 0 800 1000"');
    expect(svg).toContain('<g id="source-original" data-name="Original">');
    expect(svg).toContain(
      '<g id="layer-l1" data-name="Halftone Grid" opacity="0.750" style="mix-blend-mode: multiply">',
    );
    expect(svg).toContain('<g id="layer-l2" data-name="Hidden Grain" display="none">');
  });
});
