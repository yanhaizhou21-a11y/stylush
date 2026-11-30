import { createLayerId } from '../core/layerStack';
import { sanitizeParams } from '../core/paramSchema';
import type { BlendMode, EffectScope, Layer } from '../core/types';
import { getEffectById } from '../effects';

interface SerializedLayer {
  effectId: string;
  visible: boolean;
  opacity: number;
  blendMode: BlendMode;
  scope: EffectScope;
  seed: number;
  params: Record<string, unknown>;
}

const VALID_BLENDS: ReadonlySet<string> = new Set([
  'normal',
  'multiply',
  'screen',
  'overlay',
]);

const VALID_SCOPES: ReadonlySet<string> = new Set([
  'whole',
  'subject',
  'background',
  'per-cell',
]);

function toBase64Url(str: string): string {
  const bytes = new TextEncoder().encode(str);
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function fromBase64Url(b64: string): string {
  const padded =
    b64.replace(/-/g, '+').replace(/_/g, '/') +
    '==='.slice((b64.length + 3) % 4);
  const binary = atob(padded);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return new TextDecoder().decode(bytes);
}

export function encodeLayersToHash(layers: ReadonlyArray<Layer>): string {
  const payload: SerializedLayer[] = layers.map((l) => ({
    effectId: l.effectId,
    visible: l.visible,
    opacity: l.opacity,
    blendMode: l.blendMode,
    scope: l.scope,
    seed: l.seed,
    params: l.params,
  }));
  return `#v1=${toBase64Url(JSON.stringify(payload))}`;
}

export function decodeLayersFromHash(hash: string): Layer[] | null {
  const trimmed = hash.trim();
  if (!trimmed.startsWith('#v1=')) return null;

  try {
    const encoded = trimmed.slice(4);
    if (!encoded) return null;
    const raw: unknown = JSON.parse(fromBase64Url(encoded));
    if (!Array.isArray(raw)) return null;

    const layers: Layer[] = [];
    for (const item of raw) {
      if (!item || typeof item !== 'object') continue;
      const rec = item as Partial<SerializedLayer>;
      if (typeof rec.effectId !== 'string') continue;

      const effect = getEffectById(rec.effectId);
      if (!effect) continue;

      const rawParams =
        rec.params && typeof rec.params === 'object'
          ? (rec.params as Record<string, unknown>)
          : {};

      const opacity =
        typeof rec.opacity === 'number' && Number.isFinite(rec.opacity)
          ? Math.max(0, Math.min(1, rec.opacity))
          : 1;

      const seed =
        typeof rec.seed === 'number' && Number.isFinite(rec.seed)
          ? Math.round(rec.seed)
          : 4091;

      const blendMode: BlendMode =
        typeof rec.blendMode === 'string' && VALID_BLENDS.has(rec.blendMode)
          ? (rec.blendMode as BlendMode)
          : 'normal';

      const scope: EffectScope =
        typeof rec.scope === 'string' && VALID_SCOPES.has(rec.scope)
          ? (rec.scope as EffectScope)
          : 'whole';

      layers.push({
        id: createLayerId(),
        effectId: effect.id,
        name: effect.name,
        visible: typeof rec.visible === 'boolean' ? rec.visible : true,
        opacity,
        blendMode,
        scope,
        seed,
        params: sanitizeParams(effect.params, effect.defaults, rawParams),
      });
    }

    return layers.length > 0 ? layers : null;
  } catch {
    return null;
  }
}
