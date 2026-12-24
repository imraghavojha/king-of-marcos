"""What stands in and on the Centennial Chiller: machines, pipes, towers, the yard, and the cold store the army makes of it."""
import math

import plant as pl
from heraldry import hang, sandbags, standard
from modern import carton, desk
from plant import BLACK, BRASS, GREEN, GREY, IRON, PAPER, RED, RUST, STEEL, WHITE, WOOD, YELLOW, put
from shell import rnd
from shops import embers, papers, shield, spears, sword

PI = math.pi; F, L, C, D, T = -0.5, 1.1, 2.4, 4.9, 9.2
FOAM, COLD, WARM, BODY = "canvas#2b2d2e@0.35", "paint#41607a@0.3", "paint#7a8f6a@0.3", "paint#8c9a9e@0.3"
CASING, FILL = "corrugated#b9b6a6@0.35", "paint#23292b@0.6"; N, S, E, W = (0, 1), (0, -1), (1, 0), (-1, 0)


def chiller(number, leak=False):
    """Two long barrels, one over the other, with the compressor on top. Its ends are the water boxes; the front is -y, the length runs along x."""
    def draw(m, w, d, hh):
        q = -hh / 2; [m.box((u - 0.09, -d / 2 + 0.08, q), (u + 0.09, d / 2 - 0.08, q + 0.75), BODY, "z-") for u in (-w * 0.32, w * 0.32)]
        for y, z, r, tone in ((-0.27, q + 0.52, 0.33, FOAM), (0.29, q + 0.62, 0.3, BODY)):
            m.tube((-w / 2 + 0.22, y, z), (w / 2 - 0.22, y, z), r, tone, 20)
            for e in (-1, 1): x = e * (w / 2 - 0.22); m.tube((x, y, z), (x + e * 0.05, y, z), r + 0.06, IRON, 20); m.tube((x + e * 0.05, y, z), (x + e * 0.22, y, z), r - 0.02, COLD if y < 0 else WARM, 18); [m.tube((x + e * 0.05, y + (r + 0.03) * math.cos(a), z + (r + 0.03) * math.sin(a)), (x + e * 0.08, y + (r + 0.03) * math.cos(a), z + (r + 0.03) * math.sin(a)), 0.014, STEEL, 6) for a in [i * PI / 6 for i in range(12)]]
        z = q + 1.32; m.tube((-0.85, 0, z), (0.05, 0, z), 0.3, BODY, 20); [m.tube((-0.75 + i * 0.09, 0, z), (-0.72 + i * 0.09, 0, z), 0.325, BODY, 20) for i in range(8)]; m.tube((0.05, 0, z), (0.4, 0, z), 0.24, IRON, 16); m.lathe([(0.16, 0), (0.42, 0.04), (0.44, 0.2), (0.3, 0.3), (0, 0.32)], (0.72, 0, z - 0.14), BODY, 20)
        pl.pipe(m, [(0.72, 0.0, z + 0.1), (0.72, 0.29, z + 0.1), (0.72, 0.29, q + 0.85)], 0.11, BODY, 12); pl.pipe(m, [(1.2, -0.27, q + 0.8), (1.2, -0.27, z), (0.95, 0, z)], 0.13, FOAM, 12); [m.box((u - 0.12, -0.2, q + 0.85), (u + 0.12, 0.2, z - 0.28), BODY) for u in (-0.6, -0.1)]
        m.box((-w / 2 + 0.3, -d / 2 - 0.02, q + 0.95), (-w / 2 + 0.95, -d / 2 + 0.2, q + 1.75), "paint#c9c6b8@0.25"); m.box((-w / 2 + 0.38, -d / 2 - 0.03, q + 1.4), (-w / 2 + 0.7, -d / 2 - 0.02, q + 1.66), "paint#8fc6d8@0!0.6" if not leak else "paint#c0432c@0!0.7", "y+"); [m.box((-w / 2 + 0.76, -d / 2 - 0.035, q + 1.42 + i * 0.09), (-w / 2 + 0.82, -d / 2 - 0.02, q + 1.47 + i * 0.09), c, "y+") for i, c in enumerate((RED, YELLOW, "paint#5bd08a@0!0.6"))]; m.beam((-w / 2 + 0.6, -d / 2 + 0.1, q + 0.5), (-w / 2 + 0.6, -d / 2 + 0.1, q + 0.95), 0.06, 0.06, GREY, up=(1, 0, 0))
        pl.gauge(m, (0.2, -d / 2 - 0.0, q + 1.0), (0, -1, 0), 0.07, 0.4); pl.gauge(m, (0.42, -d / 2 - 0.0, q + 1.0), (0, -1, 0), 0.07, 1.6); m.text(f"CH {number}", (-0.4, -0.61, q + 0.42), 0.16, WHITE, 0.003, fit=0.6)
        m.box((-w / 2 + 0.3, -d / 2 + 0.02, q), (w / 2 - 0.3, d / 2 - 0.02, q + 0.1), "concrete#9d978a@0.5", "z-")
    return draw


def label(m, a, axis, words, tone, r):
    """A coloured band with an arrow on a pipe that runs level."""
    ux, uy = axis; m.tube((a[0] - ux * 0.22, a[1] - uy * 0.22, a[2]), (a[0] + ux * 0.22, a[1] + uy * 0.22, a[2]), r + 0.004, tone, 14, caps=False)


