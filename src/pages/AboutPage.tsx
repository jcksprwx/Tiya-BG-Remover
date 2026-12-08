import React from 'react';
import { Link } from 'react-router-dom';
import { ShieldCheck, Sparkles } from 'lucide-react';
import { useDocumentMeta } from '@/hooks/useDocumentMeta';

export const AboutPage: React.FC = () => {
  useDocumentMeta({
    title: 'About — Tiya BG Remover',
    description:
      'About Tiya BG Remover: a privacy-first, open-source AI background removal tool built for speed and transparency.',
    canonicalPath: '/about',
  });

  return (
    <div className="mx-auto max-w-4xl px-4 py-14 sm:px-6 lg:px-8">
      <h1 className="font-display text-3xl font-extrabold text-slate-900 sm:text-4xl dark:text-white">
        About Tiya BG Remover
      </h1>
      <p className="mt-4 text-base leading-relaxed text-slate-600 dark:text-slate-300">
        Tiya BG Remover was created with a simple goal: make studio-grade AI
        background removal fast, accessible, and genuinely private.
      </p>

      <div className="mt-8 grid gap-6 sm:grid-cols-2">
        <div className="rounded-3xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-[#121521]">
          <ShieldCheck className="h-6 w-6 text-emerald-500" />
          <h2 className="mt-3 font-display text-lg font-bold text-slate-900 dark:text-white">
            Zero-Upload Architecture
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
            Traditional background removers require uploading your personal or
            commercial photos to third-party servers. By running ONNX models
            directly in your browser, your images stay on your device.
          </p>
        </div>

        <div className="rounded-3xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-[#121521]">
          <Sparkles className="h-6 w-6 text-violet-500" />
          <h2 className="mt-3 font-display text-lg font-bold text-slate-900 dark:text-white">
            Open-Source &amp; Transparent
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
            Every model we offer—U2-Net Portable, MODNet, and BiRefNet Lite—is
            open-source with verified Apache-2.0 or MIT licenses and pinned
            revisions.
          </p>
        </div>
      </div>

      <div className="mt-10">
        <Link
          to="/remove-background"
          className="inline-flex items-center gap-2 rounded-2xl bg-indigo-600 px-5 py-3 text-sm font-semibold text-white hover:bg-indigo-700"
        >
          Open Background Remover
        </Link>
      </div>
    </div>
  );
};
