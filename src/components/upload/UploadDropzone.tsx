import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ClipboardPaste,
  Cpu,
  ImagePlus,
  Layers,
  ShieldCheck,
  Sparkles,
  Upload,
} from 'lucide-react';
import { APP_CONFIG } from '@/config/app.config';
import { AI_MODEL_LIST, type AIModelId } from '@/config/models.config';

interface UploadDropzoneProps {
  selectedModel: AIModelId;
  onSelectModel: (id: AIModelId) => void;
  onFilesSelected: (files: File[]) => void;
  multiple?: boolean;
  compact?: boolean;
  webgpuSupported?: boolean | null;
}

export const UploadDropzone: React.FC<UploadDropzoneProps> = ({
  selectedModel,
  onSelectModel,
  onFilesSelected,
  multiple = false,
  compact = false,
  webgpuSupported,
}) => {
  const inputRef = useRef<HTMLInputElement>(null);
  const [isDragging, setIsDragging] = useState(false);

  const handleFiles = useCallback(
    (fileList: FileList | File[] | null) => {
      if (!fileList) return;
      const files = Array.from(fileList);
      if (files.length > 0) {
        onFilesSelected(files);
      }
    },
    [onFilesSelected]
  );

  // Global clipboard paste support
  useEffect(() => {
    const onPaste = (e: ClipboardEvent) => {
      const items = e.clipboardData?.items;
      if (!items) return;
      const imageFiles: File[] = [];
      for (const item of Array.from(items)) {
        if (item.kind === 'file' && item.type.startsWith('image/')) {
          const f = item.getAsFile();
          if (f) imageFiles.push(f);
        }
      }
      if (imageFiles.length > 0) {
        e.preventDefault();
        handleFiles(multiple ? imageFiles : [imageFiles[0]!]);
      }
    };
    window.addEventListener('paste', onPaste);
    return () => window.removeEventListener('paste', onPaste);
  }, [handleFiles, multiple]);

  const handleClipboardButton = async () => {
    try {
      if (!navigator.clipboard?.read) {
        inputRef.current?.click();
        return;
      }
      const items = await navigator.clipboard.read();
      const files: File[] = [];
      for (const item of items) {
        const imgType = item.types.find((t) => t.startsWith('image/'));
        if (imgType) {
          const blob = await item.getType(imgType);
          const ext = imgType.split('/')[1] || 'png';
          files.push(new File([blob], `clipboard-image.${ext}`, { type: imgType }));
        }
      }
      if (files.length > 0) {
        handleFiles(multiple ? files : [files[0]!]);
      }
    } catch {
      // Fallback: prompt user to press Ctrl+V
      inputRef.current?.click();
    }
  };

  return (
    <div className="space-y-5">
      {/* Model Selector */}
      <div className="space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            AI Segmentation Model
          </span>
          {webgpuSupported !== undefined && webgpuSupported !== null && (
            <span
              className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium ${
                webgpuSupported
                  ? 'bg-cyan-50 text-cyan-700 dark:bg-cyan-950/50 dark:text-cyan-300'
                  : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300'
              }`}
            >
              <Cpu className="h-3 w-3" />
              {webgpuSupported ? 'WebGPU Acceleration Ready' : 'WASM CPU Mode'}
            </span>
          )}
        </div>

        <div className="grid gap-2.5 sm:grid-cols-3">
          {AI_MODEL_LIST.map((model) => {
            const active = selectedModel === model.id;
            return (
              <button
                key={model.id}
                type="button"
                onClick={() => onSelectModel(model.id)}
                className={`group rounded-2xl border p-3.5 text-left transition-all focus:outline-none focus-visible:ring-2 focus-visible:ring-violet-500 ${
                  active
                    ? 'border-violet-500 bg-indigo-50/70 shadow-sm dark:border-violet-400 dark:bg-indigo-950/40'
                    : 'border-slate-200 bg-white hover:border-slate-300 dark:border-slate-800 dark:bg-slate-900/70 dark:hover:border-slate-700'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-semibold text-slate-900 dark:text-white">
                    {model.shortName}
                  </span>
                  <span
                    className={`rounded-full px-2 py-0.5 text-[11px] font-medium ${
                      model.isPortraitOnly
                        ? 'bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300'
                        : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300'
                    }`}
                  >
                    {model.sizeLabel}
                  </span>
                </div>
                <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                  {model.bestFor}
                </p>
                <div className="mt-2 flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400">
                  <span>{model.license}</span>
                  {model.isPortraitOnly && (
                    <span className="font-medium text-amber-700 dark:text-amber-300">
                      Portrait model
                    </span>
                  )}
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Dropzone */}
      <div
        role="region"
        aria-label="Image upload dropzone"
        onDragOver={(e) => {
          e.preventDefault();
          setIsDragging(true);
        }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setIsDragging(false);
          handleFiles(e.dataTransfer.files);
        }}
        className={`relative flex flex-col items-center justify-center rounded-3xl border-2 border-dashed transition-all ${
          compact ? 'px-6 py-10' : 'px-6 py-14 sm:py-16'
        } ${
          isDragging
            ? 'scale-[1.01] border-violet-500 bg-violet-50/70 dark:border-cyan-400 dark:bg-violet-950/30'
            : 'border-slate-300 bg-white/90 hover:border-indigo-400 dark:border-slate-700 dark:bg-[#121521]/90 dark:hover:border-violet-500'
        }`}
      >
        <input
          ref={inputRef}
          type="file"
          accept="image/jpeg,image/png,image/webp,.jpg,.jpeg,.png,.webp"
          multiple={multiple}
          onChange={(e) => {
            handleFiles(e.target.files);
            e.target.value = '';
          }}
          className="sr-only"
          aria-label="Choose image file"
        />

        <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-indigo-600 via-violet-600 to-cyan-500 text-white shadow-lg shadow-indigo-500/25">
          {multiple ? (
            <Layers className="h-8 w-8" />
          ) : (
            <ImagePlus className="h-8 w-8" />
          )}
        </div>

        <h3 className="font-display text-lg font-bold text-slate-900 sm:text-xl dark:text-white">
          {multiple
            ? 'Drop multiple images for batch removal'
            : 'Drop your image here, or browse'}
        </h3>
        <p className="mt-1.5 text-center text-sm text-slate-600 dark:text-slate-400">
          Supports JPG, JPEG, PNG, and WebP up to{' '}
          <span className="font-semibold text-slate-800 dark:text-slate-200">
            {APP_CONFIG.maxFileSizeMB} MB
          </span>
          . Paste with <kbd className="rounded bg-slate-100 px-1.5 py-0.5 text-xs dark:bg-slate-800">Ctrl+V</kbd>.
        </p>

        <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
          <button
            type="button"
            onClick={() => inputRef.current?.click()}
            className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-indigo-700 via-violet-600 to-cyan-500 px-5 py-3 text-sm font-semibold text-white shadow-md shadow-indigo-500/20 transition hover:brightness-110 focus:outline-none focus-visible:ring-2 focus-visible:ring-violet-500"
          >
            <Upload className="h-4 w-4" />
            {multiple ? 'Select Images' : 'Browse Image'}
          </button>

          <button
            type="button"
            onClick={handleClipboardButton}
            className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-medium text-slate-700 transition hover:bg-slate-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-violet-500 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
          >
            <ClipboardPaste className="h-4 w-4" />
            Paste Image
          </button>
        </div>

        <div className="mt-5 flex flex-wrap items-center justify-center gap-x-5 gap-y-2 text-xs text-slate-500 dark:text-slate-400">
          <span className="inline-flex items-center gap-1.5">
            <ShieldCheck className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
            Processed locally in your browser
          </span>
          <span className="inline-flex items-center gap-1.5">
            <Sparkles className="h-3.5 w-3.5 text-violet-600 dark:text-violet-400" />
            Full-resolution transparent PNG
          </span>
        </div>
      </div>
    </div>
  );
};
