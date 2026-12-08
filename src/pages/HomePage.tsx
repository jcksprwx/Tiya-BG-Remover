import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  ArrowRight,
  Brush,
  CheckCircle2,
  Cpu,
  Download,
  Layers,
  Lock,
  ShieldCheck,
  Sparkles,
  Zap,
} from 'lucide-react';
import { DEFAULT_MODEL_ID, type AIModelId } from '@/config/models.config';
import { useDocumentMeta } from '@/hooks/useDocumentMeta';
import { UploadDropzone } from '@/components/upload/UploadDropzone';

const FAQS = [
  {
    q: 'Are my photos uploaded to any server?',
    a: 'No. All image decoding, AI segmentation, mask editing, and PNG/JPEG/WebP exporting happen locally inside your browser. Only the open-source AI model weights are fetched from Hugging Face CDN and cached locally.',
  },
  {
    q: 'Is Tiya BG Remover really free without registration?',
    a: 'Yes. Version 1 is completely free with no account required, no watermarks, and full-resolution transparent PNG exports.',
  },
  {
    q: 'Which AI model should I choose?',
    a: 'Fast General (U2-Net Portable, 4.4 MB) works well for products, objects, animals, and quick cutouts. Portrait Pro (MODNet, 6.3 MB) is specialized for human portraits. High Quality (BiRefNet Lite, 109 MB) delivers studio-grade edges for complex hair and fine details.',
  },
  {
    q: 'What happens if my device does not support WebGPU?',
    a: 'Tiya BG Remover automatically detects WebGPU availability and falls back seamlessly to multi-threaded WebAssembly (WASM) so it works on ordinary laptops and phones.',
  },
];

