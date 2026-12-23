"""Impacts, shields, blades, arrows, footsteps, bodies. python sfx/combat.py [imp steel arrows foot body blast]"""
from kitbag import *
R = np.random.default_rng
def debris(src, n, d, seed, p=(-4, 4), g=(-26, -10), tau=.16, bright=9000):
    """Fragments falling after a hit."""
    r = R(seed); y = np.zeros(int(d * SR))
    for i in range(n):
        x = src[r.integers(len(src))]; t = min(r.exponential(tau) + .015, d * .85); add(y, lp(pitch(x[:int(.25 * SR)], r.uniform(*p)), bright, 1), t * SR, db(r.uniform(*g)))
    return fade(y, 0, .05)

def impacts():
    rock = ev(426204, 8) + ev(426205, 8) + ev(169547, 10, thr=.15); wood = [ev(i, 1)[0] for i in range(406270, 406277)]; crack = [F(183453, 60, b=.5)] + ev(257094, 8) + ev(109359, 5)
    anv = [F(i, 80, b=1.2) for i in (386108, 414848)] + ev(400866, 6); glass = [F(i, 200, b=1.6) for i in (84702, 204134, 401619)] + ev(348106, 5, 200, maxd=1.6)
    shard = ev(321139, 10, 800, thr=.1, gap=.06) + ev(84702, 10, 900, thr=.08, gap=.06); mail = ev(431156, 10, 300, thr=.15, gap=.1); mud = ev(36362, 12, thr=.2); splash = ev(316579, 4, thr=.2)
    snow = ev(379212, 8, thr=.2); leaf = [F(257094, 700, a=t, b=t + .18) for t in np.linspace(.1, 2.6, 8)]; sp = [F(361030, 60)]; plunk = [F(406073, 40)]; bs = [F(i, 90, b=1.4) for i in (337366, 337375)]
    def S5(id, f, bal, L=-15, n=6): save_(id, [f(i, R(1000 + i * 7)) for i in range(n)], L, bal=bal, win=.03)
    S5('imp.concrete', lambda i, r: lay((nz(.3, .012, 700, 11000, i), 0), (rock[i % len(rock)][:9000], -3), (thump(190, 85, .2, .03), -5), (debris(rock, 9, .7, i), -4), (nz(.5, .1, 2500, 9000, i + 50, .01), -24)), (-20, -10, -6, -4, -6))
    S5('imp.asphalt', lambda i, r: lay((nz(.3, .01, 500, 7000, i), 0), (pitch(rock[(i + 3) % len(rock)][:7000], -4), -3), (thump(160, 70, .2, .035), -3), (debris(rock, 6, .5, i + 9, (-7, 0)), -8)), (-17, -8, -5, -5, -9))
    S5('imp.limestone', lambda i, r: lay((nz(.3, .016, 400, 6500, i), 0), (pitch(rock[(i + 5) % len(rock)][:9000], -6), 0), (thump(150, 75, .25, .04), -3), (debris(rock, 14, .9, i + 19, (-9, -1), bright=5000), -5), (nz(.7, .16, 1500, 6000, i + 60, .015), -20)), (-16, -7, -4, -6, -11))
    S5('imp.brick', lambda i, r: lay((nz(.3, .01, 700, 9000, i), 0), (modal([740 * r.uniform(.9, 1.1), 1390, 2230], [.03, .022, .014], [1, .7, .5], .2, i), -7), (rock[(i + 7) % len(rock)][:9000], -4), (thump(170, 80, .2, .03), -6), (debris(rock, 11, .8, i + 29, (-3, 5)), -5)), (-20, -10, -5, -4, -7))
    S5('imp.stucco', lambda i, r: lay((nz(.25, .014, 400, 7000, i), 0), (thump(180, 90, .2, .03), -3), (debris(rock, 16, .8, i + 39, (2, 9), (-30, -16), .2, 7000), 0), (nz(.6, .13, 1800, 8000, i + 70, .01), -18)), (-18, -7, -5, -5, -9))
    S5('imp.drywall', lambda i, r: lay((nz(.2, .018, 250, 4500, i), 0), (thump(150, 95, .22, .04), 0), (modal([210, 335, 480], [.05, .035, .03], [1, .6, .5], .3, i), -7), (debris(rock, 8, .6, i + 49, (3, 9), (-34, -20), .2, 6000), 0)), (-16, -4, -4, -9, -15))
    S5('imp.wood', lambda i, r: lay((crack[i % len(crack)][:20000], 0), (wood[i % 7], -2), (nz(.2, .008, 900, 9000, i), -4), (thump(190, 100, .2, .03), -6), (debris(crack, 6, .6, i + 59, (3, 10), (-30, -14)), 0)), (-20, -8, -4, -5, -9))
    S5('imp.metal', lambda i, r: lay((pitch(anv[i % len(anv)][:40000], r.uniform(-3, 5)), 0), (nz(.2, .006, 1500, 12000, i), -4), (modal(np.array([420, 1130, 2070, 3390, 5110]) * r.uniform(.8, 1.3), [.16, .12, .09, .06, .04], [.6, 1, .8, .5, .3], .7, i), -9), (thump(210, 110, .15, .02), -8)), (-24, -11, -6, -4, -6))
    S5('imp.glass', lambda i, r: lay((glass[i % len(glass)], 0), (nz(.15, .006, 2500, 14000, i), -5), (debris(shard, 14, 1.1, i + 69, (-2, 6), (-24, -8), .28, 16000), 0)), (-34, -20, -9, -3, -4))
    S5('imp.tile', lambda i, r: lay((modal(np.array([1900, 2870, 4310]) * r.uniform(.85, 1.2), [.02, .016, .012], [1, .8, .6], .15, i), -4), (nz(.2, .007, 1500, 12000, i), 0), (rock[(i + 2) % len(rock)][:7000], -5), (debris(shard + rock, 9, .8, i + 79, (-3, 5)), -5)), (-24, -13, -7, -3, -6))
    S5('imp.flesh', lambda i, r: lay((pitch(sp[0], r.uniform(-5, 1)), -4), (thump(130, 65, .2, .045), 0), (nz(.15, .02, 250, 2600, i), -4), (mud[i % len(mud)][:7000], -10)), (-13, -3, -5, -10, -18), -16)
    S5('imp.cloth', lambda i, r: lay((nz(.15, .022, 200, 3200, i), 0), (thump(110, 65, .16, .035), -2)), (-14, -4, -4, -9, -18), -19)
    S5('imp.mail', lambda i, r: lay((mail[i % len(mail)][:14000], 0), (thump(130, 70, .2, .04), -1), (nz(.1, .006, 2000, 10000, i), -6), (modal([2900, 4300, 6100], [.03, .025, .02], [1, .8, .5], .15, i), -14)), (-17, -7, -6, -4, -7))
    S5('imp.plate', lambda i, r: lay((modal(np.array([510, 1240, 1870, 2960, 4230, 5870]) * r.uniform(.82, 1.22), [.34, .28, .2, .14, .1, .06], [.5, 1, .8, .7, .4, .25], 1.1, i), -6), (pitch(bs[i % 2], r.uniform(-3, 4)), -4), (nz(.1, .004, 1800, 12000, i), -1), (thump(180, 90, .16, .03), -5)), (-22, -10, -6, -3.5, -7))
    S5('imp.grass', lambda i, r: lay((thump(140, 60, .2, .035), 0), (nz(.2, .03, 300, 4000, i), -4), (leaf[i % 8], -12)), (-10, -4, -6, -10, -16), -18)
    S5('imp.dirt', lambda i, r: lay((thump(150, 55, .25, .045), 0), (nz(.25, .028, 250, 4500, i), -2), (debris(rock, 14, .8, i + 89, (-8, -1), (-34, -18), .22, 3500), 0)), (-9, -4, -6, -9, -15), -16)
    S5('imp.mud', lambda i, r: lay((mud[i % len(mud)][:16000], 0), (thump(130, 50, .25, .05), 0), (debris(mud, 6, .6, i + 99, (0, 6), (-26, -14)), 0)), (-10, -4, -5, -9, -14), -16)
    S5('imp.water', lambda i, r: lay((pitch(plunk[0], r.uniform(-4, 3)), 0), (nz(.6, .09, 700, 8000, i, .006), -7), (splash[i % len(splash)][:30000] if splash else plunk[0], -4)), (-18, -8, -5, -5, -8), -16)
    S5('imp.snow', lambda i, r: lay((snow[i % len(snow)][:8000], 0), (thump(110, 55, .2, .04), -2), (nz(.3, .05, 1200, 7000, i, .003), -14)), (-13, -6, -5, -7, -11), -19)
    S5('imp.carpet', lambda i, r: lay((thump(140, 65, .2, .04), 0), (nz(.12, .015, 200, 2600, i), -3)), (-9, -3, -7, -13, -24), -18)
    S5('imp.foliage', lambda i, r: lay((leaf[i % 8], 0), (leaf[(i + 3) % 8], -4, .03), (nz(.1, .008, 1200, 9000, i), -4)), (-30, -18, -9, -4, -4), -20)
    # ricochets: a spinning fragment whose pitch falls as it leaves
    def ric(i):
        r = R(i); d = r.uniform(.45, .9); k = np.arange(int(d * SR)) / SR; f = r.uniform(2100, 4300) * (1 + r.uniform(.05, .25) * np.exp(-k / .05)) * np.exp(-k * r.uniform(.5, 1.6)); wob = 1 + .5 * np.sin(2 * np.pi * np.cumsum(r.uniform(38, 90) * np.exp(-k * .8)) / SR)
        ph = 2 * np.pi * np.cumsum(f * (1 + .012 * noise(len(k), i) * .5)) / SR; x = (np.sin(ph) + .4 * np.sin(2.02 * ph)) * wob + bp(noise(len(k), i + 5), 1800, 7000) * .5 * wob; return dec(x, d * .3, .006)
    save_('ricochet', [ric(i) for i in range(8)], -19)
    def snap(i): r = R(i); return lay((nz(.05, .0011, 1800, 16000, i, .0001), 0), (thump(900, 300, .04, .004), -4), (nz(.4, .07, 900, 6000, i + 9, .004), -21))
    save_('bullet.crack', [snap(i) for i in range(6)], -15, win=.01)
    def whiz(i): k = np.arange(int(.34 * SR)) / SR; f = 2600 / (1 + np.exp((k - .15) * 34)) + 900; return bp(noise(len(k), i), 700, 7000) * np.exp(-((k - .15) / .045) ** 2) + .35 * np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-((k - .15) / .05) ** 2)
    save_('bullet.whiz', [whiz(i) for i in range(5)], -20)

