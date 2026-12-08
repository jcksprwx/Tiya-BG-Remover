import type { AIModelId } from '@/config/models.config';

export type InferenceBackend = 'webgpu' | 'wasm';

export type ProcessingStage =
  | 'idle'
  | 'validating'
  | 'loading-model'
  | 'preparing-image'
  | 'detecting-subject'
  | 'removing-background'
  | 'refining-edges'
  | 'finalizing'
  | 'completed'
  | 'error';

export interface ProcessingStatus {
  stage: ProcessingStage;
  label: string;
  /** Only populated when real byte-level download progress is known */
  downloadProgress?: {
    loadedBytes: number;
    totalBytes: number | null;
    percent: number | null;
    fromCache: boolean;
  };
  backend?: InferenceBackend;
  durationMs?: number;
}

export interface ValidatedImageInfo {
  file: File;
  name: string;
  mimeType: string;
  sizeBytes: number;
  width: number;
  height: number;
  objectUrl: string;
  isLargeMemoryRisk: boolean;
}

export interface RemovalResult {
  originalImageData: ImageData;
  /** Original AI alpha mask [0..255] at original image resolution */
  originalMask: Uint8ClampedArray;
  /** Editable alpha mask [0..255] modified by brush/refinement */
  editedMask: Uint8ClampedArray;
  width: number;
  height: number;
  modelId: AIModelId;
  backend: InferenceBackend;
  durationMs: number;
}

export type BackgroundMode =
  | 'transparent'
  | 'solid'
  | 'gradient'
  | 'image';

export interface EditorSettings {
  backgroundMode: BackgroundMode;
  solidColor: string;
  gradientCss: string;
  gradientStops: [string, string];
  gradientAngle: number;
  customBgUrl: string | null;
  backgroundBlur: number; // 0..24 px
  subjectScale: number; // 0.3..2.0
  subjectOffsetX: number; // -50..50 %
  subjectOffsetY: number; // -50..50 %
  fitMode: 'contain' | 'cover';
  featherRadius: number; // 0..10 px
  smoothEdges: number; // 0..10
  edgeContrast: number; // 0..100
  subjectShadow: {
    enabled: boolean;
    blur: number;
    opacity: number;
    offsetX: number;
    offsetY: number;
    color: string;
  };
}

export type BrushMode = 'none' | 'restore' | 'erase';

export interface BatchItem {
  id: string;
  file: File;
  name: string;
  sizeBytes: number;
  width?: number;
  height?: number;
  previewUrl: string;
  resultUrl?: string;
  resultBlob?: Blob;
  status: 'queued' | 'processing' | 'completed' | 'failed' | 'cancelled';
  stageLabel?: string;
  error?: string;
  durationMs?: number;
}

export type AppErrorCode =
  | 'UNSUPPORTED_FILE'
  | 'FILE_TOO_LARGE'
  | 'CORRUPT_IMAGE'
  | 'MODEL_LOAD_FAILED'
  | 'NETWORK_UNAVAILABLE'
  | 'WEBGPU_UNSUPPORTED'
  | 'WASM_INIT_FAILED'
  | 'INSUFFICIENT_MEMORY'
  | 'PROCESSING_FAILED'
  | 'EXPORT_FAILED';

export interface AppError {
  code: AppErrorCode;
  title: string;
  message: string;
  suggestion: string;
  recoverable: boolean;
}
