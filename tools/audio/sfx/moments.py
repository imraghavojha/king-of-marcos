"""Sounds for staged moments in the missions: shutters, sirens, chains, a supper table, sounds that give the Archivist away.
python sfx/moments.py [name ...]"""
from kitbag import *
import kitbag, ssl, certifi, urllib.request
from fsd import info
R = np.random.default_rng; k = lambda d: np.arange(int(d * SR)) / SR
def G(i, *a, **kw):
    """Like F, but fetches a clip that is not here yet from the public FSD50K copy."""
    p = f'{FSD}/{i}.wav'
    if not os.path.exists(p) or not os.path.getsize(p):
        data = urllib.request.urlopen(f"https://huggingface.co/datasets/Fhrozen/FSD50k/resolve/main/clips/{info[str(i)]['split']}/{i}.wav", timeout=60, context=ssl.create_default_context(cafile=certifi.where())).read(); open(p + '.part', 'wb').write(data); os.replace(p + '.part', p)
    return F(i, *a, **kw)
def g_ev(i, n=6, cut=60, **kw): G(i); return ev(i, n, cut, **kw)
def seq(parts, d): y = np.zeros(int(d * SR)); [add(y, x, t * SR, db(g)) for x, t, g in parts]; return y
CHAIN = lambda: g_ev(386213, 4, 120) + g_ev(386218, 4, 120) + g_ev(431156, 6, 200, thr=.15, gap=.1)

def siren():
    # A real one is electronic: a swept square through a horn loudspeaker.
    t = k(8.0); f = 640 + 760 * (.5 - .5 * np.cos(2 * np.pi * t / 4.0)) ** .8; p = 2 * np.pi * np.cumsum(f) / SR; y = np.tanh(2.2 * np.sin(p) + .5 * np.sin(2 * p + .4)); y = bp(y, 550, 3600, 2)
    y = y + .25 * np.concatenate([np.zeros(int(.09 * SR)), y])[:len(y)]; save_('siren', [fade(y, .3, 1.2)], -17, bank='world', win=.4)
def alarm():
    h = G(403430, 80)[:int(9 * SR)]; save_('alarm.car', [fade(h, .01, .8)], -17, bank='world', win=.3)
def steam():
    a, b = G(398077, 150), G(424971, 150); save_('steam', [fade(x[:int(3 * SR)], .01, .8) for x in (a, b)], -20, bank='world', win=.2)
def chain():
    c = CHAIN(); save_('chain', [seq([(c[(i + j) % len(c)][:int(.9 * SR)], j * r, -2 * j) for j, r in enumerate(R(i).uniform(.12, .2, 4))], 1.6) for i in range(3)], -16, bank='world', win=.1)
def supper():
    p = g_ev(417448, 5, 120) + g_ev(417449, 5, 120); q = g_ev(406428, 3, 200) + g_ev(406427, 3, 200) + g_ev(406429, 3, 200)
    save_('supper', [seq([(p[(i + j) % len(p)][:int(.6 * SR)], .15 + j * .95 + R(i * 9 + j).uniform(0, .3), -4 * (j % 2)) for j in range(5)] + [(q[(i * 2 + j) % len(q)][:int(.5 * SR)], .5 + j * .7 + R(i * 5 + j).uniform(0, .4), -7) for j in range(6)], 5.4) for i in range(2)], -21, bank='world', win=.1)
def shutter():
    g = G(414820, 60); m = ev(51105, 8, 80, thr=.15) + ev(400866, 5)
    def one(i): r = R(i); y = np.zeros(int(1.9 * SR)); [add(y, pitch(m[r.integers(len(m))][:int(.12 * SR)], r.uniform(-6, 0)), t * SR, db(-13 + 8 * t)) for t in np.cumsum(r.uniform(.022, .045, 26))]; return lay((y, 0), (thump(95, 48, .5, .1), 0, 1.02), (pitch(m[i], -5), 0, 1.02), (pitch(m[i + 2], -8), -5, 1.06))
    save_('shutter', [one(i) for i in range(3)], -14, bank='world', win=.1)
