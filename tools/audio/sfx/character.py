"""Gives every gun its own voice. guns.py cuts and cleans the recordings; here each weapon gets its length, weight, bark, action and crack.
The same traits go into the middle and far recordings, where the crack arrives before the boom. Runs after guns.py.
python sfx/character.py [gun ...]"""
from guns import *
from lib.bank import _mp
from kitbag import modal, lay, nz
from takes import first
E9 = np.array([40, 80, 160, 315, 630, 1250, 2500, 5000, 10000, 18000]); MID9 = np.sqrt(E9[:-1] * E9[1:]); k = lambda n: np.arange(n) / SR
def nine(x): F = np.abs(np.fft.rfft(mono(x), 32768)) ** 2; f = np.fft.rfftfreq(32768, 1 / SR); b = np.array([F[(f >= a) & (f < c)].sum() for a, c in zip(E9[:-1], E9[1:])]); return 10 * np.log10(b / b.sum() + 1e-12)
def tune(x, target, limit=18):
    """Move the balance over nine bands to `target`, minimum phase, so the attack stays an attack."""
    t = np.array(target, float); t -= 10 * np.log10((10 ** (t / 10)).sum())
    for _ in range(4):
        g = np.clip(t - nine(x), -limit, limit); n = 2 ** int(np.ceil(np.log2(len(x) * 2 + 32768))); f = np.fft.rfftfreq(n, 1 / SR); P = _mp(db(np.interp(np.log(np.maximum(f, 20)), np.log(MID9), g)))
        X = np.fft.rfft(x, n, axis=0); x = np.fft.irfft(X * (P if X.ndim == 1 else P[:, None]), n, axis=0)[:len(x)]; limit *= .7
    return x
# balance over nine bands; length ms (time constant after the first 6 ms); thump Hz from, to, ms, amount; bark Hz low, high, ms, amount;
# crack 0-1; action: sound, ms after, dB, semitones; ring: partials Hz, ms, amount; second report ms, amount
W = {
 'pistol': dict(eq=(-21, -14, -11, -9, -7, -6, -8, -11, -16), tau=15, thump=(190, 110, 22, .25), bark=(900, 3200, 9, .35), crack=.12, act=('pistol.magOut', 38, -13, 4), semi=1),
 'revolver': dict(eq=(-17, -10, -8, -5, -6, -10, -13, -16, -21), tau=38, thump=(165, 80, 45, .4), bark=(420, 1100, 30, .5), crack=.18, ring=((640, 1010), 60, .10), semi=-2),
 'pumpShotgun': dict(eq=(-9, -4, -6, -10, -11, -12, -15, -19, -25), tau=52, thump=(120, 52, 90, .8), bark=(160, 520, 40, .5), crack=.03, semi=-2),
 'doubleBarrel': dict(eq=(-5.5, -4, -7.5, -12, -12, -13, -15, -20, -26), tau=80, thump=(95, 38, 150, 1.0), bark=(110, 380, 70, .6), crack=.03, second=(13, .75), ring=((2350, 3720), 70, .05), semi=-4),
 'autoShotgun': dict(eq=(-13, -7, -6, -9, -8, -7.5, -10, -14, -20), tau=30, thump=(140, 70, 50, .6), bark=(200, 900, 20, .4), crack=.03, act=('autoShotgun.rack', 34, -7, -1), semi=0),
 'huntingRifle': dict(eq=(-15, -8, -7, -11, -12, -10, -7.5, -6.5, -9.5), tau=85, thump=(135, 58, 130, .6), bark=(140, 420, 90, .4), crack=1.0, semi=0),
 'leverAction': dict(eq=(-15, -9, -5, -5, -9, -13, -15, -18, -23), tau=55, thump=(170, 88, 70, .5), bark=(260, 620, 60, .6), crack=.3, ring=((312, 505), 80, .12), semi=-2),
 'carbine': dict(eq=(-24, -18, -14, -8, -4.5, -5.5, -8.5, -11, -15), tau=17, thump=(210, 130, 18, .15), bark=(800, 1900, 14, .55), crack=.55, ring=((2980, 4420), 55, .06), act=('carbine.rack', 30, -12, 5), semi=2),
 'battleRifle': dict(eq=(-12, -6.5, -4.5, -8, -11, -9.5, -11, -14, -18), tau=42, thump=(150, 66, 75, .8), bark=(220, 700, 40, .4), crack=.6, act=('battleRifle.rack', 48, -6, -5), ring=((705, 1130), 45, .10), semi=-1),
 'fiftyCal': dict(eq=(-4, -4.5, -8, -11, -13, -13.5, -13, -14, -17), tau=130, thump=(82, 28, 260, 1.4), bark=(90, 320, 160, .8), crack=.8, second=(42, .35), semi=-5),
 'beltFed': dict(eq=(-18, -11, -7, -6.5, -7, -10, -10, -8, -10), tau=19, thump=(165, 96, 30, .5), bark=(350, 1000, 18, .5), crack=.35, act=('beltFed.rack', 24, -8, 3), ring=((5200, 6850, 8400), 40, .07), semi=0),
}
import guns; FOLD = guns.W
def body(n, w, i, stretch=1.0):
    """The parts a microphone two metres away cannot give: weight, bark and the ring of the metal."""
    t = k(n); a, b, ms, g = w['thump']; y = thump(b, a, ms / 1000 * 2.4 * stretch, n) * g * .5; lo, hi, ms, g = w['bark']; z = bp(noise(n, i + 7), lo, hi, 1) * np.minimum(1, t / .0012) * np.exp(-t / (ms / 1000 * stretch)); y = y + z / np.abs(z).max() * g * .45
    if 'ring' in w: fs, ms, g = w['ring']; y = y + sum(np.sin(2 * np.pi * f * (1 + .004 * i) * t + j) * np.exp(-t / (ms / 1000)) for j, f in enumerate(fs)) * g
    return y
