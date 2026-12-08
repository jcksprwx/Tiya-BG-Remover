import { describe, expect, it } from 'vitest';
import {
  hasValidImageSignature,
  inferMimeFromExtension,
  validateFileMetadata,
} from '@/utils/validation';
import { buildOutputFilename, formatBytes, sanitizeFilename } from '@/utils/format';

describe('Image validation & formatting', () => {
  it('validates JPEG, PNG, and WebP magic bytes', () => {
    const jpeg = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0, 0, 0, 0, 0, 0, 0, 0]);
    const png = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 0]);
    const webp = new Uint8Array([
      0x52, 0x49, 0x46, 0x46, 0, 0, 0, 0, 0x57, 0x45, 0x42, 0x50,
    ]);
    const spoofed = new Uint8Array([0x3c, 0x73, 0x76, 0x67, 0, 0, 0, 0, 0, 0, 0, 0]);

    expect(hasValidImageSignature(jpeg, 'image/jpeg')).toBe(true);
    expect(hasValidImageSignature(png, 'image/png')).toBe(true);
    expect(hasValidImageSignature(webp, 'image/webp')).toBe(true);
    expect(hasValidImageSignature(spoofed, 'image/png')).toBe(false);
  });

  it('infers MIME types from supported extensions', () => {
    expect(inferMimeFromExtension('photo.JPG')).toBe('image/jpeg');
    expect(inferMimeFromExtension('cutout.png')).toBe('image/png');
    expect(inferMimeFromExtension('hero.webp')).toBe('image/webp');
    expect(inferMimeFromExtension('script.svg')).toBeNull();
  });

  it('rejects unsupported file types and oversized files', () => {
    const badFile = new File(['hello'], 'test.gif', { type: 'image/gif' });
    expect(() => validateFileMetadata(badFile)).toThrowError();

    const bigBytes = new Uint8Array(1024);
    const bigFile = new File([bigBytes], 'big.png', { type: 'image/png' });
    expect(() => validateFileMetadata(bigFile, 512)).toThrowError();

    const okFile = new File([bigBytes], 'ok.png', { type: 'image/png' });
    expect(() => validateFileMetadata(okFile, 2048)).not.toThrow();
  });

  it('sanitizes filenames and builds output names safely', () => {
    expect(sanitizeFilename('bad<file>:name?.png')).toBe('bad_file__name_.png');
    expect(buildOutputFilename('product.jpg', 'png')).toBe('product-no-bg.png');
    expect(buildOutputFilename('portrait.webp', 'jpeg')).toBe('portrait-no-bg.jpg');
    expect(formatBytes(1536)).toBe('1.5 KB');
  });
});
