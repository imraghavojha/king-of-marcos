"""The rooms along State Street, the yard, and what the army has made of the place."""
import math

import plant as pl
from heraldry import hang, sandbags, standard
from plant import BLACK, BRASS, COAL, GREEN, GREY, IRON, PAPER, RED, RUST, STEEL, TOP, WHITE, WOOD, YELLOW, put
from shell import rnd

L, U, W, P, PIT, PI = -4.7, 1.1, 3.2, -2.9, -7.9, math.pi


def monitor(m, x, y, z, turn=0.0, lit=False):
    c, s = math.cos(turn), math.sin(turn); q = lambda a, b, h: (x + a * c - b * s, y + a * s + b * c, z + h); n = (s, -c, 0)
    m.beam(q(-0.26, 0, 0.29), q(0.26, 0, 0.29), 0.03, 0.32, BLACK); m.face([q(-0.245, -0.017, 0.15), q(0.245, -0.017, 0.15), q(0.245, -0.017, 0.43), q(-0.245, -0.017, 0.43)], "paint#41566b@0!0.5" if lit else "paint#16181b@0.05", n); m.tube(q(0, 0.03, 0), q(0, 0.03, 0.2), 0.02, BLACK, 6); m.beam(q(-0.1, 0.03, 0.006), q(0.1, 0.03, 0.006), 0.16, 0.012, BLACK, up=(0, 0, 1)); m.beam(q(-0.2, -0.28, 0.012), q(0.2, -0.28, 0.012), 0.14, 0.02, BLACK, up=(0, 0, 1)); m.beam(q(0.27, -0.27, 0.012), q(0.33, -0.27, 0.012), 0.1, 0.03, BLACK, up=(0, 0, 1))


def papers(m, x, y, z, seed=1, n=4):
    r = rnd(seed)
    for i in range(n):
        a = next(r) * 0.8 - 0.4; c, s = math.cos(a), math.sin(a); u, v = x + next(r) * 0.35, y + next(r) * 0.2; q = lambda p, o: (u + p * c - o * s, v + p * s + o * c, z + 0.003 + i * 0.002); m.face([q(0, 0), q(0.21, 0), q(0.21, 0.29), q(0, 0.29)], (PAPER, PAPER, "paint#d9c57e@0.1", "paint#b9ccd0@0.1")[int(next(r) * 4)], (0, 0, 1)); [m.face([q(0.02, 0.24 - k * 0.03), q(0.15, 0.24 - k * 0.03), q(0.15, 0.25 - k * 0.03), q(0.02, 0.25 - k * 0.03)], "paint#55504a@0.1", (0, 0, 1)) for k in range(4)]


def mug(m, x, y, z, c=RED): m.lathe([(0.035, 0), (0.04, 0.09), (0.034, 0.09), (0.03, 0.02), (0, 0.02)], (x, y, z), c, 9); m.box((x + 0.038, y - 0.006, z + 0.02), (x + 0.065, y + 0.006, z + 0.07), c)


