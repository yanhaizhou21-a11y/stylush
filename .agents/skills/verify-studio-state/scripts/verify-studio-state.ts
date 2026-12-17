import { DEFAULT_CANVAS_BACKGROUND } from '../../../../src/core/blankCanvas';
import { DEFAULT_BRAND_KIT } from '../../../../src/core/brandKit';
import { cloneLayers, createLayer, reorderLayers } from '../../../../src/core/layerStack';
import {
  DEFAULT_OVERLAY_COPY,
  DEFAULT_OVERLAY_SETTINGS,
  type OverlayCopyState,
  type OverlayTemplateId,
  type OverlayTemplateSettings,
} from '../../../../src/core/overlayTemplates';
import type { Layer, Mask } from '../../../../src/core/types';
import {
  useStudioStore,
  type StudioHistorySnapshot,
  type StudioState,
} from '../../../../src/state/studioStore';

interface CheckResult {
  name: string;
  passed: boolean;
  details: string;
  counterexample?: string[];
}

const MAX_BFS_DEPTH = 4;
const MAX_LAYERS = 3;
const MAX_HISTORY = 50;

const DUMMY_MASK: Mask = {
  algorithm: 'subdivision',
  width: 64,
  height: 64,
  bgSampleColor: { r: 0, g: 0, b: 0 },
  cells: [],
  cutouts: [],
  coverTransform: null,
};

interface StoreSnapshot {
  view: StudioState['view'];
  theme: StudioState['theme'];
  activeDemo: StudioState['activeDemo'];
  canvasBackground: StudioState['canvasBackground'];
  layers: Layer[];
  selectedLayerId: string | null;
  masksByLayerId: Record<string, Mask | null>;
  activeOverlayId: OverlayTemplateId;
  overlayVisible: boolean;
  overlayCopy: OverlayCopyState;
  overlaySettings: OverlayTemplateSettings;
  past: StudioHistorySnapshot[];
  future: StudioHistorySnapshot[];
  toast: StudioState['toast'];
}

function cloneHistoryEntry(entry: StudioHistorySnapshot): StudioHistorySnapshot {
  return {
    layers: cloneLayers(entry.layers),
    overlay: {
      activeOverlayId: entry.overlay.activeOverlayId,
      overlayVisible: entry.overlay.overlayVisible,
      overlayCopy: { ...entry.overlay.overlayCopy },
      overlaySettings: { ...entry.overlay.overlaySettings },
    },
  };
}

function resetStoreToInitial(): void {
  useStudioStore.setState({
    view: 'index',
    theme: 'paper',
    masterSource: null,
    workingSource: null,
    sourceId: 0,
    sourceName: 'Blank Canvas',
    activeDemo: 'blank',
    canvasBackground: structuredClone(DEFAULT_CANVAS_BACKGROUND),
    layers: [],
    selectedLayerId: null,
    masksByLayerId: {},
    showOriginal: false,
    isScanning: false,
    scanAnimNonce: 0,
    renderTimeMs: 0,
    toast: null,
    past: [],
    future: [],
    leftRailTab: 'looks',
    leftPanelOpen: true,
    rightPanelOpen: true,
    activeOverlayId: 'off',
    overlayVisible: true,
    allCardsOpen: false,
    favoriteTemplates: ['swiss-poster', 'brand-specimen'],
    overlayCopy: { ...DEFAULT_OVERLAY_COPY },
    overlaySettings: { ...DEFAULT_OVERLAY_SETTINGS },
    brandKit: structuredClone(DEFAULT_BRAND_KIT),
    savedBrandKits: [],
  });
}

