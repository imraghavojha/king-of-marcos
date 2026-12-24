# The ground round the house, the corner before the door, the outer stair, the yard; what hangs on the walls and stands on the roofs. Runs inside model.py.
CO, CO2 = ("concrete#b9b2a3@0.45", "concrete#b0a998@0.45"), ("concrete#c6bca9@0.4", "concrete#bcb19c@0.45"); PAVE = "ashlar#cfc2a6@0.4"
for q in ((X0 + 0.1, Y0 + 0.1, X1, Y1 - 0.1), (X1 - 0.2, HY0 + 0.1, HX1 - 0.1, HY1 - 0.1), (TX0, TY0, TX1 - 0.1, TY1 - 0.1)): W.cuts.append(cut_box(kit, *q, G - 0.65))
W.cut([(X0 + 0.1, 14.9), ND(-2.9, 2.2), ND(2.9, 2.2), (-17.8, Y1 - 0.1)], G - 0.65)
gnd = lambda x, y: land(x, y) + 0.05
tx = (TX0 + TX1) / 2
# ---- The corner: one level slab before the door, the walk along both streets.
ST = F1 - 0.02; level_slab(h, "corner", [ND(-2.88, -0.32), ND(2.88, -0.32), ND(2.88, 3.4), ND(-2.88, 3.4)], ST, PAVE, land, 0.4); W.cut([ND(-2.88, 0), ND(2.88, 0), ND(2.88, 3.4), ND(-2.88, 3.4)], ST - 0.35)
c0 = ND(0, 3.38); W.path([c0, ND(0, 7.4), ND(0, 12.6)], 4.4, CO2, ends={c0: ST})
a0, a1 = ND(2.86, 1.7), ND(-2.86, 1.7); W.path([a0, (-17.6, 23.35), (-15.6, 21.05), (3.0, 21.05), (5.4, 22.95), (19.6, 22.2), (tx - 1.5, 22.2), (tx + 1.5, 22.2), (29.0, 22.2), (29.0, 10.0), (29.0, -10.0), (29.0, -21.8), (17.0, -21.8), (8.3, -22.8), (SDOOR + 1.6, -22.8), (SDOOR - 1.6, -22.8), (-12.0, -22.8), (-23.0, -22.8), (-23.0, 0.0), (-23.0, 12.0), (-24.9, 14.6), a1], 2.8, CO2, ends={a0: ST, a1: ST, (3.0, 21.05): gnd(4.0, 20.9), (tx - 1.5, 22.2): TZ - 0.02, (tx + 1.5, 22.2): TZ - 0.02, (SDOOR - 1.6, -22.8): G - 0.03, (SDOOR + 1.6, -22.8): G - 0.03})  # one ribbon round the whole house
W.path([(-7.4, 23.25), (-1.6, 23.25)], 1.7, CO2)
level_slab(h, "pad.s", [(SDOOR - 0.85, Y0 - 0.25), (SDOOR + 0.85, Y0 - 0.25), (SDOOR + 0.85, Y0 + 0.32), (SDOOR - 0.85, Y0 + 0.32)], G - 0.01, CO2[0], land); W.path([(SDOOR, -24.15), (SDOOR, -31.0)], 2.6, CO2, ends={(SDOOR, -24.15): gnd(SDOOR, -23.5)})
# ---- The street door of the little tower.
level_slab(h, "pad.t", [(tx - 1.6, TY1 - 0.02), (tx + 1.6, TY1 - 0.02), (tx + 1.6, TY1 + 0.95), (tx - 1.6, TY1 + 0.95)], TZ - 0.02, PAVE, land, 0.5)
# ---- The outer stair to the terrace on the low roof.
SY, SW = 20.12, 1.9; zg = gnd(3.9, 20.6); p = kit.slab("os.land", X1 + 0.02, HY1 - 0.3, STX, SY + SW / 2, WRF, 2.6, "concrete", 0, PAVE, None, edge=STUC, inside=False); b.floors.append((X1, HY1 - 0.3, STX, SY + SW / 2, WRF, p))
s.steps((X1 - 2.6, SY + 0.23, zg), (X1 + 0.02, SY + 0.23, WRF), SW - 0.46, 9, PAVE); s.wall([(X1 + 0.02, SY + SW / 2 + 0.09), (X1 - 2.6, SY + SW / 2 + 0.09)], zg - 0.5, [WRF + 0.95, zg + 0.95], 0.18, STUC, STONE, build="brick")
n0 = len(kit.panels); b.rail("os.r0", (X1 + 0.05, SY + SW / 2 - 0.05), (STX, SY + SW / 2 - 0.05), WRF, 1, 1.02, {"steel": True, "top": IRONB, "bars": IRONB}); b.rail("os.r1", (STX - 0.05, HY1), (STX - 0.05, SY + SW / 2 - 0.05), WRF, 1, 1.02, {"steel": True, "top": IRONB, "bars": IRONB}); outdoors(since(n0))
W.cut([(X1 - 2.6, 19.6), (STX, 19.0), (STX, SY + SW / 2), (X1 - 2.6, SY + SW / 2)], zg - 0.3)
# ---- The yard before the roller doors.
APR = G - 0.02; ya = -15.4; AR = [(X1 + 0.05, ya), (HX1 + 0.1, ya), (HX1 + 0.1, HY0 + 0.32), (X1 + 0.05, HY0 + 0.32)]; level_slab(h, "apron", AR, APR, CO[0], land, 1.2); W.cut([(X1 + 0.1, ya), (HX1, ya), (HX1, HY0), (X1 + 0.1, HY0)], APR - 0.35)
for i in range(4): x0 = X1 + 0.1 + i * 4.86; W.path([(x0 + 2.43, ya - 0.02), (x0 + 2.43, -20.2)], 4.86, CO, ends={(x0 + 2.43, ya - 0.02): APR})
s.wall([(HX1 + 0.2, HY0), (HX1 + 0.2, -20.2)], -2.6, [APR + 0.75, APR + 0.75], 0.2, STUC, STONE, build="brick")
def out_thing(name, x, y, z, w, d, t, draw, turn=0.0, build="metalSheet", k=0, set_=None): p = solid(h, name, Frame(x, y, turn), 0, 0, z, w, d, t, k, build=build, draw=draw, set_=set_); outdoors([p]); return p
def van(m, w, d, t):
    """A box van, its shutter up, half loaded with mattresses."""
    b0 = -t / 2; C1_, C2_ = "paint#e3e0d6@0.3", "paint#6b2a2c@0.25"; x0, x1 = -w / 2 + 2.0, w / 2
    for z0, z1, y0, y1 in ((b0 + 0.75, b0 + 0.85, -d / 2, d / 2), (t / 2 - 0.05, t / 2, -d / 2, d / 2), (b0 + 0.85, t / 2 - 0.05, -d / 2, -d / 2 + 0.05), (b0 + 0.85, t / 2 - 0.05, d / 2 - 0.05, d / 2)): m.box((x0, y0, z0), (x1, y1, z1), C1_)
    m.box((x0, -d / 2 + 0.05, b0 + 0.85), (x0 + 0.05, d / 2 - 0.05, t / 2 - 0.05), C1_); [m.box((x0, o * (d / 2 + 0.004) - 0.004, b0 + 1.25), (x1, o * (d / 2 + 0.004) + 0.004, b0 + 1.6), C2_, "x- x+") for o in (-1, 1)]
    ring_ = [(-w / 2, b0 + 0.45), (-w / 2, b0 + 1.2), (-w / 2 + 0.55, b0 + 1.35), (-w / 2 + 0.95, b0 + 2.15), (x0 - 0.05, b0 + 2.2), (x0 - 0.05, b0 + 0.45)]; e = d / 2 - 0.08
    for o in (-1, 1): m.face([(a, o * e, c) for a, c in ring_], C1_, (0, o, 0)); m.face([(-w / 2 + 0.7, o * (e + 0.006), b0 + 1.4), (-w / 2 + 1.0, o * (e + 0.006), b0 + 2.02), (x0 - 0.2, o * (e + 0.006), b0 + 2.04), (x0 - 0.2, o * (e + 0.006), b0 + 1.4)], "paint#2b3238@0.05", (0, o, 0))
    for i, ((a, c), (a1, c1)) in enumerate(zip(ring_, ring_[1:] + ring_[:1])): m.quad((a, -e, c), (a1, -e, c1), (a1, e, c1), (a, e, c), "paint#2b3238@0.05" if i == 2 else C1_, ((-1, 0, 0), (-0.2, 0, 1), (-1, 0, 0.4), (0, 0, 1), (1, 0, 0), (0, 0, -1))[i])
    m.box((-w / 2 - 0.06, -e, b0 + 0.4), (-w / 2, e, b0 + 0.62), IRONB); [m.box((-w / 2 - 0.02, o * 0.75 - 0.16, b0 + 0.78), (-w / 2, o * 0.75 + 0.16, b0 + 0.98), "paint#f1ecd8@0.05", "x+") for o in (-1, 1)]; m.box((x0, -0.4, b0 + 0.45), (x1, 0.4, b0 + 0.75), IRON, "z+")
    [m.tube((x, o * (d / 2 - 0.14) - 0.12, b0 + 0.4), (x, o * (d / 2 - 0.14) + 0.12, b0 + 0.4), 0.4, IRON, 14) for x in (-w / 2 + 0.95, w / 2 - 1.15) for o in (-1, 1)]; [m.box((x0 + 0.1 + i * 0.02, -d / 2 + 0.1, b0 + 0.86 + i * 0.17), (x0 + 2.1, -d / 2 + 1.08, b0 + 1.02 + i * 0.17), NAVY) for i in range(7)]; [m.box((x0 + 0.12, 0.1, b0 + 0.86 + i * 0.17), (x0 + 2.12, 1.08, b0 + 1.02 + i * 0.17), NAVY) for i in range(4)]
