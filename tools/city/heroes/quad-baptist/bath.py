"""Set `occupied`: the army's bath house. The pool is full again and steams, water boils in front of the stage, the guard sits at the hearth upstairs."""
import math

import plant as pl
from heraldry import hang, sandbags, standard
from plant import BLACK, BRASS, IRON, STEEL, WOOD, put
from shell import rnd
from shops import embers, shield, spears

PI = math.pi; SET = "occupied"; LINEN, WOOL, LEATHER = "canvas#d9d2bd@0.4", "canvas#6f1a24@0.4", "canvas#5a3f2a@0.45"


def bath(h, site, L, U, S):
    kit, b, s = h.kit, h.inside, h.street; g = site.natural; N, S_, E, W = (0, 1), (0, -1), (1, 0), (-1, 0); own = lambda name, x, y, w, d, z, hh, face, fill, st=0, **k: put(kit, f"occ.{name}", x, y, w, d, z, hh, st, face, fill, set_=SET, **{"build": "woodPost", **k})
    def fire(m, w, d, hh):
        q = -hh / 2; [m.box((-w / 2 + (i % 2) * 0.03 + i * w / 4, -d / 2, q), (-w / 2 + (i + 1) * w / 4 - 0.02, -d / 2 + 0.2, q + 0.3), "fieldstone#8a8274@0.6", "z-") for i in range(4)]; [m.box((-w / 2 + i * w / 4, d / 2 - 0.2, q), (-w / 2 + (i + 1) * w / 4 - 0.02, d / 2, q + 0.28), "fieldstone#7d766a@0.6", "z-") for i in range(4)]; embers(m, w - 0.1, d - 0.4, q + 0.03, 12, 30); [m.lathe([(0, 0), (0.07, 0.09), (0, 0.34)], (x, 0.03 * (i % 2), q + 0.1), "paint#ff8a2a@0!1.6", 7) for i, x in enumerate((-0.55, -0.2, 0.15, 0.5))]
        for o in (-1, 1): m.lathe([(0, -0.2), (0.24, -0.17), (0.33, 0.0), (0.3, 0.2), (0.32, 0.24), (0.29, 0.24), (0.27, 0.16), (0, 0.16)], (o * 0.4, 0, q + 0.58), BRASS if o > 0 else BLACK, 18); m.lathe([(0.27, 0), (0, 0.002)], (o * 0.4, 0, q + 0.76), "glass#a9c4c4", 14); [m.beam((o * 0.4 + 0.3 * math.cos(a), 0.3 * math.sin(a), q), (o * 0.4 + 0.22 * math.cos(a), 0.22 * math.sin(a), q + 0.45), 0.04, 0.04, IRON) for a in (0.6, 2.2, 4.0, 5.4)]
    own("fire", 1.4, -6.75, 1.7, 0.8, L, 0.85, N, fire, build="metalSheet"); kit.light((1.4, -6.3, L + 1.1), "#ff8a3c", 1500, 10, SET)
    def rim(m, w, d, hh):  # the water and what floats on it are drawn here: one wades through them
        m.box((-w / 2, -d / 2, -hh / 2), (w / 2, d / 2, hh / 2), LINEN, "z-"); m.box((-w / 2 + 0.03, -d / 2 - 0.004, -hh / 2 + 0.03), (w / 2 - 0.03, -d / 2, hh / 2 - 0.03), WOOL, "y+")
    own("towels", -0.75, -8.98, 0.5, 0.36, S, 0.42, N, rim); m = kit.panels[-1].mesh((0, 0, 0), True); z = S + 0.86; y0, y1 = -10.39, -9.28; [m.quad((-1.1, y0, z), (3.4, y0, z), (3.4, y1, z), (-1.1, y1, z), "glass#7fa9ae", (0, 0, o)) for o in (1, -1)]; r = rnd(8); [m.face([(x + e * math.cos(a * PI / 4), y + e * math.sin(a * PI / 4), z + 0.012) for a in range(8)], ("canvas#8a2f34@0.2", "canvas#c2a24a@0.2", "canvas#5d7a45@0.2")[i % 3], (0, 0, 1)) for i, (x, y, e) in enumerate([(-0.7 + 3.7 * next(r), y0 + 0.15 + 0.8 * next(r), 0.03 + 0.03 * next(r)) for _ in range(26)])]
    def bench(m, w, d, hh):  # taken off before the bath: tunics, belts, helmets
        m.box((-w / 2, -d / 2, hh / 2 - 0.06), (w / 2, d / 2, hh / 2), "planks#7d5b3b@0.45"); [m.box((u - 0.04, -d / 2 + 0.03, -hh / 2), (u + 0.04, d / 2 - 0.03, hh / 2 - 0.06), WOOD, "z- z+") for u in (-w / 2 + 0.2, w / 2 - 0.2)]; q = hh / 2
        for i in range(3): x = -w / 2 + 0.35 + i * (w - 0.7) / 2; m.box((x - 0.18, -0.15, q), (x + 0.16, 0.15, q + 0.07), (WOOL, LINEN, "canvas#55606a@0.4")[i], "z-"); m.lathe([(0.12, 0), (0.125, 0.08), (0.1, 0.18), (0.04, 0.23), (0, 0.24)], (x, 0, q + 0.07), BRASS, 12); m.beam((x, -0.1, q + 0.29), (x, 0.12, q + 0.25), 0.03, 0.07, WOOL); m.tube((x + 0.2, -0.1, -hh / 2), (x + 0.2, 0.14, -hh / 2 + 0.02), 0.04, LEATHER, 7)
    own("bench0", -3.05, -4.0, 2.1, 0.4, L, 0.45, E, bench); own("bench1", 3.6, -3.0, 2.0, 0.4, L, 0.45, W, bench)
    def oils(m, w, d, hh): m.box((-w / 2, -d / 2, hh / 2 - 0.05), (w / 2, d / 2, hh / 2), WOOD); [m.box((u - 0.03, v - 0.03, -hh / 2), (u + 0.03, v + 0.03, hh / 2 - 0.05), WOOD, "z- z+") for u in (-w / 2 + 0.05, w / 2 - 0.05) for v in (-d / 2 + 0.05, d / 2 - 0.05)]; q = hh / 2; [m.lathe([(0.03, 0), (0.07, 0.07), (0.06, 0.15), (0.02, 0.2), (0.03, 0.24), (0, 0.24)], (-w / 2 + 0.12 + i * 0.17, 0.05 * (i % 2), q), ("clayTile#a8583a@0.3", "clayTile#8a4630@0.3", "paint#3f5f58@0.2")[i % 3], 12) for i in range(4)]; [m.beam((0.18 + i * 0.09, -0.1, q + 0.01), (0.2 + i * 0.09, 0.1, q + 0.01), 0.02, 0.006, BRASS) for i in range(3)]; [m.box((-w / 2 + 0.06, -d / 2 + 0.05, -hh / 2 + 0.14 + i * 0.08), (w / 2 - 0.06, d / 2 - 0.05, -hh / 2 + 0.21 + i * 0.08), (LINEN, "canvas#c9b990@0.4")[i % 2]) for i in range(4)]; m.box((-w / 2, -d / 2, -hh / 2 + 0.1), (w / 2, d / 2, -hh / 2 + 0.13), WOOD)
    own("oils", 3.0, -8.3, 0.95, 0.42, S, 0.82, N, oils); own("buckets", 0.0, -6.75, 0.9, 0.45, L, 0.42, N, lambda m, w, d, hh: [pl.bucket(m, u, 0.05 * o, -hh / 2, STEEL if o > 0 else BRASS, 0.16) for u, o in ((-0.22, 1), (0.2, -1))])
    def line(m, w, d, hh):
        m.tube((-w / 2, 0, hh / 2 - 0.02), (w / 2, 0, hh / 2 - 0.02), 0.01, "canvas#8a7448@0.5", 4); r = rnd(4); u = -w / 2 + 0.2
        while u < w / 2 - 0.6: wd, l = 0.4 + 0.25 * next(r), 0.6 + 0.35 * next(r); [m.grid([[(u + wd * i / 2, 0.03 * math.sin(j * 1.7 + u * 5) * t, hh / 2 - 0.02 - l * t) for i in range(3)] for j, t in enumerate((0, 0.3, 0.6, 1))], (LINEN, WOOL, "canvas#c9b990@0.4")[int(next(r) * 3)], (0, o, 0)) for o in (1, -1)]; u += wd + 0.12
    own("line", 0.0, -2.2, 6.6, 0.06, L + 2.35, 1.05, N, line, 1, kind="rail", build="railing", supports="r.hall0")
    for i, x in enumerate((-1.7, 3.2)): hang(kit, f"occ.banner{i}", (x, -0.95, U + 0.85), 1.4, 2.0, PI, f"r.hall{i}", 1, seed=9 + i)
    # Upstairs: spears by the door, cloaks and dice at the hearth. Outside: a standard at the road, sacks at both doors.
    own("spears", -6.45, 2.45, 1.2, 0.6, U, 1.5, S_, lambda m, w, d, hh: spears(m, w, d, hh, 6), 1)
    def dice(m, w, d, hh): m.box((-w / 2, -d / 2, hh / 2 - 0.05), (w / 2, d / 2, hh / 2), "planks#8a6844@0.5"); m.box((-w / 2 + 0.08, -d / 2 + 0.08, -hh / 2), (w / 2 - 0.08, d / 2 - 0.08, hh / 2 - 0.05), "planks#7d5b3b@0.5", "z-"); q = hh / 2; [m.box((u, v, q), (u + 0.025, v + 0.025, q + 0.025), "paint#e8e0cc@0.1") for u, v in ((0.05, 0.02), (0.11, -0.04), (-0.02, -0.07))]; [m.tube((u, v, q), (u, v, q + 0.008 * n), 0.016, BRASS, 8) for u, v, n in ((-0.2, 0.1, 5), (0.22, 0.14, 2), (-0.16, -0.16, 8), (0.25, -0.12, 3))]; m.lathe([(0.03, 0), (0.045, 0.02), (0.015, 0.05), (0.05, 0.1), (0.045, 0.17), (0.04, 0.17), (0, 0.08)], (-0.28, 0.0, q), BRASS, 10)
    own("dice", 0.25, 2.6, 0.75, 0.6, U, 0.5, N, dice, 1); own("shield", 5.45, 0.85, 0.75, 0.2, U, 0.85, W, lambda m, w, d, hh: shield(m, (0, 0, 0), (0, -1, 0.12), 0.38, "paint#6f1a24@0.35"), 1)
    standard(kit, s, (-10.2, 3.4, g(-10.2, 3.4)), 4.2, SET, ground=True); sandbags(s, -10.6, -1.7, g(-10.6, -1.7), PI / 2 - 0.15, 2.8); sandbags(s, 9.3, -4.0, g(9.3, -4.0), PI / 2 + 0.2, 2.8); sandbags(s, 9.2, -8.6, g(9.2, -8.6), PI / 2 - 0.2, 2.4)
