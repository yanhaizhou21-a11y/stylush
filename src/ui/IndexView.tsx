import Lenis from 'lenis';
import 'lenis/dist/lenis.css';
import { useEffect, useMemo, useRef, useState } from 'react';
import DecryptedText from '@/components/DecryptedText';
import GlareHover from '@/components/GlareHover';
import Magnet from '@/components/Magnet';
import { StylushLogo } from '@/components/StylushLogo';
import { getEffectPreviewUrl } from '../catalog/previewGenerator';
import { TOOL_CATALOG, type ToolCatalogItem } from '../catalog/toolCatalog';
import { GENRE_DEMOS, type GenreDemoItem } from '../core/demoCatalog';
import { loadBitmapFromUrl } from '../core/demoImages';
import { createLayer, resolveCanvasSize } from '../core/layerStack';
import { renderLayerStack } from '../core/renderer';
import type { EffectCategory } from '../core/types';
import { useStudioStore } from '../state/studioStore';

type KindFilter = 'all' | EffectCategory;
type OrderMode = 'live' | 'az' | 'phase';

interface IndexViewProps {
  onOpenTool: (item: ToolCatalogItem) => void;
  onOpenBlankStudio?: () => void;
  onOpenGenreDemo?: (genre: GenreDemoItem) => void;
}

const KIND_OPTIONS: ReadonlyArray<{ value: KindFilter; label: string }> = [
  { value: 'all', label: 'ALL TOOLS' },
  { value: 'pixel', label: 'PIXEL' },
  { value: 'type', label: 'TYPE' },
  { value: 'color', label: 'COLOR' },
  { value: 'distort', label: 'DISTORT' },
  { value: 'overlay', label: 'OVERLAY' },
];

const EXPORT_FORMATS = [
  'PNG (1x-4x)',
  'JPEG',
  'WebP',
  'AVIF',
  'PDF',
  'SVG (Layered)',
  'PSD (Layered)',
  'WebM',
] as const;