out_thing("van", 23.95, -15.6, APR, 6.3, 2.35, 2.95, van, math.pi / 2); out_thing("cartout", 20.3, -13.6, APR, 1.3, 0.7, 1.0, handcart, 0.9); out_thing("pileout", 9.6, -12.3, APR, 1.2, 1.0, 1.5, on_pallet(cartons(21)), 0.1)
out_thing("skip", 9.2, -18.0, gnd(9.2, -18.0), 3.6, 1.8, 1.4, lambda m, w, d, t: (m.box((-w / 2, -d / 2, -t / 2 - 0.1), (w / 2, d / 2, t / 2 - 0.25), "paint#4b6a52@0.45", "z- z+"), [m.box((-w / 2, y, -t / 2), (w / 2, y + 0.04, t / 2 - 0.05), "paint#4b6a52@0.45") for y in (-d / 2, d / 2 - 0.04)], m.box((-w / 2 + 0.05, -d / 2 + 0.05, 0), (w / 2 - 0.05, d / 2 - 0.05, 0.12), "rust#6b4a38@0.6", "z-"), [m.beam((-1.3 + q * 0.5, -0.6, 0.1), (-0.7 + q * 0.5, 0.6, 0.5 + 0.1 * (q % 2)), 0.1, 0.06, (MAPLE, BLACKW, NAVY)[q % 3]) for q in range(5)], m.box((0.2, -0.7, 0.12), (1.5, 0.3, 0.3), NAVY)), 0.05)
for i in range(3): out_thing(f"bin{i}", 12.6 + i * 0.75, -11.6, APR, 0.6, 0.7, 1.05, lambda m, w, d, t, c=("paint#3b5a46@0.3", "paint#2f4c6d@0.3", "paint#3b4046@0.3")[i]: wheelie(m, w, d, t, c), math.pi, build="metalDoor")
[s.bollard(x, -11.5, APR) for x in (21.2, 25.75, 11.0)]
# ---- On the terrace: tables, planters, the pipe along the roof. On the main roof the units the aerial shows, with their duct.
rt = lambda name, x, y, z, w, d, t, draw, turn=0.0, k=4: out_thing(name, x, y, z, w, d, t, draw, turn, k=k)
for i, (x, y) in enumerate(((10.4, 1.6), (13.2, -1.6), (10.6, -4.4))): n0 = len(kit.panels); red_table(h, f"terr.t{i}", x, y, WRF, 0.4 * i, 4, "paint#a32f26@0.12"); outdoors(since(n0)); kit.panels[-1].props["supports"] = min((p_ for p_ in kit.panels if p_.name.startswith("roof.h")), key=lambda p_: math.dist(p_.center[:2], (x, y))).name
def trough(m, w, d, t):
    m.box((-w / 2, -d / 2, -t / 2), (w / 2, d / 2, t / 2 - 0.35), "lumber#8a6a46@0.4", "z-"); r = random.Random(int(w * 100))
    for i in range(int(w / 0.3)): x = -w / 2 + 0.18 + i * 0.3; [m.face([(x - 0.1, y, t / 2 - 0.36), (x + 0.1, y, t / 2 - 0.36), (x + e, y + e * 0.6, t / 2 - r.uniform(0, 0.1))], ("canvas#5f7347@0.3", "canvas#7a7f4e@0.3")[i % 2], (0, o, 0.2)) for y in (-0.06, 0.08) for o in (1, -1) for e in (r.uniform(-0.15, 0.15),)]
