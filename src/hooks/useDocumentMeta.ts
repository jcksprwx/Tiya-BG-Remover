import { useEffect } from 'react';
import { APP_CONFIG } from '@/config/app.config';

interface DocumentMetaOptions {
  title: string;
  description: string;
  canonicalPath?: string;
}

export function useDocumentMeta({
  title,
  description,
  canonicalPath,
}: DocumentMetaOptions): void {
  useEffect(() => {
    document.title = title;

    const metaDesc = document.querySelector('meta[name="description"]');
    if (metaDesc) {
      metaDesc.setAttribute('content', description);
    }

    if (canonicalPath) {
      let canonical = document.querySelector('link[rel="canonical"]');
      if (!canonical) {
        canonical = document.createElement('link');
        canonical.setAttribute('rel', 'canonical');
        document.head.appendChild(canonical);
      }
      canonical.setAttribute('href', `${APP_CONFIG.siteUrl}${canonicalPath}`);
    }
  }, [title, description, canonicalPath]);
}
