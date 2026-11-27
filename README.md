# Anime Voice Studio

Original English anime-style female voice design, using Qwen3-TTS VoiceDesign rather than generic stock voices. No paid speech API. The model and third-party components retain their own licenses.

## Cloudflare / existing website

Deploy the static `index.html` and `app.js` together at a path such as `/anime-tts/` on your existing Cloudflare-hosted site. GitHub Pages is optional, not required. The website hosts the UI only. The experimental browser engine downloads the model from Hugging Face and runs it on the visitor's device via WebGPU; it does not run inference on Cloudflare Workers.

The browser implementation uses the public Vox engine, pinned to commit 4314095151428f029c5bac36916508a1166a7518. It requires a capable WebGPU browser and substantial memory, and may not work on iPad/Safari. The upstream browser engine is experimental; real model inference has not been verified here. First download can require several GB, and cache may be evicted. Output is WAV. The seed is a reproducibility aid, not a guarantee that different text will have an identical voice.

## Local Qwen application (recommended for reliable anime design)

Use a CUDA-capable computer for best performance; CPU may be very slow. Install Python 3.12, FFmpeg and SoX. In the project directory:

```sh
python -m venv .venv
# macOS/Linux:
source .venv/bin/activate
# Windows PowerShell: .venv\Scripts\Activate.ps1
python -m pip install -r requirements.txt
python app.py
```

Open http://127.0.0.1:7860. Enter English text and describe your original anime voice. Preview and download WAV or MP3. Long scripts should be split into takes; the voice design model can vary between takes. A local GPU machine is required for practical generation speed. No service quota applies when running on your own hardware. Exact synchronization with a video is not automatic.

## Upstream
- https://github.com/QwenLM/Qwen3-TTS
- https://github.com/dariumi/Vox (Apache 2.0)

This is a starter implementation; actual generation, audio quality, memory usage and Safari/iPad support remain unverified. The existing website is not modified by this repository.
