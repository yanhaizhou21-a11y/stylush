import * as Select from '@radix-ui/react-select';
import * as Tabs from '@radix-ui/react-tabs';
import { motion, useReducedMotion } from 'motion/react';
import { lazy, Suspense, useMemo, useRef, useState } from 'react';
import { GENRE_DEMOS, type GenreDemoId } from '../core/demoCatalog';
import { resolveCanvasSize } from '../core/layerStack';
import type { RasterExportFormat } from '../export/raster';
import { useStudioStore } from '../state/studioStore';
import { BrandKitPanel } from './BrandKitPanel';
import { CanvasStage } from './CanvasStage';
import { ColoursPanel } from './ColoursPanel';
import { LayerList } from './LayerList';
import { LeftRailTabs } from './LeftRailTabs';
import { ParamControls } from './ParamControls';
import { PresetPanel } from './PresetPanel';
import { StudioTopBar } from './StudioTopBar';
import { TemplatesPanel } from './TemplatesPanel';

const ExportDialog = lazy(() =>
  import('./ExportDialog').then((m) => ({ default: m.ExportDialog })),
);

export type ExportScale = 1 | 2 | 4;

interface StudioViewProps {
  onGoToIndex: () => void;
  onUploadFile: (file: File) => void;
  onSelectBlankCanvas: () => void;
  onLoadDemo: (demo: 'botanical' | 'crosswalk') => void;
  onLoadGenreDemo: (genre: GenreDemoId) => void;
  onExportPng: (scale: ExportScale) => Promise<void>;
  onExportRaster: (
    format: RasterExportFormat,
    scale: ExportScale,
    quality: number,
  ) => Promise<void>;
  onExportPsd: () => Promise<void>;
  onExportSvg: () => Promise<void>;
  onExportWebm: () => Promise<void>;
  onBatchFiles: (files: FileList) => void;
  onShareUrl: () => void;
}

