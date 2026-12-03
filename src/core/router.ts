import { getToolBySlug, type ToolCatalogItem } from '../catalog/toolCatalog';

export type AppRoute =
  | { view: 'index' }
  | { view: 'studio'; tool: ToolCatalogItem }
  | { view: 'unknown'; slug: string };

const TOOL_PREFIX = '/tool/';

export function parseRoute(pathname: string): AppRoute {
  const normalized = pathname.replace(/\/+$/, '') || '/';
  if (normalized === '/') {
    return { view: 'index' };
  }
  if (normalized.startsWith(TOOL_PREFIX)) {
    const slug = decodeURIComponent(normalized.slice(TOOL_PREFIX.length));
    const tool = getToolBySlug(slug);
    if (tool && tool.status === 'live' && tool.effectId) {
      return { view: 'studio', tool };
    }
    return { view: 'unknown', slug };
  }
  return { view: 'unknown', slug: normalized.slice(1) };
}

export function buildToolPath(slug: string): string {
  return `${TOOL_PREFIX}${encodeURIComponent(slug)}`;
}

export function getDocumentTitle(route: AppRoute): string {
  if (route.view === 'studio') {
    return `${route.tool.name} | Stylush`;
  }
  return 'Stylush: Generative Graphic-Effect Studio';
}
