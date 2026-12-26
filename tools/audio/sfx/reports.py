"""Every shot its own report. The first builder made a few takes of a gun and bent them; ten of those a second are a riveter. Here each take is put together anew:
the crack of one recording, the bang of another, the body of a third (a sister gun, now and then), the bolt, the ground and the walls near by, each at its own time and in its own colour.
gun.X.close   a single shot, or the first of a burst       gun.X.burst   the ones after it: hardly any crack, more bang and air
gun.body.*    what the chest gets of it
gun.X.away    the same from 15 m on, for guns that fire by themselves: no attack at all       hit.clang: armour answers with a thud and not with a bell
Runs after guns.py (it needs the firearm library). python sfx/reports.py [names of weapons, body, clang, small]"""
from concurrent.futures import ProcessPoolExecutor
from guns import takes
from kitbag import *
R = np.random.default_rng; k = lambda n: np.arange(int(n)) / SR
unit = lambda x: x / (np.abs(x).max() + 1e-9)
# weapon: its own recordings, its sisters, class, semitones, body Hz from and to, goes on by itself
W = {
 'pistol': (['Walther PPQ'], ['Bersa', '1911'], 'small', 0, (190, 80), 0), 'revolver': (['1911'], ['Bersa', 'Walther PPQ'], 'small', -1.5, (165, 66), 0),
 'pumpShotgun': (['Model 12', 'Nova'], ['Mossberg'], 'shotgun', -.5, (135, 52), 0), 'doubleBarrel': (['Charles Daly'], ['Model 12', 'Nova'], 'shotgun', -1.6, (125, 46), 0), 'autoShotgun': (['Mossberg', 'Nova'], ['Model 12'], 'shotgun', 0, (140, 56), 1),
 'huntingRifle': (['Tikka', '1917'], ['Arisaka'], 'rifle', 0, (150, 56), 0), 'leverAction': (['Marlin 336', 'Model 1894'], ['Savage 10 .300 Blackout'], 'rifle', 0, (155, 60), 0), 'carbine': (['AR-15', 'Savage 10 .300 Blackout'], ['Bersa', 'PPSh'], 'rifle', 0, (170, 72), 1),
 'battleRifle': (['SKS', 'AK-47'], ['Savage 10 .300 Blackout', 'Arisaka'], 'rifle', -.6, (155, 60), 1), 'fiftyCal': (['Mosin Nagant'], ['1917', 'Arisaka'], 'big', -4.0, (115, 34), 0), 'beltFed': (['AK-47', 'SKS'], ['1917', 'Arisaka'], 'rifle', -1.2, (145, 56), 1),
}
CLOSE = {'small': (-15, -6.5, -4.5, -6, -11), 'rifle': (-12, -5, -4.5, -6.5, -11.5), 'shotgun': (-10, -4.5, -4.5, -7, -12), 'big': (-7.5, -4, -5.5, -7.5, -12)}
def colour(x, r, lo=180, hi=7000, n=5, most=5.0):
    """A broken line of a few decibels over the whole range: another angle, another helmet, another wall behind him."""
    f = np.fft.rfftfreq(len(x), 1 / SR); q = np.geomspace(lo, hi, n); g = np.interp(np.log(np.maximum(f, 20)), np.log(q), r.uniform(-most, most, n)); X = np.fft.rfft(x, axis=0); g = 10 ** (g / 20); return np.fft.irfft(X * (g[:, None] if x.ndim == 2 else g), len(x), axis=0)
def cutoff(x, n):
    x = x[:n]; return np.concatenate([x, np.zeros((n - len(x),) + x.shape[1:])]) if len(x) < n else x.copy()
