"""Siege engines, breaking buildings, fire, weather, water, machines, places and interface.
python sfx/world.py [siege ruin fire weather place engine ui]"""
from kitbag import *
R = np.random.default_rng
bed = lambda d: np.zeros((int(d * SR), 2)); k = lambda d: np.arange(int(d * SR)) / SR
def lay2(*xs): n = max(map(len, xs)); y = np.zeros((n, 2)); [add(y, st(x), 0) for x in xs]; return y
def looped(id, x, L, d=None, xf=1.0, stereo=True, **kw): save_(id, [make_loop(x, d, xf)], L, loop=True, bank='world', stereo=stereo, **kw)
def slow(d, seed, rate_, lo=0.0): m = lp(np.abs(noise(int(d * SR), seed)), rate_, 1); m = np.clip((m - m.min()) / (m.max() - m.min()), 0, 1); return lo + (1 - lo) * m
def stereo_noise(d, lo, hi, seed): x = np.stack([bp(noise(int(d * SR), seed + c), lo, hi, 1) for c in (0, 1)], 1); return x / rms(x)
WOOD = lambda: [ev(i, 1)[0] for i in range(406270, 406277)]
CRACK = lambda: ev(109359, 5) + ev(132408, 10, thr=.2) + ev(132411, 10, thr=.2) + [F(183453, 60, b=.8)]
ROCK = lambda: ev(426204, 8) + ev(426205, 8) + ev(169547, 10, thr=.15) + ev(238764, 12, thr=.15)

def siege():
    w = WOOD(); c = CRACK(); creak = [F(35501, 60, a=a, b=a + 2.2) for a in (0, 2.5, 5, 7)] + [F(398746, 60, a=1, b=3.5)]; rope = F(234202, 60); chain = [x[:int(.4 * SR)] for x in ev(431156, 10, 200, thr=.15, gap=.1)]
    save_('treb.crank', [lay(*[(pitch(creak[(i + j) % 5], -7), -3, .9 * j) for j in range(3)], *[(w[(i + j) % 7], -10, .3 * j) for j in range(9)], (pitch(rope, -9)[:int(2.8 * SR)], -6)) for i in range(2)], -19, bank='world', win=.3, bal=(-12, -5, -4, -7, -14))
    save_('treb.release', [lay((w[i], 0), (chain[i], -6), (thump(80, 34, .9, .2), 0, .06), (pitch(creak[i], -10), -2, .1), (bp(noise(int(1.6 * SR), i), 90, 900, 1) * np.exp(-((k(1.6) - .55) / .22) ** 2), -1), (pitch(w[i + 2], -8), 0, .95), (thump(58, 30, .8, .2), 0, .95), (pitch(creak[i + 1], -5), -8, 1.3)) for i in range(3)], -12, bank='world', bal=(-6, -4, -5, -10, -17))
    def pas(i): t = k(3.0); f = 1 + .16 * np.tanh(-(t - 1.9) * 3); y = bp(noise(len(t), i), 120, 1100, 1) * np.exp(-((t - 1.9) / .55) ** 2) * (1 + .5 * np.sin(2 * np.pi * np.cumsum(5.5 * f) / SR)); return lay((y / np.abs(y).max(), 0), (bp(noise(len(t), i + 3), 1200, 4200, 1) * np.exp(-((t - 1.95) / .25) ** 2) * .5, -8))
    save_('boulder.pass', [pas(i) for i in range(3)], -15, bank='world', win=.3)
    save_('ballista', [lay((pitch(w[i], -5), 0), (thump(98, 50, .5, .1), 0), (modal([74, 151, 236, 420], [.2, .14, .1, .05], [1, .8, .5, .4], .7, i), 0), (chain[i], -8), (bp(noise(int(.5 * SR), i), 400, 3800, 1) * np.exp(-k(.5) / .1), -7, .02)) for i in range(3)], -12, bank='world')
    save_('ram.hit', [lay((pitch(w[i], -9), 0), (thump(70, 30, 1.0, .2), 2), (modal([88, 143, 231, 370], [.35, .25, .16, .1], [1, .8, .6, .4], 1.2, i), 0), (c[i], -5, .02), (chain[i], -9, .1), (debris_(c, 10, 1.0, i), -4, .05)) for i in range(4)], -9.5, bank='world', bal=(-6, -3.5, -5.5, -10, -16))
    y = bed(16); r = R(4); [add(y, pan(pitch(creak[r.integers(5)], r.uniform(-9, -3)), r.uniform(-.7, .7)), r.uniform(0, 14) * SR, db(r.uniform(-14, -3))) for _ in range(30)]; [add(y, pan(pitch(w[r.integers(7)], -8), r.uniform(-.7, .7)), t * SR, db(r.uniform(-16, -9))) for t in np.arange(0, 15, .7)]; y += stereo_noise(16, 28, 150, 5) * .035; looped('tower.roll', y, -17, 14, 2)
    c1 = F(403159, 40, m=False); looped('cart.roll', c1[SR:], -20)
    save_('tower.ramp', [lay((pitch(creak[3], -8), 0), (chain[2], -4, .2), (chain[3], -4, .5), (thump(66, 30, 1.2, .25), 3, 1.1), (pitch(w[1], -9), 2, 1.1), (pitch(w[4], -7), -3, 1.22))], -11, bank='world')
