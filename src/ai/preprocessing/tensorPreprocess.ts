import type { AIModelSpec } from '@/config/models.config';

export interface PreprocessedTensor {
  data: Float32Array;
  dims: [1, 3, number, number];
  targetWidth: number;
  targetHeight: number;
}

/**
 * Computes target inference dimensions for a given model specification.
 */
export function computeInferenceDimensions(
  srcWidth: number,
  srcHeight: number,
  spec: AIModelSpec['inputConfig']
): { width: number; height: number } {
  if (spec.mode === 'fixed-square') {
    return { width: spec.width, height: spec.height };
  }

  const shortestEdge = spec.shortestEdge ?? 512;
  const div = spec.divisibility ?? 32;

  let w: number;
  let h: number;
  if (srcWidth <= srcHeight) {
    w = shortestEdge;
    h = Math.round((srcHeight / srcWidth) * shortestEdge);
  } else {
    h = shortestEdge;
    w = Math.round((srcWidth / srcHeight) * shortestEdge);
  }

  // Clamp max edge to 1024 to protect mobile/laptop memory, and align to divisibility
  const maxDim = 1024;
  if (Math.max(w, h) > maxDim) {
    const scale = maxDim / Math.max(w, h);
    w = Math.round(w * scale);
    h = Math.round(h * scale);
  }

  w = Math.max(div, Math.round(w / div) * div);
  h = Math.max(div, Math.round(h / div) * div);

  return { width: w, height: h };
}

/**
 * Bilinearly resizes RGBA pixel data to target dimensions and normalizes
 * into an NCHW Float32Array according to the model's exact mean/std contract.
 */
export function preprocessRgbaToNchw(
  rgba: Uint8ClampedArray,
  srcWidth: number,
  srcHeight: number,
  spec: AIModelSpec['inputConfig']
): PreprocessedTensor {
  const { width: targetW, height: targetH } = computeInferenceDimensions(
    srcWidth,
    srcHeight,
    spec
  );

  const planeSize = targetW * targetH;
  const data = new Float32Array(3 * planeSize);
  const [meanR, meanG, meanB] = spec.mean;
  const [stdR, stdG, stdB] = spec.std;

  const scaleX = srcWidth / targetW;
  const scaleY = srcHeight / targetH;

  for (let y = 0; y < targetH; y++) {
    const srcY = Math.min(srcHeight - 1, (y + 0.5) * scaleY - 0.5);
    const y0 = Math.max(0, Math.floor(srcY));
    const y1 = Math.min(srcHeight - 1, y0 + 1);
    const fy = Math.max(0, srcY - y0);
    const invFy = 1 - fy;

    for (let x = 0; x < targetW; x++) {
      const srcX = Math.min(srcWidth - 1, (x + 0.5) * scaleX - 0.5);
      const x0 = Math.max(0, Math.floor(srcX));
      const x1 = Math.min(srcWidth - 1, x0 + 1);
      const fx = Math.max(0, srcX - x0);
      const invFx = 1 - fx;

      const idx00 = (y0 * srcWidth + x0) * 4;
      const idx10 = (y0 * srcWidth + x1) * 4;
      const idx01 = (y1 * srcWidth + x0) * 4;
      const idx11 = (y1 * srcWidth + x1) * 4;

      const w00 = invFx * invFy;
      const w10 = fx * invFy;
      const w01 = invFx * fy;
      const w11 = fx * fy;

      const r =
        (rgba[idx00]! * w00 +
          rgba[idx10]! * w10 +
          rgba[idx01]! * w01 +
          rgba[idx11]! * w11) /
        255;
      const g =
        (rgba[idx00 + 1]! * w00 +
          rgba[idx10 + 1]! * w10 +
          rgba[idx01 + 1]! * w01 +
          rgba[idx11 + 1]! * w11) /
        255;
      const b =
        (rgba[idx00 + 2]! * w00 +
          rgba[idx10 + 2]! * w10 +
          rgba[idx01 + 2]! * w01 +
          rgba[idx11 + 2]! * w11) /
        255;

      const outIdx = y * targetW + x;
      data[outIdx] = (r - meanR) / stdR;
      data[planeSize + outIdx] = (g - meanG) / stdG;
      data[2 * planeSize + outIdx] = (b - meanB) / stdB;
    }
  }

  return {
    data,
    dims: [1, 3, targetH, targetW],
    targetWidth: targetW,
    targetHeight: targetH,
  };
}
