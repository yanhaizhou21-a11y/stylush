import Lenis from 'lenis';
import 'lenis/dist/lenis.css';
import { MotionConfig } from 'motion/react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { StylushMark } from '@/components/StylushLogo';
import { getEffectPreviewUrl } from '../catalog/previewGenerator';
import { TOOL_CATALOG, type ToolCatalogItem } from '../catalog/toolCatalog';
import { GENRE_DEMOS, type GenreDemoItem } from '../core/demoCatalog';
import type { EffectCategory } from '../core/types';
import { useStudioStore } from '../state/studioStore';
import { DiagonalNavOverlay, type LandingTheme } from './landing/DiagonalNavOverlay';
import { LiquidGlassPill } from './landing/LiquidGlassPill';
import { PhotoRowShowcase } from './landing/PhotoRowShowcase';
import { SeededGrainOverlay } from './landing/SeededGrainOverlay';
import { WebGLHeroCanvas } from './landing/WebGLHeroCanvas';

type KindFilter = 'all' | EffectCategory;

interface IndexViewProps {
  onOpenTool: (item: ToolCatalogItem) => void;
  onOpenBlankStudio?: () => void;
  onOpenGenreDemo?: (genre: GenreDemoItem) => void;
  onOpenNaturePlate?: (plate: {
    effectId: string;
    imageUrl: string;
    title: string;
  }) => void;
}

const GITHUB_REPO_URL = 'https://github.com/yanhaizhou21-a11y/stylush';
const GITHUB_DOCS_URL = 'https://github.com/yanhaizhou21-a11y/stylush/blob/main/docs/README.md';

const HERO_NATURE_IMAGES: ReadonlyArray<string> = [
  '/demos/landing/nature-01.jpg',
  '/demos/landing/nature-02.jpg',
  '/demos/landing/nature-03.jpg',
  '/demos/landing/nature-04.jpg',
];

const HERO_PLATE_META: ReadonlyArray<{ label: string; effectId: string }> = [
  { label: '01 / SUNLIT PINE', effectId: 'halftone' },
  { label: '02 / ALPINE LIGHT', effectId: 'swissGrid' },
  { label: '03 / CANOPY STUDY', effectId: 'risograph' },
  { label: '04 / QUIET HORIZON', effectId: 'dither' },
];

const KIND_OPTIONS: ReadonlyArray<{ value: KindFilter; label: string }> = [
  { value: 'all', label: 'All' },
  { value: 'pixel', label: 'Pixel' },
  { value: 'type', label: 'Type' },
  { value: 'color', label: 'Color' },
  { value: 'distort', label: 'Distort' },
  { value: 'overlay', label: 'Overlay' },
];

const THEME_OPTIONS: ReadonlyArray<{ value: LandingTheme; label: string }> = [
  { value: 'video', label: 'Tannery' },
  { value: 'light', label: 'Light' },
  { value: 'dark', label: 'Dark' },
];

