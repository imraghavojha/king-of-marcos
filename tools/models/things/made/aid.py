import math
import numpy as np
from kit import *


def draw(t):
    """The kit off an ambulance: red nylon with worn corners, webbing sewn round it, a zip, two rolls of gauze beside it."""
    red, dark = np.array((.34, .035, .025)) / .55, np.array((.11, .02, .018)) / .5
    W, H, D = .436, .226, .28

    def slump(p, half):
        p = p.copy(); f = (p[1] / half[1] + 1) / 2
        p[1] -= .012 * f * (1 - (p[0] / half[0]) ** 2) * (1 - (p[2] / half[2]) ** 2) + .004 * f * math.sin(p[0] * 31 + 1) * math.cos(p[2] * 27)
        p[0] *= 1 + .012 * math.sin(p[1] * 60 + p[2] * 22); p[2] *= 1 + .014 * math.sin(p[1] * 47 + p[0] * 26)
        return p
    t.sack('cloth', (0, H / 2, 0), (W, H, D), red, n=(13, 9, 9), square=7., shape=slump, gloss=.95)
    # Zip: a dark band, its teeth, the pull.
    ring = lambda x, z, y, k=5.: [(sgn(c) * abs(c) ** (2 / k) * x, y + .0015 * math.sin(3 * a), sgn(s) * abs(s) ** (2 / k) * z) for a in np.arange(20) * PI / 10 for c, s in ((math.cos(a), math.sin(a)),)]
    sgn = lambda v: (v > 0) - (v < 0)
    t.tube('webbing', ring(W / 2 + .001, D / 2 + .001, .178), .02, BLACK * 1.3, 4, closed=True, steps=1, flat=.3)
    t.tube('steel', ring(W / 2 + .0035, D / 2 + .0035, .178), .005, IRON * 2.4, 4, closed=True, steps=1)
    t.box('steel', (.13, .165, D / 2 + .008), (.008, .03, .003), IRON * 2.6, turn(z=.2), bevel=.001)
    for x in (-.15, .15):
        way = [(x, .004, 0), (x, .006, D / 2 - .025), (x, .03, D / 2 + .002), (x, .11, D / 2 + .005), (x, .195, D / 2 + .001), (x, H - .004, D / 2 - .035), (x, H - .008, 0), (x, H - .004, -D / 2 + .035), (x, .195, -D / 2 - .001), (x, .11, -D / 2 - .005), (x, .03, -D / 2 - .002), (x, .006, -D / 2 + .025)]
        strap(t, way, .034, .004, dark)
        for s in (-1, 1):
            t.box('vinyl', (x, .128, s * (D / 2 + .0075)), (.044, .03, .008), BLACK * 1.2, bevel=.002, gloss=.8)
    for s in (-1, 1):
        t.print('cross', (0, .094, s * (D / 2 + .0035)), (.138, .138), turn(y=0 if s > 0 else PI), n=(4, 4), bow=lambda x, y: .002 * math.sin(x * 40 + 1) * math.cos(y * 33))
    t.print('lid', (0, H - .0065, .012), (.17, .153), turn(x=-PI / 2), n=(4, 4), bow=lambda x, y: .0025 * math.sin(x * 40 + 1) * math.cos(y * 33) + 14 * .02 * (x * x + y * y))
    # The handle on the back, a sleeve round its middle.
    t.tube('webbing', [(-.085, .187, -.139), (-.07, .245, -.143), (-.045, .293, -.143), (0, .306, -.141), (.045, .293, -.143), (.07, .245, -.143), (.085, .187, -.139)], .022, dark, 6, steps=2, flat=.4, up=(0, 0, -1))
    t.tube('vinyl', [(-.04, .296, -.143), (0, .306, -.141), (.04, .296, -.143)], .025, BLACK * 1.4, 8, steps=2)
    for i, z in enumerate((-.055, .052)):
        with t.at((.271, .047, z), turn(x=PI / 2, y=.1 * (1 - 2 * i))):
            w = .086
            t.turned('cloth', [(.008, -w / 2 + .004), (.012, -w / 2), (.03, -w / 2 + .002), (.0465, -w / 2), (.048, -w / 2 + .004), (.0475, 0), (.048, w / 2 - .004), (.0465, w / 2), (.03, w / 2 - .002), (.012, w / 2), (.008, w / 2 - .004)], (1.12, 1.08, .96), n=15, sharp=.2, dent=lambda a, y: .012 * math.sin(a * .5), tints=[.4, .9, .72, 1, 1, 1, 1, 1, .72, .9, .4])
