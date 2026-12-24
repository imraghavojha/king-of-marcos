"""Six calls that say who is coming, 3.5 seconds before they do. Each is one sound from one place, made to be told apart in the first second,
heard at 60 metres through a fight, and placed by ear: sharp onsets, and energy between 500 Hz and 6 kHz. python sfx/specials.py [id ...]"""
from kitbag import *
from moments import G, g_ev, seq
R = np.random.default_rng; k = lambda d: np.arange(int(d * SR)) / SR
made = lambda id, i=0: mono(load(f'{SFX}/{id}~{i}.wav')).astype(float)
unit = lambda x: x / (np.abs(x).max() + 1e-9)
# far enough to be round a corner, near enough to point at
def out(parts, d, wet=.16): y = seq(parts, d); r = mono(conv(y, space_ir('street')))[:len(y)]; return y + unit(r) * np.abs(y).max() * wet
def horn(i):  # a hunting horn, answered by the horses
    return out([(unit(fade(pitch(made('horn.orsola', 1), (0, 1.5)[i])[:int(2.4 * SR)], 0, .4)), 0, 0), (unit(made('horse.neigh', i * 2)), 1.9, -3), (unit(made('horse.neigh', 1 + i * 2)), 2.5, -7)], 3.7)
def dogs(i):  # a pack that has a scent. Barks first: a howl alone could be the horn
    howl = G(432758 if i else 432757, 150)[:int(1.5 * SR)]; b = g_ev(387686, 7, 120); r = R(i); t = np.cumsum(r.uniform(.12, .22, 18)) - .12
    return out([(unit(fade(howl, .05, .3)), 1.15, -4)] + [(unit(pitch(b[j % len(b)][:int(.4 * SR)], (-4, 0, 3)[j % 3] + r.uniform(-.4, .4))), a, -2 - (j % 3)) for j, a in enumerate(t)], 3.7)
def falcon(i):  # the falconer whistles, the bird answers
    s = lambda d, a, b: np.sin(2 * np.pi * np.cumsum(np.linspace(a, b, int(d * SR)) + 18 * np.sin(2 * np.pi * 6 * k(d))) / SR) * np.sin(np.pi * k(d) / d) ** .35; w = unit(made('warn.falconer', i)); x = unit(made('warn.falconer', i + 2))
    return out([(s(.22, 1900, 2700), 0, -5), (s(.42, 2700, 1750), .27, -5), (w, .85, 0), (s(.2, 1900, 2700), 2.0, -7), (x, 2.35, -1)], 3.7, .22)
def drum(i):  # a rolling war beat, the shields on it, and twenty men who answer every second stroke
    d = [unit(made('drum.steady', j)) for j in range(3)]; c = [unit(made('shield.clack', j + i * 4)) for j in range(8)]; p = CACHE + '/voice/chant/'; f = sorted(x for x in os.listdir(p) if x.startswith('boar.')); v = [unit(hp(mono(load(p + x)).astype(float), 160)) for x in f]; r = R(i + 2); b = .56
    def ho(n): y = np.zeros(int(.75 * SR)); [add(y, np.tanh(pitch(v[r.integers(len(v))], r.uniform(-4, 2))[:int(.6 * SR)] * 2.6), max(0, r.normal(.02, .014)) * SR, db(r.uniform(-9, 0))) for _ in range(20)]; return unit(y)
    hit = lambda j, g: (lay((d[j % 3], 0), (nz(.07, .016, 900, 4600, j), -5), (modal([410, 655, 980], [.07, .05, .03], [1, .7, .4], .3, j), -6)), g)
    parts = []
    for j in range(6):
        for dt, g in ((0, 0), (.28, -7), (.42, -4)) if j % 2 == 0 else ((0, 0), (.14, -8), (.28, -5), (.42, -3)): x, q = hit(j + int(dt * 10), g); parts.append((x, j * b + dt, q - 3))
        if j % 2: parts += [(ho(j), j * b, 0), (lay((c[j % 8], 0), (c[(j + 3) % 8], -3, .018), (c[(j + 5) % 8], -5, .037)), j * b, -3)]
    # Dense rather than loud: bare hits are all peak, and the limiter would eat them
    y = out(parts, 3.8); return sat(comp(unit(y), -26, 4, .004, .16, 12), 2.2)
