# Ground, stairs, terrace, everything on the roofs. Runs inside model.py after furnish.py.
FN = {f.name: f for f in walls_}; MULCH, LAWN = "gravelRoof#4a3626@0.6", "canvas#66683f@0.3"; TERRTILE = "tileFloor#b3664a@0.25"; DRUMSKIN = "canvas#e9dcc0@0.15"
gz = lambda x, y: land(x, y) + 0.03
def terr(f, widths, gaps=(), seed=0, hedge=1.5, cell=3.0):
    """Terraced beds along a wall: strips side by side, each as high as the hill there. They close the gap where the hill was cut for the rooms."""
    e = 0.0
    for c, w in [*sorted(gaps), (f.length + 9, 9)]:
        z = min(f.length, c - w / 2)
        if z - e > 0.5:
            n = max(1, round((z - e) / cell)); v0 = 0.0
            for j, wide in enumerate(widths):
                for i in range(n):
                    q = [f.point(e + (z - e) * (i + di) / n, v0 + dv)[:2] for di, dv in ((0, 0), (1, 0), (1, wide), (0, wide))]; g = [land(*p) for p in q]; top = sum(g) / 4 + 0.05; quadslab("bed", q, top, MULCH if j == 0 else LAWN, max(0.8, top - 0.2)); x, y = [sum(p[k] for p in q) / 4 for k in (0, 1)]
                    for t in ((0.27, 0.73) if j == 0 else ()): hx, hy, _ = f.point(e + (z - e) * (i + t) / n, v0 + wide * 0.55); shrub(hx, hy, top, 0.4 + 0.13 * ((i * 7 + seed + int(t * 3)) % 3), i + seed)
                v0 += wide
        e = c + w / 2
wide3 = (1.5, 1.5, 1.2)
terr(FN["ws"], wide3, [(12.78, 3.52)], 1); terr(FN["ww"], wide3, [(12.8, 3.0)], 2); terr(FN["wm"], wide3, [(7.4, 1.0)], 3); terr(FN["tw0"], (1.5, 1.3), (), 4); terr(FN["tn0"], (1.5, 1.3), (), 5); terr(FN["te0"], (1.5, 1.3), (), 6); terr(FN["wn"], (1.5, 1.3, 1.3), [(0.0, 2.8)], 7)
terr(FN["en"], (1.4,), [(2.4, 3.4)], 8); terr(FN["ee"], (1.5, 1.3, 1.2), [(11.85, 4.4)], 9); terr(FN["tb0"], (1.5, 1.3), (), 10); terr(FN["tb1"], (1.5, 1.3, 1.4), [(11.4, 1.9)], 11); terr(FN["fw"], (1.5, 1.3), (), 12)
[quadslab("bed", q, t, MULCH) for q, t in ((rect(X1, -20.9, X1 + 2.8, -18.12), 0.05 + land(26, -19.5)), (rect(X0 - 2.8, Y1, X0, Y1 + 2.8), land(-26.4, 13.2) + 0.05), (rect(TX0 - 2.8, TY, TX0, TY + 2.8), land(-18.6, 21.8) + 0.05), (rect(TX1, TY, TX1 + 2.8, TY + 2.8), land(-11, 21.8) + 0.05))]

for i, (cx, cy) in enumerate(((X0, Y0), (X0, Y1))):  # the two west corners, square by square
    if i: continue
    for a in range(3):
        for c in range(3): u0, u1 = [sum(wide3[:t]) for t in (a, a + 1)]; v0, v1 = [sum(wide3[:t]) for t in (c, c + 1)]; quadslab("bed", rect(cx - u1, cy - v1, cx - u0, cy - v0), sum(land(cx - u, cy - v) for u in (u0, u1) for v in (v0, v1)) / 4 + 0.05, MULCH if not a and not c else LAWN, 1.4)
# ---- The forecourt under the folded roof: flags, a wall that holds the hill, steps on the low side.
PZ = 2.18; PX0, PX1, PY = -0.1, 14.3, -21.6
for i in range(5):
    for j in range(2): x0, x1, y0, y1 = PX0 + (PX1 - PX0) * i / 5, PX0 + (PX1 - PX0) * (i + 1) / 5, PY + (FY - PY) * j / 2, PY + (FY - PY) * (j + 1) / 2; quadslab("plaza", rect(x0, y0, x1, y1), PZ, STONE if (i + j) % 2 else WALK, PZ + 0.6)
