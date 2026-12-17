import { useEffect, useId, useRef, useState, type ReactNode } from 'react';

interface LiquidGlassPillProps {
  children: ReactNode;
  className?: string;
  as?: 'button' | 'div';
  onClick?: () => void;
  ariaLabel?: string;
  ariaExpanded?: boolean;
  buttonRef?: React.Ref<HTMLButtonElement>;
}

let cachedPillMapUrl: string | null = null;

/**
 * Generates a convex Snell-law refraction displacement map for a pill bezel.
 * R encodes horizontal surface normal offset, G encodes vertical normal offset.
 * Center remains optically clear (128, 128); curved edges refract pixels inward.
 */
function buildPillDisplacementDataUrl(width: number, height: number): string | null {
  if (cachedPillMapUrl) return cachedPillMapUrl;
  if (typeof document === 'undefined') return null;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  const img = ctx.createImageData(width, height);
  const data = img.data;
  const radius = height * 0.5;
  const halfW = width * 0.5;
  const halfH = height * 0.5;
  const straightHalf = Math.max(0, halfW - radius);
  const bezelWidth = Math.max(8, height * 0.34);

  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const px = x + 0.5 - halfW;
      const py = y + 0.5 - halfH;

      // Signed distance to capsule (pill) boundary
      const qx = Math.max(0, Math.abs(px) - straightHalf);
      const qy = py;
      const len = Math.hypot(qx, qy);
      const sdf = len - radius; // negative inside pill

      let r = 128;
      let g = 128;

      if (sdf < 0) {
        const distFromEdge = -sdf;
        if (distFromEdge < bezelWidth) {
          // Smooth convex optical lens profile (Apple Liquid Glass edge refraction)
          const t = 1 - distFromEdge / bezelWidth; // 0 inside flat core -> 1 at rim
          const curve = t * t * (3 - 2 * t); // smoothstep
          const mag = Math.pow(curve, 1.35);

          // Outward unit normal of the pill SDF
          let nx = 0;
          let ny = 0;
          if (len > 0.0001) {
            nx = (qx / len) * (px < 0 ? -1 : 1);
            ny = qy / len;
          } else {
            ny = py < 0 ? -1 : 1;
          }

          r = Math.max(0, Math.min(255, Math.round(128 + nx * mag * 124)));
          g = Math.max(0, Math.min(255, Math.round(128 + ny * mag * 124)));
        }
      }

      const idx = (y * width + x) * 4;
      data[idx] = r;
      data[idx + 1] = g;
      data[idx + 2] = 128;
      data[idx + 3] = 255;
    }
  }

  ctx.putImageData(img, 0, 0);
  try {
    cachedPillMapUrl = canvas.toDataURL('image/png');
    return cachedPillMapUrl;
  } catch {
    return null;
  }
}

/**
 * Authentic Apple Liquid Glass pill border:
 * - Procedural SVG feDisplacementMap optical lens refraction with chromatic R/G/B dispersion
 * - Dual-angle Fresnel specular edge highlight + pointer-reactive rim caustic
 * - Zero muddy frosted blur core (clear optical glass center)
 */