def rooms(h):
    kit, b = h.kit, h.inside; lamp = lambda *a, **k: pl.pendant(b, *a, **k)
    # ---- Stores: iron columns, racks of fittings, the counter with its hatch, the stair up to the joiners.
    cols = [(1.6, -7.2), (1.6, -12.6), (6.5, -5.0), (8.9, -9.4), (16.2, -9.4)]
    for i, (x, y) in enumerate(cols):
        p = kit.panel(f"s.col{i}", "column", "steelColumn", (x, y, (U + 5.18) / 2), 0, 0, (0.18, 5.18 - U, 0.18), 1); m = p.mesh((x, y, 0), True); m.lathe([(0.13, U), (0.13, U + 0.12), (0.085, U + 0.2), (0.075, 4.6), (0.13, 4.75), (0.16, 4.8)], (0, 0, 0), "paint#5a6660@0.45", 12); m.box((-0.17, -0.17, 4.8), (0.17, 0.17, 4.96), IRON); m.box((-2.4, -0.09, 4.96), (2.4, 0.09, 5.19), IRON); m.lathe([(0.082, U + 0.25), (0.082, U + 1.5)], (0, 0, 0), YELLOW, 12)
    b.stairs("j.stair", (-1.86, -14.2, U), (-4.94, -14.2, W), 1.2, 1, "planks#7b5c3d@0.5", "planks#5f452e@0.5", steps=13, build="woodFloor", open_sides=(1, -1), rail={"top": WOOD, "bars": IRON, "steel": True})
    put(kit, "rack.stock1", -4.95, -7.0, 6.6, 0.6, U, 2.5, 1, (1, 0), lambda m, w, d, hh: pl.rack(m, w, d, hh, 3, 5, "stock"), build="metalSheet"); put(kit, "rack.bins1", -1.35, -7.3, 5.6, 0.45, U, 2.1, 1, (-1, 0), lambda m, w, d, hh: pl.rack(m, w, d, hh, 5, 6, "bins"), build="metalSheet"); put(kit, "rack.bins2", -0.88, -7.3, 5.6, 0.45, U, 2.1, 1, (1, 0), lambda m, w, d, hh: pl.rack(m, w, d, hh, 8, 6, "bins"), build="metalSheet")
    put(kit, "rack.stock2", 3.3, -7.2, 5.0, 0.6, U, 2.3, 1, (-1, 0), lambda m, w, d, hh: pl.rack(m, w, d, hh, 13, 4, "stock"), build="metalSheet"); put(kit, "rack.pipes", 2.6, -17.0, 6.6, 0.75, U, 1.9, 1, (0, 1), lambda m, w, d, hh: pl.rack(m, w, d, hh, 15, 4, "pipe"), build="metalSheet")
    m = b.on(-3.4, -16.4, U); [m.tube((-4.7 + i * 0.16, -17.3 + (i % 2) * 0.1, U), (-4.72 + i * 0.16, -17.42, U + 2.2 + (i % 3) * 0.3), 0.028, ("paint#d8d4c8@0.3", "paint#a4622a@0.3", STEEL)[i % 3], 7) for i in range(9)]
    for i, (x, y, c) in enumerate(((5.4, -3.1, "canvas#8a3f2d@0.3"), (5.35, -3.6, "canvas#33506b@0.3"), (4.7, -3.0, "paint#c7a13c@0.3"))): m = b.on(x, y, U); [pl.hoop(m, (x, y, U + 0.05 + k * 0.075), (0, 0, 1), 0.26 - 0.02 * (k % 2), 0.034, c, 16) for k in range(4 + i)]
    pl.drum(b.on(6.0, -3.0, U), 6.05, -2.75, U, GREEN); pl.extinguisher(b, 2.6, -2.4, U, (0, -1)); b.clock(-4.99, -2.9, U, (1, 0), 2.9, 0.2); b.poster(-3.6, -2.4, U, (0, -1), ("STORES",), ("SIGN FOR EVERYTHING", "YES, YOU TOO"))
    b.solid("counter.stores", 5.55, -15.6, 6.15, -11.2, U, U + 1.02, 1, "planks#6a5138@0.4", top=TOP); m = b.on(5.8, -13, U); papers(m, 5.65, -12.4, U + 1.02, 4); m.box((5.7, -14.6, U + 1.02), (6.0, -14.2, U + 1.12), BLACK, "z-"); m.lathe([(0.05, 0), (0.045, 0.03), (0.01, 0.045), (0, 0.045)], (5.85, -13.2, U + 1.02), BRASS, 10); mug(m, 5.7, -11.6, U + 1.02); [m.tube((5.85, -15.1 + i * 0.12, U + 1.05), (5.85, -15.03 + i * 0.12, U + 1.05), 0.03, IRON, 8) for i in range(4)]
    for x, y in ((-3.2, -9.0), (0.6, -4.2), (2.3, -10.4), (0.8, -15.2), (4.8, -13.6)): lamp(x, y, 5.18, 0.9, circuit="stores", candela=1700, radius=9, light=(x, y) != (2.3, -10.4))
    # ---- East of them the dispatch office with the street door, and the crew's room behind it.
    door = lambda at, leaf="open", **k: {"at": at, "wide": 1.0, "high": 2.1, "leaf": leaf, "panels": "half", "door": "paint#5d6b63@0.35", **k}; t = 5.2
    b.partition("p.store", (6.6, -17.45), (6.6, -2.4), U, t, 1, [{"at": 8.35, "wide": 2.4, "high": 2.6, "leaf": None}], thick=0.2, build="block"); b.partition("p.crew", (6.7, -9.2), (20.55, -9.2), U, t, 1, [door(4.6, swing=1), {"at": 11.8, "wide": 1.5, "high": 2.3, "leaf": None}], thick=0.16)
    b.solid("counter.dispatch", 13.6, -14.4, 17.6, -13.75, U, U + 1.05, 1, "paint#5a6b64@0.35", top=TOP); b.solid("counter.dispatch2", 13.6, -13.74, 14.25, -11.6, U, U + 1.05, 1, "paint#5a6b64@0.35", top=TOP)
    m = b.on(15.5, -14.1, U); papers(m, 14.2, -14.3, U + 1.05, 9, 5); mug(m, 16.9, -13.95, U + 1.05, "paint#31506b@0.2"); m.box((16.1, -14.3, U + 1.05), (16.5, -14.0, U + 1.16), GREY, "z-"); [m.box((13.75 + i * 0.09, -12.4, U + 1.05), (13.81 + i * 0.09, -12.34, U + 1.21), BLACK, "z-") or m.tube((13.77 + i * 0.09, -12.36, U + 1.21), (13.77 + i * 0.09, -12.36, U + 1.33), 0.006, BLACK, 4) for i in range(5)]
    for i, (x, y) in enumerate(((9.2, -16.7), (9.2, -11.0))):
        b.solid(f"desk.d{i}", x - 0.85, y - 0.4, x + 0.85, y + 0.4, U, U + 0.75, 1, "planks#7b5a3c@0.25", top=TOP); m = b.on(x, y, U); sgn = 1 if i == 0 else -1; b.chair(x - 0.1, y + sgn * 0.8, U, 0.2 if i == 0 else PI - 0.3, seat="canvas#2f3a40@0.2"); monitor(m, x - 0.1, y - sgn * 0.12, U + 0.75, PI if i == 0 else 0.0, i == 1); papers(m, x + 0.3, y - 0.2, U + 0.75, i + 20); mug(m, x - 0.65, y + 0.1, U + 0.75, (GREEN, YELLOW)[i]); [m.box((x + 0.45 + k * 0.09, y - sgn * 0.3 - 0.1, U + 0.75), (x + 0.52 + k * 0.09, y - sgn * 0.3 + 0.1, U + 1.03), (RED, "paint#31506b@0.3", GREY)[k], "z-") for k in range(3)]
    # The plan of the campus with its tunnels, drawn on the wall, and the board of keys.
    m, at, r = b.hung(6.7, -15.3, U + 0.85, (1, 0), 2.9, 1.6, WOOD, "paint#dfd7c0@0.2"); n = (1, 0, 0); line = lambda pts, w, c: [m.beam(at(*p, 0.034), at(*q, 0.034), w, 0.003, c, up=n, caps=False) for p, q in zip(pts, pts[1:])]
    line([(-1.3, 0.9), (-0.6, 0.95), (0.2, 0.85), (1.3, 0.95)], 0.03, "paint#9a9484@0.1"); line([(-0.9, 0.2), (-0.7, 0.9), (-0.8, 1.45)], 0.025, "paint#9a9484@0.1"); line([(0.55, 0.42), (0.1, 0.62), (-0.35, 0.62), (-0.35, 1.2), (-1.0, 1.2)], 0.014, "paint#a3261f@0.1"); line([(-0.35, 0.62), (-0.9, 0.55)], 0.014, "paint#a3261f@0.1"); line([(0.55, 0.42), (1.0, 0.5), (1.0, 1.2)], 0.014, "paint#3f6b93@0.1")
    for i, (u, v, wd, hh) in enumerate(((0.45, 0.32, 0.26, 0.2), (0.0, 0.7, 0.2, 0.24), (-0.6, 0.68, 0.34, 0.12), (-0.62, 1.05, 0.2, 0.22), (-1.2, 1.1, 0.24, 0.24), (-1.25, 0.45, 0.24, 0.16), (0.85, 1.05, 0.3, 0.16), (0.3, 1.1, 0.18, 0.24), (1.1, 0.3, 0.16, 0.24), (-0.3, 0.25, 0.3, 0.2))): m.face([at(u, v, 0.033), at(u + wd, v, 0.033), at(u + wd, v + hh, 0.033), at(u, v + hh, 0.033)], "paint#6b4a3e@0.15" if i else "paint#a3261f@0.15", n)
    m.text("STEAM AND TUNNELS", at(0, 0.07, 0.034), 0.09, BLACK, 0.002, right=r, fit=2.5)
    b.cork(12.6, -9.28, U, (0, -1), 2.2, 1.15, 51); m, at, r = b.hung(15.2, -9.28, U + 1.0, (0, -1), 1.5, 1.0, WOOD, "paint#6a5a44@0.3"); g = rnd(17)
    for j in range(5):
        for i in range(16):
            u, v = -0.66 + i * 0.088, 0.86 - j * 0.18; m.box(*[tuple(f(p, q) for p, q in zip(at(u - 0.006, v, 0.03), at(u + 0.006, v + 0.012, 0.05))) for f in (min, max)], BRASS)
            if next(g) < 0.72: m.beam(at(u, v, 0.045), at(u, v - 0.09, 0.045), 0.02, 0.004, (BRASS, STEEL)[int(next(g) * 2)], up=(0, -1, 0)); next(g) < 0.5 and m.beam(at(u, v - 0.03, 0.05), at(u + 0.01, v - 0.11, 0.05), 0.03, 0.003, (RED, YELLOW, "paint#3f6b93@0.2")[int(next(g) * 3)], up=(0, -1, 0))
    b.clock(20.55, -12.0, U, (-1, 0), 2.6, 0.18); b.waste(8.0, -12.0, U); b.waste(17.9, -13.2, U); put(kit, "cabinet.files", 19.9, -10.6, 1.4, 0.5, U, 1.35, 1, (-1, 0), lambda m, w, d, hh: (m.box((-w / 2, -d / 2, -hh / 2), (w / 2, d / 2, hh / 2), GREY, "z-"), [m.box((-w / 2 + i * w / 3 + 0.02, -d / 2 - 0.012, -hh / 2 + 0.06 + k * 0.32), (-w / 2 + (i + 1) * w / 3 - 0.02, -d / 2, -hh / 2 + 0.36 + k * 0.32), "paint#747b7a@0.35", "y+") or m.box((-w / 2 + (i + 0.5) * w / 3 - 0.05, -d / 2 - 0.03, -hh / 2 + 0.24 + k * 0.32), (-w / 2 + (i + 0.5) * w / 3 + 0.05, -d / 2 - 0.012, -hh / 2 + 0.26 + k * 0.32), STEEL, "y+") for i in range(3) for k in range(4)]), build="metalSheet")
    [b.chair(20.0, -14.6 + i * 0.62, U, -PI / 2, seat="canvas#3c4650@0.25") for i in range(3)]; b.poster(20.55, -14.0, U, (-1, 0), ("SHOPS CLOSED",), ("DEC 21 TO JAN 4", "EMERGENCIES CALL", "THE POWER PLANT")); m = b.on(19.3, -16.6, U); m.box((18.4, -17.4, U), (20.3, -16.3, U + 0.014), "canvas#3a3835@0.6", "z-")
    for x, y in ((9.4, -13.6), (15.2, -11.9), (18.9, -15.4), (12.0, -16.2)): b.lamp(x, y, t, 0.6, 1.2, "dispatch", 1300, 8, light=x != 12.0)
    # Crew room.
    put(kit, "lockers.crew", 9.85, -1.45, 2.3, 0.5, U, 1.95, 1, (0, -1), lambda m, w, d, hh: pl.lockers(m, w, d, hh, 5), build="metalSheet"); put(kit, "lockers.crew2", 7.0, -5.9, 3.4, 0.5, U, 1.95, 1, (1, 0), lambda m, w, d, hh: pl.lockers(m, w, d, hh, 9), build="metalSheet"); b.solid("locker.bench", 7.9, -7.2, 8.25, -4.7, U, U + 0.45, 1, WOOD, top=TOP)
    for i, x in enumerate((13.4, 15.3)): b.table(x, -4.6, U, 1.85, 0.85, top="paint#cfc7b4@0.25"); [b.chair(x + u, -4.6 + v, U, r, seat=("canvas#8a3f2d@0.25", "canvas#33506b@0.25", "paint#3a3c3c@0.25")[(i + k) % 3]) for k, (u, v, r) in enumerate(((-0.45, 0.72, 0.15), (0.5, 0.8, -0.2), (-0.4, -0.75, PI), (0.45, -0.7, PI + 0.3)))]
    m = b.on(14.4, -4.6, U); mug(m, 13.0, -4.5, U + 0.74); mug(m, 14.9, -4.8, U + 0.74, "paint#31506b@0.2"); m.box((15.4, -4.75, U + 0.74), (15.75, -4.5, U + 0.82), "lumber#b08d5c@0.3", "z-"); [m.face([(13.5 + i * 0.09, -4.5 - (i % 2) * 0.12, U + 0.743 + i * 0.0005), (13.57 + i * 0.09, -4.5 - (i % 2) * 0.12, U + 0.743 + i * 0.0005), (13.57 + i * 0.09, -4.4 - (i % 2) * 0.12, U + 0.743 + i * 0.0005), (13.5 + i * 0.09, -4.4 - (i % 2) * 0.12, U + 0.743 + i * 0.0005)], (PAPER, "paint#a3261f@0.1")[i % 3 == 0], (0, 0, 1)) for i in range(7)]
    put(kit, "counter.kitchen", 17.0, -1.5, 3.4, 0.62, U, 0.92, 1, (0, -1), lambda m, w, d, hh: (m.box((-w / 2, -d / 2 + 0.03, -hh / 2 + 0.08), (w / 2, d / 2, hh / 2 - 0.04), "paint#8d9a90@0.35"), m.box((-w / 2, -d / 2, hh / 2 - 0.04), (w / 2, d / 2, hh / 2), "paint#b9b2a0@0.25"), [m.box((-w / 2 + 0.03 + i * 0.68, -d / 2 + 0.012, -hh / 2 + 0.12), (-w / 2 + 0.67 + i * 0.68, -d / 2 + 0.03, hh / 2 - 0.08), "paint#7d8b81@0.35", "y+") or m.box((-w / 2 + 0.58 + i * 0.68, -d / 2, hh / 2 - 0.25), (-w / 2 + 0.6 + i * 0.68, -d / 2 + 0.012, hh / 2 - 0.13), STEEL, "y+") for i in range(5)], m.box((-0.3, -0.18, hh / 2 - 0.02), (0.3, 0.2, hh / 2 + 0.004), STEEL), m.box((-0.26, -0.14, hh / 2 + 0.004), (0.26, 0.16, hh / 2 + 0.006), "steel#55585a@0.3"), pl.pipe(m, [(0, 0.24, hh / 2), (0, 0.24, hh / 2 + 0.26), (0, 0.05, hh / 2 + 0.26), (0, 0.05, hh / 2 + 0.2)], 0.012, STEEL, 6)))
    m = b.on(16.6, -1.7, U); m.box((15.5, -1.75, U + 0.92), (16.0, -1.35, U + 1.22), BLACK, "z-"); m.box((15.53, -1.755, U + 0.95), (15.85, -1.75, U + 1.19), "paint#2c3236@0.05", "y+"); m.box((18.1, -1.65, U + 0.92), (18.35, -1.35, U + 1.3), BLACK, "z-"); m.lathe([(0.07, 0), (0.085, 0.1), (0.06, 0.16), (0, 0.16)], (18.22, -1.72, U + 0.94), "paint#3a2a1e@0.1", 10); [mug(m, 17.6 + i * 0.11, -1.4, U + 0.92, c) for i, c in enumerate((WHITE, GREEN, RED))]
    put(kit, "fridge.crew", 19.2, -1.5, 0.78, 0.7, U, 1.75, 1, (0, -1), lambda m, w, d, hh: (m.box((-w / 2, -d / 2, -hh / 2), (w / 2, d / 2, hh / 2), "paint#d3cfc3@0.3", "z-"), m.box((-w / 2, -d / 2 - 0.006, 0.28), (w / 2, -d / 2, 0.295), BLACK, "y+"), [m.box((w / 2 - 0.09, -d / 2 - 0.04, z), (w / 2 - 0.06, -d / 2, z + 0.4), STEEL) for z in (0.34, -0.2)], [m.box((-0.25 + i * 0.13, -d / 2 - 0.004, 0.05 + (i % 2) * 0.12), (-0.15 + i * 0.13, -d / 2, 0.17 + (i % 2) * 0.12), (PAPER, YELLOW, "paint#b9ccd0@0.1")[i], "y+") for i in range(3)]), build="metalSheet")
    m = b.on(20.2, -6.0, U)  # coats, yellow vests and hard hats on their hooks
    m.box((20.46, -8.4, U + 1.72), (20.55, -3.4, U + 1.82), WOOD)
    for i in range(9):
        y = -8.1 + i * 0.55; m.tube((20.47, y, U + 1.78), (20.36, y, U + 1.82), 0.01, IRON, 5)
        if i in (2, 6): continue
        c = ("paint#c9a227@0.25", "canvas#3d4a3c@0.35", "paint#d0602a@0.3", "canvas#4d3f31@0.4")[i % 4]; top, foot = U + 1.74, U + (0.95 if i % 2 else 1.08); m.grid([[(20.44 - 0.02 - 0.09 * math.sin(PI * k / 6) * (0.5 + j / 4), y - 0.2 * (0.35 + 0.65 * min(1, j / 1.5)) + 0.4 * (0.35 + 0.65 * min(1, j / 1.5)) * k / 6, top - (top - foot) * j / 4) for k in range(7)] for j in range(5)], c, (-1, 0, 0))
        if i % 2 == 0: m.lathe([(0.15, 0), (0.125, 0.02), (0.11, 0.09), (0.06, 0.13), (0, 0.14)], (20.4, y + 0.24, U + 1.84), (WHITE, YELLOW, "paint#33506b@0.25")[i % 3], 12)
    [m.box((20.15, -7.9 + i * 0.42, U), (20.45, -7.8 + i * 0.42, U + 0.24), "canvas#4a3a2a@0.6", "z-") or m.box((20.15, -7.75 + i * 0.42, U), (20.45, -7.65 + i * 0.42, U + 0.24), "canvas#4a3a2a@0.6", "z-") for i in range(6)]
    b.cork(6.7 + 0.0, -8.5 + 0.35, U, (1, 0), 0.9, 0.9, 61); b.poster(17.0, -9.12, U, (0, 1), ("SOFTBALL",), ("CREW 11  KITCHEN 9", "REMATCH IN APRIL")); b.clock(12.2, -9.12, U, (0, 1), 2.7, 0.17); b.waste(18.6, -2.1, U); [b.lamp(x, y, t, 0.6, 1.2, "crew", 1200, 8, light=k != 1) for k, (x, y) in enumerate(((9.6, -5.2), (13.4, -5.2), (17.2, -5.0)))]

    def sofa(m, w, d, hh): q = -hh / 2; c = "canvas#5b4a3a@0.45"; m.box((-w / 2, -d / 2 + 0.05, q + 0.08), (w / 2, d / 2, q + 0.28), c); [m.box((-w / 2 + 0.18 + i * (w - 0.36) / 3 + 0.01, -d / 2, q + 0.28), (-w / 2 + 0.18 + (i + 1) * (w - 0.36) / 3 - 0.01, d / 2 - 0.2, q + 0.44 - 0.03 * (i == 1)), ("canvas#6a5644@0.45", "canvas#5f4d3c@0.5")[i % 2]) for i in range(3)]; m.box((-w / 2, d / 2 - 0.22, q + 0.28), (w / 2, d / 2, hh / 2), c); [m.box((s_ * (w / 2 - 0.09) - 0.09, -d / 2, q + 0.08), (s_ * (w / 2 - 0.09) + 0.09, d / 2 - 0.1, q + 0.6), c) for s_ in (-1, 1)]; m.box((0.2, -d / 2 + 0.1, q + 0.445), (0.75, d / 2 - 0.3, q + 0.47), "canvas#c9b98e@0.3")
    put(kit, "sofa.crew", 15.6, -8.55, 2.1, 0.9, U, 0.82, 1, (0, 1), sofa, build="drywall"); m, at, r = b.hung(14.75, -9.12, U + 1.75, (0, 1), 1.1, 0.64, BLACK, "paint#1a1d20@0.05", 0.07); m = b.on(15.6, -7.4, U); b.table(15.6, -7.45, U, 1.1, 0.5, 0.42, WOOD); papers(m, 15.3, -7.6, U + 0.42, 88, 3); mug(m, 15.95, -7.4, U + 0.42, GREEN)
    def cans(m, w, d, hh): m.box((-w / 2, -d / 2, -hh / 2), (w / 2, d / 2, hh / 2), "paint#7a2a30@0.25", "z-"); m.box((-w / 2 + 0.05, -d / 2 - 0.012, -0.15), (w / 2 - 0.2, -d / 2, hh / 2 - 0.1), "paint#e9e2cf@0.05!0.15", "y+"); m.text("COLD DRINKS", (-0.075, -d / 2 - 0.013, 0.45), 0.09, "paint#7a2a30@0.1", 0.003, fit=w - 0.28); [m.box((w / 2 - 0.16, -d / 2 - 0.015, hh / 2 - 0.3 - i * 0.09), (w / 2 - 0.05, -d / 2, hh / 2 - 0.24 - i * 0.09), (RED, GREEN, WHITE, YELLOW, "paint#33506b@0.25")[i % 5], "y+") for i in range(7)]; m.box((-0.25, -d / 2 - 0.004, -hh / 2 + 0.2), (0.15, -d / 2, -hh / 2 + 0.42), BLACK, "y+")
    put(kit, "machine.cans", 13.35, -8.7, 0.85, 0.75, U, 1.8, 1, (0, 1), cans, build="metalSheet")
    # ---- The joiners' shop, 2.3 m higher: benches under the street windows, the saw in the middle, doors of the campus waiting for repair.
    for i, x in enumerate((-10.3, -13.6)): put(kit, f"bench.j{i}", x, -17.0, 2.7, 0.8, W, 0.88, 1, (0, 1), lambda m, w, d, hh, i=i: pl.bench(m, w, d, hh, 21 + i))
    def saw(m, w, d, hh):
        q = -hh / 2; m.box((-0.4, -0.4, q), (0.4, 0.4, hh / 2 - 0.05), "paint#5b7d6b@0.35", "z-"); m.box((-w / 2, -d / 2, hh / 2 - 0.05), (w / 2, d / 2, hh / 2), STEEL); [m.beam((u, v, q), (u, v, hh / 2 - 0.05), 0.05, 0.05, IRON) for u in (-w / 2 + 0.08, w / 2 - 0.08) for v in (-d / 2 + 0.08, d / 2 - 0.08)]; m.tube((-0.004, 0, hh / 2 - 0.02), (0.004, 0, hh / 2 - 0.02), 0.13, "steel#9a9c9c@0.1", 22); m.box((0.35, -d / 2 - 0.05, hh / 2), (0.41, d / 2 + 0.05, hh / 2 + 0.07), "paint#5b7d6b@0.35"); m.box((-0.75, -0.3, hh / 2), (-0.1, 0.9, hh / 2 + 0.022), "planks#b08d5c@0.2")
    put(kit, "machine.saw", -9.4, -10.2, 2.1, 1.1, W, 0.9, 1, (0, -1), saw, build="steelDeck"); m = b.on(-9.4, -10.2, W); r = rnd(6); [pl.coal(m, x, y, W, rx, ry, hh, k, "lumber#b89a68@0.2", 0) for k, (x, y, rx, ry, hh) in enumerate(((-9.1, -9.3, 0.8, 0.5, 0.16), (-8.5, -11.0, 0.5, 0.4, 0.07), (-11.0, -16.2, 0.6, 0.3, 0.05)))]
    def timber(m, w, d, hh):
        g = rnd(31)
        for u in (-w / 2 + 0.1, 0, w / 2 - 0.1): m.box((u - 0.04, d / 2 - 0.08, -hh / 2), (u + 0.04, d / 2, hh / 2), WOOD, "z-"); [m.box((u - 0.04, -d / 2, -hh / 2 + 0.25 + k * 0.55), (u + 0.04, d / 2, -hh / 2 + 0.32 + k * 0.55), WOOD) for k in range(4)]
        for k in range(4):
            v, z = -d / 2 + 0.03, -hh / 2 + 0.32 + k * 0.55
            while v < d / 2 - 0.12: s_ = 0.05 + 0.13 * next(g); e = 0.02 + 0.03 * next(g); [m.box((-w / 2 - 0.2 * next(g), v, z + j * (e + 0.003)), (w / 2 + 0.25 * next(g), min(v + s_, d / 2 - 0.09), z + j * (e + 0.003) + e), ("planks#b3905f@0.25", "planks#9a7146@0.25", "planks#c4a878@0.2")[int(next(g) * 3)]) for j in range(1 + int(3 * next(g)))]; v += s_ + 0.012
    put(kit, "rack.timber", -12.1, -7.2, 4.6, 0.8, W, 2.3, 1, (1, 0), timber); m = b.on(-6.6, -8, W)
    # Doors against the east wall, one with the number of its room.
    for i in range(6): x = -5.98 - i * 0.10; m.beam((x - 0.32, -5.35 + i * 0.05, W + 0.03), (x, -5.35 + i * 0.05, W + 2.04), 0.92, 0.045, ("planks#8d6540@0.2", "paint#d9d2c0@0.25", "planks#6a4529@0.2", "paint#5d6b63@0.3", "planks#8d6540@0.2", "paint#d9d2c0@0.25")[i], up=(1, 0, 0.16))
    m.text("OM 114", (-6.75, -5.12, W + 1.35), 0.09, "paint#33302b@0.2", 0.004, right=(0, -1, 0), up=(0.155, 0, 0.988), fit=0.7)
    def horse(m, w, d, hh):
        for u in (-w / 2 + 0.3, w / 2 - 0.3): m.beam((u, -0.4, hh / 2 - 0.12), (u, 0.4, hh / 2 - 0.12), 0.06, 0.09, "planks#a98a5d@0.3"); [m.beam((u + o * 0.16, v, -hh / 2), (u, v * 0.85, hh / 2 - 0.16), 0.05, 0.04, "planks#a98a5d@0.3", up=(0, 1, 0)) for v in (-0.36, 0.36) for o in (-1, 1)]
        m.box((-w / 2, -d / 2, hh / 2 - 0.07), (w / 2, d / 2, hh / 2 - 0.02), "planks#7a4d2c@0.2"); [m.box((-w / 2 + 0.16 + k * (w - 0.2) / 3, v, hh / 2 - 0.02), (-w / 2 + 0.16 + (k + 0.78) * (w - 0.2) / 3, v + d * 0.34, hh / 2 - 0.012), "planks#8f6038@0.15", "z-") for k in range(3) for v in (-d / 2 + 0.08, d / 2 - 0.08 - d * 0.34)]; m.lathe([(0.06, 0), (0.06, 0.13), (0.05, 0.13), (0, 0.11)], (0.7, 0.1, hh / 2), "paint#6a3a22@0.3", 10); m.box((0.3, -0.15, hh / 2), (0.42, -0.08, hh / 2 + 0.05), "lumber#c2a06a@0.3")
    put(kit, "horses", -8.7, -6.4, 2.1, 0.92, W, 0.86, 1, (0, -1), horse); pl.tools(b, -5.8, -9.0, W, (-1, 0), 2.6, 1.15, 1.0, 11); put(kit, "bench.glue", -6.25, -9.0, 2.6, 0.75, W, 0.88, 1, (-1, 0), lambda m, w, d, hh: pl.bench(m, w, d, hh, 27, vice=False))
    def paints(m, w, d, hh):
        m.box((-w / 2, d / 2 - 0.02, -hh / 2), (w / 2, d / 2, hh / 2), RED); g = rnd(44)
        for u in (-w / 2, w / 2 - 0.02): m.box((u, -d / 2, -hh / 2), (u + 0.02, d / 2, hh / 2), RED, "z-")
        for k in range(5): z = -hh / 2 + 0.06 + k * (hh - 0.08) / 4.4; m.box((-w / 2, -d / 2, z), (w / 2, d / 2, z + 0.02), RED); [m.lathe([(0.075, 0), (0.075, 0.17), (0.07, 0.18), (0.06, 0.17), (0, 0.17)], (-w / 2 + 0.12 + j * 0.17, -d / 2 + 0.12 + (j % 2) * 0.05, z + 0.02), (STEEL, "paint#c9bfa4@0.25", "paint#501214@0.25", "paint#7d8b81@0.25", STEEL)[int(next(g) * 5)], 10) for j in range(int(w / 0.17) - 1) if next(g) < 0.8] if k < 4 else None
    put(kit, "cabinet.paint", -7.3, -2.7, 1.5, 0.42, W, 1.9, 1, (0, -1), paints, build="metalSheet")
    # The locksmith's corner in the west nook, behind a mesh wall.
    def mesh_wall(m, w, d, hh): [m.box((u - 0.02, -0.02, -hh / 2), (u + 0.02, 0.02, hh / 2), GREY, "z-") for u in (-w / 2 + 0.02, 0, w / 2 - 0.02)]; [m.box((-w / 2, -0.015, z - 0.015), (w / 2, 0.015, z + 0.015), GREY) for z in (-hh / 2 + 0.05, 0, hh / 2 - 0.02)]; [m.box((-w / 2 + i * 0.1, -0.004, -hh / 2), (-w / 2 + i * 0.1 + 0.006, 0.004, hh / 2), STEEL, "z- z+") for i in range(int(w / 0.1))]; [m.box((-w / 2, -0.004, -hh / 2 + i * 0.1), (w / 2, 0.004, -hh / 2 + i * 0.1 + 0.006), STEEL, "x- x+") for i in range(int(hh / 0.1))]
    put(kit, "cage.a", -13.1, -16.5, 1.9, 0.05, W, 2.4, 1, (1, 0), mesh_wall, build="railing", kind="rail"); put(kit, "cage.b", -13.1, -13.5, 1.2, 0.05, W, 2.4, 1, (1, 0), mesh_wall, build="railing", kind="rail"); put(kit, "bench.keys", -17.6, -15.2, 3.2, 0.7, W, 0.9, 1, (1, 0), lambda m, w, d, hh: pl.bench(m, w, d, hh, 33)); m = b.on(-17.6, -15.2, W); m.box((-17.75, -14.2, W + 0.9), (-17.4, -13.9, W + 1.14), GREEN, "z-"); m.tube((-17.45, -14.12, W + 1.18), (-17.45, -13.98, W + 1.18), 0.05, STEEL, 14)
    m, at, r = b.hung(-15.6, -12.9, W + 0.15, (0, -1), 1.0, 1.3, WOOD, "paint#8c7f5e@0.4"); g = rnd(71)
    for j in range(9):
        for i in range(12): u, v = -0.42 + i * 0.076, 1.2 - j * 0.13; next(g) < 0.9 and m.beam(at(u, v, 0.04), at(u, v - 0.075, 0.04), 0.022, 0.006, (BRASS, STEEL, BRASS)[int(next(g) * 3)], up=(0, -1, 0))
    b.chair(-16.5, -15.4, W, -PI / 2 + 0.4, seat="canvas#4d3f31@0.4"); m = b.on(-7.5, -3.5, W); pl.lean(m, (-11.6, -3.1, W), (-11.5, -2.42, W + 1.4), "broom"); pl.steps_loose(b.on(-11.6, -4.0, W), -11.5, -3.9, W, 0.9, 2.2); pl.extinguisher(b, -5.8, -16.4, W, (-1, 0)); b.cork(-5.8, -11.5, W, (-1, 0), 1.2, 1.0, 81)
    for i, (x, y) in enumerate(((-9.4, -14.0), (-9.4, -8.6), (-9.4, -4.2), (-16.0, -15.2))): lamp(x, y, 6.88, 1.2, circuit="joiners", candela=1900, radius=10)
    m = b.above(-8.7, -3.0, W + 1); m.box((-8.78, -3.4, 6.55), (-8.62, -1.95, 6.8), IRON); pl.chain(m, (-8.7, -2.5, 6.55), (-8.7, -2.5, W + 2.1), 0.1, 0.011)



