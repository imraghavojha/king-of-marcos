"""Could you name the gun blind? Compares spectrum and envelope of every gun, the tail of every place, and what distance does.
python tools/audio/listen/guns.py OUT_DIR : prints tables and draws guns.png"""
import sys, os, json
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')); from lib.bank import *
import matplotlib; matplotlib.use('Agg'); import matplotlib.pyplot as plt
C = json.load(open(WORK + '/catalog.json')); out = sys.argv[1] if len(sys.argv) > 1 else '/tmp'
N = ['pistol', 'revolver', 'pumpShotgun', 'doubleBarrel', 'autoShotgun', 'huntingRifle', 'leverAction', 'carbine', 'battleRifle', 'fiftyCal', 'beltFed']; E = np.array([40, 80, 160, 315, 630, 1250, 2500, 5000, 10000, 18000])
takes = lambda id: [mono(load(f'{SFX}/{f}')) for f, _ in C[id]['files']]
def look(x):
    m = np.abs(x); on = int(np.argmax(m > m.max() * .1)); x = x[on:]; e = np.convolve(x ** 2, np.ones(96) / 96, 'same'); c = np.cumsum(x ** 2); c /= c[-1]; F = np.abs(np.fft.rfft(x[:int(.35 * SR)], 32768)) ** 2; f = np.fft.rfftfreq(32768, 1 / SR); band = np.array([10 * np.log10(F[(f >= a) & (f < b)].sum() + 1e-12) for a, b in zip(E[:-1], E[1:])]); band -= 10 * np.log10(F.sum())
    L = 10 * np.log10(e / e.max() + 1e-9); lv = lambda t: float(L[min(len(L) - 1, int(t * SR))]); below = np.nonzero(L[int(np.argmax(e)):] < -20)[0]
    return dict(band=band, cent=float(2 ** ((F * np.log2(np.maximum(f, 20))).sum() / F.sum())), t50=float(np.searchsorted(c, .5) / SR * 1000), t90=float(np.searchsorted(c, .9) / SR * 1000), d20=float(below[0] / SR * 1000) if len(below) else len(L) / SR * 1000, crest=float(20 * np.log10(np.abs(x).max() / np.sqrt((x[:int(.1 * SR)] ** 2).mean()))), env=[lv(t) for t in (.01, .025, .05, .1, .2)])
vec = lambda d: np.concatenate([d['band'] / 3, np.array(d['env']) / 5, [np.log2(d['cent']) * 2]])
G = {n: [look(x) for x in takes(f'gun.{n}.close')] for n in N if f'gun.{n}.close' in C}; mean = {n: np.mean([vec(d) for d in v], 0) for n, v in G.items()}
print(f"{'gun':14}{'centre Hz':>10}{'half ms':>9}{'90% ms':>8}{'-20dB ms':>9}{'crest':>7}   nearest other, distance / own spread")
for n, v in G.items():
    own = np.mean([np.linalg.norm(vec(d) - mean[n]) for d in v]); o = sorted((float(np.linalg.norm(mean[n] - mean[m])), m) for m in G if m != n)[0]; a = lambda k: np.mean([d[k] for d in v]); print(f"{n:14}{a('cent'):10.0f}{a('t50'):9.1f}{a('t90'):8.0f}{a('d20'):9.0f}{a('crest'):7.1f}   {o[1]:14}{o[0]:5.1f} / {own:.1f}")
# Leave one take out: which gun is it closest to?
ok = tot = 0; wrong = []
for n, v in G.items():
    for i, d in enumerate(v):
        c = {m: np.mean([vec(q) for j, q in enumerate(G[m]) if m != n or j != i], 0) for m in G}; g = min(c, key=lambda m: np.linalg.norm(vec(d) - c[m])); tot += 1; ok += g == n; wrong += [f'{n}>{g}'] if g != n else []
print(f'named right from one shot: {ok}/{tot}', wrong)
print('\ndistance: centre of the spectrum in Hz, energy above 2.5 kHz in dB, time to half the energy')
for n in G:
    r = []
    for l in ('close', 'mid', 'far'): v = [look(x) for x in takes(f'gun.{n}.{l}')]; r.append(f"{l} {np.mean([d['cent'] for d in v]):5.0f} {np.mean([10 * np.log10((10 ** (d['band'][6:] / 10)).sum()) for d in v]):6.1f} {np.mean([d['t50'] for d in v]):5.0f}ms")
    print(f'  {n:14}', ' | '.join(r))
print('\ntails: seconds to fall 30 dB, centre Hz'); P = ['room', 'library', 'stair', 'garage', 'gym', 'street', 'stadium', 'open']; T = {}
for t in ('small', 'rifle', 'shotgun', 'big'):
    r = []
    for p in P:
        x = takes(f'tail.{t}.{p}')[0]; e = np.convolve(x ** 2, np.ones(2400) / 2400, 'same'); L = 10 * np.log10(e / e.max() + 1e-9); i = int(np.argmax(e)); q = np.nonzero(L[i:] < -30)[0]; T[t, p] = (x, L[::480]); r.append(f"{p} {(q[0] if len(q) else len(L) - i) / SR:.2f}s {look(x)['cent']:.0f}")
    print(f'  {t:8}', ' | '.join(r))
fig, ax = plt.subplots(1, 3, figsize=(20, 6)); cm = plt.cm.tab20
for i, n in enumerate(G): ax[0].plot(np.sqrt(E[:-1] * E[1:]), np.mean([d['band'] for d in G[n]], 0), '-o', ms=3, c=cm(i), label=n); x = takes(f'gun.{n}.close')[0]; m = np.abs(x); x = x[int(np.argmax(m > m.max() * .1)):]; e = np.convolve(x ** 2, np.ones(240) / 240, 'same'); ax[1].plot(np.arange(len(e))[::48] / 48, 10 * np.log10(e / e.max() + 1e-6)[::48], c=cm(i), lw=1.2)
ax[0].set_xscale('log'); ax[0].set_ylim(-35, 0); ax[0].legend(fontsize=7, ncol=2); ax[0].set_title('close shots: spectrum'); ax[1].set_xlim(0, 300); ax[1].set_ylim(-50, 1); ax[1].set_title('close shots: envelope, ms')
for i, p in enumerate(P): L = T['rifle', p][1]; ax[2].plot(np.arange(len(L)) / 100, L, c=cm(i * 2), label=p)
ax[2].set_ylim(-60, 1); ax[2].legend(); ax[2].set_title('rifle tails by place, s'); fig.savefig(out + '/guns.png', dpi=60, bbox_inches='tight')
