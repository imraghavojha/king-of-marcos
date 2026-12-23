"""Gun sounds from The Free Firearm Sound Library (CC0): close, mid, far, tails per space, mechanics, suppressed."""
import os, sys, json, re
sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..'))
from concurrent.futures import ProcessPoolExecutor
from lib.bank import *
L = os.path.join(CACHE, 'guns/lib/Master Tracks'); SH = None
SRC = ('firearm-library',)
# weapon: (folders of recordings, class, body weight 0..1, low sweep Hz, pitch shift)
W = {
 'pistol': (['Walther PPQ'], 'small', .45, (170, 62), 0), 'revolver': (['1911', 'Smith & Wesson 642'], 'small', .75, (150, 48), -1.5),
 'pumpShotgun': (['Model 12', 'Nova'], 'shotgun', .95, (120, 38), -.5), 'doubleBarrel': (['Charles Daly'], 'shotgun', 1.0, (115, 34), -1.6), 'autoShotgun': (['Mossberg', 'Nova'], 'shotgun', .85, (130, 42), 0),
 'huntingRifle': (['Tikka', '1917'], 'rifle', .85, (140, 42), 0), 'leverAction': (['Marlin 336', 'Model 1894'], 'rifle', .75, (145, 46), 0), 'carbine': (['AR-15'], 'rifle', .6, (165, 58), 0),
 'battleRifle': (['SKS', 'AK-47'], 'rifle', .8, (145, 46), -.6), 'fiftyCal': (['Mosin Nagant'], 'big', 1.25, (105, 26), -4.0), 'beltFed': (['AK-47', 'SKS'], 'rifle', .85, (135, 44), -1.2),
}
# energy split sub / low / low-mid / mid / high, dB. Bigger guns lean lower, none loses its crack.
CLOSE = {'small': (-16, -8, -5, -4.5, -8), 'rifle': (-12, -6, -5, -5, -8.5), 'shotgun': (-10, -5, -5, -6, -9.5), 'big': (-8, -4.5, -5.5, -6.5, -10)}
def sheet():
    global SH
    if SH is None: SH = json.load(open(os.path.join(WORK, 'gunsheet.json')))
    return SH
def takes(folder, kind, maxd=2.6, mind=.7, gap=.5):
    """Single shots of one gun at one microphone distance, aligned on the crack."""
    out = []; d = sheet()
    for f in sorted(os.listdir(os.path.join(L, folder))):
        t = d.get(f[:-4], '')
        if folder[:6] != 'Marvel' and ('gunshot' not in t or kind not in t or 'burst' in t): continue
        x = load(os.path.join(L, folder, f)); clip = (np.abs(x) > .985).sum(); e = follow(mono(x), .0003, .05); pk = e.max(); k = 0; on = []
        while k < len(e):
            j = int(np.argmax(e[k:] > pk * .3))
            if e[k + j] <= pk * .3: break
            on.append(k + j); k += j + int(gap * SR)
        for a, b in zip(on, on[1:] + [len(x)]):
            y = x[max(0, a - 96):min(a + int(maxd * SR), b - int(.35 * SR))]
            if len(y) > mind * SR: out.append((clip > 20, hp(y, 28)))
    out.sort(key=lambda a: a[0]); return [y for _, y in out]
def thump(lo, hi, dur, n):
    t = np.arange(n) / SR; f = lo + (hi - lo) * np.exp(-t / (dur * .22)); return np.sin(2 * np.pi * np.cumsum(f) / SR + .6) * np.exp(-t / (dur * .38)) * np.minimum(1, t / .0008)
def crack(n, seed):
    """Supersonic snap: a single N-wave plus very short bright noise."""
    t = np.arange(n) / SR; w = np.zeros(n); q = int(.00035 * SR); w[:q * 2] = np.concatenate([np.linspace(1, 0, q), np.linspace(0, -1, q)]); return w + hp(noise(n, seed), 3500) * np.exp(-t / .0022) * .35

