import * as Popover from '@radix-ui/react-popover';
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type KeyboardEvent,
  type PointerEvent,
} from 'react';
import {
  hexToHsv,
  hsvToHex,
  isLightColor,
  normalizeHex,
  type HsvColor,
} from '../core/colorUtils';

export interface ColorSwatch {
  value: string;
  label: string;
}

export interface ColorPickerProps {
  label: string;
  value: string;
  swatches?: ReadonlyArray<ColorSwatch>;
  onDragStart?: () => void;
  onChange: (hex: string, commit: boolean) => void;
}

interface EyeDropperInstance {
  open: () => Promise<{ sRGBHex: string }>;
}

type WindowWithEyeDropper = Window & {
  EyeDropper?: new () => EyeDropperInstance;
};

function clamp(n: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, n));
}

export function ColorPicker({
  label,
  value,
  swatches,
  onDragStart,
  onChange,
}: ColorPickerProps) {
  const normalizedProp = normalizeHex(value) ?? '#000000';
  const [hsv, setHsv] = useState<HsvColor>(() => hexToHsv(normalizedProp));
  const [hexInput, setHexInput] = useState<string>(() =>
    normalizedProp.toUpperCase(),
  );

  const lastEmittedRef = useRef<string>(normalizedProp);
  const svRef = useRef<HTMLDivElement | null>(null);
  const hueRef = useRef<HTMLDivElement | null>(null);
  const draggingSvRef = useRef(false);
  const draggingHueRef = useRef(false);

  useEffect(() => {
    if (normalizedProp !== lastEmittedRef.current) {
      lastEmittedRef.current = normalizedProp;
      setHsv(hexToHsv(normalizedProp));
      setHexInput(normalizedProp.toUpperCase());
    }
  }, [normalizedProp]);

  const currentHex = hsvToHex(hsv.h, hsv.s, hsv.v);
  const pureHueHex = hsvToHex(hsv.h, 100, 100);
  const supportsEyeDropper =
    typeof window !== 'undefined' && 'EyeDropper' in window;

  const emitHsv = useCallback(
    (next: HsvColor, commit: boolean) => {
      const clamped: HsvColor = {
        h: clamp(next.h, 0, 360),
        s: clamp(next.s, 0, 100),
        v: clamp(next.v, 0, 100),
      };
      const hex = hsvToHex(clamped.h, clamped.s, clamped.v);
      lastEmittedRef.current = hex;
      setHsv(clamped);
      setHexInput(hex.toUpperCase());
      onChange(hex, commit);
    },
    [onChange],
  );

  const updateSvFromPointer = useCallback(
    (clientX: number, clientY: number, commit: boolean) => {
      const el = svRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;
      const s = clamp(((clientX - rect.left) / rect.width) * 100, 0, 100);
      const v = clamp((1 - (clientY - rect.top) / rect.height) * 100, 0, 100);
      emitHsv({ h: hsv.h, s, v }, commit);
    },
    [emitHsv, hsv.h],
  );

  const updateHueFromPointer = useCallback(
    (clientX: number, commit: boolean) => {
      const el = hueRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      if (rect.width <= 0) return;
      const h = clamp(((clientX - rect.left) / rect.width) * 360, 0, 360);
      emitHsv({ h, s: hsv.s, v: hsv.v }, commit);
    },
    [emitHsv, hsv.s, hsv.v],
  );

  const handleSvPointerDown = (e: PointerEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);
    draggingSvRef.current = true;
    onDragStart?.();
    updateSvFromPointer(e.clientX, e.clientY, false);
  };

  const handleSvPointerMove = (e: PointerEvent<HTMLDivElement>) => {
    if (!draggingSvRef.current) return;
    updateSvFromPointer(e.clientX, e.clientY, false);
  };

  const handleSvPointerUp = (e: PointerEvent<HTMLDivElement>) => {
    if (!draggingSvRef.current) return;
    draggingSvRef.current = false;
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
    updateSvFromPointer(e.clientX, e.clientY, true);
  };

  const handleHuePointerDown = (e: PointerEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);
    draggingHueRef.current = true;
    onDragStart?.();
    updateHueFromPointer(e.clientX, false);
  };

  const handleHuePointerMove = (e: PointerEvent<HTMLDivElement>) => {
    if (!draggingHueRef.current) return;
    updateHueFromPointer(e.clientX, false);
  };

  const handleHuePointerUp = (e: PointerEvent<HTMLDivElement>) => {
    if (!draggingHueRef.current) return;
    draggingHueRef.current = false;
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
    updateHueFromPointer(e.clientX, true);
  };

  const commitHexInput = () => {
    const normalized = normalizeHex(hexInput);
    if (normalized) {
      lastEmittedRef.current = normalized;
      setHsv(hexToHsv(normalized));
      setHexInput(normalized.toUpperCase());
      onChange(normalized, true);
    } else {
      setHexInput(currentHex.toUpperCase());
    }
  };

  const handleHexKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      commitHexInput();
    } else if (e.key === 'Escape') {
      setHexInput(currentHex.toUpperCase());
    }
  };

  const handleEyeDropper = async () => {
    const EyeDropperCtor = (window as WindowWithEyeDropper).EyeDropper;
    if (!EyeDropperCtor) return;
    try {
      const picker = new EyeDropperCtor();
      const result = await picker.open();
      const normalized = normalizeHex(result.sRGBHex);
      if (normalized) {
        lastEmittedRef.current = normalized;
        setHsv(hexToHsv(normalized));
        setHexInput(normalized.toUpperCase());
        onChange(normalized, true);
      }
    } catch {
      // User cancelled EyeDropper
    }
  };

  const handleSwatchClick = (swatchValue: string) => {
    const normalized = normalizeHex(swatchValue);
    if (!normalized) return;
    lastEmittedRef.current = normalized;
    setHsv(hexToHsv(normalized));
    setHexInput(normalized.toUpperCase());
    onChange(normalized, true);
  };

  const chipBorderClass = isLightColor(currentHex)
    ? 'border-[var(--border-strong)]'
    : 'border-[var(--border-hairline)]';

  return (
    <Popover.Root>
      <Popover.Trigger asChild>
        <button
          type="button"
          aria-label={`${label}: ${currentHex.toUpperCase()}`}
          className="w-full min-h-[36px] px-2.5 py-1.5 rounded-md bg-[var(--bg-surface)] border border-[var(--border-hairline)] hover:border-[var(--border-strong)] flex items-center justify-between gap-2 text-left transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
        >
          <span className="flex items-center gap-2 min-w-0">
            <span
              className={`w-4 h-4 rounded-sm shrink-0 border ${chipBorderClass}`}
              style={{ backgroundColor: currentHex }}
            />
            <span className="font-mono text-[11px] uppercase tracking-wider text-[var(--ink-secondary)] truncate">
              {label}
            </span>
          </span>
          <span className="font-mono text-[11px] text-[var(--ink-primary)] shrink-0">
            {currentHex.toUpperCase()}
          </span>
        </button>
      </Popover.Trigger>

      <Popover.Portal>
        <Popover.Content
          sideOffset={6}
          align="end"
          className="z-50 w-64 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-strong)] shadow-xl p-3 space-y-3 focus:outline-none"
        >
          <div
            ref={svRef}
            role="slider"
            tabIndex={0}
            aria-label={`${label} saturation and brightness`}
            aria-valuetext={`Saturation ${Math.round(hsv.s)}%, Brightness ${Math.round(hsv.v)}%`}
            onPointerDown={handleSvPointerDown}
            onPointerMove={handleSvPointerMove}
            onPointerUp={handleSvPointerUp}
            onPointerCancel={handleSvPointerUp}
            onKeyDown={(e) => {
              const step = e.shiftKey ? 10 : 2;
              if (e.key === 'ArrowRight') {
                e.preventDefault();
                emitHsv({ ...hsv, s: hsv.s + step }, true);
              } else if (e.key === 'ArrowLeft') {
                e.preventDefault();
                emitHsv({ ...hsv, s: hsv.s - step }, true);
              } else if (e.key === 'ArrowUp') {
                e.preventDefault();
                emitHsv({ ...hsv, v: hsv.v + step }, true);
              } else if (e.key === 'ArrowDown') {
                e.preventDefault();
                emitHsv({ ...hsv, v: hsv.v - step }, true);
              }
            }}
            className="h-36 rounded-md relative cursor-crosshair select-none touch-none overflow-hidden border border-[var(--border-hairline)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
            style={{ backgroundColor: pureHueHex }}
          >
            <div
              className="absolute inset-0 pointer-events-none"
              style={{
                background: 'linear-gradient(to right, #ffffff, transparent)',
              }}
            />
            <div
              className="absolute inset-0 pointer-events-none"
              style={{
                background: 'linear-gradient(to top, #000000, transparent)',
              }}
            />
            <div
              className="absolute w-3.5 h-3.5 rounded-full border-2 border-white shadow-[0_0_0_1px_rgba(0,0,0,0.5)] -translate-x-1/2 -translate-y-1/2 pointer-events-none"
              style={{
                left: `${hsv.s}%`,
                top: `${100 - hsv.v}%`,
                backgroundColor: currentHex,
              }}
            />
          </div>

          <div
            ref={hueRef}
            role="slider"
            tabIndex={0}
            aria-label={`${label} hue`}
            aria-valuemin={0}
            aria-valuemax={360}
            aria-valuenow={Math.round(hsv.h)}
            onPointerDown={handleHuePointerDown}
            onPointerMove={handleHuePointerMove}
            onPointerUp={handleHuePointerUp}
            onPointerCancel={handleHuePointerUp}
            onKeyDown={(e) => {
              const step = e.shiftKey ? 15 : 3;
              if (e.key === 'ArrowRight' || e.key === 'ArrowUp') {
                e.preventDefault();
                emitHsv({ ...hsv, h: hsv.h + step }, true);
              } else if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') {
                e.preventDefault();
                emitHsv({ ...hsv, h: hsv.h - step }, true);
              }
            }}
            className="h-3 rounded-full relative cursor-pointer select-none touch-none border border-[var(--border-hairline)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
            style={{
              background:
                'linear-gradient(to right, #ff0000 0%, #ffff00 17%, #00ff00 33%, #00ffff 50%, #0000ff 67%, #ff00ff 83%, #ff0000 100%)',
            }}
          >
            <div
              className="absolute top-1/2 w-3.5 h-3.5 rounded-full border-2 border-white shadow-[0_0_0_1px_rgba(0,0,0,0.5)] -translate-x-1/2 -translate-y-1/2 pointer-events-none"
              style={{
                left: `${(hsv.h / 360) * 100}%`,
                backgroundColor: pureHueHex,
              }}
            />
          </div>

          <div className="flex items-center gap-2">
            <span
              className={`w-7 h-7 rounded-md shrink-0 border ${chipBorderClass}`}
              style={{ backgroundColor: currentHex }}
            />
            <input
              type="text"
              value={hexInput}
              spellCheck={false}
              aria-label={`${label} hex value`}
              onChange={(e) => setHexInput(e.target.value)}
              onBlur={commitHexInput}
              onKeyDown={handleHexKeyDown}
              className="flex-1 min-w-0 h-7 px-2 rounded-md bg-[var(--bg-page)] border border-[var(--border-hairline)] font-mono text-xs text-[var(--ink-primary)] uppercase focus:outline-none focus:ring-2 focus:ring-[var(--accent)]"
            />
            {supportsEyeDropper && (
              <button
                type="button"
                onClick={handleEyeDropper}
                title="Pick color from screen"
                aria-label="Pick color from screen"
                className="w-7 h-7 shrink-0 rounded-md bg-[var(--bg-surface)] border border-[var(--border-hairline)] hover:border-[var(--border-strong)] flex items-center justify-center text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
              >
                <svg
                  width="14"
                  height="14"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <path d="m2 22 1-1h3l9-9" />
                  <path d="M3 21v-3l9-9" />
                  <path d="m15 6 3.4-3.4a2.1 2.1 0 1 1 3 3L18 9l.4.4a2.1 2.1 0 1 1-3 3l-3.8-3.8a2.1 2.1 0 1 1 3-3L15 6Z" />
                </svg>
              </button>
            )}
          </div>

          {swatches && swatches.length > 0 && (
            <div className="pt-1 border-t border-[var(--border-hairline)]">
              <div className="grid grid-cols-6 gap-1.5">
                {swatches.map((sw) => {
                  const norm = normalizeHex(sw.value);
                  const isActive = norm !== null && norm === currentHex;
                  return (
                    <button
                      key={`${sw.value}-${sw.label}`}
                      type="button"
                      title={sw.label}
                      aria-label={sw.label}
                      onClick={() => handleSwatchClick(sw.value)}
                      className={`h-6 rounded-sm border transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] ${
                        isActive
                          ? 'border-[var(--accent)] ring-1 ring-[var(--accent)]'
                          : 'border-[var(--border-hairline)] hover:border-[var(--border-strong)]'
                      }`}
                      style={{ backgroundColor: sw.value }}
                    />
                  );
                })}
              </div>
            </div>
          )}
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  );
}
