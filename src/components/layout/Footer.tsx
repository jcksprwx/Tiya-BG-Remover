import React from 'react';
import { Link } from 'react-router-dom';
import { ShieldCheck } from 'lucide-react';
import { TiyaLogo } from '@/components/common/TiyaLogo';

export const Footer: React.FC = () => {
  return (
    <footer className="border-t border-slate-200 bg-white dark:border-slate-800/80 dark:bg-[#0B0D14]">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid gap-10 md:grid-cols-4">
          <div className="md:col-span-2">
            <TiyaLogo className="h-9 w-9" />
            <p className="mt-3 max-w-md text-sm leading-relaxed text-slate-600 dark:text-slate-400">
              Remove Backgrounds. Keep What Matters. Tiya BG Remover runs
              open-source AI models directly inside your browser using WebGPU and
              WebAssembly—keeping your images on your device.
            </p>
            <div className="mt-4 inline-flex items-center gap-2 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-medium text-emerald-800 dark:border-emerald-900/60 dark:bg-emerald-950/40 dark:text-emerald-300">
              <ShieldCheck className="h-3.5 w-3.5" />
              100% Client-Side Inference · Zero Photo Uploads
            </div>
          </div>

          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-900 dark:text-white">
              Product
            </h3>
            <ul className="mt-3 space-y-2.5 text-sm text-slate-600 dark:text-slate-400">
              <li>
                <Link to="/remove-background" className="hover:text-indigo-600 dark:hover:text-cyan-400">
                  Background Remover
                </Link>
              </li>
              <li>
                <Link to="/features" className="hover:text-indigo-600 dark:hover:text-cyan-400">
                  Features
                </Link>
              </li>
              <li>
                <Link to="/how-it-works" className="hover:text-indigo-600 dark:hover:text-cyan-400">
                  How It Works
                </Link>
              </li>
              <li>
                <Link to="/about" className="hover:text-indigo-600 dark:hover:text-cyan-400">
                  About
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-900 dark:text-white">
              Legal & Support
            </h3>
            <ul className="mt-3 space-y-2.5 text-sm text-slate-600 dark:text-slate-400">
              <li>
                <Link to="/privacy" className="hover:text-indigo-600 dark:hover:text-cyan-400">
                  Privacy Policy
                </Link>
              </li>
              <li>
                <Link to="/terms" className="hover:text-indigo-600 dark:hover:text-cyan-400">
                  Terms of Service
                </Link>
              </li>
              <li>
                <Link to="/contact" className="hover:text-indigo-600 dark:hover:text-cyan-400">
                  Contact
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-10 flex flex-col items-center justify-between gap-4 border-t border-slate-200 pt-6 text-xs text-slate-500 sm:flex-row dark:border-slate-800 dark:text-slate-400">
          <p>© {new Date().getFullYear()} Tiya BG Remover. Open-source AI powered by U2-Net, MODNet & BiRefNet.</p>
          <p>Static edge hosting · No server-side image storage</p>
        </div>
      </div>
    </footer>
  );
};