def weapon(a):
    name, (folders, cls, body, sweep, semi) = a; near, back, midd, far = [], [], [], []
    for f in folders: near += takes(f, 'near dist')[:4]; back += takes(f, 'behind')[:4]; midd += takes(f, 'mid dist')[:3]; far += takes(f, 'far dist')[:3]
    N_ = int((.62 if cls in ('shotgun', 'big') else .5) * SR); close = []
    for i in range(5):
        a, b = near[i % len(near)], back[(i * 2 + 1) % len(back)]; y = np.zeros((N_, 2)); s = semi + [0, .25, -.3, .15, -.15][i]
        for src, g in ((a, 1.0), (b, .55)):
            z = pitch(src, s) if abs(s) > .01 else src; z = z / np.abs(z).max(); y[:min(N_, len(z))] += z[:N_] * g
        cut = int(.125 * SR); g = np.ones(N_); g[cut:cut + 2400] = np.linspace(1, 0, 2400); g[cut + 2400:] = 0; y = y * g[:, None]  # stop before the range's own echo
        tb = np.arange(N_) / SR; bd = noise(N_, 40 + i, 2); bd = (lp(hp(bd, 110), 1500, 1)) * (np.minimum(1, tb / .004) * np.exp(-tb / (.035 + .035 * body)))[:, None]; y = y / np.abs(y).max() + bd / np.abs(bd).max() * .09
        y = shape(y / np.abs(y).max(), CLOSE[cls]); y = y / np.abs(y).max(); low = thump(sweep[1], sweep[0], .08 + .07 * body, N_) * .22 * body
        y = sat(y * 1.25 + low[:, None] + crack(N_, i)[:, None] * (.35 if cls in ('rifle', 'big') else .12), 1.6); y = comp(y, -12, 2, .003, .07); y = shape(y, CLOSE[cls], 24)
        close.append(fin(fade(norm(y, -.6), 0, .28 if cls != 'small' else .2), -9.5))
    put(f'gun.{name}.close', close, 'guns', src=SRC, stereo=True)
    mids = []
    for i in range(3):
        z = midd[i % len(midd)]; z = pitch(z, semi + .2 * i) if semi or i else z; z = z[:int(1.15 * SR)]; z = z / np.abs(z).max(); z = shape(mono(z), (-11, -5, -4, -6.5, -13)); z = z / np.abs(z).max() + thump(sweep[1], sweep[0] * .8, .2, len(z)) * .2 * body; mids.append(fin(fade(shape(lp(sat(z, 1.8), 9500, 1), (-10, -5, -4, -6.5, -13), 24), 0, .6), -10))
    put(f'gun.{name}.mid', mids, 'guns', src=SRC)
    fars = []
    for i in range(3):
        z = far[i % len(far)]; z = mono(pitch(z, semi * .7 - .4 * i) if semi or i else z); z = z / np.abs(z).max(); z = comp(z, -24, 3, .002, .2, 6); z = lp(shelf(z, 180, 4, False), 3200, 2); r = conv(fade(z[:int(.12 * SR)], 0, .04), space_ir('open')); q = np.zeros(int(2.4 * SR)); add(q, z, 0); add(q, mono(r), 0, 1.3 * np.abs(z).max() / (np.abs(r).max() + 1e-9) * .5); fars.append(fin(fade(shape(q, (-9, -3.5, -4, -12, -28)), .0005, 1.2), -12))
    put(f'gun.{name}.far', fars, 'guns', src=SRC)
    return name, len(near), len(back), len(midd), len(far)

TAILS = {'room': (-20, -9, -4, -5, -11), 'stair': (-18, -8, -4, -4.5, -11), 'street': (-13, -6, -3.5, -7, -15), 'stadium': (-11, -4.5, -3.5, -9, -20), 'open': (-9, -3.5, -4, -11, -24), 'gym': (-15, -6, -3.5, -6, -14), 'garage': (-13, -5, -3.5, -6, -14), 'library': (-18, -7, -3.5, -7, -15)}
def tails(_):
    """What the place does to a shot. Separate from the shot so the space can change between two rounds."""
    src = {'small': 'Walther PPQ', 'rifle': 'Tikka', 'shotgun': 'Model 12', 'big': 'Mosin Nagant'}; real = {}
    for c, f in src.items():
        nr = takes(f, 'near dist')[:2]; bh = takes(f, 'far dist')[:2]
        for sp, (d, h, tilt, g) in {'room': (.55, 110, 0, -17), 'stair': (1.7, 90, 2, -13), 'street': (1.5, 60, 0, -17), 'stadium': (3.4, 45, -2, -16), 'open': (2.8, 38, -3, -19), 'gym': (2.4, 60, 0, -14.5), 'garage': (2.6, 55, 1, -13.5), 'library': (1.1, 110, -2, -18)}.items():
            vs = []
            for i in range(2):
                z = st(nr[i % len(nr)])[:int(.12 * SR)]; z = fade(z / np.abs(z).max(), 0, .05); z = sat(z + thump(45, 140, .25, len(z))[:, None] * (.9 if c in ('big', 'shotgun') else .5), 1.6)
                y = conv(z, space_ir(sp)); y = hp(y, h); y = shelf(y, 3000, tilt); y = shape(y, TAILS[sp])
                if sp in ('street', 'stadium', 'open'):  # real outdoor decay, plus discrete slaps off buildings or stands
                    r = st(bh[i % len(bh)])[int(.12 * SR):]; r = fade(r / (np.abs(r).max() + 1e-9), .03, .5); y = y / np.abs(y).max(); add(y, r, int(.05 * SR), .5)
                    for dl, gg, cut in {'street': [(.085, .55, 5000), (.14, .4, 3800), (.23, .22, 2600)], 'stadium': [(.28, .5, 3000), (.47, .35, 2200), (.71, .2, 1600)], 'open': [(.62, .25, 1200), (1.1, .12, 800)]}[sp]: add(y, lp(pan(mono(z), .7 * (-1) ** int(dl * 100)), cut), int((dl + .01 * i) * SR), gg)
                y = y[:int(d * SR)]; y = fade(y, .006 if sp in ('room', 'stair', 'garage') else .02, d * .5); vs.append(fin(y, g + (2 if c == 'big' else 0), .2))
            put(f'tail.{c}.{sp}', vs, 'guns', src=SRC, stereo=True)
    return 'tails'