def voice(name):
    w = W[name]; folders = FOLD[name][0]; near, back, midd, far = [], [], [], []
    for f in folders: near += takes(f, 'near dist')[:5]; back += takes(f, 'behind')[:4]; midd += takes(f, 'mid dist')[:3]; far += takes(f, 'far dist')[:3]
    n = int((.16 + w['tau'] / 1000 * 4.2) * SR); t = k(n); env = np.where(t < .006, 1, np.exp(-(t - .006) / (w['tau'] / 1000))); close = []
    act = [mono(x) for x in first('mech.' + w['act'][0])[0]] if 'act' in w else []
    for i in range(14 if name in ('pistol', 'carbine', 'beltFed', 'battleRifle', 'autoShotgun') else 8):
        r = np.random.default_rng(i * 31 + len(name)); y = np.zeros((n, 2)); s = w['semi'] + r.uniform(-.35, .35)
        for src, g in ((near[i % len(near)], 1.0), (back[(i * 3 + 1) % len(back)], .5)): z = pitch(src, s); z = st(z / np.abs(z).max()); y[:min(n, len(z))] += z[:n] * g
        y = y / np.abs(y).max() * env[:, None]; b = body(n, w, i)
        if 'second' in w: ms, g = w['second']; d = int(ms / 1000 * SR * r.uniform(.85, 1.15)); q = np.zeros_like(y); q[d:] = np.roll(y, 0, 0)[:-d]; y = y + q * g; b[d:] += b[:-d].copy() * g * .8
        y = tune(sat(y * 1.2 + b[:, None], 1.5), w['eq']); y = y / np.abs(y).max(); c = crack(n, i)[:, None] * w['crack'] * .8; y = y + c
        if act: id_, ms, g, p = w['act']; a = pitch(act[i % len(act)], p + r.uniform(-.5, .5))[:int(.13 * SR)]; a = hp(a, 500); m = np.abs(a); a = a[max(0, int(np.argmax(m > m.max() * .2)) - 24):][:int(.07 * SR)] / (m.max() + 1e-9); add(y, st(fade(a, .0005, .04)), int(ms / 1000 * SR * r.uniform(.92, 1.08)), db(g - 8))
        close.append(fin(fade(tune(y, w['eq'], 8), 0, min(.1, n / SR * .4)), -9.5))
    put(f'gun.{name}.close', close, 'guns', src=SRC, stereo=True)
    # Away from the muzzle the bullet's own crack comes first, then the boom, with less and less top. Slow bullets have no crack.
    fast = w['crack'] >= .3; e = np.array(w['eq'], float)
    def away(src, lead, slope, cut, tail, snap, L, i, dur):
        z = mono(pitch(src, w['semi'] * .8 + (i - 1) * .3)); z = z[:int(dur * SR)] / np.abs(z).max(); z = np.pad(z, (0, max(0, int(dur * SR) - len(z)))); q = k(len(z)); z = z * np.exp(-np.maximum(0, q - .02) / tail) + body(len(z), w, i, 1.5) * .8 * np.exp(-q / tail); z = tune(z, e - slope * np.maximum(0, np.arange(9) - 2), 20); z = lp(z / np.abs(z).max(), cut, 1); d = int(lead * SR) if fast else 0; y = np.zeros(len(z) + d); y[d:] = z
        if fast: m = min(len(y), int(.05 * SR)); y[:m] += lp(crack(m, i + 3), cut * 3.2, 1) * snap
        return y
    put(f'gun.{name}.mid', [fin(fade(away(midd[i % len(midd)], .042 + .004 * i, 1.0, 6500, .16 + w['tau'] / 500, .75 * w['crack'] ** .5, -10, i, .75), 0, .3), -10) for i in range(5)], 'guns', src=SRC)
    fars = []
    for i in range(5):
        y = away(far[i % len(far)], .14 + .012 * i, 2.1, 1900, .3 + w['tau'] / 260, .30 * w['crack'] ** .5, -13, i, 1.3); r_ = mono(conv(y[:int(.4 * SR)], space_ir('open')))[:int(2.2 * SR)]; q = np.zeros(int(2.3 * SR)); add(q, y, 0); add(q, r_, 0, .30 * np.abs(y).max() / (np.abs(r_).max() + 1e-9)); fars.append(fin(fade(q, 0, .8), -13))
    put(f'gun.{name}.far', fars, 'guns', src=SRC); print(name, len(near), len(midd), len(far), f'{n / SR:.2f}s', flush=True)
if __name__ == '__main__':
    for g in sys.argv[1:] or W: voice(g)
