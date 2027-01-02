"""Put the accepted pieces of the new score into a finished pack. Every other cue keeps its bytes.
  python exchange_score.py build OUT         OUT is an .../audio folder of its own, no link into another pack. Run it after exchange.py build
  python exchange_score.py prove BASE OUT [CUE...]    untouched cues byte for byte, and the seams of the new ones in both banks -> score.json
The encoder, the gain of a cue and the low bank are pack.py's. Only the sections differ: TAKE says which ones, and in which order."""
import hashlib, io, json, os, shutil, sys
import numpy as np, soundfile as sf
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE); SOUND = os.environ.get('KOM_SOUND', os.path.expanduser('~/.t3/king-of-marcos-assets/sound'))
FROM = SOUND + '/exchange/judged'; WORK = SOUND + '/exchange/score'; PAGE = os.path.abspath(HERE + '/../..') + '/docs/audit/sound-exchange/score.json'
# cue in the game -> where its sections come from. Left out: theme 2 and victory 2 (refused), finale (2 to 4 refused, and it is one row), flight (its kerb was refused).
TAKE = dict(theme=('theme', (0, 1, 3)), victory=('victory', (0, 1, 3)), defeat=('defeat', (0, 1, 2, 3)), water=('water', (0, 1, 2)), **{c: (c, (0,)) for c in ('airPocket', 'cables', 'outGlass', 'sunRun', 'candle', 'keepPlace', 'spoon')},
            mastFall=('stageFall', (0,)))  # accepted for the burning mast only, so the other fall in 8 keeps the old piece
# Cues whose sections follow one another. The player draws them, the title goes round in order: every pair can come.
ROWS = ('theme', 'victory', 'defeat', 'water'); TIERS = (('full', 'medium-high'), ('low', 'low'))
def build(out):
    assert not os.path.islink(out) and not any(os.path.islink(f'{out}/{f}') for _, f in TIERS), 'OUT is a link'
    from lib import bank
    shutil.rmtree(WORK, ignore_errors=True); os.makedirs(WORK); bank.WORK = WORK; bank.BUILT = WORK + '/audio'
    import pack
    from music import cues
    assert pack.OUT.startswith(WORK) and pack.OPUS.startswith(WORK)
    for cue, (src, which) in TAKE.items():
        os.makedirs(f'{WORK}/music/{cue}')
        for n, i in enumerate(which):
            s = json.load(open(f'{FROM}/{src}/{i}.json')); s['i'] = n; json.dump(s, open(f'{WORK}/music/{cue}/{n}.json', 'w'))
            for k in s['stems']: os.symlink(f'{FROM}/{src}/{i}.{k}.wav', f'{WORK}/music/{cue}/{n}.{k}.wav')
    cues.CUES = {c: (None, len(w), cues.CUES[s][2]) for c, (s, w) in TAKE.items()}; made = pack.music(); assert set(made) == set(TAKE)
    p = out + '/sounds.json'; man = json.load(open(p)); man['music'].update(made)
    for c in TAKE:
        for _, f in TIERS: shutil.copyfile(f'{pack.OUT}/{f}/{c}.bin', f'{out}/{f}/{c}.bin.new'); os.replace(f'{out}/{f}/{c}.bin.new', f'{out}/{f}/{c}.bin')
    open(p + '.new', 'w').write(json.dumps(man, separators=(',', ':'), sort_keys=True)); os.replace(p + '.new', p); print(len(made), 'cues in')
def heard(pack, cue, tier, folder):
    """Every section as the game decodes it, all layers open."""
    blob = open(f'{pack}/{folder}/{cue}.bin', 'rb').read(); L = []
    for s in json.load(open(pack + '/sounds.json'))['music'][cue]:
        parts = [sf.read(io.BytesIO(blob[a:a + n]), dtype='float32', always_2d=True) for a, n in s[tier].values()]; assert all(r == 48000 for _, r in parts)
        x = np.zeros((max(len(p) for p, _ in parts), 2)); [x.__setitem__(slice(0, len(p)), x[:len(p)] + p) for p, _ in parts]; L.append((x, round(s['len'] * 48000)))
    return L
db = lambda v: round(float(20 * np.log10(v + 1e-9)), 1)
def seam(a, n, b):
    """Section b begins n samples into a, and what still rings of a goes on under it, as in the player."""
    w = 24000; tail = np.zeros((w, 2)); t = a[n:n + w]; tail[:len(t)] = t; x = np.concatenate([a[n - w:n], tail + b[:w]]); d = np.abs(np.diff(x, axis=0)).max(1)
    # The step at the seam, against the largest steps the music itself makes in the tenth of a second around it.
    near = np.concatenate([d[w - 4800:w - 2], d[w + 1:w + 4800]]); r = lambda y: db(np.sqrt((y ** 2).mean())); return dict(step=db(d[w - 1]), usual=db(np.percentile(near, 99)), before=r(x[w - 9600:w]), after=r(x[w:w + 9600]))
def prove(base, out, *only):
    import pyloudnorm
    a, b = (json.load(open(p + '/sounds.json')) for p in (base, out)); sha = lambda p: hashlib.sha256(open(p, 'rb').read()).hexdigest(); wrong = []
    for c in sorted(set(a['music']) | set(b['music'])):
        if c in TAKE: continue
        if a['music'].get(c) != b['music'].get(c) or any(sha(f'{base}/{f}/{c}.bin') != sha(f'{out}/{f}/{c}.bin') for _, f in TIERS): wrong.append(c)
    same = len(a['music']) - len([c for c in TAKE if c in a['music']]); print(same - len(wrong), 'cues byte for byte as before, wrong:', wrong or 'none'); log = {}
    for c in only or TAKE:
        for tier, f in TIERS:
            row = {}
            for who, p in (('old', base), ('new', out)):
                if c not in json.load(open(p + '/sounds.json'))['music']: continue
                S = heard(p, c, tier, f); m = pyloudnorm.Meter(48000); row[who] = dict(seconds=[round(n / 48000, 3) for _, n in S], rings=[round((len(x) - n) / 48000, 2) for x, n in S], loudness=[round(m.integrated_loudness(x), 1) for x, _ in S], peak=[db(np.abs(x).max()) for x, _ in S])
                if c in ROWS: row[who]['seams'] = {f'{i}>{j}': seam(S[i][0], S[i][1], S[j][0]) for i in range(len(S)) for j in range(len(S)) if i != j}
                else: row[who]['first'] = db(np.abs(S[0][0][:48]).max()); row[who]['last'] = db(np.abs(S[0][0][-480:]).max())
            log.setdefault(c, {})[tier] = row
    # A part at a time: what the other parts have measured stays.
    kept = json.load(open(PAGE)) if only and os.path.exists(PAGE) else {}; json.dump({**kept, **log}, open(PAGE, 'w'), indent=1)
    for c, t in log.items():
        for tier, row in t.items():
            for who, r in row.items():
                worst = max(r['seams'].items(), key=lambda s: s[1]['step'] - s[1]['usual']) if 'seams' in r else ''; jump = max(r['seams'].items(), key=lambda s: abs(s[1]['after'] - s[1]['before'])) if 'seams' in r else (r['first'], r['last'])
                print(f"{c:10}{tier:5}{who:4}", r['seconds'], r['rings'][0], r['loudness'], r['peak'], worst, jump)
    return bool(wrong)
if __name__ == '__main__':
    todo, *at = sys.argv[1:] or ['']; sys.exit(dict(build=build, prove=prove)[todo](*at)) if todo in ('build', 'prove') else sys.exit(__doc__)
