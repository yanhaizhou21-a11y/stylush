import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { resolveCanvasSize } from '../core/layerStack';
import { renderOverlayTemplate } from '../core/overlayTemplates';
import { renderLayerStack } from '../core/renderer';
import {
  ASPECT_MAP,
  applyManualOverrides,
  hitTestCutout,
  type InlineCutoutParams,
} from '../effects/inlineCutout';
import { useStudioStore } from '../state/studioStore';
import { OverlayDock } from './OverlayDock';
import { ScanOverlay } from './ScanOverlay';

const AllCardsGallery = lazy(() =>
  import('./AllCardsGallery').then((m) => ({ default: m.AllCardsGallery })),
);

interface CanvasStageProps {
  onUploadFile: (file: File) => void;
}

export function CanvasStage({ onUploadFile }: CanvasStageProps) {
  const displayCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const offscreenRef = useRef<OffscreenCanvas | null>(null);
  const dragCounterRef = useRef(0);
  const [isDragOver, setIsDragOver] = useState(false);
  const [splitCompare, setSplitCompare] = useState(false);
  const [splitPercent, setSplitPercent] = useState(50);
  const [galleryTick, setGalleryTick] = useState(0);

  const [dragState, setDragState] = useState<{
    active: boolean;
    cutoutIndex: number;
    offsetX: number;
    offsetY: number;
    hoverIndex: number;
  }>({
    active: false,
    cutoutIndex: -1,
    offsetX: 0,
    offsetY: 0,
    hoverIndex: -1,
  });

  const workingSource = useStudioStore((s) => s.workingSource);
  const sourceName = useStudioStore((s) => s.sourceName);
  const layers = useStudioStore((s) => s.layers);
  const selectedLayerId = useStudioStore((s) => s.selectedLayerId);
  const masksByLayerId = useStudioStore((s) => s.masksByLayerId);
  const showOriginal = useStudioStore((s) => s.showOriginal);
  const isScanning = useStudioStore((s) => s.isScanning);
  const scanAnimNonce = useStudioStore((s) => s.scanAnimNonce);
  const pastCount = useStudioStore((s) => s.past.length);
  const futureCount = useStudioStore((s) => s.future.length);
  const activeOverlayId = useStudioStore((s) => s.activeOverlayId);
  const overlayVisible = useStudioStore((s) => s.overlayVisible);
  const allCardsOpen = useStudioStore((s) => s.allCardsOpen);
  const overlayCopy = useStudioStore((s) => s.overlayCopy);
  const overlaySettings = useStudioStore((s) => s.overlaySettings);
  const brandKit = useStudioStore((s) => s.brandKit);

  const setRenderTimeMs = useStudioStore((s) => s.setRenderTimeMs);
  const updateLayerParams = useStudioStore((s) => s.updateLayerParams);
  const commitHistorySnapshot = useStudioStore((s) => s.commitHistorySnapshot);
  const setShowOriginal = useStudioStore((s) => s.setShowOriginal);
  const triggerScanAnimation = useStudioStore((s) => s.triggerScanAnimation);
  const undo = useStudioStore((s) => s.undo);
  const redo = useStudioStore((s) => s.redo);

  const selectedLayer = useMemo(
    () => layers.find((l) => l.id === selectedLayerId) ?? layers[0] ?? null,
    [layers, selectedLayerId],
  );
  const selectedMask = selectedLayer ? masksByLayerId[selectedLayer.id] ?? null : null;

  const canvasSize = useMemo(() => {
    if (!workingSource) return { width: 900, height: 1200 };
    return resolveCanvasSize(workingSource.width, workingSource.height, layers);
  }, [workingSource, layers]);

  const activeCutoutLayer = useMemo(() => {
    for (let i = layers.length - 1; i >= 0; i--) {
      const l = layers[i];
      if (l.visible && l.effectId === 'inlineCutout') return l;
    }
    return null;
  }, [layers]);

  const activeCutouts = useMemo(() => {
    if (!activeCutoutLayer || !workingSource) return [];
    const mask = masksByLayerId[activeCutoutLayer.id];
    if (!mask || mask.algorithm !== 'cutout') return [];
    const params = activeCutoutLayer.params as InlineCutoutParams;
    const dims = ASPECT_MAP[params.aspectRatio] ?? ASPECT_MAP['3:4'];
    return applyManualOverrides(
      mask.cutouts,
      params.manualOverrides,
      workingSource.width,
      workingSource.height,
      dims.width,
      dims.height,
      params.splitRatio / 100,
    );
  }, [activeCutoutLayer, masksByLayerId, workingSource]);

  useEffect(() => {
    if (!workingSource) return;
    let cancelled = false;

    const rafId = requestAnimationFrame(() => {
      void (async () => {
        const t0 = performance.now();
        const { width, height } = canvasSize;

        if (!offscreenRef.current) {
          offscreenRef.current = new OffscreenCanvas(width, height);
        } else {
          if (offscreenRef.current.width !== width) offscreenRef.current.width = width;
          if (offscreenRef.current.height !== height) offscreenRef.current.height = height;
        }

        await renderLayerStack({
          source: workingSource,
          layers,
          masksByLayerId,
          out: offscreenRef.current,
          showOriginal,
        });

        if (cancelled) return;

        const displayCanvas = displayCanvasRef.current;
        if (displayCanvas) {
          if (displayCanvas.width !== width) displayCanvas.width = width;
          if (displayCanvas.height !== height) displayCanvas.height = height;
          const ctx = displayCanvas.getContext('2d');
          if (ctx) {
            ctx.clearRect(0, 0, width, height);
            ctx.drawImage(offscreenRef.current, 0, 0);

            if (overlayVisible && activeOverlayId !== 'off' && !showOriginal) {
              renderOverlayTemplate(ctx, width, height, {
                templateId: activeOverlayId,
                copy: overlayCopy,
                brandKit,
                artwork: offscreenRef.current,
                settings: overlaySettings,
              });
            }

            const highlightIdx = dragState.active
              ? dragState.cutoutIndex
              : dragState.hoverIndex;
            if (highlightIdx >= 0 && activeCutouts[highlightIdx] && !showOriginal) {
              const c = activeCutouts[highlightIdx];
              ctx.save();
              ctx.strokeStyle = '#38bdf8';
              ctx.lineWidth = 2;
              ctx.setLineDash([5, 3]);
              ctx.strokeRect(c.rx - 1, c.ry - 1, c.rw + 2, c.rh + 2);
              ctx.restore();
            }
          }
        }

        setRenderTimeMs(Math.round((performance.now() - t0) * 10) / 10);
        setGalleryTick((t) => t + 1);
      })();
    });

    return () => {
      cancelled = true;
      cancelAnimationFrame(rafId);
    };
  }, [
    workingSource,
    layers,
    masksByLayerId,
    showOriginal,
    canvasSize,
    dragState.active,
    dragState.cutoutIndex,
    dragState.hoverIndex,
    activeCutouts,
    activeOverlayId,
    overlayVisible,
    overlayCopy,
    overlaySettings,
    brandKit,
    setRenderTimeMs,
  ]);

  const getCanvasPoint = useCallback((e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = displayCanvasRef.current;
    if (!canvas) return { x: 0, y: 0 };
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / Math.max(1, rect.width);
    const scaleY = canvas.height / Math.max(1, rect.height);
    return {
      x: (e.clientX - rect.left) * scaleX,
      y: (e.clientY - rect.top) * scaleY,
    };
  }, []);

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!activeCutoutLayer || showOriginal || activeCutouts.length === 0) return;
    const pt = getCanvasPoint(e);
    const idx = hitTestCutout(activeCutouts, pt.x, pt.y);
    if (idx !== -1) {
      const c = activeCutouts[idx];
      commitHistorySnapshot();
      setDragState({
        active: true,
        cutoutIndex: idx,
        offsetX: pt.x - c.rx,
        offsetY: pt.y - c.ry,
        hoverIndex: idx,
      });
      e.currentTarget.setPointerCapture(e.pointerId);
    }
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!activeCutoutLayer || activeCutouts.length === 0) return;
    const pt = getCanvasPoint(e);
    if (dragState.active && dragState.cutoutIndex !== -1) {
      const c = activeCutouts[dragState.cutoutIndex];
      if (!c) return;
      const params = activeCutoutLayer.params as InlineCutoutParams;
      const dims = ASPECT_MAP[params.aspectRatio] ?? ASPECT_MAP['3:4'];
      const splitY = Math.round(dims.height * (params.splitRatio / 100));

      const newRx = Math.round(
        Math.max(2, Math.min(dims.width - c.rw - 2, pt.x - dragState.offsetX)),
      );
      const newRy = Math.round(
        Math.max(splitY + 2, Math.min(dims.height - c.rh - 2, pt.y - dragState.offsetY)),
      );

      updateLayerParams(
        activeCutoutLayer.id,
        {
          manualOverrides: {
            ...params.manualOverrides,
            [String(dragState.cutoutIndex)]: {
              rx: newRx,
              ry: newRy,
              rw: c.rw,
              rh: c.rh,
            },
          },
        },
        false,
      );
    } else {
      const hover = hitTestCutout(activeCutouts, pt.x, pt.y);
      if (hover !== dragState.hoverIndex) {
        setDragState((prev) => ({ ...prev, hoverIndex: hover }));
      }
    }
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (dragState.active) {
      setDragState((prev) => ({ ...prev, active: false, cutoutIndex: -1 }));
      try {
        e.currentTarget.releasePointerCapture(e.pointerId);
      } catch {
        // Ignore if pointer capture already released
      }
    }
  };

  return (
    <section
      className={`relative flex-1 bg-[var(--stage-bg)] lg:rounded-2xl lg:border lg:border-[var(--border-hairline)] lg:shadow-[var(--card-shadow)] flex flex-col items-center justify-between p-4 sm:p-5 min-h-[52vh] lg:min-h-0 overflow-hidden transition-colors ${
        isDragOver ? 'drop-active' : ''
      }`}
      onDragEnter={(e) => {
        e.preventDefault();
        dragCounterRef.current++;
        setIsDragOver(true);
      }}
      onDragOver={(e) => {
        e.preventDefault();
      }}
      onDragLeave={(e) => {
        e.preventDefault();
        dragCounterRef.current = Math.max(0, dragCounterRef.current - 1);
        if (dragCounterRef.current === 0) setIsDragOver(false);
      }}
      onDrop={(e) => {
        e.preventDefault();
        dragCounterRef.current = 0;
        setIsDragOver(false);
        const file = e.dataTransfer.files?.[0];
        if (file) onUploadFile(file);
      }}
    >
      {/* Top status strip */}
      <div className="w-full flex items-center justify-between gap-2 font-mono text-[10px] tracking-widest text-[var(--ink-muted)] uppercase pointer-events-none">
        <div className="flex items-center gap-2">
          <span
            className={`w-1.5 h-1.5 rounded-full ${
              isScanning
                ? 'bg-[var(--accent)]'
                : showOriginal
                  ? 'bg-amber-500'
                  : 'bg-emerald-500'
            }`}
          />
          <span>
            {isScanning
              ? 'SCANNING'
              : showOriginal
                ? 'ORIGINAL'
                : 'READY'}
          </span>
        </div>
        <span className="truncate max-w-[200px]">{sourceName}</span>
      </div>

      {/* Framed Canvas with architectural registration brackets */}
      <div className="flex-1 min-h-0 w-full flex items-center justify-center">
        <div className="relative p-3 sm:p-4 max-w-full max-h-full flex items-center justify-center">
          <span className="pointer-events-none absolute top-0 left-0 w-3 h-3 border-t border-l border-[var(--border-strong)]" />
          <span className="pointer-events-none absolute top-0 right-0 w-3 h-3 border-t border-r border-[var(--border-strong)]" />
          <span className="pointer-events-none absolute bottom-0 left-0 w-3 h-3 border-b border-l border-[var(--border-strong)]" />
          <span className="pointer-events-none absolute bottom-0 right-0 w-3 h-3 border-b border-r border-[var(--border-strong)]" />

          <div className="relative max-w-full max-h-full flex items-center justify-center shadow-2xl shadow-black/25 overflow-hidden bg-zinc-950">
            <canvas
              ref={displayCanvasRef}
              width={canvasSize.width}
              height={canvasSize.height}
              onPointerDown={handlePointerDown}
              onPointerMove={handlePointerMove}
              onPointerUp={handlePointerUp}
              onPointerCancel={handlePointerUp}
              onPointerLeave={() => {
                if (!dragState.active && dragState.hoverIndex !== -1) {
                  setDragState((prev) => ({ ...prev, hoverIndex: -1 }));
                }
              }}
              style={{
                cursor: dragState.active
                  ? 'grabbing'
                  : dragState.hoverIndex !== -1
                    ? 'grab'
                    : 'default',
              }}
              className="block max-w-full max-h-[55vh] lg:max-h-[calc(100vh-14.5rem)] w-auto h-auto object-contain touch-none"
            />
          {splitCompare && workingSource && (
            <div
              className="pointer-events-none absolute inset-0 overflow-hidden"
              style={{ clipPath: `inset(0 ${100 - splitPercent}% 0 0)` }}
            >
              <canvas
                ref={(el) => {
                  if (!el || !workingSource) return;
                  if (el.width !== canvasSize.width || el.height !== canvasSize.height) {
                    el.width = canvasSize.width;
                    el.height = canvasSize.height;
                  }
                  const ctx = el.getContext('2d');
                  if (ctx) {
                    ctx.clearRect(0, 0, el.width, el.height);
                    ctx.drawImage(workingSource, 0, 0, el.width, el.height);
                  }
                }}
                className="block w-full h-full object-contain"
              />
              <span className="absolute top-3 left-3 px-2 py-0.5 rounded-full bg-[var(--bg-elevated)]/90 border border-[var(--border-hairline)] font-mono text-[9px] uppercase tracking-wider text-[var(--ink-secondary)]">
                BEFORE
              </span>
            </div>
          )}
          {splitCompare && (
            <>
              <div
                className="pointer-events-none absolute top-0 bottom-0 w-0.5 bg-[var(--ink-primary)]"
                style={{ left: `${splitPercent}%` }}
              >
                <div className="absolute top-1/2 -translate-x-1/2 -translate-y-1/2 w-7 h-7 rounded-full border border-[var(--border-strong)] bg-[var(--bg-elevated)] text-[var(--ink-primary)] flex items-center justify-center font-mono text-[10px]">
                  ↔
                </div>
              </div>
              <input
                type="range"
                min={5}
                max={95}
                value={splitPercent}
                onChange={(e) => setSplitPercent(Number(e.target.value))}
                aria-label="Split compare original and processed canvas"
                className="absolute inset-0 w-full h-full opacity-0 cursor-ew-resize"
              />
            </>
          )}
          <ScanOverlay
            width={canvasSize.width}
            height={canvasSize.height}
            mask={selectedMask}
            scanAnimNonce={scanAnimNonce}
          />
          </div>
        </div>
      </div>

      {/* Bottom Studio action bar + Light-Stroke Overlay Dock (hidden while All Cards gallery is open) */}
      {!allCardsOpen && (
        <div className="relative z-30 w-full shrink-0 flex flex-wrap lg:flex-nowrap items-center justify-between gap-2 pt-2">
          <div className="flex flex-wrap lg:flex-nowrap items-center gap-1.5 shrink-0">
            <button
              type="button"
              onPointerDown={() => setShowOriginal(true)}
              onPointerUp={() => setShowOriginal(false)}
              onPointerLeave={() => setShowOriginal(false)}
              onPointerCancel={() => setShowOriginal(false)}
              className="min-h-[34px] px-2.5 rounded-full border border-[var(--border-strong)] bg-[var(--bg-elevated)] font-mono text-[10px] uppercase tracking-wider text-[var(--ink-primary)] hover:bg-[var(--bg-surface)] select-none transition cursor-pointer"
            >
              Original
            </button>

            <button
              type="button"
              aria-pressed={splitCompare}
              onClick={() => setSplitCompare((v) => !v)}
              className={`min-h-[34px] px-2.5 rounded-full border font-mono text-[10px] uppercase tracking-wider transition cursor-pointer ${
                splitCompare
                  ? 'border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-contrast)] font-semibold'
                  : 'border-[var(--border-strong)] bg-[var(--bg-elevated)] text-[var(--ink-primary)] hover:bg-[var(--bg-surface)]'
              }`}
            >
              Split
            </button>

            <button
              type="button"
              onClick={() => triggerScanAnimation()}
              className="min-h-[34px] px-2.5 rounded-full border border-[var(--border-strong)] bg-[var(--bg-elevated)] font-mono text-[10px] uppercase tracking-wider text-[var(--ink-primary)] hover:bg-[var(--bg-surface)] transition cursor-pointer"
            >
              Scan
            </button>

            <button
              type="button"
              disabled={pastCount === 0}
              onClick={undo}
              className="lg:hidden min-h-[34px] px-3 rounded-full border border-[var(--border-strong)] bg-[var(--bg-elevated)] font-mono text-[10px] uppercase tracking-wider text-[var(--ink-primary)] disabled:opacity-35 transition"
            >
              Undo
            </button>

            <button
              type="button"
              disabled={futureCount === 0}
              onClick={redo}
              className="lg:hidden min-h-[34px] px-3 rounded-full border border-[var(--border-strong)] bg-[var(--bg-elevated)] font-mono text-[10px] uppercase tracking-wider text-[var(--ink-primary)] disabled:opacity-35 transition"
            >
              Redo
            </button>
          </div>

          <OverlayDock />

          <span className="hidden 2xl:inline font-mono text-[10px] tracking-widest text-[var(--ink-muted)] uppercase shrink-0">
            SPACE · NEW SEED
          </span>
        </div>
      )}

      {allCardsOpen && (
        <Suspense fallback={null}>
          <AllCardsGallery key={galleryTick} artworkCanvas={offscreenRef.current} />
        </Suspense>
      )}
    </section>
  );
}