def hall(h, b):
    kit = h.kit; m = b.on(-1, 0, F); X = [(-2.65, 1), (0.0, 2)]
    for x, n in X:
        put(kit, f"chiller{n}", x, -0.75, 3.1, 1.25, F, 1.95, 0, E if n == 1 else W, chiller(n, n == 2), build="metalSheet"); m.box((x - 0.8, -2.55, F), (x + 0.8, 1.05, F + 0.012), "paint#6f7a72@0.45", "z-"); [m.box((x + o - 0.05, -2.7, F), (x + o + 0.05, 1.2, F + 0.006), YELLOW, "z-") for o in (-0.93, 0.93)]
    for i, x in enumerate((-3.1, -1.35)): put(kit, f"pump{i}", x, 2.35, 1.5, 0.75, F, 1.15, 0, S, lambda m, w, d, hh, i=i: pl.pump(m, w, d, hh, (COLD, WARM)[i]), build="metalSheet")
    # Four mains under the deck, risers to the towers, drops to the machines and the pumps. Blue is cold, green goes to the towers.
    up = b.above(-1, 0, F); hi = 4.18
    for y, tone, r in ((1.55, COLD, 0.15), (1.95, COLD, 0.15), (2.4, WARM, 0.17), (2.86, WARM, 0.17)):
        up.tube((-4.75, y, hi), (2.35, y, hi), r, tone, 14); [up.tube((x - 0.025, y, hi), (x + 0.025, y, hi), r + 0.05, IRON, 16) for x in (-3.9, -1.7, 0.6)]; [up.tube((x, y, hi + r), (x, y, 4.6), 0.012, IRON, 5, caps=False) for x in (-4.2, -2.1, 0.0, 2.0)]; label(up, (-0.6, y, hi), (1, 0), "", "paint#e4dfcf@0.15", r)
    for x, n in X:
        s_ = 0.27 if n == 1 else -0.27
        for o, tone, y1 in ((s_, COLD, 1.55), (-s_, WARM, 2.4)): r = 0.1; pl.pipe(up, [(x + o, 0.78, 0.1 if tone == COLD else 0.18), (x + o, 1.3, 0.1 if tone == COLD else 0.18), (x + o, 1.3, 3.75), (x + o, y1, 3.75), (x + o, y1, hi)], r, tone, 12); pl.valve(up, (x + o, 1.3, 1.35), r, (0, 1, 0), RED); up.tube((x + o, 1.3, 1.85), (x + o, 1.3, 1.95), r + 0.05, IRON, 14)
        pl.pipe(up, [(x + s_, -2.28, 0.1), (x + s_, -2.8, 0.1), (x + s_, -2.8, 3.62), (x + s_, -3.4, 3.62)], 0.1, COLD, 12); pl.pipe(up, [(x - s_, -2.28, 0.18), (x - s_, -2.8, 0.18), (x - s_, -2.8, 3.3), (x - s_, -3.4, 3.3)], 0.1, WARM, 12); pl.gauge(up, (x + s_, -2.68, 1.3), (0, 1, 0), 0.07, 0.9)
    for x, y1, tone in ((-2.72, 1.95, COLD), (-0.97, 2.86, WARM)): pl.pipe(up, [(x, 2.35, 0.45), (x, 2.35, 1.9), (x, y1, 1.9), (x, y1, hi)], 0.1, tone, 12); pl.valve(up, (x, 2.35, 1.35), 0.1, (0, 1, 0), "paint#41607a@0.3")
    for x, tone, y in ((-4.55, WARM, 2.86), (2.3, WARM, 2.4), (-4.2, COLD, 1.95), (2.0, COLD, 1.55)): up.tube((x, y, hi), (x, y, 4.6), 0.13, tone, 12); up.tube((x, y, 4.54), (x, y, 4.6), 0.2, IRON, 14)
    # Switchgear under the catwalk, a desk with the log, drums with chemicals under the corner of it.
    def gear(m, w, d, hh):
        n = 4; [m.box((-w / 2 + w * i / n + 0.004, -d / 2, -hh / 2), (-w / 2 + w * (i + 1) / n - 0.004, d / 2, hh / 2), "paint#7f8a86@0.3", "z-") for i in range(n)]
        for i in range(n): x = -w / 2 + w * (i + 0.5) / n; m.box((x - w / n / 2 + 0.04, -d / 2 - 0.012, -hh / 2 + 0.12), (x + w / n / 2 - 0.04, -d / 2, hh / 2 - 0.1), "paint#8b9692@0.3", "y+"); m.box((x + w / n / 2 - 0.1, -d / 2 - 0.04, -0.05), (x + w / n / 2 - 0.07, -d / 2 - 0.012, 0.12), BLACK); m.box((x - 0.12, -d / 2 - 0.016, hh / 2 - 0.42), (x + 0.08, -d / 2 - 0.012, hh / 2 - 0.24), "paint#1f2a26@0.1", "y+"); [m.tube((x - 0.1 + k * 0.08, -d / 2 - 0.03, hh / 2 - 0.55), (x - 0.1 + k * 0.08, -d / 2 - 0.01, hh / 2 - 0.55), 0.018, c, 8) for k, c in enumerate((RED, "paint#5bd08a@0!0.7", YELLOW))]; m.face([(x - 0.09, -d / 2 - 0.014, 0.25), (x + 0.09, -d / 2 - 0.014, 0.25), (x, -d / 2 - 0.014, 0.41)], YELLOW, (0, -1, 0))
    put(kit, "switchgear", 2.28, -2.05, 2.2, 0.42, F, 2.0, 0, W, gear, build="metalSheet"); [pl.pipe(b.on(2, -2, F), [(2.3, -2.8 + i * 0.12, 1.5), (2.3, -2.8 + i * 0.12, 2.2 + 0.03 * i)], 0.02, STEEL, 6) for i in range(5)]
    def logdesk(m, w, d, hh): m.face([(-w / 2, -d / 2, hh / 2 - 0.12), (w / 2, -d / 2, hh / 2 - 0.12), (w / 2, d / 2, hh / 2), (-w / 2, d / 2, hh / 2)], "paint#7f8a86@0.4", (0, -0.12, d)); m.box((-w / 2, -d / 2, -hh / 2), (w / 2, d / 2, hh / 2 - 0.13), "paint#6b7572@0.4", "z-"); m.face([(-0.17, -d / 2 + 0.08, hh / 2 - 0.09), (0.17, -d / 2 + 0.08, hh / 2 - 0.09), (0.17, d / 2 - 0.08, hh / 2 - 0.02), (-0.17, d / 2 - 0.08, hh / 2 - 0.02)], PAPER, (0, -0.12, d)); [m.beam((-0.13, -d / 2 + 0.12 + i * 0.04, hh / 2 - 0.079 + i * 0.0094), (0.12, -d / 2 + 0.12 + i * 0.04, hh / 2 - 0.079 + i * 0.0094), 0.008, 0.002, BLACK, caps=False) for i in range(5)]
    put(kit, "log", 2.3, 1.75, 0.6, 0.42, F, 1.15, 0, W, logdesk, build="metalSheet"); b.poster(2.52, 1.75, F, W, ("DANGER", "LOUD"), ("WEAR EAR PROTECTION", "MACHINES START", "WITHOUT WARNING"), 0.6, 0.8, low=1.3)
    m = b.on(2.2, 2.5, F); [pl.hoop(m, (2.5, 2.55 + i * 0.24, 0.95), (1, 0, 0), 0.075, 0.012, (YELLOW, RED, YELLOW)[i], 12) or [m.lathe([(0.045, -0.03), (0.05, 0.0), (0.03, 0.03), (0, 0.03)], (2.48, 2.55 + i * 0.24 + o * 0.075, 0.88), BLACK, 8) for o in (-1, 1)] for i in range(3)]; pl.extinguisher(b, 2.52, 3.35, F, W)
    def tray(m, w, d, hh): m.box((-w / 2, -d / 2, -hh / 2), (w / 2, d / 2, -hh / 2 + 0.16), YELLOW, "z-"); [pl.drum(m, -w / 2 + 0.36 + i * 0.68, 0.0, -hh / 2 + 0.16, ("paint#41607a@0.35", "paint#41607a@0.35", WHITE)[i], 0.29, 0.88) for i in range(int(w / 0.68))]; [m.box((-w / 2 + 0.3 + i * 0.68, -0.12, -hh / 2 + 1.05), (-w / 2 + 0.48 + i * 0.68, 0.08, -hh / 2 + 1.3), ("paint#c06a3a@0.3", GREY)[i % 2]) for i in range(2)]
    put(kit, "chemicals", -2.55, 3.78, 2.1, 0.68, F, 1.3, 0, S, tray, build="metalSheet"); m = b.on(-2.5, 3.6, F); pl.pipe(m, [(-3.1, 3.78, 0.75), (-3.1, 4.05, 1.2), (-2.72, 4.05, 1.7), (-2.72, 2.35, 1.75)], 0.014, "paint#d8d5c8@0.1", 6)
    [m.box((x0, y0, F), (x1, y1, F + 0.007), "paint#30363a@0.7", "z-") for x0, y0, x1, y1 in ((-1.5, -3.1, -1.15, 3.0),)]; [m.box((-1.5, -3.05 + i * 0.12, F + 0.007), (-1.15, -3.0 + i * 0.12, F + 0.012), IRON, "z-") for i in range(50)]
    for x, y, rx, ry in ((-0.95, -1.9, 0.5, 0.3), (0.95, 1.6, 0.35, 0.5), (-1.3, 2.9, 0.4, 0.25)): m.face([(x + rx * math.cos(a) * (1 + 0.2 * math.sin(3 * a)), y + ry * math.sin(a) * (1 + 0.15 * math.cos(2 * a)), F + 0.009) for a in [i * PI / 9 for i in range(18)]], "steel#4b5658@0.1", (0, 0, 1))
    pl.lean(m, (-4.8, -1.2, F), (-4.95, -1.25, 1.0), "broom"); pl.bucket(m, -4.6, -1.5, F); [pl.bottle(m, -4.75, -2.3 - i * 0.28, F, ("paint#7a8f6a@0.3", "paint#7a8f6a@0.3", "paint#c9a227@0.3")[i], 1.25) for i in range(3)]; m.box((-4.95, -3.05, 0.35), (-4.9, -2.1, 0.4), IRON); pl.tools(b, -4.98, -1.6, F, E, 1.0, 0.8, 1.1, 7)
    [pl.pendant(b, x, y, 4.6, 0.55, "main", 1100, 8) for x, y in ((-1.32, -1.9), (1.2, -0.3), (-3.0, 0.4), (0.9, 3.4))]; pl.pendant(b, 3.6, -4.2, 7.2, 2.4, "main", 900, 8); pl.pendant(b, 3.3, 1.2, 7.2, 1.0, "main", 900, 8)
    # The stair bay: hose reel, notices, spare filters.
    m = b.on(3.4, 2, F); pl.hoop(m, (4.83, 2.3, 0.75), (1, 0, 0), 0.26, 0.05, RED, 18); pl.hoop(m, (4.8, 2.3, 0.75), (1, 0, 0), 0.17, 0.05, RED, 16); m.box((4.86, 2.2, 0.65), (4.92, 2.4, 0.85), IRON); b.poster(4.89, -4.35, L, W, ("CHILLER",), ("MACHINES  DOWN", "TOWERS  UP", "STAFF ONLY")); b.poster(2.78, 1.6, F, E, ("STOP",), ("LOCK THE SWITCH", "BEFORE YOU OPEN", "ANYTHING"), 0.5, 0.7)
    [m.box((2.82, 1.5 + i * 0.09, F), (3.32, 1.55 + i * 0.09, F + 0.6), (WHITE, "paint#b8b2a0@0.3")[i % 2], "z-") for i in range(5)]


