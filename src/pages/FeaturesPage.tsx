import React from 'react';
import { Link } from 'react-router-dom';
import {
  Brush,
  Cpu,
  Download,
  Layers,
  Lock,
  Sliders,
  Sparkles,
  Zap,
} from 'lucide-react';
import { useDocumentMeta } from '@/hooks/useDocumentMeta';

const FEATURE_CARDS = [
  {
    icon: Sparkles,
    title: 'Multi-Model AI Engine',
    desc: 'Choose between Fast General (U2-Net Portable, 4.4 MB), Portrait Pro (MODNet, 6.3 MB), and High Quality (BiRefNet Lite, 109 MB).',
  },
  {
    icon: Cpu,
    title: 'WebGPU & WASM Acceleration',
    desc: 'Automatically leverages WebGPU when supported by your browser and GPU, with seamless multi-threaded WebAssembly fallback.',
  },
  {
    icon: Lock,
    title: 'Local Browser Privacy',
    desc: 'Your photos are decoded and segmented in your browser memory. Only open-source model weights are downloaded from Hugging Face CDN.',
  },
  {
    icon: Brush,
    title: 'Restore & Erase Mask Brushes',
    desc: 'Paint directly onto the 8-bit alpha mask with adjustable brush sizes and full Undo/Redo history.',
  },
  {
    icon: Sliders,
    title: 'Edge Refinement & Shadows',
    desc: 'Fine-tune feathering, edge smoothing, crispness, subject scale/offset, and realistic drop shadows.',
  },
  {
    icon: Layers,
    title: 'Batch Queue & ZIP Export',
    desc: 'Process multiple images in a managed queue with pause, resume, cancel, and one-click ZIP archive download.',
  },
  {
    icon: Download,
    title: 'Flexible Export Formats',
    desc: 'Download true transparent PNGs, composited PNGs, JPEGs, or WebP images at full original resolution.',
  },
  {
    icon: Zap,
    title: 'Model Caching',
    desc: 'Downloaded ONNX models are stored in the browser Cache API so repeat sessions start without re-downloading.',
  },
];

export const FeaturesPage: React.FC = () => {
  useDocumentMeta({
    title: 'Features — Tiya BG Remover',
    description:
      'Explore browser-side AI background removal, mask brushes, batch processing, WebGPU acceleration, and transparent PNG exports.',
    canonicalPath: '/features',
  });

  return (
    <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-2xl text-center">
        <h1 className="font-display text-3xl font-extrabold text-slate-900 sm:text-4xl dark:text-white">
          Everything You Need for Clean Cutouts
        </h1>
        <p className="mt-3 text-base text-slate-600 dark:text-slate-300">
          Built with modern web standards—Web Workers, Canvas 2D, WebGPU, and
          ONNX Runtime Web—without server-side uploads.
        </p>
      </div>

      <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
        {FEATURE_CARDS.map((card) => {
          const Icon = card.icon;
          return (
            <div
              key={card.title}
              className="rounded-3xl border border-slate-200 bg-white p-6 shadow-xs dark:border-slate-800 dark:bg-[#121521]"
            >
              <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-700 dark:bg-indigo-950/60 dark:text-cyan-300">
                <Icon className="h-5 w-5" />
              </div>
              <h2 className="mt-4 font-display text-base font-bold text-slate-900 dark:text-white">
                {card.title}
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
                {card.desc}
              </p>
            </div>
          );
        })}
      </div>

      <div className="mt-12 text-center">
        <Link
          to="/remove-background"
          className="inline-flex items-center gap-2 rounded-2xl bg-gradient-to-r from-indigo-700 via-violet-600 to-cyan-500 px-6 py-3.5 text-sm font-semibold text-white shadow-md"
        >
          <Sparkles className="h-4 w-4" />
          Launch Background Remover
        </Link>
      </div>
    </div>
  );
};
