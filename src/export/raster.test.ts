import { describe, expect, it } from 'vitest';
import { buildImagePdfBytes } from './raster';

describe('buildImagePdfBytes', () => {
  it('produces a valid single-page PDF 1.4 header, XObject stream, and EOF', () => {
    const fakeJpeg = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10]);
    const pdf = buildImagePdfBytes(fakeJpeg, 1200, 1600);
    const text = new TextDecoder('latin1').decode(pdf);

    expect(text.startsWith('%PDF-1.4')).toBe(true);
    expect(text).toContain('/MediaBox [0 0 1200 1600]');
    expect(text).toContain('/Subtype /Image /Width 1200 /Height 1600');
    expect(text).toContain('/Filter /DCTDecode /Length 6');
    expect(text.trimEnd().endsWith('%%EOF')).toBe(true);
  });
});
