import { APP_CONFIG } from '@/config/app.config';
import type { ValidatedImageInfo } from '@/types';
import { createAppError } from './errors';
import { formatBytes, sanitizeFilename } from './format';

/**
 * Check magic bytes of JPEG, PNG, and WebP files to prevent spoofed MIME types.
 */
export function hasValidImageSignature(bytes: Uint8Array, mimeType: string): boolean {
  if (bytes.length < 12) return false;

  // JPEG: FF D8 FF
  if (mimeType === 'image/jpeg') {
    return bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
  }

  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (mimeType === 'image/png') {
    return (
      bytes[0] === 0x89 &&
      bytes[1] === 0x50 &&
      bytes[2] === 0x4e &&
      bytes[3] === 0x47 &&
      bytes[4] === 0x0d &&
      bytes[5] === 0x0a &&
      bytes[6] === 0x1a &&
      bytes[7] === 0x0a
    );
  }

  // WebP: RIFF....WEBP
  if (mimeType === 'image/webp') {
    return (
      bytes[0] === 0x52 &&
      bytes[1] === 0x49 &&
      bytes[2] === 0x46 &&
      bytes[3] === 0x46 &&
      bytes[8] === 0x57 &&
      bytes[9] === 0x45 &&
      bytes[10] === 0x42 &&
      bytes[11] === 0x50
    );
  }

  return false;
}

export function inferMimeFromExtension(filename: string): string | null {
  const lower = filename.toLowerCase();
  if (lower.endsWith('.jpg') || lower.endsWith('.jpeg')) return 'image/jpeg';
  if (lower.endsWith('.png')) return 'image/png';
  if (lower.endsWith('.webp')) return 'image/webp';
  return null;
}

export function validateFileMetadata(
  file: File,
  maxBytes: number = APP_CONFIG.maxFileSizeBytes
): void {
  const mime = file.type || inferMimeFromExtension(file.name) || '';
  if (!APP_CONFIG.supportedMimeTypes.includes(mime as (typeof APP_CONFIG.supportedMimeTypes)[number])) {
    throw createAppError(
      'UNSUPPORTED_FILE',
      `Unsupported file "${sanitizeFilename(file.name)}". Supported formats: JPG, JPEG, PNG, and WebP.`
    );
  }

  if (file.size <= 0) {
    throw createAppError('CORRUPT_IMAGE', 'The selected file is empty (0 bytes).');
  }

  if (file.size > maxBytes) {
    throw createAppError(
      'FILE_TOO_LARGE',
      `File is ${formatBytes(file.size)}, which exceeds the ${formatBytes(maxBytes)} limit.`
    );
  }
}

export async function validateAndDecodeImage(
  file: File,
  maxBytes: number = APP_CONFIG.maxFileSizeBytes
): Promise<ValidatedImageInfo> {
  validateFileMetadata(file, maxBytes);

  const mime = file.type || inferMimeFromExtension(file.name) || 'image/png';
  const headerSlice = new Uint8Array(await file.slice(0, 16).arrayBuffer());
  if (!hasValidImageSignature(headerSlice, mime)) {
    throw createAppError(
      'CORRUPT_IMAGE',
      `The file "${sanitizeFilename(file.name)}" does not match a valid ${mime.replace('image/', '').toUpperCase()} signature.`
    );
  }

  const objectUrl = URL.createObjectURL(file);
  try {
    const dimensions = await decodeImageDimensions(file, objectUrl);
    if (dimensions.width <= 0 || dimensions.height <= 0) {
      throw createAppError('CORRUPT_IMAGE');
    }

    const totalPixels = dimensions.width * dimensions.height;
    return {
      file,
      name: sanitizeFilename(file.name),
      mimeType: mime,
      sizeBytes: file.size,
      width: dimensions.width,
      height: dimensions.height,
      objectUrl,
      isLargeMemoryRisk: totalPixels > APP_CONFIG.largeImageWarningPixels,
    };
  } catch (err) {
    URL.revokeObjectURL(objectUrl);
    if (typeof err === 'object' && err !== null && 'code' in err) {
      throw err;
    }
    throw createAppError('CORRUPT_IMAGE');
  }
}

async function decodeImageDimensions(
  file: File,
  objectUrl: string
): Promise<{ width: number; height: number }> {
  if (typeof createImageBitmap === 'function') {
    try {
      const bitmap = await createImageBitmap(file);
      const result = { width: bitmap.width, height: bitmap.height };
      bitmap.close();
      return result;
    } catch {
      // Fallback to HTMLImageElement
    }
  }

  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      resolve({ width: img.naturalWidth, height: img.naturalHeight });
    };
    img.onerror = () => reject(createAppError('CORRUPT_IMAGE'));
    img.src = objectUrl;
  });
}
