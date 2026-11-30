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
    ];

    const loaded = await Promise.all(faces.map((f) => f.load()));
    for (const face of loaded) {
      self.fonts.add(face);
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
