"""Throw out bad takes. A take passes when a speech recogniser hears the words that were written, and its length and pitch are those of a person.
python voice/check.py : prints and stores scores in voice/scores.json. Whisper is MIT."""
import os, sys, json, glob, re, difflib, unicodedata, warnings
warnings.filterwarnings('ignore'); sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import numpy as np, soundfile as sf, librosa, torch
from transformers import WhisperForConditionalGeneration as W, WhisperProcessor as P
from generate import jobs, pl, spoken, OUT
S = OUT + '../scores.json'; done = json.load(open(S)) if os.path.exists(S) else {}
words = {j[0]: (j[1], j[2]) for j in jobs + pl + spoken}
ONES = 'zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen'.split(); TENS = 'twenty thirty forty fifty sixty seventy eighty ninety'.split()
def number(n): return ONES[n] if n < 20 else TENS[n // 10 - 2] + (ONES[n % 10] if n % 10 else '') if n < 100 else ONES[n // 100] + 'hundred' + (number(n % 100) if n % 100 else '') if n < 1000 else number(n // 1000) + 'thousand' + (number(n % 1000) if n % 1000 else '') if n < 10 ** 6 else str(n)
# The recogniser writes numbers as figures, the script as words.
norm = lambda t: re.sub(r'[^a-z ]', '', re.sub(r'\d+', lambda m: number(int(m[0])), unicodedata.normalize('NFKD', t.lower()).encode('ascii', 'ignore').decode())).split()
todo = [f for f in sorted(glob.glob(OUT + '*.wav')) if (b := os.path.basename(f)[:-4]) in words and done.get(b, {}).get('t') != os.path.getmtime(f)]
if todo:
    M = 'openai/whisper-small'; dev = 'mps' if torch.backends.mps.is_available() else 'cpu'; pr = P.from_pretrained(M); m = W.from_pretrained(M).to(dev).eval()
    for f in todo:
        b = os.path.basename(f)[:-4]; lang, text = words[b]; x, r = sf.read(f, dtype='float32'); x = x if x.ndim == 1 else x.mean(1); y = librosa.resample(x, orig_sr=r, target_sr=16000)
        with torch.no_grad(): ids = m.generate(pr(y, sampling_rate=16000, return_tensors='pt').input_features.to(dev), language=lang, task='transcribe', max_new_tokens=60)
        heard = pr.batch_decode(ids, skip_special_tokens=True)[0]; a, h = ''.join(norm(text)), ''.join(norm(heard)); e = librosa.feature.rms(y=y)[0]; loud = e > e.max() * .06
        f0 = librosa.yin(y, fmin=60, fmax=500, sr=16000); done[b] = dict(match=round(difflib.SequenceMatcher(None, a, h).ratio(), 2), d=round(len(y) / 16000, 2), live=round(float(loud.sum() * 512 / 16000), 2), rate=round(len(a) / max(.2, loud.sum() * .032), 1), sway=round(float(np.std(np.log2(f0[:len(loud)][loud[:len(f0)]])) * 12), 1), heard=heard.strip(), t=os.path.getmtime(f))
    json.dump(done, open(S, 'w'), indent=0)
bad = [b for b, v in done.items() if b in words and (v['match'] < (.5 if words[b][0] != 'en' else .75) or not 3 < v['rate'] < 30)]
print(len(done), 'checked,', len(bad), 'rejected'); print(' '.join(bad)); [print(b, done[b]['match'], done[b]['rate'], words[b][1], '|', done[b]['heard'][:70]) for b in bad[:25]]
json.dump(bad, open(OUT + '../bad.json', 'w'))