for i, (x, y, w_, t_) in enumerate(((8.3, 7.0, 2.4, 0), (15.0, 3.4, 2.4, math.pi / 2), (8.3, -8.6, 2.4, 0), (13.0, 6.6, 2.4, 0.0))): out_thing(f"terr.p{i}", x, y, WRF, w_, 0.55, 0.85, trough, t_, build="woodFloor", k=1)
def ductpipe(m, w, d, t): m.box((-w / 2, -d / 2, -t / 2 + 0.25), (w / 2, d / 2, t / 2), "seamMetal#d8cfb8@0.3"); n = max(2, round(w / 2.4)); [m.box((x - 0.06, -d / 2 - 0.08, -t / 2), (x + 0.06, d / 2 + 0.08, -t / 2 + 0.25), "lumber#8b734b@0.5", "z-") for x in [-w / 2 + w * (i + 0.5) / n for i in range(n)]]; [m.box((-w / 2 + w * i / n - 0.02, -d / 2 - 0.02, -t / 2 + 0.23), (-w / 2 + w * i / n + 0.02, d / 2 + 0.02, t / 2 + 0.02), GALVA) for i in range(1, n)]
for i in range(3): out_thing(f"terr.d{i}", 19.6, 7.9 - 5.4 * i, WRF, 5.36, 0.7, 0.75, ductpipe, math.pi / 2, k=1)
unit = lambda m, w, d, t: (lambda q: vent_unit(q, w, d, t))(Sunk(m, -t / 2))
class Sunk:
    """Draws a piece made to stand on z = 0 into a mesh whose middle is the piece's middle."""
    def __init__(self, m, dz): self.m, self.dz = m, dz
    def _p(self, p): return (p[0], p[1], p[2] + self.dz)
    def box(self, a, c, *r): self.m.box(self._p(a), self._p(c), *r)
    def beam(self, a, c, *r, **k): self.m.beam(self._p(a), self._p(c), *r, **k)
    def tube(self, a, c, *r, **k): self.m.tube(self._p(a), self._p(c), *r, **k)
    def lathe(self, prof, at, *r, **k): self.m.lathe(prof, self._p(at), *r, **k)
