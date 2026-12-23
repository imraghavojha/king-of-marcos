"""The host by ear: contingent drums, horns and movement, unit warnings, bosses, horses and dogs.
python sfx/army.py [drums horns move warn boss horse crowd]"""
from kitbag import *
from music.arr import hit
from music.sampler import note, section
R = np.random.default_rng
def bed(d): return np.zeros((int(d * SR), 2))
def wrap(y, d):
    """Fold everything ringing past the bar line back to the start so the pattern loops exactly, then pad for the codec."""
    n = int(d * SR); z = y[:n].copy(); t = y[n:2 * n]; z[:len(t)] += t; p = int(PADL * SR); return np.concatenate([z[-p:], z, z[:p]])
def pattern(bpm, beats, hits, seed=0, people=1, spread=.4, jit=.006):
    """hits: (drum, beat, velocity, dB). Several players hit almost together."""
    d = beats * 60 / bpm; y = bed(d * 2); r = R(seed)
    for drum, b, v, g in hits:
        for q in range(people): add(y, pan(mono(hit(drum, min(1, v * r.uniform(.85, 1.1)), r)), r.uniform(-spread, spread)), max(0, b * 60 / bpm + r.normal(0, jit)) * SR, db(g) / np.sqrt(people))
    return wrap(y, d)
def looped(id, x, L, **k): save_(id, [x], L, loop=True, bank='army', **k)

