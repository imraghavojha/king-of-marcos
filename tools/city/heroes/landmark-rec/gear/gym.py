"""What the machines of a gym are made of: silver oval tube, black upholstery with a seam, cast plates, stacks with a pin, pulleys and wire rope.
The file format reaches two metres to each side, so everything here is drawn round a point 1.2 m over its floor (`floor`)."""
import math
import numpy as np
from kit import *

FILE, HIGH = '15-open-gym', 1.2
SILVER, GUN, PAD, CHROME, CAST = np.array((.62, .63, .65)), np.array((.13, .132, .138)), np.array((.105, .104, .11)), np.array((1.25, 1.26, 1.3)), np.array((.16, .16, .165))
WOOD, WHITE, YELLOW = np.array((1.05, .95, .8)), np.array((.95, .94, .9)), np.array((1.1, .72, .12))


def floor(t):
    return t.at((0, -HIGH, 0))


def beam(t, a, b, w=.07, h=.05, tint=SILVER, gloss=.72, worn=.3, strip='paint'):
    """Rectangular tube with round edges from a to b, worn bright along them."""
    a, b = np.asarray(a, float), np.asarray(b, float)
    t.box(strip, (a + b) / 2, (w, np.linalg.norm(b - a), h), tint, along(a, b), bevel=.009, gloss=gloss, wear=worn, grain='y')


def oval(t, way, d=.075, tint=SILVER, n=10, steps=3, flat=.72, up=None, gloss=.62):
    t.tube('paint', way, d, tint, n, steps=steps, flat=flat, up=up, gloss=gloss)


def bright(t, a, b, d=.025, n=8):
    t.rod('steel', a, b, d, CHROME, n, gloss=.55, caps=False)


def wire(t, way, d=.0065):
    t.tube('vinyl', way, d, (.07, .07, .075), 5, steps=1, gloss=.8)


def pad(t, at, size, R=None, tint=PAD, bow=.0, seam=True, board=True):
    """Upholstery. The thinnest side is its thickness; the seam runs round the edge between cover and back."""
    size = np.asarray(size, float); k = int(np.argmin(size)); u, v = [q for q in range(3) if q != k]

    def soft(p, half):
        p = p.copy(); a, b = p[u] / half[u], p[v] / half[v]
        if p[k] > 0:
            p[k] -= p[k] * (.16 * math.exp(-3 * (a * a + b * b)) + .06 * math.sin(a * 5 + 3 * b))  # nothing at the seam, or the skin would tear there
        p[k] += bow * a * a
        return p
    big = [2, 2, 2]; big[u], big[v] = 8, 8
    with t.at(at, R):
        t.sack('vinyl', (0, 0, 0), size, tint, n=big, square=9., shape=soft, gloss=.78)
        if seam and t.level == 0:
            way = []
            for j in range(20):
                g = 2 * PI * j / 20 + .16; c, s = math.cos(g), math.sin(g); p = np.zeros(3)
                p[u], p[v] = np.sign(c) * abs(c) ** .22 * size[u] / 2 * .985, np.sign(s) * abs(s) ** .22 * size[v] / 2 * .985; p[k] = -size[k] * .18 + bow * (p[u] / size[u] * 2) ** 2
                way.append(p)
            t.tube('vinyl', way, .007, tint * .6, 4, closed=True, steps=1)
        if board:
            p, s = np.zeros(3), size * .8; p[k], s[k] = -size[k] * .5, .012
            t.box('steel', p, s, GUN, bevel=None, gloss=1.2)


def disc(t, at, way=(1, 0, 0), r=.225, thick=.032, tint=CAST, n=26):
    """A cast plate: rim, dished web, hub and hole; paint gone at the rim."""
    h, way = thick / 2, np.asarray(way, float)
    t.turned('steel', [(.028, -h), (r * .27, -h), (r * .31, -h * .35), (r * .8, -h * .35), (r * .85, -h), (r * .97, -h), (r, -h * .6), (r, h * .6), (r * .97, h), (r * .85, h), (r * .8, h * .35), (r * .31, h * .35), (r * .27, h), (.028, h)],
             tint, at, along((0, 0, 0), way), n, metal=.35, gloss=1.15, sharp=.75, tints=[1, 1, .7, .75, 1, 1.5, 1.8, 1.8, 1.5, 1, .75, .7, 1, 1])