for i, (x, y, w_, d_, t_) in enumerate(((-13.6, 4.4, 2.2, 1.6, 1.35), (-0.9, 3.4, 2.4, 1.6, 1.4), (-0.6, -5.4, 2.0, 1.5, 1.3), (-11.0, -13.6, 2.6, 1.8, 1.5), (-14.6, -15.6, 1.8, 1.6, 1.2), (14.0, 14.6, 2.2, 1.5, 1.3), (23.0, -7.4, 1.8, 1.4, 1.2))): out_thing(f"unit{i}", x, y, RF if i < 5 else WRF, w_, d_, t_, unit, 0.0 if i % 2 else math.pi / 2, k=4 if i < 5 else 1)
for i, (x, y, l_, t_) in enumerate(((-2.6, 0.7, 6.6, math.pi / 2), (-5.4, -2.9, 4.6, 0.0), (-8.0, -7.6, 8.6, math.pi / 2))): out_thing(f"duct{i}", x, y, RF, l_, 0.62, 0.72, ductpipe, t_, k=4)
# ---- On the walls: the portal of the corner door, corner stones, brackets under the eaves, lamps, signs.
E_ = {f_.name: f_ for f_, *_ in X.edges + Y.edges + Z.edges}
def wall_of(f_, u, k): return min((pn for (k_, _), pn in f_.cells.items() if k_ == k), key=lambda p: math.dist(p.center[:2], f_.point(u)[:2]))
def lamp_on(f_, u, z, k, circuit="yard", candela=620): m = f_.mesh(wall_of(f_, u, k)); m.box((u - 0.16, 0, z - 0.09), (u + 0.16, 0.1, z + 0.09), IRON, "y-"); m.box((u - 0.13, 0.1, z - 0.065), (u + 0.13, 0.15, z + 0.065), "paint#ffe9c4@0!0.9", "y-"); kit.light(f_.point(u, 0.6, z - 0.15), "#ffe6bd", candela, 11, circuit)
def lantern_on(f_, u, z, k, candela=700):
    m = f_.mesh(wall_of(f_, u, k)); m.beam((u, 0, z + 0.32), (u, 0.3, z + 0.32), 0.035, 0.035, IRONB); m.lathe([(0.03, 0.3), (0.13, 0.2), (0.11, -0.12), (0.03, -0.16)], (u, 0.3, z), IRONB, 6); m.lathe([(0.115, 0.17), (0.1, -0.1)], (u, 0.3, z), "paint#ffe3b0@0!0.9", 6); kit.light(f_.point(u, 0.7, z), "#ffd9a2", candela, 10, "yard")