# ---- Outside: paving that takes up the difference to the hill, and what stands against the walls.
WALK, GUTTER, YARD = "concrete#a79f90@0.5", "concreteWorn#8d877b@0.65", "gravelRoof#857b69@0.7"


def on_roof(kit, x, y): return next(p.name for p in kit.panels if p.kind == "roof" and p.name.startswith(("roof.s.", "roof.j.", "roof.p.")) and abs(p.center[0] - x) <= p.props["size"][0] / 2 and abs(p.center[1] - y) <= p.props["size"][1] / 2)


def vents(kit):
    """What stands on the flat roofs, each piece on the sheet below it."""
    def cowl(m, w, d, h): m.box((-w / 2, -d / 2, -h / 2), (w / 2, d / 2, -h / 2 + 0.2), "membrane#7f4636@0.6", "z-"); m.lathe([(w * 0.3, -h / 2 + 0.2), (w * 0.3, h / 2 - 0.28), (w * 0.48, h / 2 - 0.24), (w * 0.48, h / 2 - 0.12), (0, h / 2)], (0, 0, 0), "seamMetal#8f9694@0.5", 14)
    def light(m, w, d, h): m.box((-w / 2, -d / 2, -h / 2), (w / 2, d / 2, h / 2 - 0.16), "paint#6b6f69@0.5", "z-"); [m.face([(-w / 2, s * d / 2, h / 2 - 0.16), (w / 2, s * d / 2, h / 2 - 0.16), (w / 2, 0, h / 2), (-w / 2, 0, h / 2)], "paint#93a3a2@0.3", (0, s, 1)) for s in (-1, 1)]; [m.beam((u, s * d / 2, h / 2 - 0.15), (u, 0, h / 2 + 0.01), 0.04, 0.03, "paint#6b6f69@0.5") for s in (-1, 1) for u in (-w / 2, -w / 6, w / 6, w / 2)]
    def unit(m, w, d, h): m.box((-w / 2, -d / 2, -h / 2 + 0.12), (w / 2, d / 2, h / 2), "paint#a9a89c@0.45"); m.box((-w / 2, -d / 2 + 0.1, -h / 2), (w / 2, -d / 2 + 0.2, -h / 2 + 0.12), WOOD); m.box((-w / 2, d / 2 - 0.2, -h / 2), (w / 2, d / 2 - 0.1, -h / 2 + 0.12), WOOD); [m.box((-w / 2 + 0.1, -d / 2 - 0.02, -h / 2 + 0.25 + k * 0.1), (w / 2 - 0.1, -d / 2, -h / 2 + 0.3 + k * 0.1), "paint#6e706a@0.4", "y+") for k in range(int((h - 0.4) / 0.1))]; m.lathe([(0.3, h / 2), (0.3, h / 2 + 0.05), (0.05, h / 2 + 0.05)], (0, 0, 0), BLACK, 14)
    for i, (x, y, w, d, hh, z, f) in enumerate(((-8.2, -13.6, 0.8, 0.8, 1.0, 7.2, cowl), (-10.6, -7.6, 1.6, 1.1, 0.6, 7.2, light), (-15.4, -15.6, 0.7, 0.7, 0.9, 7.2, cowl), (1.2, -10.8, 2.0, 1.2, 0.65, 5.4, light), (9.6, -6.6, 2.0, 1.2, 0.65, 5.4, light), (15.0, -12.4, 1.6, 1.1, 1.1, 5.4, unit), (17.4, -5.0, 0.8, 0.8, 0.95, 5.4, cowl), (3.6, -5.6, 0.7, 0.7, 0.9, 5.4, cowl), (12.4, 3.6, 0.7, 0.7, 0.85, 0.25, cowl))): put(kit, f"roof.piece{i}", x, y, w, d, z, hh, 3, (0, -1), f, build="metalSheet", supports=on_roof(kit, x, y), outside=True)