def steel():
    cl = sorted(os.listdir(SK + '/sword/clash')); sw = sorted(os.listdir(SK + '/sword/chop')); wood = [ev(i, 1)[0] for i in range(406270, 406277)]; crack = [F(183453, 60, b=.7)] + ev(109359, 5) + ev(132408, 8, thr=.2); mail = ev(431156, 10, 300, thr=.15, gap=.1); bs = [F(i, 90) for i in (337366, 337375)]
    save_('blade.clash', [lay((K('sword/clash/' + f[:-5]), 0), (modal(np.array([1730, 2890, 4210, 5630, 7480]) * (1 + .05 * (i % 5 - 2)), [.55, .42, .3, .2, .12], [1, .9, .7, .5, .3], 1.4, i), -15), (thump(200, 90, .12, .02), -11)) for i, f in enumerate(cl[::3])][:8], -14, bal=(-24, -13, -7, -3.5, -6))
    save_('blade.swing', [K('sword/chop/' + f[:-5]) for f in sw if 'sabre' in f or 'katana' in f][:8], -20)
    save_('pole.swing', [lay((K('sword/chop/' + f[:-5]), 0), (pitch(F(o, 60), -3), -3)) for f, o in zip([f for f in sw if 'axe' in f or 'spear' in f], (422498, 422511, 422512, 422513, 422506, 422496))], -18)
    save_('blade.draw', [K('sword/shing/' + f[:-5]) for f in sorted(os.listdir(SK + '/sword/shing')) if 'dagger' not in f][:6], -20)
    save_('blade.hit', [lay((pitch(F(361030, 60), r - 2), -3), (thump(140, 60, .2, .04), 0), (nz(.12, .012, 900, 7000, r), -8), (mail[r][:9000], -9)) for r in range(5)], -15, bal=(-12, -4, -5, -8, -14))
    save_('knife.stab', [lay((pitch(F(361030, 90), 2 + r), 0), (nz(.1, .015, 800, 6000, r), -5), (F(257926, 90) if r % 2 else np.zeros(9), -14, .02)) for r in range(4)], -20)
    save_('shove', [lay((thump(120, 60, .25, .05), 0), (nz(.2, .03, 200, 2600, r), -3), (mail[r + 2][:12000], -8, .02)) for r in range(4)], -15, bal=(-11, -3, -6, -10, -16))
    save_('shield.hit', [lay((wood[r % 7], 0), (thump(150, 82, .3, .05), 0), (modal([190, 310, 520, 870], [.07, .05, .04, .02], [1, .7, .5, .3], .35, r), -4), (nz(.1, .006, 900, 8000, r), -7)) for r in range(6)], -13, bal=(-14, -4, -4.5, -8, -13))
    save_('shield.break', [lay((crack[r % len(crack)][:34000], 0), (crack[(r + 3) % len(crack)][:30000], -2, .02), (wood[r % 7], -2), (thump(140, 60, .3, .05), 0), (debris(crack, 16, 1.0, r, (0, 8), (-22, -8), .25), 0)) for r in range(5)], -12, bal=(-13, -5, -4.5, -6, -10))
    save_('shield.clack', [lay((wood[r % 7], 0), (wood[(r + 2) % 7], -3, .03 + .01 * r), (mail[r][:9000], -12)) for r in range(5)], -17, bal=(-17, -5, -4, -8, -13))
    save_('plate.fall', [lay((bs[r % 2][:30000], -6, .02), (thump(105, 45, .4, .07), 0), (F(340579, 150), -8, .05 + r * .02), (mail[r][:12000], -5, .09), (mail[r + 3][:12000], -9, .24), (nz(.3, .05, 150, 1800, r), -5)) for r in range(5)], -13, bal=(-10, -5, -5.5, -6, -10))
    save_('body.fall', [lay((thump(100, 42, .35, .07), 0), (F(412125, 40), -2), (nz(.3, .05, 150, 2400, r), -5), (thump(90, 50, .2, .04), -8, .11 + r * .02), (F(396429, 100, a=.1 * r, b=.5 + .1 * r), -10, .06)) for r in range(5)], -15, bal=(-7, -3.5, -7, -13, -20))
    save_('plate.move', ev(433673, 0) or [lay((F(340579, 200), -8), (mail[r][:12000], 0, .03)) for r in range(6)], -24, bal=(-30, -16, -7, -3, -5))
    save_('mail.move', [lay((mail[r][:12000], 0), (mail[(r + 4) % 10][:12000], -5, .07)) for r in range(6)], -25, bal=(-34, -20, -8, -3, -4))

