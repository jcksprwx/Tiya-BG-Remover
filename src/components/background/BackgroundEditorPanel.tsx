import React, { useRef, useState } from 'react';
import {
  Brush,
  Download,
  Eraser,
  Image as ImageIcon,
  Palette,
  Redo2,
  RotateCcw,
  Sliders,
  Sparkles,
  Undo2,
} from 'lucide-react';
import type { BrushMode, EditorSettings } from '@/types';

interface BackgroundEditorPanelProps {
  settings: EditorSettings;
  onChangeSettings: (next: EditorSettings) => void;
  brushMode: BrushMode;
  onChangeBrushMode: (mode: BrushMode) => void;
  brushSize: number;
  onChangeBrushSize: (size: number) => void;
  canUndo: boolean;
  canRedo: boolean;
  onUndo: () => void;
  onRedo: () => void;
  onResetAll: () => void;
  onExport: (format: 'png' | 'jpeg' | 'webp', forceTransparent?: boolean) => void;
  isExporting: boolean;
}

const SOLID_PRESETS = [
  { label: 'White', value: '#FFFFFF' },
  { label: 'Black', value: '#0F172A' },
  { label: 'Neutral Gray', value: '#94A3B8' },
  { label: 'Soft Indigo', value: '#E0E7FF' },
  { label: 'Mint', value: '#D1FAE5' },
  { label: 'Warm Sand', value: '#FEF3C7' },
];

const GRADIENT_PRESETS: { label: string; stops: [string, string]; angle: number }[] = [
  { label: 'Tiya Aura', stops: ['#312E81', '#06B6D4'], angle: 135 },
  { label: 'Electric Dusk', stops: ['#4F46E5', '#EC4899'], angle: 120 },
  { label: 'Studio Slate', stops: ['#1E293B', '#475569'], angle: 180 },
  { label: 'Ocean Mist', stops: ['#0EA5E9', '#10B981'], angle: 135 },
  { label: 'Sunset Glow', stops: ['#F59E0B', '#EF4444'], angle: 135 },
];