def weapon(a):
    name, (own, kin, cls, semi, (hi, lo), auto) = a; T = {q: [mono(x) for g in own for x in takes(g, q)[:6]] for q in ('near dist', 'behind', 'mid dist', 'far dist')}; S = [mono(x) for g in kin for q in ('near dist', 'behind', 'mid dist') for x in takes(g, q)[:3]]
    big = {'small': .7, 'rifle': 1, 'shotgun': 1.25, 'big': 1.7}[cls]
    def one(i, kind):
        r = R(i * 101 + sum(map(ord, name + kind))); d = (.62 if kind == 'close' else .5) * (1.15 if big > 1.1 else 1); n = int(d * SR); t = k(n); y = np.zeros((n, 2)); pick = lambda q: q[r.integers(len(q))]
        soft = {'close': 1.0, 'burst': .16, 'away': 0}[kind]; w = lambda s=1.3: semi + r.uniform(-s, s)
        # 1. The crack. Whose, how bright and how long is another matter each time; after the first shot it is mostly gone.
        if soft:
            c = cutoff(pitch(pick(T['near dist'] + T['behind']), w(1.8)), n); c = unit(bp(c, 1100 * r.uniform(.8, 1.3), 9500 * r.uniform(.6, 1.1), 1)) * np.exp(-t / (.007 * r.uniform(.6, 2.2))) * np.minimum(1, t / (.0003 + .0009 * r.random()))
            add(y, pan(c, r.uniform(-.12, .12)), 0, soft * r.uniform(.5, .85))
        # 2. The bang: a third of a tenth of a second between 250 and 2500 Hz, half of it the gun itself, half one like it.
        for src, g in ((pick(T['behind'] + T['mid dist']), 1), (pick(S if i % 3 else T['near dist']), r.uniform(.35, .8))):
            z = unit(bp(cutoff(pitch(src, w()), n), 230, 2600 * r.uniform(.75, 1.35), 1)); z = z * np.exp(-t / (.034 * big * r.uniform(.65, 1.5))) * np.minimum(1, t / (.0006 if kind == 'close' else r.uniform(.0015, .004))); add(y, pan(z, r.uniform(-.25, .25)), r.uniform(0, .0035) * SR * (kind != 'close' or g < 1), g * .8)
        # 3. Air that is pushed out of the way: noise, never the same, and a push under it.
        z = unit(np.stack([bp(noise(n, i * 7 + c + len(name)), 160 * r.uniform(.8, 1.3), 1500 * r.uniform(.7, 1.4), 1) for c in (0, 1)], 1)); y += z * (np.minimum(1, t / (.003 if kind == 'close' else r.uniform(.004, .012))) * np.exp(-t / ((.045 if kind == 'close' else .085) * big * r.uniform(.6, 1.5))))[:, None] * (r.uniform(.28, .5) if kind == 'close' else r.uniform(.5, .85))
        f = r.uniform(.8, 1.25); p = unit(thump(hi * f, lo * f, d, .034 * big * r.uniform(.7, 1.3))); add(y, st(p[:n]), r.uniform(0, .003) * SR, r.uniform(.2, .36) * (1 if kind == 'close' else .3))
        # 4. The ground, a wall, a car, another wall: four to seven short answers within 70 ms, from both sides.
        q = unit(lp(cutoff(pitch(pick(T['mid dist'] + S), w(2)), int(.09 * SR)), 2600, 1)); q = q * np.exp(-k(len(q)) / .02)
        for j in range(r.integers(4, 8)): at = r.uniform(.006, .075); add(y, pan(lp(q, r.uniform(900, 3200), 1), r.uniform(-.9, .9)), at * SR, .34 * np.exp(-at / .05) * r.uniform(.5, 1.3))
        # 5. What goes on after it, long enough to lie under the next one.
        z = cutoff(pitch(pick(T['far dist']), w(2)), n); z = unit(lp(z, (1700 if kind == 'close' else 3000) * r.uniform(.7, 1.3), 1)) * np.exp(-t / (d * .42)) * np.minimum(1, t / .02); add(y, pan(z, r.uniform(-.6, .6)), r.uniform(.008, .03) * SR, r.uniform(.16, .3) if kind == 'close' else r.uniform(.4, .75))
        # 6. The bolt: only for who holds it.
        if auto and kind != 'away': z = unit(modal([f0 * r.uniform(.9, 1.1) for f0 in (610, 1130, 1920)], [.012, .009, .006], [1, .6, .35], .05, i)); z = z * .5 + unit(nz(.05, .012, 700, 3800, i)) * .5; add(y, pan(z, r.uniform(-.2, .2)), r.uniform(.028, .05) * SR, .07)
        y = y[:n]; y = colour(y, r, most=7 if kind != 'close' else 5); y = shape(unit(y), tuple(np.array(CLOSE[cls]) + {'close': (0, 0, 0, .8, 2.5) if cls in ('rifle', 'big') and not auto else (0, 0, 0, 0, 0), 'burst': (-6, -3, 2, -2, -7), 'away': (-6, -3, 1.5, -3, -12)}[kind]), 9)
        y = sat(unit(y) * (1.35 if kind == 'close' else 1.15), 1.5); y = comp(y, -13, 2 if kind == 'close' else 3, .004 if kind == 'close' else .0015, .08); return fade(unit(y), .0003 if kind == 'close' else .0012, d * .45)
    N = 12
    USED.add('firearm-library'); save_(f'gun.{name}.close', [one(i, 'close') for i in range(N)], -9.5, bank='guns', stereo=True)
    if auto:
        USED.add('firearm-library'); save_(f'gun.{name}.burst', [one(i, 'burst') for i in range(14)], -10.5, bank='guns', stereo=True)
        USED.add('firearm-library'); save_(f'gun.{name}.away', [mono(one(i, 'away')) for i in range(10)], -10.5, bank='guns')
    return name