def chairs():
    s = [G(159645, 80), G(371023, 80), G(117289, 80)]; w = g_ev(389798, 5) + g_ev(144946, 4)
    save_('chairs', [seq([(pitch(s[(i + j) % 3][:int(.7 * SR)], -5 + j), j * .11, -4 - j) for j in range(5)] + [(pitch(w[(i + j) % len(w)][:int(.3 * SR)], -6), .3 + j * .16, -3) for j in range(4)], 1.8) for i in range(2)], -15, bank='world', win=.1)
def shelf():
    w = [ev(i, 1)[0] for i in range(406270, 406277)]; c = ev(109359, 5) + ev(132408, 8, thr=.2); b = g_ev(389798, 4)
    def one(i): r = R(i + 3); return lay((thump(92, 38, .8, .16), 1), (pitch(w[i], -9), 0), (c[i][:int(.5 * SR)], -5, .02), *[(pitch((w + b)[r.integers(len(w + b))], r.uniform(-8, -1)), r.uniform(-14, -4), .04 + min(1.2, r.exponential(.28))) for _ in range(20)])
    save_('shelf.fall', [one(i) for i in range(4)], -11, bank='world', win=.08, bal=(-8, -4, -5, -8, -13))
def spark():
    def one(i): r = R(i); y = np.zeros(int(1.1 * SR)); [add(y, nz(.05, r.uniform(.002, .012), 900, 13000, i * 50 + j), t * SR, db(r.uniform(-12, 0))) for j, t in enumerate(np.cumsum(r.exponential(.035, 22)))]; buzz = np.sign(np.sin(2 * np.pi * 120 * k(1.1))) * lp(np.abs(noise(int(1.1 * SR), i)), 25, 1); return y + bp(buzz, 300, 7000, 1) * .5
    save_('spark', [one(i) for i in range(4)], -16, bank='world')
def cart():
    c = load(f'{SFX}/cart.roll~0.wav', mono=True); save_('cart.pass', [fade(c[:int(4.2 * SR)], .7, 1.8)], -19, bank='world', win=.3)
def flood():
    # A contactor slams in the panel, then the ballast begins to sing.
    def one(i): t = k(2.6); hum = sum(a * np.sin(2 * np.pi * f * t) for f, a in ((120, 1), (240, .5), (360, .3), (600, .16), (1320, .06))) * np.interp(t, [0, .12, .7, 2.6], [0, 1, .4, 0]); return lay((thump(120, 46, .7, .12), 0), (nz(.09, .012, 400, 7000, i), 0), (modal([210, 388, 640, 1130], [.3, .2, .14, .08], [1, .7, .5, .3], 1, i), -3), (hum, -13, .03))
    save_('floodlight', [one(i) for i in range(3)], -13, bank='world', win=.08)
