"""How bands talk over a street: whistles between fingers, a hand bell, a horn that goes away. src/client/audio/calls.ts says what each means.
Computed. No recording is used, so there is nothing to credit. Runs alone, on any machine.
python sfx/calls.py     then pack.py sfx"""
from ranks import *
def whistle(points, d, seed, breath=.16):
    """Two fingers: nearly a sine that wavers, with air around it. points: (second, Hz, how loud)."""
    n = int(d * SR); t = np.arange(n) / SR; T, F, A = zip(*points); r = R(seed); f = np.interp(t, T, F) * (1 + .006 * np.sin(2 * np.pi * (r.uniform(5, 7) * t)) + .004 * lp(noise(n, seed), 30, 1) / .03)
    a = lp(np.interp(t, T, A), 45, 1); ph = 2 * np.pi * np.cumsum(f) / SR; air = noise(n, seed + 5); air = bp(air, 1400, 5200, 1)
    return a * (np.sin(ph) + .11 * np.sin(2 * ph + .4) + .03 * np.sin(3 * ph)) * (1 + .1 * lp(noise(n, seed + 2), 60, 1) / .05) + breath * a * air / np.abs(air).max()
def street(y, cut=6500, wet=.45, tail=.9): x = lp(np.concatenate([y, np.zeros(int(tail * SR))]), cut, 1); return fade(unit(x) + wet * unit(mono(conv(x, space_ir('street')))[:len(x)]), .001, .4)
def calls():
    one = lambda i, k: whistle([(0, 1500 * k, 0), (.04, 1650 * k, 1), (.16, 2350 * k, 1), (.2, 2350 * k, 0), (.26, 2300 * k, 0), (.3, 2300 * k, 1), (.46, 1700 * k, .8), (.52, 1650 * k, 0)], .55, i)
    save_('call.two', [street(lay((one(i, 1), 0), (lp(one(i + 20, .8), 2600, 1), -7, .78 + .04 * i))) for i in range(3)], -17, bank='world', win=.2)
    save_('call.low', [street(whistle([(0, 980, 0), (.03, 1000, 1), (.11, 1010, 1), (.14, 1000, 0), (.2, 1000, 0), (.23, 1000, 1), (.31, 1000, 1), (.34, 990, 0)], .38, i + 40, .4), 4200) for i in range(3)], -20, bank='world', win=.2)
    save_('call.up', [street(whistle([(0, 1250, 0), (.05, 1280, .8), (.42, 2500, 1), (.6, 2900, .9), (.66, 2900, 0)], .7, i + 60)) for i in range(3)], -18, bank='world', win=.2)
    save_('call.down', [street(whistle([(0, 2350, 0), (.05, 2350, .9), (.3, 1750, .8), (.75, 1050, .45), (.85, 1000, 0)], .9, i + 80, .3), 5000) for i in range(3)], -21, bank='world', win=.2)
    ring = lambda i: modal(np.array([1, 2.0, 2.76, 4.1, 5.43]) * 1190 * (1 + .01 * i), [.8, .5, .4, .22, .12], [1, .5, .6, .4, .3], 1.4, i)
    save_('call.bell', [street(at_(ring, i), 7000) for i in range(3)], -18, bank='world', win=.2)
    def leave(i):
        # Two notes, a fourth down, each one further off and duller than the one before.
        d = 4.4; n = int(d * SR); t = np.arange(n) / SR; f = np.interp(t, [0, 1.5, 1.75, 3.6, 4.4], [174, 174, 130.5, 130.5, 124]) * (1 + .004 * np.sin(2 * np.pi * 4.6 * t)); ph = 2 * np.pi * np.cumsum(f) / SR
        a = np.interp(t, [0, .12, 1.4, 1.62, 1.8, 3.2, 4.4], [0, 1, .85, .25, .8, .5, 0]); y = sum(np.sin(h * ph + h) * a ** (.7 + .22 * h) / h ** .8 for h in range(1, 12)); y = lay((y, 0), (bp(noise(n, i), 300, 1500, 1) * a, -26))
        dull = lp(y, 520, 1); k = np.clip(t / 3.4, 0, 1); return street(y * (1 - k) + dull * k * 1.2, 2600, 1.1, 1.6)
    save_('call.leave', [leave(i) for i in range(2)], -17, bank='world', win=.4)
def at_(ring, i): y = np.zeros(int(2.0 * SR)); [add(y, ring(i * 7 + q), int(t * SR), g) for q, (t, g) in enumerate(((0, 1), (.17, .6), (.36, .9)))]; return y
if __name__ == '__main__': calls()
