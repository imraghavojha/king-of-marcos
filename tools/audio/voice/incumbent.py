"""The previous pipeline as a control for the blind audition. Read-only Kokoro cache."""
from pathlib import Path

from script import CAST


def load():
    import torch
    from unittest.mock import patch
    from chatterbox.mtl_tts import ChatterboxMultilingualTTS
    # As in generate.py, the published checkpoint's CUDA tensors load on CPU first.
    original = torch.load
    with patch.object(torch, 'load', lambda *a, **kw: original(*a, **{**kw, 'map_location': 'cpu'})):
        model = ChatterboxMultilingualTTS.from_pretrained(device=torch.device('mps'))
    model.t3.to('mps')
    return model


def render(model, row, seed):
    import torch
    torch.manual_seed(seed)
    name, shift, ex = CAST[row['speaker']]
    folder = Path.home() / '.cache/kingofmarcos-audio/voice/ref'
    voice = folder / f'{name}_{shift}.wav'
    if not voice.exists():
        voice = folder / f'{name}.wav'
    ex = {'shouting': .95, 'whispering': .35, 'urgent': .75, 'hurt': .85}.get(row['how'], ex)
    y = model.generate(row['text'], language_id='en', audio_prompt_path=str(voice),
                       exaggeration=ex, cfg_weight=.35 if ex > .6 else .5, temperature=.8)
    return y.cpu().numpy().flatten(), model.sr
