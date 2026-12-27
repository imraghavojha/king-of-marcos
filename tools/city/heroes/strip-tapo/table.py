"""What lies on the long table. The ledger, the soup and the loaves are the mission's own, so nothing of theirs is here."""

import random

from refine import *

clay = "paint#cdbd9c@0.12"
glaze = "paint#8a9a86@0.12"
crust = "canvas#b98a4e@0.3"
crumb = "canvas#e2c998@0.2"
pewter = "steel#a9a89f@0.3"
wax = "paint#ead9b4@0.05"


def skin(g, p, x, y, z, layers, m, n):
    """turn() without its two lids, for whatever is open or goes on in another colour."""
    vs = [(x + b * cos(j * 2 * pi / n), y + b * sin(j * 2 * pi / n), z + h) for h, b in layers for j in range(n)]
    fs = [((i - 1) * n + j, (i - 1) * n + (j + 1) % n, i * n + (j + 1) % n, i * n + j) for i in range(1, len(layers)) for j in range(n)]
    patch(g, p, vs, fs, m, True, True)


def plate(g, p, x, y, z, eaten, r):
    rim = [(0, 0.085), (0.004, 0.092), (0.012, 0.118), (0.021, 0.146), (0.0245, 0.152), (0.0275, 0.1505), (0.027, 0.146)]
    well = [(0.027, 0.146), (0.0205, 0.122), (0.0145, 0.106), (0.011, 0.094), (0.0098, 0.02)]
    skin(g, p, x, y, z, rim, clay, 26)
    skin(g, p, x, y, z, well + [(0.0095, 0.0004)], glaze, 26)
    # What is left of the bread: a heel, the bite open to the light, and crumbs.
    a = r.random() * 6.28
    u, v = x + 0.03 * cos(a), y + 0.03 * sin(a)
    if not eaten:
        turn(g, p, u, v, z + 0.01, [(0, 0.05, 0.036), (0.012, 0.062, 0.046), (0.028, 0.06, 0.044), (0.042, 0.045, 0.033), (0.049, 0.02, 0.014)], crust, 14, a)
        turn(g, p, u + 0.034 * cos(a), v + 0.034 * sin(a), z + 0.013, [(0, 0.03, 0.036), (0.014, 0.034, 0.041), (0.027, 0.032, 0.038), (0.034, 0.022, 0.027)], crumb, 11, a)
    for k in range(7 if eaten else 4):
        b, d, s = r.random() * 6.28, 0.03 + 0.09 * r.random(), 0.003 + 0.003 * r.random()
        oval(g, p, x + d * cos(b), y + d * sin(b), z + (0.012 if d < 0.1 else 0.017), s, s * 0.8, s * 0.6, crust, b, n=5)


def knife(g, p, x, y, z, a):
    """A table knife: a turned handle and a thin blade with a round point."""
    c, s = cos(a), sin(a)
    at = lambda u, v, h: (x + u * c - v * s, y + u * s + v * c, z + h)
    g.rod(p, at(0, -0.105, 0.007), at(0, -0.02, 0.0075), 0.0065, "woodFloor#4a3020", 8, 0.0085)
    g.rod(p, at(0, -0.021, 0.0075), at(0, -0.012, 0.007), 0.0085, pewter, 8, 0.005)
    edge = [(-0.007, -0.012), (0.007, -0.012), (0.0085, 0.05), (0.008, 0.09), (0.004, 0.108), (-0.003, 0.112), (-0.0065, 0.1)]
    n = len(edge)
    vs = [at(u, v, 0.0072) for u, v in edge] + [at(u, v, 0.0045) for u, v in edge]
    patch(g, p, vs, [tuple(range(n)), tuple(reversed(range(n, 2 * n)))] + [(i, n + i, n + (i + 1) % n, (i + 1) % n) for i in range(n)], pewter)


def light(g, p, x, y, z, r, tall):
    """A candle stuck with its own wax in a paper cup of the house, long after the house has gone."""
    cup = "paint#6a4a92@0.25"
    skin(g, p, x, y, z, [(0, 0.047), (0.003, 0.0485), (0.108, 0.0655)], cup, 24)
    skin(g, p, x, y, z, [(0.105, 0.0655), (0.1075, 0.0685), (0.111, 0.069), (0.1135, 0.067), (0.112, 0.064), (0.09, 0.0615)], "paint#d9cbb0@0.2", 24)
    # The pale band of the cup, with the violet showing through where thumbs have been.
    skin(g, p, x, y, z, [(0.044, 0.0559), (0.066, 0.0595)], "paint#b9a6c4@0.35", 24)
    pool = [(0.094, 0.0615, 0.0615), (0.099, 0.05, 0.05), (0.104, 0.038, 0.038), (0.112, 0.03, 0.03)]
    turn(g, p, x, y, z, pool, wax, 20)
    top = 0.1 + tall
    # The wall leans a little and runs in at the top, where it has burnt hollow.
    lean = 0.006
    turn(
        g, p, x, y, z,
        [(0.1, 0.0265, 0.0265), (0.1 + tall * 0.4, 0.0248, 0.0255, lean * 0.3), (top - 0.012, 0.0252, 0.0245, lean * 0.8), (top - 0.003, 0.0262, 0.0252, lean), (top, 0.0245, 0.0238, lean), (top - 0.002, 0.021, 0.0205, lean), (top - 0.008, 0.013, 0.013, lean), (top - 0.0095, 0.003, 0.003, lean)],
        wax, 20,
    )
    # Runs of wax. Each starts at the lip, and ends in a drop.
    for k in range(5):
        a = k * 1.31 + r.random() * 0.7
        long = (0.35 + 0.6 * r.random()) * tall
        c, s = cos(a), sin(a)
        w = 0.0042 + 0.0022 * r.random()
        q = lambda h, d: (x + lean * (h - 0.1) / tall + d * c, y + d * s, z + h)
        g.rod(p, q(top - 0.004, 0.0235), q(top - long, 0.0262), w * 0.75, wax, 7, w, capped=False)
        oval(g, p, *q(top - long, 0.0262), w * 1.25, w * 1.2, w * 2.1, wax, a, n=8)
    g.rod(p, (x + lean, y, z + top - 0.01), (x + lean + 0.002, y, z + top + 0.011), 0.0016, "paint#221a16", 5, 0.0013)
    # A flame is a drop: blue and thin at the wick, full below the middle, drawn out to a point.
    drop = [(0.002, 0.002), (0.007, 0.0065), (0.015, 0.0095), (0.024, 0.0095), (0.036, 0.0068), (0.05, 0.0032), (0.062, 0.0006)]
    turn(g, p, x + lean + 0.001, y, z + top, [(h, a, a, 0.0012 * (h / 0.03) ** 2) for h, a in drop], "paint#ffb45a!0.8", 12)


def lay(g, p, i, y, z=1.075):
    r = random.Random(71 + i)
    for j in range(2):
        x = -1.87 + j * 0.64 + 0.057 * sin(i * 3 + j * 9)
        plate(g, p, x, y - 0.29, z, (i + j) % 3 == 1, r)
        knife(g, p, x + 0.19, y - 0.285 + 0.02 * r.random(), z, 0.23 - 0.4 * r.random())
    tall = 0.09 + 0.05 * r.random()
    light(g, p, -1.56, y + 0.19, z, r, tall)
    return z + 0.1 + tall + 0.03
