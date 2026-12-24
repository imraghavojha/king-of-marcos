"""Outer walls, floors, roofs and glass."""
from base import *

white = Looks("paint#dcd9cb@0.2", None, None, "paint#6b6f5c@0.2", None, "paint#5d5f52@0.25")
ribbon = dict(w=2.9, h=1.7, sill=1.0, cols=3, rows=1, frame=BRONZE_, pane=GLASS, deep=0.2, ledge=TRIM, reveal=TRIM)
yardw = dict(w=2.7, h=2.0, sill=0.9, cols=2, rows=2, frame=BRONZE_, pane=GLASS, deep=0.2, ledge=TRIM, reveal=TRIM)
high_ = dict(w=2.6, h=0.95, sill=2.35, cols=3, rows=1, frame=BRONZE_, pane=GLASS, deep=0.2, ledge=TRIM, reveal=TRIM)
door2 = dict(door=True, w=1.9, h=2.4, cols=2, rows=1, frame=BRONZE_, pane=GLASS, deep=0.16, reveal=TRIM, open="leaf")
door1 = dict(door=True, w=1.1, h=2.3, cols=1, rows=1, frame=BRONZE_, pane=GLASS, solid="paint#54604e@0.35", deep=0.16, reveal=TRIM, open="leaf")
one = lambda top, foot: [(G, C, 0, foot), (C, top, 1, C)]
HEAD = 5.7

# Lecture block and wing, clockwise. The west side is low, the yard side rises under the shed roof.
walls.run("hs", (HE, SS), (HW, SS), one(HEAD, -0.6), spots(*[(0, 2.7 + 3.63 * i, high_) for i in range(6)]), pitch=3.6, top=5.3)
walls.run("hw", (HW, SS), (HW, YS), one(HEAD, -0.6), spots(*[(0, 1.8 + 3.2 * i, dict(high_, w=2.2)) for i in range(4)], (0, 14.3, dict(door1))), pitch=3.2, top=5.3)
walls.run("hr", (HW, YS), (W, YS), one(HEAD, -0.6), pitch=3.0, mitre=(1, -1), top=5.3)
WEST = dict(ribbon, w=2.9)
walls.run("w", (W, YS), (W, N0), [(G, 4.45, 0, -4.2)], lambda k, i, n, s0, s1: dict(door2) if i == 5 else None if i == 4 else dict(WEST), pitch=3.58, mitre=(-1, 1))
walls.run("k1", (W, N0), (NX, N0), [(G, C, 0, -4.4)], spots((0, 2.2, dict(w=1.5, h=1.7, sill=1.0, cols=2, rows=1, frame=BRONZE_, pane=GLASS, ledge=TRIM, reveal=TRIM))), pitch=4.1, mitre=(-1, 1), top=3.8)
walls.run("k2", (NX, N0), (NX, N1), [(-3.75, 0.0, 0, -5.0), (0.0, C, 1, 0.0)], spots((0, 2.05, dict(door2, w=1.7)), (1, 2.05, dict(w=1.7, h=2.4, sill=0.6, cols=2, rows=2, frame=BRONZE_, pane=GLASS, ledge=TRIM, reveal=TRIM))), pitch=4.1, top=3.8)
walls.run("k3", (NX, N1), (-11.6, N1), [(G, C, 0, -4.8)], spots((0, 6.2, dict(w=1.5, h=1.7, sill=1.0, cols=2, rows=1, frame=BRONZE_, pane=GLASS, ledge=TRIM, reveal=TRIM))), pitch=4.3, mitre=(1, 0), top=3.8)
walls.run("ks", (X0, N0), (E, N0), [(G, C, 0, -0.6)], spots((0, 2.85, dict(door2, w=2.2))), pitch=5.7, mitre=(1, -1), top=3.8)
walls.run("ke", (X0, Y0), (X0, N0), [(G, C, 0, -0.6)], pitch=3.0, mitre=(-1, 1), top=3.8)
walls.run("y", (E, N0), (E, YS), one(6.45, -0.6), lambda k, i, n, s0, s1: (dict(w=2.7, h=1.15, sill=0.75, cols=3, rows=1, frame=BRONZE_, pane="glass#6f8380", deep=0.16, reveal=TRIM, ledge=TRIM) if i % 2 == 0 else None) if k else dict(door2) if i == 1 else dict(door1) if i == 9 else dict(yardw) if i not in (6,) else dict(high_, w=1.8, h=0.7, sill=2.5), pitch=3.58, mitre=(-1, 0))
walls.run("yr", (E, YS), (HE, YS), one(HEAD, -0.6), pitch=3.0, mitre=(0, 1), top=5.3)
walls.run("he", (HE, YS), (HE, SS), one(HEAD, -0.6), spots(*[(0, 1.7 + 3.2 * i, dict(high_, w=2.2)) for i in range(5)], ), pitch=3.22, top=5.3)

