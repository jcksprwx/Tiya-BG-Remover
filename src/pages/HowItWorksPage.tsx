import React from 'react';
import { Link } from 'react-router-dom';
import { AI_MODEL_LIST } from '@/config/models.config';
import { useDocumentMeta } from '@/hooks/useDocumentMeta';

export const HowItWorksPage: React.FC = () => {
  useDocumentMeta({
    title: 'How It Works — Tiya BG Remover',
    description:
      'Learn how Tiya BG Remover runs open-source ONNX AI models locally in your browser using Web Workers, WebGPU, and WebAssembly.',
    canonicalPath: '/how-it-works',
  });

  return (
    <div className="mx-auto max-w-5xl px-4 py-14 sm:px-6 lg:px-8">
      <div className="max-w-3xl">
        <h1 className="font-display text-3xl font-extrabold text-slate-900 sm:text-4xl dark:text-white">
          How Browser-Side AI Background Removal Works
        </h1>
        <p className="mt-3 text-base leading-relaxed text-slate-600 dark:text-slate-300">
          Instead of uploading your private photos to a remote GPU server, Tiya
          BG Remover brings the neural network directly to your browser tab.
        </p>
      </div>

      <div className="mt-10 space-y-5">
        {[
          {
            title: '1. Client-Side Validation & Safe Decoding',
            body: 'Before processing, your browser checks the file extension, MIME type, magic-byte file signature (JPEG/PNG/WebP), and size limit (15 MB default), then decodes the image safely in memory.',
          },
          {
            title: '2. Model-Specific Tensor Preprocessing',
            body: 'A Web Worker resizes an inference copy of your image and normalizes RGB channels to match the exact tensor contract of the selected ONNX model, keeping your original full-resolution pixels untouched.',
          },
          {
            title: '3. WebGPU or WebAssembly Inference',
            body: 'ONNX Runtime Web executes the model inside the background Web Worker so the user interface stays responsive. If WebGPU is unavailable, it automatically uses WebAssembly.',
          },
          {
            title: '4. Full-Resolution Alpha Mask & Canvas Compositing',
            body: 'The predicted foreground mask is activated, bilinearly resized back to your original image dimensions, refined, and combined with your original RGB pixels to produce a true transparent PNG.',
          },
        ].map((step) => (
          <div
            key={step.title}
            className="rounded-3xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-[#121521]"
          >
            <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
              {step.title}
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
              {step.body}
            </p>
          </div>
        ))}
      </div>

      <div className="mt-12">
        <h2 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
          Verified Open-Source Models
        </h2>
        <div className="mt-4 grid gap-4 md:grid-cols-3">
          {AI_MODEL_LIST.map((m) => (
            <div
              key={m.id}
              className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#121521]"
            >
              <div className="flex items-center justify-between gap-2">
                <h3 className="font-display text-sm font-bold text-slate-900 dark:text-white">
                  {m.name}
                </h3>
                <span className="rounded-full bg-indigo-50 px-2.5 py-0.5 text-xs font-semibold text-indigo-700 dark:bg-indigo-950/60 dark:text-cyan-300">
                  {m.license}
                </span>
              </div>
              <p className="mt-2 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                {m.description}
              </p>
              <p className="mt-3 text-xs font-medium text-slate-500 dark:text-slate-400">
                Download size: {m.sizeLabel} · Cached locally
              </p>
            </div>
          ))}
        </div>
      </div>

      <div className="mt-10">
        <Link
          to="/remove-background"
          className="inline-flex items-center gap-2 rounded-2xl bg-indigo-600 px-5 py-3 text-sm font-semibold text-white hover:bg-indigo-700"
        >
          Try It Now
        </Link>
      </div>
    </div>
  );
};
