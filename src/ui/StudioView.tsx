import * as Select from '@radix-ui/react-select';
import * as Tabs from '@radix-ui/react-tabs';
import { useMemo, useRef, useState } from 'react';
import { resolveCanvasSize } from '../core/layerStack';
import { useStudioStore } from '../state/studioStore';
import { CanvasStage } from './CanvasStage';
import { LayerList } from './LayerList';
import { ParamControls } from './ParamControls';
import { PresetPanel } from './PresetPanel';

export type ExportScale = 1 | 2 | 4;

interface StudioViewProps {
  onGoToIndex: () => void;
  onUploadFile: (file: File) => void;
  onLoadDemo: (demo: 'botanical' | 'crosswalk') => void;
  onExportPng: (scale: ExportScale) => Promise<void>;
  onExportPsd: () => Promise<void>;
  onExportWebm: () => Promise<void>;
  onBatchFiles: (files: FileList) => void;
  onShareUrl: () => void;
}

export function StudioView({
  onGoToIndex,
  onUploadFile,
  onLoadDemo,
  onExportPng,
  onExportPsd,
  onExportWebm,
  onBatchFiles,
  onShareUrl,
}: StudioViewProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const batchInputRef = useRef<HTMLInputElement | null>(null);
  const [exportScale, setExportScale] = useState<ExportScale>(1);
  const [isExporting, setIsExporting] = useState(false);
  const [isExportingPsd, setIsExportingPsd] = useState(false);
  const [isExportingWebm, setIsExportingWebm] = useState(false);

  const theme = useStudioStore((s) => s.theme);
  const workingSource = useStudioStore((s) => s.workingSource);
  const layers = useStudioStore((s) => s.layers);
  const selectedLayerId = useStudioStore((s) => s.selectedLayerId);
  const masksByLayerId = useStudioStore((s) => s.masksByLayerId);
  const renderTimeMs = useStudioStore((s) => s.renderTimeMs);

  const goToIndex = onGoToIndex;
  const toggleTheme = useStudioStore((s) => s.toggleTheme);
  const setLayerSeed = useStudioStore((s) => s.setLayerSeed);
  const triggerScanAnimation = useStudioStore((s) => s.triggerScanAnimation);

  const selectedLayer = layers.find((l) => l.id === selectedLayerId) ?? layers[0];
  const selectedMask = selectedLayer ? masksByLayerId[selectedLayer.id] ?? null : null;

  const canvasSize = useMemo(() => {
    if (!workingSource) return { width: 900, height: 1200 };
    return resolveCanvasSize(workingSource.width, workingSource.height, layers);
  }, [workingSource, layers]);

  const metricLabel = selectedMask?.algorithm === 'cutout' ? 'SLOTS' : 'CELLS';
  const metricValue =
    selectedMask?.algorithm === 'cutout'
      ? selectedMask.cutouts.length
      : selectedMask?.cells.length ?? 0;

  const handleNewVariation = () => {
    if (!selectedLayer) return;
    const nextSeed = Math.floor(1000 + Math.random() * 899999);
    setLayerSeed(selectedLayer.id, nextSeed);
    triggerScanAnimation();
  };

  const handleExportClick = async () => {
    if (isExporting) return;
    setIsExporting(true);
    try {
      await onExportPng(exportScale);
    } finally {
      setIsExporting(false);
    }
  };

  const handleExportPsdClick = async () => {
    if (isExportingPsd) return;
    setIsExportingPsd(true);
    try {
      await onExportPsd();
    } finally {
      setIsExportingPsd(false);
    }
  };

  const handleExportWebmClick = async () => {
    if (isExportingWebm) return;
    setIsExportingWebm(true);
    try {
      await onExportWebm();
    } finally {
      setIsExportingWebm(false);
    }
  };

  return (
    <div className="min-h-screen lg:h-screen lg:overflow-hidden bg-[var(--bg-page)] text-[var(--ink-primary)] flex flex-col">
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) {
            onUploadFile(file);
            e.target.value = '';
          }
        }}
      />
      <input
        ref={batchInputRef}
        type="file"
        multiple
        accept="image/*"
        className="hidden"
        onChange={(e) => {
          const files = e.target.files;
          if (files && files.length > 0) {
            onBatchFiles(files);
            e.target.value = '';
          }
        }}
      />

      <header className="lg:hidden min-h-14 py-1.5 px-3 border-b border-[var(--border-hairline)] bg-[var(--bg-panel)] flex items-center justify-between gap-2 shrink-0">
        <div className="flex items-center gap-2 min-w-0">
          <button
            type="button"
            onClick={goToIndex}
            className="min-h-[44px] px-3 rounded-md border border-[var(--border-strong)] font-mono text-[10px] uppercase tracking-wider text-[var(--ink-primary)] shrink-0"
          >
            ← Tools
          </button>
          <span className="font-mono text-xs font-semibold truncate">
            {selectedLayer?.name ?? 'STUDIO'}
          </span>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="min-h-[44px] px-3 rounded-md border border-[var(--border-strong)] font-mono text-[10px] uppercase tracking-wider"
          >
            Upload
          </button>
          <button
            type="button"
            disabled={isExporting}
            onClick={() => void handleExportClick()}
            className="min-h-[44px] px-3.5 rounded-md bg-[var(--ink-primary)] text-[var(--bg-page)] font-mono text-[10px] font-semibold uppercase tracking-wider disabled:opacity-50"
          >
            {isExporting ? 'Export…' : 'Export'}
          </button>
        </div>
      </header>

      <div className="flex-1 flex flex-col lg:grid lg:grid-cols-[300px_minmax(0,1fr)_250px] min-h-0">
        <aside className="hidden lg:flex flex-col border-r border-[var(--border-hairline)] bg-[var(--bg-panel)] min-h-0">
          <div className="p-4 border-b border-[var(--border-hairline)] space-y-3 shrink-0">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <img
                  src="/icon.svg"
                  alt=""
                  width={18}
                  height={18}
                  className="w-[18px] h-[18px] rounded-sm shrink-0"
                />
                <span className="font-display text-base font-bold tracking-tight">stylush</span>
                <span className="font-mono text-[10px] uppercase tracking-widest text-[var(--ink-muted)] truncate">
                  / {selectedLayer?.name ?? 'STUDIO'}
                </span>
              </div>
              <button
                type="button"
                onClick={toggleTheme}
                title="Toggle Paper / Darkroom theme"
                className="px-2.5 py-1 rounded-full border border-[var(--border-strong)] font-mono text-[9px] uppercase tracking-wider text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] shrink-0"
              >
                {theme === 'paper' ? 'DARK' : 'PAPER'}
              </button>
            </div>

            <div className="flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={goToIndex}
                className="px-3 py-1.5 rounded-md border border-[var(--border-strong)] font-mono text-[10px] uppercase tracking-wider text-[var(--ink-primary)] hover:bg-[var(--bg-surface)] transition"
              >
                ← ALL TOOLS
              </button>
              <button
                type="button"
                onClick={onShareUrl}
                className="px-3 py-1.5 rounded-md border border-[var(--border-hairline)] font-mono text-[10px] uppercase tracking-wider text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] hover:border-[var(--border-strong)] transition"
              >
                COPY LINK
              </button>
            </div>

            <div className="flex items-center justify-between font-mono text-[10px] uppercase tracking-widest text-[var(--ink-muted)] pt-1">
              <span>VARIATION</span>
              <span className="text-[var(--ink-primary)]">
                {selectedLayer?.seed ?? 4091}
              </span>
            </div>

            <button
              type="button"
              onClick={handleNewVariation}
              className="w-full py-2.5 px-3 rounded-md bg-[var(--ink-primary)] text-[var(--bg-page)] text-left hover:opacity-90 transition"
            >
              <div className="font-mono text-[11px] font-semibold uppercase tracking-wider">
                ↻ NEW VARIATION
              </div>
              <div className="text-[10px] opacity-75">
                Reshuffle seed &amp; rescan image
              </div>
            </button>

            <div className="grid grid-cols-3 gap-1.5 pt-1">
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="py-1.5 px-2 rounded-md border border-[var(--border-strong)] bg-[var(--bg-elevated)] font-mono text-[10px] uppercase tracking-wider text-[var(--ink-primary)] hover:bg-[var(--bg-surface)] transition"
              >
                Upload
              </button>
              <button
                type="button"
                onClick={() => onLoadDemo('botanical')}
                className="py-1.5 px-2 rounded-md border border-[var(--border-hairline)] bg-[var(--bg-surface)] font-mono text-[10px] uppercase tracking-wider text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] transition"
              >
                Poppy Field
              </button>
              <button
                type="button"
                onClick={() => onLoadDemo('crosswalk')}
                className="py-1.5 px-2 rounded-md border border-[var(--border-hairline)] bg-[var(--bg-surface)] font-mono text-[10px] uppercase tracking-wider text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] transition"
              >
                Coastal Night
              </button>
            </div>
          </div>

          <div className="flex-1 overflow-y-auto px-4 py-2 space-y-4">
            <ParamControls />
            <div className="pt-2 border-t border-[var(--border-hairline)]">
              <PresetPanel />
            </div>
          </div>
        </aside>

        {/* CENTER CANVAS STAGE */}
        <CanvasStage onUploadFile={onUploadFile} />

        {/* RIGHT RAIL (Desktop Output + Layers + Export) */}
        <aside className="hidden lg:flex flex-col justify-between border-l border-[var(--border-hairline)] bg-[var(--bg-panel)] p-4 min-h-0">
          <div className="space-y-6 overflow-y-auto pr-0.5">
            <div className="space-y-2">
              <div className="font-mono text-[10px] uppercase tracking-widest text-[var(--ink-muted)] text-right">
                OUTPUT
              </div>
              <dl className="grid grid-cols-2 gap-y-1.5 font-mono text-[11px]">
                <dt className="text-[var(--ink-muted)]">RES</dt>
                <dd className="text-right">
                  {canvasSize.width}×{canvasSize.height}
                </dd>
                <dt className="text-[var(--ink-muted)]">{metricLabel}</dt>
                <dd className="text-right">{metricValue}</dd>
                <dt className="text-[var(--ink-muted)]">RENDER</dt>
                <dd className="text-right">{renderTimeMs}ms</dd>
              </dl>
            </div>

            <div className="pt-4 border-t border-[var(--border-hairline)]">
              <LayerList />
            </div>
          </div>

          <div className="pt-4 border-t border-[var(--border-hairline)] space-y-2 shrink-0">
            <div className="flex items-center justify-between gap-2">
              <span className="font-mono text-[10px] uppercase tracking-widest text-[var(--ink-muted)]">
                SCALE
              </span>
              <Select.Root
                value={String(exportScale)}
                onValueChange={(v) => setExportScale(Number(v) as ExportScale)}
              >
                <Select.Trigger
                  aria-label="Export scale"
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-[var(--bg-elevated)] border border-[var(--border-strong)] font-mono text-[10px] text-[var(--ink-primary)] focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
                >
                  <Select.Value />
                  <Select.Icon className="text-[var(--ink-muted)]">▾</Select.Icon>
                </Select.Trigger>
                <Select.Portal>
                  <Select.Content className="z-50 overflow-hidden rounded-md bg-[var(--bg-elevated)] border border-[var(--border-strong)]">
                    <Select.Viewport className="p-1">
                      {(['1', '2', '4'] as const).map((val) => (
                        <Select.Item
                          key={val}
                          value={val}
                          className="px-2.5 py-1.5 rounded text-xs font-mono text-[var(--ink-primary)] cursor-pointer focus:outline-none data-[highlighted]:bg-[var(--bg-surface)]"
                        >
                          <Select.ItemText>{val}× PNG</Select.ItemText>
                        </Select.Item>
                      ))}
                    </Select.Viewport>
                  </Select.Content>
                </Select.Portal>
              </Select.Root>
            </div>

            <button
              type="button"
              disabled={isExporting}
              onClick={() => void handleExportClick()}
              className="w-full py-2.5 px-4 rounded-md border border-[var(--ink-primary)] bg-[var(--ink-primary)] text-[var(--bg-page)] font-mono text-[11px] font-semibold uppercase tracking-widest hover:opacity-90 disabled:opacity-50 transition"
            >
              {isExporting ? 'EXPORTING…' : 'EXPORT PNG'}
            </button>

            <div className="grid grid-cols-3 gap-1.5">
              <button
                type="button"
                disabled={isExportingPsd}
                onClick={() => void handleExportPsdClick()}
                className="py-1.5 px-2 rounded-md border border-[var(--border-strong)] font-mono text-[10px] uppercase tracking-wider text-[var(--ink-primary)] hover:bg-[var(--bg-surface)] disabled:opacity-50 transition"
              >
                {isExportingPsd ? 'PSD…' : 'PSD'}
              </button>
              <button
                type="button"
                disabled={isExportingWebm}
                onClick={() => void handleExportWebmClick()}
                className="py-1.5 px-2 rounded-md border border-[var(--border-strong)] font-mono text-[10px] uppercase tracking-wider text-[var(--ink-primary)] hover:bg-[var(--bg-surface)] disabled:opacity-50 transition"
              >
                {isExportingWebm ? 'REC…' : 'WEBM'}
              </button>
              <button
                type="button"
                onClick={() => batchInputRef.current?.click()}
                className="py-1.5 px-2 rounded-md border border-[var(--border-strong)] font-mono text-[10px] uppercase tracking-wider text-[var(--ink-primary)] hover:bg-[var(--bg-surface)] transition"
              >
                BATCH
              </button>
            </div>
          </div>
        </aside>

        <section className="lg:hidden border-t border-[var(--border-hairline)] bg-[var(--bg-panel)]">
          <div className="p-3 border-b border-[var(--border-hairline)] flex flex-wrap items-center justify-between gap-2">
            <button
              type="button"
              onClick={handleNewVariation}
              className="min-h-[44px] px-4 rounded-md bg-[var(--ink-primary)] text-[var(--bg-page)] font-mono text-[11px] font-semibold uppercase tracking-wider"
            >
              ↻ New Variation ({selectedLayer?.seed ?? 4091})
            </button>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={toggleTheme}
                className="min-h-[44px] px-3 rounded-full border border-[var(--border-strong)] font-mono text-[10px] uppercase"
              >
                {theme === 'paper' ? 'Dark' : 'Paper'}
              </button>
              <button
                type="button"
                onClick={onShareUrl}
                className="min-h-[44px] px-3 rounded-md border border-[var(--border-strong)] font-mono text-[10px] uppercase"
              >
                Share
              </button>
            </div>
          </div>

          <Tabs.Root defaultValue="controls">
            <Tabs.List className="grid grid-cols-3 border-b border-[var(--border-hairline)]">
              <Tabs.Trigger
                value="controls"
                className="min-h-[44px] font-mono text-[11px] uppercase tracking-wider text-[var(--ink-muted)] data-[state=active]:text-[var(--ink-primary)] data-[state=active]:border-b-2 data-[state=active]:border-[var(--accent)]"
              >
                Controls
              </Tabs.Trigger>
              <Tabs.Trigger
                value="layers"
                className="min-h-[44px] font-mono text-[11px] uppercase tracking-wider text-[var(--ink-muted)] data-[state=active]:text-[var(--ink-primary)] data-[state=active]:border-b-2 data-[state=active]:border-[var(--accent)]"
              >
                Layers ({layers.length})
              </Tabs.Trigger>
              <Tabs.Trigger
                value="presets"
                className="min-h-[44px] font-mono text-[11px] uppercase tracking-wider text-[var(--ink-muted)] data-[state=active]:text-[var(--ink-primary)] data-[state=active]:border-b-2 data-[state=active]:border-[var(--accent)]"
              >
                Presets
              </Tabs.Trigger>
            </Tabs.List>

            <div className="p-4">
              <Tabs.Content value="controls" className="focus-visible:ring-2 focus-visible:ring-[var(--accent)] rounded-md">
                <ParamControls />
              </Tabs.Content>
              <Tabs.Content value="layers" className="focus-visible:ring-2 focus-visible:ring-[var(--accent)] rounded-md">
                <LayerList />
              </Tabs.Content>
              <Tabs.Content value="presets" className="focus-visible:ring-2 focus-visible:ring-[var(--accent)] rounded-md space-y-4">
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => onLoadDemo('botanical')}
                    className="min-h-[44px] rounded-md border border-[var(--border-strong)] font-mono text-xs"
                  >
                    Poppy Field
                  </button>
                  <button
                    type="button"
                    onClick={() => onLoadDemo('crosswalk')}
                    className="min-h-[44px] rounded-md border border-[var(--border-strong)] font-mono text-xs"
                  >
                    Coastal Night
                  </button>
                  <button
                    type="button"
                    disabled={isExportingPsd}
                    onClick={() => void handleExportPsdClick()}
                    className="min-h-[44px] rounded-md border border-[var(--border-strong)] font-mono text-xs disabled:opacity-50"
                  >
                    {isExportingPsd ? 'Exporting PSD…' : 'Export PSD'}
                  </button>
                  <button
                    type="button"
                    onClick={() => batchInputRef.current?.click()}
                    className="min-h-[44px] rounded-md border border-[var(--border-strong)] font-mono text-xs"
                  >
                    Batch Apply
                  </button>
                </div>
                <PresetPanel />
              </Tabs.Content>
            </div>
          </Tabs.Root>
        </section>
      </div>
    </div>
  );
}
