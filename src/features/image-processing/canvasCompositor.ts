import { refineAlphaMask } from '@/ai/postprocessing/maskPostprocess';
import type { EditorSettings } from '@/types';

export const DEFAULT_EDITOR_SETTINGS: EditorSettings = {
  backgroundMode: 'transparent',
  solidColor: '#FFFFFF',
  gradientCss: 'linear-gradient(135deg, #312E81 0%, #7C3AED 55%, #06B6D4 100%)',
  gradientStops: ['#312E81', '#06B6D4'],
  gradientAngle: 135,
  customBgUrl: null,
  backgroundBlur: 0,
  subjectScale: 1,
  subjectOffsetX: 0,
  subjectOffsetY: 0,
  fitMode: 'contain',
  featherRadius: 0,
  smoothEdges: 0,
  edgeContrast: 0,
  subjectShadow: {
    enabled: false,
    blur: 24,
    opacity: 0.35,
    offsetX: 0,
    offsetY: 16,
    color: '#0F172A',
  },
};

/**
 * Builds an ImageData with the alpha mask applied to the original RGB pixels.
 */
export function buildCutoutImageData(
  original: ImageData,
  mask: Uint8ClampedArray,
  settings: Pick<EditorSettings, 'featherRadius' | 'smoothEdges' | 'edgeContrast'>
): ImageData {
  const { width, height, data } = original;
  const refinedMask =
    settings.featherRadius > 0 ||
    settings.smoothEdges > 0 ||
    settings.edgeContrast > 0
      ? refineAlphaMask(mask, width, height, {
          featherRadius: settings.featherRadius,
          smoothEdges: settings.smoothEdges,
          edgeContrast: settings.edgeContrast,
        })
      : mask;

  const out = new Uint8ClampedArray(data.length);
  for (let i = 0, p = 0; i < data.length; i += 4, p++) {
    out[i] = data[i]!;
    out[i + 1] = data[i + 1]!;
    out[i + 2] = data[i + 2]!;
    out[i + 3] = refinedMask[p] ?? 0;
  }
  return new ImageData(out, width, height);
}

/**
 * Renders the full composite (background + subject shadow + transformed subject)
 * onto a target HTMLCanvasElement.
 */
export async function renderCompositeToCanvas(
  canvas: HTMLCanvasElement,
  cutout: ImageData,
  settings: EditorSettings,
  customBgImage?: HTMLImageElement | null
): Promise<void> {
  const { width, height } = cutout;
  canvas.width = width;
  canvas.height = height;

  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D context unavailable');

  ctx.clearRect(0, 0, width, height);

  // 1. Background layer
  if (settings.backgroundMode === 'solid') {
    ctx.fillStyle = settings.solidColor;
    ctx.fillRect(0, 0, width, height);
  } else if (settings.backgroundMode === 'gradient') {
    const rad = (settings.gradientAngle * Math.PI) / 180;
    const cx = width / 2;
    const cy = height / 2;
    const len = Math.sqrt(width * width + height * height) / 2;
    const x0 = cx - Math.cos(rad) * len;
    const y0 = cy - Math.sin(rad) * len;
    const x1 = cx + Math.cos(rad) * len;
    const y1 = cy + Math.sin(rad) * len;
    const grad = ctx.createLinearGradient(x0, y0, x1, y1);
    grad.addColorStop(0, settings.gradientStops[0]);
    grad.addColorStop(1, settings.gradientStops[1]);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, width, height);
  } else if (settings.backgroundMode === 'image' && customBgImage) {
    ctx.save();
    if (settings.backgroundBlur > 0) {
      ctx.filter = `blur(${settings.backgroundBlur}px)`;
    }
    const imgRatio = customBgImage.naturalWidth / customBgImage.naturalHeight;
    const canvasRatio = width / height;
    let drawW = width;
    let drawH = height;
    let drawX = 0;
    let drawY = 0;

    if (imgRatio > canvasRatio) {
      drawH = height;
      drawW = height * imgRatio;
      drawX = (width - drawW) / 2;
    } else {
      drawW = width;
      drawH = width / imgRatio;
      drawY = (height - drawH) / 2;
    }
    ctx.drawImage(customBgImage, drawX, drawY, drawW, drawH);
    ctx.restore();
  }

  // 2. Put cutout onto an offscreen canvas so shadow & transforms work cleanly
  const subjectCanvas = document.createElement('canvas');
  subjectCanvas.width = width;
  subjectCanvas.height = height;
  const sCtx = subjectCanvas.getContext('2d');
  if (!sCtx) throw new Error('Subject canvas context unavailable');
  sCtx.putImageData(cutout, 0, 0);

  // 3. Draw subject with scale, offset, fitMode, and optional drop shadow
  ctx.save();
  if (settings.subjectShadow.enabled) {
    ctx.shadowColor = hexToRgba(
      settings.subjectShadow.color,
      settings.subjectShadow.opacity
    );
    ctx.shadowBlur = settings.subjectShadow.blur;
    ctx.shadowOffsetX = settings.subjectShadow.offsetX;
    ctx.shadowOffsetY = settings.subjectShadow.offsetY;
  }

  const baseScale = settings.fitMode === 'cover' ? 1.12 : 1.0;
  const scale = settings.subjectScale * baseScale;
  const drawW = width * scale;
  const drawH = height * scale;
  const dx = (width - drawW) / 2 + (settings.subjectOffsetX / 100) * width;
  const dy = (height - drawH) / 2 + (settings.subjectOffsetY / 100) * height;

  ctx.drawImage(subjectCanvas, dx, dy, drawW, drawH);
  ctx.restore();
}

export async function exportCanvasToBlob(
  canvas: HTMLCanvasElement,
  format: 'png' | 'jpeg' | 'webp',
  quality = 0.92
): Promise<Blob> {
  const mime =
    format === 'png'
      ? 'image/png'
      : format === 'jpeg'
        ? 'image/jpeg'
        : 'image/webp';

  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (!blob) {
          reject(new Error('Failed to encode canvas image.'));
          return;
        }
        resolve(blob);
      },
      mime,
      format === 'png' ? undefined : quality
    );
  });
}

function hexToRgba(hex: string, alpha: number): string {
  const clean = hex.replace('#', '');
  const full =
    clean.length === 3
      ? clean
          .split('')
          .map((c) => c + c)
          .join('')
      : clean;
  const num = parseInt(full, 16);
  const r = (num >> 16) & 255;
  const g = (num >> 8) & 255;
  const b = num & 255;
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}
