# Tiya BG Remover

**Remove Backgrounds. Keep What Matters.**

Tiya BG Remover is a privacy-first, browser-side AI background removal SaaS application built with React, TypeScript, Vite, Tailwind CSS, and ONNX Runtime Web (WebGPU + WebAssembly fallback).

## Key Features

- **100% Browser-Side AI Inference**: Images never leave the visitor's device. Runs in a dedicated Web Worker using WebGPU when supported and multi-threaded WebAssembly (WASM) fallback.
- **3 Verified Open-Source Models**:
  - **U2-Net Portable** (`Apache-2.0`, 4.4 MB) — Default fast general-purpose model
  - **MODNet Quantized** (`Apache-2.0`, 6.3 MB) — Portrait-specific matting model
  - **BiRefNet Lite FP16** (`MIT`, 109 MB) — High-resolution studio-grade edges
- **Interactive Before/After Workspace**: Comparison slider, checkerboard transparency, zoom/pan, and fit-to-screen.
- **Mask Brush & Edge Refinement**: Restore/Erase brushes that edit the real 8-bit alpha mask, feathering, smoothing, edge crispness, and Undo/Redo history.
- **Background Editor & Export**: Solid colors, gradients, custom background images with blur, subject scaling/offset, drop shadow, and export to Transparent PNG, PNG, JPEG, or WebP.
- **Batch Processing**: Managed multi-image queue with pause/resume, cancel, per-item error isolation, and ZIP export via JSZip.

## Local Development

```bash
npm install
npm run dev
```

## Testing & Verification

```bash
npm run typecheck
npm test
npm run build
```

## Cloudflare Pages Deployment

- **Build command**: `npm run build`
- **Build output directory**: `dist`
- **Node.js compatibility**: Node 20+
- **Backend**: None required (static SPA with `public/_redirects` and `public/_headers`)
