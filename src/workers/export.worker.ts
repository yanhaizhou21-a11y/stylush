import inter400Url from '@fontsource/inter/files/inter-latin-400-normal.woff2?url';
import inter700Url from '@fontsource/inter/files/inter-latin-700-normal.woff2?url';
import jetbrains600Url from '@fontsource/jetbrains-mono/files/jetbrains-mono-latin-600-normal.woff2?url';
import * as Comlink from 'comlink';
import { renderLayerStack } from '../core/renderer';
import type { ExportWorkerApi } from '../export/exportTypes';

let fontsLoadedPromise: Promise<void> | null = null;

function ensureWorkerFontsLoaded(): Promise<void> {
  if (fontsLoadedPromise) return fontsLoadedPromise;

  fontsLoadedPromise = (async () => {
    const faces = [
      new FontFace('Inter', `url(${inter400Url})`, { weight: '400', style: 'normal' }),
      new FontFace('Inter', `url(${inter700Url})`, { weight: '700', style: 'normal' }),
      new FontFace('JetBrains Mono', `url(${jetbrains600Url})`, {
        weight: '600',
        style: 'normal',
      }),
      new FontFace(
        'Clash Grotesk',
        'url(/font/ClashGrotesk_Complete/Fonts/WEB/fonts/ClashGrotesk-Variable.woff2)',
        { weight: '200 700', style: 'normal' },
      ),
      new FontFace(
        'Switzer',
        'url(/font/Switzer_Complete/Fonts/WEB/fonts/Switzer-Variable.woff2)',
        { weight: '100 900', style: 'normal' },
      ),
      new FontFace(
        'IBM Plex Mono',
        'url(/font/IBM_Plex_Mono/IBMPlexMono-SemiBold.ttf)',
        { weight: '600', style: 'normal' },
      ),
    ];

    const settled = await Promise.allSettled(faces.map((f) => f.load()));
    for (const res of settled) {
      if (res.status === 'fulfilled') {
        self.fonts.add(res.value);
      }
    }
  })();

  return fontsLoadedPromise;
}

const api: ExportWorkerApi = {
  async exportPng(req) {
    try {
      await ensureWorkerFontsLoaded();

      const outW = Math.max(1, Math.round(req.baseWidth * req.scale));
      const outH = Math.max(1, Math.round(req.baseHeight * req.scale));
      const out = new OffscreenCanvas(outW, outH);

      await renderLayerStack({
        source: req.source,
        layers: req.layers,
        masksByLayerId: req.masksByLayerId,
        out,
      });

      return await out.convertToBlob({ type: 'image/png' });
    } finally {
      req.source.close();
    }
  },
};

Comlink.expose(api);