def pulley(t, at, way=(1, 0, 0), r=.055):
    t.turned('vinyl', [(0, -.013), (r * .3, -.015), (r * .35, -.008), (r * .8, -.008), (r, -.012), (r * .86, 0), (r, .012), (r * .8, .008), (r * .35, .008), (r * .3, .015), (0, .013)], GUN * 1.2, at, along((0, 0, 0), way), 16, gloss=.7)
    t.turned('steel', [(.011, -.02), (.011, .02), (0, .021)], CHROME * .8, at, along((0, 0, 0), way), 7)


def grip(t, a, b, d=.034):
    t.rod('vinyl', a, b, d, (.075, .075, .08), 9, gloss=1.25)


def stack(t, x, z, w=.3, n=13, pin=5, low=.1, tall=1.55, deep=.11):
    """Weights on two bright rods, a pin in the hole, a scale of numbers beside it, the wire that lifts them."""
    step, high = .034, low + .02
    for s in (-1, 1):
        bright(t, (x + s * w * .32, low - .04, z), (x + s * w * .32, tall, z), .02, 7)
    for i in range(n):
        y = high + (i + .5) * step + (.05 if i > pin else 0)
        t.box('steel', (x, y, z), (w, step - .004, deep), CAST * t.r.uniform(.8, 1.15), bevel=.003, metal=.3, wear=.5, grain='x', skip='' if i in (0, pin, pin + 1, n - 1) else '-y +y')
        if t.level == 0:
            t.box('card', (x + w * .3, y, z + deep / 2 + .001), (.034, .015, .001), (WHITE if i % 5 else YELLOW), bevel=None, skip='-z -y +y -x +x')
    y = high + (pin + .5) * step
    t.rod('steel', (x, y, z + deep / 2), (x, y, z + deep / 2 + .05), .011, CHROME, 6); t.turned('vinyl', [(0, 0), (.014, .002), (.016, .012), (.012, .024), (0, .026)], (.5, .05, .04), (x, y, z + deep / 2 + .045), turn(x=PI / 2), 9)
    top = high + n * step + .05
    t.rod('steel', (x, top - .02, z), (x, top + .06, z), .03, CHROME, 8); wire(t, [(x, top + .05, z), (x, tall, z)])
    return top


def shroud(t, x, z, w, tall, deep, tint=np.array((.8, .81, .82)), low=.06):
    """The curved grey cover in front of (deep > 0) or behind (deep < 0) a stack, with a dark cap and scratches at knee height."""
    way, d = (1 if deep > 0 else -1), abs(deep)

    def shape(p, half):
        p = p.copy()
        if p[2] * way > 0:
            p[2] += .5 * p[2] * (1 - (p[0] / half[0]) ** 2)
        return p
    k = len(t.p)
    t.sack('paint', (x, low + tall * .47, z), (w, tall * .94, d), tint, n=(5, 8, 2), square=12., shape=shape, gloss=.7)
    for i in range(k, len(t.c)):
        y = (np.asarray(t.p[i]) - t.o)[1] - low
        if y < .22:
            t.c[i] = t.c[i] * (.62 + 1.7 * max(0, y))
    t.sack('paint', (x, low + tall * .965, z), (w * 1.03, tall * .075, d * 1.25), GUN * 1.1, n=(5, 2, 2), square=9., shape=shape, gloss=.8)


def feet(t, spots, size=(.11, .018, .075)):
    for x, z in spots:
        t.box('vinyl', (x, size[1] / 2, z), size, (.06, .06, .062), bevel=.004, gloss=1.3, skip='-y')


def number(t, at, text, high=.04, tint=GUN, R=None):
    """Which machine it is: a riveted plate with bars for figures."""
    if t.level > 0:
        return
    text = getattr(t, 'called', None) or text
    W = .034 * len(text) * high / .04 + .02
    with t.at(at, R):
        t.box('card', (0, 0, 0), (W, high * 1.5, .003), WHITE, bevel=.0008, skip='-z')
        for i, c in enumerate(text):
            x, h, w = (i - (len(text) - 1) / 2) * .034 * high / .04, high / 2, high * .22
            for k in {'0': 'abcdef', '1': 'bc', '2': 'abged', '3': 'abgcd', '4': 'fgbc', '5': 'afgcd', '6': 'afgecd', '7': 'abc', '8': 'abcdefg', '9': 'abcdfg'}[c]:
                px, py, flat = dict(a=(0, h, 1), b=(w, h / 2, 0), c=(w, -h / 2, 0), d=(0, -h, 1), e=(-w, -h / 2, 0), f=(-w, h / 2, 0), g=(0, 0, 1))[k]
                t.box('paint', (x + px, py * .85, .0022), (w * 2, high * .13, .0006) if flat else (high * .13, h * .85, .0006), tint, bevel=None, skip='-z -x +x -y +y')