# Machine hall: brick below, ribbed metal above, the roof rising to the east.
HL, HH = 7.3, 9.5
top_h = lambda x: HL + (HH - HL) * (x - X0) / (X1 - X0)
roll = lambda w: dict(door=True, open=True, w=w, h=3.9, reveal=TRIM)
panes = dict(w=2.9, h=1.7, sill=1.1, cols=3, rows=2, frame=BRONZE_, pane=GLASS, deep=0.2, ledge=TRIM, reveal=TRIM)
band = dict(w=3.0, h=1.0, sill=0.9, cols=3, rows=1, frame=BRONZE_, pane=GLASS, deep=0.1, reveal=BRONZE_)
Z1 = 4.95
walls.run("m", (X1, Y0), (X0, Y0), [(G, Z1, 0, -1.2), (Z1, 7.2, 1, Z1)], spots((0, 5.6, roll(4.4)), (0, 12.4, roll(4.0)), (0, 17.9, dict(door1)), (0, 1.5, dict(panes, w=1.8)), *[(1, 2.0 + 4.0 * i, band) for i in range(5)]), pitch=4.0, wall=[BRICK, FASCIA])
walls.run("me", (X1, Y1), (X1, Y0), [(G, Z1, 0, -4.2), (Z1, HH - 0.05, 1, Z1)], spots(*[(0, 1.93 + 3.857 * i, panes) for i in (0, 1, 2, 4, 5)], (0, 1.93 + 3.857 * 6, dict(door1)), *[(1, 1.93 + 3.857 * i, dict(band, sill=2.2, h=1.3)) for i in range(7)]), pitch=3.857, wall=[BRICK, FASCIA])
walls.run("mn", (LX, Y1), (X1, Y1), [(G, Z1, 0, -4.9), (Z1, 7.2, 1, Z1)], spots((0, 6.1, dict(panes, w=2.4)), (0, 14.1, dict(panes, w=2.4)), (1, 6.1, band), (1, 10.1, band), (1, 14.1, band)), pitch=4.05, mitre=(-1, 1), wall=[BRICK, FASCIA])
# The first bay of that wall stands on the lower lobby, brick to the lobby's roof and on up past it.
walls.run("mn0", (X0, Y1), (LX, Y1), [(G3, 1.2, 0, -4.9), (1.2, Z1, 1, 1.2), (Z1, 7.2, 1, Z1)], pitch=3.8, mitre=(0, 1), wall=[BRICK, BRICK, FASCIA]); next(p for p in kit.panels if p.name == "O.mn0.2.0").props["supports"] = "O.mn0.1.0"
for name, y, face in (("mg.s", Y0, -1), ("mg.n", Y1, 1)):  # the slope at both ends
    a, c = ((X1, y), (X0, y)) if face < 0 else ((X0, y), (X1, y)); f = F.Facade(kit, name, a, c)
    for i in range(5):
        s0, s1 = i * 4.0, (i + 1) * 4.0; x = lambda s_: X1 - s_ if face < 0 else X0 + s_; t0, t1 = top_h(x(s0)) - 0.05, top_h(x(s1)) - 0.05; hi, lo = max(t0, t1), 7.2 if not (face > 0 and i == 0) else 7.2
        p = f.panel(f"{name}.{i}", s0, s1, lo, hi, "metalSheet", 0.4 if face < 0 else 0.4, 1, outline=[round(v, 4) for q in ((-2, (lo - hi) / 2), (2, (lo - hi) / 2), (2, t1 - (lo + hi) / 2), (-2, t0 - (lo + hi) / 2)) for v in q] if hi - lo > 0.12 else None); m = f.mesh(p); mi = f.mesh(p, True)
        m.face([(s0, 0, lo), (s1, 0, lo), (s1, 0, t1), (s0, 0, t0)], FASCIA, (0, 1, 0)); mi.face([(s0, -0.4, lo), (s1, -0.4, lo), (s1, -0.4, t1), (s0, -0.4, t0)], "corrugated#a9a89f@0.35", (0, -1, 0))