def suppressed(_):
    out = []; J = 'Marvel Suppressed .22 Handgun'; r = takes(J, '', mind=.2, gap=.25); b = takes('Walther PPQ', 'near dist')
    for i in range(4):
        n = int(.34 * SR); z = mono(r[i % len(r)])[:n]; z = z / np.abs(z).max(); bz = lp(mono(b[i % len(b)])[:n], 1500, 2); bz /= np.abs(bz).max(); t = np.arange(len(z)) / SR
        z = shape(z, (-22, -9, -5, -4, -7)); y = z / np.abs(z).max() * .8; y[:len(bz)] += bz * np.exp(-t[:len(bz)] / .035) * .4; y += bp(noise(len(y), i), 350, 2600, 1) * np.exp(-t / .03) * .18; out.append(fin(fade(y, 0, .15), -17))
    put('gun.suppressed.close', out, 'guns', src=SRC, stereo=True); put('gun.suppressed.far', [level_to(lp(mono(x), 1800), -20) for x in out], 'guns', src=SRC); return 'suppressed'

def mech(_):
    """Handling: magazines, slides, bolts, pumps, levers, hammers. Picked by the library's own descriptions."""
    d = sheet(); F = {k: f for f in os.listdir(L) for k in [x[:-4] for x in os.listdir(os.path.join(L, f))]}
    P = {'pistol': ('Walther PPQ', dict(magOut='unload|detatch loaded|detach loaded', magIn='insert loaded|^.*load mag$', rack='full rack|rack', dry='dry fire')), 'revolver': ('Smith & Wesson 642', dict(magOut='open cyl|open|eject', magIn='load|insert', rack='close|spin', dry='dry fire|cock')),
      'pumpShotgun': ('Model 12', dict(magIn='load|insert', rack='pump|rack|cycle', dry='dry')), 'doubleBarrel': ('Charles Daly', dict(magIn='load|insert', rack='rack|close|pump', dry='dry')), 'autoShotgun': ('Nova', dict(magIn='load|insert', rack='rack|pump|cycle', dry='dry')),
      'huntingRifle': ('Tikka', dict(magOut='unload|detach', magIn='insert|load', rack='full cycle|bolt', dry='dry')), 'leverAction': ('Marlin 336', dict(magIn='load|insert', rack='lever|cycle|rack', dry='dry')), 'carbine': ('AR-15', dict(magOut='detach loaded', magIn='insert loaded', rack='full rack loaded', dry='dry')),
      'battleRifle': ('SKS', dict(magIn='load|insert', rack='rack|bolt', dry='dry')), 'fiftyCal': ('Mosin Nagant', dict(magIn='load|insert', rack='full cycle|bolt', dry='dry')), 'beltFed': ('AK-47', dict(magOut='detach|unload', magIn='insert empty|round into', rack='bolt|rack|slide|charg', dry='dry'))}
    log = []
    for w, (f, m) in P.items():
        for k, rx in m.items():
            vs = []
            for i in sorted([i for i in F if F[i] == f], key=lambda s: int(s.split('_')[1])):
                t = d.get(i, '').split(',')[-1].strip().lower()
                if re.search(rx, t) and 'gunshot' not in d.get(i, '') and not (k == 'magIn' and 'unload' in t) and len(vs) < 3:
                    x = load(os.path.join(L, f, i + '.wav'), mono=True); x = hp(x, 90); e = follow(x, .002, .1); p = int(np.argmax(e)); a = max(0, p - int(.9 * SR)); y = trim(x[a:p + int(1.0 * SR)], -34, .02, .12)
                    if w in ('beltFed', 'fiftyCal'): y = pitch(y, -4)
                    vs.append(fin(fade(shelf(comp(y / np.abs(y).max(), -20, 2.5, .002, .08), 4000, 2), .004, .05), -20)); log.append(f'{w}.{k}: {t} {len(y)/SR:.2f}s')
            if vs: put(f'mech.{w}.{k}', vs, 'guns', src=SRC)
    return '\n'.join(log)
def run(a): return {'w': weapon, 't': tails, 's': suppressed, 'm': mech}[a[0]](a[1])
if __name__ == '__main__':
    only = sys.argv[1:]; jobs = [('w', i) for i in W.items()] + [('t', 0), ('s', 0), ('m', 0)]; jobs = [j for j in jobs if not only or j[0] in only]
    with ProcessPoolExecutor(5) as ex:
        for r in ex.map(run, jobs): print(r, flush=True)
