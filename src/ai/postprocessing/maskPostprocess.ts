import type { AIModelSpec } from '@/config/models.config';

/**
 * Converts raw model output logits/saliency into normalized [0..1] alpha values.
 */
export function activateMaskOutput(
  raw: Float32Array,
  activation: AIModelSpec['outputActivation']
): Float32Array {
  const len = raw.length;
  const out = new Float32Array(len);

  if (activation === 'minmax') {
    let min = Infinity;
    let max = -Infinity;
    for (let i = 0; i < len; i++) {
      const v = raw[i]!;
      if (v < min) min = v;
      if (v > max) max = v;
    }
    const range = max - min;
    if (range <= 1e-6) {
      out.fill(0);
    } else {
      for (let i = 0; i < len; i++) {
        out[i] = (raw[i]! - min) / range;
      }
    }
    return out;
  }

  if (activation === 'sigmoid') {
    for (let i = 0; i < len; i++) {
      const v = raw[i]!;
      out[i] = v >= 0 ? 1 / (1 + Math.exp(-v)) : Math.exp(v) / (1 + Math.exp(v));
    }
    return out;
  }

  // clamp01
  for (let i = 0; i < len; i++) {
    const v = raw[i]!;
    out[i] = v < 0 ? 0 : v > 1 ? 1 : v;
  }
  return out;
}

/**
 * Bilinearly resizes a [0..1] float alpha mask from (srcW, srcH) to (dstW, dstH)
 * and quantizes it to Uint8ClampedArray [0..255].
 */
export function resizeMaskBilinear(
  mask01: Float32Array,
  srcW: number,
  srcH: number,
  dstW: number,
  dstH: number
): Uint8ClampedArray {
  const out = new Uint8ClampedArray(dstW * dstH);
  const scaleX = srcW / dstW;
  const scaleY = srcH / dstH;

  for (let y = 0; y < dstH; y++) {
    const srcY = Math.min(srcH - 1, (y + 0.5) * scaleY - 0.5);
    const y0 = Math.max(0, Math.floor(srcY));
    const y1 = Math.min(srcH - 1, y0 + 1);
    const fy = Math.max(0, srcY - y0);
    const invFy = 1 - fy;

    for (let x = 0; x < dstW; x++) {
      const srcX = Math.min(srcW - 1, (x + 0.5) * scaleX - 0.5);
      const x0 = Math.max(0, Math.floor(srcX));
      const x1 = Math.min(srcW - 1, x0 + 1);
      const fx = Math.max(0, srcX - x0);
      const invFx = 1 - fx;

      const v00 = mask01[y0 * srcW + x0]!;
      const v10 = mask01[y0 * srcW + x1]!;
      const v01 = mask01[y1 * srcW + x0]!;
      const v11 = mask01[y1 * srcW + x1]!;

      const val =
        v00 * invFx * invFy +
        v10 * fx * invFy +
        v01 * invFx * fy +
        v11 * fx * fy;

      out[y * dstW + x] = Math.round(val * 255);
    }
  }

  return out;
}

/**
 * Applies fast separable box-blur smoothing and optional edge contrast
 * to an 8-bit alpha mask without mutating the input array.
 */
export function refineAlphaMask(
  mask: Uint8ClampedArray,
  width: number,
  height: number,
  options: {
    featherRadius?: number;
    smoothEdges?: number;
    edgeContrast?: number;
  }
): Uint8ClampedArray {
  const radius = Math.round((options.featherRadius ?? 0) + (options.smoothEdges ?? 0) * 0.5);
  const contrast = options.edgeContrast ?? 0;

  let current = new Uint8ClampedArray(mask);

  if (radius > 0) {
    const temp = new Uint8ClampedArray(current.length);
    const blurred = new Uint8ClampedArray(current.length);
    const kernelSize = radius * 2 + 1;

    // Horizontal pass
    for (let y = 0; y < height; y++) {
      const rowOffset = y * width;
      for (let x = 0; x < width; x++) {
        let sum = 0;
        for (let k = -radius; k <= radius; k++) {
          const sx = Math.min(width - 1, Math.max(0, x + k));
          sum += current[rowOffset + sx]!;
        }
        temp[rowOffset + x] = Math.round(sum / kernelSize);
      }
    }

    // Vertical pass
    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        let sum = 0;
        for (let k = -radius; k <= radius; k++) {
          const sy = Math.min(height - 1, Math.max(0, y + k));
          sum += temp[sy * width + x]!;
        }
        blurred[y * width + x] = Math.round(sum / kernelSize);
      }
    }
    current = blurred;
  }

  if (contrast > 0) {
    const factor = 1 + (contrast / 100) * 3;
    for (let i = 0; i < current.length; i++) {
      const norm = current[i]! / 255;
      const adjusted = (norm - 0.5) * factor + 0.5;
      current[i] = Math.max(0, Math.min(255, Math.round(adjusted * 255)));
    }
  }

  return current;
}