def debris_(src, n, d, seed, p=(-6, 3), g=(-24, -8), tau=.25):
    r = R(seed); y = np.zeros(int(d * SR)); [add(y, pitch(src[r.integers(len(src))][:int(.35 * SR)], r.uniform(*p)), min(r.exponential(tau), d * .85) * SR, db(r.uniform(*g))) for _ in range(n)]; return fade(y, 0, .1)

def ruin():
    c = CRACK(); rock = ROCK(); glass = ev(348106, 5, 150, maxd=1.6) + [F(84702, 150, b=2), F(321139, 150)]; metal = ev(51105, 10, 80, thr=.15) + ev(400866, 6); big = [F(i, 22, m=False) for i in (366086, 367622, 412054)]
    def brk(src, i, n, sub, cr): r = R(i); return lay(*[(pitch(src[r.integers(len(src))], r.uniform(-9, -3)), -2 * j, .012 * j) for j in range(4)], (thump(sub * 2, sub, .6, .11), 0), (nz(.3, .025, 200, 6000, i), -3), (debris_(src, n, 1.8, i), 0), (bp(noise(int(1.6 * SR), i + 5), 500, 5200, 1) * np.exp(-k(1.6) / .35) * .12, 0), *cr)
    save_('break.masonry', [brk(rock, i, 40, 46, ()) for i in range(5)], -11, bank='world', bal=(-8, -4.5, -5, -7.5, -11))
    save_('break.wood', [brk(c, i, 26, 58, ()) for i in range(5)], -12, bank='world', bal=(-12, -5, -4, -7, -11))
    save_('break.metal', [brk(metal, i, 14, 60, ((modal([230, 415, 760, 1290, 2110], [.7, .5, .4, .3, .2], [.7, 1, .8, .6, .4], 2, i), -10),)) for i in range(4)], -12, bank='world', bal=(-13, -6, -5, -5, -8))
    save_('break.glass', [lay((glass[i % len(glass)], 0), (pitch(glass[(i + 2) % len(glass)], -2), -3, .03), (nz(.1, .005, 2000, 14000, i), -2), (debris_(ev(84702, 10, 700, thr=.08, gap=.06), 40, 1.9, i, (-3, 5), (-24, -8), .4), 0)) for i in range(5)], -13, bank='world', bal=(-30, -17, -8, -3, -4.5))
    save_('break.drywall', [lay((thump(120, 70, .3, .05), 0), (nz(.3, .03, 200, 4200, i), 0), (debris_([lp(x, 3500, 1) for x in rock], 24, 1.2, i, (0, 7)), 0), (c[i][:9000], -8)) for i in range(4)], -15, bank='world', bal=(-14, -4, -4, -9, -15))
    # collapse in three acts: the groan, the fall, the settling
    def groan(i): t = 3.2; r = R(i); y = bed(t); [add(y, pan(pitch(F(35501, 40, a=a, b=a + 2), r.uniform(-15, -9)), r.uniform(-.6, .6)), r.uniform(0, 1.6) * SR, r.uniform(.4, .9)) for a in (0, 2.5, 5, 7)]; [add(y, pan(pitch(c[r.integers(len(c))], r.uniform(-7, 0)), r.uniform(-.8, .8)), t * SR * (1 - r.uniform(0, 1) ** 2), db(r.uniform(-14, -2))) for _ in range(16)]; y += stereo_noise(t, 22, 90, i) * .06 * np.linspace(0, 1, len(y))[:, None]; return y
    save_('collapse.start', [groan(i) for i in range(2)], -15, bank='world', win=.4, stereo=True, bal=(-7, -4, -5, -8, -14))
    def fall(i):
        d = 6.5; r = R(i + 40); env = lambda u: 95 * np.exp(-((u - .27) / .2) ** 2) + 5; y = cloud([x[:int(.6 * SR)] for x in rock] + c[:8], d, env, i, (-20, -3), (-14, -3), .95, (1200, 7000)); y /= np.abs(y).max()
        for t, g in ((.25, .7), (.9, 1), (1.45, .85), (2.3, .8), (3.3, .45)): add(y, pan(thump(r.uniform(68, 86), 24, 1.5, .33), r.uniform(-.3, .3)), t * SR, g)
        for j, t in enumerate((.1, .8, 2.0)): add(y, pitch(big[(i + j) % 3], r.uniform(-7, -3))[:int(4 * SR)], t * SR, .75)
        for t in (.5, 1.2, 1.9): add(y, pan(pitch(glass[r.integers(len(glass))], -3), r.uniform(-.9, .9)), t * SR, .13)
        dust = stereo_noise(d, 250, 3800, i) * .12 * np.interp(k(d), [0, .5, 2, d], [0, 1, .7, 0])[:, None]; return sat(fade((y + dust) * .9, .05, 1.6), 1.5)
    save_('collapse.fall', [fall(i) for i in range(3)], -8.5, bank='world', win=.3, stereo=True, bal=(-5, -4, -6, -9, -14))
    def settle(i): y = cloud([x[:int(.5 * SR)] for x in rock] + c[:4], 7, lambda u: 20 * np.exp(-u * 4) + 1.0, i + 70, (-24, -4), (-7, 3), .95, (2000, 9000)); return fade(y / np.abs(y).max() + stereo_noise(7, 900, 6000, i) * .012 * np.exp(-k(7) / 2.4)[:, None], .3, .8)
    save_('collapse.settle', [settle(i) for i in range(2)], -20, bank='world', win=.4, stereo=True)
    save_('collapse.far', [conv(lp(mono(fall(i)), 330, 2)[:int(5 * SR)], space_ir('open'))[:7 * SR] for i in range(2)], -13, bank='world', win=.4, stereo=True)
    y = cloud([lp(x[:9000], 5000, 1) for x in rock], 9, 5, 5, (-26, -8), (-3, 6), .9, (2500, 9000)); looped('rubble.trickle', y, -30, 8.5)

