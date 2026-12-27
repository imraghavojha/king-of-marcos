from gym import *


def draw(t):
    """A charcoal sack that lies on its side: coarse cloth, slumped, tied at the neck. .8 x .5 x .4."""
    tint = np.array((.5, .43, .34))

    def slump(p, half):
        p = p.copy(); a, b, c = p / half; q = max(0, a) ** 2; p[1] *= 1 - .14 * a * a - .3 * q; p[2] *= 1 - .1 * a * a - .4 * q
        if p[1] > 0:
            p[1] += .03 * math.sin(a * 4 + 1) * math.cos(b * 0 + c * 3) - .035 * math.exp(-8 * (a - .15) ** 2)
        p[2] += .02 * math.sin(a * 5 + c * 2); return p
    with floor(t):
        t.sack('cloth', (-.07, .175, 0), (.62, .35, .44), tint, n=(9, 5, 8), square=3.6, shape=slump, gloss=1.2)
        t.tube('cloth', [(.2, .17, 0), (.27, .15, .01), (.31, .13, .02), (.36, .11, .02), (.4, .08, .03)], .13, tint * .9, 9, steps=2, flat=.8)
        t.tube('webbing', [(.315 + .012 * math.cos(g), .128 + .068 * math.sin(g), .02 + .072 * math.cos(g)) for g in [2 * PI * j / 9 for j in range(9)]], .012, (.45, .36, .22), 5, closed=True, steps=1)
        for k, (x, z, r) in enumerate(((-.36, .2, .03), (-.3, .27, .022), (.33, .16, .026), (.44, -.05, .02), (-.02, .29, .024))):
            t.sack('vinyl', (x, r * .7, z), (r * 2, r * 1.5, r * 1.7), (.07, .065, .06), n=(2, 2, 2), square=3., gloss=1.2)
