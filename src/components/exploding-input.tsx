import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
} from 'react';
import { createPortal } from 'react-dom';
import { createWordBurstTracker } from './exploding-input-trigger';

export interface ExplodingInputDirection {
  horizontal?: 'left' | 'center' | 'right';
  vertical?: 'top' | 'center' | 'bottom';
}

export interface ExplodingInputScale {
  value?: number;
  randomize?: boolean;
  randomVariation?: number;
}

export interface ExplodingInputRotation {
  value?: number;
  animate?: boolean;
}

export interface ExplodingInputProps {
  content?: ReactNode[];
  count?: number;
  direction?: ExplodingInputDirection;
  gravity?: number;
  duration?: number;
  scale?: ExplodingInputScale;
  rotation?: ExplodingInputRotation;
  trigger?: 'char' | 'word';
  wordIdleMs?: number;
  maxParticles?: number;
  className?: string;
  style?: CSSProperties;
}

interface Particle {
  id: number;
  contentIndex: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  scale: number;
  rotation: number;
  vRotation: number;
  bornAt: number;
  durationMs: number;
}

interface ParticleRenderItem {
  id: number;
  contentIndex: number;
  initialX: number;
  initialY: number;
  initialScale: number;
  initialRotation: number;
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

function randomRange(min: number, max: number): number {
  return min + Math.random() * (max - min);
}

function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
    return false;
  }
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

function getCaretViewportPosition(
  el: HTMLInputElement | HTMLTextAreaElement,
): { x: number; y: number } {
  const rect = el.getBoundingClientRect();
  const fallback = {
    x: clamp(rect.right - 16, rect.left + 8, Math.max(rect.left + 8, rect.right - 8)),
    y: clamp(rect.top + rect.height / 2, rect.top + 8, Math.max(rect.top + 8, rect.bottom - 8)),
  };

  if (typeof document === 'undefined') {
    return fallback;
  }

  const mirror = document.createElement('div');
  try {
    const computed = window.getComputedStyle(el);
    const isTextarea = el.tagName === 'TEXTAREA';

    mirror.style.position = 'fixed';
    mirror.style.visibility = 'hidden';
    mirror.style.pointerEvents = 'none';
    mirror.style.top = '-9999px';
    mirror.style.left = '-9999px';
    mirror.style.font = computed.font;
    mirror.style.lineHeight = computed.lineHeight;
    mirror.style.letterSpacing = computed.letterSpacing;
    mirror.style.wordSpacing = computed.wordSpacing;
    mirror.style.padding = computed.padding;
    mirror.style.border = computed.border;
    mirror.style.boxSizing = computed.boxSizing;
    mirror.style.width = `${rect.width}px`;
    mirror.style.whiteSpace = isTextarea ? 'pre-wrap' : 'pre';
    mirror.style.wordWrap = 'break-word';
    mirror.style.overflowWrap = 'break-word';

    const caretIndex = el.selectionStart ?? el.value.length;
    mirror.textContent = el.value.slice(0, caretIndex);

    const marker = document.createElement('span');
    marker.textContent = '\u200b';
    mirror.appendChild(marker);
    document.body.appendChild(mirror);

    const rawX = rect.left + marker.offsetLeft - el.scrollLeft;
    const rawY = rect.top + marker.offsetTop - el.scrollTop;

    return {
      x: clamp(rawX, rect.left + 8, Math.max(rect.left + 8, rect.right - 8)),
      y: clamp(rawY, rect.top + 8, Math.max(rect.top + 8, rect.bottom - 8)),
    };
  } catch {
    return fallback;
  } finally {
    mirror.remove();
  }
}

function computeVelocity(direction: ExplodingInputDirection): { vx: number; vy: number } {
  const horizontal = direction.horizontal ?? 'center';
  const vertical = direction.vertical ?? 'top';

  let vx: number;
  if (horizontal === 'left') {
    vx = randomRange(-180, -40);
  } else if (horizontal === 'right') {
    vx = randomRange(40, 180);
  } else {
    vx = randomRange(-110, 110);
  }

  let vy: number;
  if (vertical === 'top') {
    vy = randomRange(-280, -140);
  } else if (vertical === 'bottom') {
    vy = randomRange(80, 200);
  } else {
    vy = randomRange(-120, 40);
  }

  return { vx, vy };
}