REGIONS.append((rect(PX0, PY, PX1, FY), PZ)); s.wall([(PX0 - 0.15, FY), (PX0 - 0.15, PY - 0.15), (6.9, PY - 0.15)], 0.2, [land(-0.4, FY) + 0.45, land(-0.4, PY) + 0.45, land(6.9, PY - 0.3) + 0.45], 0.3, BRICK, BAND, "brick")
y1 = -24.2; s.ramp((8.9, y1, land(8.9, y1) + 0.02), (8.9, PY, PZ), 3.6, WALK, PZ - 0.1); REGIONS.append((rect(7.1, y1 + 1.2, 10.7, PY), PZ))
s.steps((17.0, -20.0, land(17.0, -20.0) + 0.02), (PX1, -20.0, PZ), 2.8, 10, WALK, cheeks=None); s.pipe_rail((17.0, -21.5, land(17, -21.5)), (PX1, -21.5, PZ)); s.pipe_rail((17.0, -18.55, land(17, -18.6)), (PX1, -18.55, PZ)); s.pipe_rail((10.9, PY + 0.06, PZ), (PX1, PY + 0.06, PZ))
s.bench(3.0, -20.9, PZ, math.pi); s.bench(12.2, -20.9, PZ, math.pi); s.bin(4.6, -21.0, PZ); s.pot(5.0, -18.9, PZ, 0.5); s.pot(9.0, -18.9, PZ, 0.5); s.totem(11.4, -22.6, land(11.4, -22.6), 0.0, "HINDS CENTER", ("CLASSROOMS", "READING ROOM", "COMPUTERS"))
s.lamp(5.6, -23.2, land(5.6, -23.2)); s.lamp(18.4, -22.4, land(18.4, -22.4)); s.lamp(-10.2, -20.6, land(-10.2, -20.6)); s.lamp(28.8, -8.0, land(28.8, -8)); s.lamp(4.0, 15.6, land(4, 15.6)); s.lamp(-27.6, 2.6, land(-27.6, 2.6))
for x in (3.8, 7.8, 11.8): m = next(p for p in kit.panels if p.name == f"fold.{min(5, int((x - CX0) / w_))}").mesh((0, 0, 0)) if (w_ := (CX1 - CX0) / 6) else None; m.box((x - 0.5, -19.8, CZ - 0.02), (x + 0.5, -19.65, CZ + 0.06), "paint#fff1d8@0!0.8", ""); kit.light((x, -19.7, CZ - 0.4), "#ffe6bd", 800, 8, "walk")

# ---- The way in from the street above: down between two walls to the reading room door.
QX0, QX1 = -14.85, -11.95; qy, zq = -19.9, land(-13.4, -20.9) + 0.02; quadslab("walk", rect(QX0, -15.4, QX1, Y0), PZ, WALK, PZ + 0.5); s.steps((-13.4, -15.4, PZ), (-13.4, qy, zq), QX1 - QX0, 13, WALK); REGIONS.append((rect(QX0, -15.4, QX1, Y0), PZ)); [REGIONS.append((rect(QX0, -15.4 - 1.5 * (i + 1), QX1, -15.4 - 1.5 * i), PZ + (zq - PZ) * i / 3)) for i in range(2)]
for x in (QX0 - 0.15, QX1 + 0.15): s.wall([(x, Y0 - 0.02), (x, -15.4), (x, qy)], 0.2, [max(PZ + 0.5, land(x, Y0) + 0.35), land(x, -15.4) + 0.45, zq + 0.55], 0.3, BRICK, BAND, "brick")
quadslab("walk", [(QX0 - 0.3, qy - 1.5), (QX1 + 0.3, qy - 1.5), (QX1 + 0.3, qy), (QX0 - 0.3, qy)], zq, WALK, zq + 0.3); s.pipe_rail((-13.4, -15.6, PZ), (-13.4, qy, zq)); f = Facade(kit, "porch", (-11.8, Y0 - 1.5), (-15.0, Y0 - 1.5)); p = kit.panel("porch", "roof", "slab", (-13.4, Y0 - 0.8, 5.35), 0, 0, (3.4, 1.6, 0.18), 2, supports=",".join(q.name for q in kit.panels if q.name.startswith("ws.1.") and abs(q.center[0] + 13.5) < 2.6 and q.kind == "wall"), shows=True) if False else None

