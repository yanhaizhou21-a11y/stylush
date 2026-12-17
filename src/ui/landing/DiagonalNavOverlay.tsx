import { useEffect, useRef, useState } from 'react';
import { StylushMark } from '@/components/StylushLogo';

export type LandingTheme = 'video' | 'light' | 'dark';

interface NavRouteItem {
  id: 'studio' | 'studies' | 'index' | 'docs';
  index: string;
  label: string;
  caption: string;
  effectId: string;
  fallbackImg: string;
  externalHref?: string;
}

const GITHUB_DOCS_URL = 'https://github.com/yanhaizhou21-a11y/stylush#readme';

const NAV_ROUTES: ReadonlyArray<NavRouteItem> = [
  {
    id: 'studio',
    index: '01',
    label: 'Studio',
    caption: '01 / WEBGL2 WORKBENCH',
    effectId: 'halftone',
    fallbackImg: '/demos/landing/nature-01.jpg',
  },
  {
    id: 'studies',
    index: '02',
    label: 'Studies',
    caption: '02 / POSTER PLATES',
    effectId: 'swissGrid',
    fallbackImg: '/demos/landing/nature-02.jpg',
  },
  {
    id: 'index',
    index: '03',
    label: 'Index',
    caption: '03 / 43 LIVE TOOLS',
    effectId: 'risograph',
    fallbackImg: '/demos/landing/nature-03.jpg',
  },
  {
    id: 'docs',
    index: '04',
    label: 'Docs',
    caption: '04 / GITHUB SPEC',
    effectId: 'chromeType',
    fallbackImg: '/demos/landing/nature-04.jpg',
    externalHref: GITHUB_DOCS_URL,
  },
];

const THEME_OPTIONS: ReadonlyArray<{ value: LandingTheme; label: string }> = [
  { value: 'video', label: 'Tannery' },
  { value: 'light', label: 'Light' },
  { value: 'dark', label: 'Dark' },
];

interface DiagonalNavOverlayProps {
  open: boolean;
  onClose: () => void;
  triggerRef: React.RefObject<HTMLButtonElement | null>;
  landingTheme: LandingTheme;
  onSelectTheme: (theme: LandingTheme) => void;
  onLaunchStudio: () => void;
  onNavigateSection: (sectionId: string) => void;
}

