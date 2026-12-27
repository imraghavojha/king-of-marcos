from gym import *


def draw(t):
    """An exercise mat that was left lying, one end still curled. .62 x 1.8 x .1."""
    with floor(t):
        rows = []
        for i in range(17):
            v = i / 16; z = -.9 + 1.62 * v; y = .012 + (.0 if v < .8 else (v - .8) ** 2 * 1.9)
            rows.append([(x * .62, y + .003 * math.sin(v * 9 + x * 4), z) for x in np.linspace(-.5, .5, 5)])
        t.sheet('vinyl', rows, (.12, .2, .38), thick=.02, gloss=1.2)
        for r in (rows[0], rows[-1]):
            t.tube('vinyl', r, .021, (.1, .17, .33), 4, steps=1)
        for s in (-1, 1):
            t.tube('vinyl', [r[0 if s < 0 else -1] for r in rows], .02, (.1, .17, .33), 4, steps=1)
