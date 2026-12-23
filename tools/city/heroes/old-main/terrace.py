"""Steps, ramps, terraces and walls that belong to Old Main."""

import math

from shell import CREAM, F0, IRON, PLINTH, STONE, XW, YC, YN
from street import BLACK, CONCRETE, PAVER, Street

BRICKTILE = "brickOld#8a4f3a@0.5"
RUBBLE = "concreteWorn#847d6e@1.0"


def terrace(kit):
    s = Street(kit)
    west(kit, s); south(kit, s); east(kit, s)


def west(kit, s):
    """The everyday door: five broad steps, a landing, and a long ramp behind black rails on each side."""
    low, top, x0 = -0.36, F0 - 0.02, XW + 0.10
    s.pad(x0, -2.7, 27.35, 2.7, top, 1.1)
    s.steps((28.79, 0, low), (27.35, 0, top), 5.4, 5)
    for k in (-1, 1):
        s.pad(*((x0, 2.7, 27.35, 4.2) if k > 0 else (x0, -4.2, 27.35, -2.7)), top, 1.1)
        s.ramp((26.55, k * 13.4, low), (26.55, k * 4.2, top), 1.6)
        pts = [(26.55 + 0.75, k * 4.2, top), (26.55 + 0.75, k * 7.3, top - 0.29), (26.55 + 0.75, k * 10.4, top - 0.58), (26.55 + 0.75, k * 13.4, low)]
        for a, b in zip(pts, pts[1:]): s.pipe_rail(a, b, 1.55, 1.0, picket=True)
        for a, b in zip(pts, pts[1:]): s.pipe_rail((a[0] - 1.5, *a[1:]), (b[0] - 1.5, *b[1:]), 1.55, 0.9, square=True)
        s.pipe_rail((27.25, k * 2.75, top), (27.25, k * 4.2, top), 1.5, 1.0, picket=True)
        s.pipe_rail((27.40, k * 1.35, top - 0.05), (28.80, k * 1.35, low), 1.4, 0.95, square=True)
        s.pipe_rail((27.40, k * 2.65, top - 0.05), (28.80, k * 2.65, low), 1.4, 0.95, square=True)
    s.totem(40.5, -7.6, -0.45, math.pi / 2 * 3 + 0.35, "OLD MAID", ("SCHOOL OF JOURNALISM", "AND MASS COMMUNICATION", "TOBACCO FREE CAMPUS"))
    for x, y in ((37.6, -5.3), (37.8, 5.4), (32.2, -8.6), (32.0, 8.9)): s.pot(x, y, -0.42)
    s.bench(31.2, 6.4, -0.40, math.pi / 2 * 3); s.bench(31.2, -6.2, -0.40, math.pi / 2 * 3)
    kit.place("Outside", "West landing, foot of the steps", (29.5, 0, -0.36)); kit.place("Outside", "West ramps, feet", (26.55, 13.9, -0.36), "and the same to the north")


def south(kit, s):
    """The formal front over the hill: a shallow landing at the three doors, a brick terrace, steps down to the lawn."""
    y0 = YC + 0.42
    s.pad(-5.3, y0, 5.3, 17.0, F0 - 0.04, 0.9)
    s.steps((0, 17.75, 0.12), (0, 17.0, F0 - 0.04), 10.6, 3)
    s.pad(-5.3, 17.75, 5.3, 20.2, 0.12, 0.8, PAVER, CONCRETE)
    s.steps((0, 21.30, -0.30), (0, 20.2, 0.12), 8.4, 3)
    for k in (-1, 1):
        s.block(k * 4.75 - 0.55, 20.2, k * 4.75 + 0.55, 21.3, -0.8, 0.30, STONE, top=CONCRETE, build="limestone")
        s.pad(min(k * 5.3, k * 7.4), y0 + 1.2, max(k * 5.3, k * 7.4), 20.2, -0.02, 0.6, "gravelRoof#c9c0ad@0.4", CONCRETE)
    s.lamp(-4.75, 20.75, 0.30, circuit="walk")
    # Low pale wall round the lawn, where the hill starts to fall. The gap is the head of the hill stair.
    inv = lambda x, z: _local(kit, x, z)
    ring = [inv(*p) for p in ((-29.5, 13.4), (-24.5, 17.2), (-18.0, 19.4), (-11.0, 19.6), (-6.2, 19.0))], [inv(*p) for p in ((-2.6, 18.2), (3.5, 16.8), (9.0, 14.6), (13.6, 11.6), (17.2, 7.4), (19.6, 2.2))]
    for line, tops, feet in ((ring[0], [-0.05, -0.02, 0.05, 0.05, 0.0], [-1.6] * 5), (ring[1], [0.0, -0.10, -0.25, -0.40, -0.62, -0.80], [-1.9] * 6)):
        s.wall(line, feet, tops, 0.42, "stucco#c4baa6@0.6", "concrete#c9c0ae@0.6", step=3.2)
    kit.place("Outside", "South terrace, before the three doors", (0, 19, 0.12)); kit.place("Outside", "South lawn", (0, 25, -0.3), "ends at the low wall, head of the hill stair at the gap")
    kit.place("Outside", "Head of the south hill stair", (*inv(-4.4, 18.6), -0.4))