def paving(site):
    """Which earth has to go, and the slabs that cover the ditches. Rects are (x0, y0, x1, y1, highest earth)."""
    site.fit([(-13.4, -1.8, 4.9, 18.6, L - 0.45), (4.6, 4.5, 7.6, 7.1, L - 0.45), (5.0, -0.5, 8.4, 3.0, L - 0.45), (7.8, -0.6, 17.0, 7.1, P - 0.45), (-13.4, -1.6, -7.2, 9.0, PIT - 0.4), (-19.8, 0.9, -13.3, 3.5, PIT - 0.4),
              (-21.5, -1.9, -13.5, 6.1, U - 0.6), (-18.4, -17.7, -5.4, -12.6, W - 0.5), (-12.9, -12.6, -5.4, -2.0, W - 0.5), (-5.4, -17.7, 20.8, -0.9, U - 0.65)])


def yard(h, site, f):
    kit, b, s = h.kit, h.inside, h.street; vents(kit); paving(site); a, g = site.apron, lambda x, y: site.natural(x, y) + 0.05
    def walk(name, p, q, wide, over, at_doors=None, step=2.2, side=GUTTER):
        """Follows the wall; at a door it meets the sill instead of the hill."""
        l = math.dist(p, q); d = ((q[0] - p[0]) / l, (q[1] - p[1]) / l); level = (lambda t: (lambda v: at_doors(*v) if at_doors(*v) is not None else g(*v))((p[0] + d[0] * t, p[1] + d[1] * t))) if at_doors else None; return a(name, p, q, wide, over, side, step, 0.05, level)
    walk("walk.s", (23.2, -17.9), (-20.75, -17.9), 2.2, WALK, lambda x, y: U + 0.015 if abs(x - 19.35) < 1.5 else W + 0.015 if abs(x + 7.15) < 1.6 else None)
    walk("yard.n", (-15.7, 18.7), (7.2, 18.7), 2.4, YARD, lambda x, y: L + 0.015 if -13.6 < x < 5.1 else None)
    walk("way.w", (-13.5, 8.27), (-13.5, 18.7), 2.2, GUTTER, step=1.8); walk("way.e", (5, 18.7), (5, 9.4), 2.2, GUTTER, step=1.8); walk("way.pn", (5, 7.2), (19.55, 7.2), 2.2, GUTTER)
    walk("way.pe", (17.15, 7.2), (17.15, -0.7), 2.4, WALK, lambda x, y: P + 0.015 if 1.5 < y < 5 else None, 2.63); walk("way.en", (19.55, -0.7), (23.2, -0.7), 2.2, GUTTER); walk("way.ee", (21, -0.7), (21, -17.9), 2.2, GUTTER)
    walk("way.cw", (-21.7, -2.05), (-21.7, 6.27), 2.2, WALK, lambda x, y: U + 0.015 if 0.5 < y < 4 else None, 2.08); walk("way.cn", (-23.9, 6.27), (-13.5, 6.27), 2.0, GUTTER, step=2.1); walk("way.cs", (-13.0, -2.05), (-23.9, -2.05), 2.2, GUTTER)
    walk("way.jw", (-18.55, -17.9), (-18.55, -12.45), 2.2, GUTTER); walk("way.jn", (-20.75, -12.45), (-13.0, -12.45), 2.2, GUTTER, step=2.0); walk("way.ji", (-13.0, -10.25), (-13.0, -4.25), 2.2, GUTTER, step=2.0)

    # The street front: the stone of 1915 over the joiners' door, painted letters on the brick, a hood of tile over the way in to the stores.
    south, stores = f["shop_s"], f["store_s"]; r = (-1, 0, 0)
    m = south.at(1.75, 1); m.box((0.45, 0, 6.05), (3.05, 0.06, 6.95), "stucco#c9bb9d@0.5", "y-"); m.box((0.53, 0.06, 6.13), (2.97, 0.075, 6.87), "stucco#bfb091@0.5", "y-"); m.text("BOILER HOUSE", (1.75, 0.076, 6.52), 0.24, "stucco#5b5040@0.5", 0.006, right=r, fit=2.2, font="serif"); m.text("1915", (1.75, 0.076, 6.2), 0.24, "stucco#5b5040@0.5", 0.006, right=r, fit=2.2, font="serif")
    for i, words in enumerate(("FACILITIES", "SHOPS")): m = stores.at((8.25, 11.55)[i], 1); m.text(words, ((8.25, 11.55)[i], 0.004, 5.35), 0.34, "paint#d5cbb2@0.7", 0.002, right=r, fit=2.9)
    x0, x1 = 17.9, 20.8; wall = stores.name_at(1.65, 1)
    for p in kit.slope("hood", [(x0, -17.92, 4.8), (x1, -17.92, 4.8), (x1, -19.25, 4.25), (x0, -19.25, 4.25)], "trussTile", 1, "clayTile#a9563b@0.45", step=(3.0, 2.0), thickness=0.12, back="planks#6f5a43@0.55"): p.props["supports"] = wall
    m = stores.at(1.65, 1)
    for u in (0.45, 2.85): m.beam((u, 0.02, 3.55), (u, 1.1, 4.1), 0.1, 0.12, WOOD, up=(1, 0, 0)); m.box((u - 0.05, 0, 3.45), (u + 0.05, 0.12, 4.55), WOOD, "y-"); m.beam((u, 0.0, 4.12), (u, 1.25, 4.12), 0.1, 0.12, WOOD, up=(1, 0, 0))

    # Things that stand about: the sign and a lamp on the street, scrap and pallets in the yard, bottles in their cage, the salt spreader by the coal store.
    s.totem(13.2, -21.6, g(13.2, -21.6) - 0.05, 0.0, "FACILITIES", ("OLD BOILER PLANT", "SHOPS, STORES, KEYS", "DELIVERIES NORTH YARD")); s.lamp(-3.2, -20.9, g(-3.2, -20.9) - 0.05); s.bin(16.6, -18.6, g(16.6, -18.6)); s.bench(9.9, -18.55, g(9.9, -18.55), PI)
    def skip_(m, w, d, hh):
        q = -hh / 2; c = "paint#3f5a4a@0.55"; lo, hi = w / 2 - 0.35, w / 2
        for o in (1, -1): [m.quad((-lo, v * d / 2, q + 0.12), (lo, v * d / 2, q + 0.12), (hi, v * d / 2, hh / 2), (-hi, v * d / 2, hh / 2), c, (0, v * o, 0)) for v in (-1, 1)]; [m.quad((u * lo, -d / 2, q + 0.12), (u * lo, d / 2, q + 0.12), (u * hi, d / 2, hh / 2), (u * hi, -d / 2, hh / 2), c, (u * o, 0, 0)) for u in (-1, 1)]
        for v in (-1, 1): m.box((-hi - 0.04, v * d / 2 - 0.05, hh / 2 - 0.1), (hi + 0.04, v * d / 2 + 0.05, hh / 2), c); [m.box((u - 0.04, v * d / 2 - 0.06, q + 0.12), (u + 0.04, v * d / 2 + 0.06, hh / 2 - 0.1), c, "z- z+") for u in (-1.0, 0, 1.0)]
        for u in (-1, 1): m.box((u * hi - 0.05, -d / 2, hh / 2 - 0.1), (u * hi + 0.05, d / 2, hh / 2), c)
        m.face([(-hi + 0.1, -d / 2, hh / 2 - 0.35), (hi - 0.1, -d / 2, hh / 2 - 0.35), (hi - 0.1, d / 2, hh / 2 - 0.35), (-hi + 0.1, d / 2, hh / 2 - 0.35)], "gravelRoof#5c5046@0.9", (0, 0, 1)); r = rnd(77)
        for i in range(16): u, v, t = (next(r) - 0.5) * (w - 1.0), (next(r) - 0.5) * (d - 0.5), next(r) * PI; e = 0.3 + 0.45 * next(r); m.beam((u - e * math.cos(t), v - 0.4 * e * math.sin(t), hh / 2 - 0.32), (u + e * math.cos(t), v + 0.4 * e * math.sin(t), hh / 2 - 0.05 + 0.3 * next(r)), 0.05 + 0.1 * next(r), 0.04, (RUST, IRON, WOOD, "lumber#a98a5d@0.4", GREY)[int(next(r) * 5)])
    put(kit, "yard.skip", -10.6, 22.6, 3.4, 1.7, g(-10.6, 23) - 0.02, 1.45, 0, (0, 1), skip_, build="metalSheet", outside=True)
    def pallets(m, w, d, hh):
        for k in range(int(hh / 0.145)):
            z = -hh / 2 + k * 0.145; t = 0.03 * math.sin(k * 2.3); [m.box((-w / 2 + t, v - 0.05, z + 0.02), (w / 2 + t, v + 0.05, z + 0.11), "lumber#94764c@0.5") for v in (-d / 2 + 0.05, 0, d / 2 - 0.05)]; [m.box((-w / 2 + t + i * w / 6.2, -d / 2, z + 0.11), (-w / 2 + t + i * w / 6.2 + 0.11, d / 2, z + 0.13), "lumber#a5875b@0.5") for i in range(7)]
    put(kit, "yard.pallets1", 3.4, 20.0, 1.2, 1.0, g(3.4, 20), 1.16, 0, (0, 1), pallets, outside=True); put(kit, "yard.pallets2", 4.7, 20.1, 1.2, 1.0, g(4.7, 20.1), 0.58, 0, (0.1, 1), pallets, outside=True)
    def cage(m, w, d, hh):
        [m.box((u - 0.025, v - 0.025, -hh / 2), (u + 0.025, v + 0.025, hh / 2), YELLOW, "z-") for u in (-w / 2, 0, w / 2) for v in (-d / 2, d / 2)]; [m.box((-w / 2, v - 0.015, z), (w / 2, v + 0.015, z + 0.03), YELLOW) for v in (-d / 2, d / 2) for z in (-hh / 2 + 0.1, 0, hh / 2 - 0.03)]; [m.box((u - 0.015, -d / 2, z), (u + 0.015, d / 2, z + 0.03), YELLOW) for u in (-w / 2, w / 2) for z in (-hh / 2 + 0.1, 0, hh / 2 - 0.03)]; m.box((-w / 2, -d / 2, hh / 2), (w / 2, d / 2, hh / 2 + 0.03), "corrugated#8e9693@0.5")
        [pl.bottle(m, -w / 2 + 0.22 + i * 0.32, -0.12 + (i % 2) * 0.24, -hh / 2 + 0.02, ("paint#39524a@0.35", "paint#7e2a22@0.35", "paint#5d6a70@0.35")[i % 3]) for i in range(int(w / 0.32))]
    put(kit, "yard.bottles", -7.4, 19.25, 1.9, 0.75, L - 0.02, 1.75, 0, (0, 1), cage, build="metalSheet", outside=True)
    for i, (x, y) in enumerate(((18.9, 6.2), (18.9, 0.4))): s.bollard(x, y, g(x, y) - 0.05)
    def spreader(m, w, d, hh): q = -hh / 2; m.lathe([(0.12, q + 0.42), (0.42, hh / 2 - 0.05), (0.42, hh / 2), (0.36, hh / 2), (0.1, q + 0.5)], (0, 0, 0), "paint#d0602a@0.4", 12); m.face([(0.33 * math.cos(i * 0.785), 0.33 * math.sin(i * 0.785), hh / 2 - 0.09) for i in range(8)], "paint#d8d6cc@0.3", (0, 0, 1)); [m.tube((sg * 0.3, 0, q + 0.2), (sg * 0.38, 0, q + 0.2), 0.2, BLACK, 14) for sg in (-1, 1)]; m.tube((-0.3, 0, q + 0.2), (0.3, 0, q + 0.2), 0.02, STEEL, 6); [m.beam((sg * 0.2, 0.1, q + 0.3), (sg * 0.2, 0.75, hh / 2 + 0.1), 0.035, 0.035, IRON) for sg in (-1, 1)]; m.beam((-0.22, 0.75, hh / 2 + 0.1), (0.22, 0.75, hh / 2 + 0.1), 0.04, 0.04, BLACK)
    put(kit, "yard.spreader", -22.5, 5.6, 0.85, 0.85, g(-22.5, 5.6), 0.95, 0, (-1, 0), spreader, build="metalSheet", outside=True)
    army(h, site, f, g); places(kit); far(h)


