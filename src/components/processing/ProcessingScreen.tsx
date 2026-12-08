import React from 'react';
import { motion } from 'framer-motion';
import { AlertCircle, CheckCircle2, Cpu, Loader2, X } from 'lucide-react';
import { AI_MODELS, type AIModelId } from '@/config/models.config';
import type { ProcessingStage, ProcessingStatus, ValidatedImageInfo } from '@/types';
import { formatBytes } from '@/utils/format';

interface ProcessingScreenProps {
  image: ValidatedImageInfo;
  modelId: AIModelId;
  status: ProcessingStatus;
  onCancel?: () => void;
}

const ORDERED_STAGES: { key: ProcessingStage; label: string }[] = [
  { key: 'loading-model', label: 'Loading AI model' },
  { key: 'preparing-image', label: 'Preparing image' },
  { key: 'detecting-subject', label: 'Detecting subject' },
  { key: 'removing-background', label: 'Removing background' },
  { key: 'refining-edges', label: 'Refining edges' },
  { key: 'finalizing', label: 'Finalizing transparent image' },
];

export const ProcessingScreen: React.FC<ProcessingScreenProps> = ({
  image,
  modelId,
  status,
  onCancel,
}) => {
  const model = AI_MODELS[modelId];
  const currentIdx = ORDERED_STAGES.findIndex((s) => s.key === status.stage);

  return (
    <div className="mx-auto max-w-4xl rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8 dark:border-slate-800 dark:bg-[#121521]">
      <div className="grid items-center gap-8 md:grid-cols-2">
        {/* Image Preview */}
        <div className="space-y-3">
          <div className="relative overflow-hidden rounded-2xl border border-slate-200 bg-slate-100 dark:border-slate-800 dark:bg-slate-900">
            <img
              src={image.objectUrl}
              alt={image.name}
              className="mx-auto max-h-72 w-full object-contain opacity-80"
            />
            <motion.div
              aria-hidden="true"
              initial={{ y: '-100%' }}
              animate={{ y: '200%' }}
              transition={{ repeat: Infinity, duration: 2.2, ease: 'linear' }}
              className="pointer-events-none absolute inset-x-0 top-0 h-1/3 bg-gradient-to-b from-transparent via-cyan-400/25 to-transparent"
            />
          </div>

          <div className="grid grid-cols-2 gap-2 rounded-2xl bg-slate-50 p-3 text-xs dark:bg-slate-900/70">
            <div>
              <span className="text-slate-500 dark:text-slate-400">File</span>
              <p className="truncate font-medium text-slate-900 dark:text-white">
                {image.name}
              </p>
            </div>
            <div>
              <span className="text-slate-500 dark:text-slate-400">Dimensions</span>
              <p className="font-medium text-slate-900 dark:text-white">
                {image.width} × {image.height} px
              </p>
            </div>
            <div>
              <span className="text-slate-500 dark:text-slate-400">Size</span>
              <p className="font-medium text-slate-900 dark:text-white">
                {formatBytes(image.sizeBytes)}
              </p>
            </div>
            <div>
              <span className="text-slate-500 dark:text-slate-400">Model</span>
              <p className="truncate font-medium text-slate-900 dark:text-white">
                {model.shortName}
              </p>
            </div>
          </div>

          {image.isLargeMemoryRisk && (
            <div className="flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-800 dark:border-amber-900/60 dark:bg-amber-950/40 dark:text-amber-300">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>
                High-resolution image detected ({image.width}×{image.height}).
                Processing locally may take a few extra seconds on mobile or
                low-memory devices.
              </span>
            </div>
          )}
        </div>

        {/* Real Processing Stages */}
        <div className="space-y-5">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="font-display text-xl font-bold text-slate-900 dark:text-white">
                Removing Background
              </h2>
              <p className="mt-0.5 text-sm text-slate-600 dark:text-slate-400" aria-live="polite">
                {status.label}
              </p>
            </div>
            {status.backend && (
              <span className="inline-flex items-center gap-1 rounded-full bg-indigo-50 px-2.5 py-1 text-xs font-semibold uppercase text-indigo-700 dark:bg-indigo-950/60 dark:text-cyan-300">
                <Cpu className="h-3.5 w-3.5" />
                {status.backend}
              </span>
            )}
          </div>

          {/* Real byte-level download progress when fetching model */}
          {status.stage === 'loading-model' && status.downloadProgress && !status.downloadProgress.fromCache && (
            <div className="space-y-1.5 rounded-2xl border border-indigo-100 bg-indigo-50/50 p-3.5 dark:border-indigo-900/50 dark:bg-indigo-950/30">
              <div className="flex items-center justify-between text-xs font-medium text-indigo-900 dark:text-indigo-200">
                <span>Downloading {model.shortName} weights (cached for future use)</span>
                <span>
                  {status.downloadProgress.percent !== null
                    ? `${status.downloadProgress.percent}%`
                    : formatBytes(status.downloadProgress.loadedBytes)}
                </span>
              </div>
              <div className="h-2 overflow-hidden rounded-full bg-indigo-200/70 dark:bg-indigo-900/70">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-indigo-600 via-violet-600 to-cyan-500 transition-all duration-150"
                  style={{
                    width: `${status.downloadProgress.percent ?? 35}%`,
                  }}
                />
              </div>
              <p className="text-[11px] text-indigo-700/80 dark:text-indigo-300/80">
                {formatBytes(status.downloadProgress.loadedBytes)}
                {status.downloadProgress.totalBytes
                  ? ` / ${formatBytes(status.downloadProgress.totalBytes)}`
                  : ''}
              </p>
            </div>
          )}

          <ol className="space-y-2.5">
            {ORDERED_STAGES.map((stage, idx) => {
              const isDone = currentIdx > idx || status.stage === 'completed';
              const isActive = currentIdx === idx;
              return (
                <li
                  key={stage.key}
                  className={`flex items-center gap-3 rounded-xl px-3 py-2 text-sm transition-colors ${
                    isActive
                      ? 'bg-indigo-50 font-semibold text-indigo-900 dark:bg-indigo-950/50 dark:text-cyan-200'
                      : isDone
                        ? 'text-slate-700 dark:text-slate-300'
                        : 'text-slate-400 dark:text-slate-600'
                  }`}
                >
                  {isDone ? (
                    <CheckCircle2 className="h-4.5 w-4.5 shrink-0 text-emerald-500" />
                  ) : isActive ? (
                    <Loader2 className="h-4.5 w-4.5 shrink-0 animate-spin text-violet-600 dark:text-cyan-400" />
                  ) : (
                    <span className="h-4 w-4 shrink-0 rounded-full border-2 border-current opacity-40" />
                  )}
                  <span>{stage.label}</span>
                </li>
              );
            })}
          </ol>

          {onCancel && (
            <button
              type="button"
              onClick={onCancel}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-3.5 py-2 text-xs font-semibold text-slate-600 transition hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
            >
              <X className="h-3.5 w-3.5" />
              Cancel Processing
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