def arrows():
    fb = sorted(os.listdir(SK + '/sword/flyby')); bow = [f[:-5] for f in fb if 'recurve' in f]; bolt = [f[:-5] for f in fb if 'bolt' in f]
    ar = [K('sword/flyby/' + f) for f in bow]; bl = [K('sword/flyby/' + f) for f in bolt]; dart = [F(387478), F(387479)] + [ev(i, 1)[0] for i in (406270, 406273, 406277)]; crack = ev(257094, 6)
    save_('arrow.pass', ar, -18); save_('bolt.pass', bl, -17)
    def loose(i, f0=128, t=.05): r = R(i); return lay((thump(f0 * 1.7, f0, .3, t), 0), (modal([f0, f0 * 2.03, f0 * 3.1, f0 * 5.2], [.09, .06, .04, .02], [1, .8, .5, .3], .35, i), -2), (nz(.12, .01, 700, 7000, i), -3), (pitch(F(394103, 200, b=.4), 5), -14, .01))
    save_('bow.loose', [loose(i, 120 + i * 9) for i in range(5)], -17, bal=(-18, -6, -4, -6, -13))
    save_('bow.draw', [lay((pitch(F(145032, 150), -3 + i), 0), (F(35501, 200, a=1 + i, b=1.8 + i), -14)) for i in range(3)], -28)
    save_('crossbow.loose', [lay((loose(i, 92, .07), 0), (F(219455 if i % 2 else 219457, 80, b=.5), -7), (dart[2 + i % 3], -2), (modal([610, 1430, 2380], [.05, .04, .03], [1, .7, .4], .2, i), -12)) for i in range(4)], -14, bal=(-14, -5, -4.5, -6, -11))
    rat = [N('VCSL/Idiophones/Struck Idiophones/Ratchet/' + f) for f in ('Ratchet1_Crank_rr1_Mid.wav', 'Ratchet1_Crank_rr3_Mid.wav', 'Ratchet2_Crank_v1_rr1_Mid.wav')]
    save_('crossbow.wind', [lay((pitch(rat[i][:int(1.7 * SR)], -7), 0), (F(35501, 150, a=2 * i, b=2 * i + 1.7), -12), (dart[3], -4, 1.62)) for i in range(3)], -23, win=.3, bal=(-26, -11, -5, -5, -9))
    def stick(i, a, L): return lay((a, 0), (thump(170, 95, .15, .025), -3), (modal([330, 610, 930], [.09, .06, .04], [1, .6, .3], .3, i, .002), L), (nz(.06, .004, 1500, 9000, i), -6))
    save_('arrow.wood', [stick(i, dart[i % 5], -8) for i in range(5)], -18, bal=(-20, -7, -4, -6, -12))
    save_('arrow.stone', [lay((crack[i % len(crack)][:7000], 0), (nz(.06, .004, 2500, 12000, i), 0), (modal([2700, 3900], [.02, .02], [1, .6], .1, i), -8)) for i in range(5)], -20, bal=(-30, -16, -7, -3.5, -6))
    save_('arrow.earth', [lay((thump(150, 80, .15, .03), 0), (nz(.1, .012, 400, 5000, i), -3), (modal([240, 410], [.06, .04], [1, .5], .2, i, .003), -8)) for i in range(5)], -21, bal=(-13, -4, -5, -9, -15))
    save_('arrow.flesh', [lay((thump(140, 75, .15, .03), 0), (pitch(F(361030, 80), 3 + i), -6), (nz(.06, .006, 900, 7000, i), -5)) for i in range(4)], -18, bal=(-14, -4, -5, -8, -14))
    # volleys as one event: hundreds of strings, the pass overhead, the landing
    bows = [loose(i, 110 + i * 8) for i in range(8)]; hum = lambda k: np.exp(-((k - .3) / .28) ** 2)
    save_('volley.loose', [cloud(bows, 1.1, lambda t: 170 * np.exp(-((t - .22) / .16) ** 2) + 4, s, (-16, 0), (-3, 4), .9, (2500, 7000)) for s in range(3)], -16, stereo=True, win=.2)
    hiss = lambda s, d=2.8: np.stack([bp(noise(int(d * SR), s + c), 900, 6500, 1) for c in (0, 1)], 1) * np.exp(-((np.arange(int(d * SR)) / SR - d * .55) / (d * .2)) ** 2)[:, None]
    def vp(s): x = cloud([a for a in ar + bl], 2.8, lambda t: 70 * np.exp(-((t - .5) / .2) ** 2) + 1, s, (-18, 0), (-3, 5), 1, (4000, 12000)); return x / np.abs(x).max() + hiss(s)[:len(x)] * .10
    save_('volley.pass', [vp(s) for s in range(3)], -16, stereo=True, win=.3)
    land = [stick(i, dart[i % 5], -8) for i in range(5)] + [c[:7000] * .7 for c in crack[:4]] + [lay((thump(150, 80, .12, .025), 0), (nz(.08, .01, 400, 5000, i), -3)) for i in range(6)]
    save_('volley.land', [cloud(land, 1.8, lambda t: 95 * np.exp(-((t - .28) / .2) ** 2) + 2, s, (-20, 0), (-4, 4), 1, (3000, 12000)) for s in range(3)], -15, stereo=True, win=.2)

