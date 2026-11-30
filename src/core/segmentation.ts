export type SegmentationBackend = 'mediapipe' | 'saliency-fallback';

export interface SegmentationResult {
  backend: SegmentationBackend;
  maskData: Uint8ClampedArray;
  width: number;
  height: number;
}

function computeSaliencyFallback(source: ImageBitmap): SegmentationResult {
  const maxDim = 256;
  const scale = Math.min(1, maxDim / Math.max(source.width, source.height));
  const width = Math.max(8, Math.round(source.width * scale));
  const height = Math.max(8, Math.round(source.height * scale));

  const canvas = new OffscreenCanvas(width, height);
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    return {
      backend: 'saliency-fallback',
      maskData: new Uint8ClampedArray(width * height),
      width,
      height,
    };
  }

  ctx.drawImage(source, 0, 0, width, height);
  const img = ctx.getImageData(0, 0, width, height).data;

  // Estimate perimeter background color from corners + edge midpoints
  const sampleIndices = [
    0,
    (width - 1) * 4,
    (height - 1) * width * 4,
    ((height - 1) * width + (width - 1)) * 4,
    Math.floor(width * 0.5) * 4,
    (Math.floor(height * 0.5) * width) * 4,
  ];
  let bgR = 0;
  let bgG = 0;
  let bgB = 0;
  for (const idx of sampleIndices) {
    bgR += img[idx] ?? 0;
    bgG += img[idx + 1] ?? 0;
    bgB += img[idx + 2] ?? 0;
  }
  bgR /= sampleIndices.length;
  bgG /= sampleIndices.length;
  bgB /= sampleIndices.length;

  const maskData = new Uint8ClampedArray(width * height);
  for (let y = 0; y < height; y++) {
    const ny = (y / height - 0.5) * 2;
    for (let x = 0; x < width; x++) {
      const nx = (x / width - 0.5) * 2;
      const pIdx = y * width + x;
      const cIdx = pIdx * 4;
      const dr = (img[cIdx] ?? 0) - bgR;
      const dg = (img[cIdx + 1] ?? 0) - bgG;
      const db = (img[cIdx + 2] ?? 0) - bgB;
      const dist = Math.sqrt(dr * dr + dg * dg + db * db) / 441.67;
      const centerPrior = Math.max(0, 1 - Math.sqrt(nx * nx + ny * ny) * 0.65);
      const score = Math.min(1, Math.max(0, (dist * 1.45 + centerPrior * 0.25 - 0.22) * 2.2));
      maskData[pIdx] = Math.round(score * 255);
    }
  }

  return { backend: 'saliency-fallback', maskData, width, height };
}

/**
 * Lazy, offline-safe subject segmentation helper.
 * Uses `@mediapipe/tasks-vision` when local WASM/model assets exist under `modelBasePath`,
 * and deterministically falls back to perimeter-color saliency when offline or unconfigured.
 */
export async function segmentSubjectMask(
  source: ImageBitmap,
  modelBasePath = '/models',
): Promise<SegmentationResult> {
  if (typeof fetch !== 'undefined') {
    try {
      const probe = await fetch(`${modelBasePath}/selfie_segmenter.tflite`, {
        method: 'HEAD',
      });
      if (probe.ok) {
        const vision = await import('@mediapipe/tasks-vision');
        const fileset = await vision.FilesetResolver.forVisionTasks(modelBasePath);
        const segmenter = await vision.ImageSegmenter.createFromOptions(fileset, {
          baseOptions: {
            modelAssetPath: `${modelBasePath}/selfie_segmenter.tflite`,
          },
          outputCategoryMask: false,
          outputConfidenceMasks: true,
        });
        try {
          const result = segmenter.segment(source);
          const conf = result.confidenceMasks?.[0];
          if (conf) {
            const floatArr = conf.getAsFloat32Array();
            const maskData = new Uint8ClampedArray(floatArr.length);
            for (let i = 0; i < floatArr.length; i++) {
              maskData[i] = Math.max(0, Math.min(255, Math.round(floatArr[i] * 255)));
            }
            return {
              backend: 'mediapipe',
              maskData,
              width: conf.width,
              height: conf.height,
            };
          }
        } finally {
          segmenter.close();
        }
      }
    } catch {
      // Offline or model missing: fall back cleanly without throwing
    }
  }

  return computeSaliencyFallback(source);
}
