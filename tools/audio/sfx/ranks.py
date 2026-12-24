"""Three hundred men, far off and close, made from nothing: a throat is a train of pulses and four resonances, a crowd is very many of them.
Hush, murmur, roar and panic for what stands behind the first rows, the "Ho!" of the ranks, the drum it falls on. No recording is used, so there is nothing to credit.
Runs alone, on any machine. python sfx/ranks.py [far turns drum wall]     then pack.py sfx"""
from acts import *
VOWEL = dict(a=(740, 1180, 2550, 3400), o=(470, 830, 2450, 3250), e=(440, 1820, 2560, 3450), i=(290, 2180, 2900, 3600), u=(310, 720, 2300, 3200))
def throat(vowels, d, f0, effort, seed):
    """One man, one breath. effort 0 mutters, 1 shouts at the top of his lungs. f0: pitch at even points of the breath."""
    r = R(seed); n = int(d * SR); t = np.linspace(0, 1, n); f = np.interp(t, np.linspace(0, 1, len(f0)), f0) * (1 + .012 * np.interp(k(d) * 37, np.arange(int(d * 37) + 3), r.standard_normal(int(d * 37) + 3))) * (1 + .015 * np.sin(2 * np.pi * r.uniform(4, 6.5) * k(d)))
    ph = np.cumsum(f) / SR; open_ = .62 - .3 * effort; q = ph % 1; g = np.where(q < open_, np.sin(np.pi * q / open_) ** 2, 0); src = np.diff(g, prepend=0) * SR / 900
    src = lp(src, 900 + 5200 * effort, 1) + noise(n, seed) * (.02 + .05 * effort) * (.3 + g); size = r.uniform(.9, 1.1); y = np.zeros(n); m = len(vowels); w = np.clip(1 - np.abs(t[:, None] * max(1, m - 1) - np.arange(m)), 0, 1) if m > 1 else np.ones((n, 1))
    for j, v in enumerate(vowels):
        fs = np.array(VOWEL[v]) * size * np.array([1 + .16 * effort, 1 + .04 * effort, 1, 1]); y += w[:, j] * sum(bp(src, x * (1 - b), x * (1 + b), 1) * a for x, b, a in zip(fs, (.12, .07, .05, .05), (1, .6 + .35 * effort, .3 + .6 * effort, .12 + .4 * effort)))
    return unit(hp(np.tanh(unit(y) * (1 + 2.2 * effort)), 70, 2))
def shaped(x, a, z): n = len(x); t = np.arange(n) / SR; return x * np.minimum(1, t / a) * np.minimum(1, (n / SR - t) / z)
def word(seed):
    """What a man mutters to his neighbour: no word of any language, two to six syllables."""
    r = R(seed); base = r.uniform(88, 142); y = []; m = int(r.integers(2, 7))
    for i in range(m):
        d = r.uniform(.09, .21); fall = 1.12 - .24 * i / m
        x = shaped(throat([str(r.choice(list('aaeeoiu')))] + ([str(r.choice(list('aeo')))] if r.random() < .3 else []), d, [base * fall * r.uniform(.95, 1.1), base * fall * r.uniform(.9, 1.02)], r.uniform(.05, .35), seed * 31 + i), .018, .04) * r.uniform(.5, 1)
        if r.random() < .5: x = np.concatenate([nz(.03, .012, 1500, 6500, seed + i) * .25, x])
        y += [x, np.zeros(int(r.uniform(.005, .06) * SR))]
    return np.concatenate(y)
def shout(seed, hi=1.0):
    r = R(seed); b = r.uniform(165, 290) * hi; d = r.uniform(.45, 1.5); return shaped(throat([str(q) for q in r.choice(list('aaaeoo'), r.integers(1, 4))], d, [b * .82, b * r.uniform(1.05, 1.3), b * r.uniform(.95, 1.2), b * .72], r.uniform(.75, 1), seed), .03, .16)
def scream(seed):
    r = R(seed); b = r.uniform(300, 520); d = r.uniform(.35, 1.1); x = throat([str(q) for q in r.choice(list('aaei'), 2)], d, [b * .8, b * 1.25, b * r.uniform(.9, 1.35), b * .75], 1, seed); return shaped(unit(x + .35 * bp(noise(len(x), seed), 900, 4200, 1) * np.abs(x)), .02, .12)
def ho(seed, late=.022):
    """H, and the vowel on the chest. The mouth is open before the voice is there."""
    r = R(seed); b = r.uniform(105, 178); d = r.uniform(.3, .46); x = shaped(throat(['o', 'o', 'u'], d, [b * 1.16, b * 1.1, b * .8], r.uniform(.7, 1), seed), .012, .13); h = bp(noise(int(.07 * SR), seed), 500, 2600, 1) * bell(k(.07), .045, .018); return lay((unit(h), -13), (x, 0, .045))