walls.run("mw", (X0, N1), (X0, Y1), [(G, C - 0.2, 0, -4.9), (C - 0.2, 7.25, 1, C - 0.2)], spots((0, 1.25, dict(w=1.9, h=2.9, open=True, reveal=TRIM)), *[(1, 2.0 + 4.3 * i, dict(band, w=2.4, sill=1.1)) for i in range(6)]), pitch=4.3, mitre=(0, 0), wall=[BUFF, FASCIA])
walls.run("mw0", (X0, Y0), (X0, N1), [(G, C - 0.2, 0, -1.2), (C - 0.2, 7.25, 1, C - 0.2)], pitch=2, mitre=(0, 0), wall=[BUFF, FASCIA])
# Lower lobby at the foot of the potting walk.
walls.run("le", (LX, YE), (LX, Y1), [(G3, 1.4, 0, -5.4)], spots((0, 3.0, dict(w=2.6, h=1.9, sill=1.0, cols=2, rows=2, frame=BRONZE_, pane=GLASS, ledge=TRIM, reveal=TRIM))), pitch=6.1, mitre=(1, -1), top=1.0)
walls.run("ln", (RX, YE), (LX, YE), [(G3, 1.4, 0, -6.4)], spots((0, 5.35, dict(door2, w=2.0)), (0, 1.8, dict(w=2.2, h=1.9, sill=1.0, cols=2, rows=2, frame=BRONZE_, pane=GLASS, ledge=TRIM, reveal=TRIM))), pitch=4.35, mitre=(0, 1), top=1.0)

# ---- Floors.
b.tiled("g.head", [(HW + 0.4, SS + 0.4, HE - 0.4, YS)], G, 0.4, "slab", 0, "tileFloor#8f8a72@0.35")
b.tiled("g.wing", [(W + 0.4, YS, -3.05, N0), (-3.05, YS, -0.55, N0), (-0.55, YS, E - 0.4, N0)], G, 0.4, "slab", 0, lambda x, y: QUARRY if -3.05 < x < -0.55 or -17 < y < -12 or (x > 0 and y > 7) else LINO)
b.tiled("g.link", [(-13.2, N0, X0, N1 - 0.02)], G, 0.4, "slab", 0, QUARRY); b.tiled("g.foot", [(NX + 0.4, N0 + 0.4, -13.2, N1 - 0.4)], -3.75, 0.4, "slab", 0, QUARRY)
b.tiled("g.hall", [(X0 + 0.02, Y0 + 0.4, X1 - 0.4, Y1 - 0.4)], G, 0.4, "slab", 0, lambda x, y: SLABS)
b.tiled("g.r0", [(RX, N1, X0, 21.4)], G, 0.4, "slab", 0, SLABS); b.tiled("g.r1", [(RX, 23.6, X0, 25.8)], G1, 0.4, "slab", 0, SLABS); b.tiled("g.r2", [(RX, 33.6, X0, 36.2)], G2, 0.4, "slab", 0, SLABS); b.tiled("g.r3", [(RX, 44.3, X0, YE - 0.4), (X0, Y1, LX - 0.4, YE - 0.4)], G3, 0.4, "slab", 0, SLABS)
R1 = ramp(h, "g.ra", RX, X0, 21.4, 23.6, G, G1, 0, SLABS); R2 = ramp(h, "g.rb", RX, X0, 25.8, 33.6, G1, G2, 0, SLABS); R3 = ramp(h, "g.rc", RX, X0, 36.2, 44.3, G2, G3, 0, SLABS)
HOUSES = ((-11.6, N1, 29.5, G1), (-7.4, 29.5, 40.5, G2), (-4.2, 40.5, YE, G3))
for k, (x0, y0, y1, z) in enumerate(HOUSES): b.tiled(f"g.glass{k}", [(x0 + 0.1, y0, RX, y1)], z, 0.4, "slab", 0, lambda x, y: "concrete#a8a192@0.5", step=4.0)
b.tiled("c.wing", [(W + 0.4, YS, E - 0.4, N0)], C, 0.2, "steelDeck", 1, "concrete#8f887b@0.6", ACOU)
b.tiled("c.head", [(HW + 0.4, SS + 0.4, HE - 0.4, YS)], 5.0, 0.2, "steelDeck", 2, None, ACOU)

