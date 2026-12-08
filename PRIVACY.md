# Privacy & Security Architecture

Tiya BG Remover is designed as a **100% client-side, zero-upload** background removal application:

- **Zero Photo Uploads**: Images selected, pasted, or dropped into the workspace are decoded and processed locally in browser memory using Web Workers, HTML Canvas, WebGPU, and WebAssembly.
- **Third-Party Model Hosting**: Open-source ONNX model weights are fetched on-demand from Hugging Face CDN (`huggingface.co`) and ONNX Runtime WASM binaries from jsDelivr (`cdn.jsdelivr.net`), then cached in the browser Cache API. No user image data is ever sent to these hosts.
- **File Validation**: All files undergo client-side extension, MIME type, magic-byte file signature, and file size checks (default 15 MB limit) before decoding.
- **Security Headers**: `public/_headers` configures strict `Content-Security-Policy`, `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy`, and `Strict-Transport-Security` for Cloudflare Pages.
