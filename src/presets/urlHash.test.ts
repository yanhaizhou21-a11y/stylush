import { describe, expect, it } from 'vitest';
import { createLayer } from '../core/layerStack';
import { decodeLayersFromHash, encodeLayersToHash } from './urlHash';

describe('urlHash preset sharing', () => {
  it('round-trips fragmentSlit and inlineCutout layers cleanly', () => {
    const l1 = createLayer('fragmentSlit', 7777, {
      splitMode: 'quad',
      maxDepth: 7,
      smearRatio: 80,
      voidColor: '#09090b',
    });
    l1.blendMode = 'multiply';
    l1.opacity = 0.85;
    l1.scope = 'subject';

    const l2 = createLayer('inlineCutout', 123456, {
      aspectRatio: '1:1',
      text: 'CITY [] NOISE []',
      fontSize: 34,
      showIndexTags: true,
    });

    const hash = encodeLayersToHash([l1, l2]);
    expect(hash.startsWith('#v1=')).toBe(true);

    const decoded = decodeLayersFromHash(hash);
    expect(decoded).not.toBeNull();
    expect(decoded).toHaveLength(2);

    expect(decoded?.[0].effectId).toBe('fragmentSlit');
    expect(decoded?.[0].seed).toBe(7777);
    expect(decoded?.[0].blendMode).toBe('multiply');
    expect(decoded?.[0].opacity).toBe(0.85);
    expect(decoded?.[0].scope).toBe('subject');
    expect(decoded?.[0].params.splitMode).toBe('quad');
    expect(decoded?.[0].params.maxDepth).toBe(7);

    expect(decoded?.[1].effectId).toBe('inlineCutout');
    expect(decoded?.[1].seed).toBe(123456);
    expect(decoded?.[1].params.aspectRatio).toBe('1:1');
    expect(decoded?.[1].params.text).toBe('CITY [] NOISE []');
  });

  it('returns null for corrupt or unknown hashes', () => {
    expect(decodeLayersFromHash('')).toBeNull();
    expect(decodeLayersFromHash('#v2=abc')).toBeNull();
    expect(decodeLayersFromHash('#v1=not-valid-base64!!!')).toBeNull();
    expect(decodeLayersFromHash('#v1=')).toBeNull();
  });
});