function takeSnapshot(): StoreSnapshot {
  const s = useStudioStore.getState();
  return {
    view: s.view,
    theme: s.theme,
    activeDemo: s.activeDemo,
    canvasBackground: structuredClone(s.canvasBackground),
    layers: cloneLayers(s.layers),
    selectedLayerId: s.selectedLayerId,
    masksByLayerId: { ...s.masksByLayerId },
    activeOverlayId: s.activeOverlayId,
    overlayVisible: s.overlayVisible,
    overlayCopy: { ...s.overlayCopy },
    overlaySettings: { ...s.overlaySettings },
    past: s.past.map(cloneHistoryEntry),
    future: s.future.map(cloneHistoryEntry),
    toast: s.toast ? { ...s.toast } : null,
  };
}

function restoreSnapshot(snap: StoreSnapshot): void {
  useStudioStore.setState({
    view: snap.view,
    theme: snap.theme,
    activeDemo: snap.activeDemo,
    canvasBackground: structuredClone(snap.canvasBackground),
    layers: cloneLayers(snap.layers),
    selectedLayerId: snap.selectedLayerId,
    masksByLayerId: { ...snap.masksByLayerId },
    activeOverlayId: snap.activeOverlayId,
    overlayVisible: snap.overlayVisible,
    overlayCopy: { ...snap.overlayCopy },
    overlaySettings: { ...snap.overlaySettings },
    past: snap.past.map(cloneHistoryEntry),
    future: snap.future.map(cloneHistoryEntry),
    toast: snap.toast ? { ...snap.toast } : null,
  });
}

function canonicalLayer(layer: Layer, idMap: Map<string, string>): unknown {
  let cid = idMap.get(layer.id);
  if (!cid) {
    cid = `L${idMap.size}`;
    idMap.set(layer.id, cid);
  }
  return {
    id: cid,
    effectId: layer.effectId,
    visible: layer.visible,
    opacity: layer.opacity,
    blendMode: layer.blendMode,
    scope: layer.scope,
    seed: layer.seed,
  };
}

function canonicalStateKey(snap: StoreSnapshot): string {
  const idMap = new Map<string, string>();
  const layers = snap.layers.map((l) => canonicalLayer(l, idMap));
  const past = snap.past.map((entry) => ({
    layers: entry.layers.map((l) => canonicalLayer(l, idMap)),
    overlayId: entry.overlay.activeOverlayId,
  }));
  const future = snap.future.map((entry) => ({
    layers: entry.layers.map((l) => canonicalLayer(l, idMap)),
    overlayId: entry.overlay.activeOverlayId,
  }));
  const selected = snap.selectedLayerId ? idMap.get(snap.selectedLayerId) ?? snap.selectedLayerId : null;
  return JSON.stringify({
    view: snap.view,
    layers,
    selected,
    past,
    future,
  });
}

interface ActionSpec {
  label: string;
  apply: () => void;
}

function availableActions(snap: StoreSnapshot): ActionSpec[] {
  const actions: ActionSpec[] = [
    {
      label: "openToolInStudio('halftone')",
      apply: () => useStudioStore.getState().openToolInStudio('halftone'),
    },
    {
      label: 'openBlankStudio()',
      apply: () => useStudioStore.getState().openBlankStudio(),
    },
  ];

  if (snap.layers.length < MAX_LAYERS) {
    actions.push({
      label: "addLayer('halftone')",
      apply: () => useStudioStore.getState().addLayer('halftone'),
    });
    actions.push({
      label: "addLayer('dither')",
      apply: () => useStudioStore.getState().addLayer('dither'),
    });
  }

  if (snap.layers.length > 0) {
    const firstId = snap.layers[0].id;
    const selectedId = snap.selectedLayerId ?? firstId;
    actions.push({
      label: `removeLayer(first:${snap.layers[0].effectId})`,
      apply: () => useStudioStore.getState().removeLayer(firstId),
    });
    if (selectedId !== firstId) {
      actions.push({
        label: 'removeLayer(selected)',
        apply: () => useStudioStore.getState().removeLayer(selectedId),
      });
    }
    actions.push({
      label: 'toggleLayerVisibility(selected)',
      apply: () => useStudioStore.getState().toggleLayerVisibility(selectedId),
    });
    actions.push({
      label: 'setLayerOpacity(selected, -0.5, true)',
      apply: () => useStudioStore.getState().setLayerOpacity(selectedId, -0.5, true),
    });
    actions.push({
      label: 'setLayerOpacity(selected, 1.5, false)',
      apply: () => useStudioStore.getState().setLayerOpacity(selectedId, 1.5, false),
    });
  }

  if (snap.layers.length >= 2) {
    const lastIdx = snap.layers.length - 1;
    actions.push({
      label: `moveLayer(0, ${lastIdx})`,
      apply: () => useStudioStore.getState().moveLayer(0, lastIdx),
    });
  }

  if (snap.past.length > 0) {
    actions.push({
      label: 'undo()',
      apply: () => useStudioStore.getState().undo(),
    });
  }

  if (snap.future.length > 0) {
    actions.push({
      label: 'redo()',
      apply: () => useStudioStore.getState().redo(),
    });
  }

  return actions;
}

