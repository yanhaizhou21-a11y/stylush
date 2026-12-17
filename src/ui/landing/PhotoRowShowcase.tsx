import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { loadBitmapFromUrl } from '../../core/demoImages';
import { createLayer, resolveCanvasSize } from '../../core/layerStack';
import { renderLayerStack } from '../../core/renderer';
import { LiquidGlassPill } from './LiquidGlassPill';

export interface NaturePlate {
  id: string;
  index: string;
  title: string;
  effectId: string;
  effectLabel: string;
  seed: number;
  imageUrl: string;
  objectPosition: string;
}

const NATURE_PLATES: ReadonlyArray<NaturePlate> = [
  {
    id: 'meadow-pine',
    index: '01',
    title: 'Sunlit Pine',
    effectId: 'halftone',
    effectLabel: '03 HALFTONE',
    seed: 4091,
    imageUrl: '/demos/landing/nature-01.jpg',
    objectPosition: '56% 48%',
  },
  {
    id: 'alpine-light',
    index: '02',
    title: 'Alpine Light',
    effectId: 'swissGrid',
    effectLabel: '18 SWISS GRID',
    seed: 842,
    imageUrl: '/demos/landing/nature-02.jpg',
    objectPosition: '50% 50%',
  },
  {
    id: 'canopy-mist',
    index: '03',
    title: 'Canopy Study',
    effectId: 'risograph',
    effectLabel: '08 RISOGRAPH',
    seed: 2104,
    imageUrl: '/demos/landing/nature-03.jpg',
    objectPosition: '50% 50%',
  },
  {
    id: 'quiet-valley',
    index: '04',
    title: 'Quiet Horizon',
    effectId: 'dither',
    effectLabel: '04 DITHER',
    seed: 7731,
    imageUrl: '/demos/landing/nature-04.jpg',
    objectPosition: '50% 50%',
  },
  {
    id: 'pine-detail',
    index: '05',
    title: 'Timber Crown',
    effectId: 'chromeType',
    effectLabel: '16D Y2K CHROME',
    seed: 6190,
    imageUrl: '/demos/landing/nature-01.jpg',
    objectPosition: '68% 35%',
  },
  {
    id: 'organic-contours',
    index: '06',
    title: 'Botanical Field',
    effectId: 'bioContours',
    effectLabel: '25 BIO CONTOURS',
    seed: 3308,
    imageUrl: '/demos/landing/nature-03.jpg',
    objectPosition: '35% 60%',
  },
];

interface PhotoRowShowcaseProps {
  onOpenEffectId: (effectId: string) => void;
  onOpenNaturePlate?: (plate: {
    effectId: string;
    imageUrl: string;
    title: string;
  }) => void;
  onFullscreenChange?: (open: boolean) => void;
}

