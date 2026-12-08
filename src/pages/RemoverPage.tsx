import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { Cpu, Image as ImageIcon, Layers, Plus, Sparkles } from 'lucide-react';
import {
  detectWebGPUSupport,
  removeBackground,
} from '@/ai/engines/backgroundRemovalEngine';
import { DEFAULT_MODEL_ID, AI_MODELS, type AIModelId } from '@/config/models.config';
import { APP_CONFIG } from '@/config/app.config';
import {
  buildCutoutImageData,
  DEFAULT_EDITOR_SETTINGS,
  exportCanvasToBlob,
  renderCompositeToCanvas,
} from '@/features/image-processing/canvasCompositor';
import { applyMaskBrushLine } from '@/features/mask-editor/maskBrush';
import { useDocumentMeta } from '@/hooks/useDocumentMeta';
import { useHistory } from '@/hooks/useHistory';
import type {
  AppError,
  BrushMode,
  EditorSettings,
  ProcessingStatus,
  RemovalResult,
  ValidatedImageInfo,
} from '@/types';
import { createAppError } from '@/utils/errors';
import { buildOutputFilename, formatDuration } from '@/utils/format';
import { validateAndDecodeImage } from '@/utils/validation';
import { BackgroundEditorPanel } from '@/components/background/BackgroundEditorPanel';
import { BatchWorkspace } from '@/components/batch/BatchWorkspace';
import { ErrorBanner } from '@/components/common/ErrorBanner';
import { BeforeAfterCompare } from '@/components/preview/BeforeAfterCompare';
import { ProcessingScreen } from '@/components/processing/ProcessingScreen';
import { UploadDropzone } from '@/components/upload/UploadDropzone';

interface EditorSnapshot {
  settings: EditorSettings;
  mask: Uint8ClampedArray;
}

