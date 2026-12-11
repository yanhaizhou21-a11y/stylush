import { get, set } from 'idb-keyval';
import type { BrandKit } from '../core/brandKit';

export const BRAND_KIT_STORAGE_KEY = 'stylush:brand-kits:v1';
export const BRAND_KIT_STORAGE_VERSION = 1;
export const MAX_SAVED_BRAND_KITS = 20;

interface StoredBrandKitsEnvelope {
  version: number;
  kits: BrandKit[];
}

function isValidBrandKit(value: unknown): value is BrandKit {
  if (!value || typeof value !== 'object') return false;
  const k = value as Partial<BrandKit>;
  return (
    typeof k.id === 'string' &&
    typeof k.name === 'string' &&
    typeof k.palette === 'object' &&
    k.palette !== null &&
    typeof k.typography === 'object' &&
    k.typography !== null
  );
}

export async function listSavedBrandKits(): Promise<BrandKit[]> {
  const raw = await get<unknown>(BRAND_KIT_STORAGE_KEY);
  if (raw && typeof raw === 'object') {
    const env = raw as Partial<StoredBrandKitsEnvelope>;
    if (Array.isArray(env.kits)) {
      return env.kits.filter(isValidBrandKit);
    }
  }
  return [];
}

export async function saveBrandKit(kit: BrandKit): Promise<BrandKit[]> {
  const current = await listSavedBrandKits();
  const nextKit: BrandKit = {
    ...structuredClone(kit),
    id: kit.id || `brand-${Date.now().toString(36)}`,
    name: (kit.name.trim() || 'Untitled Brand').slice(0, 80),
    tagline: (kit.tagline || '').slice(0, 160),
    website: (kit.website || '').slice(0, 100),
    monogram: (kit.monogram || '').slice(0, 3),
    updatedAt: Date.now(),
  };
  const idx = current.findIndex((k) => k.id === nextKit.id);
  const updated = (
    idx >= 0
      ? current.map((k, i) => (i === idx ? nextKit : k))
      : [nextKit, ...current]
  ).slice(0, MAX_SAVED_BRAND_KITS);
  await set(BRAND_KIT_STORAGE_KEY, {
    version: BRAND_KIT_STORAGE_VERSION,
    kits: updated,
  });
  return updated;
}

export async function deleteBrandKit(id: string): Promise<BrandKit[]> {
  const current = await listSavedBrandKits();
  const updated = current.filter((k) => k.id !== id);
  await set(BRAND_KIT_STORAGE_KEY, {
    version: BRAND_KIT_STORAGE_VERSION,
    kits: updated,
  });
  return updated;
}
