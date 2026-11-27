# Anime Voice Studio

A free-to-run, open-model English voiceover project. No paid TTS API or API key is needed. Two modes:

## 1. Browser edition (GitHub Pages)

The root contains `index.html` and `app.js`. In Settings → Pages, choose Deploy from a branch → main → / (root). Open the published URL. The first run downloads Kokoro model weights and dependencies. Subsequent synthesis is local to the browser; cached assets may be evicted. Safari/iPad speed and memory vary. Sky, Bella, Heart and Nova are English female voices, not specifically trained anime voices. Download is WAV. No server is required.

## 2. Anime voice design (Qwen3-TTS, local Python)

For a custom anime-style original adult female English voice, use Qwen VoiceDesign. GitHub Pages cannot run this Python/PyTorch engine; it runs on a computer. A CUDA GPU is recommended. CPU may be very slow and require substantial RAM. Initial model download needs internet and several GB of disk. No API token is required for public weights.

Install Python 3.12, FFmpeg and SoX. In this directory:

```sh
python -m venv .venv
# macOS/Linux:
source .venv/bin/activate
# Windows PowerShell: .venv\Scripts\Activate.ps1
python -m pip install -r requirements.txt
python app.py
```

Open http://127.0.0.1:7860. Enter English text and optionally adjust the voice description. Generate a take, preview it and download WAV or MP3 (FFmpeg required for MP3). Long scripts should be split into takes; the voice design model can vary slightly between takes. Exact video synchronization is not automatic. There is no hard usage quota beyond your own device resources, disk and electricity.

## Upstream projects
- https://github.com/QwenLM/Qwen3-TTS
- https://github.com/hexgrad/kokoro
- https://www.npmjs.com/package/kokoro-js

Model weights and third-party dependencies remain subject to their own licenses. This starter was syntax-checked; actual model inference and Safari/iPad compatibility have not been verified in this environment.