# ---- Roofs.
roof(h, "r.head", [(HW + 0.4, SS + 0.4, HE - 0.4, YS - 0.4)], 5.3, 2, ROOFS, None); roof(h, "r.head2", [(HW + 0.4, YS - 0.4, W, YS), (W, YS - 0.4, HE - 0.4, YS)], 5.3, 2, ROOFS, None)
roof(h, "r.link", [(NX + 0.4, N0, W, N1 - 0.4), (W, N0, E, N1), (E, N0 + 0.4, X0 - 0.4, N1)], 3.8, 1, ROOFS, "planks#a88256@0.15")
roof(h, "r.walk", [(RX, N1, X0, 33.0)], 3.8, 1, ROOFS, "planks#a88256@0.15"); roof(h, "r.low", [(RX, 33.0, X0, Y1)], 2.45, 1, ROOFS, "planks#a88256@0.15"); roof(h, "r.foot", [(RX, Y1, LX - 0.4, YE - 0.4)], 1.0, 1, ROOFS, "planks#a88256@0.15")
P("foot.head", (X0, Y1), (RX, Y1), 0.8, 2.3, 1, [], thick=0.3, build="block", kind="wall", looks=white); P("knee", (-1.8, YS), (-1.8, N0), C, 5.62, 1, [], thick=0.2, build="block", kind="wall", supports=None, looks=Looks(CONC))
SH = lambda x: 4.55 + (6.72 - 4.55) * (x + 13.1) / 20.3


def ribs(p, cell):
    m = p.mesh(p.kit.sheets[-1][0][0]); xs = [q[0] for q in cell]; ys = [q[1] for q in cell]; n = max(1, round((max(xs) - min(xs)) / 0.85))
    for i in range(n): u = min(xs) + (max(xs) - min(xs)) * (i + 0.5) / n; m.box((u - 0.02, min(ys), 0), (u + 0.02, max(ys), 0.05), FASCIA, "z-")


def sheet(name, quad, over, under, thick=0.2, each=None, edge=True, storey=2, step=(4.2, 4.2)):
    made = kit.slope(name, quad, "trussMetal", storey, over, step=step, thickness=thick, back=under, each=each); o = quad[0]
    if edge:  # the edge of the roof all the way round, drawn on the panel next to it
        for i in range(4):
            a, c = quad[i], quad[(i + 1) % 4]
            for p in made:
                m = p.mesh(o); L = p.local(a), p.local(c); lo = p.local(o); mid = tuple((q0 + q1) / 2 for q0, q1 in zip(*L)); hx, hy = p.props["size"][0] / 2, p.props["size"][1] / 2; dx, dy = L[1][0] - L[0][0], L[1][1] - L[0][1]
                if abs(dx) > abs(dy): 
                    if abs(L[0][1]) > hy + 0.05: continue
                    t = 1 if L[0][1] > 0 else -1; q = lambda u, z: (u - lo[0], t * hy - lo[1], z - lo[2]); m.quad(q(-hx, thick / 2), q(hx, thick / 2), q(hx, -thick / 2), q(-hx, -thick / 2), FASCIA, (0, t, 0))
                else:
                    if abs(L[0][0]) > hx + 0.05: continue
                    t = 1 if L[0][0] > 0 else -1; q = lambda v, z: (t * hx - lo[0], v - lo[1], z - lo[2]); m.quad(q(-hy, thick / 2), q(hy, thick / 2), q(hy, -thick / 2), q(-hy, -thick / 2), FASCIA, (t, 0, 0))
    kit.far.append(lambda m: m.face([(x, y, z + 0.03) for x, y, z in quad], over, (0, 0, 1))); return made