def fire():
    f = [F(i, 40, m=False) for i in (400407, 414984, 400414, 190075)]; ig = [F(i, 40) for i in (426209, 434537, 426208)]
    def bedf(d, seed, g): y = bed(d); r = R(seed); [add(y, pitch(fade(f[j][:int(4.5 * SR)], .8, .8), r.uniform(-3, 2)), t * SR, .6) for t, j in zip(np.arange(-.5, d - 1, 1.3), r.integers(0, 4, 40))]; return y / rms(y) * .1 + stereo_noise(d, 40, 420, seed) * db(g) * slow(d, seed, 3, .4)[:, None]
    looped('fire.small', bedf(9.5, 1, -34), -24, 9, stereo=False, bal=(-24, -14, -6, -4, -6)); looped('fire.large', bedf(11, 2, -20), -17, 10, 1.5, bal=(-11, -5, -5, -7, -10))
    save_('fire.catch', [x[:int(2 * SR)] for x in ig], -16, bank='world', win=.2)

def weather():
    rain = {i: F(i, 60, m=False) for i in (50061, 341802, 274877, 136690, 427549, 413833)}; drop = [lay((modal([r_], [.012], [1], .06, i), -4), (nz(.03, .003, 2500, 12000, i), 0)) for i, r_ in enumerate(np.linspace(900, 3200, 14))]
    looped('rain.open', lay2(rain[50061][2 * SR:16 * SR] / 1.0, stereo_noise(14, 1500, 9000, 1) * .03), -22, 13, 2, bal=(-30, -17, -8, -4, -4.5))
    looped('rain.street', lay2(rain[341802][SR:14 * SR], cloud(drop, 13, 60, 3, (-30, -14)) * .4), -22, 12, 2, bal=(-28, -15, -7, -3.5, -5.5))
    looped('rain.heavy', lay2(rain[274877][SR:14 * SR], stereo_noise(13, 250, 5200, 4) * .06), -18, 12, 2, bal=(-22, -11, -5, -4.5, -7))
    looped('rain.wood', rain[136690], -22, xf=1.2); looped('rain.window', rain[427549][SR:13 * SR], -23, 11, 2); looped('rain.tin', rain[413833], -20, 10, 1.5)
    looped('rain.inside', lp(rain[274877][2 * SR:14 * SR], 620, 2), -26, 11, 2); looped('drips', cloud([conv(d, space_ir('garage'))[:int(1.6 * SR)] for d in drop], 11, 2.6, 6, (-20, -4), (-5, 2)), -32, 10, 1.5)
    th = [F(53505, 25, m=False), F(432101, 25, m=False), F(434352, 25, m=False), F(432845, 25, m=False)]
    def loudest(x, d, pre): e = follow(mono(x), .02, .4); a = max(0, int(np.argmax(e > e.max() * .5) - pre * SR)); return fade(x[a:a + int(d * SR)], .02, 1.5)
    crack = lambda i: lay2(np.stack([nz(1.2, .10, 350, 12000, i + s) * (1 + 2 * (slow(1.2, i + s + 5, 60) ** 3)) for s in (0, 1)], 1) * .9, st(thump(75, 26, 2.2, .5)), loudest(th[0 if i % 2 else 1], 7, .1))
    save_('thunder.close', [crack(i) for i in range(3)], -10, bank='world', win=.3, stereo=True, bal=(-6, -4, -5.5, -8, -12)); save_('thunder.far', [lp(loudest(x, 9, 1.2), 700 + 200 * i, 1) for i, x in enumerate(th)], -16, bank='world', win=.6, stereo=True, bal=(-5, -3, -7, -16, -32))
    wind = {i: F(i, 40, m=False) for i in (407010, 422859, 420312)}
    looped('wind.light', wind[422859], -29, 10, 2, bal=(-15, -7, -4, -7, -14)); looped('wind.high', wind[407010], -22, 13, 2.5, bal=(-12, -6, -3.5, -7, -14)); w = sum(bp(noise(12 * SR, q), f, f * 1.12, 1) * slow(12, q + 9, .7) ** 2 * g for q, f, g in ((1, 410, 1), (2, 640, .8), (3, 905, .5))); looped('wind.gap', np.stack([w, np.roll(w, 900)], 1), -28, 11, 2)
    g = stereo_noise(9, 160, 2600, 11) * (np.interp(k(9), [0, 3, 4.6, 9], [0, .8, 1, 0]) ** 2)[:, None] * slow(9, 12, 3, .5)[:, None]; save_('wind.gust', [g], -21, bank='world', win=.5, stereo=True)
    looped('snow.air', stereo_noise(10, 300, 2400, 21) * slow(10, 22, .5, .5)[:, None], -38, 9, 2)