export function PhotoRowShowcase({
  onOpenEffectId,
  onOpenNaturePlate,
  onFullscreenChange,
}: PhotoRowShowcaseProps) {
  const sectionRef = useRef<HTMLElement | null>(null);
  const stripRef = useRef<HTMLDivElement | null>(null);
  const cardRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const imgRefs = useRef<Array<HTMLImageElement | null>>([]);
  const heroStageRef = useRef<HTMLDivElement | null>(null);
  const heroImgRef = useRef<HTMLImageElement | null>(null);
  const dockRefs = useRef<Array<HTMLButtonElement | null>>([]);

  const [runwayHeight, setRunwayHeight] = useState(2600);
  const [renderedPlates, setRenderedPlates] = useState<Record<string, string>>({});
  const [expandedIndex, setExpandedIndex] = useState<number | null>(null);
  const [underIndex, setUnderIndex] = useState<number | null>(null);
  const [activeIndex, setActiveIndex] = useState(0);
  const [showRawInFullscreen, setShowRawInFullscreen] = useState(false);
  const [isClosing, setIsClosing] = useState(false);

  // Smooth horizontal scrub refs (no React re-renders or layout thrash per frame)
  const maxTranslateRef = useRef(0);
  const currentXRef = useRef(0);
  const targetXRef = useRef(0);
  const lastAppliedXRef = useRef(-1);
  const cardCentersRef = useRef<number[]>([]);

  // FLIP geometry snapshots & fullscreen scroll-step debounce
  const rowRectsRef = useRef<Array<DOMRect | null>>([]);
  const heroOriginRectRef = useRef<DOMRect | null>(null);
  const isInitialOpenRef = useRef(false);
  const wheelAccumRef = useRef(0);
  const lastWheelAtRef = useRef(0);
  const lastSwitchAtRef = useRef(0);
  const touchStartRef = useRef<{ x: number; y: number } | null>(null);

  const expandedPlate = expandedIndex !== null ? NATURE_PLATES[expandedIndex] : null;
  const underPlate = underIndex !== null ? NATURE_PLATES[underIndex] : null;

  useEffect(() => {
    onFullscreenChange?.(expandedIndex !== null);
  }, [expandedIndex, onFullscreenChange]);

  // Render real Stylush generative effects onto the 4 local nature photos via OffscreenCanvas
  useEffect(() => {
    let cancelled = false;
    const createdUrls: string[] = [];

    void (async () => {
      const bitmapCache = new Map<string, ImageBitmap>();
      try {
        for (const plate of NATURE_PLATES) {
          if (cancelled) break;
          try {
            let bitmap = bitmapCache.get(plate.imageUrl);
            if (!bitmap) {
              bitmap = await loadBitmapFromUrl(plate.imageUrl);
              bitmapCache.set(plate.imageUrl, bitmap);
            }
            if (cancelled) break;

            const layer = createLayer(plate.effectId, plate.seed);
            const resolved = resolveCanvasSize(bitmap.width, bitmap.height, [layer]);
            const maxEdge = 960;
            const scale = Math.min(1, maxEdge / Math.max(resolved.width, resolved.height));
            const w = Math.max(1, Math.round(resolved.width * scale));
            const h = Math.max(1, Math.round(resolved.height * scale));
            const canvas = new OffscreenCanvas(w, h);

            await renderLayerStack({
              source: bitmap,
              layers: [layer],
              masksByLayerId: {},
              out: canvas,
            });

            if (cancelled) break;
            const blob = await canvas.convertToBlob({ type: 'image/jpeg', quality: 0.9 });
            const url = URL.createObjectURL(blob);
            createdUrls.push(url);
            if (!cancelled) {
              setRenderedPlates((prev) => ({ ...prev, [plate.id]: url }));
            }
            // Yield between renders so initial hero paint and input stay responsive
            await new Promise((r) => window.setTimeout(r, 16));
          } catch {
            // Keep raw local nature photo if an effect fails to render in headless/fallback mode.
          }
        }
      } finally {
        for (const bmp of bitmapCache.values()) {
          bmp.close();
        }
      }
    })();

    return () => {
      cancelled = true;
      for (const url of createdUrls) {
        URL.revokeObjectURL(url);
      }
    };
  }, []);

  // Measure horizontal strip width, cached card centers, and CodePen-style vertical pin runway
  useEffect(() => {
    const measure = () => {
      const strip = stripRef.current;
      if (!strip) return;
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      const horizontalTravel = Math.max(0, strip.scrollWidth - vw);
      maxTranslateRef.current = horizontalTravel;
      cardCentersRef.current = cardRefs.current.map((card) =>
        card ? card.offsetLeft + card.offsetWidth * 0.5 : 0,
      );
      lastAppliedXRef.current = -1;
      // ~1.18 vertical-to-horizontal pacing ratio matches the CodePen's smooth unhurried glide
      const nextHeight = Math.round(vh + horizontalTravel * 1.18);
      setRunwayHeight(Math.max(vh, nextHeight));
    };

    measure();
    const ro = new ResizeObserver(measure);
    if (stripRef.current) ro.observe(stripRef.current);
    window.addEventListener('resize', measure);

    return () => {
      ro.disconnect();
      window.removeEventListener('resize', measure);
    };
  }, []);

  // Sticky ScrollTrigger-equivalent RAF loop: vertical page scroll scrubs horizontal strip smoothly
  useEffect(() => {
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let rafId = 0;

    const tick = () => {
      const section = sectionRef.current;
      const strip = stripRef.current;
      if (section && strip && expandedIndex === null && !document.hidden) {
        const vw = window.innerWidth;
        const vh = window.innerHeight;
        const rect = section.getBoundingClientRect();

        // Skip work when section is far outside the viewport
        if (rect.bottom >= -vh * 0.5 && rect.top <= vh * 1.5) {
          const scrollable = Math.max(1, section.offsetHeight - vh);
          const rawProgress = Math.max(0, Math.min(1, -rect.top / scrollable));
          const maxX = maxTranslateRef.current;

          targetXRef.current = rawProgress * maxX;
          if (reducedMotion) {
            currentXRef.current = targetXRef.current;
          } else {
            currentXRef.current += (targetXRef.current - currentXRef.current) * 0.11;
          }

          if (Math.abs(currentXRef.current - lastAppliedXRef.current) >= 0.05) {
            lastAppliedXRef.current = currentXRef.current;
            strip.style.transform = `translate3d(${(-currentXRef.current).toFixed(2)}px, 0, 0)`;

            // Compute centered plate + inner parallax from cached offsetLeft centers (zero read-after-write thrash)
            const centerX = vw * 0.5;
            const centers = cardCentersRef.current;
            let closestIdx = 0;
            let closestDist = Infinity;

            for (let i = 0; i < NATURE_PLATES.length; i++) {
              const cMid = (centers[i] ?? 0) - currentXRef.current;
              const dist = Math.abs(cMid - centerX);
              if (dist < closestDist) {
                closestDist = dist;
                closestIdx = i;
              }
              const img = imgRefs.current[i];
              if (img && !reducedMotion) {
                const norm = Math.max(-1, Math.min(1, (cMid - centerX) / Math.max(1, vw * 0.65)));
                img.style.transform = `translate3d(${(norm * -24).toFixed(2)}px, 0, 0) scale(1.14)`;
              }
            }

            setActiveIndex((prev) => (prev === closestIdx ? prev : closestIdx));
          }
        }
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [expandedIndex]);

  // Video-accurate FLIP zoom-in to true 100vw x 100dvh fullscreen + siblings glide to bottom-right dock
  useLayoutEffect(() => {
    if (expandedIndex === null || isClosing) return;
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reducedMotion) return;

    const heroEl = heroStageRef.current;
    const heroImg = heroImgRef.current;
    const fromRect = heroOriginRectRef.current;

    if (heroEl && fromRect) {
      for (const anim of heroEl.getAnimations()) anim.cancel();
      const toRect = heroEl.getBoundingClientRect();
      const dx = fromRect.left - toRect.left;
      const dy = fromRect.top - toRect.top;
      const sx = fromRect.width / Math.max(1, toRect.width);
      const sy = fromRect.height / Math.max(1, toRect.height);

      heroEl.animate(
        [
          {
            transform: `translate3d(${dx}px, ${dy}px, 0) scale(${sx}, ${sy})`,
            borderRadius: '4px',
          },
          {
            transform: 'translate3d(0, 0, 0) scale(1, 1)',
            borderRadius: '0px',
          },
        ],
        {
          duration: 780,
          easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
          fill: 'both',
        },
      );

      if (heroImg) {
        for (const anim of heroImg.getAnimations()) anim.cancel();
        heroImg.animate(
          [{ transform: 'scale(1.12)' }, { transform: 'scale(1)' }],
          {
            duration: 940,
            easing: 'cubic-bezier(0.16, 1, 0.3, 1)',
            fill: 'both',
          },
        );
      }
    }

    if (isInitialOpenRef.current) {
      isInitialOpenRef.current = false;
      const rowRects = rowRectsRef.current;
      dockRefs.current.forEach((dockEl, idx) => {
        const srcRect = rowRects[idx];
        if (!dockEl || !srcRect) return;
        const dstRect = dockEl.getBoundingClientRect();
        const dx = srcRect.left - dstRect.left;
        const dy = srcRect.top - dstRect.top;
        const sx = srcRect.width / Math.max(1, dstRect.width);
        const sy = srcRect.height / Math.max(1, dstRect.height);
        const distOrder = Math.abs(idx - expandedIndex);

        dockEl.animate(
          [
            {
              transform: `translate3d(${dx}px, ${dy}px, 0) scale(${sx}, ${sy})`,
              opacity: idx === expandedIndex ? 0.35 : 0.95,
            },
            {
              transform: 'translate3d(0, 0, 0) scale(1, 1)',
              opacity: 1,
            },
          ],
          {
            duration: 740,
            delay: distOrder * 20,
            easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
            fill: 'both',
          },
        );
      });
    }
  }, [expandedIndex, isClosing]);

  const closeStudy = useCallback(() => {
    if (expandedIndex === null || isClosing) return;
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reducedMotion) {
      setExpandedIndex(null);
      setUnderIndex(null);
      setShowRawInFullscreen(false);
      return;
    }

    const heroEl = heroStageRef.current;
    const targetCard = cardRefs.current[expandedIndex];
    if (!heroEl || !targetCard) {
      setExpandedIndex(null);
      setUnderIndex(null);
      setShowRawInFullscreen(false);
      return;
    }

    setIsClosing(true);
    for (const anim of heroEl.getAnimations()) anim.cancel();
    const toRect = targetCard.getBoundingClientRect();
    const fromRect = heroEl.getBoundingClientRect();
    const dx = toRect.left - fromRect.left;
    const dy = toRect.top - fromRect.top;
    const sx = toRect.width / Math.max(1, fromRect.width);
    const sy = toRect.height / Math.max(1, fromRect.height);

    const heroAnim = heroEl.animate(
      [
        { transform: 'translate3d(0, 0, 0) scale(1, 1)', borderRadius: '0px' },
        {
          transform: `translate3d(${dx}px, ${dy}px, 0) scale(${sx}, ${sy})`,
          borderRadius: '4px',
        },
      ],
      {
        duration: 540,
        easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
        fill: 'forwards',
      },
    );

    dockRefs.current.forEach((dockEl, idx) => {
      const rowCard = cardRefs.current[idx];
      if (!dockEl || !rowCard) return;
      for (const anim of dockEl.getAnimations()) anim.cancel();
      const rRect = rowCard.getBoundingClientRect();
      const dRect = dockEl.getBoundingClientRect();
      const rdx = rRect.left - dRect.left;
      const rdy = rRect.top - dRect.top;
      const rsx = rRect.width / Math.max(1, dRect.width);
      const rsy = rRect.height / Math.max(1, dRect.height);

      dockEl.animate(
        [
          { transform: 'translate3d(0, 0, 0) scale(1, 1)', opacity: 1 },
          {
            transform: `translate3d(${rdx}px, ${rdy}px, 0) scale(${rsx}, ${rsy})`,
            opacity: 0,
          },
        ],
        {
          duration: 480,
          easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
          fill: 'forwards',
        },
      );
    });

    const finishClose = () => {
      setIsClosing(false);
      setExpandedIndex(null);
      setUnderIndex(null);
      setShowRawInFullscreen(false);
    };
    heroAnim.onfinish = finishClose;
    heroAnim.oncancel = finishClose;
  }, [expandedIndex, isClosing]);

  const syncBackgroundRowToPlate = useCallback((idx: number) => {
    const section = sectionRef.current;
    if (!section) return;
    const sectionTop = section.getBoundingClientRect().top + window.scrollY;
    const scrollable = Math.max(1, section.offsetHeight - window.innerHeight);
    const frac = idx / Math.max(1, NATURE_PLATES.length - 1);
    const targetTop = sectionTop + scrollable * frac;
    window.scrollTo({ top: targetTop, behavior: 'auto' });
    const targetX = frac * maxTranslateRef.current;
    targetXRef.current = targetX;
    currentXRef.current = targetX;
    if (stripRef.current) {
      stripRef.current.style.transform = `translate3d(${(-targetX).toFixed(2)}px, 0, 0)`;
    }
  }, []);

  const switchStudy = useCallback(
    (nextIdx: number) => {
      if (expandedIndex === null || nextIdx === expandedIndex || isClosing) return;
      const dockEl = dockRefs.current[nextIdx];
      heroOriginRectRef.current = dockEl ? dockEl.getBoundingClientRect() : null;
      isInitialOpenRef.current = false;
      syncBackgroundRowToPlate(nextIdx);
      setUnderIndex(expandedIndex);
      setActiveIndex(nextIdx);
      setExpandedIndex(nextIdx);
      setShowRawInFullscreen(false);
    },
    [expandedIndex, isClosing, syncBackgroundRowToPlate],
  );

  // Body lock + keyboard + mouse wheel / trackpad scroll switching while fullscreen is open
  useEffect(() => {
    if (expandedIndex === null) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    wheelAccumRef.current = 0;

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        closeStudy();
      } else if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
        e.preventDefault();
        switchStudy((expandedIndex + 1) % NATURE_PLATES.length);
      } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
        e.preventDefault();
        switchStudy((expandedIndex - 1 + NATURE_PLATES.length) % NATURE_PLATES.length);
      }
    };

    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      if (isClosing) return;
      const now = performance.now();
      // Reset stale accumulator after pause between wheel gestures
      if (now - lastWheelAtRef.current > 180) {
        wheelAccumRef.current = 0;
      }
      lastWheelAtRef.current = now;

      // Ignore inertia tail right after a plate switch so one flick moves exactly 1 plate
      if (now - lastSwitchAtRef.current < 560) {
        wheelAccumRef.current = 0;
        return;
      }

      const dominantDelta =
        Math.abs(e.deltaY) >= Math.abs(e.deltaX) ? e.deltaY : e.deltaX;
      wheelAccumRef.current += dominantDelta;

      if (Math.abs(wheelAccumRef.current) >= 48) {
        const dir = wheelAccumRef.current > 0 ? 1 : -1;
        wheelAccumRef.current = 0;
        lastSwitchAtRef.current = now;
        const nextIdx =
          (expandedIndex + dir + NATURE_PLATES.length) % NATURE_PLATES.length;
        switchStudy(nextIdx);
      }
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('wheel', onWheel, { passive: false });
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('wheel', onWheel);
      document.body.style.overflow = prevOverflow;
    };
  }, [expandedIndex, isClosing, closeStudy, switchStudy]);

  // Step buttons scroll the page cleanly to that plate's exact sticky runway stop
  const stepRow = useCallback(
    (dir: -1 | 1) => {
      const nextIdx = Math.max(0, Math.min(NATURE_PLATES.length - 1, activeIndex + dir));
      setActiveIndex(nextIdx);
      const section = sectionRef.current;
      if (!section) return;
      const sectionTop = section.getBoundingClientRect().top + window.scrollY;
      const scrollable = Math.max(1, section.offsetHeight - window.innerHeight);
      const frac = nextIdx / Math.max(1, NATURE_PLATES.length - 1);
      window.scrollTo({
        top: sectionTop + scrollable * frac,
        behavior: 'smooth',
      });
    },
    [activeIndex],
  );

  const openStudy = (idx: number) => {
    if (isClosing) return;
    rowRectsRef.current = cardRefs.current.map((el) => (el ? el.getBoundingClientRect() : null));
    heroOriginRectRef.current = rowRectsRef.current[idx] ?? null;
    isInitialOpenRef.current = true;
    setUnderIndex(null);
    setActiveIndex(idx);
    setShowRawInFullscreen(false);
    setExpandedIndex(idx);
  };

  const getPlateSrc = (plate: NaturePlate, raw = false) =>
    raw ? plate.imageUrl : (renderedPlates[plate.id] ?? plate.imageUrl);

  return (
    <section
      id="studies"
      ref={sectionRef}
      aria-labelledby="studies-heading"
      className="relative border-t border-[var(--border-hairline)]"
      style={{ height: `${runwayHeight}px` }}
    >
      {/* Sticky full-viewport gallery stage pinned during vertical scroll (CodePen dydpJzY pattern) */}
      <div className="sticky top-0 h-[100dvh] w-full overflow-hidden flex flex-col justify-between py-20 sm:py-24">
        {/* Minimal top bar */}
        <div className="px-6 sm:px-10 flex items-center justify-between gap-4 shrink-0">
          <div className="flex items-baseline gap-4">
            <span className="font-mono text-[11px] uppercase tracking-[0.08em] text-[var(--ink-muted)]">
              01
            </span>
            <h2
              id="studies-heading"
              className="font-display font-medium tracking-[-0.03em] leading-none text-[var(--ink-primary)]"
              style={{ fontSize: 'clamp(22px, 2.2vw, 30px)' }}
            >
              Selected plates
            </h2>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => stepRow(-1)}
              disabled={activeIndex === 0}
              aria-label="Previous plate"
              className="btn-press w-11 h-11 rounded-full border border-[var(--border-strong)] bg-transparent text-[var(--ink-primary)] hover:border-[var(--ink-primary)] inline-flex items-center justify-center cursor-pointer"
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
                <path d="M19 12H5" />
                <path d="m11 18-6-6 6-6" />
              </svg>
            </button>
            <button
              type="button"
              onClick={() => stepRow(1)}
              disabled={activeIndex === NATURE_PLATES.length - 1}
              aria-label="Next plate"
              className="btn-press w-11 h-11 rounded-full border border-[var(--border-strong)] bg-transparent text-[var(--ink-primary)] hover:border-[var(--ink-primary)] inline-flex items-center justify-center cursor-pointer"
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
                <path d="M5 12h14" />
                <path d="m13 6 6 6-6 6" />
              </svg>
            </button>
          </div>
        </div>

        {/* Vertically centered horizontal strip with CodePen-calibrated 33vw / generous spacing */}
        <div className="w-full overflow-hidden flex items-center my-auto">
          <div
            ref={stripRef}
            className="flex flex-nowrap items-center will-change-transform px-6 sm:px-10 gap-8 sm:gap-12 lg:gap-14"
          >
            {NATURE_PLATES.map((plate, idx) => {
              const isRendered = Boolean(renderedPlates[plate.id]);
              return (
                <button
                  key={plate.id}
                  ref={(el) => {
                    cardRefs.current[idx] = el;
                  }}
                  type="button"
                  onClick={() => openStudy(idx)}
                  className="group relative shrink-0 w-[76vw] sm:w-[44vw] lg:w-[31vw] max-w-[440px] aspect-[4/4.6] max-h-[58dvh] overflow-hidden bg-[var(--stage-bg)] text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)] cursor-pointer"
                >
                  <img
                    ref={(el) => {
                      imgRefs.current[idx] = el;
                    }}
                    src={getPlateSrc(plate)}
                    alt={`${plate.title} rendered with ${plate.effectLabel}`}
                    width={440}
                    height={506}
                    draggable={false}
                    className="w-full h-full object-cover block will-change-transform transition-opacity duration-500"
                    style={{
                      objectPosition: plate.objectPosition,
                      transform: 'scale(1.14)',
                    }}
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/78 via-black/10 to-transparent opacity-80 group-hover:opacity-95 transition-opacity duration-300" />
                  <div className="absolute inset-x-0 bottom-0 p-5 text-[#f5f2eb] flex items-end justify-between gap-3">
                    <div>
                      <div className="font-mono text-[10px] uppercase tracking-[0.1em] text-white/75 mb-1 flex items-center gap-2">
                        <span>{plate.index}</span>
                        <span>/</span>
                        <span>{plate.effectLabel}</span>
                        {isRendered && (
                          <span
                            className="inline-block w-1.5 h-1.5 rounded-full"
                            style={{ backgroundColor: 'var(--accent)' }}
                            title="Live Stylush render"
                          />
                        )}
                      </div>
                      <div className="font-display text-xl sm:text-2xl font-medium tracking-[-0.03em] leading-none">
                        {plate.title}
                      </div>
                    </div>
                    <span className="font-mono text-[11px] text-white/80 group-hover:translate-x-0.5 transition-transform">
                      ↗
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Centered bottom progress indicator */}
        <div className="px-6 sm:px-10 flex items-center justify-center font-mono text-[11px] uppercase tracking-[0.12em] text-[var(--ink-muted)] shrink-0">
          <span>{String(activeIndex + 1).padStart(2, '0')}</span>
          <span className="mx-3 inline-block w-8 h-px bg-[var(--border-strong)]" />
          <span>{String(NATURE_PLATES.length).padStart(2, '0')}</span>
        </div>
      </div>

      {/* TRUE FULLSCREEN 100vw x 100dvh Shared-Element FLIP View + Bottom-Right Sibling Dock */}
      {expandedPlate && expandedIndex !== null && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`${expandedPlate.title} fullscreen plate`}
          onTouchStart={(e) => {
            const t = e.touches[0];
            if (t) touchStartRef.current = { x: t.clientX, y: t.clientY };
          }}
          onTouchEnd={(e) => {
            const start = touchStartRef.current;
            touchStartRef.current = null;
            const t = e.changedTouches[0];
            if (!start || !t || isClosing) return;
            const dx = t.clientX - start.x;
            const dy = t.clientY - start.y;
            const dominant = Math.abs(dy) >= Math.abs(dx) ? -dy : -dx;
            if (Math.abs(dominant) >= 44) {
              const dir = dominant > 0 ? 1 : -1;
              switchStudy((expandedIndex + dir + NATURE_PLATES.length) % NATURE_PLATES.length);
            }
          }}
          className="fixed inset-0 z-50 w-screen h-[100dvh] overflow-hidden bg-[#0b0a09] text-[#f5f2eb]"
        >
          {underPlate && (
            <img
              src={getPlateSrc(underPlate)}
              alt=""
              className="absolute inset-0 w-full h-full object-cover"
              style={{
                objectPosition: underPlate.objectPosition,
                filter: 'brightness(0.75)',
              }}
            />
          )}

          <div
            ref={heroStageRef}
            className="absolute inset-0 w-full h-full overflow-hidden origin-top-left will-change-transform"
            style={{ transformOrigin: 'top left' }}
          >
            <img
              ref={heroImgRef}
              src={getPlateSrc(expandedPlate, showRawInFullscreen)}
              alt={`${expandedPlate.title} fullscreen`}
              className="w-full h-full object-cover block will-change-transform"
              style={{ objectPosition: expandedPlate.objectPosition }}
            />
            <div
              className="absolute inset-0 pointer-events-none"
              style={{
                background:
                  'linear-gradient(180deg, rgba(11,10,9,0.42) 0%, rgba(11,10,9,0.12) 45%, rgba(11,10,9,0.74) 100%)',
              }}
            />
          </div>

          {/* Top bar */}
          <div
            className="relative z-20 px-5 sm:px-9 py-5 flex items-center justify-between gap-4 transition-opacity duration-300"
            style={{ opacity: isClosing ? 0 : 1 }}
          >
            <div className="font-mono text-[11px] uppercase tracking-[0.1em] text-white/80 flex items-center gap-4">
              <span>
                {expandedPlate.index} / {String(NATURE_PLATES.length).padStart(2, '0')}
              </span>
              <span>{expandedPlate.effectLabel}</span>
              <span className="hidden sm:inline">SEED {expandedPlate.seed}</span>
              <span className="hidden md:inline text-white/50">SCROLL TO SWITCH</span>
            </div>

            <LiquidGlassPill
              as="button"
              onClick={closeStudy}
              ariaLabel="Close fullscreen plate"
              className="btn-press min-h-[44px] px-5 text-[#f5f2eb] font-mono text-[11px] uppercase tracking-[0.08em] cursor-pointer"
            >
              <span>Close (Esc)</span>
            </LiquidGlassPill>
          </div>

          {/* Centered Title + Actions */}
          <div
            className="pointer-events-none absolute inset-0 z-10 flex flex-col items-center justify-center text-center px-6 transition-[opacity,transform] duration-300"
            style={{
              opacity: isClosing ? 0 : 1,
              transform: isClosing ? 'translate3d(0, 12px, 0)' : 'translate3d(0, 0, 0)',
            }}
          >
            <h3
              className="font-display font-medium tracking-[-0.04em] leading-[0.94] text-[#f5f2eb] drop-shadow-[0_2px_24px_rgba(0,0,0,0.45)]"
              style={{ fontSize: 'clamp(2.4rem, 6.2vw, 5.5rem)' }}
            >
              {expandedPlate.title}
            </h3>
            <div className="pointer-events-auto mt-6 flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                onClick={() => {
                  setExpandedIndex(null);
                  setUnderIndex(null);
                  setShowRawInFullscreen(false);
                  if (onOpenNaturePlate) {
                    onOpenNaturePlate({
                      effectId: expandedPlate.effectId,
                      imageUrl: expandedPlate.imageUrl,
                      title: expandedPlate.title,
                    });
                  } else {
                    onOpenEffectId(expandedPlate.effectId);
                  }
                }}
                className="btn-press min-h-[44px] px-6 rounded-full bg-[#f5f2eb] text-[#0b0a09] text-[13px] font-semibold hover:opacity-90 cursor-pointer"
              >
                Open in studio
              </button>

              <LiquidGlassPill
                as="button"
                onClick={() => setShowRawInFullscreen((v) => !v)}
                ariaLabel={showRawInFullscreen ? 'Show live effect' : 'Compare original photo'}
                className="btn-press min-h-[44px] px-5 text-[#f5f2eb] font-mono text-[11px] uppercase tracking-[0.08em] cursor-pointer"
              >
                <span>{showRawInFullscreen ? 'Show effect' : 'Compare raw'}</span>
              </LiquidGlassPill>
            </div>
          </div>

          {/* Bottom-right docked horizontal thumbnail strip */}
          <div
            className="fixed bottom-5 right-5 sm:bottom-7 sm:right-8 z-20 flex items-end gap-2 max-w-[92vw] overflow-x-auto pb-1"
            aria-label="Switch fullscreen plate"
            style={{ scrollbarWidth: 'none' }}
          >
            {NATURE_PLATES.map((sib, idx) => {
              const isSelected = idx === expandedIndex;
              return (
                <button
                  key={sib.id}
                  ref={(el) => {
                    dockRefs.current[idx] = el;
                  }}
                  type="button"
                  onClick={() => switchStudy(idx)}
                  aria-label={`View ${sib.title}`}
                  aria-pressed={isSelected}
                  style={{ transformOrigin: 'top left' }}
                  className={`relative w-14 h-20 sm:w-[68px] sm:h-[94px] rounded-[3px] overflow-hidden border shrink-0 cursor-pointer transition-all duration-300 ${
                    isSelected
                      ? 'border-white ring-1 ring-white/80 opacity-100 -translate-y-1'
                      : 'border-white/25 opacity-70 hover:opacity-100 hover:-translate-y-0.5'
                  }`}
                >
                  <img
                    src={getPlateSrc(sib)}
                    alt=""
                    className="w-full h-full object-cover block"
                    style={{ objectPosition: sib.objectPosition }}
                  />
                </button>
              );
            })}
          </div>
        </div>
      )}
    </section>
  );
}
