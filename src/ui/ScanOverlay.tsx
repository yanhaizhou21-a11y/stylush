import { useEffect, useRef } from 'react';
import type { Mask } from '../core/types';

interface ScanOverlayProps {
  width: number;
  height: number;
  mask: Mask | null;
  scanAnimNonce: number;
  onScanStart?: () => void;
  onScanEnd?: () => void;
}

export function ScanOverlay({
  width,
  height,
  mask,
  scanAnimNonce,
  onScanStart,
  onScanEnd,
}: ScanOverlayProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const latestMaskRef = useRef<Mask | null>(mask);
  latestMaskRef.current = mask;

  useEffect(() => {
    if (scanAnimNonce === 0) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    onScanStart?.();

    const duration = 950;
    const startTime = performance.now();
    let rafId = 0;

    function step(now: number): void {
      if (!ctx || !canvas) return;
      const W = canvas.width;
      const H = canvas.height;
      const progress = Math.min(1, (now - startTime) / duration);
      const currentMask = latestMaskRef.current;

      ctx.clearRect(0, 0, W, H);

      if (currentMask?.algorithm === 'cutout' && currentMask.coverTransform) {
        const ct = currentMask.coverTransform;
        const eased =
          progress < 0.5
            ? 2 * progress * progress
            : 1 - Math.pow(-2 * progress + 2, 2) / 2;
        const beamY = ct.destY + eased * ct.destH;

        const trailH = 90;
        const grad = ctx.createLinearGradient(0, beamY - trailH, 0, beamY);
        grad.addColorStop(0, 'rgba(56, 189, 248, 0)');
        grad.addColorStop(1, 'rgba(56, 189, 248, 0.28)');
        ctx.fillStyle = grad;
        ctx.fillRect(
          0,
          Math.max(ct.destY, beamY - trailH),
          W,
          Math.min(trailH, Math.max(0, beamY - ct.destY)),
        );

        ctx.save();
        ctx.strokeStyle = '#38bdf8';
        ctx.lineWidth = 2.5;
        ctx.shadowColor = '#38bdf8';
        ctx.shadowBlur = 14;
        ctx.beginPath();
        ctx.moveTo(0, beamY);
        ctx.lineTo(W, beamY);
        ctx.stroke();
        ctx.restore();

        for (let i = 0; i < currentMask.cutouts.length; i++) {
          const c = currentMask.cutouts[i];
          if (beamY >= c.ry) {
            const lockAlpha =
              Math.min(1, (beamY - c.ry) / 40) *
              (1 - Math.max(0, (progress - 0.82) / 0.18));
            if (lockAlpha <= 0) continue;

            ctx.save();
            ctx.globalAlpha = lockAlpha;
            ctx.strokeStyle = '#38bdf8';
            ctx.lineWidth = 1.5;

            const cl = Math.min(12, c.rw * 0.25, c.rh * 0.25);
            ctx.beginPath();
            ctx.moveTo(c.rx, c.ry + cl);
            ctx.lineTo(c.rx, c.ry);
            ctx.lineTo(c.rx + cl, c.ry);
            ctx.moveTo(c.rx + c.rw - cl, c.ry);
            ctx.lineTo(c.rx + c.rw, c.ry);
            ctx.lineTo(c.rx + c.rw, c.ry + cl);
            ctx.moveTo(c.rx + c.rw, c.ry + c.rh - cl);
            ctx.lineTo(c.rx + c.rw, c.ry + c.rh);
            ctx.lineTo(c.rx + c.rw - cl, c.ry + c.rh);
            ctx.moveTo(c.rx + cl, c.ry + c.rh);
            ctx.lineTo(c.rx, c.ry + c.rh);
            ctx.lineTo(c.rx, c.ry + c.rh - cl);
            ctx.stroke();

            const cx = c.rx + c.rw * 0.5;
            const cy = c.ry + c.rh * 0.5;
            ctx.beginPath();
            ctx.moveTo(cx - 5, cy);
            ctx.lineTo(cx + 5, cy);
            ctx.moveTo(cx, cy - 5);
            ctx.lineTo(cx, cy + 5);
            ctx.stroke();

            ctx.fillStyle = 'rgba(9, 9, 11, 0.85)';
            ctx.fillRect(c.rx, c.ry - 16, 74, 14);
            ctx.fillStyle = '#38bdf8';
            ctx.font = '600 9px "JetBrains Mono", monospace';
            ctx.fillText(
              `[${String(i + 1).padStart(2, '0')}] S:${c.saliency.toFixed(2)}`,
              c.rx + 4,
              c.ry - 6,
            );
            ctx.restore();
          }
        }
      } else {
        const scanY = progress * H;
        if (currentMask && currentMask.cells.length > 0) {
          for (let i = 0; i < currentMask.cells.length; i++) {
            const c = currentMask.cells[i];
            if (c.isBackground) continue;
            if (c.y < scanY) {
              const distFromBeam = scanY - c.y;
              const alpha = Math.max(0.18, 0.85 - distFromBeam / (H * 0.45));
              ctx.strokeStyle = `rgba(56, 189, 248, ${alpha})`;
              ctx.lineWidth = 1.25;
              ctx.strokeRect(c.x + 0.5, c.y + 0.5, c.w - 1, c.h - 1);

              if (distFromBeam < 90 && c.w > 40) {
                ctx.fillStyle = 'rgba(56, 189, 248, 0.85)';
                ctx.fillRect(c.x, c.y, 4, 4);
              }
            }
          }
        }

        const beamGrad = ctx.createLinearGradient(0, scanY - 40, 0, scanY + 6);
        beamGrad.addColorStop(0, 'rgba(56, 189, 248, 0)');
        beamGrad.addColorStop(0.85, 'rgba(56, 189, 248, 0.25)');
        beamGrad.addColorStop(1, 'rgba(125, 211, 252, 0.95)');
        ctx.fillStyle = beamGrad;
        ctx.fillRect(0, scanY - 40, W, 46);
      }

      if (progress < 1) {
        rafId = requestAnimationFrame(step);
      } else {
        ctx.clearRect(0, 0, W, H);
        onScanEnd?.();
      }
    }

    rafId = requestAnimationFrame(step);
    return () => {
      cancelAnimationFrame(rafId);
      ctx.clearRect(0, 0, canvas.width, canvas.height);
    };
  }, [scanAnimNonce, onScanStart, onScanEnd]);

  return (
    <canvas
      ref={canvasRef}
      width={width}
      height={height}
      className="absolute inset-0 w-full h-full pointer-events-none"
    />
  );
}
