"""Whisper-small spot check for perform.py, in the existing vtts environment."""
from difflib import SequenceMatcher
import json
from pathlib import Path
import sys
import time

from perform import save


def compare(t, heard, norm):
    a = norm(t['row']['text'].replace('’', "'")).split()
    b = norm(heard.replace('’', "'")).split()
    t.update(heard=heard.strip(), match=round(SequenceMatcher(None, a, b).ratio(), 3),
             review_words=not a or a != b)


def check(path, seconds):
    deadline = time.monotonic() + seconds
    import numpy as np
    from scipy.signal import resample_poly
    import soundfile as sf
    import torch
    from transformers import WhisperForConditionalGeneration, WhisperProcessor

    data = json.loads(path.read_text())
    pending = [t for t in data['takes'] if 'seconds' in t and 'heard' not in t]
    if not pending:
        return
    repo = 'openai/whisper-small'
    proc = WhisperProcessor.from_pretrained(repo, local_files_only=True)
    device = 'mps' if torch.backends.mps.is_available() else 'cpu'
    model = WhisperForConditionalGeneration.from_pretrained(repo, local_files_only=True).to(device).eval()
    for lang in sorted({t['row'].get('language', 'en') for t in pending}):
        rows = [t for t in pending if t['row'].get('language', 'en') == lang]
        norm = proc.tokenizer.normalize if lang == 'en' else proc.tokenizer.basic_normalize
        for offset in range(0, len(rows), 6):
            if time.monotonic() >= deadline:
                return
            batch = rows[offset:offset + 6]
            audio = []
            for t in batch:
                x, rate = sf.read(path.parent / t['file'], dtype='float32')
                audio.append(np.asarray(resample_poly(x, 16000, rate)))
            inputs = proc(audio, sampling_rate=16000, return_tensors='pt', return_attention_mask=True)
            with torch.inference_mode():
                ids = model.generate(input_features=inputs.input_features.to(device),
                                     attention_mask=inputs.attention_mask.to(device),
                                     language=lang, task='transcribe', max_new_tokens=96)
            for t, heard in zip(batch, proc.batch_decode(ids, skip_special_tokens=True), strict=True):
                compare(t, heard, norm)
                t['recognizer'] = repo
            save(path, data)
            print(lang, offset + len(batch), '/', len(rows), 'transcribed', flush=True)


if __name__ == '__main__':
    check(Path(sys.argv[1]), min(1100, int(sys.argv[2]) if len(sys.argv) > 2 else 1100))
