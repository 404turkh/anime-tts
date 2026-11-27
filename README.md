# Anime Video Studio

A browser-based English anime-style narration and talking-character editor. This is an original project inspired by the general Yukkuri presentation format, not an official Yukkuri Movie Maker or AquesTalk product. No AquesTalk binaries, voice recordings or Touhou character artwork are included.

## Fish Audio (default hosted voice)

The hosted Studio calls the selected Anime Girl voice (reference ID 0dfcb12204c54dd6beb2d7f89822e76e) through a server-side Worker endpoint. Only the free model `s2.1-pro-free` is used. No paid fallback. The provider may change or end free availability. Set `FISH_API_KEY` and a separate high-entropy `STUDIO_ACCESS_PASSWORD` in Cloudflare encrypted Worker secrets, never GitHub or frontend JS. `fish-worker.js` contains the server-side handler. The password is required on each synthesis request; it is not persisted in browser storage. Text is transmitted to Fish Audio. No provider key is exposed to visitors. Verify voice usage rights and provider terms before public/commercial use. The hosted API must remain restricted to authorized users.

## Orpheus Anime Speech (alternative voice mode)

The exact [taresh18/orpheus-animespeech](https://huggingface.co/taresh18/orpheus-animespeech) LoRA adapter exposes ten voice IDs. No gender mapping is assumed; listen to the upstream samples first. The adapter requires its 3B base model and the SNAC decoder. No inference provider is configured. Cloudflare serves only the interface.

- **Online:** [Open the GPU notebook](https://colab.research.google.com/github/404turkh/anime-tts/blob/main/Orpheus-Anime.ipynb), select a GPU runtime, run setup and generation, download WAV and import it into the live Studio. Colab free GPU access is subject to availability and limits.
- **Local CUDA computer:** `pip install -r requirements-orpheus.txt` then `python orpheus_server.py`. Open http://127.0.0.1:7861. The same Studio generates directly through a loopback-only endpoint. Initial download requires several GB. Model access may require upstream terms or Hugging Face login; never put credentials into source code.
- Audio import uses amplitude-driven lip sync and video export. Automatic word captions currently require eSpeak's timing events, so imported/Orpheus audio has no automatic word captions.
- The model card labels the adapter Apache-2.0; base model, decoder and training data may carry separate terms. Review rights before commercial use.
- Inference has not been run or audio quality verified here. The notebook and local backend are initial implementations, not a guaranteed working hosted GPU service.

## Main studio

Open `index.html` through HTTPS. Generate synthetic English speech, choose a voice preset (Cute, Soft, Classic robotic), adjust pitch, rate and expression, preview the speech, and export WAV or MP3. The lightweight eSpeak NG speech engine runs locally in the browser. It creates a stylized robotic voice, not a clone of any particular voice.

Choose the original Luna or Mika character, select position and size, optionally load a background video, and play a synchronized preview. Mouth movement is derived from the synthesized PCM amplitude; blinking is procedural. Word captions use the speech engine's timing events. This is not phoneme-specific lip sync. Video export uses Canvas, Web Audio and MediaRecorder, in real time. MP4 is used if the browser supports it, otherwise WebM. The source video's sound is muted intentionally. The longer of the voiceover and video defines the output duration. Narration starts at the beginning; precise per-scene timeline editing is not included.

## Cloudflare hosting

Deploy `index.html`, `app.js`, `qwen.html`, `qwen.js` and the applicable license/source notices together to a path such as `/anime-tts/` on your existing HTTPS website. GitHub Pages is not necessary. The static site needs access to the pinned jsDelivr packages and their WASM/data files; a restrictive CSP may need configuration. The text and selected video stay in the browser; dependencies are downloaded from CDN. No inference API, account or paid voice subscription is needed. Device performance, bandwidth and browser capabilities still apply.

## Optional AI voice design

`qwen.html` preserves the experimental Qwen3-TTS browser version. It requires a capable WebGPU device and several GB of model data; real inference and Safari/iPad support have not been verified. The separate local Python `app.py` remains available for Qwen voice design. See the upstream Qwen docs for installation prerequisites, and use `pip install -r requirements.txt` then `python app.py` with Python 3.12, FFmpeg and SoX. The original Qwen mode is separate from the robotic voice editor.

## Licensing and source

- Main studio `index.html` and `app.js`: GPL-3.0-or-later. Full license: `LICENSE-studio.txt`.
- Speech engine: [Spellophone 0.2.1](https://github.com/Spelling-Creator/spellophone/tree/v0.2.1), GPL-3.0-or-later, including [eSpeak NG](https://github.com/espeak-ng/espeak-ng). The release source and build instructions are available upstream. The application imports the pinned npm release from jsDelivr.
- MP3 encoder: [wasm-media-encoders](https://github.com/arseneyr/wasm-media-encoders) 0.7.0, including LAME; see upstream license notices and corresponding source.
- Optional Qwen mode: [Qwen3-TTS](https://github.com/QwenLM/Qwen3-TTS) and [Vox](https://github.com/dariumi/Vox), each subject to its upstream license. No model weights are redistributed in this repository.
- If self-hosting or redistributing third-party binaries, include their corresponding license notices and source/build materials as required by their licenses.

## Verification status

Initial implementation. The upstream speech API was checked against its documentation. Browser synthesis, actual audio quality, MP3 encoding, video export, and iPad/Safari compatibility must be smoke-tested before deployment. The live Harambro website has not been modified by this repository.