wing_roof = sheet("r.wing", [(-13.1, YS, SH(-13.1)), (7.2, YS, SH(7.2)), (7.2, N0, SH(7.2)), (-13.1, N0, SH(-13.1))], ROOFS, "planks#8a6847@0.3")
for name, a, c in (("wg.n", (7.0, N0 - 0.05), (-12.4, N0 - 0.05)), ("wg.s", (-12.4, YS + 0.05), (7.0, YS + 0.05))):  # the triangles under both ends of the shed roof
    a, c = (c, a) if name == "wg.n" else (c, a); f = F.Facade(kit, name, a, c); n = 5
    for i in range(n):
        s0, s1 = f.length * i / n, f.length * (i + 1) / n; t0, t1 = SH(f.point(s0)[0]) - 0.2, SH(f.point(s1)[0]) - 0.2; lo, hi = C - 0.2, max(t0, t1); half = (s1 - s0) / 2
        p = f.panel(f"{name}.{i}", s0, s1, lo, hi, "metalSheet", 0.2, 1, outline=[round(v, 4) for q in ((-half, (lo - hi) / 2), (half, (lo - hi) / 2), (half, t1 - (lo + hi) / 2), (-half, t0 - (lo + hi) / 2)) for v in q]); m = f.mesh(p)
        for o, d_ in ((0, 1), (-0.2, -1)): m.face([(s0, o, lo), (s1, o, lo), (s1, o, t1), (s0, o, t0)], FASCIA, (0, d_, 0))
SKY = (24.6, 27.6, 28.4, 40.4)  # the long skylight
quad = lambda x0, x1, y0, y1: [(x0, y0, top_h(x0) + 0.2), (x1, y0, top_h(x1) + 0.2), (x1, y1, top_h(x1) + 0.2), (x0, y1, top_h(x0) + 0.2)]
hall_roof = sheet("r.hall.a", quad(X0 - 0.5, SKY[0], Y0 - 0.6, Y1 + 0.6), ROOFS, "corrugated#b3b1a6@0.35") + sheet("r.hall.b", quad(SKY[1], X1 + 0.6, Y0 - 0.6, Y1 + 0.6), ROOFS, "corrugated#b3b1a6@0.35") + sheet("r.hall.c", quad(SKY[0], SKY[1], Y0 - 0.6, SKY[2]), ROOFS, "corrugated#b3b1a6@0.35", edge=False) + sheet("r.hall.d", quad(SKY[0], SKY[1], SKY[3], Y1 + 0.6), ROOFS, "corrugated#b3b1a6@0.35", edge=False)
for i in range(4):
    y0, y1 = SKY[2] + 3.0 * i, SKY[2] + 3.0 * (i + 1); c = quad(SKY[0], SKY[1], y0, y1); c = [(x, y, z + 0.12) for x, y, z in c]
    def panes_(p, cell, c=c):
        m = p.mesh(c[0]); xs, ys = [q[0] for q in cell], [q[1] for q in cell]; m.face([(q[0], q[1], -0.02) for q in cell], "glass#a9bab8", (0, 0, -1))
        for u in [min(xs) + (max(xs) - min(xs)) * j / 3 for j in range(4)]: m.box((u - 0.03, min(ys), -0.1), (u + 0.03, max(ys), 0.04), BRONZE_)
        for v in (min(ys), max(ys)): m.box((min(xs) - 0.05, v - 0.04, -0.2), (max(xs) + 0.05, v + 0.04, 0.05), BRONZE_)
    kit.slope(f"skylight.{i}", c, "glass", 3, "glass#a9bab8", step=(9, 9), thickness=0.1, back=None, each=panes_)

