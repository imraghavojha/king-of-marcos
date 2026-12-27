from gym import *
HIDE = np.array((.092, .086, .088))


def draw(t):
    """The lobby's black club chair: cushions with piping on a boxed frame, four stub legs. .86 x .84 x .8; whoever sits looks to +z."""
    def full(k, much):
        def f(p, half):
            p = p.copy(); q = [i for i in range(3) if i != k]; a, b = p[q[0]] / half[q[0]], p[q[1]] / half[q[1]]
            if p[k] > 0:
                p[k] += much * (1 - a * a) * (1 - b * b) - .012 * math.exp(-9 * ((a - .2) ** 2 + (b + .1) ** 2))
            return p
        return f
    with floor(t):
        for x in (-1, 1):
            for z in (-1, 1):
                t.turned('pine', [(.02, 0), (.03, .1)], (.2, .12, .08), (x * .34, 0, z * .33), None, 8)
        t.sack('vinyl', (0, .185, .0), (.8, .19, .78), HIDE * .9, n=(4, 2, 4), square=12., gloss=.8)
        for s in (-1, 1):
            t.sack('vinyl', (s * .345, .345, .01), (.165, .5, .8), HIDE, n=(3, 6, 7), square=7., gloss=.72, shape=lambda p, h, s=s: np.array((p[0] * (1 + .16 * max(0, p[1] / h[1]) ** 3), p[1] + (.012 * math.cos(p[2] / h[2] * 1.5) if p[1] > 0 else 0), p[2])))
            t.tube('vinyl', [(s * .422, .3, .4), (s * .428, .5, .402), (s * .4, .585, .404), (s * .345, .6, .404), (s * .29, .585, .404), (s * .264, .5, .402), (s * .264, .3, .402)], .009, HIDE * .6, 4, steps=2)
        with t.at((0, .5, -.32), turn(-.16)):
            t.sack('vinyl', (0, .0, 0), (.84, .6, .17), HIDE, n=(8, 6, 2), square=8., gloss=.72)
        with t.at((0, .62, -.2), turn(-.2)):
            t.sack('vinyl', (0, 0, 0), (.515, .36, .14), HIDE * 1.08, n=(8, 7, 3), square=6., shape=full(2, .035), gloss=.66)
        t.sack('vinyl', (0, .365, .1), (.515, .17, .6), HIDE * 1.12, n=(8, 3, 8), square=7., shape=full(1, .03), gloss=.62)
        ring = [(math.copysign(abs(math.cos(g)) ** .25, math.cos(g)) * .255, .425, .1 + math.copysign(abs(math.sin(g)) ** .25, math.sin(g)) * .298) for g in [2 * PI * j / 20 + .16 for j in range(20)]]
        t.tube('vinyl', ring, .009, HIDE * .6, 4, closed=True, steps=1)