def deck(h, slats):
    """The towers: casings with louvres at the foot, fans on top. The west one is open for repair, and you can walk in under its fan."""
    kit, b = h.kit, h.inside; y0, y1, top = -2.3, 1.9, 8.1; hw, hd = 1.3, 2.1
    def side(m, w, d, hh, hole=None):
        q = -hh / 2; runs = [(-w / 2, w / 2)] if not hole else [(-w / 2, hole[0]), (hole[1], w / 2)]
        for u, v in runs: m.box((u, -d / 2, q), (v, d / 2, q + 0.3), "paint#5f6c6d@0.4", "z-"); m.box((u, d / 2 - 0.03, q + 0.3), (v, d / 2, hh / 2), FILL, "x- x+"); [m.quad((a, d / 2 - 0.03, q + 0.3), (a, d / 2, q + 0.3), (a, d / 2, hh / 2), (a, d / 2 - 0.03, hh / 2), CASING, (o, 0, 0)) for a, o in ((u, -1), (v, 1))]; slats(m, u + 0.05, v - 0.05, q + 0.32, q + 1.75, -0.02, 0.13, 0.1, "paint#9fa59c@0.35", False); m.box((u, -d / 2, q + 1.8), (v, d / 2 - 0.03, hh / 2), CASING); [m.box((a, -d / 2 - 0.015, q + 0.3), (a + 0.05, d / 2, q + 1.8), STEEL) for a in (u, v - 0.05)]
        if hole: m.box((hole[0], -d / 2, q + 2.05), (hole[1], d / 2, q + 2.1), IRON)
        for zz in (1.8, hh - 0.08): m.box((-w / 2 - 0.02, -d / 2 - 0.04, q + zz), (w / 2 + 0.02, -d / 2, q + zz + 0.07), STEEL)
    def fan(m, x, y, z, turn):
        m.lathe([(1.22, 0), (1.12, 0.12), (1.1, 0.35), (1.17, 0.62)], (x, y, z), "paint#c9c7ba@0.3", 28); m.lathe([(1.17, 0.62), (1.14, 0.62), (1.07, 0.35), (1.09, 0.12), (1.19, 0.0)], (x, y, z), "paint#8d8f86@0.4", 28); m.lathe([(0.0, 0.26), (0.17, 0.26), (0.2, 0.36), (0.17, 0.46), (0, 0.48)], (x, y, z), IRON, 14); [m.beam((x + o * 1.12, y, z + 0.16), (x + o * 0.1, y, z + 0.16), 0.09, 0.09, IRON) for o in (-1, 1)]
        for i in range(6):
            a = turn + i * PI / 3; c, s = math.cos(a), math.sin(a); q = lambda r, t, zz: (x + r * c - t * s, y + r * s + t * c, z + zz); pts = [q(0.18, -0.08, 0.31), q(1.03, -0.17, 0.33), q(1.03, 0.17, 0.42), q(0.18, 0.08, 0.41)]; [m.face(pts, "paint#d3cfbf@0.3", (0, 0, o)) for o in (1, -1)]
    names = {}
    for n, x in ((1, -2.95), (2, 0.8)):
        for nm, px, py, w, face, hole in (("s", x, y0 + 0.06, 2 * hw, S, None), ("n", x, y1 - 0.06, 2 * hw, N, None), ("w", x - hw + 0.06, (y0 + y1) / 2, 2 * hd - 0.24, W, None), ("e", x + hw - 0.06, (y0 + y1) / 2, 2 * hd - 0.24, E, (0.35, 1.25) if n == 1 else None)):
            if hole:  # three pieces round the open hatch
                parts = [((-hd + 0.12 + hole[0]) / 2, hd - 0.12 + hole[0], 0, 3.2), ((hd - 0.12 + hole[1]) / 2, hd - 0.12 - hole[1], 0, 3.2), ((hole[0] + hole[1]) / 2, hole[1] - hole[0], 2.05, 3.2)]
                for k, (u, wide, z0, z1) in enumerate(parts):
                    draw = (lambda m, w_, d, hh: side(m, w_, d, hh)) if k < 2 else (lambda m, w_, d, hh: (m.box((-w_ / 2, -d / 2, -hh / 2), (w_ / 2, d / 2, hh / 2), CASING), m.box((-w_ / 2, -d / 2 - 0.04, hh / 2 - 0.08), (w_ / 2, -d / 2, hh / 2 - 0.01), STEEL))); p = put(kit, f"tower{n}{nm}{k}", px, (y0 + y1) / 2 + u, wide, 0.12, D + z0, z1 - z0, 3, face, draw, build="metalSheet", kind="wall", outside=True, supports=None if k < 2 else f"tower{n}{nm}0")
                continue
            p = put(kit, f"tower{n}{nm}", px, py, w, 0.12, D, 3.2, 3, face, side, build="metalSheet", kind="wall", outside=True); names[n, nm] = p.name
        e = 0.78; ring = [(x - hw, y0), (x + hw, y0), (x + hw, y1), (x - hw, y1)]; cy = (y0 + y1) / 2
        for k, (a, c, u, v) in enumerate(((x - hw, y0, x + hw, cy - e), (x - hw, cy + e, x + hw, y1), (x - hw, cy - e, x - e, cy + e), (x + e, cy - e, x + hw, cy + e))): kit.slab(f"tower{n}t{k}", a, c, u, v, top, 0.08, "metalSheet", 4, CASING, FILL, kind="roof", inside=False, supports=f"tower{n}w")
        m = kit.panels[-1].mesh((0, 0, 0)); fan(m, x, cy, top, 0.3 * n); m.tube((x - 0.62, cy + 1.55, top + 0.02), (x - 0.62, cy + 1.55, top + 0.5), 0.17, "paint#41607a@0.35", 14); m.text(f"TOWER {n}", (x, y1 + 0.005, D + 2.45), 0.3, "paint#3a4a50@0.3", 0.004, right=(-1, 0, 0), fit=1.8)
        pl.pipe(m, [(x - 0.75, y1 + 0.35, D), (x - 0.75, y1 + 0.35, D + 2.35), (x - 0.75, y1 - 0.05, D + 2.35)], 0.13, WARM, 12); pl.pipe(m, [(x + 0.75, y1 - 0.05, D + 0.3), (x + 0.75, y1 + 0.35, D + 0.3), (x + 0.75, y1 + 0.35, D)], 0.15, COLD, 12); pl.valve(m, (x - 0.75, y1 + 0.35, D + 1.2), 0.13, (0, 1, 0)); [m.tube((x + o, y1 + 0.35, D), (x + o, y1 + 0.35, D + 0.05), 0.25, IRON, 14) for o in (-0.75, 0.75)]
        pl.ladder(m, x, y0, D, top + 0.5, S, 0.42, YELLOW)
    # Inside tower 1: a grating over the basin, the wet fill on both sides, nozzles, and the sky through the fan.
    x, cy = -2.95, -0.2; p = kit.slab("basin", x - 1.18, y0 + 0.12, x + 1.18, y1 - 0.12, D + 0.16, 0.12, "steelDeck", 3, "corrugated#5a6668@0.6", None, inside=False); m = p.mesh((0, 0, 0)); m.box((x + 1.16, 0.08 + cy, D), (x + 1.3, 1.08 + cy, D + 0.16), "paint#5f6c6d@0.4", "z-")
    [m.box((x - 1.17, y0 + 0.2 + i * 0.2, D + 1.85), (x - 0.75, y0 + 0.23 + i * 0.2, D + 2.75), ("paint#5b6f66@0.6", "paint#6f8078@0.6")[i % 2]) for i in range(19)]; [m.box((x + 0.75, y0 + 0.2 + i * 0.2, D + 2.15), (x + 1.17, y0 + 0.23 + i * 0.2, D + 2.75), ("paint#5b6f66@0.6", "paint#6f8078@0.6")[i % 2]) for i in range(19)]; m.tube((x - 0.95, y0 + 0.15, D + 2.88), (x - 0.95, y1 - 0.15, D + 2.88), 0.06, WHITE, 10); m.tube((x + 0.95, y0 + 0.15, D + 2.88), (x + 0.95, y1 - 0.15, D + 2.88), 0.06, WHITE, 10)
    m.face([(x + 0.95 * math.cos(a), cy - 0.3 + 1.3 * math.sin(a) * (1 + 0.12 * math.sin(3 * a)), D + 0.166) for a in [i * PI / 10 for i in range(20)]], "steel#46565a@0.1", (0, 0, 1)); m.box((x + 0.2, y0 + 0.2, D + 0.16), (x + 0.7, y0 + 0.5, D + 0.42), RED); m.tube((x + 0.2, y0 + 0.35, D + 0.52), (x + 0.7, y0 + 0.35, D + 0.52), 0.015, STEEL, 6)
    m2 = kit.panels[-1].mesh((0, 0, 0)); m2.box((-1.52, -2.2, D + 0.0), (-1.47, -1.28, D + 2.0), CASING); m2.box((-1.46, -2.15, D + 1.0), (-1.44, -1.95, D + 1.05), IRON)
    # Louvres round the deck. In the north one a panel is out, under the hoist.
    def screen(name, x, y, w, face, z0=D, z1=T, k=1):
        def draw(m, w_, d, hh): slats(m, -w_ / 2 + 0.05, w_ / 2 - 0.05, -hh / 2 + 0.1, hh / 2 - 0.1, 0, 0.2, 0.15); [m.box((u, -d / 2, -hh / 2), (u + 0.07, d / 2 + 0.03, hh / 2), "paint#6f6a5a@0.35", "z-") for u in (-w_ / 2, w_ / 2 - 0.07)]; [m.box((-w_ / 2, -d / 2 - 0.02, v), (w_ / 2, d / 2 + 0.03, v + 0.1), "paint#6f6a5a@0.35") for v in (-hh / 2, hh / 2 - 0.1)]
        return put(kit, name, x, y, w, 0.16, z0, z1 - z0, 2 + k, face, draw, build="metalSheet", kind="wall", outside=True)
    x0, x1, ys, yn = -5.28, 2.65, -3.457, 4.46; g = (x1 - x0) / 3; e = (yn - ys) / 3
    [screen(f"sc.w{i}", x0 + 0.1, ys + e * (i + 0.5), e, W) for i in range(3)]; [screen(f"sc.s{i}", x0 + g * (i + 0.5), ys + 0.1, g, S) for i in range(3)]; [screen(f"sc.n{i}", x0 + g * (i + 0.5), yn - 0.1, g, N) for i in (0, 1)]
    # The hoist opening: an iron beam runs out over the yard.
    xm = x0 + g * 2.5; screen("sc.n2", xm, yn - 0.1, g, N, 7.6, T, 2).props["supports"] = "sc.n1"; p = kit.panel("hoist", "column", "steelColumn", (x1 - 0.08, yn - 0.1, (D + 7.6) / 2), 0, 0, (0.16, 7.6 - D, 0.16), 3); m = p.mesh((0, 0, 0)); m.box((x1 - 0.16, yn - 0.18, D), (x1, yn - 0.02, 7.6), "paint#6f6a5a@0.35"); m.beam((xm, 2.4, 7.5), (xm, 6.0, 7.5), 0.12, 0.2, YELLOW); m.box((xm - 0.12, 5.4, 7.1), (xm + 0.12, 5.75, 7.42), RED); pl.chain(m, (xm, 5.55, 7.1), (xm, 5.55, 3.4)); m.lathe([(0.02, -0.2), (0.09, -0.14), (0.09, -0.04), (0.03, 0.03), (0, 0.03)], (xm, 5.55, 3.4), IRON, 8); m.beam((xm - 1.25, yn - 0.12, D + 1.0), (xm - 0.3, yn - 0.12, D + 1.0), 0.05, 0.05, YELLOW)
    [screen(f"sc.e{i}", x1 - 0.1, y, w, E, 7.5) for i, (y, w) in enumerate(((-1.8, 3.3), (1.5, 3.3)))]; screen("sc.e2", x1 - 0.1, 3.8, 1.3, E, 7.5).props["supports"] = "sc.e1"
    m = b.on(0, 3.4, D); [m.box((-4.9 + i * 0.12, 3.95, D), (-4.82 + i * 0.12, 4.2, D + 1.3), ("paint#5b6f66@0.5", "paint#6f8078@0.5")[i % 2], "z-") for i in range(8)]; pl.bucket(m, -3.6, 4.0, D); m.box((-3.2, 3.8, D), (-2.5, 4.15, D + 0.35), "paint#c06a3a@0.35", "z-")
    kit.light((-0.95, -0.2, 7.9), "#ffe2bd", 900, 8, "main"); kit.light((0.9, 3.4, 7.4), "#ffe2bd", 900, 8, "main"); m = kit.panels[-1].mesh((0, 0, 0)); [m.lathe([(0.0, -0.1), (0.1, -0.08), (0.11, 0.04), (0, 0.06)], q, "paint#fff0cf@0!0.6", 10) for q in ((2.5, 3.3, 7.6),)]