# ---- The army's forge and armoury: set `occupied`, its fires on the circuit `occupied`.
EMBER, FLAME, ASH = "paint#ff6a18@0!1.4", "paint#ffb347@0!1.8", "gravelRoof#2a2624@0.9"
HILT, BLADE = "canvas#3c2a1c@0.4", "steel#b4b6b4@0.15"


def embers(m, w, d, z, seed=1, n=40):
    m.face([(-w / 2, -d / 2, z), (w / 2, -d / 2, z), (w / 2, d / 2, z), (-w / 2, d / 2, z)], ASH, (0, 0, 1)); r = rnd(seed)
    for _ in range(n):
        a, e, t = next(r) * 2 * PI, math.sqrt(next(r)), next(r); u, v, s = e * math.cos(a) * w * 0.46, e * math.sin(a) * d * 0.46, 0.035 + 0.04 * next(r); top = z + 0.14 * (1 - e) + s
        m.box((u - s, v - s, z), (u + s, v + s, top), EMBER if e < 0.55 or t < 0.2 else COAL, "z-")


def spears(m, w, d, hh, n=9, high=2.5):
    """A timber rack with spears leaning in their notches."""
    q = -hh / 2; [m.box((sg * w / 2 - 0.05, -d / 2, q), (sg * w / 2 + 0.05, d / 2, q + 0.1), WOOD, "z-") or m.box((sg * w / 2 - 0.05, -0.05 + d / 2 - 0.1, q + 0.1), (sg * w / 2 + 0.05, d / 2, hh / 2), WOOD) for sg in (-1, 1)]; m.box((-w / 2, d / 2 - 0.14, hh / 2 - 0.12), (w / 2, d / 2 - 0.04, hh / 2 - 0.02), WOOD); m.box((-w / 2, -d / 2, q + 0.03), (w / 2, -d / 2 + 0.12, q + 0.1), WOOD)
    for i in range(n):
        u = -w / 2 + w * (i + 0.7) / (n + 0.4); foot, k = (u, -d / 2 + 0.17, q + 0.02), high + 0.06 * math.sin(i * 2.1); lean = math.atan2(d - 0.36, hh - 0.1); tip = (u, foot[1] + k * math.sin(lean), foot[2] + k * math.cos(lean)); m.tube(foot, tip, 0.016, "lumber#8f734b@0.35", 6); at = lambda t, o=0.0: (u + o, tip[1] + t * math.sin(lean), tip[2] + t * math.cos(lean))
        for sg in (1, -1): m.face([at(-0.08), at(0.06, 0.035), at(0.3), at(0.06, -0.035)], BLADE, (0, -sg, 0.1))
        m.tube(at(-0.1), at(0.04), 0.021, IRON, 6)


