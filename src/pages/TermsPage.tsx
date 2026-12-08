import React from 'react';
import { useDocumentMeta } from '@/hooks/useDocumentMeta';

export const TermsPage: React.FC = () => {
  useDocumentMeta({
    title: 'Terms of Service — Tiya BG Remover',
    description: 'Terms of Service for using Tiya BG Remover.',
    canonicalPath: '/terms',
  });

  return (
    <article className="mx-auto max-w-3xl px-4 py-14 sm:px-6 lg:px-8">
      <h1 className="font-display text-3xl font-extrabold text-slate-900 dark:text-white">
        Terms of Service
      </h1>
      <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
        Last updated: December 2026
      </p>

      <div className="mt-8 space-y-6 text-sm leading-relaxed text-slate-700 dark:text-slate-300">
        <section>
          <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
            1. Service Overview
          </h2>
          <p className="mt-2">
            Tiya BG Remover provides free, browser-side AI background removal
            and image compositing tools. Because all processing executes on your
            device, output speed and memory limits depend on your browser and
            hardware.
          </p>
        </section>

        <section>
          <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
            2. User Content &amp; Rights
          </h2>
          <p className="mt-2">
            You retain all ownership and intellectual property rights to the
            images you process and export. You are responsible for ensuring you
            have the legal right to edit any image you load into the tool.
          </p>
        </section>

        <section>
          <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
            3. Open-Source Model Licenses
          </h2>
          <p className="mt-2">
            Tiya BG Remover uses open-source AI models licensed under Apache-2.0
            (U2-Net Portable, MODNet) and MIT (BiRefNet Lite). Full attribution
            and license notices are included in the repository.
          </p>
        </section>

        <section>
          <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
            4. Disclaimer
          </h2>
          <p className="mt-2">
            The service is provided &ldquo;as is&rdquo; without warranties of
            any kind. Always inspect exported cutouts before commercial print or
            publication.
          </p>
        </section>
      </div>
    </article>
  );
};
