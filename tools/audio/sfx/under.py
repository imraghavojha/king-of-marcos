"""Under water, and what one hears of oneself there: the weight of it on the ears, one's own arms, bubbles, a chest that wants to breathe and may not, and the first breath afterwards.
src/client/audio/under.ts says when. Noise, struck bodies and computed throats. No recording is used, so there is nothing to credit. Runs alone, on any machine.
python sfx/under.py [water arms chest breath]     then pack.py sfx"""
from detail import *
def put_(id, xs, L=-15, bal=None, win=.05, **q): save_('under.' + id, xs, L, bank='world', bal=bal, win=win, **q)
def blob(i, f, d=.09):
    """One bubble: a drop of air that rings, and rises in pitch as it goes."""
    t = k(d); w = f * (1 + .5 * (t / d) ** 2); return np.sin(2 * np.pi * np.cumsum(w) / SR) * np.minimum(1, t / .004) * np.exp(-t / (d * .3))
def swarm(i, n, d, lo, hi, late=.5): r = R(i); return unit(at_([(blob(i * 100 + q, float(np.exp(r.uniform(np.log(lo), np.log(hi)))), float(r.uniform(.05, .14))), float(r.beta(1.3, 1.3 + late)) * (d - .15), float(r.uniform(.2, 1)) ** 1.5) for q in range(n)], d))
def rush(i, d, hi, at=.3): return unit(lp(noise(int(d * SR), i), hi, 2)) * np.interp(k(d) / d, (0, at, 1), (0, 1, 0)) ** 1.4
def water():
    # What is left of the world: pressure, a slow swell in it, and far off something that ticks. It lies under everything and never asks for attention.
    def hush(i): D = 12.6; return lay((unit(lp(noise(int(D * SR), i), 130, 2)) * (.6 + .4 * wander(D, .5, i)), 0), (unit(bp(noise(int(D * SR), i + 1), 180, 520, 1)) * wander(D, .8, i + 2) ** 2, -9), (swarm(i, 26, D, 500, 1500, 0), -19))
    put_('hush', [make_loop(hush(i), 12.4, 1.) for i in range(2)], -20, win=.5, loop=True)
    # In: the surface closes over the ears. Out: it runs off them.
    put_('in', [lay((splash(.5, i, 200, 5200) * ex(.5, .13), -3), (thump(120, 45, .5, .13), 0, .03), (rush(i, 1.3, 420, .15), 0, .06), (swarm(i, 60, 1.5, 260, 1600, 1.8), -4, .12)) for i in range(3)], -12, win=.1)
    put_('out', [lay((rush(i, .35, 700, .8), -6), (splash(.7, i + 5, 260, 6500), 0, .2), (splash(1.3, i + 9, 900, 7500) * ex(1.3, .4), -8, .35)) for i in range(3)], -13, win=.1)
def arms():
    # One pull of both arms, from inside. And the same with the head out, where it splashes.
    put_('stroke', [lay((rush(i, .95, 520, .35), 0), (unit(bp(noise(int(.95 * SR), i + 20), 260, 1100, 1)) * bell(k(.95), .3, .12), -9), (swarm(i, 7, .9, 350, 1300), -15, .1)) for i in range(6)], -20, win=.2)
    put_('swim', [lay((splash(.55, i + 40, 240, 4600), 0), (rush(i + 3, .7, 600, .4), -4, .05), (swarm(i, 6, .6, 500, 1700), -14, .2)) for i in range(6)], -19, win=.1)
    put_('bubbles', [lay((swarm(i + 60, 26 + 6 * i, 1.1 + .12 * i, 240, 1250, 1.4), 0), (shaped(throat(['u', 'o'], .5, [104, 92], .05, i), .1, .25), -17)) for i in range(6)], -21, win=.1)
def chest():
    # The chest pulls, and the throat stays shut. Later it does not ask any more.
    def urge(i, hard): d = .42; return lay((gulp(d, i, 150, 82), 0), (lp(shaped(throat(['u'], d, [96, 118 + 20 * hard, 88], .15 + .3 * hard, i), .03, .16), 700, 1), -4), (thump(74, 44, .22, .06), -3, .1), (swarm(i, 5, .5, 300, 900), -14, .15))
    put_('urge', [urge(i, i / 5) for i in range(5)], -18, win=.1)
    put_('choke', [lay((urge(i + 8, 1), 0), (lp(shaped(throat(['a', 'u'], .5, [170, 210, 120], .7, i), .02, .2), 900, 1), -1, .12), (swarm(i + 9, 46, 1., 240, 1300, 1.6), -2, .18)) for i in range(4)], -14, win=.1)
def breath():
    # In through a wide open mouth, a whole second of it, with the voice caught in it. Then out, and again, and again.
    def pull(i, d, edge): t = k(d); a = np.interp(t, (0, .1 * d, .75 * d, d), (0, .6, 1, 0)); x = sum(unit(bp(noise(len(t), i * 7 + q), f * .8, f * 1.25, 1)) * g for q, (f, g) in enumerate(((620, .8), (1250, 1), (2500, .8), (4300, .4)))); return unit(unit(x) * a ** 1.3 + edge * shaped(throat(['a', 'e'], d, [230, 330, 300], .35, i), .12, .08) * a)
    def blow(i, d): t = k(d); return unit(bp(noise(len(t), i), 420, 2600, 1)) * np.interp(t, (0, .06, d), (0, 1, 0)) ** 1.5
    put_('gasp.1', [lay((pull(i, .62, .22), 0), (blow(i, .55), -8, .72), (pull(i + 5, .5, .05), -7, 1.3)) for i in range(3)], -15, win=.1)
    def deep(i): return lay((pull(i + 10, .98, .6), 0), (lay((shaped(throat(['o'], .16, [150, 118], .5, i), .01, .08), 0), (blow(i + 3, .3), -2)), -4, 1.04), (pull(i + 20, .55, .25), -3, 1.32), (blow(i + 5, .5), -8, 1.9), (pull(i + 30, .55, .1), -6, 2.4), (blow(i + 6, .5), -11, 2.95))
    put_('gasp.2', [lay((deep(i), 0), (cough(i), -5, 3.35)) if i == 1 else deep(i) for i in range(3)], -12, win=.1)
if __name__ == '__main__':
    A = dict(water=water, arms=arms, chest=chest, breath=breath)
    for n in sys.argv[1:] or A: A[n]()
