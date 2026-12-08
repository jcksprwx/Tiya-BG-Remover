import React, { useCallback, useEffect, useRef, useState } from 'react';
import JSZip from 'jszip';
import {
  Archive,
  CheckCircle2,
  Download,
  Loader2,
  Pause,
  Play,
  Trash2,
  XCircle,
} from 'lucide-react';
import { APP_CONFIG, getActiveEntitlements } from '@/config/app.config';
import type { AIModelId } from '@/config/models.config';
import { removeBackground } from '@/ai/engines/backgroundRemovalEngine';
import {
  buildCutoutImageData,
  DEFAULT_EDITOR_SETTINGS,
  exportCanvasToBlob,
  renderCompositeToCanvas,
} from '@/features/image-processing/canvasCompositor';
import type { BatchItem } from '@/types';
import { buildOutputFilename, formatBytes, formatDuration } from '@/utils/format';
import { validateAndDecodeImage } from '@/utils/validation';
import { UploadDropzone } from '@/components/upload/UploadDropzone';

interface BatchWorkspaceProps {
  selectedModel: AIModelId;
  onSelectModel: (id: AIModelId) => void;
  webgpuSupported: boolean | null;
}

export const BatchWorkspace: React.FC<BatchWorkspaceProps> = ({
  selectedModel,
  onSelectModel,
  webgpuSupported,
}) => {
  const [items, setItems] = useState<BatchItem[]>([]);
  const [isRunning, setIsRunning] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [isZipping, setIsZipping] = useState(false);
  const pausedRef = useRef(false);
  const cancelledRef = useRef(false);
  const itemsRef = useRef<BatchItem[]>([]);
  itemsRef.current = items;

  const entitlements = getActiveEntitlements();

  // Revoke object URLs on unmount
  useEffect(() => {
    return () => {
      for (const item of itemsRef.current) {
        URL.revokeObjectURL(item.previewUrl);
        if (item.resultUrl) URL.revokeObjectURL(item.resultUrl);
      }
    };
  }, []);

  const handleFilesSelected = useCallback(
    async (files: File[]) => {
      const remainingSlots = Math.max(0, entitlements.maxBatchQueueSize - itemsRef.current.length);
      const slice = files.slice(0, remainingSlots);

      const newItems: BatchItem[] = [];
      for (const file of slice) {
        const id = crypto.randomUUID();
        const previewUrl = URL.createObjectURL(file);
        try {
          const info = await validateAndDecodeImage(file, entitlements.maxFileSizeBytes);
          URL.revokeObjectURL(info.objectUrl);
          newItems.push({
            id,
            file,
            name: info.name,
            sizeBytes: info.sizeBytes,
            width: info.width,
            height: info.height,
            previewUrl,
            status: 'queued',
          });
        } catch (err) {
          const message =
            typeof err === 'object' && err !== null && 'message' in err
              ? String((err as { message: string }).message)
              : 'Invalid image file';
          newItems.push({
            id,
            file,
            name: file.name,
            sizeBytes: file.size,
            previewUrl,
            status: 'failed',
            error: message,
          });
        }
      }

      setItems((prev) => [...prev, ...newItems]);
    },
    [entitlements.maxBatchQueueSize, entitlements.maxFileSizeBytes]
  );

  const processQueue = useCallback(async () => {
    if (isRunning) return;
    setIsRunning(true);
    setIsPaused(false);
    pausedRef.current = false;
    cancelledRef.current = false;

    const concurrency = webgpuSupported ? 1 : APP_CONFIG.defaultBatchConcurrency;
    const queueIds = itemsRef.current
      .filter((it) => it.status === 'queued')
      .map((it) => it.id);

    let cursor = 0;

    const runNext = async (): Promise<void> => {
      while (cursor < queueIds.length) {
        if (cancelledRef.current) return;
        while (pausedRef.current && !cancelledRef.current) {
          await new Promise((r) => setTimeout(r, 200));
        }
        if (cancelledRef.current) return;

        const id = queueIds[cursor++];
        if (!id) continue;
        const current = itemsRef.current.find((it) => it.id === id);
        if (!current || current.status !== 'queued') continue;

        setItems((prev) =>
          prev.map((it) =>
            it.id === id ? { ...it, status: 'processing', stageLabel: 'Starting...' } : it
          )
        );

        try {
          const res = await removeBackground({
            file: current.file,
            modelId: selectedModel,
            onStatus: (st) => {
              setItems((prev) =>
                prev.map((it) =>
                  it.id === id ? { ...it, stageLabel: st.label } : it
                )
              );
            },
          });

          const cutout = buildCutoutImageData(res.originalImageData, res.editedMask, {
            featherRadius: 0,
            smoothEdges: 0,
            edgeContrast: 0,
          });

          const canvas = document.createElement('canvas');
          await renderCompositeToCanvas(canvas, cutout, DEFAULT_EDITOR_SETTINGS);
          const blob = await exportCanvasToBlob(canvas, 'png');
          const resultUrl = URL.createObjectURL(blob);

          // Free canvas memory immediately
          canvas.width = 0;
          canvas.height = 0;

          setItems((prev) =>
            prev.map((it) =>
              it.id === id
                ? {
                    ...it,
                    status: 'completed',
                    resultBlob: blob,
                    resultUrl,
                    durationMs: res.durationMs,
                    stageLabel: 'Done',
                  }
                : it
            )
          );
        } catch (err) {
          const message =
            typeof err === 'object' && err !== null && 'message' in err
              ? String((err as { message: string }).message)
              : 'Processing failed';
          setItems((prev) =>
            prev.map((it) =>
              it.id === id ? { ...it, status: 'failed', error: message } : it
            )
          );
        }
      }
    };

    await Promise.all(
      Array.from({ length: concurrency }, () => runNext())
    );
    setIsRunning(false);
  }, [isRunning, selectedModel, webgpuSupported]);

  const togglePause = () => {
    pausedRef.current = !pausedRef.current;
    setIsPaused(pausedRef.current);
  };

  const cancelQueue = () => {
    cancelledRef.current = true;
    pausedRef.current = false;
    setIsPaused(false);
    setIsRunning(false);
    setItems((prev) =>
      prev.map((it) =>
        it.status === 'queued' ? { ...it, status: 'cancelled' } : it
      )
    );
  };

  const removeItem = (id: string) => {
    setItems((prev) => {
      const target = prev.find((it) => it.id === id);
      if (target) {
        URL.revokeObjectURL(target.previewUrl);
        if (target.resultUrl) URL.revokeObjectURL(target.resultUrl);
      }
      return prev.filter((it) => it.id !== id);
    });
  };

  const downloadZip = async () => {
    const completed = items.filter((it) => it.status === 'completed' && it.resultBlob);
    if (completed.length === 0) return;

    setIsZipping(true);
    try {
      const zip = new JSZip();
      for (const item of completed) {
        if (item.resultBlob) {
          zip.file(buildOutputFilename(item.name, 'png'), item.resultBlob);
        }
      }
      const zipBlob = await zip.generateAsync({ type: 'blob' });
      const url = URL.createObjectURL(zipBlob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `tiya-bg-removed-batch-${Date.now()}.zip`;
      a.click();
      URL.revokeObjectURL(url);
    } finally {
      setIsZipping(false);
    }
  };

  const queuedCount = items.filter((i) => i.status === 'queued').length;
  const completedCount = items.filter((i) => i.status === 'completed').length;

  return (
    <div className="space-y-6">
      <UploadDropzone
        selectedModel={selectedModel}
        onSelectModel={onSelectModel}
        onFilesSelected={handleFilesSelected}
        multiple
        compact
        webgpuSupported={webgpuSupported}
      />

      {items.length > 0 && (
        <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-[#121521]">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-4 dark:border-slate-800">
            <div>
              <h3 className="font-display text-base font-bold text-slate-900 dark:text-white">
                Batch Queue ({completedCount}/{items.length} completed)
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Up to {entitlements.maxBatchQueueSize} images per batch · Processed sequentially to protect browser memory
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {!isRunning && queuedCount > 0 && (
                <button
                  type="button"
                  onClick={processQueue}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-indigo-700 via-violet-600 to-cyan-500 px-4 py-2 text-xs font-semibold text-white shadow-sm"
                >
                  <Play className="h-3.5 w-3.5" />
                  Start Batch ({queuedCount})
                </button>
              )}

              {isRunning && (
                <>
                  <button
                    type="button"
                    onClick={togglePause}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 dark:border-slate-700 dark:text-slate-200"
                  >
                    {isPaused ? <Play className="h-3.5 w-3.5" /> : <Pause className="h-3.5 w-3.5" />}
                    {isPaused ? 'Resume' : 'Pause'}
                  </button>
                  <button
                    type="button"
                    onClick={cancelQueue}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-rose-200 px-3 py-2 text-xs font-semibold text-rose-700 dark:border-rose-900 dark:text-rose-300"
                  >
                    <XCircle className="h-3.5 w-3.5" />
                    Cancel
                  </button>
                </>
              )}

              {completedCount > 0 && (
                <button
                  type="button"
                  disabled={isZipping}
                  onClick={downloadZip}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-semibold text-white transition hover:bg-emerald-700 disabled:opacity-60"
                >
                  <Archive className="h-3.5 w-3.5" />
                  {isZipping ? 'Creating ZIP...' : `Download All ZIP (${completedCount})`}
                </button>
              )}
            </div>
          </div>

          <ul className="mt-4 divide-y divide-slate-200 dark:divide-slate-800">
            {items.map((item) => (
              <li key={item.id} className="flex flex-wrap items-center justify-between gap-4 py-3">
                <div className="flex items-center gap-3">
                  <div className="checkerboard-bg h-14 w-14 shrink-0 overflow-hidden rounded-xl border border-slate-200 dark:border-slate-700">
                    <img
                      src={item.resultUrl ?? item.previewUrl}
                      alt={item.name}
                      className="h-full w-full object-contain"
                    />
                  </div>
                  <div className="min-w-0">
                    <p className="max-w-[200px] truncate text-sm font-semibold text-slate-900 sm:max-w-xs dark:text-white">
                      {item.name}
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {formatBytes(item.sizeBytes)}
                      {item.width && item.height ? ` · ${item.width}×${item.height}` : ''}
                      {item.durationMs ? ` · ${formatDuration(item.durationMs)}` : ''}
                    </p>
                    {item.error && (
                      <p className="mt-0.5 text-xs font-medium text-rose-600 dark:text-rose-400">
                        {item.error}
                      </p>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  {item.status === 'processing' && (
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-indigo-50 px-3 py-1 text-xs font-medium text-indigo-700 dark:bg-indigo-950/60 dark:text-cyan-300">
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      {item.stageLabel ?? 'Processing'}
                    </span>
                  )}
                  {item.status === 'queued' && (
                    <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                      Queued
                    </span>
                  )}
                  {item.status === 'completed' && item.resultUrl && (
                    <>
                      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-medium text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300">
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        Ready
                      </span>
                      <a
                        href={item.resultUrl}
                        download={buildOutputFilename(item.name, 'png')}
                        className="inline-flex items-center gap-1 rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
                      >
                        <Download className="h-3.5 w-3.5" />
                        PNG
                      </a>
                    </>
                  )}
                  {item.status !== 'processing' && (
                    <button
                      type="button"
                      onClick={() => removeItem(item.id)}
                      aria-label={`Remove ${item.name}`}
                      className="rounded-xl p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-rose-600 dark:hover:bg-slate-800"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  )}
                </div>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
};
