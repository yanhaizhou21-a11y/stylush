import { describe, expect, it } from 'vitest';
import { REBUS_ICONS } from '../assets/rebusIcons';
import {
  hexToHsv,
  hsvToHex,
  isLightColor,
  normalizeHex,
} from '../core/colorUtils';
import { getModularGlyph } from './modularType';
import {
  autoRebusTokens,
  clearRebusTokens,
  parseRebusTokens,
} from './rebus';

describe('colorUtils', () => {
  it('normalizes #rgb, rgb, #rrggbb, and rrggbb inputs and rejects invalid ones', () => {
    expect(normalizeHex('#abc')).toBe('#aabbcc');
    expect(normalizeHex('ABC')).toBe('#aabbcc');
    expect(normalizeHex('#0284C7')).toBe('#0284c7');
    expect(normalizeHex('38bdf8')).toBe('#38bdf8');
    expect(normalizeHex('  #F0f  ')).toBe('#ff00ff');
    expect(normalizeHex('')).toBeNull();
    expect(normalizeHex('#12')).toBeNull();
    expect(normalizeHex('#12345')).toBeNull();
    expect(normalizeHex('#gggggg')).toBeNull();
  });

  it('round-trips hex <-> hsv for primary, grayscale, and accent colors', () => {
    const samples = [
      '#000000',
      '#ffffff',
      '#ff0000',
      '#00ff00',
      '#0000ff',
      '#ffff00',
      '#00ffff',
      '#ff00ff',
      '#0284c7',
      '#38bdf8',
      '#71717a',
    ];
    for (const hex of samples) {
      const hsv = hexToHsv(hex);
      expect(hsv.h).toBeGreaterThanOrEqual(0);
      expect(hsv.h).toBeLessThanOrEqual(360);
      expect(hsv.s).toBeGreaterThanOrEqual(0);
      expect(hsv.s).toBeLessThanOrEqual(100);
      expect(hsv.v).toBeGreaterThanOrEqual(0);
      expect(hsv.v).toBeLessThanOrEqual(100);
      expect(hsvToHex(hsv.h, hsv.s, hsv.v)).toBe(hex);
    }
  });

  it('computes WCAG relative luminance > 0.5 in isLightColor', () => {
    expect(isLightColor('#ffffff')).toBe(true);
    expect(isLightColor('#f4f3ef')).toBe(true);
    expect(isLightColor('#ffff00')).toBe(true);
    expect(isLightColor('#000000')).toBe(false);
    expect(isLightColor('#121214')).toBe(false);
    expect(isLightColor('#0284c7')).toBe(false);
  });
});

describe('rebus & rebusIcons', () => {
  it('contains 72 icons with sequential ids and non-empty SVG paths', () => {
    expect(REBUS_ICONS).toHaveLength(72);
    REBUS_ICONS.forEach((icon, index) => {
      expect(icon.id).toBe(index + 1);
      expect(icon.path.trim().length).toBeGreaterThan(0);
    });
  });

  it('parses [], [12], [x3], [12x4], and clamps out-of-range id and repeat', () => {
    expect(parseRebusTokens('hello [] world')).toEqual([
      { kind: 'text', text: 'hello ' },
      { kind: 'icon', iconId: null, repeat: 1 },
      { kind: 'text', text: ' world' },
    ]);

    expect(parseRebusTokens('[12][x3][12x4]')).toEqual([
      { kind: 'icon', iconId: 12, repeat: 1 },
      { kind: 'icon', iconId: null, repeat: 3 },
      { kind: 'icon', iconId: 12, repeat: 4 },
    ]);

    expect(parseRebusTokens('[0x0][999x99]')).toEqual([
      { kind: 'icon', iconId: 1, repeat: 1 },
      { kind: 'icon', iconId: 72, repeat: 8 },
    ]);
  });

  it('supports autoRebusTokens and clearRebusTokens', () => {
    const tokenized = autoRebusTokens('the quick brown fox');
    expect(tokenized).toContain('[]');
    expect(clearRebusTokens(tokenized)).toBe('the quick brown fox');
    expect(clearRebusTokens('alpha [12] beta [x3]')).toBe('alpha beta');
  });
});

describe('modularType glyphs', () => {
  const upper = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('');
  const lower = 'abcdefghijklmnopqrstuvwxyz'.split('');
  const digits = '0123456789'.split('');

  it('returns consistent 5x5 matrices for metaball5x5 across A-Z, a-z, 0-9', () => {
    for (const ch of [...upper, ...lower, ...digits]) {
      const matrix = getModularGlyph(ch, 'metaball5x5');
      expect(matrix.length).toBe(5);
      const width = matrix[0].length;
      expect(width).toBe(5);
      for (const row of matrix) {
        expect(row.length).toBe(width);
        for (const cell of row) {
          expect(cell === 0 || cell === 1).toBe(true);
        }
      }
    }
  });

  it('returns consistent non-empty 2D matrices for pixelSerif across A-Z, a-z, 0-9', () => {
    for (const ch of [...upper, ...lower, ...digits]) {
      const matrix = getModularGlyph(ch, 'pixelSerif');
      expect(matrix.length).toBeGreaterThan(0);
      const width = matrix[0].length;
      expect(width).toBeGreaterThan(0);
      for (const row of matrix) {
        expect(row.length).toBe(width);
        for (const cell of row) {
          expect(cell === 0 || cell === 1).toBe(true);
        }
      }
    }
  });
});
