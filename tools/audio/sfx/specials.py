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
    return out([(unit(made('horn.orsola', i % 2))[:int(2.5 * SR)] * np.interp(k(2.5), [0, 2.1, 2.5], [1, 1, 0])[:int(2.5 * SR)], 0, 0), (unit(made('horse.neigh', i * 2)), 1.9, -3), (unit(made('horse.neigh', 1 + i * 2)), 2.5, -7)], 3.7)
def dogs(i):  # a pack that has a scent. Barks first: a howl alone could be the horn
    howl = G(432758 if i else 432757, 150)[:int(1.5 * SR)]; b = g_ev(387686, 7, 120); r = R(i); t = np.cumsum(r.uniform(.12, .22, 18)) - .12
    return out([(unit(fade(howl, .05, .3)), 1.15, -4)] + [(unit(pitch(b[j % len(b)][:int(.4 * SR)], (-4, 0, 3)[j % 3] + r.uniform(-.4, .4))), a, -2 - (j % 3)) for j, a in enumerate(t)], 3.7)
def falcon(i):  # the falconer whistles, the bird answers
    s = lambda d, a, b: np.sin(2 * np.pi * np.cumsum(np.linspace(a, b, int(d * SR)) + 18 * np.sin(2 * np.pi * 6 * k(d))) / SR) * np.sin(np.pi * k(d) / d) ** .35; w = unit(made('warn.falconer', i)); x = unit(made('warn.falconer', i + 2))
    return out([(s(.22, 1900, 2700), 0, -5), (s(.42, 2700, 1750), .27, -5), (w, .85, 0), (s(.2, 1900, 2700), 2.0, -7), (x, 2.35, -1)], 3.7, .22)
def drum(i):  # slow, together, and shields struck on every second beat
    d = [unit(made('drum.steady', j)) for j in range(3)]; c = [unit(made('shield.clack', j + i * 4)) for j in range(4)]; b = .62
    return out([(lay((d[j % 3], 0), (nz(.06, .012, 900, 4200, j), -7)), j * b, 0 if j % 2 == 0 else -4) for j in range(6)] + [(lay((c[j % 4], 0), (c[(j + 1) % 4], -3, .018), (c[(j + 2) % 4], -5, .037)), (j * 2 + 1) * b, -3) for j in range(3)], 3.9)
def bell(i):  # a hand bell at walking pace, a chain, men muttering, a lash
    b = [unit(x[:int(1.3 * SR)]) for x in g_ev(140150, 5, 300, maxd=1.4) or g_ev(261391, 5, 300, maxd=1.4)]; p = os.path.join(WORK, 'voice'); m = sorted(f for f in os.listdir(p) if 'pilgrims.pray' in f); a = unit(hp(mono(load(f'{p}/{m[i % len(m)]}')).astype(float), 160)); ch = unit(made('warn.censer', i))
    lash = lambda n: lay((nz(.05, .006, 1800, 9000, n, .002), 0), (nz(.09, .02, 300, 1800, n + 3), -5, .004))
    return out([(b[(j + i) % len(b)], j * .82, 0 if j % 2 == 0 else -2) for j in range(4)] + [(a[:int(3.0 * SR)], .35, -7), (ch, .5, -9), (lash(i), 1.24, -4), (lash(i + 5), 2.88, -4)], 3.8, .22)
def fuse(i):  # iron on stone three times, a match, a hiss
    s = unit(g_ev(389692, 4, 200)[i % 4]); r = ev(426204, 4); f = unit(made('fuse', i % 2)); hiss = bp(noise(int(2.0 * SR), i), 2200, 9000, 1) * np.interp(k(2.0), [0, .08, 1.8, 2.0], [0, 1, .8, 0]) * (1 + .5 * lp(noise(int(2.0 * SR), i + 9), 18, 1) / .02 * .02)
    return out([(lay((pitch(s, -3), 0), (unit(r[j % len(r)])[:int(.25 * SR)], -5, .01)), j * .36, -j * .7) for j in range(4)] + [(nz(.35, .09, 1500, 8000, i, .03), 1.55, -5), (unit(hiss), 1.72, -8), (f[:int(1.9 * SR)], 1.72, -6)], 3.7)
BAL = dict(horn=(-26, -9, -3.5, -5, -11), dogs=(-32, -11, -4, -4, -9), falcon=(-45, -26, -12, -1.6, -7), drum=(-7, -3.5, -6, -8, -13), bell=(-34, -15, -7, -3.5, -5), fuse=(-26, -13, -8, -4.5, -4))
if __name__ == '__main__':
    A = dict(horn=horn, dogs=dogs, falcon=falcon, drum=drum, bell=bell, fuse=fuse)
    for n in sys.argv[1:] or A: save_('special.' + n, [A[n](i) for i in range(2)], -14, bank='army', win=.2, bal=BAL[n])
    # Could a stranger tell them apart, from all of it and from the first 1.2 seconds?
    sys.path.insert(0, CACHE); import clapear as C
    SAY = dict(horn='a hunting horn and horses neighing', dogs='a pack of dogs barking', falcon='a person whistling and a hawk screeching', drum='slow war drums and shields banging', bell='a hand bell ringing slowly', fuse='a hammer hitting stone and a hissing fuse'); T = C.text(list(SAY.values()))
    for part, cut in (('whole', 4.0), ('first 1.2 s', 1.2)):
        X = [np.tile(made('special.' + n, i)[:int(cut * SR)], 3 if cut < 2 else 1) for n in A for i in range(2)]; M = C.audio(X) @ T.T; got = [list(A)[int(m.argmax())] for m in M]; want = [n for n in A for _ in range(2)]
        print(f'{part}: {sum(g == w for g, w in zip(got, want))}/12 named right', [f'{w}>{g}' for g, w in zip(got, want) if g != w])
