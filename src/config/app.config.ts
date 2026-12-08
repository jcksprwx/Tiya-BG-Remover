export type PlanTier = 'free' | 'pro';

export interface PlanEntitlements {
  tier: PlanTier;
  maxFileSizeBytes: number;
  maxExportDimension: number | null; // null = original resolution
  maxBatchQueueSize: number;
  allowedExportFormats: ReadonlyArray<'png' | 'jpeg' | 'webp'>;
  advancedEdgeRefinement: boolean;
  advancedBrushTools: boolean;
}

export const MONETIZATION_FLAGS = {
  /** Keep monetization disabled in version 1 */
  enabled: import.meta.env.VITE_ENABLE_MONETIZATION === 'true' ? false : false,
  showProBadges: false,
  enableAds: false,
  enableCheckout: false,
} as const;

export const PLAN_ENTITLEMENTS: Record<PlanTier, PlanEntitlements> = {
  free: {
    tier: 'free',
    maxFileSizeBytes: (Number(import.meta.env.VITE_MAX_FILE_SIZE_MB) || 15) * 1024 * 1024,
    maxExportDimension: null, // Full original resolution in v1
    maxBatchQueueSize: 20,
    allowedExportFormats: ['png', 'jpeg', 'webp'],
    advancedEdgeRefinement: true,
    advancedBrushTools: true,
  },
  pro: {
    tier: 'pro',
    maxFileSizeBytes: 50 * 1024 * 1024,
    maxExportDimension: null,
    maxBatchQueueSize: 100,
    allowedExportFormats: ['png', 'jpeg', 'webp'],
    advancedEdgeRefinement: true,
    advancedBrushTools: true,
  },
};

export const APP_CONFIG = {
  name: 'Tiya BG Remover',
  tagline: 'Remove Backgrounds. Keep What Matters.',
  siteUrl: import.meta.env.VITE_SITE_URL || 'https://tiya-bg-remover.pages.dev',
  contactEmail: import.meta.env.VITE_CONTACT_EMAIL || 'support@tiyabgremover.com',
  activePlan: 'free' as PlanTier,
  maxFileSizeMB: Number(import.meta.env.VITE_MAX_FILE_SIZE_MB) || 15,
  maxFileSizeBytes: (Number(import.meta.env.VITE_MAX_FILE_SIZE_MB) || 15) * 1024 * 1024,
  largeImageWarningPixels: 16_000_000, // 16 MP warning threshold for low-RAM devices
  supportedMimeTypes: ['image/jpeg', 'image/png', 'image/webp'] as const,
  supportedExtensions: ['.jpg', '.jpeg', '.png', '.webp'] as const,
  ortWasmCdnBase: 'https://cdn.jsdelivr.net/npm/onnxruntime-web@1.31.1/dist/',
  modelCacheName: 'tiya-ai-models-v1',
  defaultBatchConcurrency: 1, // Safe default for browser memory; scales up to 2 on high-memory WebGPU devices
} as const;

export function getActiveEntitlements(): PlanEntitlements {
  return PLAN_ENTITLEMENTS[APP_CONFIG.activePlan];
}
