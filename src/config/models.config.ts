export type AIModelId = 'u2netp-fast' | 'modnet-portrait' | 'birefnet-lite';

export type ModelCategory = 'general' | 'portrait' | 'high-quality';

export interface AIModelSpec {
  id: AIModelId;
  name: string;
  shortName: string;
  category: ModelCategory;
  badge: string;
  description: string;
  bestFor: string;
  /** Verified open-source license */
  license: 'Apache-2.0' | 'MIT';
  licenseUrl: string;
  /** Pinned Hugging Face repository & commit SHA */
  repo: string;
  revision: string;
  filePath: string;
  downloadUrl: string;
  /** Exact or approximate download size in bytes */
  sizeBytes: number;
  sizeLabel: string;
  /** Optional SHA-256 hex digest when verified */
  sha256?: string;
  /** Preprocessing parameters */
  inputConfig: {
    mode: 'fixed-square' | 'shortest-edge-divisible';
    width: number;
    height: number;
    shortestEdge?: number;
    divisibility?: number;
    mean: [number, number, number];
    std: [number, number, number];
  };
  /** Postprocessing activation */
  outputActivation: 'minmax' | 'clamp01' | 'sigmoid';
  /** Whether this model is specialized for human portraits */
  isPortraitOnly: boolean;
}

export const AI_MODELS: Record<AIModelId, AIModelSpec> = {
  'u2netp-fast': {
    id: 'u2netp-fast',
    name: 'U2-Net Portable (Fast General)',
    shortName: 'Fast General',
    category: 'general',
    badge: 'Default · 4.4 MB',
    description:
      'Lightweight salient object detection model ideal for products, objects, animals, cars, and quick cutouts on any device.',
    bestFor: 'Products, objects, animals, cars & fast mobile processing',
    license: 'Apache-2.0',
    licenseUrl: 'https://github.com/xuebinqin/U-2-Net/blob/master/LICENSE',
    repo: 'edgetools/u2netp',
    revision: '25dee37ab19c5b6ad64ba6578eba63f1ae07720c',
    filePath: 'u2netp.onnx',
    downloadUrl:
      'https://huggingface.co/edgetools/u2netp/resolve/25dee37ab19c5b6ad64ba6578eba63f1ae07720c/u2netp.onnx',
    sizeBytes: 4_574_861,
    sizeLabel: '4.4 MB',
    sha256: '309c8469258dda742793dce0ebea8e6dd393174f89934733ecc8b14c76f4ddd8',
    inputConfig: {
      mode: 'fixed-square',
      width: 320,
      height: 320,
      mean: [0.485, 0.456, 0.406],
      std: [0.229, 0.224, 0.225],
    },
    outputActivation: 'minmax',
    isPortraitOnly: false,
  },
  'modnet-portrait': {
    id: 'modnet-portrait',
    name: 'MODNet Quantized (Portrait)',
    shortName: 'Portrait Pro',
    category: 'portrait',
    badge: 'Portrait Only · 6.3 MB',
    description:
      'Trimap-free human portrait matting model tuned for people, selfies, and fine hair edges. Not intended for products or cars.',
    bestFor: 'Human portraits, headshots & fine hair',
    license: 'Apache-2.0',
    licenseUrl: 'https://huggingface.co/Xenova/modnet',
    repo: 'Xenova/modnet',
    revision: 'fa2fa546052fba4c08921230a26cc69a333fca12',
    filePath: 'onnx/model_quantized.onnx',
    downloadUrl:
      'https://huggingface.co/Xenova/modnet/resolve/fa2fa546052fba4c08921230a26cc69a333fca12/onnx/model_quantized.onnx',
    sizeBytes: 6_627_000,
    sizeLabel: '6.3 MB',
    inputConfig: {
      mode: 'shortest-edge-divisible',
      width: 512,
      height: 512,
      shortestEdge: 512,
      divisibility: 32,
      mean: [0.5, 0.5, 0.5],
      std: [0.5, 0.5, 0.5],
    },
    outputActivation: 'clamp01',
    isPortraitOnly: true,
  },
  'birefnet-lite': {
    id: 'birefnet-lite',
    name: 'BiRefNet Lite FP16 (High Quality)',
    shortName: 'High Quality',
    category: 'high-quality',
    badge: 'HD Edges · 109 MB',
    description:
      'High-resolution dichotomous image segmentation model for complex hair, transparent edges, and studio-grade product cutouts.',
    bestFor: 'Complex hair, fine details, studio products & high-res scenes',
    license: 'MIT',
    licenseUrl: 'https://huggingface.co/onnx-community/BiRefNet_lite-ONNX',
    repo: 'onnx-community/BiRefNet_lite-ONNX',
    revision: 'de15b22ba131738a16dff04aab8bdf8dc32e3ac1',
    filePath: 'onnx/model_fp16.onnx',
    downloadUrl:
      'https://huggingface.co/onnx-community/BiRefNet_lite-ONNX/resolve/de15b22ba131738a16dff04aab8bdf8dc32e3ac1/onnx/model_fp16.onnx',
    sizeBytes: 114_535_000,
    sizeLabel: '109 MB',
    inputConfig: {
      mode: 'fixed-square',
      width: 1024,
      height: 1024,
      mean: [0.485, 0.456, 0.406],
      std: [0.229, 0.224, 0.225],
    },
    outputActivation: 'sigmoid',
    isPortraitOnly: false,
  },
};

export const DEFAULT_MODEL_ID: AIModelId = 'u2netp-fast';

export const AI_MODEL_LIST: AIModelSpec[] = [
  AI_MODELS['u2netp-fast'],
  AI_MODELS['modnet-portrait'],
  AI_MODELS['birefnet-lite'],
];