def place():
    river = F(361309, 40, m=False); looped('river', river[2 * SR:16 * SR], -23, 13, 2); looped('river.fast', F(320028, 40, m=False)[SR:14 * SR], -19, 12, 2)
    dam = lay2(F(349441, 25, m=False)[2 * SR:15 * SR] , F(335992, 25, m=False)[:10 * SR] * .6, stereo_noise(13, 24, 120, 7) * .1); looped('torrent', dam, -14, 12, 2, bal=(-9, -5, -5, -7, -10)); save_('dam.break', [sat(lay2(st(thump(60, 22, 3, .7)), F(366086, 25, m=False)[:7 * SR], fade(F(349441, 25, m=False)[:8 * SR], 1.2, 2)), 1.6)], -9, bank='world', win=.4, stereo=True, bal=(-5, -4, -6, -9, -14))
    pad = [x[:int(1.5 * SR)] for x in ev(316579, 3, 50, thr=.3, maxd=1.5)]; lap = cloud([lp(pitch(x, -4), 1800, 1) for x in pad], 13, .9, 3, (-16, -4), (-4, 1), .8); looped('lake', lay2(lap, stereo_noise(13, 200, 900, 6) * .004), -33, 12, 2); save_('paddle', pad + [pitch(pad[0], -2)], -21, bank='world')
    save_('splash.big', [lay((pitch(F(406073, 40), -9), 0), (thump(90, 40, .5, .1), 0), (nz(1.4, .3, 300, 6000, i, .02), -5), (F(328168, 60, a=i, b=i + 1), -9, .1)) for i in range(3)], -13, bank='world', bal=(-12, -6, -4.5, -5.5, -9))
    looped('birds.day', F(427085, 500, m=False)[:14 * SR], -33, 13, 2); looped('birds.dawn', lay2(F(431748, 500, m=False)[:14 * SR], F(392635, 500, m=False)[:14 * SR] * .5), -31, 13, 2); looped('night.crickets', lay2(F(395207, 700, m=False)[:14 * SR], F(371880, 700, m=False)[:14 * SR] * .3), -36, 13, 2)
    save_('owl', [F(398734, 200), F(417720, 150)], -26, bank='world', win=.3); save_('crow', [x for x in ev(391841, 4, 300, thr=.4, maxd=.9)], -22, bank='world')
    hum = lambda f, d, seed: sum(np.sin(2 * np.pi * f * h * k(d) + h) / h ** 1.1 * (1 + .1 * slow(d, seed + h, 6)) for h in (1, 2, 3, 4, 5, 6, 8, 10, 12, 14))
    n = hum(120, 6, 1) * .1 + bp(noise(6 * SR, 3), 3000, 8000, 1) * .05 * (np.sin(2 * np.pi * 120 * k(6)) > .6); looped('neon', n, -33, 6, .5, stereo=False); looped('fridge', F(413566, 40), -34, 12, 1.5, stereo=False); looped('lights.stadium', hum(60, 6, 9) * .1 + bp(noise(6 * SR, 5), 200, 1200, 1) * .01, -27, 6, .5, stereo=False)
    save_('light.clunk', [lay((thump(120, 60, .3, .05), 0), (F(48980, 60), -5), (nz(.05, .003, 1500, 9000, i), -4), (hum(120, .9, i)[:int(.9 * SR)] * .1 * np.interp(k(.9), [0, .1, .9], [0, 1, 0]), -12, .06)) for i in range(2)], -14, bank='world')
    save_('light.break', [lay((F(204134, 200), 0), (nz(.4, .05, 900, 9000, i), -3), (hum(120, .3, i) * .1 * np.exp(-k(.3) / .08), -6)) for i in range(2)], -16, bank='world')
    looped('tone.room', stereo_noise(9, 45, 320, 31) + stereo_noise(9, 400, 2400, 32) * .12, -46, 8, 1.5); looped('tone.library', lay2(stereo_noise(12, 40, 210, 33) + stereo_noise(12, 300, 1500, 34) * .1, cloud([pitch(x[:int(.4 * SR)], -5) for x in ev(214877, 3, 60, thr=.3)] + [WOOD()[2][:8000]], 12, .25, 3, (-26, -14)) * 3), -46, 11, 2); looped('tone.hall', conv(stereo_noise(9, 60, 500, 35), space_ir('gym'))[SR:9 * SR], -44, 7, 1.5); looped('tone.outside', stereo_noise(11, 30, 260, 36) * slow(11, 37, .8, .6)[:, None] + stereo_noise(11, 300, 1800, 38) * .07, -41, 10, 2)
    q = F(398271, 300); page = [F(257828, 250, a=.8, b=1.9), F(257828, 250, a=5.6, b=6.7), F(257828, 250, a=12.1, b=13.3), F(415536, 300, a=1.4, b=2.2)]; y = bed(12); r = R(5); [add(y, pan(fade(q[(a := int(r.uniform(0, 9) * SR)):a + int(1.8 * SR)], .1, .2), r.uniform(-1, 1)), r.uniform(0, 10) * SR, r.uniform(.2, .7)) for _ in range(12)]; [add(y, pan(p, r.uniform(-1, 1)), r.uniform(0, 10.5) * SR, .5) for p in page]; looped('scriptorium', y, -36, 11, 1.5)
    save_('page', page, -28, bank='world', win=.2); save_('shelf.creak', [F(214877, 80), pitch(F(214877, 80), -3), F(403353, 100)], -26, bank='world', win=.2); save_('book.fall', [lay((thump(130, 65, .3, .05), 0), (page[i], -9, .02), (nz(.1, .015, 300, 4000, i), -3)) for i in range(3)], -17, bank='world')
    b = [F(i, 40, m=False) for i in (252789, 172550, 55044)]; save_('bell.church', [fade(x[:int(9 * SR)], .001, 3) for x in b], -13, bank='world', win=.3, stereo=True); al = bed(6); [add(al, pitch(b[1], 5)[:int(3 * SR)], t * SR, .8) for t in np.arange(0, 3.3, .42)]; save_('bell.alarm', [fade(al, 0, 2)], -13, bank='world', win=.3, stereo=True)
    save_('candle', [F(434145, 200)[:int(2 * SR)]], -30, bank='world', win=.3)