export const EFFECT_TEXT_EXPLODING_PROPS: Omit<ExplodingInputProps, 'className' | 'style'> = {
  content: [
    <span key="1" className="text-xl leading-none select-none">
      🤩
    </span>,
    <span key="2" className="text-xl leading-none select-none">
      👾
    </span>,
    <span key="3" className="text-xl leading-none select-none">
      😺
    </span>,
    <span key="4" className="text-xl leading-none select-none">
      👻
    </span>,
    <span key="5" className="text-xl leading-none select-none">
      🎃
    </span>,
    <span key="6" className="text-xl leading-none select-none">
      🖤
    </span>,
    <span key="7" className="text-xl leading-none select-none">
      🗯️
    </span>,
  ],
  count: 5,
  trigger: 'word',
  wordIdleMs: 400,
  direction: { horizontal: 'left', vertical: 'top' },
  gravity: 0.5,
  duration: 2.4,
  scale: { value: 0.95, randomize: true, randomVariation: 25 },
  rotation: { value: 0, animate: true },
  maxParticles: 25,
};

export function ExplodingInput(props: ExplodingInputProps) {
  const {
    content = [],
    className,
    style,
  } = props;

  const anchorRef = useRef<HTMLSpanElement | null>(null);
  const particlesRef = useRef<Particle[]>([]);
  const particleElementsRef = useRef<Map<number, HTMLSpanElement>>(new Map());
  const nextIdRef = useRef(1);
  const rafRef = useRef<number | null>(null);
  const lastFrameTimeRef = useRef<number>(0);

  const [renderItems, setRenderItems] = useState<ParticleRenderItem[]>([]);

  const latestPropsRef = useRef(props);
  latestPropsRef.current = props;

  const syncRenderItems = useCallback(() => {
    setRenderItems(
      particlesRef.current.map((p) => ({
        id: p.id,
        contentIndex: p.contentIndex,
        initialX: p.x,
        initialY: p.y,
        initialScale: p.scale,
        initialRotation: p.rotation,
      })),
    );
  }, []);

  const stepAnimation = useCallback(
    (now: number) => {
      const particles = particlesRef.current;
      if (particles.length === 0) {
        rafRef.current = null;
        return;
      }

      const prevTime = lastFrameTimeRef.current || now;
      const dt = Math.min(0.05, Math.max(0, (now - prevTime) / 1000));
      lastFrameTimeRef.current = now;

      const currentGravity = clamp(latestPropsRef.current.gravity ?? 0.7, -1, 1);
      const gravityAccel = 650 * currentGravity;

      let expiredCount = 0;
      const survivors: Particle[] = [];

      for (const p of particles) {
        const elapsed = now - p.bornAt;
        if (elapsed >= p.durationMs) {
          expiredCount += 1;
          continue;
        }

        p.vy += gravityAccel * dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.rotation += p.vRotation * dt;

        const progress = elapsed / p.durationMs;
        const opacity = progress > 0.7 ? Math.max(0, 1 - (progress - 0.7) / 0.3) : 1;

        const el = particleElementsRef.current.get(p.id);
        if (el) {
          el.style.transform = `translate3d(${p.x}px, ${p.y}px, 0) rotate(${p.rotation}deg) scale(${p.scale})`;
          el.style.opacity = `${opacity}`;
        }

        survivors.push(p);
      }

      if (expiredCount > 0) {
        particlesRef.current = survivors;
        syncRenderItems();
      }

      if (particlesRef.current.length > 0) {
        rafRef.current = window.requestAnimationFrame(stepAnimation);
      } else {
        rafRef.current = null;
      }
    },
    [syncRenderItems],
  );

  const ensureAnimationRunning = useCallback(() => {
    if (rafRef.current !== null) return;
    lastFrameTimeRef.current = performance.now();
    rafRef.current = window.requestAnimationFrame(stepAnimation);
  }, [stepAnimation]);

  const spawnBurst = useCallback(
    (target: HTMLInputElement | HTMLTextAreaElement) => {
      if (prefersReducedMotion()) return;

      const current = latestPropsRef.current;
      const nodes = current.content ?? [];
      if (nodes.length === 0) return;

      const spawnCount = clamp(Math.round(current.count ?? 1), 1, 5);
      const maxParticles = Math.max(1, Math.round(current.maxParticles ?? 25));
      const durationMs = Math.max(0.2, current.duration ?? 3) * 1000;
      const direction = current.direction ?? { horizontal: 'center', vertical: 'top' };

      const baseScale = current.scale?.value ?? 1;
      const randomizeScale = Boolean(current.scale?.randomize);
      const scaleVariation = clamp(current.scale?.randomVariation ?? 0, 0, 100) / 100;

      const baseRotation = current.rotation?.value ?? 0;
      const animateRotation = Boolean(current.rotation?.animate);

      const origin = getCaretViewportPosition(target);
      const now = performance.now();

      const spawned: Particle[] = [];
      for (let i = 0; i < spawnCount; i += 1) {
        const { vx, vy } = computeVelocity(direction);
        const scaleFactor = randomizeScale
          ? 1 + randomRange(-scaleVariation, scaleVariation)
          : 1;

        spawned.push({
          id: nextIdRef.current++,
          contentIndex: Math.floor(Math.random() * nodes.length),
          x: origin.x + randomRange(-6, 6),
          y: origin.y + randomRange(-6, 6),
          vx,
          vy,
          scale: Math.max(0.1, baseScale * scaleFactor),
          rotation: baseRotation + (animateRotation ? randomRange(-25, 25) : 0),
          vRotation: animateRotation ? randomRange(-240, 240) : 0,
          bornAt: now,
          durationMs,
        });
      }

      const combined = [...particlesRef.current, ...spawned];
      particlesRef.current =
        combined.length > maxParticles
          ? combined.slice(combined.length - maxParticles)
          : combined;

      syncRenderItems();
      ensureAnimationRunning();
    },
    [ensureAnimationRunning, syncRenderItems],
  );

  useEffect(() => {
    const anchor = anchorRef.current;
    const target = anchor?.parentElement?.querySelector<
      HTMLInputElement | HTMLTextAreaElement
    >('input, textarea');

    if (!target) return;

    const tracker = createWordBurstTracker(target.value);
    let idleTimer: number | null = null;

    const clearIdleTimer = () => {
      if (idleTimer !== null) {
        window.clearTimeout(idleTimer);
        idleTimer = null;
      }
    };

    const handleInput = (ev: Event) => {
      if (prefersReducedMotion()) {
        clearIdleTimer();
        return;
      }

      const current = latestPropsRef.current;
      const inputType = 'inputType' in ev ? String((ev as InputEvent).inputType) : undefined;
      const triggerMode = current.trigger ?? 'char';

      if (triggerMode === 'char') {
        if (inputType?.startsWith('delete')) return;
        spawnBurst(target);
        return;
      }

      const action = tracker.onInput(target.value, inputType);
      if (action === 'burst') {
        clearIdleTimer();
        spawnBurst(target);
      } else if (action === 'schedule_idle') {
        clearIdleTimer();
        const delayMs = Math.max(50, current.wordIdleMs ?? 400);
        idleTimer = window.setTimeout(() => {
          idleTimer = null;
          if (tracker.onIdleTimeout()) {
            spawnBurst(target);
          }
        }, delayMs);
      } else if (action === 'cancel_idle') {
        clearIdleTimer();
      }
    };

    target.addEventListener('input', handleInput);

    return () => {
      target.removeEventListener('input', handleInput);
      clearIdleTimer();
      if (rafRef.current !== null) {
        window.cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
    };
  }, [spawnBurst]);

  const setParticleRef = useCallback((id: number, el: HTMLSpanElement | null) => {
    if (el) {
      particleElementsRef.current.set(id, el);
    } else {
      particleElementsRef.current.delete(id);
    }
  }, []);

  return (
    <>
      <span ref={anchorRef} aria-hidden="true" className="hidden" />
      {renderItems.length > 0 && typeof document !== 'undefined'
        ? createPortal(
            <div
              aria-hidden="true"
              className={`fixed inset-0 pointer-events-none overflow-hidden ${className ?? 'z-50'}`}
              style={style}
            >
              {renderItems.map((item) => {
                const node = content[item.contentIndex];
                if (node === undefined) return null;
                return (
                  <span
                    key={item.id}
                    ref={(el) => setParticleRef(item.id, el)}
                    className="fixed top-0 left-0 pointer-events-none select-none will-change-transform"
                    style={{
                      transform: `translate3d(${item.initialX}px, ${item.initialY}px, 0) rotate(${item.initialRotation}deg) scale(${item.initialScale})`,
                    }}
                  >
                    {node}
                  </span>
                );
              })}
            </div>,
            document.body,
          )
        : null}
    </>
  );
}
