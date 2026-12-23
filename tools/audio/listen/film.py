"""Checks the opening scene to the hundredth of a second. python tools/audio/listen/film.py DIR (made by scenes.mjs --scenes wake,skip)"""
import sys, re, os, numpy as np, soundfile as sf, scipy.signal as S
import matplotlib; matplotlib.use('Agg'); import matplotlib.pyplot as plt
D = sys.argv[1]; R = os.path.abspath(os.path.dirname(__file__) + '/../../..'); SR = 48000; START = .5
act = open(R + '/src/client/stage/film/scenes/wake-acting.ts').read(); V = {k: float(v) for k, v in re.findall(r'\b(RISE|CONTROL|CUT|CLOSE) = ([\d.]+)', act)}
x, _ = sf.read(D + '/wake.wav'); h = 240; n = len(x) // h; L = 10 * np.log10((x[:n * h] ** 2).reshape(n, h, 2).mean((1, 2)) + 1e-12); T = np.arange(n) * h / SR - START
lv = lambda a, b: float(10 * np.log10(np.mean(10 ** (L[(T >= a) & (T < b)] / 10)))); say = lambda *a: print(*a)
for t in (.25, 1.35, 2.45): i = np.nonzero((T > t - .1) & (L > lv(t, t + .6) - 12))[0][0]; say(f'buzz {t}: starts {T[i]:.3f}, {lv(t, t + .6):.1f} dB, before it {lv(t - .15, t - .02):.1f}')
for t, s in ((4.15, 2.0), (6.35, 1.45), (7.95, 1.35)): say(f'line {t}: {lv(t, t + s):.1f} dB')
say(f'cut at 9.30: {lv(9.2, 9.29):.1f} dB in the last word, {lv(9.36, 9.42):.1f} dB 60 ms later, {lv(9.5, 9.8):.1f} dB before the dogs')
stop = V['CONTROL'] - .12; say(f'dogs: {lv(9.95, stop):.1f} dB until {stop:.2f}')
for d in (.05, .1, .15, .2, .3, .5): say(f'   {d * 1000:.0f} ms after the stop: {lv(stop + d, stop + d + .03):.1f} dB')
say(f'silence {stop + .5:.1f}-{stop + 1.6:.1f}: {lv(stop + .5, stop + 1.6):.1f} dB; own steps {lv(V["CONTROL"] + 1.6, V["CONTROL"] + 3):.1f} dB'); say(f'after it, {stop + 4:.1f}-{stop + 8:.1f}: {lv(stop + 4, stop + 8):.1f} dB')
y, _ = sf.read(D + '/skip.wav'); f = lambda a, b: float(10 * np.log10((y[int((a + START) * SR):int((b + START) * SR)] ** 2).mean() + 1e-12)); say(f'skip at 6.80: {f(6.6, 6.78):.1f} dB before, {f(6.9, 7.0):.1f} dB 100 ms later, {f(8, 10.5):.1f} dB while the rest would have played')
fig, a = plt.subplots(2, 1, figsize=(18, 8), sharex=True); a[0].plot(T, L, lw=.7); a[0].set_ylim(-95, 0); a[0].grid(alpha=.3); fr, tt, Z = S.spectrogram(S.resample_poly(x.mean(1), 1, 3), 16000, nperseg=512, noverlap=256); a[1].pcolormesh(tt - START, fr[1:], 10 * np.log10(Z[1:] + 1e-12), vmin=-110, vmax=-40, cmap='magma', rasterized=True); a[1].set_yscale('log'); a[1].set_ylim(60, 8000)
for t in (.25, 1.35, 2.45, 3.08, 4.15, 6.35, 7.95, 9.3, 9.85, stop, V['CONTROL']): [q.axvline(t, c='c', lw=.6) for q in a]
fig.savefig(D + '/wake.png', dpi=60, bbox_inches='tight')