def body():
    """What presses on the chest between 60 and 260 Hz. A gust, and not a drum: a drum that is struck ten times a second is a machine."""
    for c, (hi, lo, tau) in {'small': (240, 85, .035), 'rifle': (230, 66, .05), 'shotgun': (200, 55, .075), 'big': (170, 42, .12)}.items():
        def one(i):
            r = R(i * 23 + len(c)); n = int(min(.5, tau * 6) * SR); t = k(n); a = r.uniform(.7, 1.5); m = r.uniform(lo * 1.3, hi * .8)
            y = unit(bp(noise(n, i * 5 + len(c)), max(40, m * .55), m * 1.8, 2)) * np.minimum(1, t / r.uniform(.002, .006)) * np.exp(-t / (tau * a)); y = y + unit(thump(m * 1.5, m * .7, n / SR, tau * r.uniform(.5, .9)))[:n] * r.choice([-1, 1]) * r.uniform(.25, .5); w = unit(bp(noise(n, i + 99), 200, 700, 1)) * np.exp(-t / (tau * .5)) * .22
            return fade(sat(unit(y + w) * 1.1, 1.3), .001, tau)
        save_(f'gun.body.{c}', [one(i) for i in range(14)], -12, bank='guns')
def clang():
    """A bullet on a breastplate of two kilos with a man in it: a blow first, then steel that is held and cannot ring."""
    def one(i):
        r = R(i + 700); f = r.uniform(330, 760); g = [f * m * r.uniform(.96, 1.05) for m in (1, 1.62, 2.41, 3.57)]; ring = modal(g, [r.uniform(.03, .055), .03, .018, .01], [1, .75, .5, .25], .22, i, .0012)
        return fade(lay((thump(170 * r.uniform(.8, 1.2), 85, .14, .028), 0), (unit(nz(.07, .012, 500, 3000, i)), -5), (unit(ring), -6)), .0006, .06)
    save_('hit.clang', [one(i) for i in range(12)], -13, bank='core', bal=(-14, -5, -4, -6.5, -15))
def small():
    """Two arms over a head, and a pot that breathes out smoke."""
    def one(i): r = R(i + 60); return fade(lay((unit(lp(rustle(i * 3 + 1, .34), 4200, 1)), 0), (unit(lp(rustle(i * 5 + 2, .22), 2600, 1)), -3, r.uniform(.05, .11)), (unit(thump(130 * r.uniform(.8, 1.2), 70, .12, .03)), -9, r.uniform(.06, .12)), (unit(nz(.05, .012, 500, 2400, i)), -14, r.uniform(.1, .18))), .008, .12)
    save_('duck', [one(i) for i in range(10)], -24, bank='core', bal=(-16, -8, -4, -6, -10))
    def pot(i):
        r = R(i + 5); n = int(6 * SR); t = k(n); slow = lp(noise(n, i + 11), 2.2, 1); slow = .6 + .4 * slow / (np.abs(slow).max() + 1e-9); y = unit(bp(noise(n, i), 180, 900, 1)) * slow + unit(bp(noise(n, i + 3), 1500, 4200, 1)) * slow ** 2 * .22
        for _ in range(16): a = r.uniform(0, 5.6); add(y, unit(nz(.04, .007, 700, 3200, r.integers(999))) * r.uniform(.04, .13), a * SR)
        return y
    save_('pot.smoke', [pot(i) for i in range(2)], -27, loop=True, bank='world')
if __name__ == '__main__':
    only = sys.argv[1:]
    with ProcessPoolExecutor(3) as ex:
        for n in ex.map(weapon, [w for w in W.items() if not only or w[0] in only]): print(n, flush=True)
    if not only or 'body' in only: body()
    if not only or 'clang' in only: clang()
    if not only or 'small' in only: small()
