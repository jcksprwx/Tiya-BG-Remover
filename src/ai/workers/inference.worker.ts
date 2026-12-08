import * as ort from 'onnxruntime-web';
import { APP_CONFIG } from '@/config/app.config';
import { AI_MODELS, type AIModelId } from '@/config/models.config';
import { loadModelBuffer } from '@/ai/models/modelCache';
import { preprocessRgbaToNchw } from '@/ai/preprocessing/tensorPreprocess';
import {
  activateMaskOutput,
  resizeMaskBilinear,
} from '@/ai/postprocessing/maskPostprocess';
import type { InferenceBackend, ProcessingStage } from '@/types';

ort.env.wasm.wasmPaths = APP_CONFIG.ortWasmCdnBase;
ort.env.wasm.proxy = false;

interface WorkerRequest {
  type: 'run';
  jobId: string;
  modelId: AIModelId;
  rgbaBuffer: ArrayBuffer;
  width: number;
  height: number;
}

interface WorkerStageMessage {
  type: 'stage';
  jobId: string;
  stage: ProcessingStage;
  label: string;
  backend?: InferenceBackend;
  downloadProgress?: {
    loadedBytes: number;
    totalBytes: number | null;
    percent: number | null;
    fromCache: boolean;
  };
}

interface WorkerResultMessage {
  type: 'result';
  jobId: string;
  maskBuffer: ArrayBuffer;
  width: number;
  height: number;
  backend: InferenceBackend;
  durationMs: number;
}

interface WorkerErrorMessage {
  type: 'error';
  jobId: string;
  code: string;
  message: string;
}

const sessionCache = new Map<string, ort.InferenceSession>();
let detectedWebGPU: boolean | null = null;

async function canUseWebGPU(): Promise<boolean> {
  if (detectedWebGPU !== null) return detectedWebGPU;
  try {
    const nav = self.navigator as Navigator & {
      gpu?: { requestAdapter: () => Promise<unknown | null> };
    };
    if (!nav.gpu) {
      detectedWebGPU = false;
      return false;
    }
    const adapter = await nav.gpu.requestAdapter();
    detectedWebGPU = Boolean(adapter);
    return detectedWebGPU;
  } catch {
    detectedWebGPU = false;
    return false;
  }
}

async function getOrCreateSession(
  modelId: AIModelId,
  jobId: string
): Promise<{ session: ort.InferenceSession; backend: InferenceBackend }> {
  const model = AI_MODELS[modelId];
  const webgpuAvailable = await canUseWebGPU();
  const preferredBackend: InferenceBackend = webgpuAvailable ? 'webgpu' : 'wasm';
  const cacheKey = `${modelId}:${preferredBackend}`;

  const existing = sessionCache.get(cacheKey);
  if (existing) {
    return { session: existing, backend: preferredBackend };
  }

  const fallbackKey = `${modelId}:wasm`;
  const existingWasm = sessionCache.get(fallbackKey);
  if (existingWasm && !webgpuAvailable) {
    return { session: existingWasm, backend: 'wasm' };
  }

  const modelBuffer = await loadModelBuffer(model, (progress) => {
    const msg: WorkerStageMessage = {
      type: 'stage',
      jobId,
      stage: 'loading-model',
      label: progress.fromCache
        ? `Loading cached ${model.shortName} model...`
        : `Downloading ${model.shortName} AI model...`,
      downloadProgress: progress,
    };
    self.postMessage(msg);
  });

  if (preferredBackend === 'webgpu') {
    try {
      const session = await ort.InferenceSession.create(modelBuffer, {
        executionProviders: ['webgpu'],
        graphOptimizationLevel: 'all',
      });
      sessionCache.set(cacheKey, session);
      return { session, backend: 'webgpu' };
    } catch {
      // Fall back cleanly to WASM if WebGPU session creation fails for this model
    }
  }

  try {
    const wasmSession = await ort.InferenceSession.create(modelBuffer, {
      executionProviders: ['wasm'],
      graphOptimizationLevel: 'all',
    });
    sessionCache.set(fallbackKey, wasmSession);
    return { session: wasmSession, backend: 'wasm' };
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    throw new Error(`WASM_INIT_FAILED:${msg}`);
  }
}

function postStage(
  jobId: string,
  stage: ProcessingStage,
  label: string,
  backend?: InferenceBackend
) {
  const msg: WorkerStageMessage = { type: 'stage', jobId, stage, label, backend };
  self.postMessage(msg);
}