export function LiquidGlassPill({
  children,
  className = '',
  as = 'div',
  onClick,
  ariaLabel,
  ariaExpanded,
  buttonRef,
}: LiquidGlassPillProps) {
  const rawId = useId();
  const filterId = `liquid-glass-${rawId.replace(/[^a-zA-Z0-9_-]/g, '')}`;
  const [mapUrl, setMapUrl] = useState<string | null>(null);
  const glintRef = useRef<HTMLSpanElement | null>(null);

  useEffect(() => {
    setMapUrl(buildPillDisplacementDataUrl(220, 56));
  }, []);

  const handlePointerMove = (e: React.PointerEvent<HTMLElement>) => {
    const glint = glintRef.current;
    if (!glint) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / Math.max(1, rect.width)) * 100;
    const y = ((e.clientY - rect.top) / Math.max(1, rect.height)) * 100;
    glint.style.background = `radial-gradient(110px circle at ${x.toFixed(1)}% ${y.toFixed(1)}%, rgba(255,255,255,0.42) 0%, rgba(255,255,255,0.08) 42%, transparent 72%)`;
    glint.style.opacity = '1';
  };

  const handlePointerLeave = () => {
    const glint = glintRef.current;
    if (!glint) return;
    glint.style.opacity = '0';
  };

  const glassStyle: React.CSSProperties = {
    backdropFilter: mapUrl
      ? `url(#${filterId}) saturate(1.75) brightness(1.06)`
      : 'blur(3px) saturate(1.75) brightness(1.06)',
    WebkitBackdropFilter: 'blur(3px) saturate(1.75) brightness(1.06)',
    background:
      'linear-gradient(148deg, rgba(255,255,255,0.16) 0%, rgba(255,255,255,0.04) 46%, rgba(255,255,255,0.11) 100%)',
    boxShadow: [
      'inset 0 1px 0.5px rgba(255, 255, 255, 0.72)',
      'inset 0 -1px 0.5px rgba(255, 255, 255, 0.28)',
      'inset 1px 0 1px rgba(255, 255, 255, 0.34)',
      'inset -1px 0 1px rgba(185, 220, 255, 0.22)',
      '0 10px 28px -12px rgba(0, 0, 0, 0.52)',
      '0 0 0 0.5px rgba(255, 255, 255, 0.24)',
    ].join(', '),
  };

  const innerContent = (
    <>
      {mapUrl && (
        <svg
          aria-hidden="true"
          width="0"
          height="0"
          className="absolute pointer-events-none"
          style={{ position: 'absolute', width: 0, height: 0 }}
        >
          <defs>
            <filter
              id={filterId}
              x="-8%"
              y="-15%"
              width="116%"
              height="130%"
              colorInterpolationFilters="sRGB"
            >
              <feImage
                href={mapUrl}
                x="0"
                y="0"
                width="100%"
                height="100%"
                preserveAspectRatio="none"
                result="dispMap"
              />
              {/* Chromatic RGB optical edge refraction */}
              <feDisplacementMap
                in="SourceGraphic"
                in2="dispMap"
                scale="18"
                xChannelSelector="R"
                yChannelSelector="G"
                result="dispR"
              />
              <feColorMatrix
                in="dispR"
                type="matrix"
                values="1 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 1 0"
                result="chanR"
              />
              <feDisplacementMap
                in="SourceGraphic"
                in2="dispMap"
                scale="15"
                xChannelSelector="R"
                yChannelSelector="G"
                result="dispG"
              />
              <feColorMatrix
                in="dispG"
                type="matrix"
                values="0 0 0 0 0  0 1 0 0 0  0 0 0 0 0  0 0 0 1 0"
                result="chanG"
              />
              <feDisplacementMap
                in="SourceGraphic"
                in2="dispMap"
                scale="12"
                xChannelSelector="R"
                yChannelSelector="G"
                result="dispB"
              />
              <feColorMatrix
                in="dispB"
                type="matrix"
                values="0 0 0 0 0  0 0 0 0 0  0 0 1 0 0  0 0 0 1 0"
                result="chanB"
              />
              <feBlend in="chanR" in2="chanG" mode="screen" result="rg" />
              <feBlend in="rg" in2="chanB" mode="screen" result="rgb" />
              {/* Very crisp subtle optical softness at the glass bevel */}
              <feGaussianBlur in="rgb" stdDeviation="0.45" />
            </filter>
          </defs>
        </svg>
      )}

      {/* Specular top-edge caustic rim */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-[1px] rounded-full"
        style={{
          background:
            'linear-gradient(180deg, rgba(255,255,255,0.28) 0%, rgba(255,255,255,0.03) 34%, transparent 62%, rgba(255,255,255,0.12) 100%)',
          maskImage: 'linear-gradient(180deg, #000 0%, rgba(0,0,0,0.35) 100%)',
        }}
      />

      {/* Pointer-reactive Fresnel glint */}
      <span
        ref={glintRef}
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 rounded-full opacity-0 transition-opacity duration-300"
      />

      <span className="relative z-10 inline-flex items-center gap-2.5">{children}</span>
    </>
  );

  if (as === 'button') {
    return (
      <button
        ref={buttonRef}
        type="button"
        onClick={onClick}
        aria-label={ariaLabel}
        aria-expanded={ariaExpanded}
        onPointerMove={handlePointerMove}
        onPointerLeave={handlePointerLeave}
        style={glassStyle}
        className={`relative overflow-hidden rounded-full isolate ${className}`}
      >
        {innerContent}
      </button>
    );
  }

  return (
    <div
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      style={glassStyle}
      className={`relative overflow-hidden rounded-full isolate ${className}`}
    >
      {innerContent}
    </div>
  );
}