def _local(kit, x, z):
    (ox, _, oz), yaw = kit.info["origin"], kit.info["yaw"]; c, s = math.cos(yaw), math.sin(yaw); dx, dz = x - ox, z - oz
    return (dx * c - dz * s, -(dx * s + dz * c))


def east(kit, s):
    """The small side door: porch under a dark red barrel canopy, and the old retaining wall with its picket rail."""
    top = F0 - 0.02; x0 = -XW - 0.10
    s.pad(-27.4, -1.4, x0, 1.4, top, 1.9, CONCRETE, RUBBLE)
    s.steps((-26.2, -3.75, -0.92), (-26.2, -1.4, top), 2.0, 9, BRICKTILE, BRICKTILE, deep=0.6)
    s.pipe_rail((-27.3, -1.4, top), (-27.3, -3.75, -0.92), 1.2, 0.95, picket=True); s.pipe_rail((-27.35, 1.35, top), (-27.35, -1.35, top), 1.35, 1.0, picket=True); s.pipe_rail((-27.3, 1.35, top), (x0, 1.35, top), 1.2, 1.0, picket=True)
    r, z = 1.45, 3.02
    posts = []
    for x in (-27.2, -25.2):
        for y in (-1.32, 1.32):
            p = kit.panel(s.name("porch"), "column", "steelColumn", (x, y, (top + z) / 2), 0, 0, (0.1, z - top, 0.1), 0); posts.append(p.name)
            p.mesh((0, 0, 0)).box((x - 0.05, y - 0.05, top), (x + 0.05, y + 0.05, z), BLACK, "z- z+")
    p = kit.panel("canopy", "roof", "trussMetal", (-26.1, 0, z + 0.45), 0, 0, (2.7, 2 * r, 0.9), 1, supports=",".join(posts)); m = p.mesh((0, 0, 0))
    arc = [(-r * math.cos(math.pi * i / 12), 0.92 * math.sin(math.pi * i / 12)) for i in range(13)]
    for (a, h), (b, g) in zip(arc, arc[1:]):
        n = (0, a + b, h + g + 0.2)
        m.quad((-27.45, a, z + h), (x0, a, z + h), (x0, b, z + g), (-27.45, b, z + g), "seamMetal#74302a@0.2", n); m.quad((-27.45, a, z + h - 0.05), (x0, a, z + h - 0.05), (x0, b, z + g - 0.05), (-27.45, b, z + g - 0.05), CREAM, (0, -n[1], -n[2]))
        m.quad((-27.45, a, z), (-27.45, b, z), (-27.45, b, z + g), (-27.45, a, z + h), CREAM, (-1, 0, 0))
    m.box((-27.5, -r - 0.06, z - 0.10), (x0, -r + 0.06, z + 0.04), "seamMetal#74302a@0.2"); m.box((-27.5, r - 0.06, z - 0.10), (x0, r + 0.06, z + 0.04), "seamMetal#74302a@0.2"); m.box((-27.52, -r, z - 0.10), (-27.42, r, z + 0.02), "seamMetal#74302a@0.2")
    kit.light((-26.1, 0, 2.7), "#ffd7a1", 120, 6, "walk")
    # Terrace strip behind the retaining wall, round the north-east corner.
    lvl = -0.90; yn = -YN - 3.0; xe = -XW - 4.3
    s.pad(xe, yn, -11.0, -YN - 0.12, lvl, 2.4, "gravelRoof#a99f8d@0.6", RUBBLE); s.pad(xe, -YN - 0.12, x0, -3.9, lvl, 2.4, "gravelRoof#a99f8d@0.6", RUBBLE)
    s.pad(xe, -3.9, -27.4, 3.4, lvl, 1.4, PAVER, RUBBLE)
    line = [(-11.0, yn - 0.2), (xe - 0.2, yn - 0.2), (xe - 0.2, -5.0)]
    s.wall(line, -4.0, lvl + 0.10, 0.45, RUBBLE, "concrete#8f887b@0.8", step=3.2)
    for a, b in zip(line, line[1:]):
        n = round(math.dist(a, b) / 3.0); at = lambda t: (a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, lvl + 0.12)
        for i in range(n): s.pipe_rail(at(i / n), at((i + 1) / n), 1.5, 1.05, picket=True)
    kit.place("Outside", "East porch", (-26, 0, top), "steps go down to the north"); kit.place("Outside", "North-east terrace", (-26.5, -16.5, lvl), "3 m above the service road, picket rail")