for x0, x1 in ((QX0 - 2.7, QX0 - 0.3), (QX1 + 0.3, QX1 + 2.7)):  # grass steps on both sides of the sunken stair
    for i in range(4): y = Y0 - 4.2 - 1.3 * i; quadslab("bed", rect(x0, y - 1.3, x1, y), sum(land(a, c) for a in (x0, x1) for c in (y, y - 1.3)) / 4 + 0.05, LAWN, 5)
def bank(a, z, width, host="plaza", over=WALK):
    """Sloping pavement on a hillside; it is carried by the forecourt beside it."""
    n = len(kit.panels); s.ramp((*a, land(*a) + 0.05), (*z, land(*z) + 0.05), width, over, 0.9)
    for p in kit.panels[n:]: p.props["supports"] = min((q for q in kit.panels if q.name.startswith(host)), key=lambda q: math.dist(q.center[:2], p.center[:2])).name
bank((-4.1, PY - 1.95), (7.1, PY - 1.95), 3.4); bank((-2.2, FY), (-2.2, PY - 0.3), 3.7); quadslab("plaza", rect(FX1 + 0.02, FY, 14.3, -18.12), PZ, WALK, PZ + 0.6)

# ---- West, north and east doors.
f = FN["ww"]; quadslab("walk", rect(X0 - 2.9, -1.6, X0, 1.4), PZ, WALK, PZ + 0.5); REGIONS.append((rect(X0 - 2.9, -1.6, X0, 1.4), PZ)); quadslab("walk", rect(X0 - 5.0, -1.6, X0 - 2.9, 1.4), PZ - 0.02, WALK, PZ + 0.5) if land(X0 - 4, 0) < PZ + 0.1 else s.name("walk"); walllamp(f, "ww.1", 14.2, S_ + 2.6)
f = FN["en"]; quadslab("walk", rect(6.2, Y1, 9.6, Y1 + 2.4), G - 0.02, WALK, 0.8); s.ramp((7.9, Y1 + 4.6, land(7.9, Y1 + 4.6) + 0.02), (7.9, Y1 + 2.4, G - 0.02), 2.6, WALK); walllamp(f, "en.0", 3.9, G + 2.7); walllamp(f, "en.0", 0.9, G + 2.7)
f = FN["ee"]; quadslab("walk", rect(X1, -1.7, X1 + 1.7, 1.7), G - 0.02, WALK, 1.9); xe = X1 + 4.3; s.steps((xe, 0.0, land(xe, 0) + 0.02), (X1 + 1.7, 0.0, G - 0.02), 2.4, 9, WALK); [s.pipe_rail((X1 + 1.7, y, G), (xe, y, land(xe, y))) for y in (-1.25, 1.25)]; [s.pipe_rail((X1 + 0.05, y, G), (X1 + 1.65, y, G)) for y in (-1.62, 1.62)]; walllamp(f, "ee.0", 10.6, G + 2.7)
# A rack of forgotten bicycles by the back door.
x, y = 12.6, 14.6; g = land(x, y); quadslab("walk", rect(10.6, 13.6, 14.6, 15.6), g + 0.04, WALK, 0.7); p = kit.panel("bikerack", "rail", "railing", (x, y, g + 0.45), 0, 0, (3.6, 0.9, 0.5), 0); m = p.mesh((x, y, g + 0.04)); [m.tube((-1.6 + i * 0.64, -0.2, 0.0), (-1.6 + i * 0.64, -0.2, 0.75), 0.025, STEEL_, 6) for i in range(6)]; m.tube((-1.6, -0.2, 0.75), (1.6, -0.2, 0.75), 0.025, STEEL_, 6)
def bicycle(m, x, y, z, turn, tint):
    F = lab.Frame(x, y, turn); wh = lambda u: [m.tube(F(u + 0.33 * math.cos(a), 0, z + 0.34 + 0.33 * math.sin(a)), F(u + 0.33 * math.cos(a + 0.628), 0, z + 0.34 + 0.33 * math.sin(a + 0.628)), 0.018, INKY, 4, caps=False) for a in (i * 0.628 for i in range(10))]; wh(-0.5); wh(0.52); [m.beam(F(a, 0, z + c), F(d, 0, z + e), 0.03, 0.03, tint, caps=False) for a, c, d, e in ((-0.5, 0.34, -0.1, 0.32), (-0.1, 0.32, -0.22, 0.88), (-0.18, 0.75, 0.36, 0.8), (-0.1, 0.32, 0.36, 0.75), (0.52, 0.34, 0.34, 0.98), (-0.5, 0.34, -0.2, 0.75))]; F.box(m, (-0.34, -0.06, z + 0.88), (-0.1, 0.06, z + 0.93), INKY); m.beam(F(0.34, -0.25, z + 0.99), F(0.34, 0.25, z + 0.99), 0.025, 0.025, INKY)
