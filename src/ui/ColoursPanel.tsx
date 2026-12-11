import {
  buildGradientStops,
  type CanvasAspectPreset,
  type CanvasFillMode,
  type GradientColorStop,
  type GradientSurfaceEffect,
  type GradientType,
} from '../core/blankCanvas';
import {
  GRADIENT_ORB_PRESETS,
  TWO_TONE_PRESETS,
} from '../core/gradientPresets';
import { useStudioStore } from '../state/studioStore';
import { ColorPicker, type ColorSwatch } from './ColorPicker';

const STOCK_SWATCHES: ReadonlyArray<ColorSwatch> = [
  { value: '#ffffff', label: 'Pure White' },
  { value: '#f9f9f9', label: 'Workbench Shell' },
  { value: '#f4f3ef', label: 'Archival Paper' },
  { value: '#111321', label: 'Workbench Ink' },
  { value: '#000000', label: 'Void Black' },
  { value: '#9984d8', label: 'Lavender Pulse' },
];

const ASPECT_OPTIONS: ReadonlyArray<CanvasAspectPreset> = [
  '3:4',
  '1:1',
  '4:5',
  '16:9',
  '9:16',
];

const GRADIENT_TYPES: ReadonlyArray<{ value: GradientType; label: string }> = [
  { value: 'linear', label: 'Linear' },
  { value: 'radial', label: 'Radial' },
  { value: 'conic', label: 'Conic' },
  { value: 'mesh', label: 'Mesh' },
];

const GRADIENT_EFFECTS: ReadonlyArray<{
  value: GradientSurfaceEffect;
  label: string;
}> = [
  { value: 'clean', label: 'Clean' },
  { value: 'grain', label: 'Grain' },
  { value: 'halftone', label: 'Halftone' },
  { value: 'dither', label: 'Dither' },
  { value: 'warp', label: 'Warp' },
];

function getStopLabel(index: number, total: number): string {
  if (index === 0) return 'start';
  if (index === total - 1) return 'end';
  if (total === 3 && index === 1) return 'mid';
  return `stop ${index + 1}`;
}

