"""Kokoro 82M without PyTorch, for a machine that has only processors: the same weights and the same voices as ONNX (github.com/thewh1teagle/kokoro-onnx, release
model-files-v1.0), and the same way from letters to sounds (misaki, with espeak for words it does not know). plain.py takes this when `kokoro` is not installed.
KOM_KOKORO is the folder with kokoro-v1.0.onnx and voices-v1.0.bin; cloud.sh fetches them."""
import json, os, re
import numpy as np, onnxruntime as ort
from importlib.util import find_spec
HOME = os.path.expanduser(os.environ.get('KOM_KOKORO', '~/.cache/kingofmarcos-kokoro')); SR = 24000
_net, _voices, _letters = None, None, {}
VOCAB = json.load(open(os.path.join(os.path.dirname(find_spec('kokoro_onnx').origin), 'config.json')))['vocab']
def net():
    global _net, _voices
    if _net is None:
        o = ort.SessionOptions(); o.intra_op_num_threads = int(os.environ.get('KOM_THREADS', 1)); o.inter_op_num_threads = 1
        _net = ort.InferenceSession(HOME + '/kokoro-v1.0.onnx', o, providers=['CPUExecutionProvider']); _voices = np.load(HOME + '/voices-v1.0.bin')
    return _net, _voices
class KPipeline:
    def __init__(s, lang_code='a', **_):
        s.british = lang_code == 'b'
        if s.british not in _letters:
            from misaki import en, espeak
            _letters[s.british] = en.G2P(trf=False, british=s.british, fallback=espeak.EspeakFallback(british=s.british), unk='')
        s.g2p = _letters[s.british]
    def __call__(s, text, voice, speed=1.0):
        run, voices = net(); ps, _ = s.g2p(text); left = ps
        while left:
            # The model reads 510 sounds at a time. A line of the game never has that many, but a paragraph may.
            cut = len(left) if len(left) <= 510 else max(left.rfind(c, 0, 510) for c in '.!? ') + 1 or 510; part, left = left[:cut].strip(), left[cut:]
            ids = [VOCAB[c] for c in part if c in VOCAB]
            if ids: yield part, part, run.run(None, {'tokens': np.array([[0, *ids, 0]], np.int64), 'style': voices[voice][len(ids) - 1].astype(np.float32), 'speed': np.array([speed], np.float32)})[0].reshape(-1)
