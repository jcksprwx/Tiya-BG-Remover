import React, { useState } from 'react';
import { CheckCircle2, Mail, Send } from 'lucide-react';
import { APP_CONFIG } from '@/config/app.config';
import { useDocumentMeta } from '@/hooks/useDocumentMeta';

export const ContactPage: React.FC = () => {
  useDocumentMeta({
    title: 'Contact — Tiya BG Remover',
    description: 'Get in touch with the Tiya BG Remover team for support or feedback.',
    canonicalPath: '/contact',
  });

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState('');
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const subject = encodeURIComponent(`Tiya BG Remover Inquiry from ${name}`);
    const body = encodeURIComponent(`Name: ${name}\nEmail: ${email}\n\n${message}`);
    window.location.href = `mailto:${APP_CONFIG.contactEmail}?subject=${subject}&body=${body}`;
    setSubmitted(true);
  };

  return (
    <div className="mx-auto max-w-2xl px-4 py-14 sm:px-6 lg:px-8">
      <h1 className="font-display text-3xl font-extrabold text-slate-900 dark:text-white">
        Contact Us
      </h1>
      <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
        Have feedback, a bug report, or a licensing question? Reach out via email
        at{' '}
        <a
          href={`mailto:${APP_CONFIG.contactEmail}`}
          className="font-semibold text-indigo-600 hover:underline dark:text-cyan-400"
        >
          {APP_CONFIG.contactEmail}
        </a>
        .
      </p>

      {submitted ? (
        <div className="mt-8 rounded-3xl border border-emerald-200 bg-emerald-50 p-6 text-emerald-900 dark:border-emerald-900/60 dark:bg-emerald-950/40 dark:text-emerald-200">
          <div className="flex items-center gap-2 font-semibold">
            <CheckCircle2 className="h-5 w-5 text-emerald-600" />
            Email client opened
          </div>
          <p className="mt-2 text-sm">
            Your message has been prepared in your default mail client. Thank you
            for contacting Tiya BG Remover.
          </p>
        </div>
      ) : (
        <form
          onSubmit={handleSubmit}
          className="mt-8 space-y-4 rounded-3xl border border-slate-200 bg-white p-6 shadow-xs dark:border-slate-800 dark:bg-[#121521]"
        >
          <div>
            <label htmlFor="contact-name" className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
              Your Name
            </label>
            <input
              id="contact-name"
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-violet-500 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-white"
            />
          </div>

          <div>
            <label htmlFor="contact-email" className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
              Email Address
            </label>
            <input
              id="contact-email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-violet-500 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-white"
            />
          </div>

          <div>
            <label htmlFor="contact-message" className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
              Message
            </label>
            <textarea
              id="contact-message"
              rows={4}
              required
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              className="mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-violet-500 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-white"
            />
          </div>

          <button
            type="submit"
            className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-indigo-700 via-violet-600 to-cyan-500 px-5 py-2.5 text-sm font-semibold text-white shadow-sm"
          >
            <Send className="h-4 w-4" />
            Send Message
          </button>

          <p className="flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
            <Mail className="h-3.5 w-3.5" />
            Opens your email app—no server form storage.
          </p>
        </form>
      )}
    </div>
  );
};
