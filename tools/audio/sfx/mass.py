"""Sixty to three hundred men who wait, chant, groan and break. Built man by man from separate voices, steps and gear, so that it never sounds like a stadium.
Loops are mono: the engine places several around the player. Runs after combat.py, takes.py and voice/chant.py. python sfx/mass.py [body gear feet chant groan break]"""
from kitbag import *
from moments import G, g_ev, seq
from takes import mark
R = np.random.default_rng; k = lambda d: np.arange(int(d * SR)) / SR; unit = lambda x: x / (np.abs(x).max() + 1e-9)
def takes_of(id): c = json.load(open(WORK + '/catalog.json'))[id]; return [unit(mono(load(f'{SFX}/{f}')).astype(float)) for f, _ in c['files']]
def cries(kind): p = os.path.join(WORK, 'cries'); f = sorted(x for x in os.listdir(p) if x.startswith(kind + '.')); [USED.add('fsd:' + ''.join(q for q in x.split('.')[1] if q.isdigit()).rstrip()[:6]) for x in f]; return [unit(mono(load(f'{p}/{x}')).astype(float)) for x in f]
def said(*kinds): p = os.path.join(WORK, 'voice'); return [unit(hp(mono(load(f'{p}/{f}')).astype(float), 130)) for f in sorted(os.listdir(p)) if any('.' + q + '.' in f for q in kinds) and not f.startswith(('line', 'player'))]
def scatter(src, d, rate, seed, gain=(-14, 0), p=(-3, 2), cut=(1800, 6500), most=2.2, shape=None):
    """Independent men: each entry another voice, pitch, distance and moment."""
    r = R(seed); y = np.zeros(int(d * SR)); t = 0
    while True:
        t += r.exponential(1 / rate)
        if t > d - .3: return y
        g = r.uniform(*gain) + (20 * np.log10(max(1e-3, shape(t / d))) if shape else 0); x = pitch(src[r.integers(len(src))], r.uniform(*p))[:int(most * SR)]; add(y, lp(fade(x, .004, .12), r.uniform(*cut), 1), t * SR, db(g))
L = 10.0
def body():
    low = said('calm', 'wait', 'pray'); hot = said('taunt', 'rally', 'charge', 'spot'); cry = cries('cry'); room = [mono(G(i, 90)) for i in (354058, 354057, 260123)]; street = space_ir('street')
    def under(i, semis): x = pitch(room[i % 3], semis); x = np.tile(x, int(np.ceil((L + 1) * SR / len(x))))[:int((L + 1) * SR)]; return lp(x / rms(x) * .05, 1300, 2)
    def far(y): r = mono(conv(y, street))[:len(y)]; return y + unit(r) * np.abs(y).max() * .22
    # waiting: forty low voices you cannot make out, coughs, breath
    cough = [unit(x) for i in (432377, 432380) for x in g_ev(i, 4, 90, maxd=.7)]
    def wait(i): return far(scatter(low, L + 1, 13, 10 + i, (-15, -2), (-5, 1), (900, 2600), 2.6) + scatter(cough, L + 1, .5, 20 + i, (-10, -4), (-4, 0), (1500, 3000), .7)) + under(i, -4) * 2.4
    # stirred: some of them shout, others answer
    def stir(i): return far(scatter(low, L + 1, 11, 30 + i, (-14, -4), (-4, 1), (1200, 3200)) + scatter(hot, L + 1, 2.6, 40 + i, (-9, 0), (-4, 2), (1800, 5200)) + scatter(cry, L + 1, .9, 50 + i, (-10, -3), (-4, 1), (2000, 5000))) + under(i, -3) * 2
    # roused: everybody, all the time
    def rage(i): return far(scatter(hot, L + 1, 9, 60 + i, (-9, 0), (-5, 2), (1800, 6000)) + scatter(cry, L + 1, 6, 70 + i, (-9, 0), (-5, 1), (1800, 5500))) + under(i, -2) * 2
    save_('mass.wait', [make_loop(wait(i), L, .8) for i in range(2)], -24, loop=True, bank='mass', bal=(-26, -8, -3.5, -6, -15)); save_('mass.stir', [make_loop(stir(i), L, .8) for i in range(2)], -20, loop=True, bank='mass', bal=(-26, -9, -4, -4.6, -12)); save_('mass.rage', [make_loop(rage(i), L, .8) for i in range(2)], -17, loop=True, bank='mass', bal=(-24, -8, -4, -4.6, -11))