def yard(h, site, f_n, f_nb, f_sb, f_e):
    kit, b, s = h.kit, h.inside, h.street; g = lambda x, y: site.natural(x, y); GUT = "concreteWorn#8d877b@0.65"; Y = F - 0.015; yn, ye = 4.46, 8.4
    site.fit([(-5.0, -3.2, 2.7, 4.44, F - 0.16), (2.6, -3.5, 4.95, 3.8, F - 0.16), (2.8, -5.0, 4.95, -3.5, L - 0.08), (-5.3, 4.5, 5.19, ye, Y - 0.12)], 2.5)
    s.pad(-5.3, yn, 2.646, ye, Y, 1.5, "concreteWorn#8b877c@0.6", GUT); s.pad(2.646, 3.82, 5.19, ye, Y, 1.5, "concreteWorn#8b877c@0.6", GUT)
    gx = 0.65; zr = g(gx, ye + 2.6) + 0.04; s.ramp((gx, ye + 2.6, zr), (gx, ye, Y), 2.8, "concreteWorn#8b877c@0.55", 0.9)
    path = lambda *a: site.path(*a[:6], step=1.1); path("way.w", (-5.28, -3.457), (-5.28, 4.46), 1.2, GUT); path("way.s", (2.69, -3.457), (-5.28, -3.457), 1.2, GUT); path("way.sb", (5.188, -5.15), (2.69, -5.15), 1.8, "concrete#a79f90@0.5", lambda x, y: L + 0.015); path("way.e", (5.188, 3.82), (5.188, -5.15), 1.2, GUT)
    def fence(a, c, posts=True):
        l = math.dist(a, c); n = max(1, math.ceil(l / 3.0))
        for i in range(n):
            p0, p1 = [(a[0] + (c[0] - a[0]) * t, a[1] + (c[1] - a[1]) * t) for t in (i / n, (i + 1) / n)]; w = math.dist(p0, p1); face = ((c[1] - a[1]) / l, -(c[0] - a[0]) / l)
            def draw(m, w_, d, hh):
                for u in (-w_ / 2 + 0.03, w_ / 2 - 0.03): m.tube((u, 0, -hh / 2), (u, 0, hh / 2), 0.03, STEEL, 7)
                for v in (-hh / 2 + 0.08, hh / 2 - 0.05): m.tube((-w_ / 2, 0, v), (w_ / 2, 0, v), 0.02, STEEL, 6, caps=False)
                e = 0.16; k = int((w_ + hh) / e)
                for j in range(1, k):  # chain link: two sets of slanting wires
                    t = j * e
                    for sg in (1, -1): u0, v0 = (-w_ / 2 + t, -hh / 2 + 0.08) if t <= w_ else (w_ / 2, -hh / 2 + 0.08 + t - w_); run = min(u0 + w_ / 2, hh / 2 - 0.05 - v0); m.beam((sg * u0, 0, v0), (sg * (u0 - run), 0, v0 + run), 0.007, 0.007, "steel#9a9c98@0.35", up=(0, 1, 0), caps=False)
            put(kit, s.name("fence"), (p0[0] + p1[0]) / 2, (p0[1] + p1[1]) / 2, w, 0.05, Y, 2.1, 0, face, draw, build="railing", kind="rail", outside=True)
    fence((-5.2, 5.95), (-5.2, ye - 0.08)); fence((-5.2, ye - 0.08), (gx - 1.45, ye - 0.08)); fence((gx + 1.45, ye - 0.08), (5.1, ye - 0.08)); fence((5.1, ye - 0.08), (5.1, 3.9))
    m = kit.panels[-1].mesh((0, 0, 0)); s.pad(-6.3, 4.6, -5.3, 5.9, Y, 0.5, GUT, GUT)
    [s.bollard(x, ye + 0.3, g(x, ye + 0.3)) for x in (gx - 1.75, gx + 1.75)]
    # Transformer, generator with its tank, pallets with salt, a rack of pipe, the meter pit.
    def transformer(m, w, d, hh): q = -hh / 2; m.box((-w / 2 - 0.12, -d / 2 - 0.12, q), (w / 2 + 0.12, d / 2 + 0.12, q + 0.14), "concrete#9d978a@0.5", "z-"); m.box((-w / 2, -d / 2 + 0.2, q + 0.14), (w / 2, d / 2 - 0.2, hh / 2), "paint#54695a@0.35"); [m.box((-w / 2 + 0.08 + i * 0.12, y0, q + 0.35), (-w / 2 + 0.11 + i * 0.12, y0 + 0.18, hh / 2 - 0.2), "paint#54695a@0.4") for i in range(int(w / 0.12) - 1) for y0 in (-d / 2 + 0.02, d / 2 - 0.2)]; m.box((-0.3, -d / 2 + 0.0, 0.2), (0.3, -d / 2 + 0.02, 0.55), YELLOW, "y+"); m.text("DANGER", (0, -d / 2 - 0.001, 0.32), 0.12, BLACK, 0.003, fit=0.55); [m.lathe([(0.03, 0), (0.07, 0.03), (0.035, 0.06), (0.065, 0.1), (0.035, 0.13), (0.055, 0.17), (0.02, 0.2), (0, 0.2)], (u, 0, hh / 2), "paint#7b4a35@0.2", 10) for u in (-0.4, 0, 0.4)]
    put(kit, "transformer", -4.0, 7.25, 1.5, 1.3, Y, 1.55, 0, S, transformer, build="metalSheet", outside=True)
    def generator(m, w, d, hh): q = -hh / 2; m.box((-w / 2, -d / 2, q), (w / 2, d / 2, q + 0.3), BLACK, "z-"); m.box((-w / 2, -d / 2, q + 0.3), (w / 2, d / 2, hh / 2), "paint#c0a13a@0.4"); [m.box((-w / 2 + 0.15 + k * 0.75, -d / 2 - 0.015, q + 0.4), (-w / 2 + 0.8 + k * 0.75, -d / 2, hh / 2 - 0.12), "paint#ae9235@0.4", "y+") for k in range(3)]; [m.box((-w / 2 + 0.22 + i * 0.07, -d / 2 - 0.022, q + 0.6), (-w / 2 + 0.25 + i * 0.07, -d / 2 - 0.01, q + 1.0), BLACK, "y+") for i in range(7)]; m.tube((w / 2 - 0.35, 0, hh / 2), (w / 2 - 0.35, 0, hh / 2 + 0.5), 0.07, RUST, 10); m.tube((w / 2 - 0.35, 0, hh / 2 + 0.5), (w / 2 - 0.15, 0, hh / 2 + 0.6), 0.07, RUST, 10); m.box((-0.2, -d / 2 - 0.025, 0.1), (0.35, -d / 2 - 0.015, 0.4), "paint#2c3032@0.2", "y+")
    put(kit, "generator", 4.2, 6.1, 2.5, 1.05, Y, 1.35, 0, W, generator, build="metalSheet", outside=True)
    def salt(m, w, d, hh):
        q = -hh / 2; [m.box((-w / 2, -d / 2 + i * (d - 0.1) / 4, q + 0.1), (w / 2, -d / 2 + 0.1 + i * (d - 0.1) / 4, q + 0.13), "lumber#a08455@0.5") for i in range(5)]; [m.box((u - 0.05, -d / 2, q), (u + 0.05, d / 2, q + 0.1), "lumber#a08455@0.5") for u in (-w / 2 + 0.05, 0, w / 2 - 0.05)]; r = rnd(4); rows = int((hh - 0.13) / 0.13)
        for k in range(rows):
            for i in range(2):
                for j in range(3 if k < rows - 1 else 2): cx, cy_, z = -w / 4 + i * w / 2 + 0.02 * next(r), -d / 3 + j * d / 3 + 0.02 * next(r), q + 0.13 + k * 0.13; m.grid([[(cx + (w / 2 - 0.02) * (u - 0.5), cy_ + (d / 3 - 0.01) * (v - 0.5), z + 0.13 * (0.35 + 0.65 * (math.sin(PI * min(max(u, 0.04), 0.96)) * math.sin(PI * min(max(v, 0.06), 0.94))) ** 0.35)) for u in (0, 0.12, 0.5, 0.88, 1)] for v in (0, 0.15, 0.5, 0.85, 1)], ("canvas#d9d6cb@0.3", "canvas#c9d2d6@0.3")[(i + j + k) % 2], (0, 0, 1)); m.box((cx - w / 4 + 0.01, cy_ - d / 6 + 0.005, z), (cx + w / 4 - 0.01, cy_ + d / 6 - 0.005, z + 0.05), "canvas#c4c1b5@0.35", "z- z+")
    put(kit, "salt", -2.6, 5.3, 1.2, 1.0, Y, 0.95, 0, S, salt, build="woodPost", outside=True); put(kit, "salt2", -1.75, 7.5, 1.2, 1.0, Y, 0.55, 0, S, salt, build="woodPost", outside=True)
    m = f_n.at(1.0, 0); f_n.at(5.9, 0).text("CENTENNIAL CHILLER", (5.9, 0.005, 3.0), 0.26, "paint#4b3f33@0.2", 0.02, right=(-1, 0, 0), fit=2.9); m = f_nb.at(0.78, 0); m.box((0.62, 0.0, 2.05), (0.94, 0.16, 2.2), IRON); [mm.lathe([(0.0, -0.1), (0.07, -0.08), (0.08, 0.06), (0.05, 0.1), (0, 0.1)], (u, 0.1, z), "paint#fff0cf@0!0.5", 10) for mm, u, z in ((f_nb.at(0.78, 0), 0.78, 2.02), (f_sb.at(1.25, 0), 1.25, 3.75), (f_n.at(3.95, 0), 3.95, 2.9))]
    kit.light((3.4, 4.4, 2.0), "#ffdcae", 700, 7, "walk"); kit.light((3.9, -5.7, 3.7), "#ffdcae", 700, 7, "walk"); kit.light((-1.3, 5.2, 2.9), "#ffdcae", 1200, 9, "walk"); m = f_sb.at(1.25, 0); m.box((0.35, 0, 2.0), (0.62, 0.02, 2.4), YELLOW, "y-"); m.box((1.95, 0, 2.0), (2.3, 0.02, 2.45), WHITE, "y-"); m.text("STAFF", (2.12, 0.021, 2.25), 0.08, RED, 0.002, right=(-1, 0, 0), fit=0.32); m.text("ONLY", (2.12, 0.021, 2.1), 0.08, RED, 0.002, right=(-1, 0, 0), fit=0.32)
    # Two mains leave through the south wall and cross the alley to Centennial Hall.
    p = kit.panel("mains", "roof", "metalSheet", (-1.3, -5.38, 3.75), 0, 0, (1.3, 3.85, 0.5), 1, supports="s.0.0"); m = p.mesh((0, 0, 0))
    for x, tone in ((-1.65, COLD), (-0.95, WARM)): m.tube((x, -7.3, 3.75), (x, -3.2, 3.75), 0.2, tone, 16); [m.tube((x, y - 0.03, 3.75), (x, y + 0.03, 3.75), 0.27, IRON, 18) for y in (-3.5, -5.4, -7.2)]; [m.tube((x, y - 0.18, 3.75), (x, y + 0.18, 3.75), 0.206, "paint#e4dfcf@0.15", 16, caps=False) for y in (-4.6,)]
    m.box((-1.95, -5.45, 3.45), (-0.65, -5.35, 3.55), IRON); [m.tube((x, -5.4, 3.5), (x, -5.4, 4.7), 0.015, IRON, 5, caps=False) for x in (-1.93, -0.67)]
    [pl.pipe(f_e.at(7.6, 0), [(7.6 + i * 0.12, 0.05, 1.2), (7.6 + i * 0.12, 0.05, 6.9)], 0.03, STEEL, 7) for i in range(3)]; f_e.at(7.6, 0).box((7.5, 0, 1.6), (8.0, 0.16, 2.3), GREY, "y-")