def foot():
    st_ = dict(concrete=(321543, 340454), gravel=(321847, 195458), wood=(405112, 388504, 232567), snow=(379212, 94322), mud=(36362, 85604), puddle=(328168,), metal=(422687, 232664), carpet=(68685, 217901), tile=(403167,), leaves=(400664,))
    H = {}
    for s, ids in st_.items():
        h = []
        for i in ids:
            try: h += [x for x in ev(i, 10, 50, thr=.3, gap=.14, maxd=.42) if len(x) > .05 * SR]
            except Exception as e: print('foot', s, i, repr(e)[:60])
        H[s] = h
    print({k: len(v) for k, v in H.items()})
    scuff = [nz(.16, .03, 500, 5000, i, .01) for i in range(8)]
    def mk(id, base, bal, L, f=lambda x, i: x, n=8): b = H[base]; save_('foot.' + id, [f(b[i % len(b)], i) for i in range(min(n, max(4, len(b))))], L, bal=bal)
    mk('concrete', 'concrete', (-24, -11, -6, -4, -7), -22, lambda x, i: lay((x, 0), (thump(125, 70, .1, .02), -12)))
    mk('tile', 'tile' if H['tile'] else 'concrete', (-19, -9, -5, -4.5, -8), -22)
    mk('dirt', 'gravel', (-11, -4, -5, -9, -14), -23, lambda x, i: lay((lp(x, 3000, 1), 0), (thump(105, 55, .12, .03), 0)))
    mk('gravel', 'gravel', (-18, -9, -6, -4, -6), -21)
    mk('grass', 'gravel', (-13, -6, -6, -6, -8), -25, lambda x, i: lay((thump(95, 55, .1, .025), -4), (bp(noise(9600, i), 1500, 9000, 1) * np.hanning(9600) * .6, -5), (lp(x, 2500, 1), -9)))
    mk('wood', 'wood', (-14, -4, -4.5, -8, -13), -20)
    mk('metal', 'metal', (-19, -7, -5, -5, -9), -20); mk('snow', 'snow', (-15, -7, -5, -5.5, -9), -22); mk('mud', 'mud', (-13, -5, -5, -7, -12), -21)
    mk('water', 'puddle', (-17, -8, -5, -5, -8), -20); mk('carpet', 'carpet', (-9, -3, -7, -14, -24), -28)
    save_('foot.wet', [x * 1 for x in H['puddle'][:6]] or [scuff[0]], -26, bal=(-30, -18, -8, -4, -4))
    save_('foot.bare', [lay((nz(.09, .012, 150, 2200, i), 0), (thump(110, 60, .1, .02), -3), (nz(.06, .01, 1500, 6000, i + 9, .004), -14)) for i in range(6)], -27, bal=(-13, -4, -5, -10, -17))
    save_('land', [lay((thump(105, 48, .25, .05), 0), (H['concrete'][i % len(H['concrete'])], 0), (F(396429, 100, a=.1 * i, b=.4 + .1 * i), -9, .02)) for i in range(4)], -17, bal=(-10, -4, -5.5, -8, -13))
    save_('slide', [lay((bp(noise(int(.9 * SR), i), 300, 5200, 1) * np.interp(np.arange(int(.9 * SR)) / SR, [0, .05, .4, .9], [0, 1, .5, 0]), 0), (F(396429, 100), -4)) for i in range(3)], -23, win=.2)
    save_('gear', [F(396429, 120, a=.25 * i, b=.25 * i + .5) for i in range(6)] + ev(424371, 4, 120, maxd=.5), -30)