bicycle(m, -0.95, 0.35, 0, q90, "paint#7f2620@0.2"); bicycle(m, 0.3, 0.38, 0, q90 + 0.12, "paint#2c4a5c@0.2"); bicycle(m, 1.0, 0.33, 0, q90 - 0.1, "paint#c9b37a@0.2")

# ---- The terrace over the instrument store: red tiles, tables, a coffee hut. Chest, hut, cooling unit, wall: the way up to the low roof.
for i, (x, y, t) in enumerate(((18.2, -15.2, 0.3), (21.4, -16.4, 1.0), (22.9, -14.6, 0.7))): s.patio(x, y, S_, t)
for i, (x, y) in enumerate(((18.2, -15.2), (22.9, -14.6))): m = b.on(x, y, S_); m.tube((x, y, S_), (x, y, S_ + 2.5), 0.025, STEEL_, 7); m.lathe([(0.17, 0.95), (0.12, 1.6), (0.05, 2.45), (0.02, 2.6)], (x, y, S_), ("canvas#a8512e@0.15", "canvas#c98f2e@0.15")[i], 8)
[s.pot(x, y, S_, 0.45) for x, y in ((16.9, -17.4), (24.0, -17.4), (17.1, -13.5))]
HUT = "planks#8a5c38@0.15"; p = kit.panel("hut", "parapet", "studSiding", (14.75, -16.95, S_ + 1.2), 0, 0, (1.9, 2.4, 1.7), 1); m = p.mesh((14.75, -16.95, S_)); m.box((-0.95, -0.85, 0), (0.95, 0.85, 2.3), HUT, "z- z+"); m.box((-1.05, -0.95, 2.3), (1.05, 0.95, 2.42), BRONZE); m.box((0.95, -0.6, 1.0), (0.97, 0.6, 1.95), "paint#2b2420@0.1", "x-"); m.box((0.95, -0.7, 0.94), (1.25, 0.7, 1.0), OAK); m.box((0.95, -0.7, 1.97), (1.35, 0.7, 2.02), "canvas#a8512e@0.1"); m.text("COFFEE", (0.975, 0.0, 2.1), 0.17, PAPER, 0.004, right=(0, 1, 0), fit=1.2); [m.box((0.98, -0.45 + i * 0.3, 1.0), (1.12, -0.25 + i * 0.3, 1.12 + 0.05 * (i % 2)), (PAPER, "paint#c9a13d@0.1", "paint#7a3f2a@0.1")[i % 3], "z-") for i in range(3)]
p = kit.panel("hut.unit", "parapet", "metalSheet", (14.5, -17.05, S_ + 2.42 + 0.5), 0, 0, (1.1, 1.0, 1.1), 2, supports="hut"); m = p.mesh((14.5, -17.05, S_ + 2.42)); m.box((-0.55, -0.55, 0.08), (0.55, 0.55, 1.0), "paint#cfd0ca@0.35", "z-"); m.box((-0.5, -0.5, 0), (0.5, 0.5, 0.08), INKY); m.lathe([(0.4, 1.005), (0, 1.005)], (0, 0, 0), INKY, 12)
p = kit.panel("chest", "parapet", "woodPost", (14.6, -15.55, S_ + 0.45), 0, 0, (1.5, 0.9, 0.8), 1); m = p.mesh((14.6, -15.55, S_)); m.box((-0.75, -0.4, 0), (0.75, 0.4, 0.82), OAK, "z-"); m.box((-0.78, -0.43, 0.82), (0.78, 0.43, 0.9), WALNUT); walllamp(FN["es"], "es.1", 7.6, S_ + 2.5); walllamp(FN["es"], "es.1", 3.9, S_ + 2.5)