def drums():
    # Pilgrims: one skin and wooden clappers, slow, slightly uneven
    looped('drum.pilgrims', pattern(76, 8, [('frame', b, .75 if b % 4 == 0 else .45, 0) for b in (0, 1.5, 2, 4, 5.5, 6, 7)] + [('clap', b + .02, .5, -9) for b in (3, 7)] + [('stick', b, .35, -10) for b in (1, 3, 3.25, 5, 7, 7.25)], 3, 2, jit=.017), -19)
    # Red Boar: tight rope snare, paid by the day
    roll = [('snare', b + k / 8, .30 + .05 * k, -4) for b in (3, 7) for k in range(8)]
    looped('drum.boar', pattern(112, 8, [('snare', b, .85 if b % 2 == 0 else .55, 0) for b in range(8) if b not in (3, 7)] + [('snare', b + q, .4, -3) for b in (0, 1, 2, 4, 5, 6) for q in (.5, .75)] + roll + [('gran', b, .5, -3) for b in (0, 4)], 4, 3, jit=.004), -17)
    # Saint Orsola: kettledrums in a gallop
    looped('drum.orsola', pattern(138, 8, [('timpD' if (b // 2) % 2 == 0 else 'timpA', b + q, v, 0) for b in range(8) for q, v in ((0, .8), (.5, .35), (.75, .5))], 5, 1, jit=.004), -17)
    # Guild: work rhythm on iron
    looped('drum.guild', pattern(88, 8, [('anvil', b, .7, -4) for b in (0, 2, 4, 6)] + [('brake', b, .45, -6) for b in (1, 3, 3.5, 5, 7, 7.5)] + [('tom', b, .8, 0) for b in (0, 2.5, 4, 6.5)] + [('stick', b, .5, -5) for b in (1.5, 5.5)], 6, 1, jit=.008), -18)
    # Lantern Brothers: one low bell and nothing else
    b = bed(24); bell = pitch(st(N('VCSL/Idiophones/Struck Idiophones/Hand Bells, Nepalese/HB_1.wav')), -9); add(b, bell[:11 * SR], 0, 1.0); add(b, pitch(bell, .15)[:11 * SR], 6.4 * SR, .45); looped('drum.lantern', wrap(b, 12), -30)
    # Household: everything, together
    looped('drum.household', pattern(92, 8, [('taiko', b, .95, 0) for b in (0, 3, 4, 7)] + [('timpD', b, .8, -2) for b in (0, 4)] + [('timpA', b, .7, -2) for b in (3, 7)] + [('snare', b + k / 4, .3 + .04 * k, -9) for b in (2, 6) for k in range(8)] + [('gran', 0, .9, 0)], 7, 2, jit=.006), -15)
    # Orders the drummer beats, heard over the fight
    save_('drum.steady', [mono(pattern(120, 2, [('frame', 0, .9, 0), ('frame', .5, .5, 0), ('frame', 1, .9, 0)], s, 2))[int(PADL * SR):] for s in range(3)], -15, bank='army')

def horns():
    sp = lambda x, ir='open', w=.25: lay2(x, conv(x, space_ir(ir)) * w)
    def seq(notes, inst, players=1, **k):
        y = bed(sum(d for _, d, _ in notes) + 1.5); t = 0
        for m, d, kw in notes:
            if m: add(y, section(inst, m, d, players=players, **{**k, **kw}), t * SR)
            t += d
        return y
    cow = lambda m, d, i: sat(shelf_(seq([(m, d, dict(bend=[(0, -1.6), (.18, 0), (d * .55, .25), (d * .8, -.35), (d + .2, -2.2)], env=[(0, .5), (.15, .9), (.8, .7), (1, .4)]))], 'tptS' if False else 'horn', 1, vel=.95, vib=.10, vibr=6.3, rel=.12, att=.03)) * 3, 2.4) + pan(bp(noise(int((d + 1.5) * SR), i), 600, 3000) * .02 * np.interp(np.arange(int((d + 1.5) * SR)) / SR, [0, .05, d, d + .1], [0, 1, 1, 0]), 0)
    save_('horn.pilgrims', [sp(cow(56 + i, 1.5 + .4 * i, i)) for i in range(3)], -14, bank='army', win=.4, bal=(-40, -14, -3, -5, -15), stereo=True)
    save_('horn.boar', [sp(seq([(62, .22, {}), (None, .05, {}), (62, .16, {}), (69 if i else 67, 1.1, dict(env=[(0, .9), (.3, .7), (1, 1)]))], 'tpt', 2, vel=.9, rel=.1, att=.008), 'street') for i in range(2)], -14, bank='army', win=.4, stereo=True)
    def hunt(i):  # natural-harmonic hunting call, two riders
        m = 50; p = [(m + 7, .16, {}), (m + 12, .16, {}), (m + 16, .16, {}), (m + 19, .55, {}), (m + 16, .16, {}), (m + 19, 1.3, dict(bend=[(0, -.6), (.1, 0), (1.1, 0), (1.5, -3)]))]
        return sp(seq(p if i else p[1:4] + p[1:4] + p[5:], 'horn', 3, vel=1.0, rel=.07, att=.006))
    save_('horn.orsola', [hunt(i) for i in range(2)], -14, bank='army', win=.4, stereo=True, bal=(-40, -13, -3.5, -4.5, -13))
    save_('horn.guild', [sp(sat(seq([(57, .3, dict(bend=[(0, -1), (.08, 0)])), (60, .3, {}), (62 if i else 64, 1.2, dict(vib=.35, vibr=5.6, bend=[(0, -.8), (.14, 0)]))], 'ob', 2, vel=.95, rel=.08, att=.01) * 4, 2.6), 'street') for i in range(2)], -16, bank='army', win=.4, stereo=True, bal=(-40, -22, -4, -3, -11))
    def big(i): y = bed(5.6); [add(y, section(n, m, 3.4, .98, players=p, env=[(0, .55), (.2, .85), (.75, 1), (1, .8)], bend=[(0, -.5), (.25, 0)], att=.05, rel=.8), t * SR, g) for n, m, p, t, g in (('horn', 50, 4, 0, 1), ('tbn', 45, 3, .02, 1), ('tuba', 38, 2, 0, 1.2), ('tbn', 38, 2, .02, .9), ('horn', 57 if i else 53, 3, .9, .9))]; return sp(y, 'open', .4)
    save_('horn.household', [big(i) for i in range(2)], -12, bank='army', win=.6, stereo=True, bal=(-14, -5, -4, -7, -17))
def shelf_(x): return peak(x, 900, 7, .8)

STEP = {}
def steps(name):
    if name not in STEP: STEP[name] = {'boot': lambda: ev(321543, 10, 50, thr=.3, gap=.14, maxd=.4), 'gravel': lambda: ev(321847, 10, 50, thr=.3, gap=.14, maxd=.4)}[name]()
    return STEP[name]
def crowdwalk(n, bpm, dur, src, seed, sync=.05, g=(-10, 0), p=(-2, 2), far=(1200, 9000)):
    """n people walking. sync is the timing spread within one step in seconds: small is drilled, large is a mob."""
    r = R(seed); sp_ = 60 / bpm; N_ = round(dur / sp_ / 2) * 2; d = N_ * sp_; y = bed(d * 2); m = min(n, 60); per = 1
    for k in range(m):
        side = r.uniform(-1, 1); off = r.normal(0, sync) if sync < .3 else r.uniform(0, sp_ * 2); dist = r.uniform(0, 1); gg = db(r.uniform(*g) - 10 * dist); cut = far[1] * (far[0] / far[1]) ** dist; own = src[r.integers(len(src))]
        for s in range(N_):
            x = src[r.integers(len(src))] if r.random() < .5 else own; x = lp(pitch(x[:int(.4 * SR)], r.uniform(*p)), cut, 1); add(y, pan(x, side), max(0, s * sp_ + off + r.normal(0, .012 + sync * .2)) * SR, gg)
    return y[:int(d * 2 * SR)], d
def sprinkle(y, src, d, per_s, seed, g=(-20, -8), p=(-3, 3), w=1.0):
    r = R(seed); 
    for _ in range(int(per_s * d)): add(y, pan(pitch(src[r.integers(len(src))], r.uniform(*p)), r.uniform(-w, w)), r.uniform(0, d) * SR, db(r.uniform(*g)))
def texture(seed, d, lo, hi, g, rate_=2.0, depth=.6):
    n = int(d * SR); x = np.stack([bp(noise(n, seed + c), lo, hi, 1) for c in (0, 1)], 1); m = lp(np.abs(noise(n, seed + 7)), rate_, 1); m = m / m.max(); return x / rms(x) * db(g) * (1 - depth + depth * m)[:, None]

def move():
    boot = steps('boot'); grit = steps('gravel'); mail = [x[:int(.3 * SR)] for x in ev(431156, 12, 300, thr=.12, gap=.1)]; wood = [ev(i, 1)[0] for i in range(406270, 406277)]; leather = ev(145032, 4, 150, thr=.2) or [F(145032, 150)]
    buckle = [x[:int(.3 * SR)] for x in ev(204045, 10, 400, thr=.15, gap=.12)]; cloth = [F(396429, 150, a=.2 * i, b=.2 * i + .45) for i in range(6)]; bell = [N(f'VCSL/Idiophones/Struck Idiophones/Sleigh Bells/{f}.wav')[:int(.5 * SR)] for f in ('Sleighbells_Hit_rr1_Mid', 'Sleighbells_Hit_rr2_Mid', 'sleighbell2_hit_2')]
    plate = [x[:int(.35 * SR)] for x in ev(51105, 8, 250, thr=.12, gap=.12)]; bare = [lay((lp(x[:int(.3 * SR)], 1500, 1), 0), (thump(115, 60, .1, .02), -5)) for x in ev(221650, 10, 60, thr=.25, gap=.14, maxd=.35) + ev(217901, 6, 60, thr=.25, gap=.14, maxd=.35)]; clop = ev(182504, 14, 80, thr=.25, gap=.1, maxd=.3); chain = ev(413160, 6, 300, thr=.2, gap=.15, maxd=.4) + mail; creak = [F(35501, 120, a=a, b=a + .7) for a in (.5, 2, 3.5, 5, 6.5)] + [F(403353, 120, b=1)]; anv = [F(386108, 200, b=.7), F(414848, 150, b=.6)]
    def out(id, y, d, L): looped(id, wrap(y, d), L, stereo=True)
    for tag, n, L in (('few', 9, -25), ('many', 60, -20)):
        k = 1 if tag == 'few' else 3.2
        y, d = crowdwalk(min(n, 22), 104, 6.6, bare, 1, .5, g=(-14, 0), p=(-3, 3)); y *= .6; sprinkle(y, cloth, d, 2 * k, 2, (-28, -14)); sprinkle(y, wood, d, 1.6 * k, 3, (-22, -10), (-4, 5))
        for q in range(3 if tag == 'few' else 9): m = pitch(F(338964, 150)[int((1 + 1.1 * q) * SR):int((8.2 + 1.1 * q) * SR)], -4.5 - .5 * (q % 4)); m = lp(m, 2200, 1); add(y, pan(fade(m / rms(m), .4, .4), (q % 5) / 2.5 - .8), 0, .028 / np.sqrt(3 if tag == 'few' else 9) * (1 if tag == 'few' else 1.7))  # they pray under their breath as they walk
        out('move.pilgrims.' + tag, y, d, L - 1)
        y, d = crowdwalk(n, 112, 6.4, boot, 11, .028, p=(-4, 0)); sprinkle(y, leather, d, 2.2 * k, 12, (-22, -10)); sprinkle(y, buckle, d, 3.5 * k, 13, (-24, -12)); sprinkle(y, wood, d, .8 * k, 14, (-22, -12), (-6, -2)); out('move.boar.' + tag, y, d, L)
        y, d = crowdwalk(n * 2, 150, 6.4, clop, 21, .5, p=(-3, 2)); sprinkle(y, bell, d, 4 * k, 22, (-26, -14), (-2, 3)); sprinkle(y, leather, d, 1.4 * k, 23, (-24, -12)); out('move.orsola.' + tag, y, d, L)
        y, d = crowdwalk(n, 92, 6.5, grit, 31, .2, p=(-3, 1)); sprinkle(y, chain, d, 3 * k, 32, (-20, -8)); sprinkle(y, anv, d, .7 * k, 33, (-26, -16), (0, 7)); sprinkle(y, creak, d, 1.0 * k, 34, (-20, -9), (-7, 0)); sprinkle(y, wood, d, 1.2 * k, 35, (-22, -12)); out('move.guild.' + tag, y, d, L)
        y = texture(41, 13.6, 700, 5200, -34, 1.6, .9); d = 6.8; sprinkle(y, cloth, d, 2.4 * k, 42, (-20, -8), (-1, 4)); sprinkle(y, [lp(b, 700) for b in bare], d, 1.6 * n / 9, 43, (-28, -18)); out('move.lantern.' + tag, y, d, L - 8)
        y, d = crowdwalk(n, 92, 6.52, [lay((b, 0), (plate[i % len(plate)], -11)) for i, b in enumerate(boot)], 51, .018, p=(-6, -2)); sprinkle(y, plate, d, 3 * k, 52, (-24, -12)); sprinkle(y, mail, d, 5 * k, 53, (-22, -10)); out('move.household.' + tag, y, d, L)
    # the whole host on the road, heard as ground more than feet
    y, d = crowdwalk(60, 100, 9.6, [lp(b, 1400, 1) for b in boot], 61, .06, far=(300, 1500)); y += texture(62, d * 2.001, 25, 160, -20, 2.4, .5)[:len(y)] * .8; y += texture(63, d * 2.001, 1800, 5200, -42, 1.2, .8)[:len(y)]; out('move.host', y, d, -20)

def warn():
    """Each special unit announces itself in time to be answered."""
    breath_in = F(394732, 120); wood = [ev(i, 1)[0] for i in range(406270, 406277)]; chain = [x[:int(.35 * SR)] for x in ev(431156, 10, 300, thr=.15, gap=.1)]; k = lambda d: np.arange(int(d * SR)) / SR
    # siphoneer: two strokes of a leaking bronze pump, then the roar
    def pump(i): y = np.zeros(int(1.7 * SR)); [add(y, lay((bp(noise(int(.34 * SR), i + j), 500, 4200, 1) * np.sin(np.pi * k(.34) / .34) ** .7, -7), (pitch(F(403353, 200, b=.5), -5 - j), -9), (thump(170, 90, .15, .03), 0, .30), (modal([410, 930, 1720], [.12, .08, .05], [1, .7, .4], .4, i), -9, .30)), t * SR) for j, t in enumerate((0, .55, 1.1))]; return y
    save_('warn.siphoneer', [pump(i) for i in range(3)], -16, bank='army', win=.1)
    roar = F(396890, 40); x = lay((roar[:int(6 * SR)], 0), (lp(noise(6 * SR, 3), 500, 1), -4)); save_('siphon.fire', [make_loop(x, 6)], -13, loop=True, bank='army', bal=(-13, -6, -4, -6, -11))
    # hornblower: a big chest filling, two seconds before the call. Cut him down before it ends
    br = F(434548, 180); inh = [pitch(x, p)[:int(1.7 * SR)] for x, p in ((breath_in[int(.45 * SR):int(2.0 * SR)], -3), (br[int(.95 * SR):int(1.65 * SR)], -5), (breath_in[int(.45 * SR):int(2.0 * SR)], -4.5))]
    save_('warn.hornblower', [lay((fade(x, .12, .06), 0), (F(145032, 200, b=.5), -20, .2)) for x in inh], -17, bank='army', win=.2, bal=(-50, -24, -6, -2.5, -8))
    # netter: weighted net whirling faster and faster overhead
    def whirl(i): d = 1.9; t = k(d); f = np.interp(t, [0, d], [1.9, 4.2 + .3 * i]); ph = np.cumsum(f) / SR; a = np.clip(np.sin(2 * np.pi * ph), 0, 1) ** 2.2; z = bp(noise(len(t), i), 260, 2600, 1) * a * np.interp(t, [0, .3, d], [.3, .7, 1]); z = z / np.abs(z).max(); [add(z, chain[int(q) % len(chain)] * .16, np.argmax(ph >= q + .25)) for q in range(int(ph[-1]))]; return fade(z, .02, .05)
    save_('warn.netter', [whirl(i) for i in range(3)], -17, bank='army', win=.2); save_('net.land', [lay((nz(.35, .06, 250, 5000, i, .01), 0), (chain[i], -3, .02), (chain[i + 3], -6, .09), (thump(110, 60, .2, .04), -4)) for i in range(3)], -16, bank='army')
    # falconer: the kite's cry, then wings
    cry = F(33194, 600); e = events(cry, .2, .3, maxd=2.2); e = sorted(e, key=len)[-3:] or [cry]; save_('warn.falconer', [x[:int(2.2 * SR)] / np.abs(x).max() for x in e] + [pitch(e[-1], 2)[:int(1.8 * SR)]], -16, bank='army', win=.2)
    save_('falcon.wing', [pitch(F(413738, 120), -4 + i)[:int(1.0 * SR)] for i in range(3)] , -22, bank='army'); save_('falcon.stoop', [pitch(F(164201, 80), i * 2) for i in range(2)], -17, bank='army')
    # hookman: iron on concrete
    def drag(i): d = 2.4; t = k(d); m = lp(np.abs(noise(len(t), i)), 9, 1); m /= m.max(); s = F((340606, 392055, 337399)[i % 3], 300, a=(.3, 12, .1)[i % 3], b=(2.2, 15, .7)[i % 3]); s = np.tile(s, int(np.ceil(len(t) / len(s))))[:len(t)]; z = s * 1.0 + bp(noise(len(t), i + 5), 1900, 6200, 1) * .06 * m ** 2 + modal([890, 1730, 2650, 3900], [.6, .5, .4, .3], [.02, .02, .02, .01], d, i) + bp(noise(len(t), i + 8), 820, 960, 1) * m * .35; return fade(z, .08, .25)
    save_('warn.hookman', [drag(i) for i in range(3)], -18, bank='army', win=.3, bal=(-34, -18, -7, -3, -6)); save_('hook.throw', [lay((F(422506, 100), 0), (chain[i], -3, .05), (chain[i + 1], -5, .18), (chain[i + 4], -8, .3)) for i in range(3)], -17, bank='army'); save_('hook.bite', [lay((K(f'sword/clash/seax-katana-{i + 1}'), 0), (thump(160, 70, .2, .03), -3), (chain[i], -5, .05)) for i in range(3)], -14, bank='army')
    # porter: you feel the steps before you see him
    save_('warn.porter', [lay((thump(74, 33, .55, .11), 0), (nz(.2, .03, 120, 1500, i), -9), (F(400866, 80, a=.6 * i, b=.6 * i + .5), -15, .05), (steps('boot')[i], -8), (lp(F(400866, 60, a=.6 * i, b=.6 * i + .5), 400), -10, .1)) for i in range(4)], -14, bank='army', win=.1, bal=(-3, -5, -10, -14, -20))
    save_('porter.throw', [lay((pitch(F(218895, 80, b=1.2), -4), -2), (pitch(F(422513, 50), -7), 0, .25), (F(400866, 80, b=.5), -10, .2)) for i in range(2)], -15, bank='army')
    # censer bearer: chain swing, small bell, hiss of coals, every 1.6 s
    def cens(i): y = np.zeros(int(3.2 * SR)); [add(y, lay((chain[(i + j) % 10], -8), (chain[(i + j + 3) % 10], -12, .16), (F(413160, 300, a=1.1 * j, b=1.1 * j + .7), -5, .05), (bp(noise(int(.8 * SR), i + j), 1800, 7000, 1) * np.sin(np.pi * k(.8) / .8) ** 2, -16), (pitch(N('VCSL/Idiophones/Struck Idiophones/Hand Bells, Nepalese/HB_3.wav')[:SR], 5), -15, .1)), t * SR, 1 if j else .8) for j, t in enumerate((0, 1.6))]; return y
    save_('warn.censer', [cens(i) for i in range(3)], -19, bank='army', win=.2)
    # pavise: a door-sized shield set down hard
    save_('warn.pavise', [lay((F(145032, 150, b=.6), -10), (wood[i], 0, .5), (thump(105, 48, .4, .07), 2, .5), (modal([140, 236, 370, 610], [.12, .09, .06, .03], [1, .8, .6, .3], .5, i), -3, .5), (nz(.3, .04, 200, 3000, i), -5, .5)) for i in range(3)], -13, bank='army', bal=(-7, -3.5, -6, -11, -16)); save_('pavise.fall', [lay((wood[i + 2], 0), (thump(88, 40, .5, .1), 2), (modal([112, 190, 300], [.2, .14, .1], [1, .8, .5], .6, i), 0), (wood[i + 1], -7, .17), (nz(.4, .07, 150, 2400, i), -4)) for i in range(2)], -12, bank='army')
    # climber: hook bites the parapet, rope creaks, feet on the wall
    save_('warn.climber', [lay((K(f'sword/clash/spear-katana-{i + 1}'), 0), (nz(.2, .02, 1200, 8000, i), -5), (F(35501, 180, a=1.5 * i + .5, b=1.5 * i + 1.7), -9, .35), (steps('gravel')[i], -8, .9), (steps('gravel')[i + 2], -9, 1.4)) for i in range(3)], -16, bank='army'); save_('ladder.set', [lay((wood[i], 0), (wood[i + 3], -2, .06), (thump(150, 80, .2, .04), 0), (F(214877, 120), -9, .2)) for i in range(3)], -15, bank='army')
    save_('ladder.climb', [lay(*[(wood[(i + j) % 7][:9000], -4 * (j % 2), .31 * j) for j in range(5)], *[(steps('boot')[j], -8, .31 * j + .03) for j in range(5)]) for i in range(2)], -21, bank='army')
    # duelist: three slow blows of the pommel on a shield
    save_('warn.duelist', [lay(*[x for j in range(3) for x in ((wood[(i + j) % 7], 0, .42 * j), (K(f'sword/clash/sabre-katana-{j + 1}'), 0, .42 * j), (modal([620, 1370, 2410, 3630], [.3, .24, .18, .1], [.7, 1, .8, .4], .7, j), -9, .42 * j), (thump(140, 72, .25, .05), -4, .42 * j))]) for i in range(2)], -14, bank='army')
    # lantern brother: cloth, a held breath, a candle dying, the shutter
    sn = [F(i, 150) for i in (406646, 406648, 406644)]; save_('warn.lantern', [lay((pitch(fade(br[int(a * SR):int((a + 1) * SR)], .05, .2), -2.5), 0), (F(396429, 200, a=.3 * i, b=.3 * i + .8), -5, .3)) for i, a in enumerate((.95, 1.95, 4.4))], -24, bank='army', win=.2, bal=(-50, -22, -5, -3, -8))
    save_('lantern.snuff', [pitch(x[:int(1.6 * SR)], -1) for x in sn], -22, bank='army', win=.2); save_('lantern.shutter', [lay((K('sword/shing/seax-draw-fast-1')[:9000], -6), (modal([1900, 3100, 4700, 6900], [.5, .4, .3, .2], [.5, 1, .7, .4], 1.3, i, .004), -10), (nz(.05, .004, 1500, 9000, i), 0), (wood[i][:4000], -6)) for i in range(2)], -17, bank='army')
    # looter: somebody else's gun, badly handled
    save_('warn.looter', [lay(*[(buck, -3 * j, .16 * j) for j, buck in enumerate([ev(204045, 8, 300, thr=.15)[(i + j) % 5][:12000] for j in range(4)])], (F(396429, 150, b=.8), -6), (nz(.05, .003, 1500, 9000, i), -6, .7)) for i in range(3)], -20, bank='army')
    save_('warn.surgeon', [lay((F(221650, 100, a=1.2 * i, b=1.2 * i + 2), 0), (F(172624, 200, a=i, b=i + .7), -8, 1.1), (ev(211454, 3, 400)[0], -20, .4)) for i in range(3)], -21, bank='army', win=.3)
    rk = ev(426204, 5) + ev(426205, 5) + ev(169547, 4, thr=.15)
    # sapper: steady picks behind the wall
    save_('warn.sapper', [lay(*[(lp(x, 1500 + 500 * i, 1), g, t) for j in range(4) for x, g, t in ((F(386108, 100, b=.5), -5, .55 * j), (rk[j % len(rk)][:9000], 0, .55 * j + .01), (thump(120, 55, .25, .05), 0, .55 * j))]) for i in range(3)], -17, bank='army')
    save_('warn.firePot', [lay((F(426209, 60)[:int(1.6 * SR)], 0), (F(415531, 300, a=1, b=1.6), -6)) for _ in range(1)] + [pitch(F(426208, 60), 1)], -18, bank='army', win=.2)
    save_('brace.wall', [lay(*[(wood[(i + j) % 7], -2 * j, .035 * j + .01 * i) for j in range(6)], (thump(120, 60, .3, .06), 2, .05), (chain[i], -8, .05)) for i in range(4)], -13, bank='army', bal=(-9, -3.5, -5, -9, -14))

def boss():
    """Heard before seen."""
    coins = [x[:int(.5 * SR)] for x in ev(214510, 14, 400, thr=.12, gap=.1)]; wood = [ev(i, 1)[0] for i in range(406270, 406277)]; r = R(3); chain = [x[:int(.35 * SR)] for x in ev(431156, 10, 300, thr=.15, gap=.1)]; boot = steps('boot'); plate = [x[:int(.4 * SR)] for x in ev(51105, 8, 200, thr=.12, gap=.12)]; k = lambda d: np.arange(int(d * SR)) / SR
    room = lambda x, ir, w: lay2(st(x) / np.abs(x).max(), conv(x / np.abs(x).max(), space_ir(ir)) * w)
    save_('boss.quartermaster', [lay(*[(coins[j % len(coins)], -2 * (j % 3), .21 * j + r.uniform(0, .04)) for j in range(9)], (F(433673, 200, a=3 * i, b=3 * i + 1.6), -5, .8), *[(wood[j % 7][:3000], -13, 1.2 + .11 * j) for j in range(6)]) for i in range(3)], -19, bank='army', win=.3)
    bell = [N(f'VCSL/Idiophones/Struck Idiophones/Sleigh Bells/{f}.wav')[:int(.7 * SR)] for f in ('Sleighbells_Hit_rr1_Mid', 'Sleighbells_Hit_rr2_Mid')]; clop = ev(182504, 10, 60, thr=.25, gap=.1, maxd=.35)
    save_('boss.champion', [lay(*[y for j in range(6) for y in ((pitch(clop[j], -5), 0, .5 * j), (thump(95, 45, .25, .05), -2, .5 * j), (pitch(bell[j % 2], -3), -9, .5 * j + .02))], (pitch(F(32043, 60), -3), 1, 1.1 + i)) for i in range(2)], -15, bank='army', win=.3)
    save_('boss.herald', [room(lay(*[y for j in range(3) for y in ((pitch(wood[(i + j) % 7], -7), 0, .75 * j), (thump(92, 46, .5, .09), 3, .75 * j), (modal([155, 262, 410], [.16, .1, .07], [1, .7, .5], .6, j), 0, .75 * j))]), 'hall', .5) for i in range(2)], -13, bank='army', stereo=True)
    page = [F(327519, 250, a=a, b=a + .8) for a in (.3, 4, 8)]; quill = F(387927, 400); save_('boss.archivist', [lay((quill[int(4 * i * SR):int((4 * i + 1.9) * SR)], 0), (page[i], -3, 2.0), (F(193808, 300, a=3 * i, b=3 * i + 1.6), -14, 1.2)) for i in range(3)], -25, bank='army', win=.3)
    def king(i): y = np.zeros(int(4.8 * SR)); [add(y, lay((pitch(boot[j], -6), 0), (thump(82, 38, .4, .08), 1), (plate[(i + j) % len(plate)], -7, .03), (chain[j], -13, .1)), (.95 * j + (.12 if j % 2 else 0)) * SR) for j in range(4)]; n = int(3.6 * SR); s = bp(noise(n, i), 2100, 5600, 1) * lp(np.abs(noise(n, i + 4)), 5, 1); s = s / np.abs(s).max() * .16 + modal([1310, 2240, 3460], [2, 1.6, 1], [.006, .006, .005], 3.6, i); add(y, fade(s, .1, .4), .7 * SR); add(y, pitch(F(386530, 120, b=2.2), -4), 2.2 * SR, .16); return y
    save_('boss.king', [room(king(i), 'hall', .28) for i in range(2)], -17, bank='army', stereo=True, win=.3)

def horse():
    g = [F(175356, 40)] + [F(i, 40) for i in (321940, 166099, 321692)]; clop = ev(182504, 14, 60, thr=.25, gap=.1, maxd=.35); soft = [lay((thump(105, 48, .22, .05), 0), (lp(c, 1800, 1), -5), (nz(.14, .03, 250, 3000, i), -9)) for i, c in enumerate(clop)]
    def gallop(n, d, seed, src, sp_=.44, far=(1500, 9000)):
        r = R(seed); N_ = round(d / sp_); d = N_ * sp_; y = bed(d * 2)
        for h in range(n):
            o = r.uniform(0, sp_); dist = r.uniform(0, 1); side = r.uniform(-1, 1) if n > 1 else 0; cut = far[1] * (far[0] / far[1]) ** dist
            for s in range(N_):
                for q, v in ((0, .7), (.115, .85), (.19, 1.0), (.30, .55)): add(y, pan(lp(pitch(src[r.integers(len(src))], r.uniform(-3, 1)), cut, 1), side), max(0, o + s * sp_ + q * sp_ / .44 + r.normal(0, .008)) * SR, v * db(-9 * dist) * r.uniform(.8, 1.1))
        return y, d
    y, d = gallop(1, 5.3, 1, clop); looped('horse.gallop.road', wrap(y, d), -17); y, d = gallop(1, 5.3, 2, soft); looped('horse.gallop.grass', wrap(y, d), -17)
    y, d = gallop(14, 7, 3, soft + clop[:4]); t = texture(5, d * 2.001, 28, 130, -18, 5, .6)[:len(y)]; looped('horse.charge', wrap(y / rms(y) * .1 + t * .16, d), -14, stereo=True, bal=(-6, -3.5, -6, -10, -17))
    y, d = gallop(40, 8, 4, [lp(s, 900, 1) for s in soft], far=(300, 1200)); looped('horse.herd.far', wrap(y / rms(y) * .1 + texture(6, d * 2.001, 24, 110, -17, 4, .6)[:len(y)] * .6, d), -16, stereo=True)
    r = R(8); y = bed(8); [add(y, pan(clop[r.integers(len(clop))], 0), max(0, .56 * s + q + r.normal(0, .012)) * SR, r.uniform(.6, 1)) for s in range(7) for q in (0, .14, .28, .42)]; looped('horse.walk', wrap(y, 3.92), -22)
    nei = [F(419231, 150)] + ev(347036, 2, 150, thr=.3, maxd=2.6) + ev(398091, 3, 150, thr=.3, maxd=2.2); save_('horse.neigh', nei, -15, bank='army', win=.2); save_('horse.snort', [pitch(F(32043, 90), i * -1.5) for i in range(2)] + ev(400702, 3, 90, thr=.3, maxd=1.4), -20, bank='army', win=.2)
    save_('horse.scream', [sat(pitch(x, 2), 1.8) for x in nei[:3]], -13, bank='army', win=.2); save_('horse.fall', [lay((thump(78, 34, .6, .12), 0), (clop[i], -6), (clop[i + 3], -8, .1), (F(400866, 80, b=.6), -11, .06), (thump(70, 40, .4, .08), -4, .22)) for i in range(3)], -12, bank='army')
    y = bed(12); b = [N(f'VCSL/Idiophones/Struck Idiophones/Sleigh Bells/{f}.wav')[:int(.5 * SR)] for f in ('Sleighbells_Hit_rr1_Mid', 'Sleighbells_Hit_rr2_Mid')]; sprinkle(y, b, 5, 7, 9, (-20, -8)); sprinkle(y, ev(145032, 4, 150, thr=.2) or [F(145032)], 5, 1.5, 10); looped('horse.harness', wrap(y, 5), -29)
    bk = [pitch(F(420448, 90), -5), pitch(F(420449, 90), -6), pitch(F(142641, 90), -4)] + [pitch(x, -2) for x in ev(364662, 6, 90, thr=.3, maxd=.7)]; save_('dog.bark', bk, -14, bank='army', win=.08); save_('dog.growl', [pitch(F(142641, 60), -7), pitch(F(393573, 60, a=2, b=4.2), -8)], -21, bank='army', win=.3); save_('dog.yelp', [pitch(F(387686, 200, a=a, b=a + .4), 5) for a in (.2, 1.4)], -18, bank='army')

def crowd():
    """Crowd beds at four sizes, calm and fighting, from real gatherings with intelligible words blurred out."""
    src = {i: F(i, 90, m=False) for i in (196310, 316640, 237683, 99966, 191916, 338964, 250936)}
    def smear(ids, d, seed, layers, p=(-5, 0), cut=None):
        r = R(seed); y = bed(d)
        for _ in range(layers):
            x = src[ids[r.integers(len(ids))]]; a = r.integers(0, max(1, len(x) - 3 * SR)); s = pitch(x[a:a + r.integers(2 * SR, 5 * SR)], r.uniform(*p)); s = fade(s, .5, .5); s = s[:, ::-1] if r.random() < .5 else s; add(y, s, r.uniform(-1, d - 1.5) * SR if r.random() > .1 else 0, r.uniform(.4, 1))
        return lp(y, cut, 1) if cut else y
    for tag, ids, lay_, cut, L in (('murmur.small', (338964, 191916), 10, 3600, -28), ('murmur.large', (338964, 196310), 40, 2400, -24), ('fight.small', (250936, 316640), 14, 7000, -20), ('fight.large', (316640, 196310, 250936, 99966), 46, 4200, -16), ('fight.host', (99966, 316640, 196310), 80, 1700, -15), ('stadium', (99966, 237683, 191916), 40, 5200, -17)):
        looped('crowd.' + tag, make_loop(smear(ids, 11, len(tag), lay_, cut=cut), 10.5, 1.5), L, stereo=True)
    def swell(ids, seed, d, up, cut): y = smear(ids, d, seed, 30, cut=cut); t = np.arange(len(y)) / SR; return y * (np.interp(t, [0, up, d * .6, d], [0, 1, .7, 0]) ** 1.5)[:, None]
    save_('crowd.roar', [swell((99966, 250936, 316640), i, 5, .7, 5200) for i in range(3)], -13, bank='army', win=.5, stereo=True); save_('crowd.gasp', [swell((237683,), i + 9, 3.2, .5, 4200) for i in range(2)], -17, bank='army', win=.4, stereo=True); save_('crowd.break', [swell((316640, 196310), i + 20, 4.5, .4, 3600) for i in range(2)], -16, bank='army', win=.4, stereo=True)
def lay2(a, b): n = max(len(a), len(b)); y = np.zeros((n, 2)); y[:len(a)] += st(a); y[:len(b)] += st(b); return y
ALL = dict(drums=drums, horns=horns, move=move, warn=warn, boss=boss, horse=horse, crowd=crowd)
if __name__ == '__main__':
    for q in sys.argv[1:] or ALL: ALL[q]()
