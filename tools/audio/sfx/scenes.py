"""What the film scenes ask for: src/client/audio/README.md, "Sounds of the scenes", says what is heard at which second. Each is one stereo recording as long as its picture.
Noise, struck bodies and computed throats. No recording is used, so there is nothing to credit. Runs alone, on any machine.
python sfx/scenes.py [title caught below tunnel pen later]     then pack.py sfx"""
from places import *
VOICE = -15   # loudest 0.4 s of a spoken line in a scene, dBFS
class Tape:
    """Lay things down at a second, a level and a side (-1 left, 1 right)."""
    def __init__(s, d): s.y = np.zeros((int(d * SR), 2)); s.d = d
    def put(s, x, t, g=0., p=0.): add(s.y, pan(mono(x), p) if x.ndim == 1 else x, int(t * SR), db(g)); return s
    def bed(s, x, g=0., p=0.): return s.put(x[:len(s.y)], 0, g, p)
    def cut(s, t, over=.006): a, b = int(t * SR), int((t + over) * SR); s.y[a:b] *= np.linspace(1, 0, b - a)[:len(s.y[a:b]), None]; s.y[b:] = 0; return s
    def room(s, name, wet): s.y = s.y + wet * np.stack([mono(conv(s.y[:, c], space_ir(name)))[:len(s.y)] for c in (0, 1)], 1); return s
def keep(id, t, against, bal=None): save_(id, [np.stack([hp(t.y[:, c], 24, 1) for c in (0, 1)], 1)], VOICE + against, bank='scene', win=.4, bal=bal, stereo=True)
n_ = lambda d, i, a, b: unit(bp(noise(int(d * SR), i), a, b, 1))
env = lambda d, *p: np.interp(k(d), *zip(*p))
def leather(i, d=.5): return groan(d, i, 38, [310, 620, 1150], [.016, .012, .008])
def boot(i, wet=1., hard=0.):
    """A heel, then the sole. Wet grass gives, gravel answers."""
    return unit(lay((thump(120, 58, .16, .035), -2), (nz(.12, .03, 260, 2400, i), -5, .012), (unit(grains(.2, 420 * wet + 40, 1400, 6500, .004, i) * ex(.2, .06)), -9, .03), (knock([210, 480], .1, i, .02), -8 + 6 * hard)))
def mail(i): return unit(at_([(knock([2900, 4300, 6100, 8200], .05, i * 13 + q, .008), float(R(i * 7 + q).uniform(0, .22)), float(R(i + q).uniform(.2, 1))) for q in range(16)], .4))
def banner(i, d=1.1):
    """A big cloth that snaps: a low push of air, and an edge that cracks."""
    y = np.zeros(int(d * SR)); [add(y, lay((nz(.16, .035, 90, 900, i * 11 + q, .003), 0), (nz(.03, .006, 900, 5200, i * 11 + q), -7)), int(t * SR), float(R(i + q).uniform(.4, 1))) for q, t in enumerate(np.cumsum(R(i).uniform(.08, .22, 6))) if t < d - .2]; return unit(y)
