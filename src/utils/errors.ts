import type { AppError, AppErrorCode } from '@/types';

const ERROR_TEMPLATES: Record<
  AppErrorCode,
  Omit<AppError, 'code'>
> = {
  UNSUPPORTED_FILE: {
    title: 'Unsupported file format',
    message: 'Only JPG, JPEG, PNG, and WebP images are supported.',
    suggestion: 'Please select a valid JPG, PNG, or WebP image file.',
    recoverable: true,
  },
  FILE_TOO_LARGE: {
    title: 'File exceeds size limit',
    message: 'This image exceeds the maximum supported file size.',
    suggestion: 'Compress or resize the image below the limit and try again.',
    recoverable: true,
  },
  CORRUPT_IMAGE: {
    title: 'Could not decode image',
    message: 'The selected file appears damaged, truncated, or is not a valid image.',
    suggestion: 'Try re-saving the image in an image editor or choosing another file.',
    recoverable: true,
  },
  MODEL_LOAD_FAILED: {
    title: 'AI model failed to load',
    message: 'The AI model weights could not be downloaded or initialized.',
    suggestion: 'Check your connection and retry, or switch to the Fast General (4.4 MB) model.',
    recoverable: true,
  },
  NETWORK_UNAVAILABLE: {
    title: 'Network unavailable',
    message: 'An internet connection is required the first time an AI model is downloaded.',
    suggestion: 'Reconnect to the internet to download and cache the model for offline-ready use.',
    recoverable: true,
  },
  WEBGPU_UNSUPPORTED: {
    title: 'WebGPU unavailable',
    message: 'Your browser or GPU does not support WebGPU acceleration.',
    suggestion: 'Automatically falling back to WebAssembly (WASM) CPU inference.',
    recoverable: true,
  },
  WASM_INIT_FAILED: {
    title: 'WebAssembly initialization failed',
    message: 'Unable to initialize the browser AI runtime.',
    suggestion: 'Try refreshing the page or using a modern Chrome, Edge, Firefox, or Safari browser.',
    recoverable: true,
  },
  INSUFFICIENT_MEMORY: {
    title: 'Insufficient browser memory',
    message: 'Your device ran out of memory while processing this high-resolution image.',
    suggestion: 'Close unused browser tabs, use the Fast General model, or resize the image.',
    recoverable: true,
  },
  PROCESSING_FAILED: {
    title: 'Background removal failed',
    message: 'An unexpected error occurred during AI segmentation.',
    suggestion: 'Try again or switch to another AI model.',
    recoverable: true,
  },
  EXPORT_FAILED: {
    title: 'Export failed',
    message: 'Could not generate the output image file.',
    suggestion: 'Try exporting as PNG or reducing the canvas scale.',
    recoverable: true,
  },
};

export function createAppError(
  code: AppErrorCode,
  customMessage?: string
): AppError {
  const tpl = ERROR_TEMPLATES[code];
  return {
    code,
    title: tpl.title,
    message: customMessage ?? tpl.message,
    suggestion: tpl.suggestion,
    recoverable: tpl.recoverable,
  };
}