self.onmessage = async (event: MessageEvent<WorkerRequest>) => {
  const req = event.data;
  if (req.type !== 'run') return;

  const start = performance.now();
  const { jobId, modelId, rgbaBuffer, width, height } = req;
  const model = AI_MODELS[modelId];

  let inputTensor: ort.Tensor | null = null;
  let outputMap: ort.InferenceSession.OnnxValueMapType | null = null;

  try {
    postStage(jobId, 'loading-model', `Initializing ${model.shortName} model...`);
    let { session, backend } = await getOrCreateSession(modelId, jobId);

    postStage(jobId, 'preparing-image', 'Preparing image tensor...', backend);
    const rgba = new Uint8ClampedArray(rgbaBuffer);
    const preprocessed = preprocessRgbaToNchw(
      rgba,
      width,
      height,
      model.inputConfig
    );

    const inputName = session.inputNames[0];
    const outputName = session.outputNames[0];
    if (!inputName || !outputName) {
      throw new Error('PROCESSING_FAILED:Model graph has no input or output tensor.');
    }

    inputTensor = new ort.Tensor('float32', preprocessed.data, preprocessed.dims);

    postStage(jobId, 'detecting-subject', 'Detecting foreground subject...', backend);
    try {
      outputMap = await session.run({ [inputName]: inputTensor });
    } catch (runErr) {
      if (backend === 'webgpu') {
        // Automatic fallback to WASM if a WebGPU kernel (e.g., MaxPool ceil_mode) is unsupported
        detectedWebGPU = false;
        const wasmResult = await getOrCreateSession(modelId, jobId);
        session = wasmResult.session;
        backend = wasmResult.backend;
        postStage(jobId, 'detecting-subject', 'Retrying with WebAssembly fallback...', backend);
        outputMap = await session.run({ [inputName]: inputTensor });
      } else {
        throw runErr;
      }
    }

    postStage(jobId, 'removing-background', 'Extracting foreground mask...', backend);
    const outputTensor = outputMap[outputName];
    if (!outputTensor) {
      throw new Error('PROCESSING_FAILED:Missing output tensor.');
    }

    const rawData = outputTensor.data as Float32Array;
    const outDims = outputTensor.dims;
    const outH = Number(outDims[outDims.length - 2] ?? preprocessed.targetHeight);
    const outW = Number(outDims[outDims.length - 1] ?? preprocessed.targetWidth);

    postStage(jobId, 'refining-edges', 'Resizing & refining alpha edges...', backend);
    const activated = activateMaskOutput(rawData, model.outputActivation);
    const fullMask = resizeMaskBilinear(activated, outW, outH, width, height);

    postStage(jobId, 'finalizing', 'Finalizing transparent cutout...', backend);
    const durationMs = performance.now() - start;

    const resultMsg: WorkerResultMessage = {
      type: 'result',
      jobId,
      maskBuffer: fullMask.buffer as ArrayBuffer,
      width,
      height,
      backend,
      durationMs,
    };
    self.postMessage(resultMsg, [resultMsg.maskBuffer]);
  } catch (err) {
    const rawMsg = err instanceof Error ? err.message : String(err);
    let code = 'PROCESSING_FAILED';
    if (rawMsg.includes('NETWORK_UNAVAILABLE')) code = 'NETWORK_UNAVAILABLE';
    else if (rawMsg.includes('MODEL_HTTP_') || rawMsg.includes('MODEL_INTEGRITY')) code = 'MODEL_LOAD_FAILED';
    else if (rawMsg.includes('WASM_INIT_FAILED')) code = 'WASM_INIT_FAILED';
    else if (rawMsg.toLowerCase().includes('memory') || rawMsg.toLowerCase().includes('oom')) code = 'INSUFFICIENT_MEMORY';

    const errMsg: WorkerErrorMessage = {
      type: 'error',
      jobId,
      code,
      message: rawMsg,
    };
    self.postMessage(errMsg);
  } finally {
    if (inputTensor && typeof inputTensor.dispose === 'function') {
      inputTensor.dispose();
    }
    if (outputMap) {
      for (const tensor of Object.values(outputMap)) {
        if (tensor && typeof tensor.dispose === 'function') {
          tensor.dispose();
        }
      }
    }
  }
};
