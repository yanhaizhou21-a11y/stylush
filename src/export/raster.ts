import type { BrandKit } from '../core/brandKit';
import {
  type OverlayCopyState,
  type OverlayTemplateId,
  type OverlayTemplateSettings,
  renderOverlayTemplate,
} from '../core/overlayTemplates';
import { renderLayerStack } from '../core/renderer';
import type { Layer, Mask } from '../core/types';

export type RasterExportFormat = 'png' | 'jpeg' | 'webp' | 'avif' | 'pdf';

export interface ExportRasterOptions {
  source: ImageBitmap;
  layers: ReadonlyArray<Layer>;
  masksByLayerId: Readonly<Record<string, Mask | null>>;
  baseWidth: number;
  baseHeight: number;
  scale: 1 | 2 | 4;
  format: RasterExportFormat;
  /** Quality in [0.1, 1] for lossy formats (jpeg, webp, avif, pdf). */
  quality?: number;
  filename?: string;
  overlay?: {
    templateId: OverlayTemplateId;
    copy: OverlayCopyState;
    brandKit: BrandKit;
    settings?: OverlayTemplateSettings;
  } | null;
}

const MIME_BY_FORMAT: Record<Exclude<RasterExportFormat, 'pdf'>, string> = {
  png: 'image/png',
  jpeg: 'image/jpeg',
  webp: 'image/webp',
  avif: 'image/avif',
};

/**
 * Builds a minimal, valid single-page PDF 1.4 document embedding a JPEG image stream
 * at exact pixel-to-point dimensions so designers can open it in Illustrator/Affinity/Acrobat.
 */
export function buildImagePdfBytes(
  jpegBytes: Uint8Array,
  width: number,
  height: number,
): Uint8Array {
  const safeW = Math.max(1, Math.round(width));
  const safeH = Math.max(1, Math.round(height));
  const encoder = new TextEncoder();

  const contentStream = `q\n${safeW} 0 0 ${safeH} 0 0 cm\n/Im0 Do\nQ\n`;
  const contentBytes = encoder.encode(contentStream);

  const chunks: Uint8Array[] = [];
  const offsets: number[] = [0];
  let byteLength = 0;

  const pushStr = (s: string) => {
    const b = encoder.encode(s);
    chunks.push(b);
    byteLength += b.length;
  };
  const pushBytes = (b: Uint8Array) => {
    chunks.push(b);
    byteLength += b.length;
  };

  pushStr('%PDF-1.4\n%\xFF\xFF\xFF\xFF\n');

  offsets.push(byteLength);
  pushStr('1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n');

  offsets.push(byteLength);
  pushStr('2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n');

  offsets.push(byteLength);
  pushStr(
    `3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${safeW} ${safeH}] /Resources << /XObject << /Im0 4 0 R >> >> /Contents 5 0 R >>\nendobj\n`,
  );

  offsets.push(byteLength);
  pushStr(
    `4 0 obj\n<< /Type /XObject /Subtype /Image /Width ${safeW} /Height ${safeH} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${jpegBytes.length} >>\nstream\n`,
  );
  pushBytes(jpegBytes);
  pushStr('\nendstream\nendobj\n');

  offsets.push(byteLength);
  pushStr(
    `5 0 obj\n<< /Length ${contentBytes.length} >>\nstream\n`,
  );
  pushBytes(contentBytes);
  pushStr('endstream\nendobj\n');

  const xrefOffset = byteLength;
  pushStr(`xref\n0 ${offsets.length}\n`);
  pushStr('0000000000 65535 f \n');
  for (let i = 1; i < offsets.length; i += 1) {
    pushStr(`${String(offsets[i]).padStart(10, '0')} 00000 n \n`);
  }
  pushStr(
    `trailer\n<< /Size ${offsets.length} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF\n`,
  );

  const out = new Uint8Array(byteLength);
  let cursor = 0;
  for (const chunk of chunks) {
    out.set(chunk, cursor);
    cursor += chunk.length;
  }
  return out;
}

export async function exportRasterBlob(opts: ExportRasterOptions): Promise<{
  blob: Blob;
  actualFormat: RasterExportFormat;
}> {
  const safeW = Math.max(1, Math.round(opts.baseWidth * opts.scale));
  const safeH = Math.max(1, Math.round(opts.baseHeight * opts.scale));
  const quality = Math.min(1, Math.max(0.1, opts.quality ?? 0.92));

  const canvas = new OffscreenCanvas(safeW, safeH);
  await renderLayerStack({
    source: opts.source,
    layers: opts.layers,
    masksByLayerId: opts.masksByLayerId,
    out: canvas,
  });

  if (opts.overlay && opts.overlay.templateId !== 'off') {
    const artSnap = new OffscreenCanvas(safeW, safeH);
    const snapCtx = artSnap.getContext('2d');
    const outCtx = canvas.getContext('2d');
    if (snapCtx && outCtx) {
      snapCtx.drawImage(canvas, 0, 0);
      renderOverlayTemplate(outCtx, safeW, safeH, {
        templateId: opts.overlay.templateId,
        copy: opts.overlay.copy,
        brandKit: opts.overlay.brandKit,
        artwork: artSnap,
        settings: opts.overlay.settings,
      });
    }
  }

  if (opts.format === 'pdf') {
    const jpegBlob = await canvas.convertToBlob({ type: 'image/jpeg', quality });
    const jpegBytes = new Uint8Array(await jpegBlob.arrayBuffer());
    const pdfBytes = buildImagePdfBytes(jpegBytes, safeW, safeH);
    const pdfBuffer = pdfBytes.buffer.slice(
      pdfBytes.byteOffset,
      pdfBytes.byteOffset + pdfBytes.byteLength,
    ) as ArrayBuffer;
    return {
      blob: new Blob([pdfBuffer], { type: 'application/pdf' }),
      actualFormat: 'pdf',
    };
  }

  const targetMime = MIME_BY_FORMAT[opts.format];
  const blob = await canvas.convertToBlob({
    type: targetMime,
    quality: opts.format === 'png' ? undefined : quality,
  });

  // Browsers without AVIF encode support silently fall back to image/png.
  const actualFormat: RasterExportFormat =
    opts.format === 'avif' && blob.type !== 'image/avif' ? 'png' : opts.format;

  return { blob, actualFormat };
}

export async function downloadRasterImage(
  opts: ExportRasterOptions,
): Promise<{ actualFormat: RasterExportFormat }> {
  const { blob, actualFormat } = await exportRasterBlob(opts);
  const ext = actualFormat === 'jpeg' ? 'jpg' : actualFormat;
  const firstSeed = opts.layers[0]?.seed ?? 4091;
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.download = opts.filename ?? `STYLUSH-${firstSeed}-${opts.scale}x.${ext}`;
  link.href = url;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
  return { actualFormat };
}