export const RemoverPage: React.FC = () => {
  useDocumentMeta({
    title: 'Background Remover Workspace — Tiya BG Remover',
    description:
      'Remove image backgrounds locally in your browser. Edit masks with restore/erase brushes, customize backgrounds, batch process, and export transparent PNGs.',
    canonicalPath: '/remove-background',
  });

  const location = useLocation();
  const [mode, setMode] = useState<'single' | 'batch'>('single');
  const [selectedModel, setSelectedModel] = useState<AIModelId>(DEFAULT_MODEL_ID);
  const [webgpuSupported, setWebgpuSupported] = useState<boolean | null>(null);

  const [imageInfo, setImageInfo] = useState<ValidatedImageInfo | null>(null);
  const [status, setStatus] = useState<ProcessingStatus>({
    stage: 'idle',
    label: 'Ready',
  });
  const [error, setError] = useState<AppError | null>(null);
  const [result, setResult] = useState<RemovalResult | null>(null);

  const [brushMode, setBrushMode] = useState<BrushMode>('none');
  const [brushSize, setBrushSize] = useState(28);
  const [isExporting, setIsExporting] = useState(false);
  const [renderVersion, setRenderVersion] = useState(0);

  const history = useHistory<EditorSnapshot | null>(null);
  const workingMaskRef = useRef<Uint8ClampedArray | null>(null);
  const lastBrushPointRef = useRef<{ x: number; y: number } | null>(null);
  const compositeCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const customBgImageRef = useRef<HTMLImageElement | null>(null);
  const abortControllerRef = useRef<AbortController | null>(null);
  const handledInitialFileRef = useRef(false);

  useEffect(() => {
    detectWebGPUSupport().then(setWebgpuSupported);
  }, []);

  // Cleanup object URLs, canvases, and in-flight worker requests on unmount only
  const imageInfoRef = useRef<ValidatedImageInfo | null>(null);
  imageInfoRef.current = imageInfo;

  useEffect(() => {
    return () => {
      abortControllerRef.current?.abort();
      if (imageInfoRef.current?.objectUrl) {
        URL.revokeObjectURL(imageInfoRef.current.objectUrl);
      }
      if (compositeCanvasRef.current) {
        compositeCanvasRef.current.width = 0;
        compositeCanvasRef.current.height = 0;
      }
    };
  }, []);

  const runRemoval = useCallback(
    async (file: File, modelId: AIModelId) => {
      abortControllerRef.current?.abort();
      const controller = new AbortController();
      abortControllerRef.current = controller;

      setError(null);
      setResult(null);
      setBrushMode('none');
      setStatus({ stage: 'validating', label: 'Validating image file...' });

      let validated: ValidatedImageInfo;
      try {
        validated = await validateAndDecodeImage(file, APP_CONFIG.maxFileSizeBytes);
      } catch (err) {
        const appErr =
          typeof err === 'object' && err !== null && 'code' in err
            ? (err as AppError)
            : createAppError('CORRUPT_IMAGE');
        setError(appErr);
        setStatus({ stage: 'error', label: appErr.title });
        return;
      }

      setImageInfo((prev) => {
        if (prev?.objectUrl) URL.revokeObjectURL(prev.objectUrl);
        return validated;
      });

      try {
        const res = await removeBackground({
          file: validated.file,
          modelId,
          onStatus: setStatus,
          signal: controller.signal,
        });

        if (controller.signal.aborted) return;

        const initialMask = new Uint8ClampedArray(res.editedMask);
        workingMaskRef.current = initialMask;
        history.reset({
          settings: DEFAULT_EDITOR_SETTINGS,
          mask: new Uint8ClampedArray(initialMask),
        });
        setResult(res);
      } catch (err) {
        if (controller.signal.aborted) return;
        const appErr =
          typeof err === 'object' && err !== null && 'code' in err
            ? (err as AppError)
            : createAppError('PROCESSING_FAILED');
        setError(appErr);
        setStatus({ stage: 'error', label: appErr.title });
      }
    },
    [history]
  );

  // Support file passed via HomePage hero dropzone navigation state
  useEffect(() => {
    const state = location.state as { initialFile?: File; modelId?: AIModelId } | null;
    if (state?.initialFile && !handledInitialFileRef.current) {
      handledInitialFileRef.current = true;
      const targetModel = state.modelId ?? selectedModel;
      if (state.modelId) setSelectedModel(state.modelId);
      runRemoval(state.initialFile, targetModel);
    }
  }, [location.state, runRemoval, selectedModel]);

  const currentSnapshot = history.present;
  const currentSettings = currentSnapshot?.settings ?? DEFAULT_EDITOR_SETTINGS;

  // Keep composite canvas synchronized with current mask & settings
  useEffect(() => {
    if (!result || !currentSnapshot) return;
    let cancelled = false;

    const render = async () => {
      if (!compositeCanvasRef.current) {
        compositeCanvasRef.current = document.createElement('canvas');
      }

      let customBgImg: HTMLImageElement | null = null;
      if (
        currentSnapshot.settings.backgroundMode === 'image' &&
        currentSnapshot.settings.customBgUrl
      ) {
        if (
          customBgImageRef.current &&
          customBgImageRef.current.src === currentSnapshot.settings.customBgUrl
        ) {
          customBgImg = customBgImageRef.current;
        } else {
          customBgImg = await new Promise<HTMLImageElement | null>((resolve) => {
            const img = new Image();
            img.onload = () => resolve(img);
            img.onerror = () => resolve(null);
            img.src = currentSnapshot.settings.customBgUrl!;
          });
          customBgImageRef.current = customBgImg;
        }
      }

      if (cancelled) return;

      const activeMask = workingMaskRef.current ?? currentSnapshot.mask;
      const cutout = buildCutoutImageData(
        result.originalImageData,
        activeMask,
        currentSnapshot.settings
      );

      await renderCompositeToCanvas(
        compositeCanvasRef.current,
        cutout,
        currentSnapshot.settings,
        customBgImg
      );

      if (!cancelled) {
        setRenderVersion((v) => v + 1);
      }
    };

    render();
    return () => {
      cancelled = true;
    };
  }, [result, currentSnapshot]);

  const handleSettingsChange = (nextSettings: EditorSettings) => {
    if (!currentSnapshot) return;
    history.push({
      settings: nextSettings,
      mask: new Uint8ClampedArray(currentSnapshot.mask),
    });
  };

  const handleBrushStrokeStart = () => {
    if (!currentSnapshot) return;
    workingMaskRef.current = new Uint8ClampedArray(currentSnapshot.mask);
    lastBrushPointRef.current = null;
  };

  const handleBrushDrawPoint = (x: number, y: number, isStart: boolean) => {
    if (!result || !workingMaskRef.current || brushMode === 'none') return;
    const prev = isStart || !lastBrushPointRef.current ? { x, y } : lastBrushPointRef.current;
    applyMaskBrushLine(
      workingMaskRef.current,
      result.width,
      result.height,
      prev.x,
      prev.y,
      x,
      y,
      brushSize,
      brushMode
    );
    lastBrushPointRef.current = { x, y };

    // Fast live redraw
    if (compositeCanvasRef.current && currentSnapshot) {
      const cutout = buildCutoutImageData(
        result.originalImageData,
        workingMaskRef.current,
        currentSnapshot.settings
      );
      renderCompositeToCanvas(
        compositeCanvasRef.current,
        cutout,
        currentSnapshot.settings,
        customBgImageRef.current
      ).then(() => setRenderVersion((v) => v + 1));
    }
  };

  const handleBrushStrokeEnd = () => {
    if (!currentSnapshot || !workingMaskRef.current) return;
    history.push({
      settings: currentSnapshot.settings,
      mask: new Uint8ClampedArray(workingMaskRef.current),
    });
  };

  const handleUndo = () => {
    history.undo();
    // workingMaskRef will sync in effect via next render; clear ref so effect reads snapshot.mask
    workingMaskRef.current = null;
  };

  const handleRedo = () => {
    history.redo();
    workingMaskRef.current = null;
  };

  const handleResetAll = () => {
    if (!result) return;
    const cleanMask = new Uint8ClampedArray(result.originalMask);
    workingMaskRef.current = cleanMask;
    history.push({
      settings: DEFAULT_EDITOR_SETTINGS,
      mask: new Uint8ClampedArray(cleanMask),
    });
    setBrushMode('none');
  };

  const handleResetWorkspace = () => {
    abortControllerRef.current?.abort();
    if (imageInfo?.objectUrl) URL.revokeObjectURL(imageInfo.objectUrl);
    setImageInfo(null);
    setResult(null);
    setError(null);
    setStatus({ stage: 'idle', label: 'Ready' });
    workingMaskRef.current = null;
  };

  const handleExport = async (
    format: 'png' | 'jpeg' | 'webp',
    forceTransparent = false
  ) => {
    if (!result || !imageInfo || !currentSnapshot) return;
    setIsExporting(true);
    try {
      const exportCanvas = document.createElement('canvas');
      const exportSettings: EditorSettings = forceTransparent
        ? { ...currentSnapshot.settings, backgroundMode: 'transparent' }
        : currentSnapshot.settings;

      const activeMask = workingMaskRef.current ?? currentSnapshot.mask;
      const cutout = buildCutoutImageData(
        result.originalImageData,
        activeMask,
        exportSettings
      );

      // JPEG has no alpha channel; fill white if transparent was active
      if (format === 'jpeg' && exportSettings.backgroundMode === 'transparent') {
        exportSettings.backgroundMode = 'solid';
        exportSettings.solidColor = '#FFFFFF';
      }

      await renderCompositeToCanvas(
        exportCanvas,
        cutout,
        exportSettings,
        customBgImageRef.current
      );

      const blob = await exportCanvasToBlob(exportCanvas, format);
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = buildOutputFilename(imageInfo.name, format);
      a.click();
      URL.revokeObjectURL(url);
      exportCanvas.width = 0;
      exportCanvas.height = 0;
    } catch {
      setError(createAppError('EXPORT_FAILED'));
    } finally {
      setIsExporting(false);
    }
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      {/* Header & Mode Switcher */}
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl dark:text-white">
            AI Background Remover
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Local WebGPU &amp; WebAssembly inference · Zero image uploads
          </p>
        </div>

        <div className="inline-flex rounded-2xl border border-slate-200 bg-white p-1 dark:border-slate-800 dark:bg-slate-900">
          <button
            type="button"
            onClick={() => setMode('single')}
            className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold transition ${
              mode === 'single'
                ? 'bg-indigo-600 text-white shadow-xs'
                : 'text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white'
            }`}
          >
            <ImageIcon className="h-4 w-4" />
            Single Image
          </button>
          <button
            type="button"
            onClick={() => setMode('batch')}
            className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold transition ${
              mode === 'batch'
                ? 'bg-indigo-600 text-white shadow-xs'
                : 'text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white'
            }`}
          >
            <Layers className="h-4 w-4" />
            Batch Queue
          </button>
        </div>
      </div>

      {error && (
        <div className="mb-6">
          <ErrorBanner
            error={error}
            onDismiss={() => setError(null)}
            onRetry={
              imageInfo ? () => runRemoval(imageInfo.file, selectedModel) : undefined
            }
            onFallbackModel={
              selectedModel !== 'u2netp-fast' && imageInfo
                ? () => {
                    setSelectedModel('u2netp-fast');
                    runRemoval(imageInfo.file, 'u2netp-fast');
                  }
                : undefined
            }
          />
        </div>
      )}

      {mode === 'batch' ? (
        <BatchWorkspace
          selectedModel={selectedModel}
          onSelectModel={setSelectedModel}
          webgpuSupported={webgpuSupported}
        />
      ) : (
        <>
          {!imageInfo && (
            <UploadDropzone
              selectedModel={selectedModel}
              onSelectModel={setSelectedModel}
              onFilesSelected={(files) => {
                if (files[0]) runRemoval(files[0], selectedModel);
              }}
              webgpuSupported={webgpuSupported}
            />
          )}

          {imageInfo && !result && status.stage !== 'error' && (
            <ProcessingScreen
              image={imageInfo}
              modelId={selectedModel}
              status={status}
              onCancel={handleResetWorkspace}
            />
          )}

          {imageInfo && !result && status.stage === 'error' && (
            <div className="mt-4">
              <UploadDropzone
                selectedModel={selectedModel}
                onSelectModel={setSelectedModel}
                onFilesSelected={(files) => {
                  if (files[0]) runRemoval(files[0], selectedModel);
                }}
                compact
                webgpuSupported={webgpuSupported}
              />
            </div>
          )}

          {imageInfo && result && (
            <div className="space-y-4">
              {/* Top Result Summary Bar */}
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white px-4 py-3 dark:border-slate-800 dark:bg-[#121521]">
                <div className="flex flex-wrap items-center gap-3 text-xs text-slate-600 dark:text-slate-300">
                  <span className="font-semibold text-slate-900 dark:text-white">
                    {imageInfo.name}
                  </span>
                  <span>
                    {result.width} × {result.height} px
                  </span>
                  <span className="inline-flex items-center gap-1 rounded-full bg-indigo-50 px-2.5 py-0.5 font-medium text-indigo-700 dark:bg-indigo-950/60 dark:text-cyan-300">
                    <Sparkles className="h-3 w-3" />
                    {AI_MODELS[result.modelId].shortName}
                  </span>
                  <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-0.5 font-medium uppercase dark:bg-slate-800">
                    <Cpu className="h-3 w-3" />
                    {result.backend} · {formatDuration(result.durationMs)}
                  </span>
                </div>

                <button
                  type="button"
                  onClick={handleResetWorkspace}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Process Another Image
                </button>
              </div>

              <div className="grid gap-6 lg:grid-cols-[1fr_340px]">
                <BeforeAfterCompare
                  originalUrl={imageInfo.objectUrl}
                  compositeCanvas={compositeCanvasRef.current}
                  renderVersion={renderVersion}
                  width={result.width}
                  height={result.height}
                  brushMode={brushMode}
                  brushSize={brushSize}
                  onBrushStrokeStart={handleBrushStrokeStart}
                  onBrushDrawPoint={handleBrushDrawPoint}
                  onBrushStrokeEnd={handleBrushStrokeEnd}
                />

                <BackgroundEditorPanel
                  settings={currentSettings}
                  onChangeSettings={handleSettingsChange}
                  brushMode={brushMode}
                  onChangeBrushMode={setBrushMode}
                  brushSize={brushSize}
                  onChangeBrushSize={setBrushSize}
                  canUndo={history.canUndo}
                  canRedo={history.canRedo}
                  onUndo={handleUndo}
                  onRedo={handleRedo}
                  onResetAll={handleResetAll}
                  onExport={handleExport}
                  isExporting={isExporting}
                />
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
};