# ---- The three glasshouses. Eaves 3.3 m and ridges 5.8 m above their own floors.
for k, (x0, y0, y1, z) in enumerate(HOUSES):
    ev, rg, mid, e_ = z + 3.3, z + 5.8, (y0 + y1) / 2, RX + 0.1; low = min(ground(x0 - 0.4, y0), ground(x0 - 0.4, y1), ground(x0, y1 + 0.4)) - 0.35
    F.glasswall(h, f"gh{k}.w", (x0, y0), (x0, y1), z, ev, -5.4, low=low, wash=0.25)
    F.glasswall(h, f"gh{k}.n", (x0, y1), (RX, y1), z, ev, -5.4 if k == 2 else -4.6, doors=[(8.6 if k == 0 else 4.4, 1.3, 2.3)] if k < 2 else [(4.6, 1.3, 2.3)], low=low, wash=0.2)
    F.gable(h, f"gh{k}.gw", (x0, y0), (x0, y1), ev, rg); F.gable(h, f"gh{k}.ge", (RX, y1), (RX, y0), ev, rg)
    F.glassroof(h, f"gh{k}.ra", [(x0 - 0.15, mid, rg), (RX, mid, rg), (RX, y0 - 0.1, ev), (x0 - 0.15, y0 - 0.1, ev)], seed=k * 2 + 1); F.glassroof(h, f"gh{k}.rb", [(x0 - 0.15, mid, rg), (RX, mid, rg), (RX, y1 + 0.1, ev), (x0 - 0.15, y1 + 0.1, ev)], seed=k * 2 + 2)
    for i in range(round((RX - x0) / 2.7) + 1):  # posts and trusses of light steel, a pair at every third bar
        x = min(x0 + 0.12 + i * 2.7, RX - 0.1); m = b.on(x, mid, z)
        for a, c in ((y0 + 0.2, mid), (y1 - 0.2, mid)): m.beam((x, a, ev - 0.02), (x, c, rg - 0.12), 0.06, 0.05, F.FRAME_, caps=False)
        m.beam((x, y0 + 0.2, ev), (x, y1 - 0.2, ev), 0.05, 0.05, F.FRAME_, caps=False); m.tube((x, mid, ev), (x, mid, rg - 0.1), 0.018, F.FRAME_, 5, caps=False)
    m = b.on(0, mid, z); m.box((x0 - 0.15, mid - 0.09, rg - 0.03), (RX, mid + 0.09, rg + 0.08), F.FRAME_)
# Between the link and the first house, and along the potting walk: walls with glass, so that one always sees into the next room.
F.glasswall(h, "gh.link", (-11.6, N1), (RX, N1), G, 3.6, -4.6, doors=[(8.6, 1.3, 2.3)], low=G - 0.9)
P("walk.a", (RX, N1), (RX, 27.2), G1, 3.5, 0, [dict(at=5.7, wide=1.7, high=2.5, leaf=None)], thick=0.24, build="block", kind="wall", looks=white)
P("walk.b", (RX, 27.2), (RX, 38.0), G2, 3.5 - 1.35, 0, [dict(at=7.7, wide=1.7, high=2.5, leaf=None)], thick=0.24, build="block", kind="wall", looks=white)
P("walk.c", (RX, 38.0), (RX, 44.4), G3, 2.15, 0, [], thick=0.24, build="block", kind="wall", looks=white); P("walk.d", (RX, 44.4), (RX, YE - 0.4), G3, 0.75, 0, [dict(at=1.5, wide=1.7, high=2.5, leaf=None)], thick=0.24, build="block", kind="wall", looks=white)
P("walk.top", (RX, 27.2), (RX, 33.0), 2.15, 3.5, 1, [], thick=0.24, build="block", kind="wall", looks=white); P("walk.head", (X0 - 0.02, 33.0), (RX, 33.0), 2.15, 3.5, 1, [], thick=0.3, build="block", kind="wall", looks=white)
