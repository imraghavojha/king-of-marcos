"""Set `occupied`: the hospital of the army. Beds in the hall, the surgeon on the stage, wounded waiting in the porch."""
import math

import plant as pl
from heraldry import hang, sandbags, standard
from plant import BLACK, BRASS, GREEN, IRON, STEEL, WOOD, put
from shell import rnd
from shops import embers

PI = math.pi; SET = "occupied"; LINEN, STRAW, WOOL = "canvas#d9d2bd@0.4", "canvas#b79c5e@0.6", ("canvas#6f1a24@0.4", "canvas#55606a@0.4", "canvas#6a5a3c@0.45")


def cot(k):
    """A bed of poles and canvas: straw, a sheet, a blanket thrown back or pulled up."""
    def draw(m, w, d, hh):
        q = -hh / 2; [m.tube((-w / 2, v, q + 0.36), (w / 2, v, q + 0.36), 0.035, WOOD, 7) for v in (-d / 2 + 0.04, d / 2 - 0.04)]; [m.beam((u - 0.12 * o, o * (d / 2 - 0.04), q), (u + 0.06 * o, -o * (d / 2 - 0.1), q + 0.36), 0.05, 0.05, WOOD) for u in (-w / 2 + 0.25, w / 2 - 0.25) for o in (-1, 1)]
        m.box((-w / 2 + 0.05, -d / 2 + 0.06, q + 0.32), (w / 2 - 0.05, d / 2 - 0.06, q + 0.36), "canvas#a3906a@0.5"); m.grid([[(-w / 2 + 0.06 + (w - 0.12) * u, -d / 2 + 0.07 + (d - 0.14) * v, q + 0.38 + 0.07 * (math.sin(PI * min(max(u, 0.03), 0.97)) * math.sin(PI * min(max(v, 0.05), 0.95))) ** 0.4) for u in (0, 0.1, 0.5, 0.9, 1)] for v in (0, 0.15, 0.5, 0.85, 1)], LINEN, (0, 0, 1))
        m.grid([[(-w / 2 + 0.08 + 0.36 * u, -d / 2 + 0.15 + (d - 0.3) * v, q + 0.44 + 0.09 * (math.sin(PI * min(max(u, 0.05), 0.95)) * math.sin(PI * min(max(v, 0.05), 0.95))) ** 0.5) for u in (0, 0.25, 0.5, 0.75, 1)] for v in (0, 0.2, 0.5, 0.8, 1)], STRAW if k % 3 == 0 else LINEN, (0, 0, 1))
        a = (-0.25, 0.35, 0.0)[k % 3]; m.grid([[(a + (w / 2 - 0.03 - a) * u, (d / 2 + 0.03) * v, q + 0.47 + 0.02 * math.sin(u * 9 + k) * math.cos(v * 5) - (0.2 if abs(v) > 0.99 else 0)) for u in (0, 0.15, 0.3, 0.5, 0.7, 0.85, 1)] for v in (-1, -0.98, -0.5, 0, 0.5, 0.98, 1)], WOOL[k % 3], (0, 0, 1)); m.box((w / 2 - 0.05, -d / 2, q + 0.28), (w / 2 - 0.02, d / 2, q + 0.46), WOOL[k % 3])
    return draw


