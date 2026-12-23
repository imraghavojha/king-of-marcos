"""More takes of what is heard most: steps, hits, falls, handling. And men's real cries, and what you pick up.
Runs after combat.py and guns.py. python sfx/takes.py [steps hits hands cries supplies]"""
import glob, shutil
from kitbag import *
from moments import G, g_ev, seq
R = np.random.default_rng; k = lambda d: np.arange(int(d * SR)) / SR; BASE = os.path.join(WORK, 'base'); os.makedirs(BASE, exist_ok=True)
CAT = lambda: json.load(open(WORK + '/catalog.json'))
def first(id):
    """The takes as the first builder made them, kept aside so that running this twice does not breed copies of copies."""
    c = CAT()[id]; out = []
    for i, (f, _) in enumerate(c['files']):
        b = f'{BASE}/{id}~{i}.wav'
        if not os.path.exists(b) and not c.get('grown'): shutil.copy(f'{SFX}/{f}', b)
    for b in sorted(glob.glob(f'{BASE}/{id}~*.wav')): out.append(load(b, mono=not c['stereo']))
    [USED.add(s) for s in c['src']]; return out, c
def grow(id, n, fresh=(), L=None, bal=None, win=.05, spread=1.4, seed=0):
    """Fresh recordings first, then heel of one take with the toe of another, each a little different in pitch, colour and timing."""
    base, c = first(id); [USED.add(f'fsd:{i}') for x in fresh for a, i in ORIGIN if a is x]; r = R(sum(map(ord, id)) + seed); new = []
    ref = float(np.median([np.sqrt(np.convolve(mono(x) ** 2, np.ones(2400) / 2400, 'same').max()) for x in base])); have = base + [fade(np.asarray(x, float), .001, .02) for x in fresh]
    def level(x): return x * ref / np.sqrt(max(np.convolve(mono(x) ** 2, np.ones(2400) / 2400, 'same').max(), 1e-12))
    pool = [level(shape(x, bal, 10) if bal is not None and i >= len(base) else x) for i, x in enumerate(have)]; out = list(pool)
    while len(out) < n:
        a, b = pool[r.integers(len(pool))], pool[r.integers(len(pool))]; m = np.abs(mono(a)); cut = int(np.clip(np.argmax(m) + r.uniform(.018, .045) * SR, 200, max(201, len(a) - 200))); x = np.zeros((max(cut + 480, int(r.uniform(-.006, .012) * SR) + len(b)) + 960,) + a.shape[1:])
        q = 240; f = np.linspace(1, 0, q); f = f[:, None] if a.ndim == 2 else f; h = a[:cut].copy(); h[-min(q, cut):] *= f[-min(q, cut):]; x[:cut] += h; s = max(0, int(r.uniform(-.004, .012) * SR)); t = b.copy(); w = min(cut - q // 2, len(t) - 1); g = np.ones(len(t)); g[:max(1, w)] = .12; g[w:w + q] = np.linspace(.12, 1, len(g[w:w + q])); t = t * (g[:, None] if t.ndim == 2 else g); x[s:s + len(t)] += t[:len(x) - s]
        x = pitch(x, r.uniform(-spread, spread)); x = shelf(x, 2200, r.uniform(-3, 2.5)); out.append(level(x))
    hand = id.startswith('mech.')
    e = put(id, [soft(fade(hp(x, 70) if hand else x, .002 if hand else .0004, .015), .92) for x in out[:n]], c['bank'], c['loop'], src=used(), stereo=c['stereo']); d = CAT(); d[id]['grown'] = True; json.dump(d, open(WORK + '/catalog.json', 'w'), indent=0, sort_keys=True); print(f'{id:26} {len(base)} -> {n} ({len(fresh)} new recordings)', flush=True)

ORIGIN = []  # (array, clip): credits go only to recordings whose slices are really used
def mark(x, i): ORIGIN.append((x, i)); return x
def hits_of(ids, n, cut=60, **kw):
    out = [mark(x, i) for i in ids for x in g_ev(i, n, cut, **{**dict(thr=.3, gap=.16, maxd=.42), **kw}) if len(x) > .05 * SR]; [USED.discard(f'fsd:{i}') for i in ids]; return out
def steps():
    con = hits_of((72030, 73106, 73101, 73102, 138058), 5); wood = hits_of((71925, 138462, 361497, 411540, 365620), 4); earth = hits_of((394856, 394858, 394859, 213307, 62303), 5); grass = hits_of((335176, 370931, 259697, 27977), 4)
    grow('foot.concrete', 28, con[:14], bal=(-24, -11, -6, -4, -7)); grow('foot.wood', 24, wood[:12], bal=(-14, -4, -4.5, -8, -13)); grow('foot.dirt', 20, earth[:10], bal=(-11, -4, -5, -9, -14)); grow('foot.gravel', 16, earth[10:18], bal=(-18, -9, -6, -4, -6))
    grow('foot.grass', 24, grass[:10], bal=(-13, -6, -6, -6, -8)); grow('foot.tile', 18, hits_of((73103, 73107), 5), bal=(-19, -9, -5, -4.5, -8)); grow('foot.carpet', 16, hits_of((205749,), 5), bal=(-9, -3, -7, -14, -24))
    for i in ('metal', 'snow', 'mud', 'water', 'wet', 'bare'): grow('foot.' + i, 16)
    grow('mail.move', 14); grow('plate.move', 12)
def hits():
    meat = hits_of((348243, 413292, 204026), 4, maxd=.3) + [mark(pitch(x, -2), i) for i in (362965, 362967, 362974) for x in hits_of((i,), 1, maxd=.3)]
    grow('imp.flesh', 22, meat[:9], bal=(-9, -4, -5, -8, -14)); [grow('imp.' + i, 14) for i in ('plate', 'mail', 'wood', 'brick', 'concrete', 'asphalt', 'drywall', 'glass', 'metal', 'dirt', 'grass')]
    grow('body.fall', 14, hits_of((386007, 338211, 133282, 400188), 2, maxd=.5)[:6], bal=(-6, -3.5, -6, -11, -18)); grow('plate.fall', 10); grow('shield.hit', 14); grow('shield.clack', 12); grow('blade.hit', 12); grow('blade.clash', 14); grow('blade.swing', 14); grow('bullet.whiz', 10); grow('bow.loose', 10); grow('crossbow.loose', 10)
def hands():
    c = CAT(); [grow(i, 6 if i.endswith('dry') else 8, spread=.7) for i in c if i.startswith('mech.') and len(c[i]['files']) < 8]; grow('shell.shotgun', 10); tails()
    [grow(i, 8, spread=.35) for i in c if i.startswith('gun.') and False]; grow('gun.suppressed.close', 8, spread=.35)

def tails(): [grow(f'tail.{t}.{p}', 7 if t == 'small' else 5, spread=.5) for t in ('small', 'rifle', 'shotgun') for p in ('room', 'stair', 'street', 'library')]; [grow(f'tail.{t}.{p}', 3, spread=.5) for t in ('small', 'rifle', 'shotgun') for p in ('open', 'gym', 'garage', 'stadium')]
PAIN = (220368, 178313, 220289, 220293, 125130, 85554, 90790, 391362, 220619, 249791, 396799, 178410, 343954, 344028); GROAN = (404327, 399626); CRY = (402645, 44261, 108049, 323084, 323083, 249807, 157018, 205740, 163728, 222672)
def cries():
    """No words, so every contingent can share them. Each voice also comes back as a second man, lower or higher."""
    out = os.path.join(WORK, 'cries'); os.makedirs(out, exist_ok=True); [os.remove(f) for f in glob.glob(out + '/*.wav')]; src = {}
    def clean(x, most): e = follow(mono(x), .004, .06); on = np.nonzero(e > e.max() * .05)[0]; x = x[max(0, on[0] - 500):on[-1] + 5000][:int(most * SR)]; return fade(hp(x, 130, 2), .006, .14)
    def add_(kind, i, x, n): y = level_to(soft(x / np.abs(x).max() * 1.3, .95), -15.5, .3); save(f'{out}/{kind}.{i}{n}.wav', soft(y, .92), subtype='FLOAT'); src[f'{kind}.{i}{n}'] = [f'fsd:{i}']
    for i in PAIN:
        x = clean(G(i, 100), 1.9); add_('pain', i, x, 'a'); add_('pain', i, pitch(x, 1.6 if i % 2 else -1.8), 'b')
    for i in GROAN:
        for n, x in enumerate(g_ev(i, 6, 90, thr=.3, gap=.2, maxd=1.3)): add_('pain', i, clean(x, 1.3), f'g{n}')
    for i in CRY:
        x = clean(G(i, 100), 2.4); add_('cry', i, x, 'a'); add_('cry', i, pitch(x, 1.4 if i % 2 else -1.7), 'b')
    used()  # the cries keep their own list, so nothing leaks into the next sound
    json.dump(src, open(out + '/src.json', 'w')); print(len(src), 'cries')

def supplies():
    """Taken by walking over them. Short, soft and complete: you know what it was without looking."""
    br = ev(386218, 3, 300) if os.path.exists(f'{FSD}/386218.wav') else g_ev(386218, 3, 300); b, _ = first('shell.brass'); m, _ = first('mech.carbine.magIn'); p, _ = first('mech.pistol.magIn'); cl = F(396429, 150); lid = g_ev(406428, 3, 250)
    ammo = lambda i: lay((mono(b[i % len(b)])[:int(.16 * SR)], 0), (mono(b[(i + 3) % len(b)])[:int(.16 * SR)], -3, .045), (mono(b[(i + 5) % len(b)])[:int(.2 * SR)], -5, .085), (lp(mono(p[i % len(p)]), 5000, 1)[:int(.2 * SR)], 4, .15), (cl[int(.3 * i * SR):int((.3 * i + .22) * SR)], -9, .02))
    # A roll of bandage: cloth tears, is pulled tight, and a breath goes out.
    air = lambda i: bp(noise(int(.42 * SR), i), 500, 2600, 1) * np.sin(np.pi * k(.42) / .42) ** 1.6
    rip = lambda i: seq([(nz(.02, .004, 1200, 8500, i * 40 + j) * (.5 + .5 * np.sin(j)), j * .009, 0) for j in range(20)], .22)
    heal = lambda i: lay((rip(i), -6), (cl[int(.4 * i * SR):int((.4 * i + .3) * SR)], -3, .14), (thump(190, 120, .12, .03), -13, .3), (air(i), -15, .3))
    # A steel box set down: catch, spanner, catch.
    fix = lambda i: lay((lid[i % len(lid)][:int(.2 * SR)], -3), (thump(210, 130, .14, .03), -6, .01), (pitch(br[i % len(br)], 2)[:int(.24 * SR)], -7, .09), (modal([1240, 2070, 3380], [.07, .05, .03], [1, .6, .4], .22, i), -9, .19))
    save_('pickup.ammo', [ammo(i) for i in range(5)], -22, bank='ui', bal=(-40, -17, -6, -4, -7)); save_('pickup.heal', [heal(i) for i in range(5)], -23, bank='ui', bal=(-40, -13, -5, -4.5, -9)); save_('pickup.repair', [fix(i) for i in range(5)], -22, bank='ui', bal=(-40, -12, -5, -4, -9))
if __name__ == '__main__':
    A = dict(steps=steps, hits=hits, hands=hands, tails=tails, cries=cries, supplies=supplies)
    for n in sys.argv[1:] or A:
        try: A[n]()
        except Exception as e: import traceback; print('FAIL', n, repr(e)[:300]); traceback.print_exc(limit=3)
