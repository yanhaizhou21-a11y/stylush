import { useEffect, useState } from 'react';
import type { RasterExportFormat } from '../export/raster';
import type { ExportScale } from './StudioView';

export type ExportAnyFormat = RasterExportFormat | 'svg' | 'psd' | 'webm';

interface ExportDialogProps {
  open: boolean;
  onClose: () => void;
  baseWidth: number;
  baseHeight: number;
  layerCount: number;
  onExportRaster: (
    format: RasterExportFormat,
    scale: ExportScale,
    quality: number,
  ) => Promise<void>;
  onExportPsd: () => Promise<void>;
  onExportSvg: () => Promise<void>;
  onExportWebm: () => Promise<void>;
}

const FORMAT_OPTIONS: ReadonlyArray<{
  id: ExportAnyFormat;
  label: string;
  badge: string;
  desc: string;
  supportsScale: boolean;
  supportsQuality: boolean;
}> = [
  {
    id: 'png',
    label: 'PNG',
    badge: 'LOSSLESS',
    desc: 'Flattened high-DPI PNG with crisp alpha transparency.',
    supportsScale: true,
    supportsQuality: false,
  },
  {
    id: 'jpeg',
    label: 'JPEG',
    badge: 'COMPACT',
    desc: 'Standard photograph export with adjustable compression.',
    supportsScale: true,
    supportsQuality: true,
  },
  {
    id: 'webp',
    label: 'WebP',
    badge: 'WEB',
    desc: 'Modern lightweight raster for web publishing.',
    supportsScale: true,
    supportsQuality: true,
  },
  {
    id: 'avif',
    label: 'AVIF',
    badge: 'HDR',
    desc: 'Next-gen compression (falls back to PNG if unsupported).',
    supportsScale: true,
    supportsQuality: true,
  },
  {
    id: 'pdf',
    label: 'PDF',
    badge: 'PRINT',
    desc: 'Single-page print-ready PDF at exact canvas dimensions.',
    supportsScale: true,
    supportsQuality: true,
  },
  {
    id: 'psd',
    label: 'PSD (Layered)',
    badge: 'PHOTOSHOP',
    desc: 'Original source + every effect layer, blend mode, and mask.',
    supportsScale: false,
    supportsQuality: false,
  },
  {
    id: 'svg',
    label: 'SVG (Layered)',
    badge: 'FIGMA / AI',
    desc: 'Editable <g> layer groups for Figma, Illustrator, or Inkscape.',
    supportsScale: false,
    supportsQuality: false,
  },
  {
    id: 'webm',
    label: 'WebM',
    badge: 'LOOP',
    desc: '24-frame animated WebM video loop.',
    supportsScale: false,
    supportsQuality: false,
  },
];