export function StudioView({
  onGoToIndex,
  onUploadFile,
  onSelectBlankCanvas,
  onLoadDemo,
  onLoadGenreDemo,
  onExportPng,
  onExportRaster,
  onExportPsd,
  onExportSvg,
  onExportWebm,
  onBatchFiles,
  onShareUrl,
}: StudioViewProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const batchInputRef = useRef<HTMLInputElement | null>(null);
  const prefersReducedMotion = useReducedMotion();
  const [exportScale, setExportScale] = useState<ExportScale>(1);
  const [isExporting, setIsExporting] = useState(false);
  const [isExportingPsd, setIsExportingPsd] = useState(false);
  const [isExportingSvg, setIsExportingSvg] = useState(false);
  const [isExportingWebm, setIsExportingWebm] = useState(false);
  const [exportDialogOpen, setExportDialogOpen] = useState(false);
  const [seedSpinCount, setSeedSpinCount] = useState(0);

  const theme = useStudioStore((s) => s.theme);
  const activeDemo = useStudioStore((s) => s.activeDemo);
  const workingSource = useStudioStore((s) => s.workingSource);
  const layers = useStudioStore((s) => s.layers);
  const selectedLayerId = useStudioStore((s) => s.selectedLayerId);
  const masksByLayerId = useStudioStore((s) => s.masksByLayerId);
  const renderTimeMs = useStudioStore((s) => s.renderTimeMs);
  const leftRailTab = useStudioStore((s) => s.leftRailTab);
  const leftPanelOpen = useStudioStore((s) => s.leftPanelOpen);
  const rightPanelOpen = useStudioStore((s) => s.rightPanelOpen);

  const goToIndex = onGoToIndex;
  const toggleTheme = useStudioStore((s) => s.toggleTheme);
  const setLayerSeed = useStudioStore((s) => s.setLayerSeed);
  const triggerScanAnimation = useStudioStore((s) => s.triggerScanAnimation);
  const setLeftRailTab = useStudioStore((s) => s.setLeftRailTab);

  const selectedLayer = layers.find((l) => l.id === selectedLayerId) ?? layers[0];
  const selectedMask = selectedLayer ? masksByLayerId[selectedLayer.id] ?? null : null;

  const canvasSize = useMemo(() => {
    if (!workingSource) return { width: 900, height: 1200 };
    return resolveCanvasSize(workingSource.width, workingSource.height, layers);
  }, [workingSource, layers]);

  const metricLabel =
    selectedMask?.algorithm === 'cutout'
      ? 'SLOTS'
      : selectedMask?.algorithm === 'structure'
        ? 'LOBES'
        : 'CELLS';
  const metricValue =
    selectedMask?.algorithm === 'cutout'
      ? selectedMask.cutouts.length
      : selectedMask?.algorithm === 'structure'
        ? selectedMask.lobeSeeds?.length ?? 0
        : selectedMask?.cells.length ?? 0;

  const handleNewVariation = () => {
    if (!selectedLayer) return;
    const nextSeed = Math.floor(1000 + Math.random() * 899999);
    setLayerSeed(selectedLayer.id, nextSeed);
    setSeedSpinCount((c) => c + 1);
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

  const handleExportSvgClick = async () => {
    if (isExportingSvg) return;
    setIsExportingSvg(true);
    try {
      await onExportSvg();
    } finally {
      setIsExportingSvg(false);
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

  const renderSourceBar = () => (
    <div className="grid grid-cols-3 gap-1.5">
      <button
        type="button"
        onClick={onSelectBlankCanvas}
        className={`py-1.5 px-2 rounded-lg border font-mono text-[11px] transition cursor-pointer ${
          activeDemo === 'blank'
            ? 'bg-[var(--ink-primary)] text-[var(--bg-panel)] border-[var(--ink-primary)] font-semibold'
            : 'border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
        }`}
      >
        Blank
      </button>
      <button
        type="button"
        onClick={() => fileInputRef.current?.click()}
        className="py-1.5 px-2 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-panel)] font-mono text-[11px] text-[var(--ink-primary)] hover:bg-[var(--bg-surface)] transition cursor-pointer"
      >
        Upload
      </button>
      <Select.Root
        value=""
        onValueChange={(val) => {
          if (val === 'botanical-poppy') onLoadDemo('botanical');
          else if (val === 'crosswalk-coastal') onLoadDemo('crosswalk');
          else onLoadGenreDemo(val as GenreDemoId);
        }}
      >
        <Select.Trigger
          aria-label="Load sample image"
          className="inline-flex items-center justify-between gap-1 py-1.5 px-2 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] font-mono text-[11px] text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] hover:border-[var(--border-strong)] transition cursor-pointer"
        >
          <Select.Value placeholder="Samples" />
          <Select.Icon className="text-[var(--ink-muted)]">▾</Select.Icon>
        </Select.Trigger>
        <Select.Portal>
          <Select.Content
            position="popper"
            sideOffset={4}
            align="start"
            className="z-50 min-w-[160px] overflow-hidden rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-strong)] shadow-lg"
          >
            <Select.Viewport className="p-1">
              {GENRE_DEMOS.map((g) => (
                <Select.Item
                  key={g.id}
                  value={g.id}
                  className="px-2.5 py-1.5 rounded-lg text-xs font-mono text-[var(--ink-primary)] cursor-pointer focus:outline-none data-[highlighted]:bg-[var(--bg-surface)]"
                >
                  <Select.ItemText>{g.tag[0] + g.tag.slice(1).toLowerCase()}</Select.ItemText>
                </Select.Item>
              ))}
              <Select.Item
                value="botanical-poppy"
                className="px-2.5 py-1.5 rounded-lg text-xs font-mono text-[var(--ink-primary)] cursor-pointer focus:outline-none data-[highlighted]:bg-[var(--bg-surface)]"
              >
                <Select.ItemText>Poppy Field</Select.ItemText>
              </Select.Item>
              <Select.Item
                value="crosswalk-coastal"
                className="px-2.5 py-1.5 rounded-lg text-xs font-mono text-[var(--ink-primary)] cursor-pointer focus:outline-none data-[highlighted]:bg-[var(--bg-surface)]"
              >
                <Select.ItemText>Coastal Night</Select.ItemText>
              </Select.Item>
            </Select.Viewport>
          </Select.Content>
        </Select.Portal>
      </Select.Root>
    </div>
  );

  return (
    <div className="min-h-screen lg:h-screen lg:overflow-hidden bg-[var(--bg-page)] text-[var(--ink-primary)] flex flex-col lg:p-2 lg:gap-2">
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

      {/* Mobile Header */}
      <header className="lg:hidden min-h-14 py-1.5 px-3 border-b border-[var(--border-hairline)] bg-[var(--bg-panel)] flex items-center justify-between gap-2 shrink-0">
        <div className="flex items-center gap-2 min-w-0">
          <button
            type="button"
            onClick={goToIndex}
            className="min-h-[44px] px-3 rounded-lg border border-[var(--border-strong)] font-mono text-[10px] uppercase tracking-wider text-[var(--ink-primary)] shrink-0"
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
            className="min-h-[44px] px-3 rounded-lg border border-[var(--border-strong)] font-mono text-[10px] uppercase tracking-wider"
          >
            Upload
          </button>
          <button
            type="button"
            disabled={isExporting}
            onClick={() => setExportDialogOpen(true)}
            style={{ background: 'var(--cta-bg)', color: 'var(--cta-ink)' }}
            className="min-h-[44px] px-3.5 rounded-lg font-mono text-[10px] font-semibold uppercase tracking-wider disabled:opacity-50 cursor-pointer"
          >
            {isExporting ? 'Export…' : 'Export'}
          </button>
        </div>
      </header>

      {/* Desktop Floating Top Bar */}
      <StudioTopBar
        onGoToIndex={goToIndex}
        onShareUrl={onShareUrl}
        onOpenExportDialog={() => setExportDialogOpen(true)}
        onQuickExportPng={() => void handleExportClick()}
        isExporting={isExporting}
      />

      {/* Main 3-Zone Floating Workbench */}
      <div className="flex-1 flex flex-col lg:flex-row lg:gap-2 min-h-0">
        {/* Desktop 2-Tier Left Rail (Vertical Tab Strip + Floating Drawer Card) */}
        <div className="hidden lg:flex gap-2 min-h-0 shrink-0">
          <LeftRailTabs />

          {leftPanelOpen && (
            <aside className="w-[292px] rounded-2xl bg-[var(--bg-panel)] border border-[var(--border-hairline)] shadow-[var(--card-shadow)] flex flex-col min-h-0 overflow-hidden">
              <div className="px-4 py-3 border-b border-[var(--border-hairline)] flex items-center justify-between gap-2 shrink-0">
                <h2 className="font-display text-sm font-semibold tracking-tight capitalize text-[var(--ink-primary)]">
                  {leftRailTab === 'looks'
                    ? 'Looks & Source'
                    : leftRailTab === 'templates'
                      ? 'Templates'
                      : leftRailTab === 'colours'
                        ? 'Colours'
                        : leftRailTab === 'brand'
                          ? 'Brand Kit'
                          : 'Layers'}
                </h2>
                {selectedLayer && (
                  <span className="font-mono text-[10px] text-[var(--ink-muted)]">
                    #{selectedLayer.seed}
                  </span>
                )}
              </div>

              <div className="flex-1 overflow-y-auto p-4 space-y-4">
                {leftRailTab === 'looks' && (
                  <>
                    {renderSourceBar()}
                    {selectedLayer && (
                      <motion.button
                        type="button"
                        onClick={handleNewVariation}
                        whileTap={prefersReducedMotion ? undefined : { scale: 0.98 }}
                        transition={{ duration: 0.12 }}
                        style={{ background: 'var(--cta-bg)', color: 'var(--cta-ink)' }}
                        className="w-full py-2.5 px-3 rounded-xl text-left hover:opacity-90 transition cursor-pointer"
                      >
                        <div className="font-mono text-xs font-semibold flex items-center gap-1.5">
                          <motion.span
                            aria-hidden="true"
                            className="inline-block"
                            animate={
                              prefersReducedMotion ? undefined : { rotate: seedSpinCount * 180 }
                            }
                            transition={{ type: 'spring', stiffness: 320, damping: 22 }}
                          >
                            ↻
                          </motion.span>
                          <span>New variation</span>
                        </div>
                        <div className="text-[11px] opacity-80">
                          Reshuffle seed and rescan image
                        </div>
                      </motion.button>
                    )}

                    {layers.length > 0 ? (
                      <PresetPanel />
                    ) : (
                      <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-3 text-xs text-[var(--ink-secondary)] leading-relaxed space-y-2">
                        <p>
                          Blank canvas active. Pick a gradient theme in{' '}
                          <button
                            type="button"
                            onClick={() => setLeftRailTab('colours')}
                            className="underline font-medium text-[var(--ink-primary)] cursor-pointer"
                          >
                            Colours
                          </button>{' '}
                          or add an effect in{' '}
                          <button
                            type="button"
                            onClick={() => setLeftRailTab('layers')}
                            className="underline font-medium text-[var(--ink-primary)] cursor-pointer"
                          >
                            Layers
                          </button>
                          .
                        </p>
                      </div>
                    )}
                  </>
                )}

                {leftRailTab === 'templates' && <TemplatesPanel />}
                {leftRailTab === 'colours' && <ColoursPanel />}
                {leftRailTab === 'brand' && <BrandKitPanel />}
                {leftRailTab === 'layers' && <LayerList />}
              </div>
            </aside>
          )}
        </div>

        {/* Center Canvas Stage */}
        <CanvasStage onUploadFile={onUploadFile} />

        {/* Desktop Right Floating Inspector Card */}
        {rightPanelOpen && (
          <aside className="hidden lg:flex w-[288px] shrink-0 rounded-2xl bg-[var(--bg-panel)] border border-[var(--border-hairline)] shadow-[var(--card-shadow)] flex-col justify-between min-h-0 overflow-hidden">
            <div className="px-4 py-3 border-b border-[var(--border-hairline)] flex items-center justify-between gap-2 shrink-0">
              <span className="font-display text-sm font-semibold tracking-tight text-[var(--ink-primary)]">
                Inspector
              </span>
              <div className="flex items-center gap-2 font-mono text-[10px] text-[var(--ink-muted)]">
                <span>
                  {canvasSize.width}×{canvasSize.height}
                </span>
                <span>·</span>
                <span>{renderTimeMs}ms</span>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto px-4 py-3 space-y-4">
              {layers.length > 0 ? (
                <ParamControls />
              ) : (
                <ColoursPanel />
              )}
            </div>

            <div className="p-3.5 border-t border-[var(--border-hairline)] space-y-2 shrink-0 bg-[var(--bg-panel)]">
              <div className="flex items-center justify-between gap-2 font-mono text-[10px] text-[var(--ink-muted)]">
                <span>
                  {metricLabel}: <strong className="text-[var(--ink-primary)]">{metricValue}</strong>
                </span>
                <Select.Root
                  value={String(exportScale)}
                  onValueChange={(v) => setExportScale(Number(v) as ExportScale)}
                >
                  <Select.Trigger
                    aria-label="Export scale"
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[var(--bg-surface)] border border-[var(--border-hairline)] font-mono text-[10px] text-[var(--ink-primary)]"
                  >
                    <Select.Value />
                    <Select.Icon className="text-[var(--ink-muted)]">▾</Select.Icon>
                  </Select.Trigger>
                  <Select.Portal>
                    <Select.Content className="z-50 overflow-hidden rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-strong)] shadow-lg">
                      <Select.Viewport className="p-1">
                        {(['1', '2', '4'] as const).map((val) => (
                          <Select.Item
                            key={val}
                            value={val}
                            className="px-2.5 py-1.5 rounded-lg text-xs font-mono text-[var(--ink-primary)] cursor-pointer focus:outline-none data-[highlighted]:bg-[var(--bg-surface)]"
                          >
                            <Select.ItemText>{val}× PNG</Select.ItemText>
                          </Select.Item>
                        ))}
                      </Select.Viewport>
                    </Select.Content>
                  </Select.Portal>
                </Select.Root>
              </div>

              <div className="grid grid-cols-4 gap-1.5">
                <button
                  type="button"
                  disabled={isExportingPsd}
                  onClick={() => void handleExportPsdClick()}
                  className="py-1.5 px-2 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] font-mono text-[10px] uppercase tracking-wider text-[var(--ink-primary)] hover:border-[var(--border-strong)] disabled:opacity-50 transition cursor-pointer"
                >
                  {isExportingPsd ? 'PSD…' : 'PSD'}
                </button>
                <button
                  type="button"
                  disabled={isExportingSvg}
                  onClick={() => void handleExportSvgClick()}
                  className="py-1.5 px-2 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] font-mono text-[10px] uppercase tracking-wider text-[var(--ink-primary)] hover:border-[var(--border-strong)] disabled:opacity-50 transition cursor-pointer"
                >
                  {isExportingSvg ? 'SVG…' : 'SVG'}
                </button>
                <button
                  type="button"
                  disabled={isExportingWebm}
                  onClick={() => void handleExportWebmClick()}
                  className="py-1.5 px-2 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] font-mono text-[10px] uppercase tracking-wider text-[var(--ink-primary)] hover:border-[var(--border-strong)] disabled:opacity-50 transition cursor-pointer"
                >
                  {isExportingWebm ? 'REC…' : 'WEBM'}
                </button>
                <button
                  type="button"
                  onClick={() => batchInputRef.current?.click()}
                  className="py-1.5 px-2 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] font-mono text-[10px] uppercase tracking-wider text-[var(--ink-primary)] hover:border-[var(--border-strong)] transition cursor-pointer"
                >
                  BATCH
                </button>
              </div>
            </div>
          </aside>
        )}

        {/* Mobile & Tablet Inspector Drawer (< 1024px) */}
        <section className="lg:hidden border-t border-[var(--border-hairline)] bg-[var(--bg-panel)]">
          <div className="p-3 border-b border-[var(--border-hairline)] flex flex-wrap items-center justify-between gap-2">
            <button
              type="button"
              onClick={handleNewVariation}
              style={{ background: 'var(--cta-bg)', color: 'var(--cta-ink)' }}
              className="min-h-[44px] px-4 rounded-lg font-mono text-[11px] font-semibold uppercase tracking-wider"
            >
              ↻ New Variation ({selectedLayer?.seed ?? 4091})
            </button>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={toggleTheme}
                className="min-h-[44px] px-3 rounded-full border border-[var(--border-strong)] font-mono text-[10px] uppercase"
              >
                {theme === 'paper' ? 'Dark' : 'Light'}
              </button>
              <button
                type="button"
                onClick={onShareUrl}
                className="min-h-[44px] px-3 rounded-lg border border-[var(--border-strong)] font-mono text-[10px] uppercase"
              >
                Share
              </button>
            </div>
          </div>

          <Tabs.Root defaultValue="controls">
            <Tabs.List className="grid grid-cols-5 border-b border-[var(--border-hairline)]">
              {(
                [
                  ['controls', 'Controls'],
                  ['templates', 'Templates'],
                  ['colours', 'Colours'],
                  ['brand', 'Brand'],
                  ['layers', `Layers (${layers.length})`],
                ] as const
              ).map(([val, label]) => (
                <Tabs.Trigger
                  key={val}
                  value={val}
                  className="min-h-[44px] px-1 font-mono text-[10px] uppercase tracking-wider text-[var(--ink-muted)] data-[state=active]:text-[var(--ink-primary)] data-[state=active]:border-b-2 data-[state=active]:border-[var(--accent)]"
                >
                  {label}
                </Tabs.Trigger>
              ))}
            </Tabs.List>

            <div className="p-4">
              <Tabs.Content value="controls" className="space-y-4">
                {renderSourceBar()}
                <ParamControls />
                <PresetPanel />
              </Tabs.Content>
              <Tabs.Content value="templates">
                <TemplatesPanel />
              </Tabs.Content>
              <Tabs.Content value="colours">
                <ColoursPanel />
              </Tabs.Content>
              <Tabs.Content value="brand">
                <BrandKitPanel />
              </Tabs.Content>
              <Tabs.Content value="layers" className="space-y-4">
                <LayerList />
                <div className="grid grid-cols-2 gap-2 pt-2 border-t border-[var(--border-hairline)]">
                  <button
                    type="button"
                    disabled={isExportingPsd}
                    onClick={() => void handleExportPsdClick()}
                    className="min-h-[44px] rounded-lg border border-[var(--border-strong)] font-mono text-xs disabled:opacity-50"
                  >
                    {isExportingPsd ? 'Exporting PSD…' : 'Export PSD'}
                  </button>
                  <button
                    type="button"
                    disabled={isExportingSvg}
                    onClick={() => void handleExportSvgClick()}
                    className="min-h-[44px] rounded-lg border border-[var(--border-strong)] font-mono text-xs disabled:opacity-50"
                  >
                    {isExportingSvg ? 'Exporting SVG…' : 'Export SVG'}
                  </button>
                </div>
              </Tabs.Content>
            </div>
          </Tabs.Root>
        </section>
      </div>

      {exportDialogOpen && (
        <Suspense fallback={null}>
          <ExportDialog
            open={exportDialogOpen}
            onClose={() => setExportDialogOpen(false)}
            baseWidth={canvasSize.width}
            baseHeight={canvasSize.height}
            layerCount={layers.length}
            onExportRaster={onExportRaster}
            onExportPsd={onExportPsd}
            onExportSvg={onExportSvg}
            onExportWebm={onExportWebm}
          />
        </Suspense>
      )}
    </div>
  );
}