fc = fdoor; cu = fc.length / 2; m = fc.mesh(fc.cells[1, 0])
for o in (-1, 1): u = cu + o * 1.78; m.box((u - 0.27, 0, F1 - 0.05), (u + 0.27, 0.22, F1 + 3.0), STONE, "y-"); m.box((u - 0.33, 0, F1 - 0.05), (u + 0.33, 0.28, F1 + 0.45), "ashlar#cbbd9f@0.4", "y-"); m.box((u - 0.32, 0, F1 + 2.82), (u + 0.32, 0.28, F1 + 3.0), STONE, "y-"); lantern_on(fc, cu + o * 2.45, F1 + 2.2, 1)
m2 = fc.mesh(fc.cells[2, 0]); m.box((cu - 2.15, 0, F1 + 3.0), (cu + 2.15, 0.26, F1 + 3.43), MAROON, "y-"); m2.box((cu - 2.25, 0, F2), (cu + 2.25, 0.4, F2 + 0.14), STONE, "y-"); small(m, "HOUSING", (cu, 0.265, F1 + 3.1), 0.24, CREAM, (-1, 0, 0), fit=3.6)

for f_ in (E_["p.w"], E_["p.n"], E_["p.e1"], E_["p.s"]):  # brackets under the eaves
    n = round(f_.length / 1.45)
    for i in range(n): u = (i + 0.5) * f_.length / n; mm = f_.mesh(wall_of(f_, u, 3)); mm.face([(u - 0.05, 0.09, RF - 0.62), (u - 0.05, 0.46, RF - 0.12), (u - 0.05, 0.09, RF - 0.12)], "planks#6d4c31@0.3", (-1, 0, 0)); mm.face([(u + 0.05, 0.09, RF - 0.62), (u + 0.05, 0.46, RF - 0.12), (u + 0.05, 0.09, RF - 0.12)], "planks#6d4c31@0.3", (1, 0, 0)); mm.quad((u - 0.05, 0.09, RF - 0.62), (u + 0.05, 0.09, RF - 0.62), (u + 0.05, 0.46, RF - 0.12), (u - 0.05, 0.46, RF - 0.12), "planks#6d4c31@0.3", (0, 1, -1))
def quoins(f_, end, ks):
    """Stones of two lengths up a corner."""
    for k in ks:
        L_ = f_.length; z0, z1 = max(UP[k], F1), UP[k + 1] - 0.2; n = round((z1 - z0) / 0.42); u0 = 0 if end == 0 else L_; mm = f_.mesh(wall_of(f_, min(max(u0, 0.3), L_ - 0.3), k))
        for i in range(n): w_ = 0.62 if i % 2 else 0.4; a, c = (-0.03, w_) if end == 0 else (L_ - w_, L_ + 0.03); mm.box((a, 0, z0 + (z1 - z0) * i / n + 0.02), (c, 0.035, z0 + (z1 - z0) * (i + 1) / n - 0.02), STONE, "y- z-")
