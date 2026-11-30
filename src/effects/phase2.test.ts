import { describe, expect, it } from 'vitest';
import { TOOL_CATALOG } from '../catalog/toolCatalog';
import { createLayer } from '../core/layerStack';
import { validateParamDefaults } from '../core/paramSchema';
import { decodeLayersFromHash, encodeLayersToHash } from '../presets/urlHash';
import { getEffectById, listEffects } from './index';

describe('Phase 2 effect registry & catalog integrity', () => {
  it('registers all 10 Phase 1 + Phase 2 effects', () => {
    const ids = listEffects().map((e) => e.id).sort();
    expect(ids).toEqual([
      'ascii',
      'dither',
      'duotone',
      'fragmentSlit',
      'grain',
      'halftone',
      'inlineCutout',
      'pixelSort',
      'rgbSplit',
      'risograph',
    ]);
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
    expect(liveItems.length).toBe(10);

    for (const item of liveItems) {
      expect(item.effectId).toBeTruthy();
      const effect = item.effectId ? getEffectById(item.effectId) : undefined;
      expect(effect).toBeDefined();
    }
  });
});
