"""Read playthroughs made by play.mjs and look for what a player would notice.
python tools/audio/listen/report.py DIR [mission ...] : prints findings, writes <mission>.png and <mission>.events.csv beside each WAV."""
import json, os, sys, glob, collections
import numpy as np, scipy.signal as S, soundfile as sf
import matplotlib; matplotlib.use('Agg'); import matplotlib.pyplot as plt
SR = 48000
def k_weight(x):
    a = S.lfilter([1.53512485958697, -2.69169618940638, 1.19839281085285], [1, -1.69065929318241, .73248077421585], x, axis=0)
    return S.lfilter([1, -2, 1], [1, -1.99004745483398, .99007225036621], a, axis=0)
def loud(p, win, hop):
    """Loudness over `win` seconds every `hop`, from power in 0.1 s blocks."""
    n = int(win * 10); h = int(hop * 10); c = np.concatenate([[0], np.cumsum(p)]); i = np.arange(0, max(1, len(p) - n + 1), h); return i / 10 + win, -.691 + 10 * np.log10((c[i + n if len(p) >= n else -1] - c[i]) / n + 1e-10)
def integrated(p):
    n = 4; b = np.convolve(p, np.ones(n) / n, 'valid'); L = -.691 + 10 * np.log10(b + 1e-10); g = b[L > -70]
    if not len(g): return -70
    r = -.691 + 10 * np.log10(g.mean()) - 10; g = g[-.691 + 10 * np.log10(g) > r]; return -.691 + 10 * np.log10(g.mean())
def spans(mask, t, least):
    out = []; a = None
    for i, m in enumerate(list(mask) + [False]):
        if m and a is None: a = i
        if not m and a is not None:
            if t[min(i, len(t) - 1)] - t[a] >= least: out.append((round(float(t[a]), 1), round(float(t[min(i, len(t) - 1)]), 1)))
            a = None
    return out
db = lambda p: 10 * np.log10(np.asarray(p) + 1e-12)