def gear():
    a = takes_of('mail.move') + takes_of('plate.move'); s = takes_of('shield.clack'); c = [unit(rustle(int((.3 * i) * 10), .5)) for i in range(8)]
    save_('mass.gear', [make_loop(scatter(a, L + 1, 16, 80 + i, (-16, -4), (-4, 2), (2500, 8000), .6) + scatter(c, L + 1, 12, 90 + i, (-12, -4), (-4, 2), (1500, 5000), .6) + scatter(s, L + 1, 1.3, 95 + i, (-14, -5), (-4, 0), (1500, 4500), .4), L, .6) for i in range(2)], -27, loop=True, bank='mass', bal=(-30, -14, -6, -4, -6))
def feet():
    for name, ids, bal in (('hard', ('foot.concrete',), (-16, -7, -4.5, -5, -10)), ('soft', ('foot.grass', 'foot.dirt'), (-12, -5, -4.5, -7, -11)), ('wet', ('foot.wet', 'foot.mud'), (-18, -9, -5, -4.5, -6)), ('snow', ('foot.snow',), (-15, -8, -5, -4.5, -7)), ('boards', ('foot.wood',), (-11, -4, -4.5, -8, -14))):
        t = [x for i in ids for x in takes_of(i)]; save_('mass.feet.' + name, [make_loop(scatter(t, 7, 34, len(name), (-15, 0), (-5, 1), (1800, 7000), .4), 6, .5)], -23, loop=True, bank='mass', bal=bal)
