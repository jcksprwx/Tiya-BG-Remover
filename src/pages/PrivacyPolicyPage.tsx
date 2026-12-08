import React from 'react';
import { useDocumentMeta } from '@/hooks/useDocumentMeta';

export const PrivacyPolicyPage: React.FC = () => {
  useDocumentMeta({
    title: 'Privacy Policy — Tiya BG Remover',
    description:
      'Privacy Policy for Tiya BG Remover. Learn how local browser-side image processing and third-party model weight downloads work.',
    canonicalPath: '/privacy',
  });

  return (
    <article className="mx-auto max-w-3xl px-4 py-14 sm:px-6 lg:px-8">
      <h1 className="font-display text-3xl font-extrabold text-slate-900 dark:text-white">
        Privacy Policy
      </h1>
      <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
        Last updated: December 2026
      </p>

      <div className="mt-8 space-y-6 text-sm leading-relaxed text-slate-700 dark:text-slate-300">
        <section>
          <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
            1. Local Image Processing
          </h2>
          <p className="mt-2">
            Tiya BG Remover processes your images locally inside your web
            browser using WebGPU and WebAssembly. Your uploaded photos are never
            transmitted to our servers, never stored in any database, and never
            collected for AI training.
          </p>
        </section>

        <section>
          <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
            2. AI Model &amp; Runtime Downloads
          </h2>
          <p className="mt-2">
            When you run background removal for the first time, your browser
            downloads the selected open-source ONNX model weights from Hugging
            Face&apos;s CDN and the ONNX Runtime WebAssembly binaries from
            jsDelivr CDN, then caches them in your browser. Your photos are
            never included in those requests.
          </p>
        </section>

        <section>
          <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
            3. Temporary Browser Memory
          </h2>
          <p className="mt-2">
            Decoded images, alpha masks, and preview object URLs remain in
            browser memory only while you work and are released when you reset
            the workspace, remove batch items, or close the tab.
          </p>
        </section>

        <section>
          <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
            4. Local Preferences
          </h2>
          <p className="mt-2">
            We store only your selected light/dark theme preference in{' '}
            <code>localStorage</code>. Version 1 does not use tracking cookies,
            advertising scripts, or user accounts.
          </p>
        </section>
      </div>
    </article>
  );
};
