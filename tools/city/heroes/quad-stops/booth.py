"""The guard booth between the two lanes of North LBJ, with its barriers. The army takes toll here."""
import math

import modern
import signs
from heraldry import sandbags, standard
from modern import PANE, leaves
from plant import BLACK, BRASS, GREEN, GREY, IRON, PAPER, RED, STEEL, WHITE, WOOD, YELLOW
from shell import Front, rnd
from shops import monitor, mug, papers, shield, spears
from stop import BEAM, CAP, KERB, OAK, PAVE, SIGN, STONE, basket, jars, sacks

PI = math.pi; SET = "occupied"; W, D, H = 2.4, 1.55, 2.7; CREAM = "paint#d6cdb6@0.1"; FR = "paint#4b3527@0.3"; LANES = ((2.5, 7.5), (-3.4, -8.3))


def ground(o): return o.dig(-4.3, -2.3, 4.4, 2.3, -0.02)


def build(h, o):
    turn, z = o.turn, o.z; kit, s = h.kit, h.street
    o.pad(-4.3, -2.3, 4.4, 2.3, deep=0.7, cut=4.5)
    def pane(cols, slide=False):
        def fill(front, p, arch, box, storey):
            x0, a, x1, c = box; q = front.f.panel(f"{p.name}w", x0 if not slide else (x0 + x1) / 2, x1, a, c, "glass", 0.06, storey, kind="window", out=-0.07); m = front.f.mesh(q); y0 = x0 if not slide else (x0 + x1) / 2; m.box((y0, -0.105, a), (x1, -0.095, c), PANE, "x- x+ z- z+")
            for u in [y0 + (x1 - y0) * i / cols for i in range(cols + 1)]: u = min(max(u, y0 + 0.03), x1 - 0.03); m.box((u - 0.03, -0.13, a), (u + 0.03, -0.07, c), FR)
            for k in (a, c - 0.06): m.box((y0, -0.13, k), (x1, -0.07, k + 0.06), FR)
            if slide: front.f.mesh(p).box((x0 - 0.05, -0.18, a - 0.04), (x1 + 0.05, 0.22, a), STEEL)
        return fill
    win = lambda at, w, cols=2, slide=False: dict(at=at, w=w, sill=z + 1.0, h=1.3, fill=pane(cols, slide), ledge=CAP, ledge_out=not slide); door = lambda at: dict(at=at, w=0.95, sill=z + 0.005, h=2.15, door=True, fill=leaves(1, None, FR, deep=0.1), ledge=KERB)
    wall = lambda name, a, c, cuts, holes: Front(kit, f"booth.{name}", o.T(*a), o.T(*c), [z - 0.3, z + H], [0], cuts, thick=0.2, out=STONE, into=CREAM, holes=holes, mitre=(1, 1))
    f = {"in": wall("in", (-W, D), (W, D), [0, 2.4, 4.8], [win(1.3, 1.7), win(3.5, 1.7, 1, True)]), "end": wall("end", (W, D), (W, -D), [0, 1.55, 3.1], [win(0.85, 0.9, 1), door(2.2)]), "out": wall("out", (W, -D), (-W, -D), [0, 1.9, 3.1, 4.8], [win(1.05, 1.3, 1, True), door(2.5), win(3.95, 1.2)]), "tip": wall("tip", (-W, -D), (-W, D), [0, 3.1], [win(1.55, 2.1, 3)])}
    o.solid("floor", -W + 0.05, -D + 0.05, W - 0.05, D - 0.05, -0.2, 0.005, lambda m: m.face([(-W + 0.19, -D + 0.19, 0.005), (W - 0.19, -D + 0.19, 0.005), (W - 0.19, D - 0.19, 0.005), (-W + 0.19, D - 0.19, 0.005)], "tileFloor#8a6f5a@0.35", (0, 0, 1)), "floor", "slab", True)
    o.solid("ceiling", -W - 0.55, -D - 0.55, W + 0.55, D + 0.55, H, H + 0.08, lambda m: m.box((-W - 0.55, -D - 0.55, H), (W + 0.55, D + 0.55, H + 0.08), "planks#c2a473@0.25", "z+"), "roof", "drywall", supports="booth.in.0.0,booth.out.0.0"); lid = kit.panels[-1]
    q = o.on(lid, True); q.box((-0.6, -0.1, H - 0.07), (0.6, 0.1, H - 0.004), WHITE, "z+"); q.face([(-0.56, -0.07, H - 0.072), (0.56, -0.07, H - 0.072), (0.56, 0.07, H - 0.072), (-0.56, 0.07, H - 0.072)], "paint#fff6e2@0!1.2", (0, 0, -1)); o.light(0, 0, H - 0.25, 900, 6, "room", "#fff0d6")
    o.hip("roof", -W - 0.7, -D - 0.7, W + 0.7, D + 0.7, H + 0.1, H + 1.35, 2.15, ("booth.out.0.0", "booth.in.0.0", "booth.tip.0.0", "booth.end.0.0"))
    m = o.on(lid)
    for u, v in ((-W - 0.3, 0.0), (0.6, D + 0.3), (-0.4, -D - 0.3)): m.lathe([(0, -0.02), (0.12, -0.02), (0.13, 0), (0, 0)], (u, v, H), "paint#fff0cf@0!1.0", 12)
    o.light(0.6, D + 0.9, H - 0.2, 1300, 11); o.light(-0.4, -D - 0.9, H - 0.2, 1300, 11)
    m = f["tip"].at(1.55); at, n, r = signs.frame(m, 1.55, 0, z + 2.34, (0, 1), 2.0, 0.3, BEAM, SIGN, 0.04, 0.02); m.text("TEXAS SLATE", at(0, 0.09, 0.003), 0.14, PAPER, 0.008, right=(-1, 0, 0), fit=1.8)
    # Inside: the desk along the lane window with the levers of the barriers, a second one at the far window, and the long wait in between.
    I = lambda name, *a, **k: o.put(name, *a, **{"outside": False, "build": "woodDoor", **k})
    def console(m, w, d, hh):
        t = hh / 2; m.box((-w / 2, -d / 2, t - 0.04), (w / 2, d / 2, t), OAK); m.box((-w / 2, d / 2 - 0.04, -t), (w / 2, d / 2, t - 0.04), "planks#8a6840@0.3", "z-"); [m.box((u, -d / 2 + 0.05, -t), (u + 0.04, d / 2 - 0.04, t - 0.04), "planks#8a6840@0.3", "z- z+") for u in (-w / 2, -0.7, 0.75, w / 2 - 0.04)]
        m.box((-0.45, -0.1, t), (0.15, 0.2, t + 0.09), "paint#7c8682@0.3", "z-"); [(m.lathe([(0.035, 0), (0.035, 0.03), (0.03, 0.045), (0, 0.045)], (-0.35 + i * 0.13, 0.05, t + 0.09), c, 10)) for i, c in enumerate((GREEN, RED, GREEN, RED))]; m.text("IN", (-0.285, -0.103, t + 0.02), 0.05, PAPER, 0.001, fit=0.2); m.text("OUT", (-0.02, -0.103, t + 0.02), 0.05, PAPER, 0.001, fit=0.2)
        monitor(m, -1.15, 0.08, t, 0.35, True); papers(m, 0.45, 0.0, t, 6, 4); mug(m, 0.3, 0.15, t, SIGN); m.lathe([(0.05, 0), (0.05, 0.22), (0.035, 0.26), (0.045, 0.27), (0.045, 0.33), (0, 0.33)], (0.68, 0.12, t), "paint#3f6a5a@0.2", 10); m.box((0.95, -0.12, t), (1.4, 0.18, t + 0.02), "paint#5a1a20@0.2", "z-"); m.box((0.97, -0.1, t + 0.02), (1.38, 0.16, t + 0.035), PAPER, "z-"); m.tube((1.1, -0.05, t + 0.045), (1.24, 0.03, t + 0.045), 0.006, BLACK, 5)
        m.box((1.55, -0.05, t), (1.8, 0.15, t + 0.16), "paint#2b2f33@0.2", "z-"); m.tube((1.76, 0.1, t + 0.16), (1.76, 0.1, t + 0.55), 0.004, BLACK, 4); m.box((1.58, -0.053, t + 0.05), (1.7, -0.05, t + 0.13), "paint#e8a34a@0!0.6")
        [m.box((0.82, -d / 2 + 0.02, -t + 0.08 + i * 0.2), (w / 2 - 0.06, -d / 2 + 0.04, -t + 0.26 + i * 0.2), "planks#9c7748@0.3") for i in range(3)]
    I("console", 0.0, 1.08, 4.1, 0.5, 0.005, 0.92, (0, -1), console); modern.office_chair(o.floor("floor"), -0.4, 0.42, 0.005, PI + 0.3, "canvas#4c5a62@0.3")
    def side(m, w, d, hh): t = hh / 2; m.box((-w / 2, -d / 2, -t), (w / 2, d / 2, t - 0.04), "planks#8a6840@0.3", "z-"); m.box((-w / 2 - 0.02, -d / 2 - 0.02, t - 0.04), (w / 2 + 0.02, d / 2, t), OAK); [m.box((u + 0.02, -d / 2 - 0.012, -t + 0.1), (u + w / 2 - 0.02, -d / 2, t - 0.08), "planks#9c7748@0.3", "y+") for u in (-w / 2, 0)]; m.box((-0.45, -0.1, t), (-0.1, 0.15, t + 0.26), BLACK, "z-"); m.box((-0.42, -0.105, t + 0.05), (-0.2, -0.1, t + 0.22), "paint#5d7480@0!0.5"); m.lathe([(0.07, 0), (0.08, 0.1), (0.06, 0.18), (0.02, 0.2), (0, 0.2)], (0.2, 0.05, t), STEEL, 12); m.tube((0.27, 0.05, t + 0.12), (0.34, 0.05, t + 0.17), 0.012, STEEL, 6); [mug(m, 0.45 + 0.02 * i, -0.08 + i * 0.13, t, (WHITE, YELLOW)[i]) for i in range(2)]
    I("side", -1.55, -1.12, 1.25, 0.42, 0.005, 0.9, (0, 1), side)
    def heater(m, w, d, hh): m.box((-w / 2, -d / 2, -hh / 2 + 0.03), (w / 2, d / 2, hh / 2), "paint#c9c4b4@0.3"); m.box((-w / 2 + 0.03, -d / 2 - 0.004, -hh / 2 + 0.08), (w / 2 - 0.03, -d / 2, hh / 2 - 0.06), "paint#2a2220@0.3", "y+"); [m.tube((-w / 2 + 0.04, -d / 2 - 0.012, -hh / 2 + 0.13 + i * 0.09), (w / 2 - 0.04, -d / 2 - 0.012, -hh / 2 + 0.13 + i * 0.09), 0.009, "paint#ff7a30@0!1.6", 6) for i in range(3)]
    I("heater", -2.05, 0.35, 0.44, 0.2, 0.005, 0.46, (1, 0), heater, build="metalSheet")
    q = o.solid("keys", 1.86, -1.35, 2.18, -1.28, 1.1, 1.55, None, "rail", "woodDoor", True, supports="booth.out.0.0"); at, n, r = signs.frame(q, 2.02, -1.35, 1.1, (0, 1), 0.26, 0.42, "planks#5b3f2a@0.25", "planks#8a6840@0.3", 0.03, 0.02)
    for j in range(3):
        for i in range(2): p = at(-0.06 + i * 0.12, 0.33 - j * 0.12, 0.012); (i + j) % 3 != 1 and q.box((p[0] - 0.018, p[1] - 0.004, p[2] - 0.075), (p[0] + 0.018, p[1] + 0.004, p[2]), (BRASS, RED, GREEN)[(i + j) % 3])
    q = o.solid("calendar", -2.2, 0.8, -2.15, 1.2, 0.95, 1.5, None, "rail", "woodDoor", True, supports="booth.tip.0.0"); at, n, r = signs.frame(q, -2.2, 1.0, 0.98, (1, 0), 0.36, 0.5, WOOD, PAPER, 0.02, 0.015); q.text("DEC", at(0, 0.38, 0.003), 0.08, RED, 0.001, right=r, fit=0.3); [q.box((min(p[0], p[0] + 0.002), p[1] - 0.014, p[2] - 0.014), (p[0] + 0.004, p[1] + 0.014, p[2] + 0.014), ("paint#8a8478@0.1", RED)[i == 23]) for i in range(31) for p in [at(-0.13 + (i % 7) * 0.043, 0.3 - (i // 7) * 0.055, 0.002)]]
    m = o.solid("hooks", -2.2, -0.75, -2.1, -0.2, 0.2, 0.95, None, "rail", "woodDoor", True, supports="booth.tip.0.0"); [m.tube((-2.2, v, 0.9), (-2.13, v, 0.9), 0.008, BRASS, 5) for v in (-0.35, -0.6)]; m.lathe([(0.02, 0.0), (0.15, -0.25), (0.17, -0.7), (0, -0.7)], (-2.1, -0.48, 0.9), "canvas#c9b23a@0.35", 8)
    # The barriers: a red and white arm over the lane in, down; the one over the lane out stands open.
    for i, ((v0, v1), down) in enumerate(zip(LANES, (True, False))):
        sg = 1 if v0 > 0 else -1; u = -3.35; near = sg * 1.95
        def house(m, w, d, hh): m.box((-w / 2, -d / 2, -hh / 2), (w / 2, d / 2, hh / 2), "paint#d9a53a@0.35", "z-"); m.box((-w / 2 - 0.02, -d / 2 - 0.02, hh / 2 - 0.05), (w / 2 + 0.02, d / 2 + 0.02, hh / 2), GREY); [m.beam((-w / 2 + 0.02, -d / 2 - 0.003, -hh / 2 + 0.25 + k * 0.16), (w / 2 - 0.02, -d / 2 - 0.003, -hh / 2 + 0.4 + k * 0.16), 0.004, 0.06, BLACK, up=(0, 0, 1)) for k in range(3)]; m.lathe([(0.06, 0), (0.06, 0.08), (0.03, 0.12), (0, 0.12)], (0, 0, hh / 2), "paint#ff8a2a@0!0.8", 10)
        o.put(f"gear{i}", u, near, 0.42, 0.42, 0, 1.05, (-1, 0), house, build="metalSheet")
        def arm(m, down=down, sg=sg, near=near, v1=v1):
            L = abs(v1) - 1.95; P = (lambda t: (u - 0.27, near + sg * t, 0.92)) if down else (lambda t: (u - 0.27, near + sg * t * 0.13, 0.92 + t * 0.99)); n = 9; m.beam(P(-0.55), P(0), 0.06, 0.2, BLACK, up=(1, 0, 0)); m.tube((u - 0.2, near, 0.92), (u - 0.33, near, 0.92), 0.09, GREY, 10)
            for k in range(n): m.beam(P(L * k / n), P(L * (k + 1) / n), 0.1, 0.05, (RED, WHITE)[k % 2], up=(1, 0, 0), caps=k == n - 1)
            if down: [m.tube(P(L * (k + 0.5) / 7), (P(L * (k + 0.5) / 7)[0], P(L * (k + 0.5) / 7)[1], 0.42), 0.012, WHITE, 5) for k in range(7)]; m.beam((*P(0.35)[:2], 0.42), (*P(L * 6.5 / 7)[:2], 0.42), 0.03, 0.05, RED)
        if down: o.solid(f"arm{i}", u - 0.3, near - 0.5, u - 0.2, v1, 0.4, 1.05, arm, "rail", "woodPost", supports=f"booth.gear{i}")
        else: o.solid(f"arm{i}", u - 0.33, near - 0.6, u - 0.21, near + 0.1, 0.4, 5.4, arm, "rail", "woodPost", supports=f"booth.gear{i}")
        if down: gz = o.g(u - 0.25, v1 + 0.15); o.put(f"rest{i}", u - 0.25, v1 + 0.15, 0.16, 0.16, gz, 0.84 - gz, (-1, 0), lambda m, w, d, hh: (m.box((-w / 2, -d / 2, -hh / 2 - 0.2), (w / 2, d / 2, hh / 2 - 0.08), GREY), [m.box((x, -d / 2, hh / 2 - 0.08), (x + 0.03, d / 2, hh / 2 + 0.14), GREY) for x in (-w / 2, w / 2 - 0.03)]), build="steelColumn")
    def stop_sign(m, w, d, hh):
        q = -hh / 2; m.tube((0, 0.03, q - 0.2), (0, 0.03, hh / 2), 0.03, GREY, 8); c = hh / 2 - 0.36
        for r, tone, o_ in ((0.38, WHITE, 0.0), (0.35, RED, -0.004)): m.face([(r * math.cos(PI / 8 + k * PI / 4), o_ - 0.004, c + r * math.sin(PI / 8 + k * PI / 4)) for k in range(8)], tone, (0, -1, 0))
        m.face([(0.38 * math.cos(PI / 8 + k * PI / 4), 0.0, c + 0.38 * math.sin(PI / 8 + k * PI / 4)) for k in range(8)], GREY, (0, 1, 0)); m.text("STOP", (0, -0.009, c - 0.09), 0.2, WHITE, 0.002, fit=0.56)
    o.put("stop", -4.05, 1.5, 0.08, 0.08, 0, 2.6, (-1, 0), stop_sign, build="steelColumn", kind="column")
    def tariff(m, w, d, hh): [m.box((x - 0.04, -0.04, -hh / 2 - 0.1), (x + 0.04, 0.04, hh / 2), BEAM, "z-") for x in (-w / 2 + 0.04, w / 2 - 0.04)]; at, n, r = signs.frame(m, 0, -0.03, 0.0, (0, -1), w - 0.08, hh / 2 - 0.05, BEAM, PAPER, 0.04, 0.02); [m.text(t, at(0, 0.58 - i * 0.14, 0.003), k, c, 0.002, right=r, fit=w - 0.2) for i, (t, k, c) in enumerate((("VISITORS", 0.1, SIGN), ("ASK AT THE WINDOW", 0.06, BLACK), ("PERMITS 7 TO 5", 0.06, BLACK), ("20 MILES AN HOUR", 0.06, SIGN)))]
    o.put("visitors", -4.0, -0.4, 0.95, 0.1, 0, 1.6, (-1, 0), tariff); s.pot(*o.T(3.6, 1.6), z, 0.5); s.bin(*o.T(3.75, -1.85), z); [s.bollard(*o.T(u, v), z) for u in (4.15,) for v in (-0.75, 0.75)]
    s.ramp(o.P(4.4, -1.2, 0), o.P(6.4, -1.2, o.g(6.4, -1.2) + 0.04), 1.6, PAVE, 0.7)
    # The toll post: a counting table under the eaves, spears, jars and sacks taken in kind, shields on the wall, a chain of sandbags in the lanes.
    own = lambda name, *a, **k: o.put(f"occ.{name}", *a, **{"set_": SET, "build": "woodDoor", **k})
    def count(m, w, d, hh):
        t = hh / 2; [m.box((-w / 2, -d / 2 + i * d / 4, t - 0.05), (w / 2, -d / 2 + (i + 1) * d / 4 - 0.008, t), OAK) for i in range(4)]; [m.beam((sx * (w / 2 - 0.12), g * d * 0.42, -t), (sx * (w / 2 - 0.12), -g * d * 0.35, t - 0.05), 0.07, 0.06, WOOD) for sx in (-1, 1) for g in (-1, 1)]; r = rnd(5)
        for i in range(60): m.lathe([(0.022, 0), (0.022, 0.006), (0, 0.006)], (-0.35 + 0.3 * next(r), -0.12 + 0.26 * next(r), t + 0.02 * next(r)), (BRASS, STEEL, "paint#a8603a@0.2")[i % 3], 7)
        basket(m, 0.45, 0.02, t, "paint#d58a2c@0.1", 0.17); m.box((0.0, -0.18, t), (0.2, 0.1, t + 0.015), PAPER, "z-"); m.lathe([(0.05, 0), (0.04, 0.02), (0.01, 0.04), (0.01, 0.3), (0, 0.31)], (-0.55, 0.05, t), BRASS, 10); m.beam((-0.55, -0.13, t + 0.28), (-0.55, 0.23, t + 0.3), 0.012, 0.012, BRASS); [(m.lathe([(0, 0), (0.05, 0.015), (0.055, 0.025), (0, 0.02)], (-0.55, 0.05 + g * 0.17, t + 0.12 + 0.02 * g), BRASS, 10), m.tube((-0.55, 0.05 + g * 0.17, t + 0.14), (-0.55, 0.05 + g * 0.17, t + 0.29), 0.003, IRON, 3)) for g in (-1, 1)]
    own("count", -3.0, 0.55, 1.4, 0.6, 0, 0.82, (-1, 0), count); own("spears", 1.6, -1.95, 1.3, 0.55, 0, 1.3, (0, -1), lambda m, w, d, hh: spears(m, w, d, hh, 7, 2.3)); own("jars", 0.4, 1.95, 1.5, 0.4, 0, 1.0, (0, 1), jars); own("sacks", 3.1, 0.95, 1.2, 0.55, 0, 0.8, (1, 0), sacks, build="concrete")
    def shields(m): [shield(m, (u, D + 0.03, 0.5), (0, 1, 0), 0.36, t) for u, t in ((-1.9, "paint#8a2a26@0.3"), (-1.0, "paint#2f5a6a@0.3"))]
    o.solid("occ.shields", -2.3, D + 0.005, -0.6, D + 0.06, 0.1, 0.9, shields, "rail", "woodPost", supports="booth.in.0.0", set=SET)
    for u, v, t in ((-6.2, 4.1, PI / 2), (-6.2, -5.3, PI / 2), (5.6, 5.8, PI / 2)): x, y, zz = o.P(u, v, o.g(u, v)); sandbags(s, x, y, zz, turn + t, 2.2)
    standard(kit, s, o.P(-7.3, -3.3, o.g(-7.3, -3.3)), 4.0, SET, ground=True)
    def fire(m, w, d, hh): m.lathe([(0.24, hh / 2 - 0.3), (0.36, hh / 2 - 0.05), (0.38, hh / 2), (0.33, hh / 2), (0.3, hh / 2 - 0.1), (0, hh / 2 - 0.12)], (0, 0, 0), IRON, 12); [m.tube((0.3 * math.cos(a), 0.3 * math.sin(a), hh / 2 - 0.2), (0.38 * math.cos(a), 0.38 * math.sin(a), -hh / 2), 0.02, IRON, 5) for a in (0.5, 2.6, 4.7)]; [m.lathe([(0.05, 0), (0.07, 0.08), (0.0, 0.32 + 0.05 * (i % 3))], (0.17 * math.cos(i * 1.3), 0.17 * math.sin(i * 1.3), hh / 2 - 0.12), ("paint#ff8a2a@0!1.6", "paint#ffc04a@0!1.6")[i % 2], 6) for i in range(5)]
    gz = o.g(-5.6, 0.0); own("fire", -5.6, 0.0, 0.76, 0.76, gz, 0.95, (0, -1), fire, build="metalSheet"); o.light(-5.6, 0.0, gz + 1.4, 2600, 13, SET, "#ff8a3c")
    p = o.place; p("Guard booth", "Guard booth", 0.3, -0.3, 0.01, "between the lanes; two doors, two windows without glass"); p("Outside", "Barrier over the lane in, down", -3.6, 5, o.g(-3.6, 5)); p("Outside", "Barrier over the lane out, open", -3.6, -5.5, o.g(-3.6, -5.5)); p("Occupation: set `occupied`", "Toll table", -3.5, 0.55, 0)
