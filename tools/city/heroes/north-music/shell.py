"""Outer walls, floors, roofs, and the walls that carry them."""
from base import *

ribbon = dict(w=3.05, h=1.75, sill=0.95, cols=3, rows=2, frame=BRONZE_, pane=GLASS, deep=0.2, ledge=TRIM, reveal=TRIM)
upper = dict(ribbon, h=1.55, sill=0.95)
wall_glass = dict(w=2.95, h=3.05, sill=0.12, cols=2, rows=3, frame=BRONZE_, pane=GLASS, deep=0.14, reveal=TRIM, ledge=TRIM)
gallery = dict(ribbon, h=1.95, sill=0.72, deep=0.14)
slit = dict(w=0.62, h=1.9, sill=0.95, cols=1, rows=2, frame=BRONZE_, pane=SMOKE, deep=0.24, reveal=TRIM, ledge=TRIM)
door2 = dict(door=True, w=1.9, h=2.4, cols=2, rows=1, frame=BRONZE_, pane=GLASS, deep=0.16, reveal=TRIM)
open2 = dict(door2, open="leaf"); leaf1 = dict(door=True, w=1.05, h=2.2, cols=1, rows=1, frame=BRONZE_, solid="paint#6b4a34@0.25", deep=0.16, reveal=TRIM)
hole = lambda w, high: dict(w=w, h=high, open=True, reveal=TRIM)
FOOT, DEEP = -2.6, -5.2

