"""Orpheus Anime Speech: local GPU inference, no hosted API."""
import io
import re
import numpy as np
import torch
import soundfile as sf
from peft import PeftConfig, PeftModel
from transformers import AutoConfig, AutoModelForCausalLM, AutoTokenizer, BitsAndBytesConfig
from snac import SNAC

ADAPTER = "taresh18/orpheus-animespeech"
VOICES = tuple("voice-"+str(x) for x in (16,107,125,145,163,179,180,183,185,187))
_model = _tokenizer = _decoder = None

def load():
    global _model, _tokenizer, _decoder
    if _model is not None:
        return
    if not torch.cuda.is_available():
        raise RuntimeError("Orpheus requires a CUDA GPU in this setup. Use a GPU Colab runtime or a compatible computer.")
    base = PeftConfig.from_pretrained(ADAPTER).base_model_name_or_path
    config = AutoConfig.from_pretrained(base)
    opts = dict(device_map={"": 0}, torch_dtype=torch.float16, trust_remote_code=False)
    if not getattr(config, "quantization_config", None):
        opts["quantization_config"] = BitsAndBytesConfig(load_in_4bit=True, bnb_4bit_quant_type="nf4", bnb_4bit_compute_dtype=torch.float16)
    model = AutoModelForCausalLM.from_pretrained(base, **opts)
    model = PeftModel.from_pretrained(model, ADAPTER).eval()
    tokenizer = AutoTokenizer.from_pretrained(ADAPTER, trust_remote_code=False)
    decoder = SNAC.from_pretrained("hubertsiuzdak/snac_24khz").to("cuda").eval()
    _model, _tokenizer, _decoder = model, tokenizer, decoder

@torch.inference_mode()
def synthesize(text, voice="voice-16"):
    text = text.strip()
    if not text or len(text) > 6000 or voice not in VOICES:
        raise ValueError("Enter 1–6000 characters and a valid voice ID.")
    load()
    # Split long narration into short takes, without dropping any text.
    chunks = []
    for sentence in re.split(r"(?<=[.!?])\s+", text):
        while len(sentence) > 230:
            cut = sentence.rfind(" ", 0, 231)
            if cut < 1: cut = 230
            chunks.append(sentence[:cut].strip())
            sentence = sentence[cut:].strip()
        if sentence: chunks.append(sentence)
    audio = []
    for chunk in chunks:
        ids = [128259] + _tokenizer.encode(voice+": "+chunk, add_special_tokens=True) + [128009,128260]
        inp = torch.tensor([ids], dtype=torch.long, device="cuda")
        tokens = _model.generate(input_ids=inp, attention_mask=torch.ones_like(inp), max_new_tokens=3500, do_sample=True, temperature=0.6, top_p=0.95, repetition_penalty=1.1, eos_token_id=128258, pad_token_id=128258)[0, len(ids):].tolist()
        if 128257 in tokens: tokens=tokens[len(tokens)-1-tokens[::-1].index(128257)+1:]
        if 128258 not in tokens: raise RuntimeError("Audio generation reached its token limit. Try a shorter script.")
        tokens = tokens[:tokens.index(128258)]
        frames = []
        for i in range(0,len(tokens)-6,7):
            codes=[tokens[i+j]-128266-j*4096 for j in range(7)]
            if not all(0<=n<4096 for n in codes): raise RuntimeError("Invalid audio tokens. Try generating again.")
            frames.append(codes)
        if not frames: raise RuntimeError("No valid audio generated. Try a different voice or text.")
        levels = [[f[0] for f in frames], [x for f in frames for x in (f[1],f[4])], [x for f in frames for x in (f[2],f[3],f[5],f[6])]]
        wav = _decoder.decode([torch.tensor([x], device="cuda", dtype=torch.long) for x in levels]).float().cpu().numpy().reshape(-1)
        audio.append(wav)
    out = io.BytesIO()
    sf.write(out, np.concatenate([x for i,a in enumerate(audio) for x in ([np.zeros(2400,dtype=np.float32),a] if i else [a])]), 24000, format="WAV", subtype="PCM_16")
    return out.getvalue()