export function IndexView({
  onOpenTool,
  onOpenBlankStudio,
  onOpenGenreDemo,
  onOpenNaturePlate,
}: IndexViewProps) {
  const studioTheme = useStudioStore((s) => s.theme);
  const toggleStudioTheme = useStudioStore((s) => s.toggleTheme);

  const [landingTheme, setLandingTheme] = useState<LandingTheme>('video');
  const [navOpen, setNavOpen] = useState(false);
  const [plateFullscreen, setPlateFullscreen] = useState(false);
  const [heroRevealed, setHeroRevealed] = useState(false);
  const [activePlateIndex, setActivePlateIndex] = useState(0);

  const [kindFilter, setKindFilter] = useState<KindFilter>('all');
  const [query, setQuery] = useState('');
  const [hoveredItem, setHoveredItem] = useState<ToolCatalogItem | null>(null);
  const [previewUrls, setPreviewUrls] = useState<Record<string, string>>({});

  const navTriggerRef = useRef<HTMLButtonElement | null>(null);
  const filterInputRef = useRef<HTMLInputElement | null>(null);
  const previewRef = useRef<HTMLDivElement | null>(null);
  const lenisRef = useRef<Lenis | null>(null);
  const scrollVelocityRef = useRef(0);
  const targetPosRef = useRef({ x: 0, y: 0 });
  const currentPosRef = useRef({ x: 0, y: 0 });

  const activePlate = HERO_PLATE_META[activePlateIndex] ?? HERO_PLATE_META[0];
  const activeGenre = GENRE_DEMOS[activePlateIndex] ?? GENRE_DEMOS[0];
  const liveTools = useMemo(
    () => TOOL_CATALOG.filter((t) => t.status === 'live'),
    [],
  );

  // Trigger hero masked line reveal on mount
  useEffect(() => {
    const id = requestAnimationFrame(() => setHeroRevealed(true));
    return () => cancelAnimationFrame(id);
  }, []);

  // Sync documentElement data-theme while on landing
  useEffect(() => {
    const root = document.documentElement;
    root.setAttribute('data-theme', landingTheme);
    const metaTheme = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]');
    if (metaTheme) {
      metaTheme.content =
        landingTheme === 'video' ? '#0b0a09' : landingTheme === 'dark' ? '#000000' : '#f9f9f9';
    }
    return () => {
      root.removeAttribute('data-theme');
    };
  }, [landingTheme]);

  const handleSelectTheme = (next: LandingTheme) => {
    setLandingTheme(next);
    if (next === 'light' && studioTheme !== 'paper') {
      toggleStudioTheme();
    } else if (next === 'dark' && studioTheme !== 'darkroom') {
      toggleStudioTheme();
    }
  };

  // Single Lenis smooth-scroll bus feeding velocity into WebGLHeroCanvas
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      return;
    }
    const lenis = new Lenis({
      autoRaf: true,
      smoothWheel: true,
      lerp: 0.085,
    });
    lenisRef.current = lenis;
    lenis.on('scroll', (e: { velocity?: number }) => {
      scrollVelocityRef.current = typeof e.velocity === 'number' ? e.velocity : 0;
    });

    return () => {
      lenisRef.current = null;
      scrollVelocityRef.current = 0;
      lenis.destroy();
    };
  }, []);

  // Pause Lenis cleanly whenever fullscreen overlay or nav is open
  useEffect(() => {
    const lenis = lenisRef.current;
    if (!lenis) return;
    if (navOpen || plateFullscreen) {
      lenis.stop();
    } else {
      lenis.start();
    }
  }, [navOpen, plateFullscreen]);

  // Pre-generate live previews for the 43-tool hover index
  useEffect(() => {
    let cancelled = false;
    void Promise.all(
      liveTools.map(async (item) => {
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
  }, [liveTools]);

  // Smooth cursor-following artwork preview on index hover
  useEffect(() => {
    if (!hoveredItem) return;
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let rafId = 0;

    const tick = () => {
      const cur = currentPosRef.current;
      const tgt = targetPosRef.current;
      if (reducedMotion) {
        cur.x = tgt.x;
        cur.y = tgt.y;
      } else {
        cur.x += (tgt.x - cur.x) * 0.18;
        cur.y += (tgt.y - cur.y) * 0.18;
      }

      const el = previewRef.current;
      if (el) {
        const cardW = 224;
        const cardH = 312;
        const pad = 16;
        const clampedX = Math.min(window.innerWidth - cardW - pad, Math.max(pad, cur.x + 22));
        const clampedY = Math.min(window.innerHeight - cardH - pad, Math.max(pad, cur.y - 44));
        el.style.transform = `translate3d(${clampedX}px, ${clampedY}px, 0)`;
      }
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [hoveredItem]);

  const filteredTools = useMemo(() => {
    const q = query.trim().toLowerCase();
    return liveTools.filter((item) => {
      if (kindFilter !== 'all' && item.kind !== kindFilter) return false;
      if (!q) return true;
      return (
        item.name.toLowerCase().includes(q) ||
        item.kind.toLowerCase().includes(q) ||
        item.indexNumber.toLowerCase().includes(q)
      );
    });
  }, [kindFilter, query, liveTools]);

  // Minimal keyboard shortcuts for index filtering
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (navOpen || plateFullscreen) return;
      const target = e.target as HTMLElement | null;
      const inInput = target?.tagName === 'INPUT' || target?.tagName === 'TEXTAREA';

      if (e.key === '/' && !inInput) {
        e.preventDefault();
        filterInputRef.current?.focus();
        return;
      }
      if (e.key === 'Escape' && inInput) {
        setQuery('');
        filterInputRef.current?.blur();
        return;
      }
      if (e.key === 'Enter' && inInput && filteredTools[0]) {
        e.preventDefault();
        onOpenTool(filteredTools[0]);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [filteredTools, navOpen, plateFullscreen, onOpenTool]);

  const handleOpenEffectId = (effectId: string) => {
    const found = TOOL_CATALOG.find((t) => t.effectId === effectId);
    if (found) {
      onOpenTool(found);
      return;
    }
    onOpenBlankStudio?.();
  };

  const handleNavigateSection = (sectionId: string) => {
    window.setTimeout(() => {
      const el = document.getElementById(sectionId);
      if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 180);
  };

  return (
    <MotionConfig reducedMotion="user">
      <div
        data-theme={landingTheme}
        className="min-h-screen bg-[var(--bg-page)] text-[var(--ink-primary)] font-sans selection:bg-[var(--ink-primary)] selection:text-[var(--bg-page)]"
      >
        <SeededGrainOverlay />

        {/* Nav 07: Diagonal Full-Screen Overlay */}
        <DiagonalNavOverlay
          open={navOpen}
          onClose={() => setNavOpen(false)}
          triggerRef={navTriggerRef}
          landingTheme={landingTheme}
          onSelectTheme={handleSelectTheme}
          onLaunchStudio={() => {
            if (onOpenBlankStudio) {
              onOpenBlankStudio();
            } else if (liveTools[0]) {
              onOpenTool(liveTools[0]);
            }
          }}
          onNavigateSection={handleNavigateSection}
        />

        {/* Floating Minimal Top Bar with Real Apple Liquid Glass Logo Bezel */}
        <header className="fixed top-0 inset-x-0 z-40 px-5 sm:px-9 py-4 flex items-center justify-between gap-4 pointer-events-none">
          <LiquidGlassPill
            as="button"
            onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
            ariaLabel="Scroll to top"
            className="pointer-events-auto btn-press min-h-[44px] px-4 text-[#f5f2eb] cursor-pointer"
          >
            <StylushMark size={20} />
            <span className="font-display text-[14px] font-semibold tracking-[-0.02em]">
              Stylush
            </span>
          </LiquidGlassPill>

          <div className="pointer-events-auto flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => {
                if (onOpenBlankStudio) {
                  onOpenBlankStudio();
                } else if (liveTools[0]) {
                  onOpenTool(liveTools[0]);
                }
              }}
              className="btn-press hidden sm:inline-flex items-center min-h-[44px] px-5 rounded-full bg-[#f5f2eb] text-[#0b0a09] text-[13px] font-semibold hover:opacity-90 cursor-pointer"
            >
              Launch studio
            </button>

            <LiquidGlassPill
              as="button"
              buttonRef={navTriggerRef}
              onClick={() => setNavOpen(true)}
              ariaExpanded={navOpen}
              ariaLabel="Open navigation menu"
              className="btn-press min-h-[44px] px-4 text-[#f5f2eb] text-[13px] font-medium cursor-pointer"
            >
              <span>Menu</span>
              <span className="flex flex-col gap-1 w-3.5" aria-hidden="true">
                <span className="h-[1.5px] w-full bg-current rounded-full" />
                <span className="h-[1.5px] w-full bg-current rounded-full" />
              </span>
            </LiquidGlassPill>
          </div>
        </header>

        {/* Main Shell (tilts diagonally when Nav 07 opens) */}
        <div className={`landing-shell ${navOpen ? 'is-nav-open' : ''}`}>
          {/* ACT 1: Full-Viewport OGL WebGL2 Nature Hero */}
          <section
            aria-label="Stylush hero"
            className="relative min-h-[100dvh] flex flex-col justify-end overflow-hidden bg-[#0b0a09] text-[#f5f2eb]"
          >
            <WebGLHeroCanvas
              images={HERO_NATURE_IMAGES}
              activeIndex={activePlateIndex}
              scrollVelocityRef={scrollVelocityRef}
            />

            {/* Subtle bottom vignette so colossal Manrope type stays crystal clear */}
            <div
              aria-hidden="true"
              className="absolute inset-0 z-[2] pointer-events-none"
              style={{
                background:
                  'linear-gradient(180deg, rgba(11,10,9,0.28) 0%, rgba(11,10,9,0.06) 44%, rgba(11,10,9,0.82) 100%)',
              }}
            />

            {/* Colossal bottom headline + plate switchers */}
            <div className="relative z-10 px-5 sm:px-9 pb-7 sm:pb-10 pt-28 flex flex-col lg:flex-row lg:items-end justify-between gap-8">
              <h1
                className={`font-display leading-[0.88] tracking-[-0.048em] max-w-[11ch] ${
                  heroRevealed ? 'is-revealed' : ''
                }`}
                style={{ fontSize: 'clamp(3.3rem, 10.5vw, 9.2rem)' }}
              >
                <span className="line-mask">
                  <span className="line-mask-inner font-semibold">Generative</span>
                </span>
                <span className="line-mask">
                  <span
                    className="line-mask-inner font-light text-white/90"
                    style={{ transitionDelay: '70ms' }}
                  >
                    poster studio.
                  </span>
                </span>
              </h1>

              <div className="flex flex-col items-start lg:items-end gap-4 shrink-0">
                <div
                  className="inline-flex items-center gap-1.5"
                  role="tablist"
                  aria-label="Hero nature plate"
                >
                  {HERO_PLATE_META.map((plate, idx) => {
                    const active = idx === activePlateIndex;
                    return (
                      <button
                        key={plate.label}
                        type="button"
                        role="tab"
                        aria-selected={active}
                        onClick={() => setActivePlateIndex(idx)}
                        className={`btn-press min-w-[44px] min-h-[44px] rounded-full font-mono text-[11px] tracking-[0.06em] border cursor-pointer ${
                          active
                            ? 'bg-[#f5f2eb] text-[#0b0a09] border-[#f5f2eb] font-semibold'
                            : 'bg-black/35 text-white/85 border-white/25 hover:border-white/60 backdrop-blur-sm'
                        }`}
                      >
                        {String(idx + 1).padStart(2, '0')}
                      </button>
                    );
                  })}
                </div>

                <button
                  type="button"
                  onClick={() => {
                    if (onOpenGenreDemo) {
                      onOpenGenreDemo(activeGenre);
                    } else {
                      handleOpenEffectId(activePlate.effectId);
                    }
                  }}
                  className="btn-press min-h-[44px] px-6 rounded-full bg-[#f5f2eb] text-[#0b0a09] text-[13px] font-semibold hover:opacity-90 cursor-pointer"
                >
                  Open studio
                </button>
              </div>
            </div>

            {/* Bottom 1-line telemetry hairline */}
            <div className="relative z-10 px-5 sm:px-9 py-3.5 border-t border-white/12 flex items-center justify-between gap-4 font-mono text-[11px] uppercase tracking-[0.08em] text-white/70">
              <div className="flex items-center gap-5">
                <span>{liveTools.length} EFFECTS</span>
                <span className="hidden sm:inline">{activePlate.label}</span>
              </div>
              <a
                href="#studies"
                onClick={(e) => {
                  e.preventDefault();
                  handleNavigateSection('studies');
                }}
                className="hover:text-white transition-colors"
              >
                Scroll ↓
              </a>
            </div>
          </section>

          {/* ACT 2: Sticky Scroll-Scrubbed Photo Row + Video-Accurate Fullscreen FLIP */}
          <PhotoRowShowcase
            onOpenEffectId={handleOpenEffectId}
            onOpenNaturePlate={onOpenNaturePlate}
            onFullscreenChange={setPlateFullscreen}
          />

          {/* ACT 3: Quiet Visual Effect Index (43 live tools) */}
          <section
            id="index"
            aria-labelledby="index-heading"
            className="py-16 sm:py-24 px-5 sm:px-9 border-t border-[var(--border-hairline)]"
          >
            <div className="max-w-[1440px] mx-auto space-y-8">
              <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
                <div className="flex items-baseline gap-4">
                  <span className="font-mono text-[11px] uppercase tracking-[0.08em] text-[var(--ink-muted)]">
                    02
                  </span>
                  <h2
                    id="index-heading"
                    className="font-display font-medium tracking-[-0.03em] leading-none text-[var(--ink-primary)]"
                    style={{ fontSize: 'clamp(22px, 2.4vw, 32px)' }}
                  >
                    Effect index
                  </h2>
                  <span className="font-mono text-[11px] uppercase tracking-[0.08em] text-[var(--ink-muted)]">
                    ({String(filteredTools.length).padStart(2, '0')})
                  </span>
                </div>

                <div className="flex flex-wrap items-center gap-3">
                  <div
                    className="flex flex-wrap items-center gap-1"
                    role="tablist"
                    aria-label="Filter effects by category"
                  >
                    {KIND_OPTIONS.map((opt) => {
                      const active = kindFilter === opt.value;
                      return (
                        <button
                          key={opt.value}
                          type="button"
                          role="tab"
                          aria-selected={active}
                          onClick={() => setKindFilter(opt.value)}
                          className={`btn-press min-h-[44px] sm:min-h-[36px] px-3.5 rounded-full font-mono text-[11px] uppercase tracking-[0.06em] border cursor-pointer ${
                            active
                              ? 'bg-[var(--ink-primary)] text-[var(--bg-page)] border-[var(--ink-primary)] font-semibold'
                              : 'bg-transparent text-[var(--ink-secondary)] border-[var(--border-hairline)] hover:border-[var(--border-strong)] hover:text-[var(--ink-primary)]'
                          }`}
                        >
                          {opt.label}
                        </button>
                      );
                    })}
                  </div>

                  <input
                    ref={filterInputRef}
                    type="search"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder="Filter (/)"
                    aria-label="Filter effects"
                    className="min-h-[44px] sm:min-h-[36px] w-full sm:w-48 px-3.5 rounded-full border border-[var(--border-strong)] bg-transparent text-[13px] text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)] focus:outline-none focus:border-[var(--ink-primary)]"
                  />
                </div>
              </div>

              {filteredTools.length === 0 ? (
                <div className="py-12 border-t border-[var(--border-hairline)] flex flex-wrap items-center justify-between gap-4">
                  <span className="font-mono text-[12px] text-[var(--ink-muted)]">
                    No effects match "{query}".
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setQuery('');
                      setKindFilter('all');
                    }}
                    className="btn-press min-h-[44px] px-4 rounded-full border border-[var(--border-strong)] font-mono text-[11px] uppercase tracking-[0.08em] text-[var(--ink-primary)] cursor-pointer"
                  >
                    Reset
                  </button>
                </div>
              ) : (
                <div
                  className="border-t border-[var(--border-hairline)] divide-y divide-[var(--border-hairline)]"
                  onMouseLeave={() => setHoveredItem(null)}
                >
                  {filteredTools.map((item) => (
                    <button
                      key={item.slug}
                      type="button"
                      onClick={() => onOpenTool(item)}
                      onMouseEnter={(e) => {
                        targetPosRef.current = { x: e.clientX, y: e.clientY };
                        currentPosRef.current = { x: e.clientX, y: e.clientY };
                        setHoveredItem(item);
                      }}
                      onMouseMove={(e) => {
                        targetPosRef.current = { x: e.clientX, y: e.clientY };
                      }}
                      onFocus={() => setHoveredItem(item)}
                      onBlur={() => setHoveredItem(null)}
                      className="group w-full py-3.5 sm:py-4 flex items-center justify-between gap-4 text-left hover:bg-[var(--bg-surface)]/50 transition-colors px-2 -mx-2 rounded-md cursor-pointer"
                    >
                      <div className="flex items-baseline gap-4 sm:gap-8 min-w-0">
                        <span className="font-mono text-[11px] tracking-[0.08em] text-[var(--ink-muted)] w-8 shrink-0">
                          {item.indexNumber}
                        </span>
                        <span
                          className="font-display font-medium tracking-[-0.03em] text-[var(--ink-primary)] truncate group-hover:translate-x-1 transition-transform duration-200"
                          style={{ fontSize: 'clamp(20px, 2.2vw, 30px)' }}
                        >
                          {item.name}
                        </span>
                      </div>

                      <div className="flex items-center gap-5 shrink-0 font-mono text-[11px] uppercase tracking-[0.08em]">
                        <span className="text-[var(--ink-muted)] hidden sm:inline">
                          {item.kind}
                        </span>
                        <span className="text-[var(--ink-secondary)] group-hover:text-[var(--ink-primary)]">
                          ↗
                        </span>
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </div>
          </section>

          {/* 1-line Colophon */}
          <footer className="px-5 sm:px-9 py-6 border-t border-[var(--border-hairline)]">
            <div className="max-w-[1440px] mx-auto flex flex-wrap items-center justify-between gap-4">
              <div className="font-mono text-[11px] uppercase tracking-[0.08em] text-[var(--ink-muted)] flex items-center gap-3">
                <span className="text-[var(--ink-primary)] font-semibold">Stylush</span>
                <span>MIT</span>
              </div>

              <div
                className="inline-flex items-center gap-1 p-1 rounded-full border border-[var(--border-hairline)]"
                role="group"
                aria-label="Surface theme"
              >
                {THEME_OPTIONS.map((opt) => {
                  const active = landingTheme === opt.value;
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      aria-pressed={active}
                      onClick={() => handleSelectTheme(opt.value)}
                      className={`btn-press min-h-[44px] sm:min-h-[32px] px-3 rounded-full font-mono text-[11px] uppercase tracking-[0.06em] cursor-pointer ${
                        active
                          ? 'bg-[var(--ink-primary)] text-[var(--bg-page)] font-semibold'
                          : 'bg-transparent text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
                      }`}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>

              <div className="font-mono text-[11px] uppercase tracking-[0.08em] text-[var(--ink-secondary)] flex items-center gap-5">
                <a
                  href={GITHUB_REPO_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hover:text-[var(--ink-primary)] transition-colors"
                >
                  GitHub ↗
                </a>
                <a
                  href={GITHUB_DOCS_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hover:text-[var(--ink-primary)] transition-colors"
                >
                  Docs ↗
                </a>
              </div>
            </div>
          </footer>
        </div>

        {/* Desktop floating artwork hover preview */}
        {hoveredItem && hoveredItem.effectId && previewUrls[hoveredItem.effectId] && (
          <div
            ref={previewRef}
            aria-hidden="true"
            className="hidden lg:block fixed top-0 left-0 z-40 w-[224px] rounded-xl overflow-hidden border border-[var(--border-strong)] bg-[var(--bg-elevated)] pointer-events-none level-3-popover"
            style={{ willChange: 'transform' }}
          >
            <img
              src={previewUrls[hoveredItem.effectId]}
              alt=""
              width={224}
              height={298}
              className="w-full aspect-[3/4] object-cover block bg-[var(--stage-bg)]"
            />
            <div className="px-3 py-2 flex items-center justify-between font-mono text-[10px] uppercase tracking-[0.08em] text-[var(--ink-primary)]">
              <span className="truncate">{hoveredItem.name}</span>
              <span style={{ color: 'var(--accent)' }}>{hoveredItem.indexNumber}</span>
            </div>
          </div>
        )}
      </div>
    </MotionConfig>
  );
}
