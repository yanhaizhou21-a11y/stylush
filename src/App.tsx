import { useCallback, useEffect, useRef } from 'react';
import { generateBotanicalDemo, generateCrosswalkDemo } from './core/demoImages';
import { normalizeWorkingBitmap, resolveCanvasSize } from './core/layerStack';
import { MaskProvider } from './core/maskProvider';
import type { FragmentSlitParams } from './effects/fragmentSlit';
import {
  ASPECT_MAP,
  parseTextTokens,
  type InlineCutoutParams,
} from './effects/inlineCutout';
import { exportCanvasPng } from './export/png';
import { decodeLayersFromHash, encodeLayersToHash } from './presets/urlHash';
import { useStudioStore } from './state/studioStore';
import { CanvasStage } from './ui/CanvasStage';
import { Header, type ExportScale } from './ui/Header';
import { LayerList } from './ui/LayerList';
import { ParamControls } from './ui/ParamControls';
import { PresetPanel } from './ui/PresetPanel';
import { Toast } from './ui/Toast';

export function App() {
  const maskProviderRef = useRef<MaskProvider | null>(null);

  const workingSource = useStudioStore((s) => s.workingSource);
  const masterSource = useStudioStore((s) => s.masterSource);
  const sourceId = useStudioStore((s) => s.sourceId);
  const layers = useStudioStore((s) => s.layers);
  const selectedLayerId = useStudioStore((s) => s.selectedLayerId);
  const masksByLayerId = useStudioStore((s) => s.masksByLayerId);
  const renderTimeMs = useStudioStore((s) => s.renderTimeMs);

  const setSources = useStudioStore((s) => s.setSources);
  const setLayerMask = useStudioStore((s) => s.setLayerMask);
  const setScanning = useStudioStore((s) => s.setScanning);
  const triggerScanAnimation = useStudioStore((s) => s.triggerScanAnimation);
  const showToast = useStudioStore((s) => s.showToast);
  const replaceLayers = useStudioStore((s) => s.replaceLayers);
  const undo = useStudioStore((s) => s.undo);
  const redo = useStudioStore((s) => s.redo);

  const loadDemo = useCallback(
    async (demo: 'botanical' | 'crosswalk') => {
      const master =
        demo === 'crosswalk'
          ? await generateCrosswalkDemo()
          : await generateBotanicalDemo();
      const working = await normalizeWorkingBitmap(master, 1200);
      setSources({
        master,
        working,
        name: demo === 'crosswalk' ? 'Crosswalk Demo' : 'Botanical Demo',
        activeDemo: demo,
      });
      triggerScanAnimation();
      showToast(
        demo === 'crosswalk'
          ? 'Loaded Crosswalk Demo'
          : 'Loaded Botanical Flower Demo',
      );
    },
    [setSources, triggerScanAnimation, showToast],
  );

  const handleUploadFile = useCallback(
    async (file: File) => {
      if (!file.type.startsWith('image/')) {
        showToast('Please select a valid image file (PNG, JPG, WEBP).');
        return;
      }
      try {
        const master = await createImageBitmap(file);
        const working = await normalizeWorkingBitmap(master, 1200);
        setSources({
          master,
          working,
          name: file.name,
          activeDemo: 'upload',
        });
        triggerScanAnimation();
        showToast(`Loaded ${file.name} (${master.width}×${master.height})`);
      } catch {
        showToast('Failed to decode image file.');
      }
    },
    [setSources, triggerScanAnimation, showToast],
  );

  // Initialize MaskProvider, hydrate URL hash if present, and load initial demo
  useEffect(() => {
    const provider = new MaskProvider();
    maskProviderRef.current = provider;

    const hashLayers = decodeLayersFromHash(window.location.hash);
    if (hashLayers) {
      replaceLayers(hashLayers, false);
      showToast('Restored preset from URL');
    }

    void loadDemo('botanical');
    return () => {
      provider.dispose();
      maskProviderRef.current = null;
    };
  }, [loadDemo, replaceLayers, showToast]);

  // Keyboard Undo / Redo
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'TEXTAREA' || target.tagName === 'INPUT')
      ) {
        return;
      }
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        if (e.shiftKey) redo();
        else undo();
      } else if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'y') {
        e.preventDefault();
        redo();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [undo, redo]);

  // Run worker scan whenever workingSource or scan-affecting layer params change
  const scanFingerprint = JSON.stringify(
    layers.map((l) => {
      if (l.effectId === 'fragmentSlit') {
        const p = l.params as FragmentSlitParams;
        return {
          id: l.id,
          effectId: l.effectId,
          visible: l.visible,
          seed: l.seed,
          splitMode: p.splitMode,
          maxDepth: p.maxDepth,
          sensitivity: p.sensitivity,
          minCellSize: p.minCellSize,
          isolateBg: p.isolateBg,
          bgThreshold: p.bgThreshold,
        };
      }
      if (l.effectId === 'inlineCutout') {
        const p = l.params as InlineCutoutParams;
        return {
          id: l.id,
          effectId: l.effectId,
          visible: l.visible,
          seed: l.seed,
          slotCount: parseTextTokens(p.text).slotCount,
          aspectRatio: p.aspectRatio,
          splitRatio: p.splitRatio,
          saliencyBias: p.saliencyBias,
          cutoutSize: p.cutoutSize,
          aspectVariance: p.aspectVariance,
          minPadding: p.minPadding,
        };
      }
      return { id: l.id, effectId: l.effectId, seed: l.seed };
    }),
  );

  useEffect(() => {
    const provider = maskProviderRef.current;
    if (!provider || !workingSource || sourceId === 0) return;

    let cancelled = false;
    void (async () => {
      setScanning(true);
      try {
        await provider.ensureSource(sourceId, workingSource);
        if (cancelled) return;

        await Promise.all(
          layers.map(async (layer) => {
            if (!layer.visible) return;
            if (layer.effectId === 'fragmentSlit') {
              const p = layer.params as FragmentSlitParams;
              const mask = await provider.scanSubdivision(layer.id, {
                sourceId,
                seed: layer.seed,
                splitMode: p.splitMode,
                maxDepth: p.maxDepth,
                sensitivity: p.sensitivity,
                minCellSize: p.minCellSize,
                isolateBg: p.isolateBg,
                bgThreshold: p.bgThreshold,
              });
              if (!cancelled && mask) {
                setLayerMask(layer.id, mask);
              }
            } else if (layer.effectId === 'inlineCutout') {
              const p = layer.params as InlineCutoutParams;
              const dims = ASPECT_MAP[p.aspectRatio] ?? ASPECT_MAP['3:4'];
              const { slotCount } = parseTextTokens(p.text);
              const mask = await provider.scanCutouts(layer.id, {
                sourceId,
                seed: layer.seed,
                slotCount,
                posterWidth: dims.width,
                posterHeight: dims.height,
                splitRatio: p.splitRatio / 100,
                saliencyBias: p.saliencyBias / 100,
                cutoutSize: p.cutoutSize,
                aspectVariance: p.aspectVariance / 100,
                minPadding: p.minPadding,
                manualCutouts: [],
              });
              if (!cancelled && mask) {
                setLayerMask(layer.id, mask);
              }
            }
          }),
        );
      } finally {
        if (!cancelled) {
          setScanning(false);
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [workingSource, sourceId, scanFingerprint, layers, setLayerMask, setScanning]);

  const handleExportPng = useCallback(
    async (scale: ExportScale) => {
      if (!masterSource || !workingSource) return;
      try {
        const baseSize = resolveCanvasSize(
          workingSource.width,
          workingSource.height,
          layers,
        );
        const activeLayer = layers.find((l) => l.id === selectedLayerId) ?? layers[0];
        await exportCanvasPng({
          masterSource,
          layers,
          masksByLayerId,
          baseWidth: baseSize.width,
          baseHeight: baseSize.height,
          scale,
          filename: `STYLUSH-${activeLayer?.seed ?? 4091}-${scale}x.png`,
        });
        showToast(`Exported ${scale}× PNG`);
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Export failed';
        showToast(`Export failed: ${msg}`);
      }
    },
    [masterSource, workingSource, layers, masksByLayerId, selectedLayerId, showToast],
  );

  const handleShareUrl = useCallback(() => {
    const hash = encodeLayersToHash(layers);
    window.history.replaceState(null, '', hash);
    if (navigator.clipboard?.writeText) {
      void navigator.clipboard.writeText(window.location.href).then(
        () => showToast('Copied shareable preset URL'),
        () => showToast('Updated URL hash'),
      );
    } else {
      showToast('Updated URL hash');
    }
  }, [layers, showToast]);

  const selectedLayer = layers.find((l) => l.id === selectedLayerId) ?? layers[0];

  return (
    <div className="bg-studio-bg text-zinc-100 min-h-screen flex flex-col lg:h-screen lg:overflow-hidden selection:bg-sky-500/30 selection:text-sky-200">
      <Header
        onUploadFile={(f) => void handleUploadFile(f)}
        onExportPng={handleExportPng}
        onShareUrl={handleShareUrl}
      />

      <main className="flex-1 flex flex-col lg:flex-row min-h-0">
        <CanvasStage onUploadFile={(f) => void handleUploadFile(f)} />

        <aside className="w-full lg:w-[360px] xl:w-[375px] border-t lg:border-t-0 lg:border-l border-studio-border bg-studio-panel flex flex-col shrink-0 lg:h-full overflow-hidden">
          <LayerList />
          <PresetPanel onLoadDemo={(d) => void loadDemo(d)} />
          <ParamControls />

          <footer className="p-3 border-t border-studio-border bg-studio-surface/40 flex items-center justify-between text-[11px] font-mono text-zinc-500 shrink-0">
            <span>
              SEED:{' '}
              <strong className="text-zinc-300">
                {selectedLayer?.seed ?? 4091}
              </strong>
            </span>
            <span>{renderTimeMs}ms</span>
          </footer>
        </aside>
      </main>

      <Toast />
    </div>
  );
}