def sword(m, at, along, side):
    """Point at `at + along`, hilt behind."""
    l = math.sqrt(sum(v * v for v in along)); d = tuple(v / l for v in along); p = lambda t, o=0.0: tuple(at[i] + d[i] * t + side[i] * o for i in range(3)); n = (d[1] * side[2] - d[2] * side[1], d[2] * side[0] - d[0] * side[2], d[0] * side[1] - d[1] * side[0])
    for sg in (1, -1): m.face([p(0, -0.026), p(l * 0.86, -0.02), p(l), p(l * 0.86, 0.02), p(0, 0.026)], BLADE, tuple(sg * v for v in n))
    m.beam(p(0, -0.1), p(0, 0.1), 0.03, 0.022, IRON); m.tube(p(-0.17), p(0), 0.017, HILT, 6); m.lathe([(0, -0.022), (0.028, 0), (0, 0.022)], p(-0.19), BRASS, 7)


def shield(m, at, n, r, tone):
    """A round one with an iron rim and the sun of the king."""
    pl.disc(m, at, n, r, tone, 18); pl.hoop(m, tuple(a + 0.01 * b for a, b in zip(at, n)), n, r - 0.02, 0.022, IRON, 18); pl.disc(m, tuple(a + 0.03 * b for a, b in zip(at, n)), n, r * 0.28, "paint#c99a33@0.25", 14)