def bell(i):  # a hand bell at walking pace, a chain, men muttering, a lash
    ring = lambda j: modal([1318 * (1, 1.03)[i], 2690, 3954, 5480, 7120], [.62, .42, .3, .18, .1], [1, .8, .6, .4, .25], 1.2, j); real = g_ev(140150, 5, 400, maxd=1.2); b = [unit(lay((ring(j), 0), (unit(real[j % len(real)]), -5), (nz(.012, .002, 2500, 9000, j), -8))) for j in range(4)]; p = os.path.join(WORK, 'voice'); m = sorted(f for f in os.listdir(p) if 'pilgrims.pray' in f); a = unit(hp(mono(load(f'{p}/{m[i % len(m)]}')).astype(float), 160)); ch = unit(made('warn.censer', i))
    lash = lambda n: lay((nz(.05, .006, 1800, 9000, n, .002), 0), (nz(.09, .02, 300, 1800, n + 3), -5, .004))
    return out([(b[(j + i) % len(b)], j * .82, 0 if j % 2 == 0 else -2) for j in range(4)] + [(a[:int(3.0 * SR)], .5, -12), (ch, .5, -15), (lash(i), 1.24, -9), (lash(i + 5), 2.88, -9)], 3.8, .22)
def fuse(i):  # a match and a hiss, then iron on stone
    s = unit(g_ev(389692, 4, 200)[i % 4]); r = ev(426204, 4); f = unit(made('fuse', i % 2)); hiss = bp(noise(int(3.4 * SR), i), 2200, 9000, 1) * np.interp(k(3.4), [0, .08, 3.2, 3.4], [0, 1, .9, 0])
    return out([(lay((pitch(s, 2), 0), (modal([2230, 3710, 5890], [.11, .08, .05], [1, .8, .5], .35, j), -5), (unit(r[j % len(r)])[:int(.2 * SR)], -11, .012)), j * .34 + .3, -5 - j * .5) for j in range(4)] + [(nz(.3, .08, 1500, 8000, i, .02), 0, -1), (unit(hiss), .12, -6), (f[:int(3.3 * SR)], .12, -3)], 3.7)
def mob(i):  # a shout of many throats at once, that does not stop, and then the feet
    p = os.path.join(WORK, 'cries'); f = sorted(x for x in os.listdir(p) if x.startswith('cry.')); [USED.add('fsd:' + x.split('.')[1][:-1]) for x in f]; v = [unit(mono(load(f'{p}/{x}')).astype(float)) for x in f]; r = R(i + 4); feet = unit(made('move.pilgrims.many')[int(i * 2 * SR):int((i * 2 + 3.4) * SR)])
    t = np.sort(.25 + 2.3 * r.random(26) ** .75); swell = np.interp(k(3.4), [0, .8, 2.6, 3.4], [.1, .35, 1, .8])
    return out([(pitch(v[(i * 7 + j * 3) % len(v)], (j % 4) - 2)[:int(1.4 * SR)], .035 * j, -(j % 3) * 1.5) for j in range(8)] + [(fade(pitch(v[r.integers(len(v))], r.uniform(-3, 2))[:int(r.uniform(.6, 1.6) * SR)], .02, .2), a, -9 + 5 * a / 2.5 - r.uniform(0, 4)) for a in t] + [(feet[:len(swell)] * swell[:len(feet)], 0, -3)], 3.6, .25)
BAL = dict(mob=(-26, -9, -3.2, -4.8, -13), horn=(-40, -18, -4.5, -3, -9), dogs=(-32, -11, -4, -4, -9), falcon=(-45, -26, -12, -1.6, -7), drum=(-16, -8, -4, -4, -9), bell=(-50, -30, -9, -1.8, -6), fuse=(-42, -24, -11, -3.2, -4))
if __name__ == '__main__':
    A = dict(horn=horn, dogs=dogs, falcon=falcon, drum=drum, bell=bell, fuse=fuse, mob=mob)
    for n in sys.argv[1:] or A: save_('special.' + n, [A[n](i) for i in range(2)], -14, bank='army', win=.2, bal=BAL[n])
    # Could a stranger tell them apart, from all of it and from the first 1.2 seconds?
    sys.path.insert(0, CACHE); import clapear as C
    SAY = dict(horn='a hunting horn and horses neighing', dogs='a pack of dogs barking', falcon='a person whistling and a hawk screeching', drum='war drums and men shouting together', bell='a hand bell ringing slowly', fuse='a hammer hitting stone and a hissing fuse', mob='a crowd of men yelling and running'); T = C.text(list(SAY.values()))
    for part, cut in (('whole', 4.0), ('first 1.2 s', 1.2)):
        X = [np.tile(made('special.' + n, i)[:int(cut * SR)], 3 if cut < 2 else 1) for n in A for i in range(2)]; M = C.audio(X) @ T.T; got = [list(A)[int(m.argmax())] for m in M]; want = [n for n in A for _ in range(2)]
        print(f'{part}: {sum(g == w for g, w in zip(got, want))}/14 named right', [f'{w}>{g}' for g, w in zip(got, want) if g != w])
