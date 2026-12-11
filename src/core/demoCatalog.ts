export type GenreDemoId = 'portrait' | 'architecture' | 'botanical' | 'editorial';

export interface GenreDemoItem {
  id: GenreDemoId;
  tag: string;
  title: string;
  subtitle: string;
  imageUrl: string;
  recommendedEffectId: string;
  recommendedEffectLabel: string;
}

export const GENRE_DEMOS: ReadonlyArray<GenreDemoItem> = [
  {
    id: 'portrait',
    tag: 'PORTRAIT',
    title: 'Subject Isolation & Saliency',
    subtitle: 'Studio portrait for halftone, dither, and depth-aware subject masks.',
    imageUrl: '/demos/portrait.jpg',
    recommendedEffectId: 'dither',
    recommendedEffectLabel: '04 DITHER / 03 HALFTONE',
  },
  {
    id: 'architecture',
    tag: 'ARCHITECTURE',
    title: 'Brutalist Geometry & Grids',
    subtitle: 'High-contrast architectural lines for Swiss grids and contour plots.',
    imageUrl: '/demos/architecture.jpg',
    recommendedEffectId: 'swissGrid',
    recommendedEffectLabel: '18 SWISS GRID / 12 CONTOUR',
  },
  {
    id: 'botanical',
    tag: 'BOTANICAL',
    title: 'Organic Risograph & Grain',
    subtitle: 'Natural flora textures for duotone, risograph, and cyanotype prints.',
    imageUrl: '/demos/botanical.jpg',
    recommendedEffectId: 'risograph',
    recommendedEffectLabel: '08 RISOGRAPH / 40 CYANOTYPE',
  },
  {
    id: 'editorial',
    tag: 'EDITORIAL',
    title: 'Kinetic Type & Chrome',
    subtitle: 'Street & monochrome scenes for metallic type, RGB split, and CRT.',
    imageUrl: '/demos/editorial.jpg',
    recommendedEffectId: 'chromeType',
    recommendedEffectLabel: '16D CHROME / 22 TYPE MASK',
  },
];

export function getGenreDemoById(id: GenreDemoId): GenreDemoItem {
  return GENRE_DEMOS.find((d) => d.id === id) ?? GENRE_DEMOS[0];
}