export function ExportDialog({
  open,
  onClose,
  baseWidth,
  baseHeight,
  layerCount,
  onExportRaster,
  onExportPsd,
  onExportSvg,
  onExportWebm,
}: ExportDialogProps) {
  const [format, setFormat] = useState<ExportAnyFormat>('png');
  const [scale, setScale] = useState<ExportScale>(2);
  const [quality, setQuality] = useState(92);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !busy) {
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, busy, onClose]);

  if (!open) return null;

  const activeSpec = FORMAT_OPTIONS.find((f) => f.id === format) ?? FORMAT_OPTIONS[0];
  const effectiveScale = activeSpec.supportsScale ? scale : 1;

  const handleConfirmExport = async () => {
    if (busy) return;
    setBusy(true);
    try {
      if (format === 'psd') {
        await onExportPsd();
      } else if (format === 'svg') {
        await onExportSvg();
      } else if (format === 'webm') {
        await onExportWebm();
      } else {
        await onExportRaster(format, scale, quality / 100);
      }
      onClose();
    } finally {
      setBusy(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="export-dialog-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-xs"
      onClick={(e) => {
        if (e.target === e.currentTarget && !busy) onClose();
      }}
    >
      <div className="w-full max-w-lg rounded-2xl border border-[var(--border-strong)] bg-[var(--bg-elevated)] text-[var(--ink-primary)] overflow-hidden">
        <div className="px-5 py-4 border-b border-[var(--border-hairline)] flex items-center justify-between gap-3">
          <div>
            <h2 id="export-dialog-title" className="font-display text-lg font-semibold">
              Export Artwork
            </h2>
            <p className="font-mono text-[11px] text-[var(--ink-muted)]">
              {baseWidth * effectiveScale}×{baseHeight * effectiveScale}px · {layerCount}{' '}
              {layerCount === 1 ? 'layer' : 'layers'}
            </p>
          </div>
          <button
            type="button"
            disabled={busy}
            onClick={onClose}
            aria-label="Close export dialog"
            className="min-h-[36px] min-w-[36px] rounded-md border border-[var(--border-hairline)] font-mono text-xs text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] hover:border-[var(--border-strong)] cursor-pointer"
          >
            ✕
          </button>
        </div>

        <div className="p-5 space-y-5">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {FORMAT_OPTIONS.map((opt) => {
              const selected = opt.id === format;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setFormat(opt.id)}
                  className={`p-2.5 rounded-md border text-left transition-colors cursor-pointer ${
                    selected
                      ? 'bg-[var(--ink-primary)] text-[var(--bg-page)] border-[var(--ink-primary)]'
                      : 'bg-[var(--bg-surface)] text-[var(--ink-primary)] border-[var(--border-hairline)] hover:border-[var(--border-strong)]'
                  }`}
                >
                  <div className="font-mono text-xs font-semibold">{opt.label}</div>
                  <div
                    className={`font-mono text-[9px] uppercase tracking-wider mt-0.5 ${
                      selected ? 'opacity-75' : 'text-[var(--ink-muted)]'
                    }`}
                  >
                    {opt.badge}
                  </div>
                </button>
              );
            })}
          </div>

          <p className="text-xs text-[var(--ink-secondary)] leading-relaxed rounded-md border border-[var(--border-hairline)] bg-[var(--bg-panel)] px-3.5 py-2.5">
            {activeSpec.desc}
          </p>

          {activeSpec.supportsScale && (
            <div className="flex items-center justify-between gap-4">
              <span className="font-mono text-[11px] uppercase tracking-wider text-[var(--ink-muted)]">
                Resolution Scale
              </span>
              <div className="flex items-center gap-1.5">
                {([1, 2, 4] as const).map((s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => setScale(s)}
                    className={`min-h-[34px] px-3 rounded-md border font-mono text-xs cursor-pointer transition-colors ${
                      scale === s
                        ? 'bg-[var(--ink-primary)] text-[var(--bg-page)] border-[var(--ink-primary)] font-semibold'
                        : 'border-[var(--border-strong)] text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
                    }`}
                  >
                    {s}×
                  </button>
                ))}
              </div>
            </div>
          )}

          {activeSpec.supportsQuality && (
            <div className="space-y-1.5">
              <div className="flex items-center justify-between font-mono text-[11px]">
                <span className="uppercase tracking-wider text-[var(--ink-muted)]">
                  Compression Quality
                </span>
                <span>{quality}%</span>
              </div>
              <input
                type="range"
                min={50}
                max={100}
                value={quality}
                onChange={(e) => setQuality(Number(e.target.value))}
                aria-label="Compression quality"
                className="w-full accent-[var(--accent)] cursor-pointer"
              />
            </div>
          )}
        </div>

        <div className="px-5 py-4 border-t border-[var(--border-hairline)] bg-[var(--bg-panel)] flex items-center justify-end gap-2.5">
          <button
            type="button"
            disabled={busy}
            onClick={onClose}
            className="min-h-[40px] px-4 rounded-md border border-[var(--border-strong)] font-mono text-xs uppercase tracking-wider text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={() => void handleConfirmExport()}
            className="min-h-[40px] px-5 rounded-md bg-[var(--ink-primary)] text-[var(--bg-page)] font-mono text-xs font-semibold uppercase tracking-wider hover:opacity-90 disabled:opacity-50 cursor-pointer"
          >
            {busy ? 'Exporting…' : `Download ${activeSpec.label}`}
          </button>
        </div>
      </div>
    </div>
  );
}