# Clockwise from the north-west corner of the block.
walls.run("n1", (W, NW), (-15.4, NW), [(G, U, 0, FOOT), (U, T, 2, U), (T, ROOF + 0.3, 3, T)], spots((0, 6.55, dict(ribbon, w=2.2)), (1, 2.1, dict(upper, w=2.4)), (1, 6.6, dict(upper, w=2.4)), (1, 11.0, dict(upper, w=2.4))), pitch=3.7, mitre=(1, 0), top=ROOF)
walls.run("n1b", (-15.4, NW), (-12.5, NW), [(STAGE, U, 0, FOOT), (U, T, 2, U), (T, ROOF + 0.3, 3, T)], spots((0, 1.45, hole(1.9, 2.4)), (1, 1.45, dict(upper, w=1.6))), pitch=4, mitre=(0, 0), top=ROOF)
walls.run("n2", (-12.5, NE), (E, NE), [(L, G, 0, DEEP), (G, U, 1, G), (U, T, 2, U), (T, ROOF + 0.3, 3, T)], spots((1, 28.4, dict(ribbon, w=2.6)), (1, 32.6, dict(ribbon, w=2.6)), (1, 36.8, dict(ribbon, w=2.6)), (1, 41.0, dict(ribbon, w=2.6)), (2, 28.4, dict(slit, w=0.9)), (2, 41.0, dict(slit, w=0.9))), pitch=4.0, mitre=(1, 1), top=ROOF)
walls.run("e", (E, NE), (E, S), [(L, G, 0, DEEP), (G, U, 1, G), (U, T, 2, U), (T, ROOF + 0.3, 3, T)], spots((0, 4.9, dict(door=True, open=True, w=3.2, h=2.85, reveal=TRIM)), (0, 11.4, dict(leaf1, solid="paint#5a5f58@0.3")), (1, 3.0, dict(ribbon, w=2.6)), (1, 11.4, dict(ribbon, w=2.6)), (1, 33.35, dict(open2)), *[(1, 17.6 + 4.2 * i, dict(slit, h=2.2)) for i in range(4)], *[(2, 17.6 + 4.2 * i, dict(slit, h=2.2)) for i in range(4)], (2, 7.0, dict(slit)), (2, 33.35, dict(upper, w=1.9))), pitch=3.9, mitre=(1, 1), top=ROOF)
two = [(G, U, 0, FOOT), (U, WING + 0.3, 2, U)]
face = lambda low, high: lambda k, i, n, s0, s1: dict(high if k else low)
walls.run("we", (E, S), (E, SS), two, face(ribbon, upper), pitch=3.75, mitre=(0, 1), top=WING)
walls.run("es", (E, SS), (EI, SS), two, spots((0, 14.2, dict(open2, w=1.8)), (0, 3.6, dict(ribbon, w=2.6)), (1, 14.2, dict(gallery, w=2.0)), (1, 10.0, dict(slit)), (1, 3.6, dict(upper, w=2.6))), pitch=3.9, mitre=(1, 1), top=WING)
court = lambda door: lambda k, i, n, s0, s1: dict(gallery) if k else dict(open2, w=1.9, h=2.55) if i == door else dict(wall_glass)
walls.run("ec", (EI, SS), (EI, LF), two, court(4), pitch=3.75, mitre=(1, -1), top=WING)
front = lambda k, i, n, s0, s1: dict(w=2.72, h=3.0, sill=0.0, cols=2, rows=2, frame=BRONZE_, pane=GLASS, deep=0.12, reveal=BRONZE_) if k else dict(open2, w=1.95, h=2.75) if i in (4, 5) else dict(w=2.72, h=3.6, sill=0.06, cols=2, rows=3, frame=BRONZE_, pane=GLASS, deep=0.12, reveal=BRONZE_, ledge=TRIM)
walls.run("lobby", (EI, LF), (WI, LF), two, front, pitch=3.0, mitre=(-1, -1), wall=TRIM, top=WING)
walls.run("wc", (WI, LF), (WI, SS), two, court(1), pitch=3.75, mitre=(-1, 1), top=WING)
walls.run("ws", (WI, SS), (WW, SS), two, spots((0, 1.5, dict(open2, w=1.8)), (0, 12.1, dict(ribbon, w=2.6)), (1, 1.5, dict(gallery, w=2.0)), (1, 5.8, dict(slit)), (1, 12.1, dict(upper, w=2.6))), pitch=3.9, mitre=(1, 1), top=WING)
walls.run("ww", (WW, SS), (WW, S), two, face(ribbon, upper), pitch=3.75, mitre=(1, -1), top=WING)
walls.run("r", (WW, S), (W, S), two[:1] + [(U, WING, 2, U)], pitch=3.0, mitre=(-1, 1))
walls.run("w", (W, S), (W, NW), [(G, U, 0, FOOT), (U, T, 2, U), (T, ROOF + 0.3, 3, T)], spots((0, 1.8, dict(open2)), *[(0, 4.95 + 2.9 * i, slit) for i in range(8)], (0, 30.4, dict(slit)), (1, 1.8, dict(upper, w=1.9)), *[(1, 7.85 + 5.8 * i, dict(upper, w=2.4, h=2.2)) for i in range(4)], (1, 29.4, dict(slit))), pitch=2.9, mitre=(1, 1), top=ROOF)
# The wall between the block and the low wings: indoors below, outdoors above.
x_ = lambda x: E - 0.4 - x
walls.run("s", (E - 0.4, S), (WW, S), [(G, U, 0, 0.2), (U, WING, 2, U)], spots((0, x_(17.2), hole(1.9, 2.6)), (0, x_(0), hole(2.4, 2.7)), (0, x_(-9), hole(2.4, 2.7)), (0, x_(-16.2), hole(1.9, 2.6)), (1, x_(17.2), hole(1.9, 2.5)), (1, x_(11.9), hole(1.7, 2.4)), *[(1, x_(x), dict(w=2.4, h=1.8, sill=0.9, cols=2, rows=1, frame=BRONZE_, pane=GLASS, reveal=TRIM, ledge=OAKW)) for x in (3.0, -3.0, -9.0)], (1, x_(-16.2), hole(1.9, 2.5))), pitch=3.6, mitre=(0, 0), wall=[BUFF, WHITE])
walls.run("st", (E, S), (W, S), [(WING, ROOF + 0.3, 3, WING)], pitch=3.9, mitre=(1, 1), top=ROOF)