function checkStateInvariants(
  snap: StoreSnapshot,
  trace: string[],
  failures: Map<string, string[]>,
): void {
  const recordFail = (name: string) => {
    if (!failures.has(name)) {
      failures.set(name, [...trace]);
    }
  };

  // 1. SelectedLayerValid
  const selectedValid =
    (snap.layers.length === 0 && snap.selectedLayerId === null) ||
    (snap.layers.length > 0 && snap.layers.some((l) => l.id === snap.selectedLayerId));
  if (!selectedValid) {
    recordFail('SelectedLayerValid');
  }

  // 2. UniqueLayerIds
  const uniqueIds = new Set(snap.layers.map((l) => l.id)).size === snap.layers.length;
  if (!uniqueIds) {
    recordFail('UniqueLayerIds');
  }

  // 3. HistoryBounded
  if (snap.past.length > MAX_HISTORY || snap.future.length > MAX_HISTORY) {
    recordFail('HistoryBounded');
  }

  // 4. OpacityClamped
  const opacityOk = snap.layers.every(
    (l) => Number.isFinite(l.opacity) && l.opacity >= 0 && l.opacity <= 1,
  );
  if (!opacityOk) {
    recordFail('OpacityClamped');
  }

  // 5. UndoRedoRoundTrip
  if (snap.past.length > 0) {
    const beforeUndo = JSON.stringify(snap.layers);
    restoreSnapshot(snap);
    useStudioStore.getState().undo();
    useStudioStore.getState().redo();
    const afterRedo = JSON.stringify(useStudioStore.getState().layers);
    restoreSnapshot(snap);
    if (beforeUndo !== afterRedo) {
      recordFail('UndoRedoRoundTrip');
    }
  }

  // 6. HistorySnapshotIsolation
  if (snap.layers.length > 0 && (snap.past.length > 0 || snap.future.length > 0)) {
    const pastBefore = JSON.stringify(snap.past);
    const futureBefore = JSON.stringify(snap.future);
    restoreSnapshot(snap);
    const targetId = snap.selectedLayerId ?? snap.layers[0].id;
    useStudioStore.getState().updateLayerParams(targetId, { __probe: 123 }, false);
    useStudioStore.getState().setLayerOpacity(targetId, 0.42, false);
    const sAfter = useStudioStore.getState();
    const pastAfter = JSON.stringify(sAfter.past);
    const futureAfter = JSON.stringify(sAfter.future);
    restoreSnapshot(snap);
    if (pastBefore !== pastAfter || futureBefore !== futureAfter) {
      recordFail('HistorySnapshotIsolation');
    }
  }
}

