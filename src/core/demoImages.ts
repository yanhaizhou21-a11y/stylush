import coastalNightUrl from '../assets/demos/coastal-night.jpg';
import poppyFieldUrl from '../assets/demos/poppy-field.jpg';

const blobCache = new Map<string, Blob>();

async function loadBitmapFromUrl(url: string): Promise<ImageBitmap> {
  let blob = blobCache.get(url);
  if (!blob) {
    const res = await fetch(url);
    if (!res.ok) {
      throw new Error(`Failed to load demo image (${res.status})`);
    }
    blob = await res.blob();
    blobCache.set(url, blob);
  }
  return createImageBitmap(blob);
}

/**
 * Loads the Poppy Field demo photograph.
 */
export async function generateBotanicalDemo(): Promise<ImageBitmap> {
  return loadBitmapFromUrl(poppyFieldUrl);
}

/**
 * Loads the Coastal Night demo photograph.
 */
export async function generateCrosswalkDemo(): Promise<ImageBitmap> {
  return loadBitmapFromUrl(coastalNightUrl);
}

export const loadPoppyFieldDemo = generateBotanicalDemo;
export const loadCoastalNightDemo = generateCrosswalkDemo;
