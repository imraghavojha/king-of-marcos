"""Can every spoken line be understood, and does the rest step back without being noticed? Reads what play.mjs has written, or scenes.mjs --talk 1.
python tools/audio/listen/speech.py DIR...
For each line: how far it stands above everything else from 300 to 4000 Hz, where words are, over the loud half of its syllables. 6 dB is easy, 0 is work, below -3 words get lost.
"""
import glob, json, os, sys
import numpy as np
V = json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../../assets/built/audio/sounds.json')))['voice']
rows = []
for d in sys.argv[1:]:
    for f in sorted(glob.glob(d + '/*.json')):
        J = json.load(open(f)); M = np.array(J['meter'], float); n = M.shape[1] // 3; t = M[:, -1]; p = lambda bus, band=1: 10 ** (M[:, bus * 3 + band] / 10)
        own = 5 if n > 5 else 3; rest = sum(p(b) for b in range(n) if b != own)
        for kind, id, at, seconds in [('line' if e[2][:5] == 'line.' else 'friend', e[2], e[1], V[e[2]]['v'][2]) for e in J['log'] if e[0] == 'play' and e[2] in V and e[2].startswith(('line.', 'player:'))]:
            w = (t > at + .05) & (t <= at + seconds + .1)
            if w.sum() < 4: continue
            s, r = p(own)[w], rest[w]; loud = s >= np.median(s); snr = 10 * np.log10(s[loud].mean() / r[loud].mean()); worst = np.percentile(10 * np.log10(s[loud] / r[loud]), 20)
            rows.append((kind, snr, worst, 10 * np.log10(s[loud].mean()), 10 * np.log10(r[loud].mean()), f.split('/')[-1][:12], round(at), id))
for kind in ('line', 'friend'):
    R = [r for r in rows if r[0] == kind]
    if not R: continue
    a = np.array([r[1] for r in R]); print(f"{kind}: {len(R)}, middle {np.median(a):+.1f} dB, a tenth below {np.percentile(a, 10):+.1f}, under 0 dB {np.mean(a < 0) * 100:.0f}%, under -3 dB {np.mean(a < -3) * 100:.0f}%")
    for r in sorted(R, key=lambda r: r[1])[:8]: print('   %+5.1f dB (worst fifth %+5.1f)  speech %.0f, rest %.0f  %s at %d s  %s' % r[1:])