def hospital(h, site, F, G):
    kit, b, s = h.kit, h.inside, h.street; g = site.natural; own = lambda name, x, y, w, d, z, hh, face, fill, st=0, **k: put(kit, f"occ.{name}", x, y, w, d, z, hh, st, face, fill, set_=SET, **{"build": "woodPost", **k})
    N, S, E, W = (1, 0), (-1, 0), (0, -1), (0, 1)
    for i, (x, o) in enumerate(((0.2, -1), (2.7, -1), (4.0, -1), (5.3, -1), (2.7, 1), (4.0, 1), (5.3, 1))): own(f"cot{i}", x, 3.3 * o, 1.95, 0.85, F, 0.5, N if o < 0 else S, cot(i))  # heads to the walls
    def screen(m, w, d, hh):
        for i, (u0, v0, u1, v1) in enumerate(((-w / 2, -0.1, -w / 6, 0.1), (-w / 6, 0.1, w / 6, -0.1), (w / 6, -0.1, w / 2, 0.1))): [m.beam((u, v, -hh / 2), (u, v, hh / 2), 0.035, 0.035, WOOD) for u, v in ((u0, v0), (u1, v1))]; [m.quad((u0, v0, -hh / 2 + 0.15), (u1, v1, -hh / 2 + 0.15), (u1, v1, hh / 2 - 0.06), (u0, v0, hh / 2 - 0.06), LINEN, (0, o, 0)) for o in (1, -1)]; [m.beam((u0, v0, z), (u1, v1, z), 0.03, 0.03, WOOD) for z in (-hh / 2 + 0.14, hh / 2 - 0.05)]
    own("screen0", 3.35, -3.3, 1.6, 0.25, F, 1.7, N, screen); own("screen1", 4.65, 3.3, 1.6, 0.25, F, 1.7, N, screen)
    def crate(m, w, d, hh): m.box((-w / 2, -d / 2, -hh / 2), (w / 2, d / 2, hh / 2), "planks#7d5b3b@0.45", "z-"); [m.box((-w / 2 - 0.005, -d / 2 - 0.005, -hh / 2 + 0.05 + i * hh / 3), (w / 2 + 0.005, -d / 2, -hh / 2 + 0.03 + (i + 1) * hh / 3), "planks#8a6844@0.45", "y+") for i in range(3)]; m.lathe([(0.08, 0), (0.13, 0.05), (0.13, 0.055), (0, 0.02)], (-0.08, 0, hh / 2), "paint#b9b2a0@0.3", 14); m.lathe([(0.035, 0), (0.035, 0.12), (0.015, 0.16), (0.015, 0.2), (0, 0.2)], (0.13, 0.08, hh / 2), GREEN, 9); m.tube((0.05, -0.12, hh / 2 + 0.025), (0.17, -0.12, hh / 2 + 0.025), 0.028, LINEN, 9)
    [own(f"crate{i}", x, y, 0.5, 0.42, F, 0.5, fc, crate) for i, (x, y, fc) in enumerate(((3.35, -2.05, W), (-0.75, -4.4, W), (4.65, 2.05, E)))]
    def line(m, w, d, hh):  # bandages hung to dry
        m.tube((-w / 2, 0, hh / 2 - 0.02), (w / 2, 0, hh / 2 - 0.02), 0.008, "canvas#8a7448@0.5", 4); r = rnd(int(w * 10)); u = -w / 2 + 0.25
        while u < w / 2 - 0.3: wd = 0.07 + 0.32 * (next(r) > 0.7); l = 0.35 + (hh - 0.45) * next(r); [m.grid([[(u + wd * i / 2, 0.02 * math.sin(j * 1.7 + u * 5) * t, hh / 2 - 0.02 - l * t) for i in range(3)] for j, t in enumerate((0, 0.3, 0.6, 1))], LINEN, (0, o, 0)) for o in (1, -1)]; u += wd + 0.08 + 0.2 * next(r)
    for i, y in enumerate((-1.45, 1.95)): own(f"line{i}", 4.45, y, 10.0, 0.06, F + 2.35, 1.0, W, line, 1, kind="rail", build="railing", supports="arch.2")
    # The surgeon's table on the stage, under a lantern on a stand.
    def table(m, w, d, hh): m.box((-w / 2, -d / 2, hh / 2 - 0.06), (w / 2, d / 2, hh / 2), "planks#8d6540@0.5"); [m.beam((u, o * (d / 2 - 0.06), -hh / 2), (u, -o * (d / 2 - 0.12), hh / 2 - 0.06), 0.07, 0.07, WOOD) for u in (-w / 2 + 0.25, w / 2 - 0.25) for o in (-1, 1)]; m.grid([[(-w / 2 + 0.15 + (w - 0.3) * u, (d / 2 + 0.01) * v, hh / 2 + 0.012 - (0.32 + 0.03 * math.sin(u * 13) if abs(v) > 0.99 else 0)) for u in [i / 10 for i in range(11)]] for v in (-1, -0.98, 0, 0.98, 1)], LINEN, (0, 0, 1)); [m.beam((u, -0.6 * d, hh / 2 - 0.12), (u, 0.6 * d, hh / 2 - 0.12), 0.07, 0.012, "canvas#5a3a24@0.4") for u in (-0.4, 0.45)]
    own("surgeon", 11.0, -2.5, 1.9, 0.75, G, 0.88, N, table)
    def tools(m, w, d, hh): m.box((-w / 2, -d / 2, hh / 2 - 0.04), (w / 2, d / 2, hh / 2), WOOD); [m.box((u - 0.025, v - 0.025, -hh / 2), (u + 0.025, v + 0.025, hh / 2 - 0.04), WOOD, "z- z+") for u in (-w / 2 + 0.05, w / 2 - 0.05) for v in (-d / 2 + 0.05, d / 2 - 0.05)]; m.box((-w / 2 + 0.05, -d / 2 + 0.05, hh / 2), (0.12, d / 2 - 0.05, hh / 2 + 0.008), LINEN); [(m.beam((-w / 2 + 0.12 + i * 0.075, -0.1, hh / 2 + 0.014), (-w / 2 + 0.12 + i * 0.075, 0.04, hh / 2 + 0.014), 0.012 + 0.01 * (i % 2), 0.004, STEEL), m.beam((-w / 2 + 0.12 + i * 0.075, 0.04, hh / 2 + 0.016), (-w / 2 + 0.12 + i * 0.075, 0.12, hh / 2 + 0.016), 0.016, 0.014, WOOD)) for i in range(5)]; m.lathe([(0.1, 0), (0.16, 0.07), (0.16, 0.075), (0, 0.02)], (0.28, 0.0, hh / 2), BRASS, 16)
    own("tools", 11.95, -3.35, 0.95, 0.45, G, 0.85, S, tools); own("bucket", 10.2, -3.3, 0.36, 0.36, G, 0.45, S, lambda m, w, d, hh: (pl.bucket(m, 0, 0, -hh / 2, STEEL, 0.17), m.lathe([(0.15, -hh / 2 + 0.24), (0, -hh / 2 + 0.25)], (0, 0, 0), LINEN, 12)))
    def lantern(m, w, d, hh): m.tube((0, 0, -hh / 2), (0, 0, hh / 2), 0.022, WOOD, 6); [m.beam((0.25 * math.cos(a), 0.25 * math.sin(a), -hh / 2), (0, 0, -hh / 2 + 0.4), 0.03, 0.03, WOOD) for a in (0.3, 2.4, 4.5)]; m.beam((0, 0, hh / 2 - 0.05), (0.35, 0, hh / 2 - 0.05), 0.03, 0.03, WOOD); q = hh / 2 - 0.42; m.box((0.25, -0.07, q), (0.39, 0.07, q + 0.02), IRON); m.box((0.25, -0.07, q + 0.22), (0.39, 0.07, q + 0.25), IRON); m.lathe([(0, 0), (0.03, 0.06), (0, 0.16)], (0.32, 0, q + 0.02), "paint#ffc765@0!2", 7); [m.box((0.32 + u - 0.006, v - 0.006, q), (0.32 + u + 0.006, v + 0.006, q + 0.22), IRON) for u in (-0.06, 0.06) for v in (-0.06, 0.06)]
    for i, (x, y, z, cd) in enumerate(((10.3, -2.35, G, 900), (4.65, -2.1, F, 700), (3.35, 2.1, F, 700))): own(f"lamp{i}", x, y, 0.4, 0.4, z, 1.9, E, lantern); kit.light((x, y - 0.3 if y > 0 else y + 0.35, z + 1.55), "#ffb45e", cd, 8, SET)
    # Kitchen: linen boils in the big pot, herbs hang from the hatch.
    own("herbs", -11.6, -4.72, 1.9, 0.08, F + 1.35, 0.68, W, lambda m, w, d, hh: (m.tube((-w / 2, 0, hh / 2 - 0.02), (w / 2, 0, hh / 2 - 0.02), 0.01, WOOD, 5), [m.lathe([(0, -0.34), (0.07, -0.3), (0.08, -0.18), (0.02, -0.05), (0.015, 0), (0, 0)], (-w / 2 + 0.15 + i * 0.2, 0, hh / 2 - 0.02), ("canvas#5f6f3f@0.4", "canvas#8a7a4a@0.4", "canvas#6a5a6f@0.4")[i % 3], 8) for i in range(9)]), 0, kind="rail", build="railing", supports="hatch.top")
    # Foyer and porch: stretchers, water, benches, a fire with a kettle.
    def stretchers(m, w, d, hh): [(m.beam((u, -0.1 + i * 0.07, -hh / 2), (u, 0.05 + i * 0.05, hh / 2), 0.045, 0.045, WOOD), m.quad((-w / 2 + 0.05, -0.085 + i * 0.07, -hh / 2 + 0.25), (w / 2 - 0.05, -0.085 + i * 0.07, -hh / 2 + 0.25), (w / 2 - 0.05, 0.035 + i * 0.05, hh / 2 - 0.25), (-w / 2 + 0.05, 0.035 + i * 0.05, hh / 2 - 0.25), LINEN if i else WOOL[2], (0, -1, 0))) for i in range(2) for u in (-w / 2 + 0.05, w / 2 - 0.05)]
    own("stretchers", 4.45, 6.1, 0.7, 0.35, F, 2.1, S, stretchers); own("water", -4.35, 10.45, 0.7, 0.7, F, 1.0, N, barrel); own("water2", 3.55, 12.9, 0.7, 0.7, F - 0.015, 1.0, W, barrel, outside=True)
    own("wait", -3.3, 12.75, 2.0, 0.4, F - 0.015, 0.45, W, lambda m, w, d, hh: (m.box((-w / 2, -d / 2, hh / 2 - 0.06), (w / 2, d / 2, hh / 2), "planks#7d5b3b@0.45"), [m.box((u - 0.04, -d / 2 + 0.03, -hh / 2), (u + 0.04, d / 2 - 0.03, hh / 2 - 0.06), WOOD, "z- z+") for u in (-w / 2 + 0.2, w / 2 - 0.2)], m.grid([[(0.2 + 0.7 * u, (d / 2 + 0.01) * v, hh / 2 + 0.03 - (0.2 if abs(v) > 0.99 else 0)) for u in (0, 0.3, 0.7, 1)] for v in (-1, -0.98, 0, 0.98, 1)], WOOL[0], (0, 0, 1))), outside=True)
    def fire(m, w, d, hh): m.lathe([(0.24, -hh / 2 + 0.05), (0.4, -hh / 2 + 0.25), (0.42, -hh / 2 + 0.3), (0.36, -hh / 2 + 0.3), (0, -hh / 2 + 0.16)], (0, 0, 0), IRON, 14); embers(m, 0.6, 0.6, -hh / 2 + 0.2, 8, 24); [m.beam((0.55 * math.cos(a), 0.55 * math.sin(a), -hh / 2), (0, 0, hh / 2), 0.03, 0.03, IRON) for a in (0.5, 2.6, 4.7)]; m.tube((0, 0, hh / 2), (0, 0, 0.32), 0.008, IRON, 4); m.lathe([(0, -0.2), (0.16, -0.17), (0.2, -0.02), (0.17, 0.14), (0.18, 0.16), (0.15, 0.16), (0, 0.1)], (0, 0, 0.1), BLACK, 14); [m.lathe([(0, 0), (0.06, 0.08), (0, 0.32)], (0.12 * math.cos(a), 0.12 * math.sin(a), -hh / 2 + 0.24), "paint#ff8a2a@0!1.6", 7) for a in (0.9, 3.0, 5.1)]
    zf = g(2.6, 16.2); own("fire", 2.6, 16.2, 1.1, 1.1, zf, 1.5, W, fire, build="metalSheet", outside=True); kit.light((2.6, 16.2, zf + 1.0), "#ff8a3c", 2600, 13, SET)
    hang(kit, "occ.banner0", (-3.35, 13.55, 3.45), 1.5, 2.3, 0.0, "porch.beam", 1, seed=5); hang(kit, "occ.banner1", (3.2, 13.55, 3.45), 1.5, 2.3, 0.0, "porch.beam", 1, seed=6)
    # Over the entry a sheet with a green hand: come here if you are hurt.
    def cloth(m, w, d, hh): [m.grid([[(-w / 2 + w * i / 8, 0.003 * o - 0.03 * math.sin(i * 1.1 + j), hh / 2 - hh * j / 4 - 0.03 * (j == 4) * (i % 2)) for i in range(9)] for j in range(5)], LINEN, (0, o, 0)) for o in (-1, 1)]; HAND = "canvas#3f6a4a@0.3"; m.tube((-0.05, -0.075, -0.12), (-0.05, -0.065, -0.12), 0.15, HAND, 14); [m.beam((-0.05 + 0.1 * math.cos(a), -0.07, -0.12 + 0.1 * math.sin(a)), (-0.05 + l * math.cos(a), -0.07, -0.12 + l * math.sin(a)), 0.055, 0.008, HAND, up=(0, 1, 0)) for a, l in ((0.35, 0.3), (1.05, 0.38), (1.4, 0.42), (1.75, 0.4), (2.15, 0.34))]
    own("hand", -0.07, 13.45, 2.3, 0.08, 2.42, 1.0, W, cloth, 1, kind="rail", build="railing", supports="porch.beam", outside=True)
    sandbags(s, -5.0, 17.6, g(-5.0, 17.6), 0.15, 3.0); sandbags(s, 4.8, 18.0, g(4.8, 18.0), -0.2, 2.8); standard(kit, s, (-1.9, 16.4, g(-1.9, 16.4)), 4.2, SET, ground=True); sandbags(s, -16.4, 10.4, g(-16.4, 10.4), PI / 2 + 0.2, 2.6)


def barrel(m, w, d, hh): r, z = 0.32, -hh / 2; m.lathe([(r * 0.84, 0), (r, hh * 0.45), (r * 0.86, hh * 0.92), (r * 0.8, hh * 0.92), (r * 0.8, hh * 0.84), (0, hh * 0.84)], (0, 0, z), "planks#7d5a36@0.45", 16); [m.lathe([(r * k + 0.008, hh * q), (r * k2 + 0.008, hh * q + 0.05)], (0, 0, z), IRON, 16) for q, k, k2 in ((0.05, 0.86, 0.9), (0.28, 0.97, 0.99), (0.6, 0.98, 0.95), (0.84, 0.88, 0.86))]; m.lathe([(r * 0.79, 0), (0, 0.001)], (0, 0, z + hh * 0.86), "paint#4d6266@0.05", 16)
