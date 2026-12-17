import { useEffect, useState } from 'react';
import { createRNG } from '../../core/rng';

/**
 * Brand-surface film grain (DESIGN.md v2 section 2).
 * 128px seeded canvas tile at 0.045 opacity with overlay blend mode.
 * Suppressed under prefers-reduced-motion and never used in StudioView.
 */
export function SeededGrainOverlay() {
  const [tileUrl, setTileUrl] = useState<string | null>(null);

  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      return;
    }

    const size = 128;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const imageData = ctx.createImageData(size, size);
    const data = imageData.data;
    const rng = createRNG(4091);

    for (let i = 0; i < data.length; i += 4) {
      const v = Math.floor(rng() * 255);
      data[i] = v;
      data[i + 1] = v;
      data[i + 2] = v;
      data[i + 3] = 255;
    }

    ctx.putImageData(imageData, 0, 0);
    setTileUrl(canvas.toDataURL('image/png'));
  }, []);

  if (!tileUrl) return null;

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-40"
      style={{
        opacity: 0.045,
        mixBlendMode: 'overlay',
        backgroundImage: `url(${tileUrl})`,
        backgroundRepeat: 'repeat',
        backgroundSize: '128px 128px',
      }}
    />
  );
}