export function DiagonalNavOverlay({
  open,
  onClose,
  triggerRef,
  landingTheme,
  onSelectTheme,
  onLaunchStudio,
  onNavigateSection,
}: DiagonalNavOverlayProps) {
  const [activeIndex, setActiveIndex] = useState(0);
  const [prevIndex, setPrevIndex] = useState<number | null>(null);
  const closeBtnRef = useRef<HTMLButtonElement | null>(null);
  const wasOpenRef = useRef(false);

  const handleSelectPreview = (nextIdx: number) => {
    if (nextIdx === activeIndex) return;
    setPrevIndex(activeIndex);
    setActiveIndex(nextIdx);
  };

  useEffect(() => {
    if (open) {
      wasOpenRef.current = true;
      const prevOverflow = document.body.style.overflow;
      document.body.style.overflow = 'hidden';

      const focusTimer = window.setTimeout(() => {
        closeBtnRef.current?.focus();
      }, 120);

      const onKeyDown = (e: KeyboardEvent) => {
        if (e.key === 'Escape') {
          e.preventDefault();
          onClose();
        }
      };

      window.addEventListener('keydown', onKeyDown);
      return () => {
        window.clearTimeout(focusTimer);
        window.removeEventListener('keydown', onKeyDown);
        document.body.style.overflow = prevOverflow;
      };
    }

    if (wasOpenRef.current) {
      wasOpenRef.current = false;
      triggerRef.current?.focus();
    }
  }, [open, onClose, triggerRef]);

  const activeRoute = NAV_ROUTES[activeIndex] ?? NAV_ROUTES[0];

  const handleRouteClick = (route: NavRouteItem) => {
    if (route.id === 'studio') {
      onClose();
      onLaunchStudio();
      return;
    }
    if (route.id === 'studies' || route.id === 'index') {
      onClose();
      onNavigateSection(route.id);
      return;
    }
    if (route.externalHref) {
      onClose();
      window.open(route.externalHref, '_blank', 'noopener,noreferrer');
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Site navigation"
      aria-hidden={!open ? 'true' : undefined}
      inert={!open}
      className={`diagonal-overlay fixed inset-0 z-50 grid grid-rows-[auto_1fr_auto] overflow-y-auto bg-[var(--bg-panel)] text-[var(--ink-primary)] ${
        open ? 'is-open' : ''
      }`}
    >
      {/* Top bar */}
      <div className="flex items-center justify-between gap-4 px-5 sm:px-9 py-5 border-b border-[var(--border-hairline)]">
        <div className="inline-flex items-center gap-2.5">
          <StylushMark size={24} />
          <span className="font-display text-[15px] font-semibold tracking-[-0.02em]">
            Stylush
          </span>
        </div>

        <button
          ref={closeBtnRef}
          type="button"
          onClick={onClose}
          tabIndex={open ? 0 : -1}
          className="btn-press min-h-[44px] px-5 rounded-full border border-[var(--border-strong)] bg-[var(--bg-surface)] text-[var(--ink-primary)] font-mono text-[11px] uppercase tracking-[0.08em] hover:border-[var(--ink-primary)] cursor-pointer"
        >
          Close (Esc)
        </button>
      </div>

      {/* 2-column diagonal gallery stage (nav-07) */}
      <div className="w-full max-w-[1220px] mx-auto px-5 sm:px-9 py-8 grid grid-cols-1 lg:grid-cols-[minmax(260px,380px)_1fr] items-center gap-10 lg:gap-20">
        {/* Left 3:4 hover preview plate */}
        <div
          className="hidden lg:block relative w-full aspect-[3/4] max-h-[58vh] rounded-2xl overflow-hidden border border-[var(--border-strong)] bg-[var(--stage-bg)] transition-[opacity,transform] duration-700"
          style={{
            opacity: open ? 1 : 0,
            transform: open ? 'translate3d(0, 0, 0) scale(1)' : 'translate3d(-24px, 24px, 0) scale(0.96)',
            transitionTimingFunction: 'var(--ease-expo)',
            transitionDelay: open ? '110ms' : '0ms',
          }}
        >
          {NAV_ROUTES.map((route, idx) => {
            const isActive = idx === activeIndex;
            const isUnder = idx === prevIndex && idx !== activeIndex;
            const src = route.fallbackImg;

            return (
              <div
                key={route.id}
                className="motion-reduced-fade absolute inset-0"
                style={{
                  zIndex: isActive ? 2 : isUnder ? 1 : 0,
                  clipPath: isActive || isUnder ? 'inset(0 0 0 0)' : 'inset(100% 0 0 0)',
                  opacity: isActive || isUnder ? 1 : 0,
                  transition: isActive
                    ? 'clip-path 620ms var(--ease-curtain), opacity 220ms ease'
                    : 'none',
                }}
              >
                <img
                  src={src}
                  alt=""
                  className="w-full h-full object-cover block transition-transform duration-700"
                  style={{
                    transform: isActive ? 'scale(1)' : 'scale(1.1)',
                    transitionTimingFunction: 'var(--ease-expo)',
                  }}
                />
              </div>
            );
          })}

          <div className="absolute inset-x-3.5 bottom-3.5 z-10 flex items-center justify-between px-3.5 py-2.5 rounded-lg bg-black/75 border border-white/15 backdrop-blur-md font-mono text-[11px] uppercase tracking-[0.08em] text-[#f5f2eb]">
            <span>{activeRoute.caption}</span>
            <span style={{ color: 'var(--accent)' }}>OPEN</span>
          </div>
        </div>

        {/* Right colossal masked route list */}
        <nav aria-label="Primary routes">
          <ul className="flex flex-col gap-1">
            {NAV_ROUTES.map((route, idx) => {
              const isActive = idx === activeIndex;
              return (
                <li key={route.id} className="overflow-hidden">
                  <button
                    type="button"
                    tabIndex={open ? 0 : -1}
                    onMouseEnter={() => handleSelectPreview(idx)}
                    onFocus={() => handleSelectPreview(idx)}
                    onClick={() => handleRouteClick(route)}
                    className={`group w-full text-left py-2 inline-flex items-baseline gap-5 sm:gap-7 font-display font-semibold tracking-[-0.04em] leading-[1.02] cursor-pointer transition-colors duration-200 ${
                      isActive
                        ? 'text-[var(--ink-primary)]'
                        : 'text-[var(--ink-muted)] hover:text-[var(--ink-primary)]'
                    }`}
                    style={{
                      fontSize: 'clamp(2.5rem, 5.8vw, 5.2rem)',
                      transform: open ? 'translate3d(0, 0, 0)' : 'translate3d(0, 112%, 0)',
                      opacity: open ? 1 : 0,
                      transition:
                        'transform 520ms var(--ease-expo), opacity 320ms ease, color 180ms ease',
                      transitionDelay: open ? `${110 + idx * 40}ms` : '0ms',
                    }}
                  >
                    <span
                      className="font-mono text-[12px] font-medium tracking-[0.08em] shrink-0"
                      style={{ color: isActive ? 'var(--accent)' : 'var(--ink-muted)' }}
                    >
                      {route.index}
                    </span>
                    <span className="inline-flex items-baseline gap-3">
                      {route.label}
                      {route.externalHref && (
                        <span className="font-mono text-[13px] font-normal text-[var(--ink-muted)]">
                          ↗
                        </span>
                      )}
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        </nav>
      </div>

      {/* Bottom utility strip */}
      <div className="flex flex-wrap items-center justify-between gap-4 px-5 sm:px-9 py-4 border-t border-[var(--border-hairline)]">
        <div
          className="inline-flex items-center gap-1 p-1 rounded-full border border-[var(--border-strong)] bg-[var(--bg-surface)]"
          role="group"
          aria-label="Surface theme"
        >
          {THEME_OPTIONS.map((opt) => {
            const active = landingTheme === opt.value;
            return (
              <button
                key={opt.value}
                type="button"
                tabIndex={open ? 0 : -1}
                aria-pressed={active}
                onClick={() => onSelectTheme(opt.value)}
                className={`btn-press min-h-[44px] sm:min-h-[36px] px-3.5 rounded-full font-mono text-[11px] uppercase tracking-[0.06em] cursor-pointer ${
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

        <div className="font-mono text-[11px] uppercase tracking-[0.08em] text-[var(--ink-muted)] flex items-center gap-4">
          <span>MIT</span>
          <span>100% LOCAL</span>
        </div>
      </div>
    </div>
  );
}
