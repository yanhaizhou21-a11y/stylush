import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { resolveCanvasSize } from '../core/layerStack';
import { renderLayerStack } from '../core/renderer';
import {
  ASPECT_MAP,
  applyManualOverrides,
  hitTestCutout,
  type InlineCutoutParams,
} from '../effects/inlineCutout';
import { useStudioStore } from '../state/studioStore';
import { ScanOverlay } from './ScanOverlay';

interface CanvasStageProps {
  onUploadFile: (file: File) => void;
}

export function CanvasStage({ onUploadFile }: CanvasStageProps) {
  const displayCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const offscreenRef = useRef<OffscreenCanvas | null>(null);
  const dragCounterRef = useRef(0);
  const [isDragOver, setIsDragOver] = useState(false);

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
  const setRenderTimeMs = useStudioStore((s) => s.setRenderTimeMs);
  const updateLayerParams = useStudioStore((s) => s.updateLayerParams);
  const commitHistorySnapshot = useStudioStore((s) => s.commitHistorySnapshot);

  const selectedLayer = useMemo(
    () => layers.find((l) => l.id === selectedLayerId) ?? layers[0] ?? null,
    [layers, selectedLayerId],
  );
  const selectedMask = selectedLayer ? masksByLayerId[selectedLayer.id] ?? null : null;

  const canvasSize = useMemo(() => {
    if (!workingSource) return { width: 900, height: 1200 };
    return resolveCanvasSize(workingSource.width, workingSource.height, layers);
  }, [workingSource, layers]);

  // Find active visible inlineCutout layer for interactive box dragging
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

  // Render layer stack onto OffscreenCanvas and blit to visible <canvas>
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

            // Interactive hover/drag ring for inlineCutout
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

  const metricLabel =
    selectedMask?.algorithm === 'cutout' ? 'SLOTS' : 'CELLS';
  const metricValue =
    selectedMask?.algorithm === 'cutout'
      ? selectedMask.cutouts.length
      : selectedMask?.cells.length ?? 0;

  return (
    <section
      className={`dot-stage relative flex-1 flex flex-col items-center justify-center p-4 sm:p-6 min-h-[52vh] lg:min-h-0 overflow-hidden transition-colors ${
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
      {/* Floating Telemetry HUD */}
      <div className="absolute top-3 left-3 z-20 flex flex-wrap items-center gap-1.5 pointer-events-none">
        <div className="px-2.5 py-1 rounded-md bg-studio-panel/85 backdrop-blur border border-studio-border text-[11px] font-mono text-zinc-300 flex items-center gap-2">
          <span
            className={`w-2 h-2 rounded-full ${
              isScanning
                ? 'bg-sky-400 animate-pulse'
                : showOriginal
                  ? 'bg-amber-400'
                  : 'bg-emerald-400'
            }`}
          />
          <span>
            {isScanning
              ? 'SCANNING OBJECT...'
              : showOriginal
                ? 'ORIGINAL PREVIEW'
                : 'READY'}
          </span>
        </div>
        <div className="px-2.5 py-1 rounded-md bg-studio-panel/85 backdrop-blur border border-studio-border text-[11px] font-mono text-zinc-400">
          {metricLabel}: <span className="text-zinc-100">{metricValue}</span>
        </div>
        <div className="hidden sm:block px-2.5 py-1 rounded-md bg-studio-panel/85 backdrop-blur border border-studio-border text-[11px] font-mono text-zinc-400">
          RES:{' '}
          <span className="text-zinc-100">
            {canvasSize.width}×{canvasSize.height}
          </span>
        </div>
      </div>

      {/* Bottom Drop Hint */}
      <div className="absolute bottom-3 left-3 z-20 hidden sm:flex items-center gap-2 px-2.5 py-1 rounded-md bg-studio-panel/80 backdrop-blur border border-studio-border text-[11px] text-zinc-400 pointer-events-none">
        <span>Drop any photo onto canvas</span>
        <span className="text-zinc-600">•</span>
        <span>{sourceName}</span>
        {activeCutoutLayer && (
          <>
            <span className="text-zinc-600">•</span>
            <span className="text-sky-400">Drag excised boxes to reposition</span>
          </>
        )}
      </div>

      {/* Canvas Container */}
      <div className="relative max-w-full max-h-full flex items-center justify-center rounded-xl shadow-2xl shadow-black/70 ring-1 ring-zinc-800 overflow-hidden bg-zinc-950">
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
          className="block max-w-full max-h-[65vh] lg:max-h-[calc(100vh-8.5rem)] w-auto h-auto object-contain touch-none"
        />
        <ScanOverlay
          width={canvasSize.width}
          height={canvasSize.height}
          mask={selectedMask}
          scanAnimNonce={scanAnimNonce}
        />
      </div>
    </section>
  );
}