def coins(): c = g_ev(400115, 2, 300) + g_ev(400116, 2, 300) + g_ev(418860, 3, 300); save_('coins', [lay(*[(c[(i + j) % len(c)][:int(.8 * SR)], -3 * j, .07 * j) for j in range(3)]) for i in range(3)], -20, bank='world')
def fuse(): f = G(45650, 300); save_('fuse', [fade(f[int(a * SR):int((a + 3.4) * SR)] if len(f) > (a + 3.4) * SR else f[:int(3.4 * SR)], .02, .5) for a in (0, 2)], -21, bank='world', win=.2)
def knock(): w = g_ev(389798, 4) + g_ev(426736, 4); save_('knock', [lay((lp(w[i], 1500, 1)[:int(.4 * SR)], 0), (thump(150, 88, .25, .05), -6)) for i in range(3)], -17, bank='world')
def falcon(): f = load(f'{SFX}/warn.falconer~0.wav', mono=True); w = k(.75); wh = np.sin(2 * np.pi * np.cumsum(2300 + 650 * np.sin(np.pi * w / .75)) / SR) * np.sin(np.pi * w / .75) ** .5; save_('falcon.call', [lay((wh + .08 * bp(noise(len(w), 1), 1800, 4200, 1), -3), (f, 0, .9))], -17, bank='world', win=.1)
def pen():
    q = [G(i, 250) for i in (396879, 390826)]; save_('quill', [fade(q[i % 2][int(a * SR):int((a + 2.2) * SR)], .03, .2) for i, a in ((0, .3), (1, 0), (0, 2.6))], -24, bank='world', win=.1)
    w = g_ev(389798, 2, 400); save_('pen.drop', [seq([(modal([2900, 4300, 6900], [.02, .014, .01], [1, .6, .4], .15, i), t, g) for t, g in ((0, 0), (.16, -4), (.27, -8), (.34, -11), (.39, -14))] + [(bp(noise(int(.8 * SR), i), 1500, 5000, 1) * np.abs(np.sin(2 * np.pi * 5 * k(.8))) * .1 * np.linspace(1, 0, int(.8 * SR)), .42, -6)], 1.3) for i in range(2)], -22, bank='world')
def chair(): c = G(214879, 80); n = G(400385, 100); save_('chair.roll', [fade(lay((pitch(c, -3)[:int(1.6 * SR)], 0), (bp(noise(int(1.6 * SR), 3), 90, 700, 1) * np.interp(k(1.6), [0, .2, 1.1, 1.6], [0, 1, .5, 0]) * .5, 0), (n[:int(.5 * SR)], -10, .5)), .02, .3)], -20, bank='world', win=.1)
def cough(): c = [G(i, 90) for i in (432380, 432377)]; save_('cough', [fade(lp(pitch(x[:int(1.3 * SR)], -2), 3800, 1), .005, .2) for x in c], -18, bank='world', win=.1)
def pick(): a = g_ev(389692, 4, 120); r = ev(426204, 6) + ev(426205, 6); save_('pick', [seq([(lay((pitch(a[(i + j) % len(a)], -5), 0), (r[(i + j) % len(r)][:int(.5 * SR)], -2, .01)), j * .72, -j) for j in range(3)], 2.3) for i in range(2)], -15, bank='world', win=.08)
def cloth():
    c = G(371717, 60)
    def one(i): t = k(1.5); r = R(i); return sum(np.exp(-np.maximum(0, t - a) / .06) * (t >= a) * g * bp(noise(len(t), i * 7 + j), 140, 3600, 1) for j, (a, g) in enumerate(((.05, .7), (.17, 1), (.33, .6), (.52, .75), (.78, .35)))) + c[int(i * SR):int((i + 1.5) * SR)] * .5
    save_('cloth.snap', [one(i) for i in range(3)], -16, bank='world', win=.08)

# Warnings a player acts on. All from real recordings, with their weight between 300 Hz and 4 kHz, where laptop speakers work.
def netter():
    w = [G(i, 120) for i in (77936, 77937, 77938, 78249)]; j = ev(431156, 6, 300, thr=.15, gap=.1)
    def one(i): return seq([(pitch(fade(w[(i + n) % 4][:int(.5 * SR)], .02, .12), -2 + n * .7), t, -4 + n) for n, t in enumerate((0, .46, .88, 1.26, 1.6, 1.9))] + [(j[(i + n) % len(j)][:int(.12 * SR)], t + .16, -17) for n, t in enumerate((0, .46, .88, 1.26, 1.6, 1.9))], 2.4)
    save_('warn.netter', [one(i) for i in range(3)], -16, bank='army', win=.2, bal=(-30, -14, -5, -4, -8))