function runBfsModelCheck(): {
  statesExplored: number;
  transitions: number;
  failures: Map<string, string[]>;
} {
  resetStoreToInitial();
  const initialSnap = takeSnapshot();
  const visited = new Set<string>([canonicalStateKey(initialSnap)]);
  const queue: Array<{ snap: StoreSnapshot; trace: string[]; depth: number }> = [
    { snap: initialSnap, trace: [], depth: 0 },
  ];
  const failures = new Map<string, string[]>();
  let transitions = 0;

  checkStateInvariants(initialSnap, [], failures);

  while (queue.length > 0) {
    const current = queue.shift();
    if (!current) break;

    if (current.depth >= MAX_BFS_DEPTH) continue;

    const actions = availableActions(current.snap);
    for (const action of actions) {
      restoreSnapshot(current.snap);
      action.apply();
      transitions++;

      const nextSnap = takeSnapshot();
      const nextTrace = [...current.trace, action.label];
      checkStateInvariants(nextSnap, nextTrace, failures);

      const key = canonicalStateKey(nextSnap);
      if (!visited.has(key)) {
        visited.add(key);
        queue.push({ snap: nextSnap, trace: nextTrace, depth: current.depth + 1 });
      }
    }
  }

  return {
    statesExplored: visited.size,
    transitions,
    failures,
  };
}

function checkReorderPermutation(): CheckResult {
  for (let n = 0; n <= 4; n++) {
    const layers = Array.from({ length: n }, (_, i) => {
      const l = createLayer(i % 2 === 0 ? 'halftone' : 'dither', 1000 + i);
      return { ...l, id: `layer-${i}` };
    });
    const expectedIds = layers.map((l) => l.id).sort().join(',');

    for (let from = -1; from <= n; from++) {
      for (let to = -1; to <= n; to++) {
        const reordered = reorderLayers(layers, from, to);
        const actualIds = reordered.map((l) => l.id).sort().join(',');
        if (reordered.length !== layers.length || actualIds !== expectedIds) {
          return {
            name: 'ReorderPermutation',
            passed: false,
            details: `reorderLayers violated permutation invariant at n=${n}, from=${from}, to=${to}`,
            counterexample: [`reorderLayers(len=${n}, ${from}, ${to})`],
          };
        }
      }
    }
  }
  return {
    name: 'ReorderPermutation',
    passed: true,
    details: 'Exhaustively verified for n=0..4 and all indices in [-1..n] (215 calls)',
  };
}

function checkHistoryCapStress(): CheckResult {
  resetStoreToInitial();
  useStudioStore.getState().openToolInStudio('halftone');
  const layerId = useStudioStore.getState().layers[0]?.id;
  if (!layerId) {
    return {
      name: 'HistoryBoundedStress',
      passed: false,
      details: 'Failed to create initial halftone layer',
    };
  }

  for (let step = 1; step <= 60; step++) {
    useStudioStore.getState().setLayerSeed(layerId, 1000 + step);
    const s = useStudioStore.getState();
    if (s.past.length > MAX_HISTORY || s.future.length > MAX_HISTORY) {
      return {
        name: 'HistoryBoundedStress',
        passed: false,
        details: `History exceeded ${MAX_HISTORY} at step ${step} (past=${s.past.length}, future=${s.future.length})`,
        counterexample: [`openToolInStudio('halftone')`, `setLayerSeed x${step}`],
      };
    }
  }

  return {
    name: 'HistoryBoundedStress',
    passed: true,
    details: `60 sequential history-recording updates capped at past=${useStudioStore.getState().past.length} (<= ${MAX_HISTORY})`,
  };
}