export const BackgroundEditorPanel: React.FC<BackgroundEditorPanelProps> = ({
  settings,
  onChangeSettings,
  brushMode,
  onChangeBrushMode,
  brushSize,
  onChangeBrushSize,
  canUndo,
  canRedo,
  onUndo,
  onRedo,
  onResetAll,
  onExport,
  isExporting,
}) => {
  const [activeTab, setActiveTab] = useState<'background' | 'refine' | 'adjust'>('background');
  const bgUploadRef = useRef<HTMLInputElement>(null);

  const update = (patch: Partial<EditorSettings>) => {
    onChangeSettings({ ...settings, ...patch });
  };

  const handleCustomBgUpload = (file: File | undefined) => {
    if (!file) return;
    if (settings.customBgUrl && settings.customBgUrl.startsWith('blob:')) {
      URL.revokeObjectURL(settings.customBgUrl);
    }
    const url = URL.createObjectURL(file);
    update({ backgroundMode: 'image', customBgUrl: url });
  };

  return (
    <aside className="flex flex-col gap-4 rounded-3xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-[#121521]">
      {/* History + Reset bar */}
      <div className="flex items-center justify-between gap-2 border-b border-slate-200 pb-3 dark:border-slate-800">
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={onUndo}
            disabled={!canUndo}
            aria-label="Undo"
            className="inline-flex items-center gap-1 rounded-xl border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-slate-100 disabled:opacity-40 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
          >
            <Undo2 className="h-3.5 w-3.5" />
            Undo
          </button>
          <button
            type="button"
            onClick={onRedo}
            disabled={!canRedo}
            aria-label="Redo"
            className="inline-flex items-center gap-1 rounded-xl border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-slate-100 disabled:opacity-40 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
          >
            <Redo2 className="h-3.5 w-3.5" />
            Redo
          </button>
        </div>

        <button
          type="button"
          onClick={onResetAll}
          className="inline-flex items-center gap-1 rounded-xl px-2.5 py-1.5 text-xs font-medium text-slate-600 transition hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          Reset
        </button>
      </div>

      {/* Tabs */}
      <div className="grid grid-cols-3 rounded-2xl bg-slate-100 p-1 dark:bg-slate-900">
        {(
          [
            { id: 'background', label: 'Background', icon: Palette },
            { id: 'refine', label: 'Brush & Edge', icon: Brush },
            { id: 'adjust', label: 'Transform', icon: Sliders },
          ] as const
        ).map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`inline-flex items-center justify-center gap-1.5 rounded-xl px-2 py-2 text-xs font-semibold transition ${
                active
                  ? 'bg-white text-indigo-700 shadow-xs dark:bg-slate-800 dark:text-cyan-300'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* Tab Content */}
      {activeTab === 'background' && (
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-2">
            {(
              [
                { id: 'transparent', label: 'Transparent' },
                { id: 'solid', label: 'Solid Color' },
                { id: 'gradient', label: 'Gradient' },
                { id: 'image', label: 'Custom Image' },
              ] as const
            ).map((mode) => (
              <button
                key={mode.id}
                type="button"
                onClick={() => update({ backgroundMode: mode.id })}
                className={`rounded-xl border px-3 py-2 text-xs font-semibold transition ${
                  settings.backgroundMode === mode.id
                    ? 'border-violet-500 bg-indigo-50 text-indigo-700 dark:border-violet-400 dark:bg-indigo-950/50 dark:text-cyan-300'
                    : 'border-slate-200 text-slate-700 hover:bg-slate-50 dark:border-slate-800 dark:text-slate-300 dark:hover:bg-slate-800/60'
                }`}
              >
                {mode.label}
              </button>
            ))}
          </div>

          {settings.backgroundMode === 'solid' && (
            <div className="space-y-2.5">
              <div className="flex flex-wrap gap-2">
                {SOLID_PRESETS.map((preset) => (
                  <button
                    key={preset.value}
                    type="button"
                    onClick={() => update({ solidColor: preset.value })}
                    title={preset.label}
                    aria-label={`Set background color ${preset.label}`}
                    className={`h-8 w-8 rounded-full border transition ${
                      settings.solidColor.toLowerCase() === preset.value.toLowerCase()
                        ? 'ring-2 ring-violet-500 ring-offset-2 dark:ring-offset-slate-900'
                        : 'border-slate-300 dark:border-slate-700'
                    }`}
                    style={{ backgroundColor: preset.value }}
                  />
                ))}
                <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-slate-200 px-2.5 py-1 text-xs font-medium text-slate-700 dark:border-slate-700 dark:text-slate-300">
                  <span>Custom</span>
                  <input
                    type="color"
                    value={settings.solidColor}
                    onChange={(e) => update({ solidColor: e.target.value })}
                    className="h-5 w-5 cursor-pointer border-0 bg-transparent p-0"
                    aria-label="Custom solid background color"
                  />
                </label>
              </div>
            </div>
          )}

          {settings.backgroundMode === 'gradient' && (
            <div className="space-y-3">
              <div className="flex flex-wrap gap-2">
                {GRADIENT_PRESETS.map((g) => (
                  <button
                    key={g.label}
                    type="button"
                    onClick={() =>
                      update({
                        gradientStops: g.stops,
                        gradientAngle: g.angle,
                      })
                    }
                    title={g.label}
                    aria-label={`Gradient ${g.label}`}
                    className="h-9 w-9 rounded-xl border border-slate-200 shadow-xs transition hover:scale-105 dark:border-slate-700"
                    style={{
                      background: `linear-gradient(${g.angle}deg, ${g.stops[0]}, ${g.stops[1]})`,
                    }}
                  />
                ))}
              </div>
              <div className="grid grid-cols-2 gap-2">
                <label className="flex items-center justify-between rounded-xl border border-slate-200 px-3 py-1.5 text-xs dark:border-slate-800">
                  <span>Start</span>
                  <input
                    type="color"
                    value={settings.gradientStops[0]}
                    onChange={(e) =>
                      update({
                        gradientStops: [e.target.value, settings.gradientStops[1]],
                      })
                    }
                  />
                </label>
                <label className="flex items-center justify-between rounded-xl border border-slate-200 px-3 py-1.5 text-xs dark:border-slate-800">
                  <span>End</span>
                  <input
                    type="color"
                    value={settings.gradientStops[1]}
                    onChange={(e) =>
                      update({
                        gradientStops: [settings.gradientStops[0], e.target.value],
                      })
                    }
                  />
                </label>
              </div>
            </div>
          )}

          {settings.backgroundMode === 'image' && (
            <div className="space-y-3">
              <input
                ref={bgUploadRef}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                className="sr-only"
                onChange={(e) => {
                  handleCustomBgUpload(e.target.files?.[0]);
                  e.target.value = '';
                }}
              />
              <button
                type="button"
                onClick={() => bgUploadRef.current?.click()}
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-dashed border-slate-300 px-4 py-3 text-xs font-semibold text-slate-700 transition hover:border-violet-500 dark:border-slate-700 dark:text-slate-200"
              >
                <ImageIcon className="h-4 w-4" />
                {settings.customBgUrl ? 'Change Background Image' : 'Upload Background Image'}
              </button>

              {settings.customBgUrl && (
                <label className="block space-y-1">
                  <div className="flex justify-between text-xs text-slate-600 dark:text-slate-400">
                    <span>Background Blur</span>
                    <span>{settings.backgroundBlur} px</span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={24}
                    value={settings.backgroundBlur}
                    onChange={(e) => update({ backgroundBlur: Number(e.target.value) })}
                    className="w-full accent-violet-600"
                  />
                </label>
              )}
            </div>
          )}
        </div>
      )}

      {activeTab === 'refine' && (
        <div className="space-y-4">
          <div className="space-y-2">
            <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
              Mask Touch-Up Brush
            </span>
            <div className="grid grid-cols-3 gap-2">
              <button
                type="button"
                onClick={() => onChangeBrushMode('none')}
                className={`rounded-xl border px-2.5 py-2 text-xs font-semibold transition ${
                  brushMode === 'none'
                    ? 'border-violet-500 bg-indigo-50 text-indigo-700 dark:bg-indigo-950/50 dark:text-cyan-300'
                    : 'border-slate-200 text-slate-600 dark:border-slate-800 dark:text-slate-300'
                }`}
              >
                Pan / View
              </button>
              <button
                type="button"
                onClick={() => onChangeBrushMode('restore')}
                className={`inline-flex items-center justify-center gap-1 rounded-xl border px-2.5 py-2 text-xs font-semibold transition ${
                  brushMode === 'restore'
                    ? 'border-emerald-500 bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300'
                    : 'border-slate-200 text-slate-600 dark:border-slate-800 dark:text-slate-300'
                }`}
              >
                <Brush className="h-3.5 w-3.5" />
                Restore
              </button>
              <button
                type="button"
                onClick={() => onChangeBrushMode('erase')}
                className={`inline-flex items-center justify-center gap-1 rounded-xl border px-2.5 py-2 text-xs font-semibold transition ${
                  brushMode === 'erase'
                    ? 'border-rose-500 bg-rose-50 text-rose-700 dark:bg-rose-950/50 dark:text-rose-300'
                    : 'border-slate-200 text-slate-600 dark:border-slate-800 dark:text-slate-300'
                }`}
              >
                <Eraser className="h-3.5 w-3.5" />
                Erase
              </button>
            </div>
          </div>

          {brushMode !== 'none' && (
            <label className="block space-y-1">
              <div className="flex justify-between text-xs text-slate-600 dark:text-slate-400">
                <span>Brush Size</span>
                <span>{brushSize} px</span>
              </div>
              <input
                type="range"
                min={5}
                max={120}
                value={brushSize}
                onChange={(e) => onChangeBrushSize(Number(e.target.value))}
                className="w-full accent-violet-600"
              />
            </label>
          )}

          <div className="space-y-3 border-t border-slate-200 pt-3 dark:border-slate-800">
            <label className="block space-y-1">
              <div className="flex justify-between text-xs text-slate-600 dark:text-slate-400">
                <span>Feather Edges</span>
                <span>{settings.featherRadius} px</span>
              </div>
              <input
                type="range"
                min={0}
                max={8}
                step={1}
                value={settings.featherRadius}
                onChange={(e) => update({ featherRadius: Number(e.target.value) })}
                className="w-full accent-violet-600"
              />
            </label>

            <label className="block space-y-1">
              <div className="flex justify-between text-xs text-slate-600 dark:text-slate-400">
                <span>Smooth Edges</span>
                <span>{settings.smoothEdges}</span>
              </div>
              <input
                type="range"
                min={0}
                max={8}
                step={1}
                value={settings.smoothEdges}
                onChange={(e) => update({ smoothEdges: Number(e.target.value) })}
                className="w-full accent-violet-600"
              />
            </label>

            <label className="block space-y-1">
              <div className="flex justify-between text-xs text-slate-600 dark:text-slate-400">
                <span>Edge Crispness</span>
                <span>{settings.edgeContrast}%</span>
              </div>
              <input
                type="range"
                min={0}
                max={100}
                step={5}
                value={settings.edgeContrast}
                onChange={(e) => update({ edgeContrast: Number(e.target.value) })}
                className="w-full accent-violet-600"
              />
            </label>
          </div>
        </div>
      )}

      {activeTab === 'adjust' && (
        <div className="space-y-3">
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => update({ fitMode: 'contain' })}
              className={`rounded-xl border py-1.5 text-xs font-semibold ${
                settings.fitMode === 'contain'
                  ? 'border-violet-500 bg-indigo-50 text-indigo-700 dark:bg-indigo-950/50 dark:text-cyan-300'
                  : 'border-slate-200 text-slate-600 dark:border-slate-800 dark:text-slate-300'
              }`}
            >
              Fit Subject
            </button>
            <button
              type="button"
              onClick={() => update({ fitMode: 'cover' })}
              className={`rounded-xl border py-1.5 text-xs font-semibold ${
                settings.fitMode === 'cover'
                  ? 'border-violet-500 bg-indigo-50 text-indigo-700 dark:bg-indigo-950/50 dark:text-cyan-300'
                  : 'border-slate-200 text-slate-600 dark:border-slate-800 dark:text-slate-300'
              }`}
            >
              Fill Frame
            </button>
          </div>

          <label className="block space-y-1">
            <div className="flex justify-between text-xs text-slate-600 dark:text-slate-400">
              <span>Subject Scale</span>
              <span>{Math.round(settings.subjectScale * 100)}%</span>
            </div>
            <input
              type="range"
              min={0.4}
              max={1.8}
              step={0.05}
              value={settings.subjectScale}
              onChange={(e) => update({ subjectScale: Number(e.target.value) })}
              className="w-full accent-violet-600"
            />
          </label>

          <label className="block space-y-1">
            <div className="flex justify-between text-xs text-slate-600 dark:text-slate-400">
              <span>Horizontal Offset</span>
              <span>{settings.subjectOffsetX}%</span>
            </div>
            <input
              type="range"
              min={-40}
              max={40}
              value={settings.subjectOffsetX}
              onChange={(e) => update({ subjectOffsetX: Number(e.target.value) })}
              className="w-full accent-violet-600"
            />
          </label>

          <label className="block space-y-1">
            <div className="flex justify-between text-xs text-slate-600 dark:text-slate-400">
              <span>Vertical Offset</span>
              <span>{settings.subjectOffsetY}%</span>
            </div>
            <input
              type="range"
              min={-40}
              max={40}
              value={settings.subjectOffsetY}
              onChange={(e) => update({ subjectOffsetY: Number(e.target.value) })}
              className="w-full accent-violet-600"
            />
          </label>

          <div className="border-t border-slate-200 pt-3 dark:border-slate-800">
            <label className="flex cursor-pointer items-center justify-between text-xs font-semibold text-slate-700 dark:text-slate-300">
              <span className="inline-flex items-center gap-1.5">
                <Sparkles className="h-3.5 w-3.5 text-violet-500" />
                Subject Drop Shadow
              </span>
              <input
                type="checkbox"
                checked={settings.subjectShadow.enabled}
                onChange={(e) =>
                  update({
                    subjectShadow: {
                      ...settings.subjectShadow,
                      enabled: e.target.checked,
                    },
                  })
                }
                className="h-4 w-4 accent-violet-600"
              />
            </label>

            {settings.subjectShadow.enabled && (
              <div className="mt-2.5 space-y-2">
                <label className="block space-y-1">
                  <div className="flex justify-between text-xs text-slate-500">
                    <span>Shadow Blur</span>
                    <span>{settings.subjectShadow.blur}px</span>
                  </div>
                  <input
                    type="range"
                    min={4}
                    max={60}
                    value={settings.subjectShadow.blur}
                    onChange={(e) =>
                      update({
                        subjectShadow: {
                          ...settings.subjectShadow,
                          blur: Number(e.target.value),
                        },
                      })
                    }
                    className="w-full accent-violet-600"
                  />
                </label>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Export Actions */}
      <div className="mt-auto space-y-2 border-t border-slate-200 pt-4 dark:border-slate-800">
        <button
          type="button"
          disabled={isExporting}
          onClick={() => onExport('png', false)}
          className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-indigo-700 via-violet-600 to-cyan-500 px-4 py-3 text-sm font-semibold text-white shadow-md shadow-indigo-500/20 transition hover:brightness-110 disabled:opacity-60"
        >
          <Download className="h-4 w-4" />
          {settings.backgroundMode === 'transparent'
            ? 'Download Transparent PNG'
            : 'Download PNG (With Background)'}
        </button>

        <div className="grid grid-cols-3 gap-2">
          <button
            type="button"
            disabled={isExporting}
            onClick={() => onExport('png', true)}
            className="rounded-xl border border-slate-200 px-2 py-2 text-[11px] font-semibold text-slate-700 transition hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
          >
            Cutout PNG
          </button>
          <button
            type="button"
            disabled={isExporting}
            onClick={() => onExport('jpeg')}
            className="rounded-xl border border-slate-200 px-2 py-2 text-[11px] font-semibold text-slate-700 transition hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
          >
            Export JPG
          </button>
          <button
            type="button"
            disabled={isExporting}
            onClick={() => onExport('webp')}
            className="rounded-xl border border-slate-200 px-2 py-2 text-[11px] font-semibold text-slate-700 transition hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
          >
            Export WebP
          </button>
        </div>
      </div>
    </aside>
  );
};
