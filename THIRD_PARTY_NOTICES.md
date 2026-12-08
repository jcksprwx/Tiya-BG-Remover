# Third-Party Notices & Model Licenses

Tiya BG Remover uses the following open-source libraries and AI models, all verified for commercial-compatible distribution:

## AI Models (Loaded at Runtime from Pinned Hugging Face Revisions)

1. **U2-Net Portable (`edgetools/u2netp`)**
   - License: **Apache-2.0**
   - Pinned Revision: `25dee37ab19c5b6ad64ba6578eba63f1ae07720c`
   - Size: 4.36 MiB (`4,574,861` bytes)
   - Upstream: https://github.com/xuebinqin/U-2-Net

2. **MODNet Quantized (`Xenova/modnet`)**
   - License: **Apache-2.0**
   - Pinned Revision: `fa2fa546052fba4c08921230a26cc69a333fca12`
   - Size: ~6.32 MB (`onnx/model_quantized.onnx`)
   - Purpose: Human portrait matting

3. **BiRefNet Lite FP16 (`onnx-community/BiRefNet_lite-ONNX`)**
   - License: **MIT**
   - Pinned Revision: `de15b22ba131738a16dff04aab8bdf8dc32e3ac1`
   - Size: ~109 MB (`onnx/model_fp16.onnx`)
   - Upstream: https://github.com/ZhengPeng7/BiRefNet

## Runtime & Frontend Dependencies

- **ONNX Runtime Web** (`onnxruntime-web`): MIT License
- **React / React DOM / React Router**: MIT License
- **Framer Motion**: MIT License
- **Lucide React**: ISC License
- **JSZip**: MIT / GPLv3 dual-licensed (used under MIT terms)
- **Tailwind CSS**: MIT License