def army(h, site, f, g):
    kit, b, s = h.kit, h.inside, h.street; SET = "occupied"; fire = lambda p, c, r, **k: kit.light(p, "#ff8a3c", c, r, SET, **k)
    own = lambda name, x, y, w, d, z, hh, face, fill, storey=0, **k: put(kit, f"occ.{name}", x, y, w, d, z, hh, storey, face, fill, set_=SET, **{"build": "concrete", **k})
    # The hearth of loose bricks with its hood of roof metal, bellows made from a leaf blower's bag, and the anvil in reach.
    def hearth(m, w, d, hh):
        q = -hh / 2
        for k in range(6):
            z = q + k * 0.135; o = 0.11 if k % 2 else 0.0
            for v0, v1 in ((-d / 2, -d / 2 + 0.2), (d / 2 - 0.2, d / 2)): u = -w / 2 + o; [m.box((max(-w / 2, u + i * 0.235), v0, z), (min(w / 2, u + i * 0.235 + 0.225), v1, z + 0.128), ("brickRed#8a4a37@0.5", "brickOld#6e4434@0.6", "brickTan#a98f6b@0.5")[(i * 3 + k * 5) % 4 % 3], "z-") for i in range(-1, int(w / 0.235) + 1) if u + i * 0.235 + 0.225 > -w / 2 and u + i * 0.235 < w / 2 - 0.02]
            [m.box((u0, -d / 2 + 0.2, z), (u0 + 0.2, d / 2 - 0.2, z + 0.128), ("brickOld#6e4434@0.6", "brickRed#8a4a37@0.5")[k % 2], "z- y- y+") for u0 in (-w / 2, w / 2 - 0.2)]
        embers(m, w - 0.4, d - 0.4, hh / 2 - 0.1, 5, 70); [m.beam((-0.2 + i * 0.16, -0.75, hh / 2 + 0.06), (-0.1 + i * 0.1, 0.05, hh / 2 + 0.02), 0.035, 0.012, IRON) for i in range(3)]; m.beam((0.42, -0.72, hh / 2 + 0.07), (0.3, 0.0, hh / 2 + 0.05), 0.035, 0.012, EMBER)
        for sg in (-1, 1): m.beam((sg * (w / 2 - 0.08), d / 2 - 0.08, hh / 2), (sg * (w / 2 - 0.08), d / 2 - 0.08, hh / 2 + 1.0), 0.05, 0.05, RUST)
        lo, hi = hh / 2 + 0.95, hh / 2 + 1.7; ring = [(-w / 2, -d / 2), (w / 2, -d / 2), (w / 2, d / 2), (-w / 2, d / 2)]; top = [(u * 0.2, v * 0.25 + 0.1) for u, v in ring]
        for i in range(4): j = (i + 1) % 4; n = (ring[i][0] + ring[j][0], ring[i][1] + ring[j][1], 0.4); [m.quad((*ring[i], lo), (*ring[j], lo), (*top[j], hi), (*top[i], hi), "corrugated#6d5b4d@0.8", tuple(o * v for v in n)) for o in (1, -1)]
        pl.pipe(m, [(0, 0.1, hi - 0.05), (0, 0.1, hi + 1.6), (0, 0.9, hi + 2.2)], 0.14, "corrugated#6d5b4d@0.8", 10, 0.8)
    own("hearth", -6.4, 6.3, 1.7, 1.3, L, 0.85, (1, 0), hearth, build="brick"); fire((-6.0, 6.3, L + 1.35), 2600, 11); kit.light((-6.4, 6.3, L + 1.0), "#ff5a1c", 700, 5, SET)
    def bellows(m, w, d, hh): q = -hh / 2; [m.beam((sg * 0.25, v, q), (sg * 0.25, v, hh / 2 - 0.15), 0.07, 0.07, WOOD) for sg in (-1, 1) for v in (-d / 2 + 0.1, d / 2 - 0.1)]; [m.lathe([(0.3 - 0.02 * i, -0.02), (0.34 - 0.02 * i, 0.03), (0.3 - 0.02 * i, 0.08)], (0, 0.1, hh / 2 - 0.2 + i * 0.09), "canvas#5a3d28@0.4", 12) for i in range(4)]; m.lathe([(0.3, 0), (0.3, 0.04), (0, 0.04)], (0, 0.1, hh / 2 + 0.16), WOOD, 12); m.beam((0, 0.1, hh / 2 + 0.22), (0, -0.9, hh / 2 + 0.42), 0.04, 0.05, WOOD); pl.pipe(m, [(0.25, 0.1, hh / 2 - 0.2), (0.85, 0.1, hh / 2 - 0.2)], 0.05, IRON, 7)
    own("bellows", -6.55, 7.75, 0.8, 0.9, L, 0.9, (0, 1), bellows, build="woodPost"); own("anvil", -4.75, 6.2, 0.7, 0.55, L, 0.74, (1, 0), pl.anvil, build="concrete")
    def trough(m, w, d, hh): m.box((-w / 2, -d / 2, -hh / 2), (w / 2, d / 2, -hh / 2 + 0.08), RUST); [m.box(p0, p1, RUST, "z-") for p0, p1 in (((-w / 2, -d / 2, -hh / 2), (w / 2, -d / 2 + 0.03, hh / 2)), ((-w / 2, d / 2 - 0.03, -hh / 2), (w / 2, d / 2, hh / 2)), ((-w / 2, -d / 2, -hh / 2), (-w / 2 + 0.03, d / 2, hh / 2)), ((w / 2 - 0.03, -d / 2, -hh / 2), (w / 2, d / 2, hh / 2)))]; m.face([(-w / 2, -d / 2, hh / 2 - 0.09), (w / 2, -d / 2, hh / 2 - 0.09), (w / 2, d / 2, hh / 2 - 0.09), (-w / 2, d / 2, hh / 2 - 0.09)], "glass#1f2a2a@0.1", (0, 0, 1)); [sword(m, (-0.4 + i * 0.3, -0.1, hh / 2 + 0.3), (0.16, 0.08, -0.62), (0, 1, 0)) for i in range(3)]
    own("trough", -4.7, 7.7, 1.3, 0.55, L, 0.55, (0, 1), trough, build="metalSheet")
    def stone(m, w, d, hh): q = -hh / 2; m.tube((-0.06, 0, hh / 2 - 0.36), (0.06, 0, hh / 2 - 0.36), 0.36, "concrete#a39a86@0.4", 22); m.tube((-0.3, 0, hh / 2 - 0.36), (0.42, 0, hh / 2 - 0.36), 0.02, IRON, 6); m.beam((0.42, 0, hh / 2 - 0.36), (0.42, 0.18, hh / 2 - 0.2), 0.03, 0.03, IRON); [m.beam((sg * 0.2, v, q), (sg * 0.2, 0, hh / 2 - 0.34), 0.06, 0.06, WOOD, up=(1, 0, 0)) for sg in (-1, 1) for v in (-0.4, 0.4)]; m.box((-0.24, 0.35, q + 0.4), (0.24, 0.65, q + 0.45), WOOD); m.box((-0.03, 0.6, q), (0.03, 0.66, q + 0.4), WOOD)
    own("stone", -3.5, 9.3, 0.8, 1.2, L, 1.0, (0, -1), stone, build="woodPost")
    # Finished work: spears by the dozen, a table of swords, arrows in the barrels, shields and iron hats on what were pipe racks.
    own("spears1", -3.6, 3.4, 2.4, 0.7, L, 1.5, (0, 1), lambda m, w, d, hh: spears(m, w, d, hh, 13), build="woodPost"); own("spears2", -8.9, 9.4, 2.6, 0.7, L, 1.5, (0, 1), lambda m, w, d, hh: spears(m, w, d, hh, 14, 2.7), build="woodPost")
    def table(m, w, d, hh): m.box((-w / 2, -d / 2, hh / 2 - 0.05), (w / 2, d / 2, hh / 2), "planks#8d6540@0.3"); [m.box((u - 0.05, v - 0.05, -hh / 2), (u + 0.05, v + 0.05, hh / 2 - 0.05), WOOD, "z- z+") for u in (-w / 2 + 0.15, w / 2 - 0.15) for v in (-d / 2 + 0.1, d / 2 - 0.1)]; [sword(m, (-w / 2 + 0.2 + i * 0.17, 0.22 + 0.03 * (i % 3), hh / 2 + 0.012), (0.02 * (i % 2), -0.62 - 0.05 * (i % 2), 0), (1, 0, 0)) for i in range(int(w / 0.17) - 5)]; [m.lathe([(0.17, 0), (0.15, 0.03), (0.13, 0.12), (0.07, 0.2), (0, 0.22)], (w / 2 - 0.25 - (i % 2) * 0.34, -0.2 + (i // 2) * 0.34, hh / 2), "steel#8b8d8a@0.3", 12) for i in range(4)]
    own("table", -6.6, 3.75, 2.6, 0.95, L, 0.8, (0, 1), table, build="woodDoor")
    def barrels(m, w, d, hh):
        for i, u in enumerate((-w / 2 + 0.3, w / 2 - 0.3)):
            m.lathe([(0.24, -hh / 2), (0.3, 0), (0.24, hh / 2), (0.21, hh / 2), (0.21, hh / 2 - 0.1), (0, hh / 2 - 0.1)], (u, 0, 0), "planks#7d5b38@0.4", 14); [pl.hoop(m, (u, 0, z), (0, 0, 1), rr, 0.014, IRON, 14) for z, rr in ((-hh * 0.3, 0.275), (hh * 0.3, 0.275))]; r = rnd(90 + i)
            for _ in range(34): a, e = next(r) * 6.28, 0.18 * math.sqrt(next(r)); x, y = u + e * math.cos(a), e * math.sin(a); top = (x + 0.12 * math.cos(a) * e / 0.18, y + 0.12 * math.sin(a) * e / 0.18, hh / 2 + 0.28 + 0.12 * next(r)); m.tube((x, y, hh / 2 - 0.1), top, 0.005, "lumber#b0905e@0.2", 4, caps=False); k = 0.028; [m.face([(top[0] - k * c, top[1] - k * s_, top[2] - 0.13), (top[0] + k * c, top[1] + k * s_, top[2] - 0.13), (top[0] + k * c, top[1] + k * s_, top[2] - 0.02), (top[0] - k * c, top[1] - k * s_, top[2] - 0.02)], ("canvas#d8cfb4@0.2", "canvas#6f1a24@0.25")[i], (o * -s_, o * c, 0)) for c, s_ in ((math.cos(a), math.sin(a)),) for o in (1, -1)]
    own("arrows", -1.9, 5.0, 1.35, 0.62, L, 0.85, (1, 0), barrels, build="woodDoor"); own("arrows2", 3.2, -3.2, 1.35, 0.62, U, 0.85, (0, 1), barrels, 1, build="woodDoor")
    def shields(m, w, d, hh):
        q = -hh / 2; [m.box((u - 0.04, -0.04, q), (u + 0.04, 0.04, hh / 2), WOOD, "z-") for u in (-w / 2 + 0.05, w / 2 - 0.05)]; [m.box((-w / 2, -0.05, z), (w / 2, 0.05, z + 0.08), WOOD) for z in (q + 0.05, q + 0.95, hh / 2 - 0.08)]
        for k in range(2):
            for i in range(int(w / 0.68)): shield(m, (-w / 2 + 0.42 + i * 0.68, -0.09, q + 0.47 + k * 0.9), (0, -1, 0.08), 0.31, ("paint#6f1a24@0.35", "paint#5a4a35@0.4", "paint#6f1a24@0.35", "paint#39433b@0.4")[(i + k) % 4])
    own("shields", -0.4, 17.4, 2.2, 0.3, L, 1.9, (0, -1), shields, build="woodPost"); own("shields2", 6.25, -4.4, 2.2, 0.3, U, 1.9, (-1, 0), shields, 1, build="woodPost")
    def loot(m, w, d, hh):
        r = rnd(101); m.box((-w / 2, -d / 2, -hh / 2), (w / 2, d / 2, -hh / 2 + 0.05), RUST, "z-")
        for i in range(120):
            a, e, hx = next(r) * 6.28, math.sqrt(next(r)), 0.25 + 0.75 * next(r); u, v = e * math.cos(a) * w * 0.36, e * math.sin(a) * d * 0.34; z = -hh / 2 + 0.06 + (1.08 - e) * hh * (0.35 + 0.65 * next(r)); t = next(r) * PI
            m.beam((u - hx * 0.5 * math.cos(t), v - hx * 0.35 * math.sin(t), z), (u + hx * 0.5 * math.cos(t), v + hx * 0.35 * math.sin(t), z + 0.2 * next(r)), 0.03 + 0.05 * next(r), 0.02 + 0.03 * next(r), (RUST, STEEL, IRON, GREY, "paint#31506b@0.4")[int(next(r) * 5)])
        for i, (u, v, t) in enumerate(((-0.5, 0.1, 0.4), (0.45, -0.1, -0.5), (0.05, 0.3, 1.2))): c, sn = math.cos(t), math.sin(t); q = [(u - 0.35 * c, v - 0.35 * sn, 0.02 + 0.1 * i), (u + 0.35 * c, v + 0.35 * sn, 0.06 + 0.1 * i), (u + 0.35 * c + 0.1, v + 0.35 * sn, 0.52 + 0.08 * i), (u - 0.35 * c + 0.1, v - 0.35 * sn, 0.48 + 0.08 * i)]; [m.face(q, (YELLOW, "paint#2f6b45@0.3", "paint#a3261f@0.3")[i], (o * -sn, o * c, 0.2 * o)) for o in (1, -1)]
    own("loot", -1.0, 8.2, 2.3, 1.5, L, 0.95, (1, 0), loot, build="metalSheet")
    # A fire under boiler no. 2 as well: the door stands open all year, now it glows.
    p = kit.panel("occ.firebox", "parapet", "steelDeck", (0.2, 12.9, L + 1.05), -PI / 2, 0, (1.0, 0.4, 0.06), 0, set=SET, supports="boiler.1", need=0.6); m = p.mesh((0.26, 12.9 + 2.75 * 0.21, L + 1.09), True)
    m.face([(-0.24, 0, -0.22), (0.24, 0, -0.22), (0.24, 0, 0.22), (-0.24, 0, 0.22)], EMBER, (0, -1, 0)); [m.box((-0.22 + i * 0.09, -0.03, -0.22), (-0.15 + i * 0.09, 0.0, -0.08 + 0.07 * ((i * 3) % 4)), FLAME, "y+") for i in range(5)]
    fire((-0.5, 13.4, L + 1.2), 1800, 9)
    def brazier(m, w, d, hh): r = 0.28; m.lathe([(0.2, -hh / 2 + 0.18), (r, -hh / 2 + 0.2), (r, hh / 2), (r - 0.02, hh / 2), (r - 0.02, hh / 2 - 0.12), (0, hh / 2 - 0.12)], (0, 0, 0), RUST, 14); [m.box((x - 0.05, y - 0.05, -hh / 2), (x + 0.05, y + 0.05, -hh / 2 + 0.2), "concrete#8f897c@0.6", "z-") for x, y in ((-0.18, 0), (0.18, 0), (0, 0.18))]; [m.box((0.2801 * math.cos(a) - 0.03, 0.2801 * math.sin(a) - 0.03, z), (0.2801 * math.cos(a) + 0.03, 0.2801 * math.sin(a) + 0.03, z + 0.06), EMBER) for z in (-0.12, 0.05) for a in [i * PI / 3 + z * 4 for i in range(6)]]; embers(m, 0.5, 0.5, hh / 2 - 0.12, 9, 16)
    for i, (x, y, z, st, out) in enumerate(((-7.0, 21.4, None, 0, True), (18.6, -6.2, U, 1, False), (22.4, -19.6, None, 0, True), (-23.2, 1.0, None, 0, True))): z = g(x, y) if z is None else z; own(f"brazier{i}", x, y, 0.6, 0.6, z, 0.85, (0, 1), brazier, st, build="metalSheet", outside=out); fire((x, y, z + 1.3), 1500, 9)
    # Upstairs in the stores the quartermaster has his book; the crew's room is full of straw sacks.
    for i, (x, y, t) in enumerate(((17.9, -8.0, 0.1), (19.0, -7.9, -0.15), (18.0, -5.3, 0.05), (19.1, -5.2, -0.1))): own(f"bed{i}", x, y, 0.8, 1.9, U, 0.24, (math.sin(t), -math.cos(t)), lambda m, w, d, hh, i=i: (m.box((-w / 2, -d / 2, -hh / 2), (w / 2, d / 2, hh / 2 - 0.05), "canvas#b39a6a@0.4", "z-"), m.box((-w / 2 - 0.03, -d / 2 + 0.5, hh / 2 - 0.05), (w / 2 + 0.03, d / 2, hh / 2 + 0.02), ("canvas#6f1a24@0.35", "canvas#4a5548@0.4")[i % 2], "z-"), m.box((-0.25, -d / 2 + 0.06, hh / 2 - 0.05), (0.25, -d / 2 + 0.38, hh / 2 + 0.07), "canvas#c8bb98@0.4")), 1, build="drywall")
    hang(kit, "occ.crane", (-4.3, 8.0, 4.4), 1.9, 3.4, PI / 2, "crane", 1, seed=2); north, south, stores = f["north"], f["shop_s"], f["store_s"]
    for i, u in enumerate((3.7, 14.8)): hang(kit, f"occ.north{i}", (-13.5 + u, 18.98, 4.4), 1.5, 4.4, 0.0, north.name_at(u + 0.1, 1), 1, seed=i)
    hang(kit, "occ.south", (-5.4 - 13.15 / 4, -18.2, 7.0), 1.4, 3.3, PI, south.name_at(13.15 / 4 + 0.1, 1), 1, seed=5); hang(kit, "occ.south2", (21 - 13.2, -18.2, 5.1), 1.4, 2.9, PI, stores.name_at(13.3, 1), 1, seed=6)
    for x, y, t, l, r_ in ((-1.6, 21.6, 0.0, 3.0, 4), (-10.0, 20.4, 0.25, 2.2, 3), (15.2, -20.1, PI, 3.0, 4), (-24.3, 3.6, PI / 2, 2.6, 4), (19.4, 1.0, PI / 2, 2.2, 4)): sandbags(s, x, y, g(x, y) - 0.04, t, l, r_)
    for x, y in ((-7.6, 22.2), (22.4, -21.2)): standard(kit, s, (x, y, g(x, y)), 4.0, SET, ground=True)


def places(kit):
    o = kit.place; a, c, d, e = "Old Boiler Plant: ways in", "Old Boiler Plant: the hall", "Old Boiler Plant: the rooms", "Occupation: set `occupied`"
    for n, p, t in (("Yard door", (-4.25, 20.6, -4.85), "2.8 m wide, sliding leaves pushed back; the ground is level here"), ("Pump house door", (18.6, 3.2, -3.05), "double, on the east path"), ("Coal store door", (-22.8, 2.1, 1.0), "double, on the west side"), ("Joiners' door", (-7.15, -19.2, 3.35), "State Street, under the stone of 1915"), ("Stores door", (19.35, -19.2, 1.1), "State Street, under the tile hood")): o(a, n, p, t)
    for n, p, t in (("Middle of the floor", (-3.4, 11.8, L), "boilers on the east, benches on the west"), ("Firing floor", (-1.0, 12.9, L), "in front of boiler 2, its door open"), ("Gallery, south", (-6.0, 0.0, U), "looks over the whole hall"), ("Gallery, east", (3.7, 14.0, U), "behind the boilers' drums"), ("Loading door above", (-8.7, -2.3, W), "3.4 m sill, 2.3 m above the gallery: a drop, no way back"), ("Foot of the west stair", (-12.35, 18.0, L), ""), ("Ash pit", (-10.4, 5.0, PIT), "one stair; a dead end"), ("End of the tunnel", (-18.3, 2.2, PIT), "bricked up, with a hole a hand wide"), ("In the chimney", (6.6, 1.0, L), "round, 13 m high, open to the sky; one door")): o(c, n, p, t)
    for n, p, t in (("Pump house", (13.0, 3.2, P), ""), ("Coal store", (-18.0, 1.5, U), "opens on the gallery"), ("Stores", (0.9, -9.6, U), "racks 2.1 to 2.5 m high"), ("Dispatch", (12.0, -12.6, U), "counter, keys, the plan of the tunnels"), ("Crew room", (14.4, -6.6, U), "tables, lockers, kitchen"), ("Joiners' shop", (-9.4, -12.2, W), "2.3 m above the stores"), ("Key cutter's corner", (-15.6, -14.6, W), "behind a mesh wall")): o(d, n, p, t)
    for n, p, t in (("Forge", (-5.4, 5.2, L), "hearth, anvil, trough, grindstone; fire 1.4 m above the floor at the hearth"), ("Boiler 2, fire", (-0.9, 13.4, L), "the open fire door glows"), ("Armoury", (0.9, -3.0, U), "arrows and shields beside the stores"), ("Yard post", (-4.2, 23.0, -4.95), "sandbags, brazier, standard, two banners"), ("Street post", (18.6, -21.0, 1.2), "sandbags, brazier, standard"), ("West post", (-25.2, 2.1, 0.9), "sandbags before the coal store"), ("Quarters", (15.2, -6.9, U), "straw beds in the crew room")): o(e, n, p, t)


def far(h):
    """Plain volumes for anyone more than 300 m away."""
    BR, RD, TL = "brickOld#7b4b3a@0.5", "membrane#96503f@0.55", "clayTile#a9563b@0.45"
    def draw(m):
        for x0, y0, x1, y1, z0, z1 in ((-13.5, -1.95, 5, 18.7, -5.2, 5.4), (-18.55, -17.9, -5.4, -12.45, 2, 7.7), (-13, -12.45, -5.4, -1.95, 0, 7.7), (-5.4, -17.9, 21, -1.3, -3, 5.9), (5, -1.3, 17.15, 7.2, -5.2, 0.5), (-21.7, -2.05, -13.5, 6.27, -1, 3.6)): m.box((x0, y0, z0), (x1, y1, z1), BR, "z- z+"); m.face([(x0, y0, z1 - 0.3), (x1, y0, z1 - 0.3), (x1, y1, z1 - 0.3), (x0, y1, z1 - 0.3)], RD, (0, 0, 1))
        m.lathe([(1.75, -5), (1.7, 8.9), (0, 8.9)], (6.74, 1.25, 0), BR, 10)
        for i in range(5): u = -11.65 + i * 3.7; m.quad((u - 1.0, 18.73, -2.5), (u + 1.0, 18.73, -2.5), (u + 1.0, 18.73, 4.1), (u - 1.0, 18.73, 4.1), "paint#5a5c5e@0.2", (0, 1, 0))
        for x0, x1, y in ((-17.8, -9.2, -17.93), (-4.6, 17.5, -17.93)): m.quad((x0, y, 3.4 if x0 > -10 else 4.95), (x1, y, 3.4 if x0 > -10 else 4.95), (x1, y, 4.7 if x0 > -10 else 6.7), (x0, y, 4.7 if x0 > -10 else 6.7), "paint#5a5c5e@0.2", (0, -1, 0))
        for corners, over, n in h.kit.sheets: m.face(corners, over, n)
    h.kit.far.append(draw)
