import { APP_CONFIG } from '@/config/app.config';
import type { AIModelSpec } from '@/config/models.config';

export interface ModelDownloadProgress {
  loadedBytes: number;
  totalBytes: number | null;
  percent: number | null;
  fromCache: boolean;
}

async function computeSha256Hex(buffer: ArrayBuffer): Promise<string> {
  const hashBuffer = await crypto.subtle.digest('SHA-256', buffer);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  return hashArray.map((b) => b.toString(16).padStart(2, '0')).join('');
}

/**
 * Fetches an ONNX model from the browser Cache API if available,
 * otherwise streams from the pinned Hugging Face CDN URL and caches it.
 */
export async function loadModelBuffer(
  model: AIModelSpec,
  onProgress?: (progress: ModelDownloadProgress) => void
): Promise<ArrayBuffer> {
  const cacheSupported = typeof caches !== 'undefined';

  if (cacheSupported) {
    try {
      const cache = await caches.open(APP_CONFIG.modelCacheName);
      const cached = await cache.match(model.downloadUrl);
      if (cached) {
        const buffer = await cached.arrayBuffer();
        if (buffer.byteLength > 0) {
          onProgress?.({
            loadedBytes: buffer.byteLength,
            totalBytes: buffer.byteLength,
            percent: 100,
            fromCache: true,
          });
          return buffer;
        }
      }
    } catch {
      // Cache API may be unavailable in private browsing; proceed with network fetch
    }
  }

  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    throw new Error('NETWORK_UNAVAILABLE');
  }

  const response = await fetch(model.downloadUrl, {
    mode: 'cors',
    credentials: 'omit',
  });

  if (!response.ok) {
    throw new Error(`MODEL_HTTP_${response.status}`);
  }

  const contentLengthHeader = response.headers.get('content-length');
  const totalBytes = contentLengthHeader
    ? Number(contentLengthHeader)
    : model.sizeBytes;

  let buffer: ArrayBuffer;
  if (response.body) {
    const reader = response.body.getReader();
    const chunks: Uint8Array[] = [];
    let loadedBytes = 0;

    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      if (value) {
        chunks.push(value);
        loadedBytes += value.byteLength;
        onProgress?.({
          loadedBytes,
          totalBytes: totalBytes || null,
          percent: totalBytes
            ? Math.min(100, Math.round((loadedBytes / totalBytes) * 100))
            : null,
          fromCache: false,
        });
      }
    }

    const merged = new Uint8Array(loadedBytes);
    let offset = 0;
    for (const chunk of chunks) {
      merged.set(chunk, offset);
      offset += chunk.byteLength;
    }
    buffer = merged.buffer;
  } else {
    buffer = await response.arrayBuffer();
    onProgress?.({
      loadedBytes: buffer.byteLength,
      totalBytes: buffer.byteLength,
      percent: 100,
      fromCache: false,
    });
  }

  if (model.sha256 && typeof crypto !== 'undefined' && crypto.subtle) {
    const actualSha = await computeSha256Hex(buffer);
    if (actualSha !== model.sha256) {
      throw new Error('MODEL_INTEGRITY_MISMATCH');
    }
  }

  if (cacheSupported) {
    try {
      const cache = await caches.open(APP_CONFIG.modelCacheName);
      await cache.put(
        model.downloadUrl,
        new Response(buffer, {
          headers: {
            'Content-Type': 'application/octet-stream',
            'X-Tiya-Model-Id': model.id,
            'X-Tiya-Revision': model.revision,
          },
        })
      );
    } catch {
      // Ignore quota exceeded when caching large models
    }
  }

  return buffer;
}

export async function isModelCached(model: AIModelSpec): Promise<boolean> {
  if (typeof caches === 'undefined') return false;
  try {
    const cache = await caches.open(APP_CONFIG.modelCacheName);
    const match = await cache.match(model.downloadUrl);
    return Boolean(match);
  } catch {
    return false;
  }
}

export async function clearModelCache(): Promise<void> {
  if (typeof caches === 'undefined') return;
  await caches.delete(APP_CONFIG.modelCacheName);
}