export function ColoursPanel() {
  const canvasBackground = useStudioStore((s) => s.canvasBackground);
  const activeDemo = useStudioStore((s) => s.activeDemo);
  const updateCanvasBackground = useStudioStore((s) => s.updateCanvasBackground);
  const updateCanvasGradient = useStudioStore((s) => s.updateCanvasGradient);

  const { mode, solidColor, aspect, gradient } = canvasBackground;

  const activeStops: GradientColorStop[] =
    gradient.stops && gradient.stops.length >= 2
      ? gradient.stops
      : gradient.useMid
        ? [
            { id: 's-0', offset: 0, color: gradient.from },
            { id: 's-1', offset: 0.5, color: gradient.mid },
            { id: 's-2', offset: 1, color: gradient.to },
          ]
        : [
            { id: 's-0', offset: 0, color: gradient.from },
            { id: 's-1', offset: 1, color: gradient.to },
          ];

  const syncStops = (nextStops: GradientColorStop[]) => {
    const normalized = nextStops.map((s, idx) => ({
      ...s,
      offset: nextStops.length > 1 ? idx / (nextStops.length - 1) : 0,
    }));
    updateCanvasGradient({
      stops: normalized,
      from: normalized[0]?.color ?? gradient.from,
      to: normalized[normalized.length - 1]?.color ?? gradient.to,
      mid: normalized[Math.floor(normalized.length / 2)]?.color ?? gradient.mid,
      useMid: normalized.length >= 3,
    });
  };

  const handleAddStop = () => {
    if (activeStops.length >= 6) return;
    const midIdx = Math.max(1, Math.floor(activeStops.length / 2));
    const next = [
      ...activeStops.slice(0, midIdx),
      {
        id: `stop-${Date.now().toString(36)}`,
        offset: 0.5,
        color: '#9984d8',
      },
      ...activeStops.slice(midIdx),
    ];
    syncStops(next);
  };

  const handleRemoveStop = () => {
    if (activeStops.length <= 2) return;
    const next = [
      ...activeStops.slice(0, activeStops.length - 2),
      activeStops[activeStops.length - 1],
    ];
    syncStops(next);
  };

  const handleSwapStops = () => {
    syncStops([...activeStops].reverse());
  };

  const setMode = (next: CanvasFillMode) => {
    updateCanvasBackground({ mode: next });
  };

  const previewCssStops = buildGradientStops({
    ...gradient,
    type: 'linear',
    stops: activeStops,
  })
    .map((s) => `${s.color} ${Math.round(s.offset * 100)}%`)
    .join(', ');

  return (
    <div className="space-y-4">
      {activeDemo !== 'blank' && (
        <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3 py-2 text-[11px] text-[var(--ink-secondary)] leading-snug">
          Applying a colour preset or gradient switches the base stage to Blank Canvas.
        </div>
      )}

      {/* Fill Mode + Aspect Ratio */}
      <div className="flex items-center justify-between gap-2">
        <span className="font-mono text-[10px] uppercase tracking-widest text-[var(--ink-muted)]">
          Canvas Fill
        </span>
        <div
          role="group"
          aria-label="Canvas fill mode"
          className="inline-flex rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-0.5"
        >
          {(
            [
              { value: 'solid', label: 'Solid' },
              { value: 'gradient', label: 'Gradient' },
            ] as const
          ).map((opt) => {
            const active = mode === opt.value;
            return (
              <button
                key={opt.value}
                type="button"
                aria-pressed={active}
                onClick={() => setMode(opt.value)}
                className={`min-h-[28px] px-2.5 rounded-md font-mono text-[10px] transition cursor-pointer ${
                  active
                    ? 'bg-[var(--bg-panel)] text-[var(--ink-primary)] font-semibold shadow-xs'
                    : 'text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
                }`}
              >
                {opt.label}
              </button>
            );
          })}
        </div>
      </div>

      <div className="space-y-1.5">
        <div className="font-mono text-[10px] uppercase tracking-widest text-[var(--ink-muted)]">
          Aspect Ratio
        </div>
        <div className="grid grid-cols-5 gap-1">
          {ASPECT_OPTIONS.map((preset) => {
            const active = aspect === preset;
            return (
              <button
                key={preset}
                type="button"
                aria-pressed={active}
                onClick={() => updateCanvasBackground({ aspect: preset })}
                className={`min-h-[30px] rounded-lg border font-mono text-[10px] transition cursor-pointer ${
                  active
                    ? 'bg-[var(--ink-primary)] text-[var(--bg-panel)] border-[var(--ink-primary)] font-semibold'
                    : 'border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
                }`}
              >
                {preset}
              </button>
            );
          })}
        </div>
      </div>

      {/* 20 Theme Gradient Orbs */}
      <div className="space-y-2 pt-2 border-t border-[var(--border-hairline)]">
        <div className="flex items-center justify-between">
          <span className="font-mono text-[10px] uppercase tracking-widest text-[var(--ink-muted)]">
            Gradient Themes
          </span>
          <span className="font-mono text-[10px] text-[var(--ink-muted)]">
            20
          </span>
        </div>
        <div className="grid grid-cols-5 gap-2">
          {GRADIENT_ORB_PRESETS.map((orb) => (
            <button
              key={orb.id}
              type="button"
              title={orb.label}
              aria-label={`Apply ${orb.label} gradient`}
              onClick={() => {
                updateCanvasGradient({
                  type: orb.type,
                  angle: orb.angle,
                  from: orb.stops[0],
                  to: orb.stops[orb.stops.length - 1],
                  mid: orb.stops[Math.floor(orb.stops.length / 2)],
                  useMid: orb.stops.length >= 3,
                  stops: orb.stops.map((c, idx) => ({
                    id: `${orb.id}-${idx}`,
                    offset: idx / (orb.stops.length - 1),
                    color: c,
                  })),
                });
              }}
              className="group flex flex-col items-center gap-1 cursor-pointer"
            >
              <span
                className="w-8 h-8 rounded-full border border-[var(--border-strong)] group-hover:scale-108 transition-transform block"
                style={{
                  background: `radial-gradient(circle at 30% 30%, ${orb.stops.join(', ')})`,
                }}
              />
              <span className="font-mono text-[9px] text-[var(--ink-muted)] group-hover:text-[var(--ink-primary)] truncate max-w-full">
                {orb.label}
              </span>
            </button>
          ))}
        </div>
      </div>

      {/* 12 Two-Tone Split Presets */}
      <div className="space-y-2 pt-2 border-t border-[var(--border-hairline)]">
        <div className="flex items-center justify-between">
          <span className="font-mono text-[10px] uppercase tracking-widest text-[var(--ink-muted)]">
            Two-Tone
          </span>
          <span className="font-mono text-[10px] text-[var(--ink-muted)]">
            12
          </span>
        </div>
        <div className="grid grid-cols-6 gap-1.5">
          {TWO_TONE_PRESETS.map((tt) => (
            <button
              key={tt.id}
              type="button"
              title={tt.label}
              aria-label={`Apply ${tt.label} two-tone`}
              onClick={() => {
                updateCanvasGradient({
                  type: 'linear',
                  angle: 135,
                  from: tt.from,
                  to: tt.to,
                  useMid: false,
                  stops: [
                    { id: `${tt.id}-0`, offset: 0, color: tt.from },
                    { id: `${tt.id}-1`, offset: 1, color: tt.to },
                  ],
                });
              }}
              className="w-8 h-8 rounded-full border border-[var(--border-strong)] hover:scale-108 transition-transform cursor-pointer mx-auto"
              style={{
                background: `linear-gradient(135deg, ${tt.from} 50%, ${tt.to} 50%)`,
              }}
            />
          ))}
        </div>
      </div>

      {mode === 'solid' ? (
        <div className="space-y-2.5 pt-2 border-t border-[var(--border-hairline)]">
          <ColorPicker
            label="Background Colour"
            value={solidColor}
            swatches={STOCK_SWATCHES}
            onChange={(hex) => updateCanvasBackground({ solidColor: hex })}
          />
        </div>
      ) : (
        <div className="space-y-3 pt-2 border-t border-[var(--border-hairline)]">
          {/* Live Horizontal Gradient Bar */}
          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2">
              <span className="font-mono text-[10px] uppercase tracking-widest text-[var(--ink-muted)]">
                Gradient Colours ({activeStops.length})
              </span>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={handleAddStop}
                  disabled={activeStops.length >= 6}
                  className="px-2 py-1 rounded-md border border-[var(--border-hairline)] font-mono text-[10px] text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] disabled:opacity-40 cursor-pointer"
                >
                  + stop
                </button>
                <button
                  type="button"
                  onClick={handleRemoveStop}
                  disabled={activeStops.length <= 2}
                  className="px-2 py-1 rounded-md border border-[var(--border-hairline)] font-mono text-[10px] text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] disabled:opacity-40 cursor-pointer"
                >
                  - stop
                </button>
                <button
                  type="button"
                  onClick={handleSwapStops}
                  title="Reverse stops"
                  className="px-2 py-1 rounded-md border border-[var(--border-hairline)] font-mono text-[10px] text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] cursor-pointer"
                >
                  ⇄
                </button>
              </div>
            </div>

            <div
              className="h-5 w-full rounded-lg border border-[var(--border-strong)]"
              style={{ background: `linear-gradient(90deg, ${previewCssStops})` }}
              aria-hidden="true"
            />

            <div className="space-y-2">
              {activeStops.map((stop, idx) => (
                <ColorPicker
                  key={stop.id}
                  label={getStopLabel(idx, activeStops.length)}
                  value={stop.color}
                  swatches={STOCK_SWATCHES}
                  onChange={(hex) => {
                    const next = activeStops.map((s, sIdx) =>
                      sIdx === idx ? { ...s, color: hex } : s,
                    );
                    syncStops(next);
                  }}
                />
              ))}
            </div>
          </div>

          <div className="space-y-1.5">
            <div className="font-mono text-[10px] uppercase tracking-widest text-[var(--ink-muted)]">
              Geometry
            </div>
            <div className="grid grid-cols-4 gap-1">
              {GRADIENT_TYPES.map((g) => {
                const active = gradient.type === g.value;
                return (
                  <button
                    key={g.value}
                    type="button"
                    aria-pressed={active}
                    onClick={() => updateCanvasGradient({ type: g.value })}
                    className={`min-h-[28px] rounded-lg border font-mono text-[10px] transition cursor-pointer ${
                      active
                        ? 'bg-[var(--ink-primary)] text-[var(--bg-panel)] border-[var(--ink-primary)] font-semibold'
                        : 'border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
                    }`}
                  >
                    {g.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="space-y-2">
            {gradient.type !== 'radial' && (
              <div className="space-y-1">
                <div className="flex items-center justify-between font-mono text-[10px]">
                  <span className="text-[var(--ink-muted)] uppercase tracking-wider">
                    Angle
                  </span>
                  <span>{gradient.angle}°</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={360}
                  value={gradient.angle}
                  onChange={(e) =>
                    updateCanvasGradient({ angle: Number(e.target.value) })
                  }
                  aria-label="Gradient angle"
                  className="w-full accent-[var(--accent)] cursor-pointer"
                />
              </div>
            )}

            <div className="space-y-1">
              <div className="flex items-center justify-between font-mono text-[10px]">
                <span className="text-[var(--ink-muted)] uppercase tracking-wider">
                  Spread
                </span>
                <span>{gradient.spread}%</span>
              </div>
              <input
                type="range"
                min={20}
                max={150}
                value={gradient.spread}
                onChange={(e) =>
                  updateCanvasGradient({ spread: Number(e.target.value) })
                }
                aria-label="Gradient spread"
                className="w-full accent-[var(--accent)] cursor-pointer"
              />
            </div>
          </div>

          <div className="space-y-2 pt-2 border-t border-[var(--border-hairline)]">
            <div className="font-mono text-[10px] uppercase tracking-widest text-[var(--ink-muted)]">
              Surface Finish
            </div>
            <div className="grid grid-cols-3 gap-1">
              {GRADIENT_EFFECTS.map((ef) => {
                const active = gradient.effect === ef.value;
                return (
                  <button
                    key={ef.value}
                    type="button"
                    aria-pressed={active}
                    onClick={() => updateCanvasGradient({ effect: ef.value })}
                    className={`min-h-[28px] px-1.5 rounded-lg border font-mono text-[10px] transition cursor-pointer ${
                      active
                        ? 'bg-[var(--ink-primary)] text-[var(--bg-panel)] border-[var(--ink-primary)] font-semibold'
                        : 'border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
                    }`}
                  >
                    {ef.label}
                  </button>
                );
              })}
            </div>

            {gradient.effect !== 'clean' && (
              <div className="space-y-1">
                <div className="flex items-center justify-between font-mono text-[10px]">
                  <span className="text-[var(--ink-muted)] uppercase tracking-wider">
                    Finish Intensity
                  </span>
                  <span>{gradient.effectIntensity}%</span>
                </div>
                <input
                  type="range"
                  min={5}
                  max={100}
                  value={gradient.effectIntensity}
                  onChange={(e) =>
                    updateCanvasGradient({
                      effectIntensity: Number(e.target.value),
                    })
                  }
                  aria-label="Gradient effect intensity"
                  className="w-full accent-[var(--accent)] cursor-pointer"
                />
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