export const HomePage: React.FC = () => {
  useDocumentMeta({
    title: 'Tiya BG Remover — Remove Image Backgrounds in Seconds',
    description:
      'A powerful AI background remover that works directly in your browser. Upload your image, remove the background and download a transparent PNG.',
    canonicalPath: '/',
  });

  const navigate = useNavigate();
  const [selectedModel, setSelectedModel] = useState<AIModelId>(DEFAULT_MODEL_ID);
  const [demoSlider, setDemoSlider] = useState(52);

  const handleQuickUpload = (files: File[]) => {
    if (files[0]) {
      navigate('/remove-background', {
        state: { initialFile: files[0], modelId: selectedModel },
      });
    }
  };

  return (
    <div className="overflow-hidden">
      {/* Hero Section */}
      <section className="relative border-b border-slate-200/80 bg-gradient-to-b from-indigo-50/70 via-white to-white py-16 sm:py-24 dark:border-slate-800/80 dark:from-[#121528] dark:via-[#0B0D14] dark:to-[#0B0D14]">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 left-1/2 h-96 w-[48rem] -translate-x-1/2 rounded-full bg-gradient-to-r from-indigo-500/15 via-violet-500/15 to-cyan-400/15 blur-3xl"
        />

        <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <motion.div
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45 }}
            className="mx-auto max-w-3xl text-center"
          >
            <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-indigo-200 bg-white/90 px-3.5 py-1.5 text-xs font-semibold text-indigo-800 shadow-xs dark:border-indigo-900/60 dark:bg-indigo-950/50 dark:text-cyan-300">
              <ShieldCheck className="h-4 w-4 text-emerald-500" />
              Browser-Side AI · WebGPU &amp; WASM · Zero Server Uploads
            </div>

            <h1 className="font-display text-4xl font-extrabold tracking-tight text-slate-900 sm:text-6xl dark:text-white">
              Remove Image Backgrounds in{' '}
              <span className="bg-gradient-to-r from-indigo-700 via-violet-600 to-cyan-500 bg-clip-text text-transparent dark:from-indigo-400 dark:via-violet-400 dark:to-cyan-400">
                Seconds.
              </span>
            </h1>

            <p className="mx-auto mt-5 max-w-2xl text-base leading-relaxed text-slate-600 sm:text-lg dark:text-slate-300">
              A powerful AI background remover that works directly in your
              browser. Upload your image, remove the background and download a
              transparent PNG.
            </p>

            <div className="mt-8 flex flex-wrap items-center justify-center gap-3.5">
              <Link
                to="/remove-background"
                className="inline-flex items-center gap-2 rounded-2xl bg-gradient-to-r from-indigo-700 via-violet-600 to-cyan-500 px-6 py-3.5 text-sm font-semibold text-white shadow-lg shadow-indigo-500/25 transition hover:brightness-110"
              >
                <Sparkles className="h-4 w-4" />
                Remove Background
              </Link>
              <Link
                to="/how-it-works"
                className="inline-flex items-center gap-2 rounded-2xl border border-slate-200 bg-white px-6 py-3.5 text-sm font-semibold text-slate-800 transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:hover:bg-slate-800"
              >
                See How It Works
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </motion.div>

          {/* Interactive Upload Component in Hero */}
          <div className="mx-auto mt-12 max-w-4xl rounded-3xl border border-slate-200/90 bg-white/90 p-5 shadow-xl shadow-slate-900/5 sm:p-7 dark:border-slate-800 dark:bg-[#121521]/90">
            <UploadDropzone
              selectedModel={selectedModel}
              onSelectModel={setSelectedModel}
              onFilesSelected={handleQuickUpload}
              compact
            />
          </div>
        </div>
      </section>

      {/* Interactive Before & After Showcase */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 sm:py-20 lg:px-8">
        <div className="grid items-center gap-10 lg:grid-cols-2">
          <div className="space-y-4">
            <span className="text-xs font-bold uppercase tracking-wider text-violet-600 dark:text-cyan-400">
              Precision Alpha Cutouts
            </span>
            <h2 className="font-display text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white">
              True Transparency, Not a White Background
            </h2>
            <p className="text-base leading-relaxed text-slate-600 dark:text-slate-300">
              Tiya BG Remover extracts a full 8-bit alpha channel at your
              original image resolution. Inspect edges against a checkerboard,
              touch up details with the Restore and Erase brushes, or drop in a
              studio gradient before exporting.
            </p>
            <ul className="space-y-2.5 pt-2 text-sm text-slate-700 dark:text-slate-300">
              {[
                'Full-resolution transparent PNG, JPEG, and WebP exports',
                'Restore & Erase brushes modify the real alpha mask',
                'Batch queue with pause/resume and one-click ZIP download',
              ].map((point) => (
                <li key={point} className="flex items-center gap-2.5">
                  <CheckCircle2 className="h-4.5 w-4.5 shrink-0 text-emerald-500" />
                  <span>{point}</span>
                </li>
              ))}
            </ul>
          </div>

          {/* Interactive SVG Demo Card */}
          <div className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-[#121521]">
            <div className="relative h-72 w-full sm:h-80">
              {/* After layer (checkerboard + isolated subject) */}
              <div className="checkerboard-bg absolute inset-0 flex items-center justify-center">
                <svg viewBox="0 0 320 220" className="h-56 w-72 drop-shadow-xl" aria-label="Isolated subject cutout preview">
                  <defs>
                    <linearGradient id="shoeGrad" x1="0" y1="0" x2="1" y2="1">
                      <stop offset="0%" stopColor="#4F46E5" />
                      <stop offset="100%" stopColor="#06B6D4" />
                    </linearGradient>
                  </defs>
                  <path
                    d="M52 145 C65 110, 105 95, 138 78 L168 102 C195 116, 236 118, 264 134 C276 141, 276 160, 258 164 L66 164 C50 164, 46 156, 52 145 Z"
                    fill="url(#shoeGrad)"
                  />
                  <path
                    d="M58 158 L266 158 C272 158, 272 170, 260 172 L64 172 C52 172, 50 162, 58 158 Z"
                    fill="#FFFFFF"
                  />
                  <circle cx="152" cy="112" r="14" fill="#FFFFFF" fillOpacity="0.25" />
                </svg>
              </div>

              {/* Before layer (studio busy background + same subject) */}
              <div
                className="absolute inset-0 flex items-center justify-center bg-gradient-to-br from-amber-200 via-rose-200 to-indigo-200 dark:from-slate-800 dark:via-indigo-950 dark:to-slate-900"
                style={{ clipPath: `inset(0 ${100 - demoSlider}% 0 0)` }}
              >
                <svg viewBox="0 0 320 220" className="h-56 w-72" aria-hidden="true">
                  <circle cx="65" cy="55" r="32" fill="#F59E0B" fillOpacity="0.35" />
                  <rect x="200" y="34" width="76" height="54" rx="12" fill="#EC4899" fillOpacity="0.25" />
                  <path
                    d="M52 145 C65 110, 105 95, 138 78 L168 102 C195 116, 236 118, 264 134 C276 141, 276 160, 258 164 L66 164 C50 164, 46 156, 52 145 Z"
                    fill="#4F46E5"
                  />
                  <path
                    d="M58 158 L266 158 C272 158, 272 170, 260 172 L64 172 C52 172, 50 162, 58 158 Z"
                    fill="#FFFFFF"
                  />
                </svg>
              </div>

              <div
                className="pointer-events-none absolute inset-y-0 w-0.5 bg-white shadow"
                style={{ left: `${demoSlider}%` }}
              />
            </div>

            <div className="flex items-center gap-3 border-t border-slate-200 bg-slate-50 px-4 py-3 dark:border-slate-800 dark:bg-slate-900/80">
              <span className="text-xs font-medium text-slate-600 dark:text-slate-400">
                Original
              </span>
              <input
                type="range"
                min={5}
                max={95}
                value={demoSlider}
                onChange={(e) => setDemoSlider(Number(e.target.value))}
                aria-label="Interactive demonstration slider"
                className="h-2 flex-1 cursor-pointer accent-violet-600"
              />
              <span className="text-xs font-medium text-slate-600 dark:text-slate-400">
                Transparent
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section className="border-y border-slate-200/80 bg-slate-50/70 py-16 sm:py-20 dark:border-slate-800/80 dark:bg-[#0F121D]">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-2xl text-center">
            <h2 className="font-display text-3xl font-extrabold text-slate-900 dark:text-white">
              How It Works
            </h2>
            <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
              Three steps—all running inside your browser&apos;s Web Worker.
            </p>
          </div>

          <div className="mt-10 grid gap-6 md:grid-cols-3">
            {[
              {
                step: '01',
                title: 'Drop or Paste Your Image',
                desc: 'Select JPG, PNG, or WebP files up to 15 MB. Your file is validated locally using magic-byte signature checks.',
                icon: Zap,
              },
              {
                step: '02',
                title: 'Local AI Segmentation',
                desc: 'ONNX Runtime Web executes open-source models via WebGPU or WebAssembly to extract a clean foreground alpha mask.',
                icon: Cpu,
              },
              {
                step: '03',
                title: 'Refine & Export',
                desc: 'Use the Restore/Erase brushes, add a custom background or shadow, and download a transparent PNG.',
                icon: Download,
              },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.step}
                  className="rounded-3xl border border-slate-200 bg-white p-6 shadow-xs dark:border-slate-800 dark:bg-[#121521]"
                >
                  <div className="flex items-center justify-between">
                    <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-700 dark:bg-indigo-950/60 dark:text-cyan-300">
                      <Icon className="h-5 w-5" />
                    </div>
                    <span className="font-display text-2xl font-extrabold text-slate-200 dark:text-slate-800">
                      {item.step}
                    </span>
                  </div>
                  <h3 className="mt-4 font-display text-lg font-bold text-slate-900 dark:text-white">
                    {item.title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
                    {item.desc}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Key Features */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 sm:py-20 lg:px-8">
        <div className="mx-auto max-w-2xl text-center">
          <h2 className="font-display text-3xl font-extrabold text-slate-900 dark:text-white">
            Built for Speed, Precision &amp; Privacy
          </h2>
        </div>

        <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {[
            {
              title: 'Privacy-First Architecture',
              desc: 'Your photos never leave your device. Model weights are downloaded from Hugging Face CDN and cached in your browser.',
              icon: Lock,
            },
            {
              title: '3 Open-Source AI Models',
              desc: 'Choose Fast General (U2-Net Portable, Apache-2.0), Portrait Pro (MODNet, Apache-2.0), or High Quality (BiRefNet Lite, MIT).',
              icon: Sparkles,
            },
            {
              title: 'Interactive Mask Brush',
              desc: 'Restore missed details or erase stray background pixels directly on the alpha mask with full Undo/Redo history.',
              icon: Brush,
            },
            {
              title: 'Studio Background Editor',
              desc: 'Replace backgrounds with solid colors, gradients, or blurred custom photos, plus subject scaling and drop shadows.',
              icon: Layers,
            },
            {
              title: 'Batch Processing + ZIP',
              desc: 'Queue multiple images, pause or cancel anytime, and download all completed cutouts in a single ZIP archive.',
              icon: Download,
            },
            {
              title: 'WebGPU + WASM Fallback',
              desc: 'Hardware-accelerated inference on supported GPUs with automatic WebAssembly fallback on any modern browser.',
              icon: Cpu,
            },
          ].map((feat) => {
            const Icon = feat.icon;
            return (
              <div
                key={feat.title}
                className="rounded-3xl border border-slate-200 bg-white p-6 transition hover:border-indigo-300 dark:border-slate-800 dark:bg-[#121521] dark:hover:border-violet-700"
              >
                <Icon className="h-6 w-6 text-violet-600 dark:text-cyan-400" />
                <h3 className="mt-4 font-display text-base font-bold text-slate-900 dark:text-white">
                  {feat.title}
                </h3>
                <p className="mt-1.5 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
                  {feat.desc}
                </p>
              </div>
            );
          })}
        </div>
      </section>

      {/* FAQ Section */}
      <section className="border-t border-slate-200/80 bg-slate-50/70 py-16 sm:py-20 dark:border-slate-800/80 dark:bg-[#0F121D]">
        <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
          <h2 className="text-center font-display text-3xl font-extrabold text-slate-900 dark:text-white">
            Frequently Asked Questions
          </h2>
          <div className="mt-8 space-y-4">
            {FAQS.map((faq) => (
              <div
                key={faq.q}
                className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#121521]"
              >
                <h3 className="font-display text-base font-bold text-slate-900 dark:text-white">
                  {faq.q}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
                  {faq.a}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Final CTA */}
      <section className="mx-auto max-w-5xl px-4 py-16 text-center sm:px-6 lg:px-8">
        <div className="rounded-3xl bg-gradient-to-r from-indigo-800 via-violet-700 to-cyan-600 px-6 py-12 text-white shadow-xl">
          <h2 className="font-display text-3xl font-extrabold sm:text-4xl">
            Ready to Remove Your First Background?
          </h2>
          <p className="mx-auto mt-3 max-w-xl text-sm text-indigo-100 sm:text-base">
            No sign-up, no watermarks, and no server uploads. Start editing in
            your browser right now.
          </p>
          <div className="mt-7">
            <Link
              to="/remove-background"
              className="inline-flex items-center gap-2 rounded-2xl bg-white px-6 py-3.5 text-sm font-bold text-indigo-900 shadow-md transition hover:bg-slate-100"
            >
              <Sparkles className="h-4 w-4 text-violet-600" />
              Open Background Remover
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
};