def snort(i): d = .75; return unit(bp(noise(int(d * SR), i), 260, 2600, 1) * env(d, (0, 0), (.05, 1), (.3, .5), (.75, 0)) * (1 + .8 * np.sign(np.sin(2 * np.pi * (31 + 3 * i) * k(d) * (1 - .25 * k(d))))))
def cough(i): x = lambda s, d, g: shaped(throat(['a', 'o'], d, [150, 118], .3, s) * .5 + 1.4 * n_(d, s, 500, 2600), .006, d * .7) * g; return unit(at_([(x(i, .16, 1), 0, 1), (x(i + 1, .2, .8), .27, 1)], .6))
def title():
    # He is in the car with it. Eight cylinders, and then not all of them.
    t = Tape(6.2); r = R(3); at = 0.; stumble = ((.22, .1), (.55, .16), (.92, .2))
    while at < 1.3:
        dip = max([np.exp(-((at - c) / w) ** 2) for c, w in stumble]); left = max(0, 1 - max(0, at - .95) / .35); rate = 46 * (1 - .55 * dip) * (.35 + .65 * left)
        if r.random() > .55 * dip: t.put(lay((thump(118, 52, .09, .02), 0), (nz(.05, .012, 120, 900, int(at * 999)), -7), (knock([310, 720, 1500], .06, int(at * 777), .01), -15)), at, 20 * np.log10(.25 + .75 * left) + r.uniform(-2, 1) + 3 * dip, r.uniform(-.2, .2))
        at += 1 / rate
    t.put(lay((thump(70, 31, .5, .1), 0), (knock([88, 190, 420], .4, 4, .06), -6), (knock([1300, 2100], .2, 5, .03), -20, .05)), 1.32, 2)
    d = 3.1; f = 38 + 300 * np.exp(-k(d) / 1.25); fan = np.sin(2 * np.pi * np.cumsum(f) / SR) * .4 + n_(d, 9, 240, 1500) * (1 + .5 * np.sin(2 * np.pi * np.cumsum(f / 7) / SR)); t.put(fan * env(d, (0, 0), (.25, 1), (3.1, 0)) ** 1.6, 1.15, -17, .15)
    def crank(i, d):
        y = np.zeros(int(d * SR) + SR // 5); [add(y, lay((knock([165, 340, 910], .09, i + q, .018), 0), (nz(.07, .02, 700, 2600, i + q), -9)), int(q / 9.5 * SR), .7 + .3 * (q % 2)) for q in range(int(d * 9.5))]; m = len(y); w = np.sin(2 * np.pi * np.cumsum(230 + 40 * np.sin(2 * np.pi * 9.5 * k(m / SR)[:m])) / SR); return lay((unit(y), 0), (nz(.02, .004, 900, 5000, i), -4), (w * env(m / SR, (0, 1), (d, 1), (d + .05, 0))[:m], -17))
    t.put(crank(20, .42), 1.55, -5).put(crank(40, .62), 2.12, -4)
    for q, s in enumerate((2.95, 3.2, 3.62, 4.1, 4.75, 5.6)): t.put(knock([2380, 4120, 6300], .09, q, .012), s, -17 - q, .1 * (q % 3 - 1))
    keep('film.engine.dies', t.room('room', .12), -3)
    # Seventeen hundred, and not a word.
    def host(d, near):
        t = Tape(d); r = R(7 + near); t.bed(n_(d, 1, 160, 900) * wander(d, .7, 1, .4, 1), -21 - 3 * near, -.4).bed(n_(d, 2, 200, 1100) * wander(d, .8, 2, .4, 1), -21 - 3 * near, .4)
        for q in range(int(d * (3 if near else 2.4))): t.put(lp(banner(q, 1.0), 1100 if not near else 2600, 1), r.uniform(-.2, d - .6), r.uniform(-19, -9), r.uniform(-1, 1))
        for q in range(int(d * 5)): t.put(lp(knock([1900, 2700, 4100], .1, q, .015), 3200 if not near else 7000, 1), r.uniform(0, d - .2), r.uniform(-27, -15), r.uniform(-1, 1))
        return t
    t = host(8.4, 0).put(lp(cough(2), 2100, 1), 2.7, -1, -.45).put(lp(snort(1), 1900, 1), 4.9, -3, .55).put(lp(leather(5), 1800, 1), 3.9, -18, .2).put(lp(mail(4), 2600, 1), 6.2, -17, -.2)
    t.y *= env(8.4, (0, 0), (.12, 1), (7.0, 1), (7.25, 0), (8.4, 0))[:, None]; keep('film.host.still', t.room('open', .25), -16)
    t = host(4.3, 1)
    for q, (s, p) in enumerate(((.05, -.85), (.8, .8), (1.5, -.7), (2.15, .95), (2.9, -.95), (3.3, .6))): t.put(banner(30 + q, 1.05), s, -1 - q % 2, p)
    for q, (s, p) in enumerate(((.5, .3), (1.9, -.35), (3.05, .15))): t.put(leather(50 + q, .5), s, -9, p)
    for q, s in enumerate((.3, 1.35, 2.5, 3.5)): t.put(n_(.7, 60 + q, 500, 2800) * bell(k(.7), .3, .13), s, -17, (-.25, .2)[q % 2])
    t.put(knock([410, 930, 1720, 2950], .3, 8, .05), 1.72, -8, .4); keep('film.host.among', t.cut(3.86, .05), -8)
    # One drum, larger than any that has been heard before, and the valley.
    skin = np.array([1, 1.59, 2.14, 2.65, 3.2]); hit = lay((modal(43 * skin, [1.5, .8, .5, .35, .25], [1, .7, .45, .3, .2], 5, 1), 0), (boom(4, 33, .9, 2), -3), (nz(.09, .02, 150, 1300, 3), -11)); t = Tape(6.5).put(lp(hit, 1300, 1), 0, 0)
    for q, (s, p) in enumerate(((.31, -.6), (.52, .7), (.83, -.3), (1.25, .4), (1.8, 0))): t.put(lp(hit, 420 - 50 * q, 1), s, -19 - 4 * q, p)
    t.y *= env(6.5, (0, 1), (4.5, 1), (6.5, 0))[:, None]; keep('film.title.drum', t.room('open', .22), -4, bal=(-3, -3.8, -11, -21, -38))
    # A note, and three seconds later the one that answers it, a fourth down. The black takes both.
    def horn(f0, d, i):
        t = k(d); a = np.interp(t, [0, .16, .5, d], [0, .75, 1, .93]) * (1 + .05 * wander(d, 3, i, -1, 1)); f = f0 * (1 - .035 * np.exp(-t / .07)) * (1 + .003 * np.sin(2 * np.pi * 4.4 * t) * np.minimum(1, t / 1.5)); ph = np.cumsum(f) / SR + .01 * np.cumsum(wander(d, 18, i + 1, -1, 1)) / SR
        y = sum(np.sin(2 * np.pi * h * ph + .7 * h) * a ** (.6 + .16 * h) / h ** (.55 if h < 6 else 1.1) for h in range(1, 17)); return unit(np.tanh(unit(y) * 1.7) + .05 * n_(d, i, 300, 1800) * a)
    t = Tape(6.).put(horn(110, 5.45, 1), 0, 0, -.18).put(horn(110 * 1.004, 5.4, 5), .05, -8, -.5).put(horn(82.4, 2.42, 9), 3.0, 1, .28).put(horn(82.4 * .996, 2.4, 12), 3.03, -7, .6).room('open', .55); keep('film.title.horn', t.cut(5.4, .02), 0, bal=(-32, -4.5, -4, -8, -19))
def caught():
    t = Tape(1.6); r = R(5)
    for q in range(26): t.put(lay((n_(.2, q, 240, 2600) * bell(k(.2), .06, .035), 0), (thump(140, 90, .1, .02), -5)), abs(r.normal(.03, .045)), r.uniform(-13, -2), r.uniform(-1, 1))
    for q in range(13): t.put(lay((thump(150, 66, .16, .035), 0), (nz(.05, .012, 300, 1900, q), -5)), .03 + abs(r.normal(.05, .05)), r.uniform(-6, 0), r.uniform(-1, 1))
    t.put(lay((knock([1370, 2260, 3900, 5600], .3, 3, .05), 0), (nz(.02, .004, 1500, 9000, 3), -3), (knock([240, 510], .15, 4, .03), -4)), .19, 1, .55).put(unit(rub(.7, 4, 60, [260, 520, 980], [.02, .014, .01], .4)) * env(.7, (0, 1), (.7, 0)), .16, -11, -.2); keep('film.net.falls', t, 2)
    # Two men who have all the time in the world. For a second and a half he hears nothing properly.
    t = Tape(4.7)
    for (start, stop, gap, off, p, g, s0) in ((.15, 2.62, .62, 0, -.45, 0, 1), (.5, 3.62, .66, .1, .5, -1.5, 40)):
        n = int((stop - start) / gap) + 1
        for q in range(n):
            s = start + q * gap + off * (q % 2) * .3; u = min(1, s / stop); near = -11 * (1 - u) ** .8; t.put(boot(s0 + q, 1.4), s, near + g, p * (1 - .4 * u)).put(mail(s0 + q), s + .05, near + g - 12, p).put(leather(s0 + q, .3), s + .12, near - 17, p)
    for q, s in enumerate((.55, 1.2, 1.83, 2.46, 2.95, 3.9)): t.put(groan(.3, 70 + q, 95 - 6 * (q % 2), [1650, 2700, 3900], [.03, .02, .01]), s, -20 + 1.5 * q, -.4 + .1 * q)
    t.put(n_(.9, 9, 400, 2400) * bell(k(.9), .4, .18), 3.75, -17, -.25); w = np.minimum(1, k(4.7) / 1.5)[:, None] ** 2; w = w[:len(t.y)]; t.y = np.stack([lp(t.y[:, c], 480, 2) for c in (0, 1)], 1) * (1 - w) * 1.5 + t.y * w; keep('film.boots.gravel', t, 0)
    # The rope takes the slack. Grass, and from 0.9 s on concrete.
    d = 2.9; t = Tape(d); t.put(groan(.5, 3, 70, [240, 510, 980, 1700], [.03, .025, .015, .01]), 0, -3, .1); pull = np.maximum(0, np.sin(2 * np.pi * 1.12 * (k(d) - .22))) ** .55 * (k(d) > .22); s = 1 / (1 + np.exp(-(k(d) - .92) / .05))
    grass = n_(d, 11, 700, 5200) * (.6 + .4 * wander(d, 18, 1)); stone = unit(n_(d, 12, 260, 2300) + .5 * unit(grains(d, 900, 1100, 7000, .003, 4)) + .5 * unit(rub(d, 5, 85, [330, 690, 1400], [.012, .01, .006], .5)))
    t.bed(grass * pull * (1 - s), -2, -.15).bed(stone * pull * s, 1, .1).bed(n_(d, 13, 120, 420) * pull, -5)
    for q, u in enumerate((.95, 1.2, 1.62, 2.05, 2.3)): t.put(knock([1370, 2260, 3900], .12, q, .02), u, -10, (-.5, .6)[q % 2])
    keep('film.net.drag', t.cut(2.58, .004), -2)
def below():
    # A stand full of people over his head. 1.7 times a second, like the light. More in the ribs than in the ear.
    d = 13.; t = Tape(d); r = R(2)
    for b in range(int(1.7 * d)):
        s = b / 1.7
        for q in range(9): t.put(lp(lay((thump(82, 38, .42, .09), 0), (dec(lp(noise(int(.3 * SR), b * 20 + q), 230, 1), .05), -6)), 260, 1), max(0, s + r.normal(.018, .016)), r.uniform(-9, 0), r.uniform(-.8, .8))
        for q in range(12): t.put(nz(.03, .005, 1500, 6500, b * 31 + q), s + .12 + abs(r.normal(0, .17)), r.uniform(-34, -22), r.uniform(-1, 1))
    t.y *= env(d, (0, 1), (8.5, 1), (d, 0))[:, None]; keep('film.stand.stomp', t.room('garage', .35), -8, bal=(-2.2, -4.6, -14, -22, -27))
    t = Tape(2.3); [t.put(unit(grains(.8, 700, 1300, 7800, .003, q) * bell(k(.8), .3, .14)), s, g, p) for q, (s, g, p) in enumerate(((0, -2, .2), (.42, -5, -.3), (1.05, 0, .1)))]; t.put(cloth(1.1, 3), .5, -9, -.1)
    t.put(n_(.55, 5, 2600, 7800) * bell(k(.55), .33, .1), .3, -5).put(n_(.8, 6, 420, 2200) * bell(k(.8), .25, .16), 1.0, -8); keep('film.straw.rustle', t, -8)
    t = Tape(1.5); r = R(4); [t.put(lay((knock([980, 1670, 2510, 3900], .2, q, .03), 0), (nz(.03, .006, 500, 3800, q), -7)), .05 + .05 * q + r.uniform(0, .03), r.uniform(-9, 0) - .35 * q, -.3 + .03 * q) for q in range(15)]; keep('film.chain.drag', t.room('garage', .3), -12)
def tunnel():
    # In the dark, closer than he would like: breath, somebody who coughs, somebody who prays without a voice.
    def dark(i):
        d = 15.; t = Tape(d); r = R(i)
        for m in range(4):
            s, p, f = r.uniform(0, 2), (-.8, .75, -.3, .45)[m], r.uniform(.85, 1.15)
            while s < d - 1.6: t.put(n_(1.2, int(s * 99) + m, 380 * f, 2100 * f) * bell(k(1.2), .35, .16), s, -9 - 2 * m, p).put(n_(1.5, int(s * 88) + m, 300 * f, 1300 * f) * bell(k(1.5), .5, .25), s + 1.05, -13 - 2 * m, p); s += r.uniform(2.9, 4.2)
        def whisper(j): d2 = 2.4; return unit(sum(bp(noise(int(d2 * SR), j + h), f * .8, f * 1.25, 1) * wander(d2, 5.5, j + h) ** 2 * g for h, (f, g) in enumerate(((620, .7), (1500, .8), (2700, .7), (5200, .5))))) * env(d2, (0, 0), (.1, 1), (2.1, 1), (2.4, 0))
        return t.put(cough(i + 3), 4.1, -4, .5).put(whisper(i), 6.4, -12, -.55).put(whisper(i + 9), 11.2, -14, .35).put(leather(i, .5), 8.9, -17, .2).put(mail(i), 2.3, -21, -.4).put(mail(i + 3), 13.1, -21, .7).room('garage', .25).y
    save_('tunnel.dark', [make_loop(dark(1), 14, .8)], VOICE - 17, loop=True, bank='scene', stereo=True)
    # Boards, and behind them the whole world.
    def crack(i): return lay((nz(.05, .008, 500, 7000, i), 0), (knock([180, 420, 900, 1650], .25, i, .04), 0), (unit(debris(.8, i, 700, 500, 5200, .2, 8)), -7, .02))
    t = Tape(2.2); [t.put(crack(q), s, g, p) for q, (s, g, p) in enumerate(((0, 0, -.3), (.05, -1, .4), (.11, -2, 0), (.19, -1, -.6), (.27, -5, .6)))]; t.put(rub(.35, 7, 210, [900, 1700, 3100], [.02, .015, .01]), 0, -6).put(thump(95, 42, .5, .12), .22, 1); keep('film.mouth', t.room('stadium', .3), 3)
    d = 2.4; t = Tape(d); w = env(d, (0, 0), (.09, 1), (.9, .6), (d, 0)); t.bed(np.sin(2 * np.pi * 5230 * k(d)) * w, 0, -.3).bed(np.sin(2 * np.pi * 5262 * k(d)) * w, 0, .3).bed(np.sin(2 * np.pi * 7810 * k(d)) * w, -9); keep('film.ringing', t, -14)
def pen():
    # A quill has a split nib that sings a little on the way down and is mute on the way up. The hand in the picture lifts on every fourth stroke of 1.35 a second.
    d = 6.7; t = Tape(d); r = R(12); s = .04; STOP = 4.3; lifted = lambda u: int(u * 1.35) % 4 == 3
    while s < STOP:
        w = r.uniform(.05, .16)
        if lifted(s): s += .06; continue
        w = min(w, STOP - s); down = r.random() < .55; x = n_(w + .02, int(s * 997), 1500 if down else 2600, 7600 if down else 9000) * np.sin(np.pi * k(w + .02) / (w + .02)) ** .45
        if down: x = x * (1 + .55 * np.sign(np.sin(2 * np.pi * r.uniform(190, 330) * k(w + .02)))) + .3 * unit(lp(np.abs(x), 700, 1)) * np.sin(2 * np.pi * 410 * k(w + .02))
        t.put(x, s, (0 if down else -6) + r.uniform(-3, 0), -.05 + .02 * s); s += w + r.uniform(.012, .05)
    # Once, in the second pause but one, the ink pot: glass, a drop knocked off its rim.
    t.put(lay((knock([2650, 4380, 6900], .16, 3, .03), 0), (knock([2650, 4380, 6900], .12, 4, .02), -6, .11), (nz(.02, .004, 900, 5000, 5), -8)), 2.5, 0, .4)
    # The candle was there all the time.
    t.bed(unit(lp(noise(int(d * SR), 8), 260, 1) * wander(d, 9, 8) ** 3) + .12 * unit(grains(d, 2.2, 1500, 6000, .002, 9)), -25, -.35); keep('film.pen.writes', t, -10)
def later():
    t = Tape(2.0); [t.put(groan(.34, q, 130 + 12 * q, [2100, 3400, 5200], [.012, .01, .006]), s, -q % 3, .1) for q, s in enumerate((0, .43, .85, 1.3))]; t.put(knock([3100, 4700, 7600], .08, 4, .012), 1.72, 1); keep('film.bulb.turn', t, -12)
    t = Tape(1.3); t.put(lay((knock([4200, 6800, 9100], .12, 1, .02), 0), (nz(.01, .002, 2000, 9000, 1), -2)), 0, 0).put(np.sin(2 * np.pi * 120 * k(1.1)) * env(1.1, (0, 0), (.15, 1), (.8, 1), (1.1, 0)) + .4 * np.sin(2 * np.pi * 3600 * k(1.1)) * env(1.1, (0, 0), (.1, .2), (1.1, 0)), .05, -13); keep('film.bulb.on', t, -14)
    t = Tape(.9).put(leather(9, .8), 0, 0).put(cloth(.7, 5), .1, -10); keep('film.glove.creak', t, -14)
    # A bus, not a car: two reeds of a chord, and air behind them.
    def honk(d): return unit(np.tanh(1.4 * sum(sum(np.sin(2 * np.pi * f * h * k(d) + h) / h ** .8 for h in range(1, 12)) * g for f, g in ((311, 1), (370, .9), (466, .5)))) * env(d, (0, 0), (.03, 1), (d - .05, 1), (d, 0)))
    t = Tape(1.6).put(honk(.46), 0, 0).put(nz(.5, .12, 1200, 6000, 3), .44, -20).room('street', .35); keep('film.bus.horn', t, -4)
    t = Tape(1.4); t.put(n_(.7, 1, 900, 6500) * env(.7, (0, 0), (.1, .5), (.55, 1), (.7, 0)), 0, -4, -.2).put(lay((thump(130, 70, .2, .05), 0), (nz(.06, .015, 300, 2600, 4), -4), (knock([190, 380], .2, 3, .04), -6)), .72, 0, .1); keep('film.ledger', t.room('hall', .25), -8)
if __name__ == '__main__':
    A = dict(title=title, caught=caught, below=below, tunnel=tunnel, pen=pen, later=later)
    for n in sys.argv[1:] or A: A[n]()