POOL = {}
def pool(name, f, n):
    if name not in POOL: POOL[name] = [unit(f(i + 1)) for i in range(n)]
    return POOL[name]
def men(src, d, rate, seed, gain=(-14, 0), p=(-3, 2), cut=(1200, 4200), shape=None):
    """Each entry another man at another distance."""
    r = R(seed); y = np.zeros(int(d * SR)); m = int(rate * d); at = np.sort(r.uniform(0, d, m))
    ready = [lp(pitch(src[r.integers(len(src))], r.uniform(*p)), r.uniform(*cut), 1) for _ in range(min(m, 170))]
    for t in at:
        g = r.uniform(*gain) + (20 * np.log10(max(1e-3, shape(t / d))) if shape else 0); add(y, ready[r.integers(len(ready))], int(t * SR), db(g))
    return y[:int(d * SR)]
def distance(y, cut, wet=.5):
    """A field away: the top is gone, and the houses give it back."""
    x = lp(y, cut, 1); w = mono(conv(x, space_ir('street')))[:len(y)]; return unit(x) + wet * unit(w)
L = 9.0
def far():
    w, s, c = pool('word', word, 60), pool('shout', shout, 50), pool('scream', scream, 36); steps = [lp(lay((knock([92, 170, 330], .16, i, .03), 0), (unit(nz(.08, .02, 300, 2600, i)), -4)), 1800, 1) for i in range(10)]; kit = [unit(knock([1900, 2700, 4100, 5600], .12, i, .02)) for i in range(10)]
    # They hold their breath: three hundred coats, a buckle, one who coughs, and the air that so many bodies push about.
    def hush(i): d = L + 1; return distance(cl(d, i) * .9 + men(kit, d, 3, i, (-26, -14), (-3, 3)) + men(steps, d, 4, i + 9, (-22, -10)) + men(w, d, .9, i + 5, (-22, -14)), 2600, .3)
    def cl(d, i): return unit(lp(noise(int(d * SR), i), 700, 1)) * .16 * wander(d, 1.4, i, .4, 1) + .12 * unit(bp(noise(int(d * SR), i + 1), 900, 3200, 1) * wander(d, 7, i + 2) ** 3)
    def murmur(i): d = L + 1; return distance(men(w, d, 58, 20 + i, (-15, -2), (-4, 1), (700, 2600)) + men(steps, d, 16, 24 + i, (-22, -10)) + men(kit, d, 7, 26 + i, (-26, -14)), 1900) * wander(d, .9, i, .72, 1)
    def roar(i): d = L + 1; return distance(men(s, d, 62, 40 + i, (-11, 0), (-4, 2), (1300, 4600)) + men(w, d, 20, 44 + i, (-12, -4)) + .5 * men(steps, d, 60, 46 + i, (-14, -4)) + men(kit, d, 16, 48 + i, (-20, -9)), 2700) * wander(d, .7, i, .7, 1)
    def panic(i): d = L + 1; return distance(men(c, d, 26, 60 + i, (-12, 0), (-4, 3), (1500, 5200)) + men(s, d, 24, 64 + i, (-10, -1), (0, 5)) + men(steps, d, 130, 66 + i, (-10, 0), (0, 5)) + men(kit, d, 22, 68 + i, (-18, -7)), 3000) * wander(d, 1.3, i, .55, 1)
    for n, f, lv, bal in (('hush', hush, -33, (-14, -7, -4, -5.5, -14)), ('murmur', murmur, -25, (-22, -6, -2.6, -7.5, -20)), ('roar', roar, -18, (-20, -6.5, -3, -5.5, -17)), ('panic', panic, -18, (-17, -6.5, -4, -4.5, -14))): save_('mass.far.' + n, [make_loop(f(i), L, .9) for i in range(2)], lv, loop=True, bank='mass', bal=bal)
def turns():
    w, s, c = pool('word', word, 60), pool('shout', shout, 50), pool('scream', scream, 36)
    # The moment between: everybody draws breath, and what they carry comes to rest.
    def still(i): d = 1.7; y = np.zeros(int(d * SR)); r = R(i); [add(y, unit(bp(noise(int(.55 * SR), 90 * i + q), r.uniform(500, 1100), r.uniform(2200, 4200), 1) * bell(k(.55), .3, .11)), int(max(0, r.normal(.1, .06)) * SR), db(r.uniform(-12, 0))) for q in range(40)]; [add(y, unit(knock([1900, 2900, 4300], .1, q, .015)), int(r.uniform(.2, 1.2) * SR), db(r.uniform(-26, -13))) for q in range(9)]; return distance(y, 4200, .25)
    save_('mass.still', [still(i) for i in range(3)], -23, bank='mass', win=.3)
    # One begins, ten follow, and it stands up like a wave.
    up = lambda u: (.05 + 1.05 * min(1, u / .5) ** 2.2) if u < .55 else 1.1 * np.exp(-(u - .55) * 3.4)
    save_('mass.surge', [distance(men(s, 3.8, 74, 100 + i, (-10, 0), (-3, 3), (1800, 5600), up) + men(w, 3.8, 14, 104 + i, (-10, -2)), 4600, .4) for i in range(4)], -14, bank='mass', win=.4, bal=(-22, -8, -3.5, -4.8, -13))
