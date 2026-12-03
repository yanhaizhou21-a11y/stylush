import { useCallback, useEffect, useRef } from 'react';
import { getToolByEffectId, type ToolCatalogItem } from './catalog/toolCatalog';
import { generateBotanicalDemo, generateCrosswalkDemo } from './core/demoImages';
import { normalizeWorkingBitmap, resolveCanvasSize } from './core/layerStack';
import { MaskProvider } from './core/maskProvider';
import { buildToolPath, getDocumentTitle, parseRoute } from './core/router';
import type { FragmentSlitParams } from './effects/fragmentSlit';
import {
  ASPECT_MAP,
  parseTextTokens,
  type InlineCutoutParams,
} from './effects/inlineCutout';
import { runBatchPresetExport } from './export/batch';
import { exportCanvasPng } from './export/png';
import { downloadLayeredPsd } from './export/psd';
import { exportAnimatedWebm } from './export/video';
import { decodeLayersFromHash, encodeLayersToHash } from './presets/urlHash';
import { useStudioStore } from './state/studioStore';
import { IndexView } from './ui/IndexView';
import { StudioView, type ExportScale } from './ui/StudioView';
import { Toast } from './ui/Toast';

export function App() {
  const maskProviderRef = useRef<MaskProvider | null>(null);

  const view = useStudioStore((s) => s.view);
  const theme = useStudioStore((s) => s.theme);
  const activeDemo = useStudioStore((s) => s.activeDemo);
  const workingSource = useStudioStore((s) => s.workingSource);
  const masterSource = useStudioStore((s) => s.masterSource);
  const sourceId = useStudioStore((s) => s.sourceId);
  const layers = useStudioStore((s) => s.layers);
  const selectedLayerId = useStudioStore((s) => s.selectedLayerId);
  const masksByLayerId = useStudioStore((s) => s.masksByLayerId);

  const setView = useStudioStore((s) => s.setView);
  const openToolInStudio = useStudioStore((s) => s.openToolInStudio);
  const setSources = useStudioStore((s) => s.setSources);
  const setLayerMask = useStudioStore((s) => s.setLayerMask);
  const setLayerSeed = useStudioStore((s) => s.setLayerSeed);
  const setScanning = useStudioStore((s) => s.setScanning);
  const triggerScanAnimation = useStudioStore((s) => s.triggerScanAnimation);
  const showToast = useStudioStore((s) => s.showToast);
  const replaceLayers = useStudioStore((s) => s.replaceLayers);
  const undo = useStudioStore((s) => s.undo);
  const redo = useStudioStore((s) => s.redo);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'darkroom');
  }, [theme]);

  const loadDemo = useCallback(
    async (demo: 'botanical' | 'crosswalk', silent = false) => {
      const master =
        demo === 'crosswalk'
          ? await generateCrosswalkDemo()
          : await generateBotanicalDemo();
      const working = await normalizeWorkingBitmap(master, 1200);
      setSources({
        master,
        working,
        name: demo === 'crosswalk' ? 'Coastal Night' : 'Poppy Field',
        activeDemo: demo,
      });
      triggerScanAnimation();
      if (!silent) {
        showToast(
          demo === 'crosswalk'
            ? 'Loaded Coastal Night Demo'
            : 'Loaded Poppy Field Demo',
        );
      }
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

  // Initialize MaskProvider, hydrate URL hash or route path, and load initial demo.
  useEffect(() => {
    const provider = new MaskProvider();
    maskProviderRef.current = provider;

    const hashLayers = decodeLayersFromHash(window.location.hash);
    if (hashLayers) {
      replaceLayers(hashLayers, false);
      setView('studio');
      showToast('Restored preset from URL');
      void loadDemo('botanical', true);
    } else {
      const route = parseRoute(window.location.pathname);
      if (route.view === 'studio' && route.tool.effectId) {
        openToolInStudio(route.tool.effectId);
        void loadDemo(route.tool.defaultDemo ?? 'botanical', true);
      } else {
        if (route.view === 'unknown') {
          window.history.replaceState(null, '', '/');
          showToast('Tool not found. Showing all tools.');
        }
        void loadDemo('botanical', true);
      }
    }

    return () => {
      provider.dispose();
      maskProviderRef.current = null;
    };
  }, [loadDemo, openToolInStudio, replaceLayers, setView, showToast]);

  // Keep browser Back/Forward navigation synced with view and active tool.
  useEffect(() => {
    const onPopState = () => {
      const route = parseRoute(window.location.pathname);
      if (route.view === 'studio' && route.tool.effectId) {
        openToolInStudio(route.tool.effectId);
      } else {
        setView('index');
      }
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, [openToolInStudio, setView]);

  // Sync browser tab title to the active route or selected layer.
  useEffect(() => {
    if (view === 'index') {
      document.title = getDocumentTitle({ view: 'index' });
      return;
    }
    const activeLayer = layers.find((l) => l.id === selectedLayerId) ?? layers[0];
    const tool = activeLayer ? getToolByEffectId(activeLayer.effectId) : undefined;
    document.title = tool
      ? getDocumentTitle({ view: 'studio', tool })
      : 'Studio | Stylush';
  }, [view, layers, selectedLayerId]);

  // Studio keyboard shortcuts: Undo/Redo + Space for New Variation.
  useEffect(() => {
    if (view !== 'studio') return;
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
      } else if (e.code === 'Space' || (!e.metaKey && !e.ctrlKey && e.key.toLowerCase() === 'r')) {
        e.preventDefault();
        const activeLayer = layers.find((l) => l.id === selectedLayerId) ?? layers[0];
        if (activeLayer) {
          setLayerSeed(activeLayer.id, Math.floor(1000 + Math.random() * 899999));
          triggerScanAnimation();
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [view, undo, redo, layers, selectedLayerId, setLayerSeed, triggerScanAnimation]);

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
      return {
        id: l.id,
        effectId: l.effectId,
        visible: l.visible,
        scope: l.scope,
        seed: l.seed,
      };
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
            } else if (layer.scope !== 'whole') {
              const mask = await provider.scanSubdivision(layer.id, {
                sourceId,
                seed: layer.seed,
                splitMode: 'bsp',
                maxDepth: 6,
                sensitivity: 68,
                minCellSize: 34,
                isolateBg: true,
                bgThreshold: 34,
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

  const handleOpenTool = useCallback(
    (item: ToolCatalogItem) => {
      if (item.status !== 'live' || !item.effectId) return;
      openToolInStudio(item.effectId);
      const nextPath = buildToolPath(item.slug);
      if (window.location.pathname !== nextPath) {
        window.history.pushState(null, '', nextPath);
      }
      if (
        activeDemo !== 'upload' &&
        item.defaultDemo &&
        item.defaultDemo !== activeDemo
      ) {
        void loadDemo(item.defaultDemo, true);
      }
    },
    [activeDemo, loadDemo, openToolInStudio],
  );

  const handleGoToIndex = useCallback(() => {
    setView('index');
    if (window.location.pathname !== '/' || window.location.hash) {
      window.history.pushState(null, '', '/');
    }
  }, [setView]);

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

  const handleExportPsd = useCallback(async () => {
    if (!masterSource || !workingSource) return;
    try {
      const baseSize = resolveCanvasSize(
        workingSource.width,
        workingSource.height,
        layers,
      );
      const activeLayer = layers.find((l) => l.id === selectedLayerId) ?? layers[0];
      await downloadLayeredPsd({
        masterSource,
        layers,
        masksByLayerId,
        width: baseSize.width,
        height: baseSize.height,
        filename: `STYLUSH-${activeLayer?.seed ?? 4091}.psd`,
      });
      showToast('Exported layered PSD');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'PSD export failed';
      showToast(`PSD export failed: ${msg}`);
    }
  }, [masterSource, workingSource, layers, masksByLayerId, selectedLayerId, showToast]);

  const handleExportWebm = useCallback(async () => {
    if (!workingSource) return;
    try {
      const baseSize = resolveCanvasSize(
        workingSource.width,
        workingSource.height,
        layers,
      );
      const activeLayer = layers.find((l) => l.id === selectedLayerId) ?? layers[0];
      showToast('Recording 24-frame WebM loop…');
      await exportAnimatedWebm({
        masterSource: workingSource,
        layers,
        masksByLayerId,
        width: baseSize.width,
        height: baseSize.height,
        frames: 24,
        fps: 12,
        filename: `STYLUSH-${activeLayer?.seed ?? 4091}-loop.webm`,
      });
      showToast('Exported WebM loop');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'WebM export failed';
      showToast(`WebM export failed: ${msg}`);
    }
  }, [workingSource, layers, masksByLayerId, selectedLayerId, showToast]);

  const handleBatchFiles = useCallback(
    async (files: FileList) => {
      if (files.length === 0) return;
      showToast(`Batch applying preset to ${files.length} image(s)…`);
      const res = await runBatchPresetExport({ files, layers, scale: 1 });
      if (res.failed > 0) {
        showToast(`Batch done: ${res.succeeded} exported, ${res.failed} failed`);
      } else {
        showToast(`Batch exported ${res.succeeded} PNG(s)`);
      }
    },
    [layers, showToast],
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

  return (
    <>
      {view === 'index' ? (
        <IndexView onOpenTool={handleOpenTool} />
      ) : (
        <StudioView
          onGoToIndex={handleGoToIndex}
          onUploadFile={(f) => void handleUploadFile(f)}
          onLoadDemo={(d) => void loadDemo(d)}
          onExportPng={handleExportPng}
          onExportPsd={handleExportPsd}
          onExportWebm={handleExportWebm}
          onBatchFiles={(files) => void handleBatchFiles(files)}
          onShareUrl={handleShareUrl}
        />
      )}
      <Toast />
    </>
  );
}
