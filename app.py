import tempfile
import subprocess
from pathlib import Path
import gradio as gr
import torch
import soundfile as sf
from qwen_tts import Qwen3TTSModel

DESCRIPTION = "An original adult anime-style female voice, cheerful and cute, bright and soft with a slightly high pitch. Natural American English, clear pronunciation, expressive but relaxed tutorial narration. No background music."
MODEL = None

def generate(text, style):
    global MODEL
    if not text.strip():
        raise gr.Error('Enter an English script.')
    if len(text) > 1800:
        raise gr.Error('Use at most 1800 characters per take for reliable generation.')
    if MODEL is None:
        gpu = torch.cuda.is_available()
        MODEL = Qwen3TTSModel.from_pretrained('Qwen/Qwen3-TTS-12Hz-1.7B-VoiceDesign', device_map='cuda:0' if gpu else 'cpu', dtype=torch.bfloat16 if gpu and torch.cuda.is_bf16_supported() else (torch.float16 if gpu else torch.float32), attn_implementation='sdpa')
    wavs, sr = MODEL.generate_voice_design(text=text.strip(), language='English', instruct=style.strip() or DESCRIPTION)
    directory = Path(tempfile.mkdtemp(prefix='anime-tts-'))
    wav = directory / 'anime-voice.wav'
    mp3 = directory / 'anime-voice.mp3'
    sf.write(wav, wavs[0], sr)
    try:
        subprocess.run(['ffmpeg','-v','error','-y','-i',str(wav),'-c:a','libmp3lame','-b:a','192k',str(mp3)], check=True)
    except (OSError, subprocess.CalledProcessError):
        return str(wav), str(wav), None, 'WAV ready. Install FFmpeg for MP3 export.'
    return str(wav), str(wav), str(mp3), 'Audio ready.'

with gr.Blocks(title='Anime Voice Studio') as app:
    gr.Markdown('# Anime Voice Studio\nQwen3-TTS · Original English anime voice · Local generation')
    text = gr.Textbox(label='English script', lines=8)
    style = gr.Textbox(label='Voice design', value=DESCRIPTION, lines=3)
    button = gr.Button('Generate voice', variant='primary')
    audio = gr.Audio(label='Preview', type='filepath')
    wav = gr.File(label='WAV download')
    mp3 = gr.File(label='MP3 download')
    status = gr.Textbox(label='Status', interactive=False)
    button.click(generate, [text, style], [audio, wav, mp3, status], concurrency_limit=1)
if __name__ == '__main__':
    app.queue().launch(server_name='127.0.0.1', server_port=7860)