def engine():
    # Engines are built from firing pulses so that they follow the throttle, with real idles layered under them
    def rev(rpm, cyl, d, rough, bright, seed, uneven=0.0):
        r = R(seed); f = rpm / 120 * cyl; n = int(d * SR); y = np.zeros(n + SR); cycles = max(1, round(d * rpm / 120)); d2 = cycles * 120 / rpm; pul = [lay((thump(150 * bright, 58, .09, .016), 0), (nz(.06, .008, 120, 2600 * bright, seed + c), -5), (modal([92, 187, 330, 610], [.03, .022, .016, .008], [1, .8, .5, .3], .12, seed + c), -2)) * r.uniform(1 - rough, 1 + rough) for c in range(cyl)]
        for q in range(cycles):
            for c in range(cyl): add(y, pul[c], max(0, (q + (c + (uneven if c % 2 else 0)) / cyl) * 120 / rpm + r.normal(0, .0006 * rough * 8)) * SR, r.uniform(1 - rough * .5, 1))
        m = int(d2 * SR); z = y[:m]; t = y[m:2 * m]; z[:len(t)] += t; z += bp(noise(m, seed), 300, 3500 * bright, 1) * .015 * np.sqrt(rpm / 1000); p = int(PADL * SR); return np.concatenate([z[-p:], z, z[:p]])
    for name, cyl, rpms, ro, br, un in (('v8', 8, (700, 1500, 2800, 4300), .22, .9, .35), ('i4', 4, (800, 1800, 3300, 5200), .10, 1.15, 0), ('bike', 1, (1500, 3200, 5600, 8200), .16, 1.5, 0), ('diesel', 6, (600, 1100, 1700, 2300), .14, .8, 0), ('marine', 2, (700, 1300, 2000, 2800), .2, .7, .2)):
        for j, rpm in enumerate(rpms): save_(f'engine.{name}.{j}', [rev(rpm, cyl, 2.2, ro, br, 7 + j, un)], -19 + j * 1.6, loop=True, bank='world', bal=[(-6, -4, -5, -11, -20), (-8, -4, -4, -9, -17), (-12, -5, -4, -7, -14), (-15, -6, -4, -6, -12)][j])
    save_('engine.cart', [make_loop(modal([190, 380, 570, 1140, 2280], [99] * 5, [1, .6, .4, .3, .12], 3, 1) * .2 + bp(noise(3 * SR, 1), 500, 3000, 1) * .03, 2.9, .4)], -27, loop=True, bank='world')
    looped('engine.bus.idle', F(51834, 30), -18, 9, 1.2, stereo=False); looped('engine.pickup.idle', F(186940, 30), -20, xf=.6, stereo=False)
    save_('engine.start', [F(46918, 40, b=3.5), F(387671, 40, b=3)], -17, bank='world', win=.3)
    s = F(131385, 200); looped('tire.skid', np.tile(fade(s[int(9 * SR):int(11 * SR)], .1, .1), 1) if rms(s[int(9 * SR):int(11 * SR)]) > .02 else F(426021, 200, b=1.6), -18, xf=.4, stereo=False); looped('tire.roll', bp(noise(5 * SR, 3), 90, 1400, 1) * slow(5, 4, 12, .7), -26, 4.6, .5, stereo=False); looped('tire.gravel', cloud(ev(321847, 10, 90, thr=.2, gap=.06, maxd=.2), 5, 55, 4, (-18, -4), (-3, 5), .3, stereo=False), -23, 4.5, .5, stereo=False)
    crash = F(346299, 40, m=False); m = ev(51105, 10, 80, thr=.15); hitm = [F(400866, 40, a=.8 * i, b=.8 * i + 1) for i in range(5)]
    save_('car.hit', [lay((hitm[i], 0), (thump(95, 42, .4, .07), 0), (m[i % len(m)], -5, .01), (nz(.2, .02, 300, 6000, i), -4)) for i in range(5)], -12, bank='world', bal=(-9, -4.5, -5, -7, -11)); save_('car.crash', [lay2(crash[int(.0 * SR):int(5 * SR)] if i == 0 else F(426021, 40, m=False), st(thump(80, 30, .9, .16))) for i in range(2)], -9.5, bank='world', win=.1, stereo=True, bal=(-8, -5, -5, -6.5, -10))
    save_('car.body', [lay((thump(105, 46, .35, .07), 0), (hitm[(i + 2) % 5], -7), (F(361030, 60), -9), (F(412125, 40), -2)) for i in range(4)], -13, bank='world', bal=(-7, -4, -5.5, -9, -15)); save_('car.door', [F(387983, 50), F(387195, 50)], -19, bank='world'); save_('car.horn', [F(433578, 100)[:int(1.2 * SR)], F(174841, 100)[:int(1.4 * SR)]], -14, bank='world', win=.2)
    save_('bus.air', [F(87316, 80)[:int(3 * SR)]], -19, bank='world', win=.2); tr = F(336332, 30, m=False); save_('train.pass', [fade(tr, 1, 2)], -14, bank='world', win=.6, stereo=True)
    hn = lambda d: sat(sum(np.sin(2 * np.pi * np.cumsum(f * (1 - .02 * np.exp(-k(d) / .06))) / SR + i) + .6 * np.sin(4 * np.pi * f * k(d)) + .35 * np.sin(6 * np.pi * f * k(d)) for i, f in enumerate((311, 370, 415, 494, 622))) * .2, 1.8) * np.interp(k(d), [0, .08, d - .25, d], [0, 1, 1, 0]); x = np.concatenate([hn(2.2), np.zeros(int(.35 * SR)), hn(2.0), np.zeros(int(.3 * SR)), hn(.55), np.zeros(int(.2 * SR)), hn(2.6)]); save_('train.horn', [conv(lp(x, 1900, 1), space_ir('open'))[:int(9.5 * SR)]], -16, bank='world', win=.4, stereo=True)
    fb = lambda d: np.sin(2 * np.pi * (1480 + 14 * np.sin(2 * np.pi * 5 * k(d))) * k(d)) * np.interp(k(d), [0, d * .7, d], [0, 1, 0]) ** 3; save_('pa.feedback', [lay((fb(1.3), 0), (nz(.1, .01, 300, 3000, 1), -12), (hum_(1.4), -22))], -21, bank='world', win=.3); save_('pa.click', [lay((thump(300, 160, .08, .012), 0), (nz(.05, .004, 500, 3500, i), 0)) for i in range(2)], -20, bank='world')
    ph = lambda d: sum(np.sin(2 * np.pi * f * k(d)) for f in (740, 932)) * np.interp(k(d), [0, .01, d - .02, d], [0, 1, 1, 0]); save_('buzzer', [conv(sat(sum(np.sign(np.sin(2 * np.pi * f * k(1.8))) for f in (180, 227)) * .4, 1.2) * np.interp(k(1.8), [0, .01, 1.75, 1.8], [0, 1, 1, 0]), space_ir('stadium'))[:int(5 * SR)]], -17, bank='world', win=.3, stereo=True)
