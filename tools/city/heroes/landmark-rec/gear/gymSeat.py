from gym import *
DARK = np.array((.1, .058, .042))


def draw(t):
    """The lobby's chair: dark bent wood, a black seat. .46 x .5 x .9; whoever sits looks to +z."""
    with floor(t):
        pad(t, (0, .455, .015), (.43, .055, .42), bow=.006); t.box('pine', (0, .415, .01), (.4, .045, .39), DARK, bevel=.004, gloss=.7)
        for s in (-1, 1):
            t.tube('pine', [(s * .185, .43, .185), (s * .19, .22, .195), (s * .198, .006, .21)], .036, DARK, 6, steps=1, gloss=.7)
            t.tube('pine', [(s * .2, .006, -.262), (s * .186, .24, -.212), (s * .183, .46, -.196), (s * .19, .7, -.232), (s * .196, .875, -.29)], .037, DARK, 7, steps=2, gloss=.7)
            bright(t, (s * .188, .2, .19), (s * .19, .2, -.21), .014, 5); t.turned('vinyl', [(.019, 0), (.019, .012)], (.05, .05, .05), (s * .198, 0, .21), None, 6)

        def bent(p, half):
            p = p.copy(); p[2] -= .045 * (1 - (p[0] / half[0]) ** 2) - .02 * p[1] / half[1] * -1; return p
        t.sack('pine', (0, .825, -.262), (.4, .15, .02), DARK * 1.1, n=(8, 3, 1), square=14., shape=bent, gloss=.65)
        t.sack('pine', (0, .56, -.2), (.37, .035, .018), DARK, n=(6, 1, 1), square=14., shape=lambda p, h: np.array((p[0], p[1], p[2] - .03 * (1 - (p[0] / h[0]) ** 2))), gloss=.7)
        for x in (-.1, -.034, .034, .1):
            t.tube('pine', [(x, .56, -.232 + x * x), (x, .67, -.262 + x * x), (x, .76, -.288 + x * x)], .02, DARK, 5, steps=1, flat=.6, gloss=.7)