def siphoneer():
    # Leather washer in a brass tube: a squeak going down, air drawn in coming up, a click of the valve.
    s = G(236874, 120); a = events(s, thr=.12, gap=.25, maxd=.8) or [s[:int(.7 * SR)]]; a = [x / np.abs(x).max() for x in a]; v = ev(386207, 2, 300) if os.path.exists(f'{FSD}/386207.wav') else g_ev(386207, 2, 300)
    def air(i, d, lo, hi): t = k(d); return bp(noise(len(t), i), lo, hi, 1) * np.minimum(1, t / .05) * np.minimum(1, (d - t) / .12)
    def one(i): return seq([x for n in range(3) for x in ((a[(i + n) % len(a)][:int(.5 * SR)], n * .62, 0), (air(i * 3 + n, .3, 700, 6500), n * .62 + .02, -9), (air(i * 3 + n + 50, .24, 400, 2600), n * .62 + .34, -13), (v[0][:int(.08 * SR)], n * .62 + .32, -9))], 2.1)
    save_('warn.siphoneer', [one(i) for i in range(3)], -16, bank='army', win=.1)
def porter():
    b = ev(389798, 4); m = [F(400866, 160, a=.6 * i, b=.6 * i + .4) for i in range(4)]; g = ev(426204, 5) + ev(426205, 5)
    save_('warn.porter', [lay((pitch(b[i % len(b)][:int(.35 * SR)], -9), 0), (thump(120, 52, .35, .08), 1), (g[i % len(g)][:int(.25 * SR)], -7, .012), (pitch(m[i], -3), -5, .07)) for i in range(4)], -13, bank='army', win=.1, bal=(-8, -4, -5, -9, -16))
def censer():
    c = ev(431156, 8, 400, thr=.12, gap=.08); q = [G(387714, 500), G(412036, 500)]
    def swing(i, n): t = k(.62); x = q[(i + n) % 2][int((.4 + n * .7) * SR):][:len(t)]; x = np.pad(x, (0, len(t) - len(x))); return x * np.sin(np.pi * t / .62) ** 2
    save_('warn.censer', [seq([(swing(i, n), n * .62, -2 * (n % 2)) for n in range(3)] + [(pitch(c[(i + n) % len(c)][:int(.2 * SR)], -2), n * .62 + .3, -5) for n in range(3)] + [(modal([1180, 2790, 4600], [.35, .2, .1], [1, .5, .3], .8, i), .3 + n * .62, -20) for n in range(3)], 2.1) for i in range(3)], -18, bank='army', win=.2)
def crossbow():
    r = [G(i, 200) for i in (386206, 386202, 386208)]; cr = G(35501, 200)
    def one(i): x = pitch(r[i], -5); x = x[:int(1.55 * SR)]; return lay((np.pad(x, (0, max(0, int(1.55 * SR) - len(x)))), 0), (cr[int(2 * i * SR):int((2 * i + 1.6) * SR)], -11), (modal([420, 960, 2100], [.05, .03, .02], [1, .8, .5], .2, i), -2, 1.6))
    save_('crossbow.wind', [one(i) for i in range(3)], -18, win=.2, bal=(-28, -12, -5, -4, -8))

if __name__ == '__main__':
    if sys.argv[1:] == ['fetch']:
        import re
        from concurrent.futures import ThreadPoolExecutor
        with ThreadPoolExecutor(6) as ex: list(ex.map(G, sorted({m for m in re.findall(r'\b(\d{5,6})\b', open(__file__).read()) if m in info})))
        sys.exit()
    A = dict(netter=netter, siphoneer=siphoneer, porter=porter, censer=censer, crossbow=crossbow, siren=siren, alarm=alarm, steam=steam, chain=chain, supper=supper, shutter=shutter, chairs=chairs, shelf=shelf, spark=spark, cart=cart, flood=flood, coins=coins, fuse=fuse, knock=knock, falcon=falcon, pen=pen, chair=chair, cough=cough, pick=pick, cloth=cloth)
    for n in sys.argv[1:] or A:
        try: A[n]()
        except Exception as e: print('FAIL', n, repr(e)[:200], flush=True)