def hum_(d): return sum(np.sin(2 * np.pi * 60 * h * k(d)) / h for h in (1, 2, 3, 5)) * np.interp(k(d), [0, .05, d], [1, 1, 0])
def ui():
    hb = lambda i: lay((thump(74, 40, .22, .05), 0), (lp(nz(.1, .02, 60, 400, i), 300), -8), (thump(62, 36, .22, .05), -4, .24)); save_('heart', [hb(i) for i in range(2)], -17, bal=(-2, -5, -20, -40, -50))
    g = [404327, 427972, 188057, 420015]; save_('player.hurt', [lay((pitch(F(361030, 80), -2 + i), -4), (thump(110, 52, .25, .05), 0), (nz(.12, .015, 300, 4000, i), -5)) for i in range(4)], -15, bal=(-8, -4, -5, -9, -15))
    save_('player.breath', [make_loop(F(386530, 150), None, .5)], -27, loop=True); y = lay((thump(90, 28, 1.6, .5), 0), (lp(noise(int(1.6 * SR), 1), 300, 1) * np.exp(-k(1.6) / .4), -8)); save_('player.down', [y], -15, win=.2); save_('player.up', [lay((F(434548, 120, b=1.2), -3), (F(396429, 120, b=.7), -6, .2), (thump(70, 90, .5, .15), -4))], -19, win=.2)
    save_('pickup.gun', [lay((F(396429, 120, a=.2, b=.6), -6), (x[:int(.6 * SR)], 0, .06)) for x in (F(402298, 200, a=1, b=1.6), F(340579, 200))], -20, win=.1); save_('pickup.ammo', [lay(*[(modal([3100 + 200 * j, 4700, 6900], [.05, .04, .03], [1, .7, .4], .3, j + i), -8 - j, .05 * j) for j in range(4)], (F(396429, 120, a=.3, b=.6), -5)) for i in range(2)], -22); save_('pickup.heal', [lay((F(263541, 200, b=.9), -4), (F(396429, 120, a=.5, b=1.2), -8, .3))], -22, win=.2)
    cas = [F(i, 500) for i in range(158991, 159009) if os.path.exists(f'{FSD}/{i}.wav')]; cas = [x for c in cas for x in ev_(c)][:12]; save_('shell.brass', cas or [modal([3900, 5700], [.04, .03], [1, .6], .2)], -24); save_('shell.shotgun', [lay((modal([830, 1490], [.02, .015], [1, .6], .1, i), 0), (nz(.03, .004, 1200, 6000, i), -4), (modal([900, 1600], [.015, .012], [1, .6], .08, i + 5), -6, .11)) for i in range(4)], -26)
    save_('ui.move', [lay((modal([210, 420], [.03, .02], [1, .4], .1, 1), 0), (nz(.02, .002, 1000, 6000, 1), -14))], -30); save_('ui.pick', [lay((thump(120, 70, .3, .06), 0), (modal([146.8, 220, 293.7], [.35, .3, .2], [1, .6, .4], .8, 1, .004), -6))], -24)
    save_('flashlight', [lay((nz(.02, .002, 1500, 9000, i), 0), (modal([1900, 3300], [.008, .006], [1, .6], .04, i), 0)) for i in range(2)], -28)
def ev_(x): e = events(x, .3, .08, maxd=.45); return [q / np.abs(q).max() for q in e[:3]]
ALL = dict(siege=siege, ruin=ruin, fire=fire, weather=weather, place=place, engine=engine, ui=ui)
if __name__ == '__main__':
    for q in sys.argv[1:] or ALL: ALL[q]()
