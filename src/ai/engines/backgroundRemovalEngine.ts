import type { AIModelId } from '@/config/models.config';
import type {
  AppErrorCode,
  InferenceBackend,
  ProcessingStatus,
  RemovalResult,
} from '@/types';
import { createAppError } from '@/utils/errors';

let sharedWorker: Worker | null = null;

function getInferenceWorker(): Worker {
  if (!sharedWorker) {
    sharedWorker = new Worker(
      new URL('../workers/inference.worker.ts', import.meta.url),
      { type: 'module' }
    );
  }
  return sharedWorker;
}

export async function detectWebGPUSupport(): Promise<boolean> {
  try {
    const nav = navigator as Navigator & {
      gpu?: { requestAdapter: () => Promise<unknown | null> };
    };
    if (!nav.gpu) return false;
    const adapter = await nav.gpu.requestAdapter();
    return Boolean(adapter);
  } catch {
    return false;
  }
}

async function decodeFileToImageData(file: File): Promise<ImageData> {
  let bitmap: ImageBitmap | null = null;
  try {
    if (typeof createImageBitmap === 'function') {
      bitmap = await createImageBitmap(file);
      const canvas = document.createElement('canvas');
      canvas.width = bitmap.width;
      canvas.height = bitmap.height;
      const ctx = canvas.getContext('2d', { willReadFrequently: true });
      if (!ctx) throw createAppError('PROCESSING_FAILED');
      ctx.drawImage(bitmap, 0, 0);
      return ctx.getImageData(0, 0, bitmap.width, bitmap.height);
    }
  } finally {
    bitmap?.close();
  }

  // Fallback for environments without createImageBitmap
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(createAppError('CORRUPT_IMAGE'));
      el.src = url;
    });
    const canvas = document.createElement('canvas');
    canvas.width = img.naturalWidth;
    canvas.height = img.naturalHeight;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    if (!ctx) throw createAppError('PROCESSING_FAILED');
    ctx.drawImage(img, 0, 0);
    return ctx.getImageData(0, 0, img.naturalWidth, img.naturalHeight);
  } finally {
    URL.revokeObjectURL(url);
  }
}

export interface RemoveBackgroundOptions {
  file: File;
  modelId: AIModelId;
  onStatus?: (status: ProcessingStatus) => void;
  signal?: AbortSignal;
}

export async function removeBackground({
  file,
  modelId,
  onStatus,
  signal,
}: RemoveBackgroundOptions): Promise<RemovalResult> {
  if (signal?.aborted) {
    throw createAppError('PROCESSING_FAILED', 'Processing was cancelled.');
  }

  onStatus?.({
    stage: 'preparing-image',
    label: 'Decoding image pixels...',
  });

  const originalImageData = await decodeFileToImageData(file);
  const { width, height, data } = originalImageData;

  // Copy RGBA bytes so originalImageData stays intact for main-thread compositing
  const rgbaCopy = new Uint8ClampedArray(data);
  const jobId = crypto.randomUUID();
  const worker = getInferenceWorker();

  return new Promise<RemovalResult>((resolve, reject) => {
    const cleanup = () => {
      worker.removeEventListener('message', handleMessage);
      worker.removeEventListener('error', handleWorkerError);
      signal?.removeEventListener('abort', handleAbort);
    };

    const handleAbort = () => {
      cleanup();
      reject(createAppError('PROCESSING_FAILED', 'Processing was cancelled.'));
    };

    const handleWorkerError = (err: ErrorEvent) => {
      cleanup();
      reject(
        createAppError(
          'PROCESSING_FAILED',
          err.message || 'The AI worker encountered an unexpected error.'
        )
      );
    };

    const handleMessage = (event: MessageEvent) => {
      const msg = event.data;
      if (!msg || msg.jobId !== jobId) return;

      if (msg.type === 'stage') {
        onStatus?.({
          stage: msg.stage,
          label: msg.label,
          backend: msg.backend,
          downloadProgress: msg.downloadProgress,
        });
      } else if (msg.type === 'result') {
        cleanup();
        const mask = new Uint8ClampedArray(msg.maskBuffer as ArrayBuffer);
        onStatus?.({
          stage: 'completed',
          label: 'Background removed',
          backend: msg.backend as InferenceBackend,
          durationMs: msg.durationMs,
        });
        resolve({
          originalImageData,
          originalMask: mask,
          editedMask: new Uint8ClampedArray(mask),
          width,
          height,
          modelId,
          backend: msg.backend as InferenceBackend,
          durationMs: msg.durationMs,
        });
      } else if (msg.type === 'error') {
        cleanup();
        const code = (msg.code as AppErrorCode) || 'PROCESSING_FAILED';
        reject(createAppError(code, msg.message));
      }
    };

    signal?.addEventListener('abort', handleAbort, { once: true });
    worker.addEventListener('message', handleMessage);
    worker.addEventListener('error', handleWorkerError);

    worker.postMessage(
      {
        type: 'run',
        jobId,
        modelId,
        rgbaBuffer: rgbaCopy.buffer,
        width,
        height,
      },
      [rgbaCopy.buffer]
    );
  });
}