def drum():
    # Skin over a barrel, struck by one man with two sticks. 0.8 s to the next one, so it may ring.
    skin = np.array([1, 1.59, 2.14, 2.3, 2.65, 2.92, 3.5])
    def stroke(i, hard): f = 74 * R(i).uniform(.985, 1.015); return lay((modal(f * skin, .36 * np.array([1, .55, .4, .34, .3, .24, .2]) * (.8 + .3 * hard), np.array([1, .8, .62, .5, .4, .3, .24]) * np.linspace(1, .5 + .5 * hard, 7), 1.3, i), 0), (thump(150, 66, .4, .12), 1 if hard > .7 else -4), (nz(.035, .006, 700, 1500 + 4200 * hard, i), -17 + 11 * hard), (lp(noise(int(.5 * SR), i), 300, 1) * np.exp(-k(.5) / .1), -12))
    save_('drum.stroke.strong', [stroke(i, 1) for i in range(4)], -11, bank='mass', bal=(-5, -3.2, -8, -13, -20)); save_('drum.stroke.weak', [stroke(i + 9, .35) for i in range(4)], -18, bank='mass', bal=(-6, -2.8, -8, -15, -24))
    # Forty men on one stroke, a boot and a shield with it. All of them a little late, nobody the same.
    p = pool('ho', ho, 70)
    def ranks(i, n, late, cut): r = R(i + 7); y = np.zeros(int(1.5 * SR)); [add(y, lp(pitch(p[r.integers(len(p))], r.uniform(-3, 2)), r.uniform(*cut), 1), int(max(0, r.normal(late * 1.6, late)) * SR), db(r.uniform(-10, 0))) for _ in range(n)]; [add(y, lay((knock([96, 180, 350], .2, q, .035), 0), (nz(.05, .012, 400, 3600, q), -4)), int(max(0, r.normal(.05, .014)) * SR), db(r.uniform(-9, -1))) for q in range(26)]; [add(y, unit(knock([420, 760, 1310, 2200], .16, q, .03)), int(max(0, r.normal(.055, .016)) * SR), db(r.uniform(-14, -5))) for q in range(12)]; return y
    save_('mass.ho.near', [ranks(i, 44, .017, (1800, 6000)) for i in range(6)], -13, bank='mass', win=.1, bal=(-18, -6.5, -3, -5.5, -14)); save_('mass.ho.far', [distance(ranks(i + 20, 90, .04, (1100, 3200)), 2100, .7) for i in range(4)], -17, bank='mass', win=.1, bal=(-16, -5.5, -2.8, -8, -20))
    # The drum goes over, and some shout anyway.
    save_('drum.falls', [lay((stroke(30 + i, .4), 0), (stroke(33 + i, .2), -5, .23), (stroke(36 + i, .15), -9, .36), (thump(120, 60, .3, .09), 1, .5), (unit(debris(.9, i, 500, 300, 3000, .2, 9)), -12, .5), (ranks(50 + i, 9, .11, (1800, 5000)), -9, .12)) for i in range(2)], -14, bank='mass')
def wall():
    # A shield wall takes one step: thirty boots, and the rims knock together.
    def step(i): r = R(i); y = np.zeros(int(.8 * SR)); [add(y, lay((knock([88, 164, 320], .2, q + 40 * i, .035), 0), (nz(.06, .014, 350, 3800, q), -3)), int(max(0, r.normal(.045, .015)) * SR), db(r.uniform(-9, 0))) for q in range(24)]; [add(y, unit(knock([390, 720, 1240, 2300, 3300], .22, q + i, .035)), int(max(0, r.normal(.1, .03)) * SR), db(r.uniform(-12, -3))) for q in range(11)]; return y
    save_('wall.step', [step(i) for i in range(6)], -15, bank='mass', bal=(-14, -5.5, -5, -5, -10))
if __name__ == '__main__':
    A = dict(far=far, turns=turns, drum=drum, wall=wall)
    for n in sys.argv[1:] or A: A[n]()