for f_, e in ((E_["p.w"], 0), (E_["p.s"], 1), (E_["p.s"], 0), (E_["p.e2"], 1), (E_["p.n"], 1), (E_["p.e0"], 0), (E_["p.b1"], 0), (E_["p.b1"], 1)): quoins(f_, e, (1, 2, 3))
for f_ in (E_["p.w"], E_["p.n"], E_["p.s"]):  # small iron balconies under every other window of the second floor
    for (k, i), pn in f_.cells.items():
        if k != 2 or i % 2 == 0: continue
        a, c = [p_ for p_ in (0, 1)]; w_ = f_.length / (f_.last + 1); u = (i + 0.5) * w_; mm = f_.mesh(pn); z = F2 + 0.72; mm.box((u - 1.15, 0, z - 0.06), (u + 1.15, 0.34, z), STONE, "y-"); [mm.beam((x0, y0, z + e), (x1, y1, z + e), 0.03, 0.03, IRONB, caps=False) for e in (0.08, 0.62) for x0, y0, x1, y1 in ((u - 1.12, 0.31, u + 1.12, 0.31), (u - 1.12, 0, u - 1.12, 0.31), (u + 1.12, 0, u + 1.12, 0.31))]; [mm.box((u - 1.12 + 0.224 * j - 0.008, 0.302, z), (u - 1.12 + 0.224 * j + 0.008, 0.318, z + 0.62), IRONB, "z- z+") for j in range(11)]
ES = E_["p.s"]; us = X1 - SDOOR; lamp_on(ES, us - 1.4, G + 2.6, 0); lamp_on(ES, us + 1.4, G + 2.6, 0); mm = ES.mesh(ES.cells[0, 1]); mm.box((us - 1.3, 0, G + 2.55), (us + 1.3, 0.9, G + 2.67), STONE, "y-"); [mm.beam((us + o * 1.15, 0, G + 2.05), (us + o * 1.15, 0.8, G + 2.55), 0.06, 0.06, "planks#6d4c31@0.3", caps=False) for o in (-1, 1)]
QS = E_["q.s"]; mm = QS.mesh(QS.cells[0, 2]); mm.box((9.2, 0, G + 3.85), (13.6, 0.05, G + 4.3), MAROON, "y-"); small(mm, "RECEIVING", (11.4, 0.055, G + 3.96), 0.26, CREAM, (-1, 0, 0), fit=3.4)
for u in (2.8, 11.4): lamp_on(QS, u, G + 4.62, 0)
lamp_on(QS, 7.1, G + 2.7, 0); TN = E_["t.n"]; lamp_on(TN, TN.length / 2, TZ + 2.75, 0); mm = TN.mesh(TN.cells[0, 0]); EE = E_["p.e1"]; lamp_on(EE, HY1 - TERR + 1.3, WRF + 2.1, 1, "terrace", 420); ZW = E_["t.w1"]; lamp_on(ZW, 0.6, WRF + 2.35, 1, "terrace", 300)
FW_ = E_["p.w"]; [lamp_on(FW_, u, F1 + 0.2, 1, candela=380) for u in (9.0, 22.6)]; FN_ = E_["p.n"]; [lamp_on(FN_, u, F1 + 0.2 if u < 9 else F1 - 0.1, 1 if u < 9 else 0, candela=380) for u in (4.1, 16.3)]
tz = ND(5.4, 5.4); s.totem(*tz, land(*tz), ND.angle, "HOUSING", ("KEYS AND ROOMS", "DOOR ON THE CORNER")); [s.lamp(x, y, land(x, y)) for x, y in (ND(-3.9, 6.4), ND(3.9, 4.4), (-9.0, 23.3), (12.5, 25.0), (30.9, 12.0), (30.9, -6.0), (-24.9, 2.0), (-24.9, -14.0), (0.6, -26.0), (18.2, -24.2))]; s.bin(*ND(-3.3, 3.9), land(*ND(-3.3, 3.9))); [rack(s, land, -6.0 + 1.0 * i, 23.3, math.pi / 2) for i in range(4)]; bicycle(s, land, -5.5, 23.3, math.pi / 2, "paint#3f7f5a@0.25")
rg = lambda *q: [list(p) for p in q]
save_info(kit, cuts=W.cuts, clear=[rg(ND(-4.2, -1), ND(4.2, -1), ND(4.2, 13.4), ND(-4.2, 13.4)), [[-20.0, 19.5], [30.6, 19.5], [30.6, 23.8], [-20.0, 23.8]], [[-24.8, -24.6], [-21.0, -24.6], [-21.0, 15.4], [-24.8, 15.4]], [[-24.8, -24.6], [31.0, -24.6], [31.0, -21.0], [-24.8, -21.0]], [[6.6, -24.6], [31.0, -24.6], [31.0, -11.0], [6.6, -11.0]], [[26.2, -12.0], [31.0, -12.0], [31.0, 23.8], [26.2, 23.8]], [[-2.8, -31.6], [0.6, -31.6], [0.6, -21.0], [-2.8, -21.0]]])
