import { describe, expect, it } from 'vitest';
import {
  computeInferenceDimensions,
  preprocessRgbaToNchw,
} from '@/ai/preprocessing/tensorPreprocess';
import {
  activateMaskOutput,
  refineAlphaMask,
  resizeMaskBilinear,
} from '@/ai/postprocessing/maskPostprocess';
import { AI_MODELS } from '@/config/models.config';

describe('Tensor preprocessing & mask postprocessing', () => {
  it('computes fixed-square dimensions for U2NetP and BiRefNet', () => {
    expect(
      computeInferenceDimensions(1920, 1080, AI_MODELS['u2netp-fast'].inputConfig)
    ).toEqual({ width: 320, height: 320 });

    expect(
      computeInferenceDimensions(800, 600, AI_MODELS['birefnet-lite'].inputConfig)
    ).toEqual({ width: 1024, height: 1024 });
  });

  it('computes shortest-edge divisible-by-32 dimensions for MODNet', () => {
    const dims = computeInferenceDimensions(
      1000,
      2000,
      AI_MODELS['modnet-portrait'].inputConfig
    );
    expect(dims.width).toBe(512);
    expect(dims.height % 32).toBe(0);
    expect(dims.height).toBe(1024);
  });

  it('normalizes RGBA pixels to NCHW Float32 tensor', () => {
    const rgba = new Uint8ClampedArray([
      255, 0, 0, 255,
      0, 255, 0, 255,
      0, 0, 255, 255,
      255, 255, 255, 255,
    ]);
    const tensor = preprocessRgbaToNchw(rgba, 2, 2, {
      mode: 'fixed-square',
      width: 2,
      height: 2,
      mean: [0.5, 0.5, 0.5],
      std: [0.5, 0.5, 0.5],
    });

    expect(tensor.dims).toEqual([1, 3, 2, 2]);
    // Top-left pixel is pure red -> R=+1, G=-1, B=-1
    expect(tensor.data[0]).toBeCloseTo(1, 2);
    expect(tensor.data[4]).toBeCloseTo(-1, 2);
    expect(tensor.data[8]).toBeCloseTo(-1, 2);
  });

  it('activates minmax, sigmoid, and clamp01 mask outputs', () => {
    const raw = new Float32Array([-2, 0, 2]);
    const mm = activateMaskOutput(raw, 'minmax');
    expect(mm[0]).toBeCloseTo(0);
    expect(mm[1]).toBeCloseTo(0.5);
    expect(mm[2]).toBeCloseTo(1);

    const sig = activateMaskOutput(raw, 'sigmoid');
    expect(sig[1]).toBeCloseTo(0.5);
    expect(sig[2]).toBeGreaterThan(0.88);
  });

  it('resizes mask bilinearly and refines alpha edges', () => {
    const src = new Float32Array([0, 1, 0, 1]);
    const resized = resizeMaskBilinear(src, 2, 2, 4, 4);
    expect(resized.length).toBe(16);
    expect(resized[0]).toBe(0);
    expect(resized[3]).toBe(255);

    const refined = refineAlphaMask(resized, 4, 4, {
      featherRadius: 1,
      edgeContrast: 20,
    });
    expect(refined.length).toBe(16);
  });
});