# ---- On the roofs: units, ducts, hatches, an aerial.
TOP = U; unit("ac.0", O, -20.4, -8.0, 3.6, 2.0, 1.7, 0.0, 0); unit("ac.1", O, -7.6, 6.6, 3.0, 1.9, 1.6, q90, 1); duct("dw0", O, [(-18.5, -8.0, U + 0.9), (-12.6, -8.0, U + 0.9), (-12.6, -3.2, U + 0.9)]); duct("dw1", O, [(-6.4, 6.6, U + 0.8), (0.6, 6.6, U + 0.8)])
TOP = R; unit("ac.2", O, 11.2, 5.4, 4.2, 2.2, 1.9, 0.0, 0); unit("ac.3", O, 17.4, -8.6, 2.8, 1.9, 1.6, q90, 1); duct("du0", O, [(13.4, 5.4, R + 0.9), (18.4, 5.4, R + 0.9), (18.4, 9.6, R + 0.9)]); duct("du1", O, [(16.3, -8.6, R + 0.8), (10.2, -8.6, R + 0.8)])
for i, (x, y, z) in enumerate(((-3.6, -8.6, U), (-21.6, 6.6, U), (2.6, 9.0, U), (7.4, -10.4, R), (21.8, 9.8, R), (8.0, 9.4, R))): k = 2 if z < 7 else 3; p = kit.panel(f"hatch.{i}", "parapet", "metalSheet", (x, y, z + 0.3), 0, 0, (1.3, 0.6, 1.3), k); m = p.mesh(None); m.box((-0.65, -0.65, -0.3), (0.65, 0.65, 0.18), "paint#e3e2dc@0.3", "z-"); m.box((-0.7, -0.7, 0.18), (0.7, 0.7, 0.28), "paint#a9c4cc@0.1!0.1", "z-")
for i, (x, y, z) in enumerate(((-23.4, -3.0, U), (-15.8, 4.4, U), (-10.2, -10.9, U), (1.4, -4.6, U), (9.4, -16.2, U), (4.2, -14.4, U), (13.4, -3.0, R), (21.0, -10.6, R), (15.2, 10.2, R))): p = kit.panel(f"vent.{i}", "column", "steelColumn", (x, y, z + 0.45), 0, 0, (0.24, 0.9, 0.24), 3 if z < 7 else 4); p.mesh(None).lathe([(0.09, -0.45), (0.09, 0.3), (0.16, 0.32), (0.13, 0.45), (0.0, 0.45)], (0, 0, 0), "steel#9b9ea0@0.3", 9)
p = kit.panel("aerial", "column", "steelColumn", (-14.9, 16.2, R + 1.25), 0, 0, (0.3, 2.5, 0.3), 4); m = p.mesh((-14.9, 16.2, R)); m.tube((0, 0, 0), (0, 0, 2.5), 0.035, STEEL_, 7); [m.beam((-0.7 + 0.12 * i, 0, 1.35 + 0.3 * i), (0.7 - 0.12 * i, 0, 1.35 + 0.3 * i), 0.02, 0.02, STEEL_) for i in range(4)]
s.bench(-17.0, -10.8, U, 0) if False else None; m = b.on(-14.9, 13.0, U); m.box((-16.86, 12.5, U), (-16.46, 14.0, U + 0.45), "planks#a88a5c@0.3", "z-")
kit.light((-14.9, 19.4, U + 3.4), "#ffd9a0", 420, 8, "roof"); m = b.above(-14.9, 19.4, U); m.box((-15.1, 19.2, TTOP - 1.5), (-14.7, 19.6, TTOP - 1.35), "paint#fff0d0@0!0.8", "") if False else None