for run in ("e", "n2"):  # the ground floor walls stand on the walls of the store and not on the steps and risers beside them
    under = [p for p in kit.panels if p.name.startswith(f"O.{run}.0.") and p.kind == "wall"]
    for p in kit.panels:
        if p.name.startswith(f"O.{run}.1.") and p.kind == "wall": p.props["supports"] = ",".join(q.name for q in under if math.dist(q.center[:2], p.center[:2]) < (q.props["size"][0] + p.props["size"][0]) / 2 - 0.2)

# ---- Floors. Storeys: 0 the store and whatever lies on the ground, 1 over the store, 2 upstairs, 3 the ceilings over it, 4 the high roof.
stair_w, stair_e, stair_n = (-22.7, -32.5, -18.0, -29.2), (19.0, -32.5, 23.7, -29.2), (-31.2, 23.72, -27.95, 28.3)
b.tiled("g.west", [(-29.8, -32.5, -14.9, S)], G, 0.4, "slab", 0, lambda x, y: TERRAZZO if x > -17.5 or y < -29 else CARPET if y < -21 else "tileFloor#b9b09b@0.25")
b.tiled("g.east", [(15.9, -32.5, 30.7, S)], G, 0.4, "slab", 0, lambda x, y: TERRAZZO if x < 18.5 or y < -29 else CARPET)
b.tiled("g.lobby", [(-14.9, -9.9, 15.9, S)], G, 0.4, "slab", 0, TERRAZZO, step=4.0)
cork = lambda x, y: TERRAZZO if y < 0.3 else "tileFloor#a99f8c@0.3" if x < -22.2 or y > 28.3 or x > -13.6 else BOARDS if y < 8.5 else "tileFloor#b5ac98@0.3"
b.tiled("g.block", [(-31.25, -2.6, -13.6, 28.3), (-31.25, 28.3, -15.2, 30.3), (-13.6, -2.6, -11.45, 17.0), (-11.45, -2.6, 13.7, 0.3), (-11.45, 0.3, 11.45, 2.2), (11.45, 0.3, 13.7, 17.0), (13.7, -2.6, 30.7, 17.0)], G, 0.4, "slab", 0, lambda x, y: "carpet#4a2f33@0.25" if abs(x) < 11.4 and y > 0.3 else BOARDS if x > 13.7 and y > 0.3 else cork(x, y), step=4.0)
b.tiled("g.back", [(-13.6, 22.0, -11.45, 30.3), (-15.2, 28.3, -13.6, 30.3), (11.45, 22.0, 13.7, 22.7)], STAGE, 0.4, "slab", 0, "tileFloor#a99f8c@0.3")
rampw = ramp(h, "g.rampw", -13.6, -11.45, 17.0, 22.0, G, STAGE, 0, "tileFloor#a99f8c@0.3"); rampe = ramp(h, "g.rampe", 11.45, 13.7, 17.0, 22.0, G, STAGE, 0, "tileFloor#a99f8c@0.3")
b.tiled("l.store", [(13.7, 17.1, 30.7, 31.5), (11.45, 26.4, 13.7, 31.5)], L, 0.4, "slab", 0, CONC)
b.tiled("g.perc", [(13.7, 17.0, 30.7, 31.5), (11.45, 27.0, 13.7, 31.5)], G, 0.3, "slab", 1, BOARDS, "concrete#a8a193@0.4", step=4.2)
b.tiled("u.west", [(-29.8, -32.5, -14.9, -2.6)], U, 0.3, "slab", 2, lambda x, y: CORK if x > -22.7 else CARPET, ACOU, holes=[stair_w])
b.tiled("u.east", [(15.9, -32.5, 30.7, -2.6)], U, 0.3, "slab", 2, "tileFloor#b5ac98@0.3", ACOU, holes=[stair_e])
b.tiled("u.block", [(-31.25, -2.6, -11.45, 30.3), (-11.45, -2.6, 11.45, 3.85), (11.45, -2.6, 30.7, 0.3), (11.45, 0.3, 13.7, 31.5), (13.7, 17.0, 30.7, 31.5)], U, 0.3, "slab", 2, lambda x, y: CARPET if abs(x) < 11.4 or (x > 13.7 and y > 17) else CORK if y < 0.3 or x > -13.6 or y > 28.3 else BOARDS, ACOU, holes=[stair_n], step=4.0)
b.tiled("t.attic", [(-31.25, -2.6, -11.45, 0.3), (-13.6, 0.3, -11.45, 30.3), (-31.25, 23.8, -13.6, 30.3), (11.45, -2.6, 30.7, 31.5)], T, 0.3, "steelDeck", 3, "concrete#8f887b@0.6", ACOU, step=4.4)
roof(h, "r.west", [(-29.8, -32.5, -14.9, S)], WING, 3, "membrane#d9d5ca@0.5", ACOU); roof(h, "r.east", [(15.9, -32.5, 30.7, S)], WING, 3, "membrane#d9d5ca@0.5", ACOU); roof(h, "r.lobby", [(-14.9, -9.9, 15.9, S)], WING, 3, "membrane#b0594a@0.5", "plaster#e2dccd@0.1")
lights3 = [(-7.6, -1.9, -5.4, 3.2), (-1.7, -1.9, 1.7, 3.2), (5.4, -1.9, 7.6, 3.2)]; TOPS = "gravelRoof#5f4a44@0.5"
roof(h, "r.foyer", [(-11.45, -2.6, 11.45, 3.7)], ROOF, 4, TOPS, "plaster#e2dccd@0.1", lights3); roof(h, "r.hall", [(-11.45, 3.7, 11.45, 31.5)], ROOF, 4, TOPS, "paint#4a4038@0.1"); roof(h, "r.nw", [(-31.25, -2.6, -11.45, 30.3)], ROOF, 4, TOPS, ACOU); roof(h, "r.ne", [(11.45, -2.6, 30.7, 31.5)], ROOF, 4, TOPS, ACOU)
for i, (x0, y0, x1, y1) in enumerate(lights3):  # skylights on curbs
    p = kit.slab(f"skylight.{i}", x0 - 0.05, y0 - 0.05, x1 + 0.05, y1 + 0.05, ROOF + 0.42, 0.08, "glass", 5, None, None, kind="roof", inside=False, supports=",".join(q.name for q in kit.panels if q.name.startswith("r.foyer.") and abs(q.center[0] - (x0 + x1) / 2) < 4.4)); m = p.mesh((0, 0, 0)); n = 2 if i != 1 else 3
    for a, c, d, e in ((x0 - 0.12, y0 - 0.12, x1 + 0.12, y0), (x0 - 0.12, y1, x1 + 0.12, y1 + 0.12), (x0 - 0.12, y0, x0, y1), (x1, y0, x1 + 0.12, y1)): m.box((a, c, ROOF - 0.3), (d, e, ROOF + 0.42), TRIM, "z-")
    for j in range(n):
        for k in range(3): u, v = x0 + (x1 - x0) * j / n, y0 + (y1 - y0) * k / 3; g = [(u, v, ROOF + 0.4), (u + (x1 - x0) / n, v, ROOF + 0.4), (u + (x1 - x0) / n, v + (y1 - y0) / 3, ROOF + 0.4), (u, v + (y1 - y0) / 3, ROOF + 0.4)]; m.face(g, "glass#b9c6c4", (0, 0, 1)); m.face([(q[0], q[1], q[2] - 0.01) for q in g], "glass#b9c6c4", (0, 0, -1))
    for j in range(n + 1): u = x0 + (x1 - x0) * j / n; m.box((u - 0.03, y0, ROOF + 0.36), (u + 0.03, y1, ROOF + 0.44), BRONZE_)
    for k in range(4): v = y0 + (y1 - y0) * k / 3; m.box((x0, v - 0.03, ROOF + 0.36), (x1, v + 0.03, ROOF + 0.44), BRONZE_)

