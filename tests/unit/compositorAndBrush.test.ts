import { describe, expect, it } from 'vitest';
import { applyMaskBrushLine, applyMaskBrushStroke } from '@/features/mask-editor/maskBrush';
import { buildCutoutImageData } from '@/features/image-processing/canvasCompositor';

describe('Mask brush & cutout compositing', () => {
  it('restores and erases alpha mask pixels directly', () => {
    const mask = new Uint8ClampedArray(100).fill(0);
    applyMaskBrushStroke(mask, 10, 10, 5, 5, 2, 'restore', 1);
    expect(mask[5 * 10 + 5]).toBe(255);
    expect(mask[0]).toBe(0);

    applyMaskBrushLine(mask, 10, 10, 4, 5, 6, 5, 2, 'erase', 1);
    expect(mask[5 * 10 + 5]).toBe(0);
  });

  it('combines original RGB pixels with alpha mask without mutating source', () => {
    // Polyfill ImageData in jsdom if missing
    if (typeof ImageData === 'undefined') {
      (globalThis as unknown as { ImageData: unknown }).ImageData = class {
        data: Uint8ClampedArray;
        width: number;
        height: number;
        constructor(data: Uint8ClampedArray, width: number, height: number) {
          this.data = data;
          this.width = width;
          this.height = height;
        }
      };
    }

    const orig = new ImageData(
      new Uint8ClampedArray([120, 45, 200, 255, 10, 20, 30, 255]),
      2,
      1
    );
    const mask = new Uint8ClampedArray([255, 0]);
    const cutout = buildCutoutImageData(orig, mask, {
      featherRadius: 0,
      smoothEdges: 0,
      edgeContrast: 0,
    });

    expect(cutout.data[0]).toBe(120);
    expect(cutout.data[3]).toBe(255);
    expect(cutout.data[7]).toBe(0);
    expect(orig.data[7]).toBe(255);
  });
});
