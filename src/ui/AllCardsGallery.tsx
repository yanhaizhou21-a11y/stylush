import { useEffect, useRef } from 'react';
import {
  OVERLAY_TEMPLATE_CATALOG,
  type OverlayTemplateId,
  renderOverlayTemplate,
} from '../core/overlayTemplates';
import { useStudioStore } from '../state/studioStore';

interface AllCardsGalleryProps {
  artworkCanvas: HTMLCanvasElement | OffscreenCanvas | null;
}

function CardThumbnail({
  templateId,
  label,
  summary,
  active,
  artwork,
  onSelect,
}: {
  templateId: OverlayTemplateId;
  label: string;
  summary: string;
  active: boolean;
  artwork: HTMLCanvasElement | OffscreenCanvas | null;
  onSelect: () => void;
}) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const overlayCopy = useStudioStore((s) => s.overlayCopy);
  const overlaySettings = useStudioStore((s) => s.overlaySettings);
  const brandKit = useStudioStore((s) => s.brandKit);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !artwork) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const w = 360;
    const h = 480;
    if (canvas.width !== w) canvas.width = w;
    if (canvas.height !== h) canvas.height = h;

    ctx.clearRect(0, 0, w, h);
    ctx.drawImage(artwork, 0, 0, w, h);
    if (templateId !== 'off') {
      renderOverlayTemplate(ctx, w, h, {
        templateId,
        copy: overlayCopy,
        brandKit,
        artwork,
        settings: overlaySettings,
      });
    }
  }, [artwork, templateId, overlayCopy, overlaySettings, brandKit]);

  return (
    <button
      type="button"
      onClick={onSelect}
      className={`group text-left rounded-2xl border p-2.5 bg-[var(--bg-panel)] transition cursor-pointer ${
        active
          ? 'border-[var(--ink-primary)] ring-2 ring-[var(--accent)]'
          : 'border-[var(--border-hairline)] hover:border-[var(--border-strong)]'
      }`}
    >
      <div className="aspect-[3/4] w-full overflow-hidden rounded-xl bg-[var(--stage-bg)] border border-[var(--border-hairline)]">
        <canvas ref={canvasRef} className="w-full h-full object-cover" />
      </div>
      <div className="mt-2 px-0.5">
        <div className="font-mono text-xs font-semibold text-[var(--ink-primary)]">
          {label}
        </div>
        <div className="text-[11px] text-[var(--ink-muted)] truncate">
          {summary}
        </div>
      </div>
    </button>
  );
}

export function AllCardsGallery({ artworkCanvas }: AllCardsGalleryProps) {
  const activeOverlayId = useStudioStore((s) => s.activeOverlayId);
  const setActiveOverlayId = useStudioStore((s) => s.setActiveOverlayId);
  const setAllCardsOpen = useStudioStore((s) => s.setAllCardsOpen);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setAllCardsOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [setAllCardsOpen]);

  return (
    <div className="absolute inset-0 z-20 overflow-y-auto bg-[var(--stage-bg)] p-5 pb-20">
      <div className="max-w-5xl mx-auto space-y-4">
        <div className="flex items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-lg font-semibold text-[var(--ink-primary)]">
              All Overlay Cards
            </h2>
            <p className="text-xs text-[var(--ink-muted)]">
              Select any brand sheet or editorial frame to preview and export with your artwork.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setAllCardsOpen(false)}
            className="px-3 py-1.5 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-panel)] font-mono text-xs text-[var(--ink-primary)] cursor-pointer"
          >
            Close (Esc)
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
          {OVERLAY_TEMPLATE_CATALOG.map((tpl) => (
            <CardThumbnail
              key={tpl.id}
              templateId={tpl.id}
              label={tpl.label}
              summary={tpl.summary}
              active={activeOverlayId === tpl.id}
              artwork={artworkCanvas}
              onSelect={() => setActiveOverlayId(tpl.id)}
            />
          ))}
        </div>
      </div>
    </div>
  );
}
