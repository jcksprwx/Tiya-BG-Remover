import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Maximize2,
  Move,
  RotateCcw,
  SplitSquareHorizontal,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import type { BrushMode } from '@/types';

interface BeforeAfterCompareProps {
  originalUrl: string;
  compositeCanvas: HTMLCanvasElement | null;
  renderVersion: number;
  width: number;
  height: number;
  brushMode: BrushMode;
  brushSize: number;
  onBrushStrokeStart?: () => void;
  onBrushDrawPoint?: (x: number, y: number, isStart: boolean) => void;
  onBrushStrokeEnd?: () => void;
}

export const BeforeAfterCompare: React.FC<BeforeAfterCompareProps> = ({
  originalUrl,
  compositeCanvas,
  renderVersion,
  width,
  height,
  brushMode,
  brushSize,
  onBrushStrokeStart,
  onBrushDrawPoint,
  onBrushStrokeEnd,
}) => {
  const [viewMode, setViewMode] = useState<'split' | 'result' | 'original'>('result');
  const [splitPos, setSplitPos] = useState(50);
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [isPanning, setIsPanning] = useState(false);
  const [isBrushing, setIsBrushing] = useState(false);
  const panStartRef = useRef<{ x: number; y: number; origX: number; origY: number } | null>(null);
  const displayCanvasRef = useRef<HTMLCanvasElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  // Sync rendered composite onto visible canvas
  useEffect(() => {
    const dest = displayCanvasRef.current;
    if (!dest || !compositeCanvas) return;
    dest.width = compositeCanvas.width;
    dest.height = compositeCanvas.height;
    const ctx = dest.getContext('2d');
    if (!ctx) return;
    ctx.clearRect(0, 0, dest.width, dest.height);
    ctx.drawImage(compositeCanvas, 0, 0);
  }, [compositeCanvas, renderVersion]);

  const toImageCoords = useCallback(
    (clientX: number, clientY: number): { x: number; y: number } | null => {
      const canvas = displayCanvasRef.current;
      if (!canvas) return null;
      const rect = canvas.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return null;
      const x = ((clientX - rect.left) / rect.width) * width;
      const y = ((clientY - rect.top) / rect.height) * height;
      return { x, y };
    },
    [width, height]
  );

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (brushMode !== 'none' && viewMode === 'result') {
      const coords = toImageCoords(e.clientX, e.clientY);
      if (!coords) return;
      e.currentTarget.setPointerCapture(e.pointerId);
      setIsBrushing(true);
      onBrushStrokeStart?.();
      onBrushDrawPoint?.(coords.x, coords.y, true);
      return;
    }

    if (zoom > 1 || e.button === 1) {
      e.currentTarget.setPointerCapture(e.pointerId);
      setIsPanning(true);
      panStartRef.current = {
        x: e.clientX,
        y: e.clientY,
        origX: pan.x,
        origY: pan.y,
      };
    }
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (isBrushing && brushMode !== 'none') {
      const coords = toImageCoords(e.clientX, e.clientY);
      if (coords) {
        onBrushDrawPoint?.(coords.x, coords.y, false);
      }
      return;
    }

    if (isPanning && panStartRef.current) {
      setPan({
        x: panStartRef.current.origX + (e.clientX - panStartRef.current.x),
        y: panStartRef.current.origY + (e.clientY - panStartRef.current.y),
      });
    }
  };

  const handlePointerUp = () => {
    if (isBrushing) {
      setIsBrushing(false);
      onBrushStrokeEnd?.();
    }
    setIsPanning(false);
    panStartRef.current = null;
  };

  const resetView = () => {
    setZoom(1);
    setPan({ x: 0, y: 0 });
  };

  return (
    <div className="flex flex-col overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-[#121521]">
      {/* Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 px-4 py-2.5 dark:border-slate-800">
        <div className="inline-flex rounded-xl bg-slate-100 p-1 dark:bg-slate-900">
          {(
            [
              { id: 'result', label: 'Cutout' },
              { id: 'split', label: 'Before / After' },
              { id: 'original', label: 'Original' },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setViewMode(tab.id)}
              className={`rounded-lg px-3 py-1 text-xs font-semibold transition ${
                viewMode === tab.id
                  ? 'bg-white text-indigo-700 shadow-xs dark:bg-slate-800 dark:text-cyan-300'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-1.5">
          {brushMode !== 'none' && (
            <span className="mr-2 rounded-full bg-violet-100 px-2.5 py-1 text-xs font-semibold text-violet-800 dark:bg-violet-950/60 dark:text-violet-300">
              {brushMode === 'restore' ? 'Restore Brush' : 'Erase Brush'} ({brushSize}px)
            </span>
          )}
          <button
            type="button"
            onClick={() => setZoom((z) => Math.max(0.5, Number((z - 0.25).toFixed(2))))}
            aria-label="Zoom out"
            className="rounded-lg p-1.5 text-slate-600 transition hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
          >
            <ZoomOut className="h-4 w-4" />
          </button>
          <span className="min-w-[3rem] text-center text-xs font-medium text-slate-700 dark:text-slate-300">
            {Math.round(zoom * 100)}%
          </span>
          <button
            type="button"
            onClick={() => setZoom((z) => Math.min(4, Number((z + 0.25).toFixed(2))))}
            aria-label="Zoom in"
            className="rounded-lg p-1.5 text-slate-600 transition hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
          >
            <ZoomIn className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={resetView}
            aria-label="Fit to screen and reset view"
            title="Fit to screen / Reset view"
            className="rounded-lg p-1.5 text-slate-600 transition hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
          >
            <Maximize2 className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={resetView}
            aria-label="Reset pan and zoom"
            className="rounded-lg p-1.5 text-slate-600 transition hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
          >
            <RotateCcw className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Viewport */}
      <div
        ref={containerRef}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        className={`checkerboard-bg relative flex h-[400px] items-center justify-center overflow-hidden select-none sm:h-[520px] ${
          brushMode !== 'none' && viewMode === 'result'
            ? 'cursor-crosshair'
            : zoom > 1
              ? 'cursor-grab active:cursor-grabbing'
              : 'cursor-default'
        }`}
      >
        <div
          className="relative flex max-h-full max-w-full items-center justify-center transition-transform duration-75"
          style={{
            transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})`,
          }}
        >
          {/* Result Canvas */}
          <canvas
            ref={displayCanvasRef}
            className={`max-h-[380px] max-w-full object-contain sm:max-h-[490px] ${
              viewMode === 'original' ? 'hidden' : 'block'
            }`}
          />

          {/* Original Image (shown in original or split overlay) */}
          {viewMode === 'original' && (
            <img
              src={originalUrl}
              alt="Original uploaded image"
              className="max-h-[380px] max-w-full object-contain sm:max-h-[490px]"
              draggable={false}
            />
          )}

          {viewMode === 'split' && (
            <div
              className="pointer-events-none absolute inset-0 overflow-hidden"
              style={{ clipPath: `inset(0 ${100 - splitPos}% 0 0)` }}
            >
              <img
                src={originalUrl}
                alt="Original before comparison"
                className="h-full w-full object-contain"
                draggable={false}
              />
            </div>
          )}

          {viewMode === 'split' && (
            <div
              className="pointer-events-none absolute inset-y-0 w-0.5 bg-white shadow-[0_0_0_1px_rgba(15,23,42,0.3)]"
              style={{ left: `${splitPos}%` }}
            >
              <div className="absolute top-1/2 left-1/2 flex h-8 w-8 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-indigo-600 text-white shadow-md">
                <SplitSquareHorizontal className="h-4 w-4" />
              </div>
            </div>
          )}
        </div>

        {zoom > 1 && brushMode === 'none' && (
          <div className="pointer-events-none absolute bottom-3 left-3 inline-flex items-center gap-1.5 rounded-full bg-slate-900/75 px-3 py-1 text-[11px] font-medium text-white">
            <Move className="h-3 w-3" />
            Drag to pan
          </div>
        )}
      </div>

      {/* Split Slider Control */}
      {viewMode === 'split' && (
        <div className="flex items-center gap-3 border-t border-slate-200 bg-slate-50 px-4 py-2.5 dark:border-slate-800 dark:bg-slate-900/70">
          <span className="text-xs font-medium text-slate-600 dark:text-slate-400">
            Original
          </span>
          <input
            type="range"
            min={0}
            max={100}
            value={splitPos}
            onChange={(e) => setSplitPos(Number(e.target.value))}
            aria-label="Before and after comparison slider"
            className="h-2 flex-1 cursor-pointer accent-violet-600"
          />
          <span className="text-xs font-medium text-slate-600 dark:text-slate-400">
            Removed
          </span>
        </div>
      )}
    </div>
  );
};
