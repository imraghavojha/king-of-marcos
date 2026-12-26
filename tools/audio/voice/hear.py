"""check.py for a machine without PyTorch: the same recogniser (Whisper small, MIT) as ONNX, from github.com/k2-fsa/sherpa-onnx, release asr-models. Listens to the plain takes and keeps what it heard.
python voice/hear.py [--part 0/4]     every fourth take, four side by side
python voice/hear.py sum              what is wrong, into voice/plain-bad.json
python voice/hear.py keep             after plain.py --again: whichever of the two was understood better
KOM_WHISPER is the folder with small.en-encoder.int8.onnx and its two neighbours."""
import difflib, glob, json, os, re, sys, unicodedata
import numpy as np, soundfile as sf, librosa
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); from script import lines; from lines import shorts
V = os.path.expanduser(os.environ.get('KOM_AUDIO_CACHE', '~/.cache/kingofmarcos-audio')) + '/voice/'; H = os.path.expanduser(os.environ.get('KOM_WHISPER', '~/.cache/kingofmarcos-whisper')) + '/small.en-'
ONES = 'zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen'.split(); TENS = 'twenty thirty forty fifty sixty seventy eighty ninety'.split()
def number(n): return ONES[n] if n < 20 else TENS[n // 10 - 2] + (ONES[n % 10] if n % 10 else '') if n < 100 else ONES[n // 100] + 'hundred' + (number(n % 100) if n % 100 else '') if n < 1000 else str(n)
def norm(t): return re.sub(r'[^a-z]', '', re.sub(r'\d+', lambda m: number(int(m[0])), unicodedata.normalize('NFKD', t.lower()).encode('ascii', 'ignore').decode()))
L = {**lines(), **shorts()}; files = [f for f in sorted(glob.glob(V + 'plain/*.wav')) if os.path.basename(f)[:-4] in L]
def latest():
    # New lines shift the parts, so a take may have been heard twice: the one that belongs to the file as it is now counts.
    done = {}
    for f in glob.glob(V + 'heard.*.json'):
        for k, v in json.load(open(f)).items():
            if k in L and v['t'] >= done.get(k, v)['t']: done[k] = v
    return done
if 'sum' in sys.argv:
    done = latest(); bad = {k: v for k, v in done.items() if k in L and (v['match'] < .75 or not 3 < v['rate'] < 26)}
    print(len(done), 'heard,', sum(v['match'] > .95 for v in done.values()), 'nearly word for word,', len(bad), 'not understood'); [print(f"{v['match']:.2f} {v['rate']:5.1f}", k, '|', L[k][1], '|', v['heard']) for k, v in sorted(bad.items(), key=lambda q: q[1]['match'])]
    json.dump({k: done[k] for k in bad}, open(V + 'before.json', 'w')); json.dump(sorted(bad), open(V + 'plain-bad.json', 'w')); sys.exit()
if 'keep' in sys.argv:
    import shutil; old = json.load(open(V + 'before.json')); done = latest(); back = 0
    for f in glob.glob(V + 'before/*.wav'):
        k = os.path.basename(f)[:-4]
        if k in old and old[k]['match'] >= done[k]['match']: shutil.copy2(f, V + f'plain/{k}.wav'); back += 1
    print(back, 'were better before'); sys.exit()
import sherpa_onnx
part, parts = map(int, sys.argv[sys.argv.index('--part') + 1].split('/')) if '--part' in sys.argv else (0, 1); out = f'{V}heard.{part}.json'; done = json.load(open(out)) if os.path.exists(out) else {}
rec = sherpa_onnx.OfflineRecognizer.from_whisper(encoder=H + 'encoder.int8.onnx', decoder=H + 'decoder.int8.onnx', tokens=H + 'tokens.txt', language='en', task='transcribe', num_threads=1)
for q, f in enumerate(files[part::parts]):
    k = os.path.basename(f)[:-4]
    if done.get(k, {}).get('t') == os.path.getmtime(f): continue
    x, r = sf.read(f, dtype='float32'); y = librosa.resample(x, orig_sr=r, target_sr=16000); s = rec.create_stream(); s.accept_waveform(16000, y); rec.decode_stream(s); heard = s.result.text.strip()
    a, h = norm(L[k][1]), norm(heard); e = librosa.feature.rms(y=y)[0]; loud = float((e > e.max() * .06).sum() * .032)
    done[k] = dict(match=round(difflib.SequenceMatcher(None, a, h).ratio(), 2), rate=round(len(a) / max(.2, loud), 1), heard=heard, t=os.path.getmtime(f))
    if q % 20 == 0: json.dump(done, open(out, 'w'))
json.dump(done, open(out, 'w')); print(len(done))