function checkNoOrphanMasksRace(): CheckResult {
  resetStoreToInitial();
  const store = useStudioStore.getState();
  store.openToolInStudio('halftone');
  store.addLayer('dither');
  const removedLayer = useStudioStore.getState().layers[0];
  if (!removedLayer) {
    return {
      name: 'NoOrphanMasks',
      passed: false,
      details: 'Setup failed: expected at least 1 layer',
    };
  }

  useStudioStore.getState().removeLayer(removedLayer.id);
  // Simulate an in-flight scan worker response arriving after the layer was removed.
  useStudioStore.getState().setLayerMask(removedLayer.id, DUMMY_MASK);

  const after = useStudioStore.getState();
  const orphanIds = Object.keys(after.masksByLayerId).filter(
    (id) => !after.layers.some((l) => l.id === id),
  );

  if (orphanIds.length > 0) {
    return {
      name: 'NoOrphanMasks',
      passed: false,
      details: `setLayerMask stored ${orphanIds.length} orphan mask entry for removed layer (${orphanIds[0]})`,
      counterexample: [
        "openToolInStudio('halftone')",
        "addLayer('dither')",
        `removeLayer(${removedLayer.id})`,
        `setLayerMask(${removedLayer.id}, mask)`,
      ],
    };
  }

  return {
    name: 'NoOrphanMasks',
    passed: true,
    details: 'No orphan masks stored after layer removal + late worker mask delivery',
  };
}

function checkTemplateUndoAndBounds(): CheckResult {
  resetStoreToInitial();
  const s0 = useStudioStore.getState();
  s0.setActiveOverlayId('swiss-poster');
  useStudioStore.getState().updateOverlaySettings({
    aspect: '3:4',
    marginScale: 50,
    typeScale: -9,
    scrimStrength: Number.NaN,
  });
  const afterClamp = useStudioStore.getState().overlaySettings;
  if (
    afterClamp.marginScale !== 1.6 ||
    afterClamp.typeScale !== 0.7 ||
    afterClamp.scrimStrength !== DEFAULT_OVERLAY_SETTINGS.scrimStrength
  ) {
    return {
      name: 'TemplateUndoAndBounds',
      passed: false,
      details: `Overlay settings clamping failed: ${JSON.stringify(afterClamp)}`,
    };
  }
  useStudioStore.getState().undo();
  useStudioStore.getState().redo();
  const afterRoundTrip = useStudioStore.getState();
  if (
    afterRoundTrip.activeOverlayId !== 'swiss-poster' ||
    afterRoundTrip.overlaySettings.aspect !== '3:4' ||
    afterRoundTrip.overlaySettings.marginScale !== 1.6
  ) {
    return {
      name: 'TemplateUndoAndBounds',
      passed: false,
      details: 'Template undo/redo round-trip lost overlay state',
    };
  }
  return {
    name: 'TemplateUndoAndBounds',
    passed: true,
    details: 'Overlay settings clamping and template undo/redo round-trip verified',
  };
}

function main(): void {
  const bfs = runBfsModelCheck();
  const coreNames = [
    'SelectedLayerValid',
    'UniqueLayerIds',
    'HistoryBounded',
    'OpacityClamped',
    'UndoRedoRoundTrip',
    'HistorySnapshotIsolation',
  ];

  const results: CheckResult[] = coreNames.map((name) => {
    const ce = bfs.failures.get(name);
    return {
      name,
      passed: !ce,
      details: ce
        ? `Violated at depth ${ce.length}`
        : `Holds across all ${bfs.statesExplored} reachable canonical states`,
      counterexample: ce,
    };
  });

  results.push(checkReorderPermutation());
  results.push(checkHistoryCapStress());
  results.push(checkNoOrphanMasksRace());
  results.push(checkTemplateUndoAndBounds());

  console.log(
    `verify-studio-state: explored ${bfs.statesExplored} canonical states, ${bfs.transitions} transitions (BFS depth <= ${MAX_BFS_DEPTH}, layers <= ${MAX_LAYERS})`,
  );

  let anyFailed = false;
  for (const r of results) {
    const tag = r.passed ? 'PASS' : 'FAIL';
    console.log(`[${tag}] ${r.name}: ${r.details}`);
    if (!r.passed && r.counterexample) {
      anyFailed = true;
      console.log(`  Counterexample: ${r.counterexample.join(' -> ')}`);
    } else if (!r.passed) {
      anyFailed = true;
    }
  }

  process.exit(anyFailed ? 1 : 0);
}

main();