def army(h, site):
    """Set `occupied`: the coldest room on the hill is their larder, and archers hold the hoist opening over the road."""
    kit, b, s = h.kit, h.inside, h.street; SET = "occupied"; Y = F - 0.015; g = lambda x, y: site.natural(x, y); own = lambda name, x, y, w, d, z, hh, face, fill, storey=0, **k: put(kit, f"occ.{name}", x, y, w, d, z, hh, storey, face, fill, set_=SET, **{"build": "woodPost", **k})
    def cask(m, x, y, z, r=0.3, high=0.85): m.lathe([(r * 0.82, 0), (r * 0.97, high * 0.25), (r, high * 0.5), (r * 0.97, high * 0.75), (r * 0.82, high), (r * 0.76, high), (r * 0.76, high - 0.04), (0, high - 0.04)], (x, y, z), "planks#7d5a36@0.45", 14); [m.lathe([(r * k + 0.006, high * q), (r * k2 + 0.006, high * q + 0.05)], (x, y, z), IRON, 14) for q, k, k2 in ((0.05, 0.84, 0.88), (0.3, 0.98, 0.985), (0.64, 0.985, 0.98), (0.89, 0.88, 0.84))]
    own("casks", 1.35, -2.85, 0.65 * 2, 0.65, F, 0.9, N, lambda m, w, d, hh: [cask(m, -w / 4 + i * w / 2, 0, -hh / 2) for i in range(2)]); own("casks2", 0.3, -2.83, 0.62, 0.62, F, 0.9, N, lambda m, w, d, hh: cask(m, 0, 0, -hh / 2))
    def ham(m, x, y, z, r=0.1): m.tube((x, y, z), (x, y, z + 0.25), 0.006, IRON, 4, caps=False); m.lathe([(0.0, -0.62), (r * 0.8, -0.55), (r * 1.1, -0.38), (r * 0.8, -0.18), (0.04, -0.03), (0.03, 0.02), (0, 0.02)], (x, y, z), ("canvas#8b4a34@0.4", "canvas#a0614a@0.4")[int(abs(x * 7 + y * 11)) % 2], 14)
    def larder(m, w, d, hh): m.beam((-w / 2, 0, hh / 2), (w / 2, 0, hh / 2), 0.07, 0.07, WOOD); [ham(m, -w / 2 + 0.2 + i * 0.34, 0.03 * (-1) ** i, hh / 2 - 0.28 - 0.05 * (i % 3)) for i in range(int((w - 0.2) / 0.34))]
    own("larder", 1.62, 0.55, 2.2, 0.1, 1.3, 0.95, W, larder, 1, kind="rail", build="railing", supports="cat.e", )
    def block(m, w, d, hh): m.box((-w / 2, -d / 2, hh / 2 - 0.16), (w / 2, d / 2, hh / 2), "planks#a07c50@0.55"); [m.box((u - 0.06, v - 0.06, -hh / 2), (u + 0.06, v + 0.06, hh / 2 - 0.16), WOOD, "z- z+") for u in (-w / 2 + 0.1, w / 2 - 0.1) for v in (-d / 2 + 0.1, d / 2 - 0.1)]; m.lathe([(0, 0), (0.12, 0.02), (0.15, 0.09), (0.09, 0.15), (0, 0.16)], (-0.2, 0.05, hh / 2), "canvas#8b4a34@0.4", 10); m.box((0.1, -0.12, hh / 2), (0.36, -0.03, hh / 2 + 0.01), STEEL); m.beam((0.36, -0.075, hh / 2 + 0.015), (0.5, -0.075, hh / 2 + 0.015), 0.04, 0.03, WOOD)
    own("butcher", -0.1, 2.6, 1.0, 0.6, F, 0.85, S, block)
    def mantlet(m, w, d, hh): [m.box((-w / 2 + i * w / 6 + 0.005, -0.03, -hh / 2 + 0.08), (-w / 2 + (i + 1) * w / 6 - 0.005, 0.03, hh / 2 - 0.05 * (i % 3)), "planks#6f5236@0.45") for i in range(6)]; [m.box((-w / 2, 0.03, z), (w / 2, 0.08, z + 0.11), WOOD) for z in (-hh / 2 + 0.3, hh / 2 - 0.4)]; [m.beam((u, 0.05, hh / 2 - 0.4), (u, 0.5, -hh / 2 + 0.03), 0.06, 0.06, WOOD) for u in (-w / 2 + 0.15, w / 2 - 0.15)]
    own("mantlet", 1.75, 4.05, 1.3, 0.16, D, 1.25, N, mantlet, 3); own("arrows", -0.95, 4.05, 0.5, 0.35, D, 0.8, S, lambda m, w, d, hh: (m.box((-w / 2, -d / 2, -hh / 2), (w / 2, d / 2, -hh / 2 + 0.4), WOOD, "z- z+"), m.box((-w / 2, -d / 2, -hh / 2 + 0.02), (w / 2, d / 2, -hh / 2 + 0.05), WOOD), [m.tube((-0.2 + 0.08 * (i % 6), -0.1 + 0.09 * (i // 6), -hh / 2 + 0.05), (-0.19 + 0.08 * (i % 6), -0.11 + 0.09 * (i // 6), hh / 2 - 0.02 * (i % 3)), 0.005, "lumber#b79a6b@0.3", 4) for i in range(17)]), 3)
    def fire(m, w, d, hh): m.lathe([(0.2, hh / 2 - 0.3), (0.34, hh / 2 - 0.08), (0.36, hh / 2), (0.32, hh / 2), (0.28, hh / 2 - 0.1), (0, hh / 2 - 0.12)], (0, 0, 0), IRON, 12); [m.beam((0.33 * math.cos(a), 0.33 * math.sin(a), -hh / 2), (0.2 * math.cos(a), 0.2 * math.sin(a), hh / 2 - 0.15), 0.035, 0.035, IRON) for a in (0.5, 2.6, 4.7)]; embers(m, 0.55, 0.55, hh / 2 - 0.12, 5, 22); [m.lathe([(0.0, 0.0), (0.07, 0.1), (0.04, 0.25), (0, 0.42)], (0.1 * math.cos(a), 0.1 * math.sin(a), hh / 2 - 0.05), "paint#ff8a2a@0!1.6", 7) for a in (0.3, 2.2, 4.3)]
    own("brazier", 1.9, 7.2, 0.7, 0.7, Y, 0.95, S, fire, build="metalSheet", outside=True); kit.light((1.9, 7.2, 1.3), "#ff8a3c", 2600, 13, SET); own("lantern", 2.3, 1.2, 0.3, 0.3, F, 1.5, S, lambda m, w, d, hh: (m.tube((0, 0, -hh / 2), (0, 0, hh / 2 - 0.3), 0.02, IRON, 6), m.lathe([(0.12, -hh / 2), (0.1, -hh / 2 + 0.03), (0, -hh / 2 + 0.04)], (0, 0, 0), IRON, 10), m.box((-0.08, -0.08, hh / 2 - 0.3), (0.08, 0.08, hh / 2 - 0.28), IRON), m.lathe([(0, 0), (0.03, 0.06), (0, 0.16)], (0, 0, hh / 2 - 0.27), "paint#ffc765@0!2", 7), m.box((-0.09, -0.09, hh / 2 - 0.04), (0.09, 0.09, hh / 2), IRON), [m.box((u - 0.008, v - 0.008, hh / 2 - 0.28), (u + 0.008, v + 0.008, hh / 2 - 0.04), IRON) for u in (-0.07, 0.07) for v in (-0.07, 0.07)])); kit.light((2.2, 1.2, 1.2), "#ffb45e", 700, 7, SET)
    own("cart", -0.9, 5.25, 1.5, 0.9, Y, 1.15, E, lambda m, w, d, hh: (m.box((-w / 2, -d / 2 + 0.1, -0.12), (w / 2, d / 2 - 0.1, -0.05), WOOD), [cask(m, -w / 4 + i * w / 2, 0, -0.05, 0.27, 0.62) for i in range(2)], [pl.hoop(m, (0.1, o * d / 2, -hh / 2 + 0.38), (0, 1, 0), 0.36, 0.03, WOOD, 20) and [m.beam((0.1, o * d / 2, -hh / 2 + 0.38), (0.1 + 0.34 * math.cos(a), o * d / 2, -hh / 2 + 0.38 + 0.34 * math.sin(a)), 0.03, 0.03, WOOD, up=(0, 1, 0)) for a in [i * PI / 4 for i in range(8)]] for o in (-1, 1)], [m.beam((-w / 2, o * 0.3, -0.1), (-w / 2 - 0.6, o * 0.3, 0.1), 0.05, 0.05, WOOD) for o in (-1, 1)]), outside=True)
    hang(kit, "occ.north", (-3.9, 4.6, 8.9), 1.7, 3.2, 0.0, "sc.n0", 3, seed=11); hang(kit, "occ.west", (-5.42, 0.5, 8.9), 1.7, 3.2, PI / 2, "sc.w1", 3, seed=12)
    sandbags(s, 3.3, 10.0, g(3.3, 10.0), 0.15, 2.6); sandbags(s, -2.4, 9.6, g(-2.4, 9.6), -0.1, 3.0); standard(kit, s, (-6.2, 7.6, g(-6.2, 7.6)), 4.2, SET, ground=True); sandbags(s, 6.6, -5.6, g(6.6, -5.6), PI / 2, 2.0)


def places(kit):
    o = kit.place; a, m, u, e = "Ways in", "Chiller: machine hall", "Chiller: tower deck", "Occupation: set `occupied`"
    for n, p, t in (("Yard gate, door", (0.65, 9.6, -1.0), "ramp from the road"), ("West gate, door", (-5.8, 5.2, F), "beside the plant, level"), ("South door", (3.9, -6.0, L), "alley to Centennial Hall")): o(a, n, p, t)
    for n, p, t in (("Between the machines", (-1.33, -0.6, F), "loud; no way to hear steps"), ("Pumps", (-0.3, 2.9, F), ""), ("Under the stair", (3.3, 0.6, F), ""), ("Catwalk", (0.2, 3.65, C), "over the big door"), ("South landing", (3.6, -4.2, L), "down to the machines, up to the towers")): o(m, n, p, t)
    for n, p, t in (("Stair, head", (3.4, 3.05, D), ""), ("Hoist opening, door", (1.0, 3.6, D), "drop of 5.4 m into the yard"), ("Tower door, inside", (-2.95, -0.2, D + 0.16), "under the fan of tower 1"), ("Between the towers, door", (-1.05, -0.4, D), "")): o(u, n, p, t)
    for n, p, t in (("Larder", (0.9, 1.0, F), "hams on the catwalk, casks"), ("Archers", (0.4, 3.7, D), "mantlet at the hoist opening"), ("Yard fire", (1.0, 6.6, F), "brazier, water cart")): o(e, n, p, t)
