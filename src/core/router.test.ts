import { describe, expect, it } from 'vitest';
import { TOOL_CATALOG } from '../catalog/toolCatalog';
import { buildToolPath, getDocumentTitle, parseRoute } from './router';

describe('toolCatalog slugs & router', () => {
  it('assigns unique kebab-case slugs to all 34 catalog tools', () => {
    const slugs = TOOL_CATALOG.map((item) => item.slug);
    expect(slugs.length).toBe(34);
    expect(new Set(slugs).size).toBe(TOOL_CATALOG.length);
    for (const slug of slugs) {
      expect(slug).toMatch(/^[a-z0-9]+(?:-[a-z0-9]+)*$/);
    }
  });

  it('parses root path as index view', () => {
    expect(parseRoute('/')).toEqual({ view: 'index' });
    expect(parseRoute('')).toEqual({ view: 'index' });
  });

  it('parses /tool/<slug> into studio view with matching tool', () => {
    const route = parseRoute('/tool/fragment-slit');
    expect(route.view).toBe('studio');
    if (route.view === 'studio') {
      expect(route.tool.effectId).toBe('fragmentSlit');
    }

    const trailing = parseRoute('/tool/y2k-chrome/');
    expect(trailing.view).toBe('studio');
    if (trailing.view === 'studio') {
      expect(trailing.tool.effectId).toBe('chromeType');
    }
  });

  it('returns unknown route for invalid tool slugs', () => {
    expect(parseRoute('/tool/does-not-exist')).toEqual({
      view: 'unknown',
      slug: 'does-not-exist',
    });
  });

  it('builds semantic tool paths and em-dash-free document titles', () => {
    expect(buildToolPath('halftone')).toBe('/tool/halftone');

    const indexTitle = getDocumentTitle({ view: 'index' });
    expect(indexTitle).toContain('Stylush');
    expect(indexTitle).not.toContain('—');

    const route = parseRoute('/tool/halftone');
    expect(route.view).toBe('studio');
    if (route.view === 'studio') {
      const studioTitle = getDocumentTitle(route);
      expect(studioTitle).toBe('HALFTONE | Stylush');
      expect(studioTitle).not.toContain('—');
    }
  });
});