def chant():
    """Not a recording of a choir: thirty men who find the same beat, a little late, a little out of tune, with a shield or a foot on it."""
    p = CACHE + '/voice/chant/'; sh, ft, dr = takes_of('shield.clack'), takes_of('foot.concrete'), takes_of('body.fall'); street = space_ir('street')
    B = dict(pilgrims=(.92, (0, 2), 4), boar=(.62, (0, 1), 2), orsola=(.78, (0, 2), 4), guild=(1.05, (0, 2), 4), household=(.86, (0, 2), 4))
    import librosa; long = {}
    def word(f, by):  # shouted across a street the vowels grow
        if (f, by) not in long: x = unit(mono(load(p + f)).astype(float)); long[f, by] = librosa.effects.time_stretch(x.astype(np.float32), rate=1 / by).astype(float)
        return long[f, by]
    def men(c, w, beat, at, seed, n=46):
        f = sorted(x for x in os.listdir(p) if x.startswith(f'{c}.{w}.')); r = R(seed); y = np.zeros(int(3.2 * SR))
        for m in range(n): x = word(f[r.integers(len(f))], (1.25, 1.5, 1.75)[r.integers(3)] if c != 'boar' else 1.3); x = pitch(unit(x), r.uniform(-5.5, 1.5)); x = np.tanh(hp(x, 170, 1) * 3.2) + .5 * bp(x, 1100, 3600, 1); add(y, lp(x, r.uniform(1700, 5200), 1), max(0, r.normal(.05, .032)) * SR, db(r.uniform(-12, 0)))
        return y / np.abs(y).max()
    for c, (beat, on, bar) in B.items():
        out = []
        for v in range(2):
            n = 8 if c != 'boar' else 12; T = beat * bar * (n // 2) if c != 'boar' else beat * 12; y = np.zeros(int((T + 1.6) * SR)); r = R(v)
            hits = [(b, j % 2) for j, b in enumerate(range(0, int(round(T / beat)), 2 if c != 'boar' else 1))] if c != 'boar' else [(b, (b // 2) % 2) for b in range(12) if b % 4 != 3]
            for j, (b, w) in enumerate(hits): add(y, men(c, w, beat, b, v * 50 + j), b * beat * SR, db(-1.5 * (j % 2)))
            for b in range(int(round(T / beat))):
                strong = b % 2 == 0 if c != 'boar' else b % 4 != 3
                for q in range(10 if strong else 4): add(y, lp(pitch((sh if q % 3 else ft)[r.integers(len(sh if q % 3 else ft))], r.uniform(-7, -2)), r.uniform(1500, 5000), 1), max(0, b * beat + r.normal(.035, .016)) * SR, db(r.uniform(-22, -14) + (0 if strong else -7)))
                if strong: add(y, lay((thump(105, 52, .3, .07), 0), (lp(dr[b % len(dr)], 700, 1), -6)), b * beat * SR, db(-17))
            rev = mono(conv(y, street))[:len(y)]; y = y + unit(rev) * np.abs(y).max() * .25; q = int(1.6 * SR); tail = y[int(T * SR):int(T * SR) + q].copy(); y[:len(tail)] += tail; y = y[:int(T * SR)]; pad = int(PADL * SR); out.append(np.concatenate([y[-pad:], y, y[:pad]]))
        save_('mass.chant.' + c, out, -17, loop=True, bank='mass', bal=(-30, -11, -3.4, -4.2, -12))
    # The Lantern Brothers have sworn silence. They breathe together.
    def breath(v): r = R(v); T = 9.6; y = np.zeros(int(T * SR)); [add(y, bp(noise(int(1.7 * SR), int(r.integers(1e6))), r.uniform(280, 700), r.uniform(1500, 3400), 1) * np.sin(np.pi * k(1.7) / 1.7) ** 2, (t + r.normal(.12, .06)) * SR % len(y), db(r.uniform(-12, 0) - (4 if t % 4.8 else 0))) for t in (0, 2.1, 4.8, 6.9) for _ in range(16)]; pad = int(PADL * SR); return np.concatenate([y[-pad:], y, y[:pad]])
    save_('mass.chant.lantern', [breath(i) for i in range(2)], -27, loop=True, bank='mass')
def groan():
    # A man falls and it goes through all of them. Real crowds, slowed and darkened, under men of our own.
    real = [unit(mono(G(i, 90))) for i in (101315, 101312, 101310, 329331)]; pain = cries('pain'); ft, sh = takes_of('foot.concrete'), takes_of('shield.clack')
    def one(i): r = R(i); a = pitch(real[i % 4], -4.5)[:int(2.0 * SR)]; y = np.zeros(int(2.9 * SR)); add(y, fade(lp(a, 1900, 1), .05, .7), 0, .9); [add(y, lp(fade(pitch(pain[r.integers(len(pain))], r.uniform(-9, -5))[:int(1.1 * SR)], .06, .5), r.uniform(900, 2200), 1), r.uniform(.02, .5) * SR, db(r.uniform(-13, -5))) for _ in range(14)]; [add(y, pitch((ft if q % 4 else sh)[r.integers(12)], r.uniform(-4, 1)), r.uniform(.25, 1.5) * SR, db(r.uniform(-20, -11))) for q in range(46)]; return y
    save_('mass.groan', [one(i) for i in range(5)], -15, bank='mass', win=.4, bal=(-24, -7, -3.5, -6.5, -15))
def broke():
    # The roar tips over: it goes up, comes apart, and turns into running.
    pain, cry, hot = cries('pain'), cries('cry'), said('flee'); ft = takes_of('foot.concrete'); mv = takes_of('mail.move'); sh = takes_of('shield.clack')
    def one(i):
        D = 4.6; up = lambda u: .25 + 1.1 * min(1, u / .22) if u < .3 else 1.35 * np.exp(-(u - .3) * 1.9); y = scatter(cry + pain, D, 17, 200 + i, (-9, 0), (-3, 4), (2200, 6500), 1.5, up) + scatter(hot, D, 6, 210 + i, (-7, 0), (-2, 3), (2000, 6000), 2, up); run = scatter(ft, D, 60, 220 + i, (-12, -2), (-3, 2), (2200, 7500), .35, lambda u: min(1, .1 + u * 1.7)); drop = scatter(sh, D, 5, 230 + i, (-8, 0), (-5, 0), (2000, 6000), .5, lambda u: 1.2 * np.exp(-((u - .3) / .2) ** 2)); return y + run * .8 + drop
    save_('mass.break', [one(i) for i in range(3)], -13, bank='mass', win=.4, bal=(-24, -9, -4.2, -4.5, -10))
    save_('mass.flee', [make_loop(scatter(ft, 9, 52, 240, (-12, 0), (-3, 2), (2000, 7000), .35) + scatter(mv, 9, 16, 241, (-12, -4), (-2, 3), (2500, 8000), .4) + scatter(hot, 9, 2.4, 242, (-9, -1), (-2, 3), (1800, 5000), 1.8) + scatter(pain, 9, 1.6, 243, (-12, -4), (-2, 3), (1800, 5000), 1.2), 8, .6)], -19, loop=True, bank='mass')
if __name__ == '__main__':
    A = dict(body=body, gear=gear, feet=feet, chant=chant, groan=groan, broke=broke)
    for n in sys.argv[1:] or A:
        try: A[n]()
        except Exception as e: import traceback; traceback.print_exc(limit=2); print('FAIL', n, repr(e)[:200], flush=True)
