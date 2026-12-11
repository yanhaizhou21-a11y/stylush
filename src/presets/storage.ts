import { get, set } from 'idb-keyval';
import { cloneLayers } from '../core/layerStack';
import type { Layer, StudioPreset } from '../core/types';

export const PRESETS_STORAGE_KEY = 'stylush:presets:v1';
export const PRESET_STORAGE_VERSION = 2;
export const MAX_SAVED_PRESETS = 50;

export interface StoredPresetsEnvelope {
  version: number;
  presets: StudioPreset[];
}

function isValidPresetEntry(value: unknown): value is StudioPreset {
  if (!value || typeof value !== 'object') return false;
  const candidate = value as Partial<StudioPreset>;
  return (
    typeof candidate.id === 'string' &&
    typeof candidate.name === 'string' &&
    typeof candidate.createdAt === 'number' &&
    Array.isArray(candidate.layers)
  );
}

/**
 * Serializes studio presets into a schema-versioned IndexedDB envelope.
 */
export function serializePresetsEnvelope(
  presets: ReadonlyArray<StudioPreset>,
): StoredPresetsEnvelope {
  return {
    version: PRESET_STORAGE_VERSION,
    presets: presets.map((p) => ({
      id: p.id,
      name: p.name,
      createdAt: p.createdAt,
      layers: cloneLayers(p.layers),
    })),
  };
}

/**
 * Deserializes either a v2 StoredPresetsEnvelope or a legacy v1 StudioPreset[] array,
 * filtering out malformed entries.
 */
export function deserializePresetsEnvelope(raw: unknown): StudioPreset[] {
  if (Array.isArray(raw)) {
    return raw.filter(isValidPresetEntry);
  }
  if (raw && typeof raw === 'object') {
    const envelope = raw as Partial<StoredPresetsEnvelope>;
    if (typeof envelope.version === 'number' && Array.isArray(envelope.presets)) {
      return envelope.presets.filter(isValidPresetEntry);
    }
  }
  return [];
}

export async function listSavedPresets(): Promise<StudioPreset[]> {
  const stored = await get<unknown>(PRESETS_STORAGE_KEY);
  return deserializePresetsEnvelope(stored);
}

export async function saveNamedPreset(
  name: string,
  layers: ReadonlyArray<Layer>,
): Promise<StudioPreset[]> {
  const trimmed = name.trim() || `Preset ${new Date().toLocaleTimeString()}`;
  const current = await listSavedPresets();
  const nextPreset: StudioPreset = {
    id: `preset-${Date.now().toString(36)}`,
    name: trimmed,
    createdAt: Date.now(),
    layers: cloneLayers(layers),
  };
  const updated = [nextPreset, ...current].slice(0, MAX_SAVED_PRESETS);
  await set(PRESETS_STORAGE_KEY, serializePresetsEnvelope(updated));
  return updated;
}

export async function deleteSavedPreset(id: string): Promise<StudioPreset[]> {
  const current = await listSavedPresets();
  const updated = current.filter((p) => p.id !== id);
  await set(PRESETS_STORAGE_KEY, serializePresetsEnvelope(updated));
  return updated;
}
