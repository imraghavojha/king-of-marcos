# The way down to the lobby under its white sign, the doors at the sides, the terrace behind the house, lamps, places, routes, the occupation.
from heraldry import hang, standard
land = terrain(HERE); W = Grounds(h, land); PAVE = ("concrete#b9a98f@0.4", "concrete#b09f85@0.45"); STEPC = "concrete#c4b9a4@0.4"
# ---- The front door: a stair between brick walls, down from the footway, a white box with the name across it.
CX, YF, YL, YH, DW, WW = F(MID(6), 0)[0], F(0, FRONT + OUT)[1], 10.6, 14.6, B0 - 0.02, 3.9; top_ = land(CX, YH) + 0.05
level_slab(h, "well.floor", [(CX - WW / 2 - 0.3, YF - 0.02), (CX + WW / 2 + 0.3, YF - 0.02), (CX + WW / 2 + 0.3, YL), (CX - WW / 2 - 0.3, YL)], DW, STEPC, land)
s.steps((CX, YL, DW), (CX, YH, top_), WW, 14, STEPC, riser="concrete#a89c86@0.45")
WT = 0.95
for o in (-1, 1):
    x = CX + o * (WW / 2 + 0.17); s.wall([(x, YF + 0.02), (x, YL), (x, YH)], [DW - 0.4, DW - 0.4, DW - 0.4], [WT, WT, WT], 0.34, BRICK, WHITES, build="brick", step=3.3); s.block(x - 0.24, YH, x + 0.24, YH + 0.48, land(x, YH) - 0.4, WT + 0.25, BRICK, WHITES, build="brick")
    f_ = Frame(CX + o * (WW / 2 - 0.09), 0, 0); p = kit.panel(f"well.rail{o}", "rail", "railing", (f_.x, (YL + YH) / 2, (DW + top_) / 2 + 0.55), math.pi / 2, 0, (YH - YL, 1.1 + top_ - DW, 0.05), 0); m = p.mesh((0, 0, 0)); m.beam((f_.x, YL, DW + 0.95), (f_.x, YH, top_ + 0.95), 0.05, 0.05, "steel#4a4c50@0.2"); [m.beam((f_.x, YL + (YH - YL) * t, DW + (top_ - DW) * t), (f_.x, YL + (YH - YL) * t, DW + (top_ - DW) * t + 0.95), 0.035, 0.035, "steel#4a4c50@0.2", caps=False) for t in (0.02, 0.35, 0.68, 0.98)]
    sheet(next(p for p in kit.panels if p.name.startswith("c.b0.0.6")).mesh((0, 0, 0)), Frame(CX, YF, 0), o * 1.75 - 0.18, B0 + 1.4, o * 1.75 + 0.18, B0 + 1.95, 0.02, "paint#fff0cf@0!0.8", 1); kit.light((CX + o * 1.75, YF + 0.4, B0 + 1.7), "#ffd7a1", 420, 7, "walk")