# ---- Walls that run through the storeys of the block.
hallwall = Looks("plaster#b3a58c@0.12", None, None, "paint#5a4433@0.12", "planks#6b452b@0.1", "plaster#b3a58c@0.12")
for o, side in ((-1, "w"), (1, "e")):
    x = 11.3 * o; top_y = 31.5 if o > 0 else 31.5
    P(f"H{side}0", (x, 0.3), (x, top_y), PIT - 0.35, U - 0.3, 0, [dict(at=21.2 + 0.4, wide=1.7, high=STAGE + 2.3 - (PIT - 0.35), leaf=None)], thick=0.3, build="block", kind="wall", looks=hallwall)
    P(f"H{side}2", (x, -2.6), (x, top_y), U - 0.3, T - 0.3, 2, [gap(1.45, 2.5, 3.1)], thick=0.3, build="block", kind="wall", looks=hallwall)
    P(f"H{side}3", (x, -2.6), (x, top_y), T - 0.3, ROOF - 0.3, 3, [], thick=0.3, build="block", kind="wall", looks=hallwall)
P("Hs0", (-11.15, 0.3), (11.15, 0.3), G, U - 0.3, 0, [dict(at=11.15 + x, wide=1.8, high=2.4, leaf="open", panels="half", door="planks#5d3a26@0.08", hinge=k) for k, x in enumerate((-6.0, 6.0))], thick=0.3, build="block", kind="wall", looks=hallwall)
P("Hs2", (-11.15, 3.7), (11.15, 3.7), U, T, 2, [dict(at=11.15 + x, wide=1.5, high=2.3, leaf="open", panels="half", door="planks#5d3a26@0.08", hinge=k) for k, x in enumerate((-6.0, 6.0))], thick=0.3, build="block", kind="wall", looks=hallwall)
P("Hs3", (-11.15, 3.7), (11.15, 3.7), T, ROOF - 0.3, 3, [], thick=0.3, build="block", kind="wall", looks=hallwall)
# Lobby ends, the store's two inner walls, and the tall rehearsal room.
for o, x in ((-1, WI - 0.2), (1, EI + 0.2)):
    P(f"lob{o}.g", (x, -10.1), (x, S), G, U - 0.3, 0, [gap(3.4, 2.2, 2.7)], build="block", kind="wall"); P(f"lob{o}.u", (x, -10.1), (x, S), U - 0.3, WING - 0.3, 2, [], build="block", kind="wall")