def study(base):
    d = json.load(open(base + '.json')); x, _ = sf.read(base + '.wav', dtype='float32'); n = len(x) // 4800
    p = (k_weight(x)[:n * 4800] ** 2).reshape(n, 4800, 2).mean(1).sum(1); ts, st = loud(p, 3, .5); tm, mo = loud(p, .4, .1); f = {}; f['seconds'] = round(len(x) / SR); f['won'] = d['won']; f['at'] = d['at']
    f['lufs'] = round(integrated(p), 1); live = st[st > -60]; f['range p10-p95'] = [round(float(v), 1) for v in np.percentile(live, [10, 95])]
    tp = max(np.abs(S.resample_poly(x[i:i + SR * 5], 4, 1, axis=0)).max() for i in range(0, len(x), SR * 5)); f['true peak'] = round(20 * np.log10(tp + 1e-9), 1); f['clipped samples'] = d['clipped']
    end = len(x) / SR - 5; f['silent'] = [s for s in spans(mo < -52, tm - .4, .8) if s[0] > 1 and s[0] < end]
    # flat: half a minute in which short-term loudness stays inside 3 LU while it is loud
    w = 60; flat = np.array([np.ptp(np.percentile(st[max(0, i - w):i + 1], [5, 95])) < 3 and st[i] > -24 if i >= w else False for i in range(len(st))]); cover = np.zeros(len(st), bool); [cover.__setitem__(slice(max(0, i - w), i + 1), True) for i in np.nonzero(flat)[0]]; f['flat loud'] = spans(cover, ts, 1)
    f['flat loud share'] = round(float(cover.mean()), 2)
    M = np.array(d['meter']); mt = M[:, -1]; P = 10 ** (M[:, :-1] / 10).reshape(len(M), -1, 3); at = lambda t, dur: slice(np.searchsorted(mt, t + .02), max(np.searchsorted(mt, t + .02) + 1, np.searchsorted(mt, t + dur + .1)))
    # One row per sound: kind, time, name, take, gain, bus, flags, distance or time left, loudness in bands, length
    L = d['log']; plays = [e for e in L if e[0] == 'play']; E = [dict(t=e[1], id=e[2], take=e[3], gain=e[4], bus=e[5], flags=e[6], d=e[7], band=[e[4] + v for v in e[8]], len=e[9]) for e in plays]
    for e in E: e['lv'] = float(db(sum(10 ** (v / 10) for v in e['band'])))
    who = collections.Counter()
    for e in E: who[e['id']] += 10 ** (e['lv'] / 10) * min(e['len'], .4)
    for e in L:
        if e[0] == 'held': who['~' + e[2]] += sum(10 ** ((e[4] + v) / 10) for v in e[8]) * .5
    tot = sum(who.values()); f['energy goes to'] = [(i, f'{v / tot:.0%}') for i, v in who.most_common(10)]; f['slow frames'] = [(m[0], m[2]) for m in d['marks'] if m[1] == 'slow frame'][:6]
    f['plays'] = len(E); f['dropped'] = d['dropped']
    heard = [e for e in E if e['lv'] > -46]; last = {}; rep = collections.Counter(); group = collections.Counter()
    for e in heard:
        group[e['id']] += 1; k = (e['id'], e['take'])
        if k in last and .06 < e['t'] - last[k] < 2: rep[e['id']] += 1
        last[k] = e['t']
    f['same take within 2 s'] = sum(rep.values()); f['worst repeats'] = [(i, c, f'{c / group[i]:.0%}') for i, c in rep.most_common(8)]
    # Speech against music, and against everything else, in the band where words live
    sp = [e for e in E if e['id'].startswith('line.')]; rows = []
    for e in sp:
        s = at(e['t'], e['len']); v = db(P[s, 3, 1].mean()); own = e['flags'] & 1 and v < -60; v = e['band'][1] if own else v; mu = db(P[s, 2, 1].mean()); o = P[s][:, [0, 1], 1].sum(1); vv = P[s, 3, 1]; on = vv > vv.max() * .02; cov = float(np.mean(vv[on] > o[on] * .5)) if on.any() else 1.0; rows.append((e['t'], e['id'], v - mu, cov))
    f['speech over music, median and worst'] = [round(float(np.median([r[2] for r in rows])), 1), round(float(min(r[2] for r in rows)), 1)] if rows else None
    f['lines less than 6 dB over music'] = [(r[0], r[1][5:40], round(float(r[2]), 1)) for r in rows if r[2] < 6]; f['share of each line heard over the fight, mean and worst'] = [round(float(np.mean([r[3] for r in rows])), 2), round(float(min(r[3] for r in rows)), 2)] if rows else None; f['lines half lost'] = [(r[0], r[1][5:40], round(r[3], 2)) for r in rows if r[3] < .5]
    f['lines not spoken'] = sum(m[1] == 'line' for m in d['marks']) - len(sp)
    re = [e for e in E if e['id'].startswith('mech.') and e['flags'] & 1 and e['lv'] > -60]; r = []
    for e in re: s = at(e['t'], .1); r.append(max(e['band'][k] - db(P[s, 2, k].mean()) for k in (1, 2)))
    f['reload over music, median and worst tenth'] = [round(float(np.median(r)), 1), round(float(np.percentile(r, 10)), 1)] if r else None
    # Sounds stopped while they were still clearly audible
    mu = db(P[:, 2].sum(1)); fx = db(P[:, [0, 1]].sum((1, 2))); f['music louder than the world'] = f'{np.mean(mu > fx):.0%}'; f['no music'] = f'{np.mean(mu < -65):.0%}'
    # A drop of 18 dB inside 60 ms from an audible level with nothing louder just before; a step the waveform cannot make by itself
    m = np.sqrt((x ** 2).mean(1)); q = np.sqrt(np.add.reduceat(m ** 2, np.arange(0, len(m), 480)) / 480); L10 = 20 * np.log10(q + 1e-6); before = S.medfilt(L10, 21); after = np.roll(before, -14); drops = np.nonzero((np.roll(before, 14) > -38) & (before - after > 18))[0] / 100; talk = db(P[:, 3].sum(1)); dd = [round(float(t), 2) for i, t in enumerate(drops) if (i == 0 or t - drops[i - 1] > .3) and t < end and talk[at(t - .25, .3)].max() < -35]; f['sudden cuts'] = dd[:12]
    c = x.mean(1); d2 = np.abs(np.diff(c, 2)); hot = np.nonzero(d2 > .015)[0]; ck = []
    for i in hot:  # one step that stands far above everything within 3 ms on both sides
        if 200 < i < len(d2) - 200 and (not ck or i - ck[-1] > 2400):
            around = np.concatenate([d2[i - 150:i - 4], d2[i + 5:i + 150]])
            if d2[i] > 10 * around.max(): ck.append(int(i))
    f['clicks'] = len(ck); f['click times'] = [round(i / SR, 2) for i in ck[:8]]
    # Pictures
    fig, ax = plt.subplots(3, 1, figsize=(20, 11), sharex=True, gridspec_kw=dict(height_ratios=[3, 3, 2], hspace=.05)); ax[0].plot(ts, st, 'k', lw=1.4, label='short-term LUFS'); ax[0].plot(mt, S.medfilt(db(P[:, 2].sum(1)), 5), c='tab:purple', lw=.8, label='music dB'); ax[0].plot(mt, S.medfilt(fx, 5), c='tab:orange', lw=.5, alpha=.7, label='world and guns dB'); v = db(P[:, 3].sum(1)); ax[0].plot(mt, np.where(v > -55, v, np.nan), c='tab:green', lw=1, label='voices dB'); ax[0].set_ylim(-62, -5); ax[0].grid(alpha=.3); ax[0].legend(loc='lower right', ncol=4); ax[0].set_title(f"{d['id']}   {f['lufs']} LUFS   {f['seconds']} s")
    dec = S.resample_poly(c, 1, 3); fr, tt, Z = S.spectrogram(dec, 16000, nperseg=1024, noverlap=0); ax[1].pcolormesh(tt[::2], fr[2:], 10 * np.log10(Z[2:, ::2] + 1e-11), vmin=-95, vmax=-35, cmap='magma', rasterized=True); ax[1].set_yscale('log'); ax[1].set_ylim(40, 8000)
    kinds = ['gun.', 'imp.', 'v:', 'line.', 'mech.', 'foot.', 'warn.', 'player']; [ax[2].plot([e['t'] for e in E if e['id'].startswith(kd) and e['lv'] > -50], [i] * sum(e['id'].startswith(kd) and e['lv'] > -50 for e in E), '|', ms=9) for i, kd in enumerate(kinds)]; ax[2].set_yticks(range(len(kinds) + 1)); ax[2].set_yticklabels(kinds + ['music']); ax[2].set_ylim(-1, len(kinds) + 1.6)
    for t, kd, w in d['marks']:
        if kd == 'goal': [a.axvline(t, c='c', lw=.6, alpha=.6) for a in ax]; ax[0].text(t, -7, w[:26], rotation=90, fontsize=7, va='top')
        if kd == 'music': ax[2].text(t, len(kinds), w, fontsize=7, rotation=25)
    fig.savefig(base + '.png', dpi=70, bbox_inches='tight'); plt.close(fig)
    with open(base + '.events.csv', 'w') as o:
        o.write('seconds,what,name,take,level_db,bus,metres\n'); rows = [(e['t'], 'sound', e['id'], e['take'], round(e['lv'], 1), e['bus'], e['d']) for e in E] + [(e[1], 'loop', e[2], e[3], round(float(db(sum(10 ** ((e[4] + v) / 10) for v in e[8]))), 1), e[5], e[7]) for e in d['log'] if e[0] == 'loop'] + [(m[0], m[1], str(m[2]).replace(',', ';'), '', '', '', '') for m in d['marks']]
        [o.write(','.join(map(str, r)) + '\n') for r in sorted(rows, key=lambda r: r[0])]
    json.dump(f, open(base + '.findings.json', 'w'), indent=1, default=float); return d['id'], f
if __name__ == '__main__':
    from concurrent.futures import ProcessPoolExecutor
    B = [b[:-4] for b in sorted(glob.glob(sys.argv[1] + '/*.wav')) if os.path.exists(b[:-4] + '.json') and (len(sys.argv) < 3 or os.path.basename(b)[:2] in sys.argv[2:])]
    with ProcessPoolExecutor(3) as ex:
        for id, f in ex.map(study, B): print('\n##', id); [print(f'  {k}: {v}') for k, v in f.items()]