def sign():
    x0, x1, y0, y1, z0, z1 = CX - WW / 2 - 0.42, CX + WW / 2 + 0.42, 11.5, 12.3, WT + 0.06, WT + 1.16; near = ",".join(p.name for p in kit.panels if p.kind == "parapet" and abs(p.center[1] - 11.9) < 2.4 and abs(abs(p.center[0] - CX) - WW / 2 - 0.17) < 0.1)
    p = kit.panel("sign.box", "parapet", "metalSheet", ((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2), 0, 0, (x1 - x0, z1 - z0, y1 - y0), 0, supports=near); m = p.mesh((0, 0, 0)); m.box((x0, y0, z0), (x1, y1, z1), "paint#f1efe8@0.15"); m.box((x0 - 0.02, y0 - 0.02, z0 - 0.02), (x1 + 0.02, y1 + 0.02, z0 + 0.05), "paint#a3b04a@0.1")
    for y, o in ((y1, 1), (y0, -1)): m.quad((x0 + 0.08, y + 0.012 * o, z0 + 0.1), (x1 - 0.08, y + 0.012 * o, z0 + 0.1), (x1 - 0.08, y + 0.012 * o, z1 - 0.06), (x0 + 0.08, y + 0.012 * o, z1 - 0.06), "paint#fbf7ea@0.02!0.55", (0, o, 0)); small(m, "THE COLLAGE INN", (CX, y + 0.02 * o, z0 + 0.36), 0.44, "paint#3a2a22@0.05", (-o, 0, 0), fit=4.3)
    kit.light((CX, y1 + 1.0, z0 + 0.4), "#fff0d0", 900, 11, "walk"); kit.light((CX, y0 - 1.0, z0 - 0.4), "#fff0d0", 520, 8, "walk")
sign()

# ---- The hall stands in the hill: a paved forecourt slopes to the street, a level terrace lies round the west end and the back.
flipv = lambda u, v: Frame(*F(u, v), math.pi)  # looks out toward the street
TZ = F1 - 0.03; WX, EX, YB = -27.4, 9.5, -14.8; YR = F(0, -OUT)[1]; XW = F(0, 0)[0]
def strip_(x0, x1, ys, over): W.path([((x0 + x1) / 2, y) for y in ys], x1 - x0, over)
fx = [XW - 2.0 + i * (CX - WW / 2 - 0.36 - XW + 2.0) / 5 for i in range(6)], [CX + WW / 2 + 0.36 + i * (-XW + 0.07 - CX - WW / 2 - 0.36) / 5 for i in range(6)]
for xs in fx:
    for i, (a, c) in enumerate(zip(xs, xs[1:])): strip_(a, c, (YF + 0.02, 12.0, 15.2), PAVE if i % 2 else PAVE[::-1])
strip_(CX - 4.6, CX + 4.6, (YH, 16.2, 17.6), PAVE); W.path([(26.3, 15.2), (26.3, 8.4), (26.3, 2.0)], 5.9, PAVE); W.path([(27.6, 2.0), (27.6, -4.0), (28.2, -12.6)], 3.2)
def piece(tag, x0, y0, x1, y1, tone): level_slab(h, f"terr.{tag}", [(x0, y0), (x1, y0), (x1, y1), (x0, y1)], TZ, PAVE[tone], land, 0.3)
xs = [WX + (EX - WX) * i / 8 for i in range(9)]
for i, (a, c) in enumerate(zip(xs, xs[1:])): piece(f"b{i}", a, YB, c, YR - 0.02, i % 2)
piece("w0", WX, YR - 0.02, XW - 0.02, F(0, V0)[1] - 0.02, 0); piece("w1", WX, F(0, V0)[1] - 0.02, F(-1.9, 0)[0] - 0.02, F(0, V1)[1] + 0.02, 1); piece("w2", WX, F(0, V1)[1] + 0.02, XW - 0.02, YF, 0)
s.ramp((WX - 2.6, 0.04, land(WX - 2.6, 0.04) + 0.02), (WX, 0.04, TZ), 2.2, PAVE[0]); west = (WX - 2.6, 0.04); W.path([west, (-31.8, 1.2)], 2.0)
# East, the terrace ends in a brick wall above the lane; a stair goes down along it.
GY, GX = -13.7, EX + 4.4; low_ = land(GX, GY); s.steps((GX, GY, low_), (EX, GY, TZ), 1.9, 16, STEPC, riser="concrete#a89c86@0.45")
foot_ = lambda x, y: land(x, y) - 0.5
s.wall([(EX + 0.12, YR - 0.05), (EX + 0.12, GY + 1.0)], [foot_(EX, YR), foot_(EX, GY)], [TZ + 1.0, TZ + 1.0], 0.3, BRICK, WHITES, build="brick"); s.wall([(EX + 0.12, GY - 1.0), (EX + 0.12, YB - 0.12)], [foot_(EX, GY), foot_(EX, YB)], [TZ + 1.0, TZ + 1.0], 0.3, BRICK, WHITES, build="brick")
s.wall([(EX + 0.12, YB - 0.12), (5.0, YB - 0.12), (0.4, YB - 0.12), (-3.6, YB - 0.12)], [foot_(EX, YB), foot_(5, YB), foot_(0.4, YB), foot_(-3.6, YB)], [TZ + 1.0, TZ + 1.0, TZ + 1.0, TZ + 1.0], 0.3, BRICK, WHITES, build="brick")
for o in (-1, 1): m = kit.panels[-1].mesh((0, 0, 0)); y = GY + 0.88 * o; m.beam((GX, y, low_ + 0.95), (EX, y, TZ + 0.95), 0.05, 0.05, "steel#4a4c50@0.2"); [m.beam((GX + (EX - GX) * t, y, low_ + (TZ - low_) * t), (GX + (EX - GX) * t, y, low_ + (TZ - low_) * t + 0.95), 0.035, 0.035, "steel#4a4c50@0.2", caps=False) for t in (0.03, 0.35, 0.68)]
bins = W.door("bins", X.at(MID(12), -OUT), 0, 0, 2.6, 1.6, B0 - 0.02, 2.0)
SU = [(M[j] + 0.94) for _, j, *_ in STACKS]; esc0 = W.door("esc0", flipv(SU[0], FRONT + OUT), 0, 0, 1.24, 1.3, F1 - 0.02, 1.24); esc1 = (F(SU[1], 0)[0], YR - 1.4)
foot = (CX, 17.4); W.path([(GX, GY), (17.6, -13.8), (bins[0], -13.4), (28.2, -13.8), (37.4, -13.6)], 2.4); W.path([bins, (bins[0], -13.4)], 2.0)

# ---- What stands on the terrace: green tables, a grill, a line of lamps.
for i, (x, y) in enumerate(((-19.8, -12.6), (-15.6, -13.2), (-11.4, -12.4))): red_table(h, f"green{i}", x, y, TZ, i * 0.8, 4 if i % 2 else 3, "paint#8aa32c@0.12")
def grill(m, w, d, t):
    b_ = -t / 2; m.box((-w / 2, -d / 2, b_), (w / 2, d / 2, t / 2 - 0.12), BRICK, "z-"); m.box((-w / 2 - 0.04, -d / 2 - 0.04, t / 2 - 0.12), (w / 2 + 0.04, d / 2 + 0.04, t / 2 - 0.04), "concrete#c4b9a4@0.4"); m.box((-0.45, -0.25, t / 2 - 0.04), (0.45, 0.25, t / 2), "steel#33363a@0.4", "z-"); m.upright([(-0.4, b_ + 0.2), (0.4, b_ + 0.2), (0.4, b_ + 0.6), (-0.4, b_ + 0.6)], -d / 2 - 0.004, "paint#1b1816@0.3", -1)
solid(h, "grill", Frame(-8.2, -13.6, math.pi / 2), 0, 0, TZ, 1.5, 0.75, 0.95, 0, "brick", draw=grill)
for i, (x, y) in enumerate(((-21.6, -14.5), (-14.5, -14.5), (-7.4, -14.5))): p = kit.panel(f"pole{i}", "column", "steelColumn", (x, y, TZ + 1.5), 0, 0, (0.09, 3.2, 0.09), 0); m = p.mesh((0, 0, 0)); m.tube((x, y, TZ), (x, y, TZ + 3.05), 0.035, "paint#2a2b2d@0.2", 6, caps=False)
m = kit.panels[-1].mesh((0, 0, 0)); pts = [(-21.6 + 14.2 * i / 24, TZ + 3.0 - 0.5 * (1 - (2 * ((i % 12) / 12) - 1) ** 2)) for i in range(25)]
for (x0, z0), (x1, z1) in zip(pts, pts[1:]): m.beam((x0, -14.5, z0), (x1, -14.5, z1), 0.012, 0.012, IRON, caps=False); m.lathe([(0.0, -0.13), (0.045, -0.07), (0.0, 0)], (x0, -14.5, z0), "paint#ffdf9e@0!1.5", 5)
kit.light((-18.0, -13.9, TZ + 2.2), "#ffcf8a", 520, 9, "walk"); kit.light((-11.0, -13.9, TZ + 2.2), "#ffcf8a", 520, 9, "walk")
for i in range(6): rack(s, lambda x, y: TZ, -2.6 + i * 0.95, -14.2, math.pi / 2)
for i, (x, tone) in enumerate(((-2.45, "paint#8a3f34@0.2"), (0.4, "paint#3f6b8a@0.2"), (1.35, "paint#2b2d30@0.2"))): bicycle(s, lambda x, y: TZ, x, -14.1, math.pi / 2, tone, 0.1 if i % 2 else -0.1)
# Beds along the foot of the house, and lamps.
for i, (a, c, v) in enumerate(((0.6, 6.7, 1), (10.8, 13.7, 1), (14.4, 20.7, 1), (25.9, 32.2, 1), (32.9, 39.2, 1), (39.9, 46.0, 1))): y = YF + 0.12; angular_bed(h, f"front{i}", [F(a, 0)[:1] + (y + 1.15,), F(c, 0)[:1] + (y + 1.15,), F(c, 0)[:1] + (y,), F(a, 0)[:1] + (y,)][::-1], land, 0.32, wall="concrete#c4b9a4@0.4", seed=30 + i, thick=0.2)
for i, (a, c) in enumerate(((0.6, 3.2), (7.3, 13.8), (16.4, 20.6), (21.2, 32.0))): y = F(0, -OUT)[1] - 0.12; angular_bed(h, f"rear{i}", [F(a, 0)[:1] + (y,), F(c, 0)[:1] + (y,), F(c, 0)[:1] + (y - 1.1,), F(a, 0)[:1] + (y - 1.1,)][::-1], lambda x, y: TZ, 0.32, wall="concrete#c4b9a4@0.4", seed=40 + i, thick=0.2)
for x, y in ((-26.8, 2.2), (-26.8, -13.9), (-4.6, -14.2), (7.6, -11.2)): post_lamp(s, x, y, TZ)
for x, y in ((17.4, -15.6), (25.2, -11.2), (-3.4, 15.0), (3.5, 15.0), (-19.4, 14.6), (17.6, 14.6), (28.6, 8.4)): post_lamp(s, x, y, land(x, y) + 0.05)
for i, (x, y) in enumerate(((17.2, -10.6), (14.9, -10.6))): g = land(x, y); solid(h, f"waste{i}", Frame(x, y, 0), 0, 0, g, 1.7, 1.0, 1.3, 0, build="metalSheet", draw=wheelie)
[bin_bag(kit.panels[-1].mesh((0, 0, 0)), Frame(18.5 + i * 0.5, -10.4 - 0.3 * (i % 2)), 0, 0, land(18.5, -10.5)) for i in range(2)]

# ---- The army: the lobby is a checkpoint, the roof looks over the street. Set `occupied`.
hold = "occupied"
map_table(h, "occ.map", X.at(24.35, 9.95), 0, 0, B0, 0, w=1.7, d=1.0); radio(h, "occ.radio", X.at(30.9, 9.0, -math.pi / 2), 0, 0, B0, 0); kit.light((*F(24.35, 9.9), B0 + 1.9), "#ffb765", 420, 6, hold); crates(h, "occ.c0", X.at(M[2] + 1.4, 10.0), 0, 0, B0, 0, 4, seed=3); crates(h, "occ.c1", X.at(21.2, 2.2 - 0.0 + 9.6), 0, 0, B0, 0, 2, seed=5)
for x, y, z, k, t, l_ in ((*F(21.6, 13.2), B0, 0, 0.0, 1.8), (*F(25.4, 12.2), B0, 0, 0.25, 1.6), (*F(20.2, 7.95), F1, 1, 0.0, 1.8), (CX - 3.4, 16.4, land(CX - 3.4, 16.4) + 0.05, 0, 0.2, 2.2), (CX + 3.5, 16.4, land(CX + 3.5, 16.4) + 0.05, 0, -0.2, 2.2), (*F(20.0, 14.9), ROOF, 10, 0.0, 2.4), (*F(40.0, 14.9 - 0.2), ROOF, 10, 0.0, 2.4), (WX + 0.7, 2.6, TZ, 0, 1.4, 1.8)): bags(h, x, y, z, k, t, l_, 4)
[cot(h, f"occ.cot{i}", X.at(12.5 + i * 0.95, 1.4 - 0.0 + 10.6, math.pi / 2), 0, 0, B0, 0, seed=i + 4) for i in range(0)]; crates(h, "occ.c2", X.at(24.6, 12.8), 0, 0, ROOF, 10, 3, seed=8)
for i, j in enumerate((0, 11)): hang(kit, f"occ.h{i}", (*F(MID(j) + 1.75, FRONT + OUT + 0.06), UP[8]), 2.4, 6.5, 0.0, f"c.railf7.{j}", 7, seed=i)
standard(kit, s, (CX + 5.2, 16.0, land(CX + 5.2, 16.0)), 4.6, hold, ground=True)
exec(compile((HERE / "places.py").read_text(), "places.py", "exec"))