def body():
    save_('blood', [lay((pitch(F(361030, 90), 4 - i), 0), (ev(36362, 6)[i][:6000], -8, .05)) for i in range(4)], -23)
    save_('bone', [lay((F(257926), 0), (F(21914), -4, .01), (pitch(F(361030, 60), -3 + i), -3)) for i in range(4)], -19)
    crack = ev(132408, 10, thr=.2); hit = [F(400866, 40)]; 
    save_('crush', [lay((thump(85, 38, .4, .08), 0), (F(412125, 40), 0), (F(257926), -6, .02), (pitch(F(361030, 60), -4), -4), (ev(400866, 6)[i % 5][:14000], -9)) for i in range(4)], -13, bal=(-7, -4, -6, -10, -15))

def blast():
    ex = {i: F(i, 22, m=False) for i in (113747, 162260, 353928, 268556, 186929, 426161, 161342, 388329, 80401, 367622)}; rock = ev(426204, 8) + ev(169547, 10, thr=.15) + ev(238764, 10, thr=.2)
    metal = ev(51105, 10, thr=.15) + [F(340579)]
    def boom(i, body, deb, sub=55, d=3.2, crack=0, drive=2.2):
        r = R(i); n = int(d * SR); y = np.zeros((n, 2)); a, b = body
        add(y, pitch(sat(ex[a], drive), r.uniform(-2, 1))[:n], 0, 1.0); add(y, pitch(ex[b], r.uniform(-5, -2))[:n], 200, .7)
        add(y, st(thump(sub * 2.6, sub * .62, 1.2, .22)), 0, .9); add(y, st(nz(.3, .02, 300, 9000, i)), 0, .6 * db(crack))
        if deb: add(y, cloud(deb, d * .9, lambda t: 46 * np.exp(-t * 4.5), i, (-28, -8), (-6, 3), .9, (2500, 9000)), .12 * SR, 1.0)
        return fade(y, .0002, .5)
    bal = (-6, -4, -6, -10, -15)
    save_('blast.grenade', [boom(i, b, rock, 60, 2.6, 3) for i, b in enumerate([(113747, 186929), (268556, 353928), (186929, 162260)])], -8.5, bal=(-8, -5, -5.5, -8, -12), stereo=True)
    save_('blast.dynamite', [boom(i + 10, b, rock, 48, 3.6) for i, b in enumerate([(162260, 268556), (353928, 113747), (388329, 162260)])], -8, bal=bal, stereo=True)
    save_('blast.propane', [lay2(boom(i + 20, b, metal, 42, 4.0, -3), F(415531, 60, m=False)) for i, b in enumerate([(367622, 162260), (80401, 353928)])], -8, bal=(-5, -4, -6.5, -11, -16), stereo=True)
    pot = F(214456, 50); save_('blast.firePot', [lay((F(84702, 200, b=1.2), -2), (F(426209, 40), 2, .03), (pot, 0, .08), (thump(95, 40, .6, .14), -1, .03), (nz(1.2, .3, 200, 2500, i, .04), -9, .04)) for i in range(3)], -11, bal=(-10, -5, -4.5, -7, -11))
    save_('blast.boulder', [lay2(boom(i + 30, b, rock + rock, 40, 3.4, -4), F(366086, 30, m=False)[:int(3 * SR)] * .5) for i, b in enumerate([(161342, 80401), (388329, 367622), (426161, 161342)])], -8.5, bal=(-6, -4.5, -5.5, -9, -14), stereo=True)
    fw = sorted(f[:-4] for f in os.listdir(FSD) if '434255' <= f[:-4] <= '434411' and len(f) == 10)
    save_('firework.burst', [lay((F(f, 40, b=3), 0), (thump(100, 45, .5, .1), -4)) for f in ['422079', '434255'] + fw[1:5]], -11)
    def fizz(i): n = int(1.3 * SR); k = np.arange(n) / SR; f = 700 + 1700 * k / 1.3; return (np.sin(2 * np.pi * np.cumsum(f + 60 * np.sin(2 * np.pi * 21 * k)) / SR) * .3 + bp(noise(n, i), 1500, 9000) * 1.2) * np.interp(k, [0, .05, 1, 1.3], [0, 1, .6, 0])
    save_('firework.rise', [fizz(i) for i in range(3)], -19, win=.3)
    # what a blast sounds like from far away: only the low end, spread over time by the ground
    def far(i): x = mono(ex[(162260, 353928, 268556, 161342)[i]]); q = conv(lp(x, 420, 2)[:int(1.2 * SR)], space_ir('open')); return q / np.abs(q).max()
    save_('blast.far', [far(i) for i in range(4)], -13, win=.2, bal=(-5, -3, -7, -20, -40), stereo=True)
    save_('tinnitus', [np.stack([np.sin(2 * np.pi * f * np.arange(4 * SR) / SR) for f in (5870, 5912)], 1) * np.interp(np.arange(4 * SR) / SR, [0, .08, 4], [0, 1, 0])[:, None] ** 2], -34, win=.5, stereo=True)
def lay2(a, b): n = max(len(a), len(b)); y = np.zeros((n, 2)); y[:len(a)] += a; y[:len(b)] += b * .5; return y
ALL = dict(imp=impacts, steel=steel, arrows=arrows, foot=foot, body=body, blast=blast)
if __name__ == '__main__':
    for k in sys.argv[1:] or ALL: ALL[k]()
