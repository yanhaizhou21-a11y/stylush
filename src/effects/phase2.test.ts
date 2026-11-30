import { describe, expect, it } from 'vitest';
import { TOOL_CATALOG } from '../catalog/toolCatalog';
import { createLayer } from '../core/layerStack';
import { validateParamDefaults } from '../core/paramSchema';
import { decodeLayersFromHash, encodeLayersToHash } from '../presets/urlHash';
import { getEffectById, listEffects } from './index';

describe('Effect registry & catalog integrity', () => {
  it('registers all live catalog effects without mismatches', () => {
    const registeredIds = listEffects().map((e) => e.id).sort();
    const liveCatalogIds = TOOL_CATALOG.filter((item) => item.status === 'live')
      .map((item) => item.effectId)
      .filter((id): id is string => Boolean(id))
      .sort();

    expect(registeredIds.length).toBe(34);
    expect(registeredIds).toEqual(liveCatalogIds);
  });

  it('validates ParamSchema defaults and URL hash round-trip for every effect', () => {
    for (const effect of listEffects()) {
      const validated = validateParamDefaults(effect.params, effect.defaults);
      expect(validated).toEqual(effect.defaults);

      const layer = createLayer(effect.id, 1234);
      const hash = encodeLayersToHash([layer]);
      const decoded = decodeLayersFromHash(hash);

      expect(decoded).not.toBeNull();
      expect(decoded).toHaveLength(1);
      expect(decoded?.[0].effectId).toBe(effect.id);
      expect(decoded?.[0].seed).toBe(1234);
      expect(decoded?.[0].params).toEqual(effect.defaults);
    }
  });

  it('ensures every live TOOL_CATALOG entry maps to a registered effect', () => {
    const liveItems = TOOL_CATALOG.filter((item) => item.status === 'live');
    expect(liveItems.length).toBe(34);
    expect(TOOL_CATALOG.filter((t) => t.status === 'planned').length).toBe(0);

    for (const item of liveItems) {
      expect(item.effectId).toBeTruthy();
      const effect = item.effectId ? getEffectById(item.effectId) : undefined;
      expect(effect).toBeDefined();
    }
  });
});
