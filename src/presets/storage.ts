import { get, set } from 'idb-keyval';
import type { Layer, StudioPreset } from '../core/types';

const PRESETS_KEY = 'stylush:presets:v1';

function cloneLayers(layers: ReadonlyArray<Layer>): Layer[] {
  return layers.map((l) => ({
    ...l,
    params: structuredClone(l.params),
  }));
}

export async function listSavedPresets(): Promise<StudioPreset[]> {
  const stored = await get<StudioPreset[]>(PRESETS_KEY);
  return Array.isArray(stored) ? stored : [];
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
  const updated = [nextPreset, ...current];
  await set(PRESETS_KEY, updated);
  return updated;
}

export async function deleteSavedPreset(id: string): Promise<StudioPreset[]> {
  const current = await listSavedPresets();
  const updated = current.filter((p) => p.id !== id);
  await set(PRESETS_KEY, updated);
  return updated;
}