export function IndexView({
  onOpenTool,
  onOpenBlankStudio,
  onOpenGenreDemo,
}: IndexViewProps) {
  const theme = useStudioStore((s) => s.theme);
  const toggleTheme = useStudioStore((s) => s.toggleTheme);

  const [kindFilter, setKindFilter] = useState<KindFilter>('all');
  const [orderMode, setOrderMode] = useState<OrderMode>('live');
  const [query, setQuery] = useState('');
  const [expandedPlannedId, setExpandedPlannedId] = useState<string | null>(null);
  const [hoveredItem, setHoveredItem] = useState<ToolCatalogItem | null>(null);
  const [previewUrls, setPreviewUrls] = useState<Record<string, string>>({});

  // Hero interactive Before / After state
  const [activeGenreIndex, setActiveGenreIndex] = useState(0);
  const [splitPercent, setSplitPercent] = useState(52);
  const [heroAfterUrls, setHeroAfterUrls] = useState<Record<string, string>>({});

  const filterInputRef = useRef<HTMLInputElement | null>(null);
  const previewRef = useRef<HTMLDivElement | null>(null);
  const targetPosRef = useRef({ x: 0, y: 0 });
  const currentPosRef = useRef({ x: 0, y: 0 });

  const activeGenre = GENRE_DEMOS[activeGenreIndex] ?? GENRE_DEMOS[0];

  // Smooth scrolling on the home page only; destroyed on unmount so StudioView stays untouched.
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      return;
    }
    const lenis = new Lenis({
      autoRaf: true,
      smoothWheel: true,
      lerp: 0.1,
    });
    return () => {
      lenis.destroy();
    };
  }, []);

  // Render real Before/After effect preview for the active genre demo on the Hero Stage.
  useEffect(() => {
    let cancelled = false;
    const genre = activeGenre;
    if (heroAfterUrls[genre.id]) return;

    void (async () => {
      try {
        const bitmap = await loadBitmapFromUrl(genre.imageUrl);
        const layer = createLayer(genre.recommendedEffectId);
        const size = resolveCanvasSize(bitmap.width, bitmap.height, [layer]);
        const maxDim = 960;
        const scale = Math.min(1, maxDim / Math.max(size.width, size.height));
        const w = Math.max(1, Math.round(size.width * scale));
        const h = Math.max(1, Math.round(size.height * scale));
        const canvas = new OffscreenCanvas(w, h);

        await renderLayerStack({
          source: bitmap,
          layers: [layer],
          masksByLayerId: {},
          out: canvas,
        });

        const blob = await canvas.convertToBlob({ type: 'image/jpeg', quality: 0.88 });
        const url = URL.createObjectURL(blob);
        if (!cancelled) {
          setHeroAfterUrls((prev) => ({ ...prev, [genre.id]: url }));
        } else {
          URL.revokeObjectURL(url);
        }
      } catch {
        // Fallback to original image if OffscreenCanvas is unavailable in test env.
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [activeGenre, heroAfterUrls]);

  // Pre-generate real previews for live effects so hover reveal is immediate.
  useEffect(() => {
    let cancelled = false;
    const liveItems = TOOL_CATALOG.filter((t) => t.status === 'live' && t.effectId);
    void Promise.all(
      liveItems.map(async (item) => {
        if (!item.effectId) return;
        const url = await getEffectPreviewUrl(item.effectId);
        if (!cancelled && url) {
          setPreviewUrls((prev) => ({ ...prev, [item.effectId as string]: url }));
        }
      }),
    );
    return () => {
      cancelled = true;
    };
  }, []);

  // Smooth cursor-following lerp for desktop floating hover preview.
  useEffect(() => {
    if (!hoveredItem) return;
    let rafId = 0;

    const tick = () => {
      const cur = currentPosRef.current;
      const tgt = targetPosRef.current;
      cur.x += (tgt.x - cur.x) * 0.18;
      cur.y += (tgt.y - cur.y) * 0.18;

      const el = previewRef.current;
      if (el) {
        const cardW = 224;
        const cardH = 330;
        const pad = 16;
        const clampedX = Math.min(
          window.innerWidth - cardW - pad,
          Math.max(pad, cur.x + 20),
        );
        const clampedY = Math.min(
          window.innerHeight - cardH - pad,
          Math.max(pad, cur.y - 40),
        );
        el.style.transform = `translate3d(${clampedX}px, ${clampedY}px, 0)`;
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [hoveredItem]);

  const countsByKind = useMemo(() => {
    const counts: Record<KindFilter, number> = {
      all: TOOL_CATALOG.length,
      pixel: 0,
      type: 0,
      color: 0,
      distort: 0,
      overlay: 0,
    };
    for (const item of TOOL_CATALOG) {
      counts[item.kind]++;
    }
    return counts;
  }, []);

  const filteredTools = useMemo(() => {
    const q = query.trim().toLowerCase();
    const filtered = TOOL_CATALOG.filter((item) => {
      if (kindFilter !== 'all' && item.kind !== kindFilter) return false;
      if (!q) return true;
      return (
        item.name.toLowerCase().includes(q) ||
        item.makes.toLowerCase().includes(q) ||
        item.kind.toLowerCase().includes(q) ||
        item.indexNumber.includes(q)
      );
    });

    return [...filtered].sort((a, b) => {
      if (orderMode === 'az') return a.name.localeCompare(b.name);
      if (orderMode === 'phase') {
        return a.phase !== b.phase
          ? a.phase - b.phase
          : a.indexNumber.localeCompare(b.indexNumber);
      }
      if (a.status !== b.status) return a.status === 'live' ? -1 : 1;
      return a.indexNumber.localeCompare(b.indexNumber);
    });
  }, [kindFilter, orderMode, query]);

  const liveTools = useMemo(
    () => filteredTools.filter((t) => t.status === 'live'),
    [filteredTools],
  );

  // Keyboard navigation: type to filter, Enter opens first live match, Escape clears.
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const inInput = target?.tagName === 'INPUT' || target?.tagName === 'TEXTAREA';

      if (e.key === 'Escape') {
        setQuery('');
        setExpandedPlannedId(null);
        filterInputRef.current?.blur();
        return;
      }

      if (e.key === 'Enter' && liveTools.length > 0) {
        if (inInput || target === document.body) {
          e.preventDefault();
          onOpenTool(liveTools[0]);
        }
        return;
      }

      if (
        !inInput &&
        !e.metaKey &&
        !e.ctrlKey &&
        !e.altKey &&
        e.key.length === 1 &&
        /[a-z0-9\- ]/i.test(e.key)
      ) {
        filterInputRef.current?.focus();
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [liveTools, onOpenTool]);

  const handleRowPointerMove = (
    e: React.PointerEvent<HTMLElement>,
    item: ToolCatalogItem,
  ) => {
    if (e.pointerType !== 'mouse') return;
    targetPosRef.current = { x: e.clientX, y: e.clientY };
    if (!hoveredItem) {
      currentPosRef.current = { x: e.clientX, y: e.clientY };
    }
    if (hoveredItem?.id !== item.id) {
      setHoveredItem(item);
    }
  };

  const handleRandomLive = () => {
    const pool = TOOL_CATALOG.filter((t) => t.status === 'live');
    if (pool.length === 0) return;
    const pick = pool[Math.floor(Math.random() * pool.length)];
    onOpenTool(pick);
  };

  const handleOpenPrimaryStudio = () => {
    if (onOpenBlankStudio) {
      onOpenBlankStudio();
      return;
    }
    if (onOpenGenreDemo) {
      onOpenGenreDemo(activeGenre);
      return;
    }
    const firstLive = TOOL_CATALOG.find((t) => t.status === 'live');
    if (firstLive) onOpenTool(firstLive);
  };

  const handleGenreSelect = (genre: GenreDemoItem) => {
    if (onOpenGenreDemo) {
      onOpenGenreDemo(genre);
      return;
    }
    const match = TOOL_CATALOG.find((t) => t.effectId === genre.recommendedEffectId);
    if (match) onOpenTool(match);
  };

  const liveTotal = TOOL_CATALOG.filter((t) => t.status === 'live').length;

  return (
    <div className="min-h-screen bg-[var(--bg-page)] text-[var(--ink-primary)] flex flex-col">
      {/* Top Navigation */}
      <header className="sticky top-0 z-30 border-b border-[var(--border-hairline)] bg-[var(--bg-page)]/95 backdrop-blur-sm">
        <div className="w-full max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 h-16 flex items-center justify-between gap-4">
          <a href="#top" className="cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] rounded-md">
            <StylushLogo size={24} />
          </a>

          <nav aria-label="Primary" className="hidden md:flex items-center gap-7 text-sm font-medium text-[var(--ink-secondary)]">
            <a href="#genres" className="hover:text-[var(--ink-primary)] transition-colors cursor-pointer">
              Genres
            </a>
            <a href="#exports" className="hover:text-[var(--ink-primary)] transition-colors cursor-pointer">
              Exports
            </a>
            <a href="#catalog" className="hover:text-[var(--ink-primary)] transition-colors cursor-pointer">
              Effects ({liveTotal})
            </a>
          </nav>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={toggleTheme}
              className="min-h-[40px] px-3.5 rounded-full border border-[var(--border-strong)] font-mono text-xs text-[var(--ink-primary)] hover:bg-[var(--bg-surface)] transition-colors cursor-pointer"
            >
              {theme === 'paper' ? 'Darkroom' : 'Paper'}
            </button>
            <button
              type="button"
              onClick={handleOpenPrimaryStudio}
              className="min-h-[40px] px-4 rounded-md bg-[var(--ink-primary)] text-[var(--bg-page)] text-xs font-semibold hover:opacity-90 transition-opacity cursor-pointer"
            >
              Open studio
            </button>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section id="top" className="w-full max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 pt-12 pb-16 sm:pt-16 sm:pb-20 flex flex-col items-center gap-10">
        <div className="max-w-3xl text-center flex flex-col items-center gap-5">
          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full border border-[var(--border-hairline)] bg-[var(--bg-panel)] font-mono text-[11px] text-[var(--ink-secondary)]">
            <span className="w-2 h-2 rounded-full bg-[var(--status-live)]" aria-hidden="true" />
            <span>100% BROWSER-ONLY · NON-DESTRUCTIVE LAYERS</span>
          </div>

          <h1 className="font-display text-4xl sm:text-5xl lg:text-[60px] font-bold tracking-[-0.03em] leading-[1.05] text-[var(--ink-primary)]">
            Generative poster effects, built for real design handoff.
          </h1>

          <p className="text-base sm:text-lg text-[var(--ink-secondary)] leading-relaxed max-w-2xl">
            Transform portraits, architecture, and botanical photography with deterministic WebGL2 shaders, halftone grids, and kinetic type. Export layered PSD and SVG straight to Photoshop, Affinity, or Figma.
          </p>

          <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
            <button
              type="button"
              onClick={handleOpenPrimaryStudio}
              className="min-h-[44px] px-6 rounded-md bg-[var(--ink-primary)] text-[var(--bg-page)] text-sm font-semibold hover:opacity-90 transition-opacity cursor-pointer"
            >
              Launch studio
            </button>
            <a
              href="#catalog"
              className="min-h-[44px] px-6 inline-flex items-center rounded-md border border-[var(--border-strong)] bg-[var(--bg-panel)] text-sm font-medium text-[var(--ink-primary)] hover:bg-[var(--bg-surface)] transition-colors cursor-pointer"
            >
              Browse {TOOL_CATALOG.length} effects
            </a>
          </div>
        </div>

        {/* Interactive Before / After Hero Stage */}
        <div className="w-full rounded-2xl border border-[var(--border-strong)] bg-[var(--bg-panel)] overflow-hidden">
          <div className="px-4 py-3 border-b border-[var(--border-hairline)] flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-1.5" role="tablist" aria-label="Preview genre">
              {GENRE_DEMOS.map((g, idx) => {
                const active = idx === activeGenreIndex;
                return (
                  <button
                    key={g.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setActiveGenreIndex(idx)}
                    className={`min-h-[36px] px-3 rounded-md font-mono text-[11px] uppercase tracking-wider transition-colors cursor-pointer ${
                      active
                        ? 'bg-[var(--ink-primary)] text-[var(--bg-page)] font-semibold'
                        : 'text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] hover:bg-[var(--bg-surface)]'
                    }`}
                  >
                    {g.tag}
                  </button>
                );
              })}
            </div>

            <div className="flex items-center gap-3">
              <span className="hidden sm:inline font-mono text-[11px] text-[var(--ink-muted)]">
                {activeGenre.recommendedEffectLabel}
              </span>
              <button
                type="button"
                onClick={() => handleGenreSelect(activeGenre)}
                className="min-h-[36px] px-3 rounded-md border border-[var(--border-strong)] font-mono text-[11px] uppercase tracking-wider text-[var(--ink-primary)] hover:bg-[var(--bg-surface)] transition-colors cursor-pointer"
              >
                Open in Studio
              </button>
            </div>
          </div>

          <div className="relative w-full aspect-[16/10] sm:aspect-[16/8] bg-[var(--stage-bg)] select-none overflow-hidden">
            {/* After (Full background, revealed on right side) */}
            <img
              src={heroAfterUrls[activeGenre.id] ?? activeGenre.imageUrl}
              alt={`${activeGenre.tag} after Stylush ${activeGenre.recommendedEffectId} effect`}
              width={1200}
              height={750}
              fetchPriority="high"
              className="absolute inset-0 w-full h-full object-cover"
            />

            {/* Before (Clipped to left splitPercent) */}
            <div
              className="absolute inset-0 overflow-hidden"
              style={{ clipPath: `inset(0 ${100 - splitPercent}% 0 0)` }}
            >
              <img
                src={activeGenre.imageUrl}
                alt={`${activeGenre.tag} original source photograph`}
                width={1200}
                height={750}
                fetchPriority="high"
                className="w-full h-full object-cover"
              />
            </div>

            {/* Labels */}
            <span className="pointer-events-none absolute top-4 left-4 px-2.5 py-1 rounded-full border border-[var(--border-hairline)] bg-[var(--bg-elevated)]/90 font-mono text-[10px] uppercase tracking-wider text-[var(--ink-secondary)]">
              Before · Original
            </span>
            <span className="pointer-events-none absolute top-4 right-4 px-2.5 py-1 rounded-full bg-[var(--accent)] text-[var(--accent-contrast)] font-mono text-[10px] font-semibold uppercase tracking-wider">
              After · {activeGenre.recommendedEffectId}
            </span>

            {/* Split Divider */}
            <div
              className="pointer-events-none absolute top-0 bottom-0 w-0.5 bg-[var(--ink-primary)]"
              style={{ left: `${splitPercent}%` }}
            >
              <div className="absolute top-1/2 -translate-x-1/2 -translate-y-1/2 w-8 h-8 rounded-full border border-[var(--border-strong)] bg-[var(--bg-elevated)] text-[var(--ink-primary)] flex items-center justify-center font-mono text-xs">
                ↔
              </div>
            </div>

            {/* Accessible Range Input covering the stage for keyboard + pointer drag */}
            <input
              type="range"
              min={5}
              max={95}
              value={splitPercent}
              onChange={(e) => setSplitPercent(Number(e.target.value))}
              aria-label="Before and after comparison slider"
              className="absolute inset-0 w-full h-full opacity-0 cursor-ew-resize"
            />
          </div>
        </div>
      </section>

      {/* Section 01: Image Genres */}
      <section id="genres" className="border-t border-[var(--border-hairline)]">
        <div className="w-full max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 py-14 sm:py-16 space-y-8">
          <div className="space-y-2">
            <div className="font-mono text-xs uppercase tracking-widest text-[var(--accent)]">
              01 / IMAGE GENRES
            </div>
            <h2 className="font-display text-2xl sm:text-4xl font-bold tracking-[-0.02em]">
              Built for editorial, poster, and experimental photography.
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {GENRE_DEMOS.map((genre) => (
              <article
                key={genre.id}
                className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-panel)] p-4 flex flex-col gap-3.5"
              >
                <div className="rounded-lg overflow-hidden bg-[var(--bg-elevated)] aspect-[4/3]">
                  <img
                    src={genre.imageUrl}
                    alt={`${genre.tag} sample`}
                    width={600}
                    height={450}
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="font-mono text-[11px] uppercase tracking-wider text-[var(--accent)]">
                  {genre.tag}
                </div>
                <h3 className="font-display text-lg font-medium leading-snug">
                  {genre.title}
                </h3>
                <p className="text-xs text-[var(--ink-secondary)] leading-relaxed flex-1">
                  {genre.subtitle}
                </p>
                <div className="pt-2 border-t border-[var(--border-hairline)] flex items-center justify-between gap-2">
                  <span className="font-mono text-[10px] text-[var(--ink-muted)] truncate">
                    {genre.recommendedEffectLabel}
                  </span>
                  <button
                    type="button"
                    onClick={() => handleGenreSelect(genre)}
                    className="min-h-[36px] px-3 rounded-md border border-[var(--border-strong)] font-mono text-[10px] uppercase tracking-wider text-[var(--ink-primary)] hover:bg-[var(--bg-surface)] transition-colors shrink-0 cursor-pointer"
                  >
                    Try
                  </button>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* Section 02: Design Platform Handoff */}
      <section id="exports" className="border-t border-[var(--border-hairline)] bg-[var(--bg-panel)]">
        <div className="w-full max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 py-14 sm:py-16 space-y-6">
          <div className="space-y-2 max-w-3xl">
            <div className="font-mono text-xs uppercase tracking-widest text-[var(--accent)]">
              02 / DESIGN PLATFORM HANDOFF
            </div>
            <h2 className="font-display text-2xl sm:text-4xl font-bold tracking-[-0.02em]">
              Export layered PSD and editable SVG to Photoshop, Affinity, or Figma.
            </h2>
            <p className="text-sm sm:text-base text-[var(--ink-secondary)] leading-relaxed">
              Every effect renders deterministically on WebGL2 and Web Workers. Keep your original source intact and export multi-layer PSDs, grouped SVGs, print-ready PDFs, or high-DPI raster images.
            </p>
          </div>

          <div className="flex flex-wrap gap-2.5">
            {EXPORT_FORMATS.map((fmt) => (
              <span
                key={fmt}
                className="px-3.5 py-2 rounded-md border border-[var(--border-strong)] bg-[var(--bg-surface)] font-mono text-xs text-[var(--ink-primary)]"
              >
                {fmt}
              </span>
            ))}
          </div>
        </div>
      </section>

      {/* Section 03: Full Effect Catalog Index */}
      <section id="catalog" className="border-t border-[var(--border-hairline)] flex-1">
        <div className="w-full max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-14 grid grid-cols-1 md:grid-cols-[200px_minmax(0,1fr)] lg:grid-cols-[220px_minmax(0,1fr)_220px] gap-6 lg:gap-8">
          <aside className="flex flex-col justify-between gap-6">
            <div className="space-y-6">
              <div className="flex items-center gap-2">
                <span className="font-mono text-[11px] tracking-widest text-[var(--ink-muted)]">
                  03 / <DecryptedText text="INDEX" animateOn="view" speed={45} maxIterations={8} />
                </span>
              </div>

              <dl className="grid grid-cols-2 gap-y-1.5 font-mono text-[11px]">
                <dt className="text-[var(--ink-muted)]">TOOLS</dt>
                <dd className="text-right">{String(TOOL_CATALOG.length).padStart(2, '0')}</dd>
                <dt className="text-[var(--ink-muted)]">LIVE</dt>
                <dd className="text-right">{String(liveTotal).padStart(2, '0')}</dd>
                <dt className="text-[var(--ink-muted)]">RUNTIME</dt>
                <dd className="text-right">OFFLINE</dd>
                <dt className="text-[var(--ink-muted)]">PRICE</dt>
                <dd className="text-right">FREE</dd>
              </dl>

              <div className="space-y-2">
                <div className="font-mono text-[10px] uppercase tracking-widest text-[var(--ink-muted)]">
                  KIND
                </div>
                <div className="flex flex-wrap md:flex-col gap-1.5 md:gap-0.5">
                  {KIND_OPTIONS.map((opt) => {
                    const active = kindFilter === opt.value;
                    return (
                      <button
                        key={opt.value}
                        type="button"
                        onClick={() => setKindFilter(opt.value)}
                        className={`min-h-[44px] md:min-h-[30px] px-3 md:px-0 flex items-center justify-between gap-3 rounded-md md:rounded-none border md:border-0 md:border-b border-[var(--border-hairline)] font-mono text-[11px] tracking-wider transition-colors cursor-pointer ${
                          active
                            ? 'text-[var(--ink-primary)] font-semibold border-[var(--accent)] md:border-[var(--accent)]'
                            : 'text-[var(--ink-muted)] hover:text-[var(--ink-primary)]'
                        }`}
                      >
                        <span>{opt.label}</span>
                        <span>{String(countsByKind[opt.value]).padStart(2, '0')}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            <p className="hidden md:block font-mono text-[11px] leading-relaxed text-[var(--ink-muted)]">
              Every tool runs in your browser. Nothing is uploaded and nothing is
              stored. Exports are yours.
            </p>
          </aside>

          <main className="min-w-0 flex flex-col gap-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 flex-1 min-w-[240px] px-3.5 py-1.5 rounded-md border border-[var(--border-strong)] bg-[var(--bg-panel)] focus-within:ring-2 focus-within:ring-[var(--accent)]">
                <span className="font-mono text-[10px] uppercase tracking-widest text-[var(--ink-muted)] shrink-0">
                  FILTER
                </span>
                <span className="text-[var(--border-strong)]">|</span>
                <input
                  ref={filterInputRef}
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="SEARCH EFFECTS"
                  aria-label="Filter tools"
                  className="flex-1 min-w-0 min-h-[36px] bg-transparent text-xs font-mono text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)] focus:outline-none"
                />
                {query && (
                  <button
                    type="button"
                    onClick={() => setQuery('')}
                    className="min-h-[44px] sm:min-h-[32px] font-mono text-[10px] uppercase tracking-wider text-[var(--ink-muted)] hover:text-[var(--ink-primary)] px-2 rounded-md cursor-pointer"
                  >
                    CLEAR
                  </button>
                )}
                <Magnet padding={48} magnetStrength={3} maxOffset={6}>
                  <button
                    type="button"
                    onClick={handleRandomLive}
                    className="min-h-[44px] sm:min-h-[32px] px-3.5 rounded-md bg-[var(--ink-primary)] text-[var(--bg-page)] font-mono text-[10px] font-semibold uppercase tracking-wider hover:opacity-90 transition shrink-0 cursor-pointer"
                  >
                    RANDOM
                  </button>
                </Magnet>
              </div>
            </div>

            <div className="relative p-3 sm:p-5 rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-panel)]">
              <span className="pointer-events-none absolute top-0 left-0 w-3 h-3 border-t border-l border-[var(--border-strong)] rounded-tl-2xl" />
              <span className="pointer-events-none absolute top-0 right-0 w-3 h-3 border-t border-r border-[var(--border-strong)] rounded-tr-2xl" />
              <span className="pointer-events-none absolute bottom-0 left-0 w-3 h-3 border-b border-l border-[var(--border-strong)] rounded-bl-2xl" />
              <span className="pointer-events-none absolute bottom-0 right-0 w-3 h-3 border-b border-r border-[var(--border-strong)] rounded-br-2xl" />

              <div className="hidden sm:grid grid-cols-[44px_minmax(130px,180px)_minmax(0,1fr)_88px] gap-3 pb-2.5 border-b border-[var(--border-hairline)] font-mono text-[10px] uppercase tracking-widest text-[var(--ink-muted)]">
                <span>NO.</span>
                <span>TOOL</span>
                <span>MAKES</span>
                <span className="text-right">STATUS</span>
              </div>

              {filteredTools.length === 0 ? (
                <div className="py-12 text-center space-y-3">
                  <p className="font-mono text-xs text-[var(--ink-muted)]">
                    No tools match "{query}".
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setQuery('');
                      setKindFilter('all');
                    }}
                    className="min-h-[44px] px-4 rounded-md border border-[var(--border-strong)] font-mono text-[11px] uppercase tracking-wider hover:bg-[var(--bg-surface)] cursor-pointer"
                  >
                    Reset Filter
                  </button>
                </div>
              ) : (
                <ul
                  className="divide-y divide-[var(--border-hairline)]"
                  onPointerLeave={() => setHoveredItem(null)}
                >
                  {filteredTools.map((item) => {
                    const isLive = item.status === 'live';
                    const isExpanded = expandedPlannedId === item.id;
                    const thumbUrl = item.effectId ? previewUrls[item.effectId] : undefined;

                    return (
                      <li key={item.id}>
                        <button
                          type="button"
                          onClick={() => {
                            if (isLive) {
                              onOpenTool(item);
                            } else {
                              setExpandedPlannedId(isExpanded ? null : item.id);
                            }
                          }}
                          onPointerMove={(e) => handleRowPointerMove(e, item)}
                          onFocus={() => setHoveredItem(item)}
                          onBlur={() => setHoveredItem(null)}
                          className={`w-full min-h-[48px] py-3 px-1 sm:px-2 grid grid-cols-[36px_minmax(0,1fr)_auto] sm:grid-cols-[44px_minmax(130px,180px)_minmax(0,1fr)_88px] items-center gap-3 text-left rounded-md transition-colors hover:bg-[var(--bg-surface)]/70 cursor-pointer ${
                            isLive ? '' : 'opacity-70 hover:opacity-100'
                          }`}
                        >
                          <span className="font-mono text-[11px] text-[var(--ink-muted)]">
                            {item.indexNumber}
                          </span>

                          <span className="font-display text-xs sm:text-[13px] font-semibold tracking-wide text-[var(--ink-primary)] truncate">
                            {item.name}
                          </span>

                          <span className="hidden sm:block text-xs text-[var(--ink-secondary)] truncate">
                            {item.makes}
                          </span>

                          <span className="flex justify-end">
                            {isLive ? (
                              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full border border-[var(--border-strong)] bg-[var(--bg-surface)] text-[var(--ink-primary)] font-mono text-[10px] font-semibold uppercase tracking-wider">
                                <span className="w-1.5 h-1.5 rounded-full bg-[var(--status-live)]" />
                                LIVE
                              </span>
                            ) : (
                              <span className="px-2.5 py-0.5 rounded-full border border-[var(--border-hairline)] font-mono text-[10px] uppercase tracking-wider text-[var(--ink-muted)]">
                                SOON · P{item.phase}
                              </span>
                            )}
                          </span>
                        </button>

                        {isLive && thumbUrl && (
                          <div className="sm:hidden pb-3 pl-10 pr-2 flex items-center gap-3">
                            <img
                              src={thumbUrl}
                              alt={`${item.name} preview`}
                              width={56}
                              height={64}
                              className="w-14 h-16 object-cover rounded-md border border-[var(--border-hairline)] shrink-0"
                            />
                            <span className="text-xs text-[var(--ink-secondary)] leading-snug">
                              {item.makes}
                            </span>
                          </div>
                        )}

                        {!isLive && isExpanded && (
                          <div className="pb-3 pl-10 sm:pl-14 pr-2 font-mono text-[11px] text-[var(--ink-muted)]">
                            Scheduled for Phase {item.phase} ({item.kind}), runs 100%
                            client-side when shipped.
                          </div>
                        )}
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>

            <div className="hidden sm:flex items-center justify-center gap-3 font-mono text-[10px] tracking-widest text-[var(--ink-muted)] uppercase">
              <span>TYPE · FILTER</span>
              <span>·</span>
              <span>ENTER · OPEN FIRST LIVE</span>
              <span>·</span>
              <span>ESC · CLEAR</span>
            </div>
          </main>

          <aside className="flex flex-col justify-between gap-6 md:col-span-2 lg:col-span-1">
            <div className="space-y-6">
              <div className="space-y-2">
                <div className="font-mono text-[10px] uppercase tracking-widest text-[var(--ink-muted)] lg:text-right">
                  INDEX
                </div>
                <dl className="grid grid-cols-2 gap-y-1.5 font-mono text-[11px]">
                  <dt className="text-[var(--ink-muted)]">SHOWING</dt>
                  <dd className="text-right">
                    {String(filteredTools.length).padStart(2, '0')} /{' '}
                    {String(TOOL_CATALOG.length).padStart(2, '0')}
                  </dd>
                  <dt className="text-[var(--ink-muted)]">KIND</dt>
                  <dd className="text-right uppercase">{kindFilter}</dd>
                  <dt className="text-[var(--ink-muted)]">ORDER</dt>
                  <dd className="text-right uppercase">{orderMode}</dd>
                  <dt className="text-[var(--ink-muted)]">MATCH</dt>
                  <dd className="text-right truncate">{query || 'ALL'}</dd>
                </dl>
              </div>

              <div className="space-y-2">
                <div className="font-mono text-[10px] uppercase tracking-widest text-[var(--ink-muted)] lg:text-right">
                  ORDER
                </div>
                <div className="flex flex-wrap lg:justify-end gap-1.5">
                  {(
                    [
                      { value: 'live', label: 'LIVE' },
                      { value: 'az', label: 'A-Z' },
                      { value: 'phase', label: 'PHASE' },
                    ] as const
                  ).map((opt) => {
                    const active = orderMode === opt.value;
                    return (
                      <button
                        key={opt.value}
                        type="button"
                        onClick={() => setOrderMode(opt.value)}
                        className={`min-h-[44px] sm:min-h-[30px] px-3 rounded-md font-mono text-[10px] uppercase tracking-wider border transition cursor-pointer ${
                          active
                            ? 'bg-[var(--ink-primary)] text-[var(--bg-page)] border-[var(--ink-primary)] font-semibold'
                            : 'border-[var(--border-strong)] text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
                        }`}
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            <div className="space-y-1 lg:text-right">
              <div className="font-mono text-[10px] uppercase tracking-widest text-[var(--ink-muted)]">
                ABOUT
              </div>
              <p className="font-mono text-[11px] leading-relaxed text-[var(--ink-muted)]">
                Browser-only graphic tools for poster designers. Non-destructive
                layers, deterministic seeds.
              </p>
            </div>
          </aside>
        </div>
      </section>

      <footer className="border-t border-[var(--border-hairline)] bg-[var(--bg-panel)]">
        <div className="w-full max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 py-6 flex flex-wrap items-center justify-between gap-4 font-mono text-[11px] text-[var(--ink-muted)]">
          <span>STYLUSH · GENERATIVE GRAPHIC-EFFECT STUDIO</span>
          <span>CLIENT-SIDE WEBGL2 · ZERO TELEMETRY</span>
        </div>
      </footer>

      {hoveredItem && (
        <div
          ref={previewRef}
          className="hidden md:block fixed top-0 left-0 z-40 w-56 pointer-events-none"
          style={{ willChange: 'transform' }}
        >
          <GlareHover
            width="100%"
            background="var(--bg-elevated)"
            borderRadius="16px"
            borderColor="var(--border-strong)"
            glareOpacity={0.22}
            intro
            className="w-full"
          >
            {hoveredItem.status === 'live' &&
            hoveredItem.effectId &&
            previewUrls[hoveredItem.effectId] ? (
              <div className="w-full bg-[var(--stage-bg)]">
                <img
                  src={previewUrls[hoveredItem.effectId]}
                  alt={`${hoveredItem.name} live preview`}
                  width={224}
                  height={298}
                  className="w-full aspect-[3/4] object-cover block"
                />
                <div className="px-2.5 py-2 border-t border-[var(--border-hairline)] flex items-center justify-between font-mono text-[10px]">
                  <span className="font-semibold text-[var(--ink-primary)] truncate">
                    {hoveredItem.indexNumber} · {hoveredItem.name}
                  </span>
                  <span className="text-[var(--status-live)] shrink-0">OPEN</span>
                </div>
              </div>
            ) : (
              <div className="w-full p-3.5 space-y-2">
                <div className="flex items-center justify-between font-mono text-[10px] text-[var(--ink-muted)]">
                  <span>
                    {hoveredItem.indexNumber} · {hoveredItem.kind.toUpperCase()}
                  </span>
                  <span>PHASE {hoveredItem.phase}</span>
                </div>
                <div className="font-display text-xs font-semibold text-[var(--ink-primary)]">
                  {hoveredItem.name}
                </div>
                <p className="text-xs text-[var(--ink-secondary)] leading-relaxed">
                  {hoveredItem.makes}
                </p>
              </div>
            )}
          </GlareHover>
        </div>
      )}
    </div>
  );
}
