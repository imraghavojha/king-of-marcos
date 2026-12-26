"""Voices made on another machine, there and back.
python voice/cloud.py bundle OUT.tar [plain|raw]    the takes of this cache as FLAC, with a list of what is said in each (default: plain)
python voice/cloud.py take FILE.tar                  into the cache of this machine. What is there already stays. Then: python voice/finish.py && python pack.py voice
A tar and not a zip, because FLAC does not get any smaller. Takes are as the model spoke them: cleaning, level and the phone are finish.py's."""
import hashlib, io, json, os, re, sys, tarfile
import soundfile as sf
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); import script; from lines import shorts
V = os.path.expanduser(os.environ.get('KOM_AUDIO_CACHE', '~/.cache/kingofmarcos-audio')) + '/voice/'
def bundle(out, kind='plain'):
    L = {**script.lines(), **shorts()}; index = {}
    with tarfile.open(out, 'w') as t:
        def put(name, b): i = tarfile.TarInfo(name); i.size = len(b); t.addfile(i, io.BytesIO(b))
        for f in sorted(os.listdir(V + kind)):
            k = f[:-4]
            if not f.endswith('.wav') or k not in L: continue
            x, r = sf.read(V + f'{kind}/{f}', dtype='int16'); b = io.BytesIO(); sf.write(b, x, r, format='FLAC', subtype='PCM_16'); b = b.getvalue(); put(f'{kind}/{k}.flac', b)
            index[k] = dict(who=L[k][0], text=L[k][1], seconds=round(len(x) / r, 2), sha=hashlib.sha256(b).hexdigest()[:16])
        put('index.json', json.dumps(dict(kind=kind, lines=index), ensure_ascii=False, indent=0).encode())
    print(len(index), 'takes,', round(sum(v['seconds'] for v in index.values()) / 60, 1), 'minutes,', round(os.path.getsize(out) / 1e6, 1), 'MB')
def take(file):
    n = old = 0; L = {**script.lines(), **shorts()}
    with tarfile.open(file) as t:
        index = json.loads(t.extractfile('index.json').read()); kind = index['kind']; assert kind in ('plain', 'raw'); os.makedirs(V + kind, exist_ok=True)
        for k, v in index['lines'].items():
            assert re.fullmatch(r'line\.[\w.-]+|[a-z]+\.(beg|argue)\.\d+', k), k; to = f'{V}{kind}/{k}.wav'
            if os.path.exists(to): old += 1; continue
            b = t.extractfile(f'{kind}/{k}.flac').read(); assert hashlib.sha256(b).hexdigest()[:16] == v['sha'], k + ' is damaged'
            x, r = sf.read(io.BytesIO(b), dtype='int16'); sf.write(to, x, r, subtype='PCM_16'); n += 1
    print(n, 'taken,', old, 'were there already,', sum(k not in L for k in index['lines']), 'that nobody says any more'); print('Now: python voice/finish.py && python pack.py voice')
if __name__ == '__main__': dict(bundle=bundle, take=take)[sys.argv[1]](*sys.argv[2:])
