import * as Switch from '@radix-ui/react-switch';
import {
  OVERLAY_TEMPLATE_CATALOG,
  type OverlayAlign,
  type OverlayAspectPreset,
  type OverlayThemeMode,
} from '../core/overlayTemplates';
import { useStudioStore } from '../state/studioStore';

const ASPECT_OPTIONS: ReadonlyArray<{ value: OverlayAspectPreset; label: string }> = [
  { value: 'auto', label: 'Auto' },
  { value: '3:4', label: '3:4' },
  { value: '1:1', label: '1:1' },
  { value: '16:9', label: '16:9' },
  { value: '9:16', label: '9:16' },
];

const THEME_MODES: ReadonlyArray<{ value: OverlayThemeMode; label: string }> = [
  { value: 'paper', label: 'Paper' },
  { value: 'ink', label: 'Ink' },
  { value: 'glass', label: 'Bleed' },
];

const ALIGN_OPTIONS: ReadonlyArray<{ value: OverlayAlign; label: string }> = [
  { value: 'left', label: 'Left' },
  { value: 'center', label: 'Center' },
  { value: 'right', label: 'Right' },
];

export function TemplatesPanel() {
  const activeOverlayId = useStudioStore((s) => s.activeOverlayId);
  const favoriteTemplates = useStudioStore((s) => s.favoriteTemplates);
  const overlayCopy = useStudioStore((s) => s.overlayCopy);
  const overlaySettings = useStudioStore((s) => s.overlaySettings);
  const setActiveOverlayId = useStudioStore((s) => s.setActiveOverlayId);
  const setAllCardsOpen = useStudioStore((s) => s.setAllCardsOpen);
  const toggleFavoriteTemplate = useStudioStore((s) => s.toggleFavoriteTemplate);
  const updateOverlayCopy = useStudioStore((s) => s.updateOverlayCopy);
  const updateOverlaySettings = useStudioStore((s) => s.updateOverlaySettings);
  const resetOverlayTemplate = useStudioStore((s) => s.resetOverlayTemplate);
  const commitHistorySnapshot = useStudioStore((s) => s.commitHistorySnapshot);

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-2">
        <span className="font-mono text-[10px] uppercase tracking-[0.08em] text-[var(--ink-muted)]">
          Print & Editorial Systems
        </span>
        <button
          type="button"
          onClick={() => setAllCardsOpen(true)}
          className="btn-press px-2.5 py-1 rounded-md border border-[var(--border-strong)] bg-[var(--bg-surface)] font-mono text-[10px] text-[var(--ink-primary)] hover:border-[var(--ink-primary)] cursor-pointer"
        >
          All plates
        </button>
      </div>

      {/* 5 Pro Grid Systems + Canvas Only */}
      <div className="space-y-1">
        {OVERLAY_TEMPLATE_CATALOG.map((tpl) => {
          const active = activeOverlayId === tpl.id;
          const isFav = favoriteTemplates.includes(tpl.id);
          return (
            <div
              key={tpl.id}
              className={`flex items-center justify-between gap-2 rounded-lg border px-2.5 py-2 transition-colors ${
                active
                  ? 'border-[var(--ink-primary)] bg-[var(--bg-surface)]'
                  : 'border-[var(--border-hairline)] bg-[var(--bg-panel)] hover:bg-[var(--bg-surface)]'
              }`}
            >
              <button
                type="button"
                aria-pressed={active}
                onClick={() => setActiveOverlayId(tpl.id)}
                className="flex-1 text-left min-w-0 cursor-pointer flex items-baseline gap-2.5"
              >
                <span className="font-mono text-[10px] text-[var(--ink-muted)] shrink-0">
                  {tpl.index}
                </span>
                <div className="min-w-0">
                  <div className="font-sans text-[12px] font-semibold text-[var(--ink-primary)] truncate">
                    {tpl.label}
                  </div>
                  <div className="text-[11px] text-[var(--ink-muted)] truncate">
                    {tpl.summary}
                  </div>
                </div>
              </button>

              {tpl.id !== 'off' && (
                <button
                  type="button"
                  onClick={() => toggleFavoriteTemplate(tpl.id)}
                  aria-label={isFav ? `Unfavorite ${tpl.label}` : `Favorite ${tpl.label}`}
                  className={`px-1.5 py-1 rounded text-xs cursor-pointer transition-colors ${
                    isFav
                      ? 'text-[var(--accent)]'
                      : 'text-[var(--ink-muted)] hover:text-[var(--ink-primary)]'
                  }`}
                >
                  {isFav ? '★' : '☆'}
                </button>
              )}
            </div>
          );
        })}
      </div>

      {/* Art-Direction & Layout Controls */}
      {activeOverlayId !== 'off' && (
        <div className="space-y-3.5 pt-3 border-t border-[var(--border-hairline)]">
          <div className="flex items-center justify-between">
            <span className="font-mono text-[10px] uppercase tracking-[0.08em] text-[var(--ink-muted)]">
              Grid & Format
            </span>
            <button
              type="button"
              onClick={resetOverlayTemplate}
              className="font-mono text-[10px] uppercase tracking-[0.06em] text-[var(--ink-muted)] hover:text-[var(--ink-primary)] cursor-pointer"
            >
              Reset
            </button>
          </div>

          {/* Aspect Ratio */}
          <div className="space-y-1">
            <span className="font-mono text-[10px] uppercase text-[var(--ink-secondary)]">
              Sheet Ratio
            </span>
            <div className="grid grid-cols-5 gap-1 p-0.5 rounded-md bg-[var(--bg-surface)] border border-[var(--border-hairline)]">
              {ASPECT_OPTIONS.map((opt) => {
                const selected = overlaySettings.aspect === opt.value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => updateOverlaySettings({ aspect: opt.value })}
                    className={`py-1 rounded font-mono text-[10px] cursor-pointer transition-colors ${
                      selected
                        ? 'bg-[var(--ink-primary)] text-[var(--bg-panel)] font-semibold'
                        : 'text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Surface Mode + Alignment */}
          <div className="grid grid-cols-2 gap-2">
            <div className="space-y-1">
              <span className="font-mono text-[10px] uppercase text-[var(--ink-secondary)]">
                Surface
              </span>
              <div className="grid grid-cols-3 gap-0.5 p-0.5 rounded-md bg-[var(--bg-surface)] border border-[var(--border-hairline)]">
                {THEME_MODES.map((m) => {
                  const selected = overlaySettings.themeMode === m.value;
                  return (
                    <button
                      key={m.value}
                      type="button"
                      aria-pressed={selected}
                      onClick={() => updateOverlaySettings({ themeMode: m.value })}
                      className={`py-1 rounded font-mono text-[10px] cursor-pointer transition-colors ${
                        selected
                          ? 'bg-[var(--ink-primary)] text-[var(--bg-panel)] font-semibold'
                          : 'text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
                      }`}
                    >
                      {m.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="space-y-1">
              <span className="font-mono text-[10px] uppercase text-[var(--ink-secondary)]">
                Align
              </span>
              <div className="grid grid-cols-3 gap-0.5 p-0.5 rounded-md bg-[var(--bg-surface)] border border-[var(--border-hairline)]">
                {ALIGN_OPTIONS.map((a) => {
                  const selected = overlaySettings.align === a.value;
                  return (
                    <button
                      key={a.value}
                      type="button"
                      aria-pressed={selected}
                      onClick={() => updateOverlaySettings({ align: a.value })}
                      className={`py-1 rounded font-mono text-[10px] cursor-pointer transition-colors ${
                        selected
                          ? 'bg-[var(--ink-primary)] text-[var(--bg-panel)] font-semibold'
                          : 'text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
                      }`}
                    >
                      {a.label[0]}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Proportional Sliders */}
          <div className="space-y-2.5">
            <label className="block space-y-1">
              <div className="flex items-center justify-between font-mono text-[10px]">
                <span className="uppercase text-[var(--ink-secondary)]">Margin</span>
                <span className="text-[var(--ink-primary)] tabular-nums">
                  {overlaySettings.marginScale.toFixed(2)}x
                </span>
              </div>
              <input
                type="range"
                min={0.5}
                max={1.6}
                step={0.05}
                value={overlaySettings.marginScale}
                onPointerDown={commitHistorySnapshot}
                onChange={(e) =>
                  updateOverlaySettings({ marginScale: parseFloat(e.target.value) }, false)
                }
                className="w-full accent-[var(--ink-primary)] cursor-pointer"
              />
            </label>

            <label className="block space-y-1">
              <div className="flex items-center justify-between font-mono text-[10px]">
                <span className="uppercase text-[var(--ink-secondary)]">Type Scale</span>
                <span className="text-[var(--ink-primary)] tabular-nums">
                  {overlaySettings.typeScale.toFixed(2)}x
                </span>
              </div>
              <input
                type="range"
                min={0.7}
                max={1.5}
                step={0.05}
                value={overlaySettings.typeScale}
                onPointerDown={commitHistorySnapshot}
                onChange={(e) =>
                  updateOverlaySettings({ typeScale: parseFloat(e.target.value) }, false)
                }
                className="w-full accent-[var(--ink-primary)] cursor-pointer"
              />
            </label>

            <label className="block space-y-1">
              <div className="flex items-center justify-between font-mono text-[10px]">
                <span className="uppercase text-[var(--ink-secondary)]">Contrast Scrim</span>
                <span className="text-[var(--ink-primary)] tabular-nums">
                  {Math.round(overlaySettings.scrimStrength * 100)}%
                </span>
              </div>
              <input
                type="range"
                min={0}
                max={1}
                step={0.05}
                value={overlaySettings.scrimStrength}
                onPointerDown={commitHistorySnapshot}
                onChange={(e) =>
                  updateOverlaySettings({ scrimStrength: parseFloat(e.target.value) }, false)
                }
                className="w-full accent-[var(--ink-primary)] cursor-pointer"
              />
            </label>
          </div>

          {/* Toggle switches */}
          <div className="flex items-center justify-between gap-2 pt-1">
            <label className="flex items-center gap-2 cursor-pointer">
              <Switch.Root
                checked={overlaySettings.showMarks}
                onCheckedChange={(checked) => updateOverlaySettings({ showMarks: checked })}
                className="w-8 h-4.5 rounded-full bg-[var(--border-strong)] relative data-[state=checked]:bg-[var(--ink-primary)] transition-colors cursor-pointer"
              >
                <Switch.Thumb className="block w-3.5 h-3.5 rounded-full bg-[var(--bg-panel)] transition-transform translate-x-0.5 data-[state=checked]:translate-x-4" />
              </Switch.Root>
              <span className="font-mono text-[10px] uppercase text-[var(--ink-secondary)]">
                Crop & Grid
              </span>
            </label>

            <label className="flex items-center gap-2 cursor-pointer">
              <Switch.Root
                checked={overlaySettings.showMonogram}
                onCheckedChange={(checked) => updateOverlaySettings({ showMonogram: checked })}
                className="w-8 h-4.5 rounded-full bg-[var(--border-strong)] relative data-[state=checked]:bg-[var(--ink-primary)] transition-colors cursor-pointer"
              >
                <Switch.Thumb className="block w-3.5 h-3.5 rounded-full bg-[var(--bg-panel)] transition-transform translate-x-0.5 data-[state=checked]:translate-x-4" />
              </Switch.Root>
              <span className="font-mono text-[10px] uppercase text-[var(--ink-secondary)]">
                Seal
              </span>
            </label>
          </div>

          {/* Live Editorial Copy (undoable via commitHistorySnapshot on focus) */}
          <div className="space-y-2.5 pt-3 border-t border-[var(--border-hairline)]">
            <div className="font-mono text-[10px] uppercase tracking-[0.08em] text-[var(--ink-muted)]">
              Editorial Copy
            </div>

            <label className="block space-y-1">
              <span className="font-mono text-[10px] uppercase text-[var(--ink-secondary)]">
                Index / Edition
              </span>
              <input
                type="text"
                value={overlayCopy.eyebrow}
                onFocus={commitHistorySnapshot}
                onChange={(e) => updateOverlayCopy({ eyebrow: e.target.value })}
                className="w-full px-2.5 py-1.5 rounded-md bg-[var(--bg-surface)] border border-[var(--border-hairline)] text-xs text-[var(--ink-primary)] focus:border-[var(--accent)] outline-none"
              />
            </label>

            <label className="block space-y-1">
              <span className="font-mono text-[10px] uppercase text-[var(--ink-secondary)]">
                Title
              </span>
              <textarea
                rows={2}
                value={overlayCopy.headline}
                onFocus={commitHistorySnapshot}
                onChange={(e) => updateOverlayCopy({ headline: e.target.value })}
                className="w-full px-2.5 py-1.5 rounded-md bg-[var(--bg-surface)] border border-[var(--border-hairline)] text-xs text-[var(--ink-primary)] focus:border-[var(--accent)] outline-none resize-none"
              />
            </label>

            <label className="block space-y-1">
              <span className="font-mono text-[10px] uppercase text-[var(--ink-secondary)]">
                Caption
              </span>
              <textarea
                rows={2}
                value={overlayCopy.subcopy}
                onFocus={commitHistorySnapshot}
                onChange={(e) => updateOverlayCopy({ subcopy: e.target.value })}
                className="w-full px-2.5 py-1.5 rounded-md bg-[var(--bg-surface)] border border-[var(--border-hairline)] text-xs text-[var(--ink-primary)] focus:border-[var(--accent)] outline-none resize-none"
              />
            </label>

            <div className="grid grid-cols-2 gap-2">
              <label className="block space-y-1">
                <span className="font-mono text-[10px] uppercase text-[var(--ink-secondary)]">
                  Colophon
                </span>
                <input
                  type="text"
                  value={overlayCopy.footer}
                  onFocus={commitHistorySnapshot}
                  onChange={(e) => updateOverlayCopy({ footer: e.target.value })}
                  className="w-full px-2.5 py-1.5 rounded-md bg-[var(--bg-surface)] border border-[var(--border-hairline)] text-xs text-[var(--ink-primary)] focus:border-[var(--accent)] outline-none"
                />
              </label>
              <label className="block space-y-1">
                <span className="font-mono text-[10px] uppercase text-[var(--ink-secondary)]">
                  Stamp
                </span>
                <input
                  type="text"
                  value={overlayCopy.ctaLabel}
                  onFocus={commitHistorySnapshot}
                  onChange={(e) => updateOverlayCopy({ ctaLabel: e.target.value })}
                  className="w-full px-2.5 py-1.5 rounded-md bg-[var(--bg-surface)] border border-[var(--border-hairline)] text-xs text-[var(--ink-primary)] focus:border-[var(--accent)] outline-none"
                />
              </label>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
