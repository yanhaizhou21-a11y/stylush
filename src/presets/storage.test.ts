import { beforeEach, describe, expect, it, vi } from 'vitest';
import { createLayer } from '../core/layerStack';
import { useStudioStore } from '../state/studioStore';

const mockDb = new Map<string, unknown>();

vi.mock('idb-keyval', () => ({
  get: vi.fn(async (key: string) => mockDb.get(key)),
  set: vi.fn(async (key: string, value: unknown) => {
    mockDb.set(key, value);
  }),
}));

import {
  deleteSavedPreset,
  deserializePresetsEnvelope,
  listSavedPresets,
  MAX_SAVED_PRESETS,
  PRESET_STORAGE_VERSION,
  PRESETS_STORAGE_KEY,
  saveNamedPreset,
  serializePresetsEnvelope,
  type StoredPresetsEnvelope,
} from './storage';

describe('schema-versioned IndexedDB preset storage', () => {
  beforeEach(() => {
    mockDb.clear();
  });

  it('saves, lists, and deletes a cyanotype preset inside a v2 envelope', async () => {
    const cyanLayer = createLayer('cyanotype', 7331);
    const saved = await saveNamedPreset('Solar Botanical', [cyanLayer]);

    expect(saved).toHaveLength(1);
    expect(saved[0]?.name).toBe('Solar Botanical');
    expect(saved[0]?.layers[0]?.effectId).toBe('cyanotype');

    const rawEnvelope = mockDb.get(PRESETS_STORAGE_KEY) as StoredPresetsEnvelope;
    expect(rawEnvelope.version).toBe(PRESET_STORAGE_VERSION);
    expect(rawEnvelope.presets).toHaveLength(1);

    const listed = await listSavedPresets();
    expect(listed).toEqual(saved);

    // Round-trip through Zustand studio store
    useStudioStore.getState().replaceLayers(listed[0]!.layers, false);
    const storeLayers = useStudioStore.getState().layers;
    expect(storeLayers).toHaveLength(1);
    expect(storeLayers[0]?.effectId).toBe('cyanotype');
    expect(storeLayers[0]?.seed).toBe(7331);
    expect(storeLayers[0]?.params.mode).toBe('photogram');

    const afterDelete = await deleteSavedPreset(saved[0]!.id);
    expect(afterDelete).toHaveLength(0);
    expect(await listSavedPresets()).toEqual([]);
  });

  it('migrates legacy v1 array payloads and filters malformed entries', () => {
    const validLayer = createLayer('cyanotype', 4091);
    const legacyPayload = [
      {
        id: 'legacy-1',
        name: 'Legacy Print',
        createdAt: 1700000000000,
        layers: [validLayer],
      },
      { bad: true },
      null,
    ];

    const migrated = deserializePresetsEnvelope(legacyPayload);
    expect(migrated).toHaveLength(1);
    expect(migrated[0]?.name).toBe('Legacy Print');

    const serialized = serializePresetsEnvelope(migrated);
    expect(serialized.version).toBe(PRESET_STORAGE_VERSION);
    expect(serialized.presets).toHaveLength(1);
  });

  it('caps saved presets to MAX_SAVED_PRESETS to bound IndexedDB size', async () => {
    const cyanLayer = createLayer('cyanotype', 1001);
    for (let i = 0; i < MAX_SAVED_PRESETS + 3; i++) {
      await saveNamedPreset(`Preset ${i}`, [cyanLayer]);
    }
    const listed = await listSavedPresets();
    expect(listed).toHaveLength(MAX_SAVED_PRESETS);
    expect(listed[0]?.name).toBe(`Preset ${MAX_SAVED_PRESETS + 2}`);
  });
});
