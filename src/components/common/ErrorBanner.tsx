import React from 'react';
import { AlertTriangle, RefreshCw, Sparkles, X } from 'lucide-react';
import type { AppError } from '@/types';

interface ErrorBannerProps {
  error: AppError;
  onRetry?: () => void;
  onFallbackModel?: () => void;
  onDismiss?: () => void;
}

export const ErrorBanner: React.FC<ErrorBannerProps> = ({
  error,
  onRetry,
  onFallbackModel,
  onDismiss,
}) => {
  return (
    <div
      role="alert"
      className="rounded-2xl border border-rose-200 bg-rose-50/90 p-4 text-rose-950 shadow-sm dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-100"
    >
      <div className="flex items-start gap-3">
        <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-rose-600 dark:text-rose-400" />
        <div className="flex-1 space-y-1.5">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-sm font-semibold">{error.title}</h3>
            {onDismiss && (
              <button
                type="button"
                onClick={onDismiss}
                aria-label="Dismiss error"
                className="rounded-lg p-1 text-rose-600 transition hover:bg-rose-200/60 dark:text-rose-300 dark:hover:bg-rose-900/50"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>
          <p className="text-sm opacity-90">{error.message}</p>
          <p className="text-xs opacity-75">{error.suggestion}</p>

          {(onRetry || onFallbackModel) && (
            <div className="flex flex-wrap gap-2 pt-2">
              {onRetry && (
                <button
                  type="button"
                  onClick={onRetry}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-rose-600 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-rose-700"
                >
                  <RefreshCw className="h-3.5 w-3.5" />
                  Try Again
                </button>
              )}
              {onFallbackModel && (
                <button
                  type="button"
                  onClick={onFallbackModel}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-rose-300 bg-white px-3 py-1.5 text-xs font-semibold text-rose-800 transition hover:bg-rose-100 dark:border-rose-800 dark:bg-rose-900/40 dark:text-rose-100"
                >
                  <Sparkles className="h-3.5 w-3.5" />
                  Switch to Fast General Model
                </button>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