P("sto.s", (13.7, 17.0), (30.7, 17.0), L, G - 0.3, 0, [], thick=0.3, build="concrete", kind="wall", looks=Looks(CONC)); P("sto.w", (13.7, 17.0), (13.7, 31.5), L, G - 0.3, 0, [gap(12.4, 1.7, 2.35)], thick=0.3, build="concrete", kind="wall", looks=Looks(CONC))
for i, (x, y) in enumerate(((19.4, 21.8), (25.2, 21.8), (19.4, 26.8), (25.2, 26.8))): p = kit.panel(f"sto.c{i}", "column", "concrete", (x, y, (L + G - 0.3) / 2), 0, 0, (0.4, G - 0.3 - L, 0.4), 0); m = p.mesh((0, 0, 0), True); m.box((x - 0.2, y - 0.2, L), (x + 0.2, y + 0.2, G - 0.3), CONC, "z- z+"); m.box((x - 0.215, y - 0.215, L), (x + 0.215, y + 0.215, L + 1.2), "paint#b8943a@0.3", "z-")
under = [p for p in kit.panels if p.kind in ("wall", "column") and p.name.startswith(("sto.", "O.e.0.", "O.n2.0.", "He0."))]
for p in kit.panels:  # the floor over the store rests on the store, not on its neighbour in the choir room
    if p.name.startswith("g.perc."): near_ = sorted(under, key=lambda q: math.dist(q.center[:2], p.center[:2])); p.props["supports"] = ",".join(q.name for q in near_[:4])
