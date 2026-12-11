import { StylushMark } from '@/components/StylushLogo';
import { useStudioStore } from '../state/studioStore';

interface StudioTopBarProps {
  onGoToIndex: () => void;
  onShareUrl: () => void;
  onOpenExportDialog: () => void;
  onQuickExportPng: () => void;
  isExporting: boolean;
}

export function StudioTopBar({
  onGoToIndex,
  onShareUrl,
  onOpenExportDialog,
  onQuickExportPng,
  isExporting,
}: StudioTopBarProps) {
  const theme = useStudioStore((s) => s.theme);
  const layers = useStudioStore((s) => s.layers);
  const selectedLayerId = useStudioStore((s) => s.selectedLayerId);
  const pastCount = useStudioStore((s) => s.past.length);
  const futureCount = useStudioStore((s) => s.future.length);
  const leftPanelOpen = useStudioStore((s) => s.leftPanelOpen);
  const rightPanelOpen = useStudioStore((s) => s.rightPanelOpen);

  const toggleTheme = useStudioStore((s) => s.toggleTheme);
  const toggleLeftPanel = useStudioStore((s) => s.toggleLeftPanel);
  const toggleRightPanel = useStudioStore((s) => s.toggleRightPanel);
  const undo = useStudioStore((s) => s.undo);
  const redo = useStudioStore((s) => s.redo);
  const resetActiveLayerToDefaults = useStudioStore(
    (s) => s.resetActiveLayerToDefaults,
  );

  const activeLayer = layers.find((l) => l.id === selectedLayerId) ?? layers[0];

  return (
    <header className="hidden lg:flex items-center justify-between gap-3 shrink-0">
      {/* Left studio brand pill matching Light-Stroke shell slot */}
      <div className="flex items-center gap-2 px-3 h-12 rounded-2xl bg-[var(--bg-panel)] border border-[var(--border-hairline)] shadow-[var(--card-shadow)]">
        <button
          type="button"
          onClick={onGoToIndex}
          className="flex items-center gap-2 pr-2.5 border-r border-[var(--border-hairline)] text-[var(--ink-primary)] hover:opacity-80 transition cursor-pointer"
          title="Back to All Tools"
        >
          <StylushMark size={18} className="shrink-0" />
          <span className="font-display text-sm font-bold tracking-tight">
            stylush
          </span>
        </button>

        <button
          type="button"
          onClick={onGoToIndex}
          className="px-2 py-1 rounded-md font-mono text-[11px] text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] hover:bg-[var(--bg-surface)] transition cursor-pointer"
        >
          All tools
        </button>

        <button
          type="button"
          onClick={toggleLeftPanel}
          aria-pressed={leftPanelOpen}
          title={leftPanelOpen ? 'Collapse left drawer' : 'Expand left drawer'}
          className="px-2 py-1 rounded-md border border-[var(--border-hairline)] font-mono text-[10px] text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] hover:bg-[var(--bg-surface)] transition cursor-pointer"
        >
          {leftPanelOpen ? 'Hide Rail' : 'Show Rail'}
        </button>
      </div>

      {/* Main workspace bar */}
      <div className="flex-1 flex items-center justify-between gap-3 px-4 h-12 rounded-2xl bg-[var(--bg-panel)] border border-[var(--border-hairline)] shadow-[var(--card-shadow)] min-w-0">
        <div className="flex items-center gap-3 min-w-0">
          <span className="font-display text-[15px] font-semibold tracking-tight text-[var(--ink-primary)] truncate">
            {activeLayer?.name ?? 'Blank Canvas'}
          </span>

          <div
            role="group"
            aria-label="History actions"
            className="inline-flex items-center rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-0.5"
          >
            <button
              type="button"
              onClick={undo}
              disabled={pastCount === 0}
              className="px-2.5 py-1 rounded-md font-mono text-[11px] text-[var(--ink-primary)] hover:bg-[var(--bg-panel)] disabled:opacity-40 transition cursor-pointer"
              title="Undo (Ctrl+Z)"
            >
              Undo
            </button>
            <button
              type="button"
              onClick={redo}
              disabled={futureCount === 0}
              className="px-2.5 py-1 rounded-md font-mono text-[11px] text-[var(--ink-primary)] hover:bg-[var(--bg-panel)] disabled:opacity-40 transition cursor-pointer"
              title="Redo (Ctrl+Shift+Z)"
            >
              Redo
            </button>
            <button
              type="button"
              onClick={resetActiveLayerToDefaults}
              disabled={!activeLayer}
              className="px-2.5 py-1 rounded-md font-mono text-[11px] text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] hover:bg-[var(--bg-panel)] disabled:opacity-40 transition cursor-pointer"
              title="Reset current effect parameters to defaults"
            >
              Reset
            </button>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={toggleRightPanel}
            aria-pressed={rightPanelOpen}
            className="px-2.5 py-1.5 rounded-lg border border-[var(--border-hairline)] font-mono text-[11px] text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] hover:bg-[var(--bg-surface)] transition cursor-pointer"
          >
            {rightPanelOpen ? 'Hide Inspector' : 'Inspector'}
          </button>

          <button
            type="button"
            onClick={onShareUrl}
            className="px-3 py-1.5 rounded-lg border border-[var(--border-hairline)] font-mono text-[11px] text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] hover:bg-[var(--bg-surface)] transition cursor-pointer"
          >
            Share
          </button>

          <button
            type="button"
            onClick={toggleTheme}
            title="Toggle Light Workbench / Darkroom theme"
            className="px-3 py-1.5 rounded-full border border-[var(--border-strong)] font-mono text-[10px] uppercase tracking-wider text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] transition cursor-pointer"
          >
            {theme === 'paper' ? 'Darkroom' : 'Light'}
          </button>

          <button
            type="button"
            onClick={onQuickExportPng}
            disabled={isExporting}
            className="px-3 py-1.5 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] font-mono text-[11px] font-medium text-[var(--ink-primary)] hover:opacity-90 disabled:opacity-50 transition cursor-pointer"
          >
            {isExporting ? 'Saving…' : 'Quick PNG'}
          </button>

          <button
            type="button"
            onClick={onOpenExportDialog}
            style={{ background: 'var(--cta-bg)', color: 'var(--cta-ink)' }}
            className="px-4 py-1.5 rounded-lg font-mono text-[11px] font-semibold hover:opacity-90 transition cursor-pointer"
          >
            Export
          </button>
        </div>
      </div>
    </header>
  );
}
