"""Chemistry behind the Quad. python3 tools/city/heroes/landmark-chem/model.py

y points to State Street, the Quad lies at -y. A big square block turned 44 degrees (frame E: u along its Quad front from the west
corner, v into the building) meets a long bar along State Street (building axes). The hill falls from the Quad to the street, so the
lobby is the third level from below. What is known and what is guessed is in NOTES.md.
"""
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE))
from parts import *  # noqa: E402,F403
import parts  # noqa: E402

h = Hall(HERE); kit, b, s = h.kit, h.inside, h.street; land = Land(HERE)
from inside import Looks  # noqa: E402

BRICK, STONE, WHITE, RED = "brickTan#b5a88f@0.18", "plaster#d8cfbc@0.12", "paint#e6e4dc@0.15", "membrane#6e3230@0.45"
FRAME, DARKGLASS, BASE = "paint#2a2c2e@0.1", "glass#46525a", "brickTan#a3967e@0.35"
WALL, TERRAZZO, LABFLOOR, CEIL, WALK, SOFFIT = "paint#e3dfd3@0.06", "granite#b7b0a2@0.05", "tileFloor#c6c5ba@0.2", "ceilingTile#dedcd4@0.08", "concrete#c3bcae@0.35", "plaster#dedad0@0.12"
halls.WHITEWALL = WALL; halls.FRAME = FRAME
b.looks = Looks(WALL, None, None, "paint#5b5f61@0.1", "planks#8a6a49@0.08", "paint#3e4143@0.1")
LV = [-4.95, -1.0, 3.42, 7.8, 11.5, 15.1]; G_, A_, B_, C_, D_, TOP = LV; PAR = 1.0

# ---- The survey's corners. E is the turned block.
SV = [tuple(p) for p in kit.info["footprints"][0]]
E = lab.Frame(*SV[4], math.atan2(SV[5][1] - SV[4][1], SV[5][0] - SV[4][0])); O = lab.Frame()
def uv(p): dx, dy = p[0] - E.x, p[1] - E.y; return (dx * E.c + dy * E.s, dy * E.c - dx * E.s)
Q = SV; U1 = uv(Q[5])[0]; V6 = uv(Q[6])[1]; V17 = uv(Q[17])[1]; V18 = uv(Q[18])[1]; VN = uv(Q[3])[1]  # the notch ends at VN, the link runs from VN to V18
if "--uv" in sys.argv: print([(i, *(round(v, 2) for v in uv(p))) for i, p in enumerate(Q)])

sh = Shell(h, LV[:5], TOP + PAR, BRICK, thick=0.4)
def storeyfix(p, k):
    """Walls that start high above the ground stand on what is under them, not on the hill."""
    p.props["storey"] = k


# ---- Openings. The two upper floors lie in one deep recess per bay.
def slot(w=1.5, hh=2.3, sill=0.9, **more): return dict(w=w, h=hh, sill=sill, cols=max(1, round(w / 0.9)), rows=2, frame=FRAME, pane=DARKGLASS, deep=0.28, **more)
def door(w=2.0, hh=2.4, **more): return dict(w=w, h=hh, door=True, cols=2 if w > 1.5 else 1, rows=1, frame=FRAME, pane=DARKGLASS, deep=0.25, **more)


RB = 0.5  # how far the glass lies back
def recess(f, s0, s1, w, first, last, c=None):
    """One bay of floors C and D: jambs from sill to head, glass far back, a white sill sloping between the floors, a white shade on top."""
    c = (s0 + s1) / 2 if c is None else c; l, r = c - w / 2, c + w / 2; t = 0.6; lo, zs, zh, mid, z2, z3, top = C_ - 0.4, C_ + 0.85, C_ + 3.35, D_, D_ + 0.85, D_ + 2.95, TOP + PAR; f0, f1 = f.mitre0 if first else 0, f.mitre1 if last else 0
    p = f.panel(f"{f.name}.3.{round(c, 1)}", s0, s1, lo, mid, "studBrick", t, 3, opening=(l, zs, r, zh)); q = f.panel(f"{f.name}.4.{round(c, 1)}", s0, s1, mid, top, "studBrick", t, 4, opening=(l, z2, r, z3)); m, n = f.mesh(p), f.mesh(q)
    m.upright([(s0, lo), (s1, lo), (s1, zs), (s0, zs)], 0, BRICK); n.upright([(s0, z3 + 0.2), (s1, z3 + 0.2), (s1, top), (s0, top)], 0, BRICK)
    for a, b_ in ((s0, l), (r, s1)): m.upright([(a, zs), (b_, zs), (b_, mid), (a, mid)], 0, BRICK); n.upright([(a, mid), (b_, mid), (b_, z3 + 0.2), (a, z3 + 0.2)], 0, BRICK)
    for x, o in ((l, 1), (r, -1)): m.quad((x, 0, zs), (x, -t, zs), (x, -t, mid), (x, 0, mid), BRICK, (o, 0, 0)); n.quad((x, 0, mid), (x, -t, mid), (x, -t, z3 + 0.2), (x, 0, z3 + 0.2), BRICK, (o, 0, 0))
    y0, slope = -0.04, lambda z: -0.04 - (RB - 0.06) * (z - zh - 0.12) / (z2 - zh - 0.12); m.box((l, -0.12, zs - 0.09), (r, 0.03, zs), WHITE, "y-"); m.quad((l, -t, zs), (r, -t, zs), (r, 0, zs), (l, 0, zs), WHITE, (0, 0, 1))
    m.quad((l, -RB, zh), (r, -RB, zh), (r, y0, zh), (l, y0, zh), WHITE, (0, 0, -1)); m.upright([(l, zh), (r, zh), (r, zh + 0.12), (l, zh + 0.12)], y0, WHITE); m.quad((l, y0, zh + 0.12), (r, y0, zh + 0.12), (r, slope(mid), mid), (l, slope(mid), mid), WHITE, (0, 1, 0.4)); n.quad((l, slope(mid), mid), (r, slope(mid), mid), (r, -RB, z2), (l, -RB, z2), WHITE, (0, 1, 0.4))
    n.quad((l, -t, z3), (r, -t, z3), (r, 0, z3), (l, 0, z3), WHITE, (0, 0, -1)); n.box((l + 0.02, -RB, z3 + 0.02), (r - 0.02, 0.32, z3 + 0.1), WHITE); n.upright([(l, z3), (r, z3), (r, z3 + 0.2), (l, z3 + 0.2)], -0.02, WHITE)
    i, j = f.mesh(p, True), f.mesh(q, True); ar = lambda z: Arch(c, w / 2, z, "flat"); i.pierced(s0, s1, C_, mid, -t, WALL, ar(zh), zs, -1); j.pierced(s0, s1, mid, TOP, -t, WALL, ar(z3), z2, -1); i.quad((l, -t, zh), (r, -t, zh), (r, -RB, zh), (l, -RB, zh), WALL, (0, 0, -1)); j.quad((l, -t, z2), (r, -t, z2), (r, -RB, z2), (l, -RB, z2), WHITE, (0, 0, 1))
    n.upright([(s0, TOP), (s1, TOP), (s1, top), (s0, top)], -t, BRICK, -1); n.sweep([(0, top - 0.04), (0.05, top - 0.04), (0.05, top + 0.07), (-t - 0.05, top + 0.07)], s0, s1, WHITE, f0, f1); n.quad((s0, -t - 0.05, top - 0.04), (s1, -t - 0.05, top - 0.04), (s1, -t - 0.05, top + 0.07), (s0, -t - 0.05, top + 0.07), WHITE, (0, -1, 0))
    for tag, k, a, e in (("3", 3, zs, zh), ("4", 4, z2, z3)): g = f.panel(f"{f.name}.{tag}.{round(c, 1)}w", l, r, a, e, "glass", 0.1, k, kind="window", out=-RB); lab.glaze(f.mesh(g), ar(e), a, -RB, max(2, round(w / 1.15)), 2, FRAME, DARKGLASS, blind=(0, 0, 0.35, 0, 0.55, 0, 0)[(int(c * 3) + k * 2) % 7])
    return p, q


def upper(name, a, z, bays, w, mitre=(1, 1), ends=0.0, plain=()):
    """Floors C and D of one front. `plain` bays stay brick with a slit."""
    f = Facade(kit, name, a, z, *mitre); n = bays; wd = (f.length - 2 * ends) / n
    cuts = [ends + wd * i for i in range(n + 1)]; cuts[0], cuts[-1] = 0, f.length
    for i in range(n): c = ends + wd * (i + 0.5); recess(f, cuts[i], cuts[i + 1], (1.0 if i in plain else w), i == 0, i == n - 1, c)
    sh.facades.append(f); return f


run = sh.run
LOW = -1.7  # foundations of the levels that stand on the hill
N0 = E(0, 0); CX = 24.0
def blank(k, n): return [(0, n, None)]


# Upper floors all round.
upper("qf", Q[5], Q[4], 6, 3.5)                                  # to the Quad
upper("ne", Q[6], Q[5], 5, 3.3)                                  # to Old Main's drive
upper("st", Q[7], Q[6], 9, 3.2)                                  # State Street
upper("nw", Q[8], Q[7], 3, 3.2, (0.4, 0.4))
upper("ct", Q[18], Q[17], 4, 3.0, (0, -0.4))                     # the court
upper("cb", Q[17], Q[16], 4, 2.7, (-0.4, 0.4))
upper("cw", Q[16], Q[15], 1, 1.6, (0.4, -1)); upper("cd", Q[15], Q[14], 2, 3.0, (-1, 1)); upper("we", Q[14], Q[13], 1, 3.2, (1, 1)); upper("wn", Q[13], Q[12], 1, 1.0, (1, 0)); upper("wk", Q[12], Q[8], 1, 1.0, (0, 0))
upper("nt", Q[4], Q[3], 1, 1.0, (1, -1))
# Lobby level.
UL = U1; VG = 4.6  # the glass wall of the lobby
hallwin = dict(w=0.55, h=2.6, sill=0.9, cols=1, rows=1, frame=FRAME, pane=DARKGLASS, deep=0.3)
run("ne2", Q[6], E(UL, VG), (2,), lambda k, n: [(0, 2.6, slot(1.4)), (2.6, 4.9, None), (4.9, 8.0, hallwin), (8.0, 11.2, hallwin), (11.2, 14.4, hallwin), (14.4, 17.6, hallwin), (17.6, 20.0, door(1.3)), (20.0, n, slot(1.8, 2.5, 0.6))])
run("st2", Q[7], Q[6], (2,), lambda k, n: even(n, 5.22, slot(2.4, 2.4, 0.9)))
run("nw2", Q[8], Q[7], (2,), lambda k, n: even(n, 5.3, slot(2.4, 2.4, 0.9)))
run("ct2", E(0, 20.0), Q[17], (2,), lambda k, n: even(n, 4.7, slot(2.4)))
run("cg2", Q[18], E(0, 20.0), (2,), lambda k, n: even(n, 3.9, slot(2.2)), foot=LOW)
run("cb2", Q[17], Q[16], (2,), lambda k, n: even(n, 4.87, slot(2.2)))
for nm, i, j, o in (("cw2", 16, 15, None), ("we2", 14, 13, slot(2.4)), ("wn2", 13, 12, None), ("wk2", 12, 8, None)): run(nm, Q[i], Q[j], (2,), lambda k, n, o=o: [(0, n, o)])
run("cd2", Q[15], Q[14], (2,), lambda k, n: even(n, 5.6, slot(2.4)))
run("nt2", E(0, VG), Q[3], (2,), lambda k, n: [(0, n, None)], foot=LOW)
# Court level, and the dock under the west half.
XG = -9.5  # east of this line the court level stands on the hill
gx = lambda x: x - Q[7][0]
run("ne1", Q[6], E(UL, 10.0), (1,), lambda k, n: [(0, 4.2, None), (4.2, 8.6, None), (8.6, 13, None), (13, n, None)], foot=LOW - 0.5, wall=BASE)
run("st1", (XG, Q[6][1]), Q[6], (1,), lambda k, n: [(0, 4.4, slot(2.2, 2.2, 1.1)), (4.4, 8.8, slot(2.2, 2.2, 1.1)), (8.8, 13.2, slot(2.2, 2.2, 1.1)), (13.2, 17.6, slot(2.2, 2.2, 1.1)), (17.6, 22.6, None), (22.6, 26.0, door(2.0, 2.4)), (26.0, n, slot(2.0, 1.0, 2.4))], foot=LOW - 1.2, wall=BASE)
run("st0", Q[7], (XG, Q[6][1]), (0, 1), lambda k, n: [(0, 1.2, None), (1.2, 6.8, dict(w=4.4, h=3.3, door=True, build="rollDoor", solid="corrugated#8b8d8c@0.4", cols=1, rows=1, frame=FRAME, deep=0.25) if k == 0 else slot(2.2, 2.2, 1.1)), (6.8, 9.6, door(1.2) if k == 0 else None), (9.6, n, None if k == 0 else slot(2.2, 2.2, 1.1))], foot=-7.4, wall=BASE)
for nm, i, j, foot in (("nw1", 8, 7, -8.4), ("wk1", 12, 8, -9.0), ("wn1", 13, 12, -9.0), ("we1", 14, 13, -8.6), ("cd1", 15, 14, -6.6), ("cw1", 16, 15, -6.0)):
    run(nm, Q[i], Q[j], (0,), lambda k, n: even(n, 5.4), foot=foot, wall=BASE); run(nm + "+", Q[i], Q[j], (1,), lambda k, n: even(n, 5.4, slot(2.0, 2.0, 1.2) if n > 6 else None), wall=BASE)
run("cb0", (XG, -0.44), Q[16], (0, 1), lambda k, n: [(0, 3.4, None if k == 0 else door(1.5, 2.35, at=2.5)), (3.4, 4.9, None), (4.9, 9.6, None if k == 0 else slot(2.0, 2.0, 1.2)), (9.6, n, None if k == 0 else slot(2.0, 2.0, 1.2))], foot=-6.0, wall=BASE)
run("cb1", Q[17], (XG, -0.44), (1,), lambda k, n: [(0, n, slot(2.4, 1.5, 1.9))], foot=LOW - 0.6, wall=BASE)
run("ct1", E(0, 20.0), Q[17], (1,), lambda k, n: [(0, 5.0, None), (5.0, 9.6, slot(2.2, 1.6, 1.8)), (9.6, n, slot(2.2, 2.2, 1.1))], foot=LOW - 0.6, wall=BASE)
for p in kit.panels:  # rows whose lowest course hangs over the dock level
    if p.name.split(".")[0].endswith("+") or p.name.startswith(("st0.1", "cb0.1")): storeyfix(p, 1 if p.kind == "wall" else 1)
for p in kit.panels:
    if p.name.split(".")[0] in ("ne2", "st2", "nw2", "ct2", "cb2", "cw2", "we2", "wn2", "wk2", "cd2"): storeyfix(p, 2)

NE_GRADE = [p for p in kit.panels if p.name in ("ne2.2.6", "ne2.2.7")]

# ---- The name tower at the joint with Centennial, plain brick without windows, and the link over the passage to the court.
TT = 18.45
tw = Shell(h, [B_, C_, D_, TOP], TT, BRICK, thick=0.35, first=2)
order = [2, 1, 0, 25, 24, 23, 22, 21, 20, 19]
for i, j in zip(order, order[1:]): tw.run(f"tw{i}", Q[i], Q[j], (0, 1, 2, 3), lambda k, n: [(0, n, None)], foot=-0.4, rooms=True)
hole = lambda k: {0: door(1.2, 2.35), 1: dict(w=1.9, h=2.5, open=True), 2: dict(w=1.9, h=2.5, open=True), 3: door(1.2, 2.2)}[k]
tw.run("twl", Q[19], Q[2], (0, 1, 2, 3), lambda k, n: [(0, n, hole(k))], foot=-0.4)
lk = Shell(h, [C_ - 0.4, D_], TOP + PAR, BRICK, thick=0.35, first=3)
lk.run("lkn", Q[3], Q[2], (0, 1), lambda k, n: [(0, n, dict(w=1.2, h=2.0, sill=1.4 if k == 0 else 1.0, cols=1, rows=2, frame=FRAME, pane=DARKGLASS, deep=0.25))]); lk.run("lks", Q[19], Q[18], (0, 1), lambda k, n: [(0, n, dict(w=1.2, h=2.0, sill=1.4 if k == 0 else 1.0, cols=1, rows=2, frame=FRAME, pane=DARKGLASS, deep=0.25))])
for f in (*tw.facades, *lk.facades): sh.facades.append(f)
run("ps", Q[18], Q[3], (2,), lambda k, n: [(0, n, door(1.3, 2.35, at=n / 2))], foot=LOW)
for p in kit.panels:
    if p.name.startswith("lk"): storeyfix(p, 3 + int(p.name.split(".")[1]))
for f in tw.facades:  # a thin pale coping, and a joint of shadow where the brick meets the ground
    for p in [p for p in kit.panels if p.name.startswith(f.name + ".3.") and p.kind == "wall"]: m = f.mesh(p); n = f.length; m.sweep([(0, TT), (0.05, TT), (0.05, TT + 0.1), (-0.4, TT + 0.1)], 0, n, WHITE, 1, 1); m.upright([(0, TOP), (n, TOP), (n, TT), (0, TT)], -0.35, BRICK, -1)
for f, g in zip(tw.facades, tw.facades[1:]):  # the inner faces have to meet round the corners that point into the tower
    if f.dir[0] * g.dir[1] - f.dir[1] * g.dir[0] < 0.5: continue
    for k, lo in enumerate((B_, C_, D_, TOP)):
        hi = (C_, D_, TOP, TT)[k]
        for q, s0, s1 in ((f, f.length, f.length + 0.35), (g, -0.35, 0.0)): m = q.mesh([p for p in kit.panels if p.name.startswith(f"{q.name}.{k}.") and p.kind == "wall"][-1 if q is f else 0], k < 3); m.upright([(s0, lo), (s1, lo), (s1, hi), (s0, hi)], -0.35, WALL if k < 3 else BRICK, -1)
NAME = "CHYMISTRY"  # one letter changed
f = next(f for f in tw.facades if f.name == "tw1"); f.mesh(next(p for p in kit.panels if p.name == "tw1.3.0")).text(NAME, (f.length / 2, 0.0, 16.55), 0.42, "paint#efeadd@0.05", 0.05, right=(-1, 0, 0), fit=f.length, solid=0.045)
f = next(f for f in tw.facades if f.name == "tw0"); f.mesh(next(p for p in kit.panels if p.name == "tw0.3.0")).text(NAME, (f.length / 2, 0.0, 16.45), 0.6, "paint#efeadd@0.05", 0.05, right=(-1, 0, 0), fit=f.length, solid=0.045)

# ---- Floors.
def egrid(name, rects, z, thick, build, storey, over, under=None, holes=(), shown=False, edge=None, step=5.2, kind="floor"):
    """Slabs in the turned block, in its own axes."""
    made = []
    for x0, y0, x1, y1 in rects:
        xs, ys = {x0, x1} | {v for q in holes for v in (q[0], q[2]) if x0 < v < x1}, {y0, y1} | {v for q in holes for v in (q[1], q[3]) if y0 < v < y1}
        def fine(t):
            t = sorted(t); o = [t[0]]
            for a, c in zip(t, t[1:]): n = max(1, math.ceil((c - a) / step - 0.05)); o += [a + (c - a) * (i + 1) / n for i in range(n)]
            return o
        fx, fy = fine(xs), fine(ys)
        for a, c in zip(fx, fx[1:]):
            for d, e in zip(fy, fy[1:]):
                if any(q[0] < (a + c) / 2 < q[2] and q[1] < (d + e) / 2 < q[3] for q in holes): continue
                rim = any(abs(v - w) < 1e-6 and lo < m_ < hi for q in holes for v, w, m_, lo, hi in ((a, q[2], (d + e) / 2, q[1], q[3]), (c, q[0], (d + e) / 2, q[1], q[3]), (d, q[3], (a + c) / 2, q[0], q[2]), (e, q[1], (a + c) / 2, q[0], q[2])))
                made.append(slab4(kit, b, f"{name}.{len(made)}", [E(a, d), E(c, d), E(c, e), E(a, e)], z, thick, build, storey, over, under, edge or ("paint#6a6d70@0.1" if rim else None), inside=not shown))
    return made


P_ = lambda name, ring, z, t, build, st, over, under, **more: pieces(kit, b, name, ring, z, t, build, st, over, under, **more)
HU, HV0, HV1 = 17.2, 10.0, 26.4  # the lecture hall: u from HU to the outer wall
WX = -14.6; Wf = lab.Frame(WX, 6.4, math.pi)  # west stair, climbing toward the court
def west(z0, z1): r = well(0, 0, z0, z1); return (WX - r[2], 6.4 - r[3], WX - r[0], 6.4 - r[1])
SU0, SU1, SV0, SV1 = 11.7, 13.9, 11.7, 19.7  # lobby stair
WESTEND = [Q[7], Q[8], Q[12], Q[13], Q[14], Q[15], Q[16]]
REST = [E(0, 20.0), E(UL, 20.0), Q[6], *WESTEND, Q[17]]
CARP = {2: TERRAZZO, 3: LABFLOOR, 4: "tileFloor#b9ab8e@0.2"}
CONC = "concrete#a8a49a@0.35"
GS, US = 3.2, 3.1  # the dock and the solvent store stop short of the court wall, so the hill outside can stay as it is
P_("g", [(XG, 16.57), Q[7], (-23.9, GS), (XG, GS)], G_, 0.4, "slab", 0, CONC, None)
P_("aw", [(XG, 16.57), *WESTEND, (XG, -0.44)], A_, 0.35, "slab", 1, "concrete#b3ad9f@0.2", "paint#8d8f8c@0.3", holes=[west(G_, A_)])
P_("ae", [E(US, 20.0), E(HU, 20.0), E(HU, HV0), E(UL, HV0), Q[6], (XG, 16.57), (XG, -0.44), E(US, V17 - (US + 0.35) * 0.0)], A_, 0.4, "slab", 0, "concrete#b3ad9f@0.2", None)
egrid("b0", [(0, 0, UL, VG)], B_, 3.0, "slab", 0, WALK, None, shown=True, edge=WALK); egrid("b1", [(0, VG, UL, HV0), (0, HV0, HU, 20.0)], B_, 3.0, "slab", 0, TERRAZZO, None)
P_("b2", [E(0, 20.0), E(HU, 20.0), E(HU, HV1), E(UL, HV1), Q[6], *WESTEND, Q[17]], B_, 0.4, "slab", 2, "carpet#6b665a@0.2", CEIL, holes=[west(A_, B_)])
egrid("tb", [(-7.1, 7.9, -2.42, 12.5), (-5.4, 12.5, -2.42, 14.4), (-5.4, 2.2, -2.3, 7.9)], B_, 3.0, "slab", 0, CONC, None)
for k, z0 in ((3, B_), (4, C_)):
    z = LV[k]; hl = [(SU0, SV0, SU1, SV1)] if k == 3 else []
    egrid(f"f{k}w", [(0, 0, UL, VG)], z, 0.4, "slab", k, CARP[k], SOFFIT if k == 3 else CEIL, shown=k == 3); egrid(f"f{k}e", [(0, VG, UL, 20.0)], z, 0.4, "slab", k, CARP[k], CEIL, holes=hl); P_(f"f{k}r", REST, z, 0.4, "slab", k, CARP[k], CEIL, holes=[west(z0, z)])
    egrid(f"f{k}l", [(-2.42, 8.23, 0, 12.36)], z, 0.4, "slab", k, CARP[k], SOFFIT, shown=True); egrid(f"f{k}t", [(-7.1, 7.9, -2.42, 12.5), (-5.4, 12.5, -2.42, 14.4)], z, 0.3, "slab", k, CONC, "paint#c9c6bd@0.15")
egrid("rf", [(0, 0, UL, 20.0)], TOP, 0.35, "steelDeck", 5, RED, CEIL, shown=True, kind="roof"); P_("rr", REST, TOP, 0.35, "steelDeck", 5, RED, CEIL, shown=True, kind="roof", holes=[west(D_, TOP)])
egrid("rl", [(-2.42, 8.23, 0, 12.36)], TOP, 0.35, "steelDeck", 5, RED, CEIL, shown=True, kind="roof"); egrid("rt", [(-7.1, 7.9, -2.42, 12.5), (-5.4, 12.5, -2.42, 14.4)], TOP, 0.3, "slab", 5, CONC, "paint#c9c6bd@0.15")
egrid("tt", [(-7.2, 7.8, -2.42, 12.5), (-5.4, 12.5, -2.42, 14.4), (-5.4, 2.2, -2.3, 7.8)], TT - 0.35, 0.3, "steelDeck", 6, RED, "paint#c9c6bd@0.15", shown=True, kind="roof")
# The stub at the far west end: a brick shaft for the exhaust of the dock, closed.
st = Shell(h, [G_, B_], 12.3, BRICK, thick=0.35)
for i, j in ((12, 11), (11, 10), (10, 9), (9, 8)): st.run(f"sb{i}", Q[i], Q[j], (0, 1), lambda k, n: [(0, n, None)], foot=-9.0, rooms=False); f = st.facades[-1]; p = next(p for p in kit.panels if p.name == f"sb{i}.1.0"); storeyfix(p, 2); f.mesh(p).sweep([(0, 12.3), (0.05, 12.3), (0.05, 12.4), (-0.4, 12.4)], 0, f.length, WHITE, 1, 1)
sh.facades += st.facades
kit.slab("sbr", *[fn(p[i] for p in Q[8:13]) for fn, i in ((min, 0), (min, 1), (max, 0), (max, 1))], 12.2, 0.3, "steelDeck", 3, RED, None, kind="roof", outline=[Q[12], Q[8], Q[9], Q[10], Q[11]], inside=False)

# ---- What carries: brick piers along the walk, round columns behind the glass, square ones in the rooms, concrete round the hall.
def pier(u, v, z0, z1, size=1.0):
    p = kit.panel(f"pier.{u:.1f}.{v:.1f}", "column", "brick", (*E(u, v), (0.3 + z1) / 2), E.angle, 0, (size, z1 - 0.3, size), 0); m = p.mesh((*E(u, v), 0)); r = size / 2; m.box((-r, -r, z0 - 0.2), (r, r, z1), BRICK, "z- z+"); m.box((-r - 0.03, -r - 0.03, z0 - 0.2), (r + 0.03, r + 0.03, z0 + 0.12), "concrete#9c968a@0.4", "z-"); m.box((-r - 0.015, -r - 0.015, z1 - 0.12), (r + 0.015, r + 0.015, z1), WHITE, "z- z+")
PU = [0.52 + (UL - 1.04) * i / 6 for i in range(7)]
for u in PU: pier(u, 0.52, B_, C_ - 0.4)
def column(F, u, v, k, size=0.45, look="concrete#c2bdb1@0.15", tag="", shown=False, z0=None):
    z0 = LV[k] if z0 is None else z0; z1 = (LV[k + 1] if k < 5 else TT) - 0.38; c = F(u, v); p = kit.panel(f"col{k}{tag}.{u:.1f}.{v:.1f}", "column", "concrete", (*c, (z0 + z1) / 2), F.angle, 0, (size, z1 - z0, size), k); p.mesh(None, not shown).box((-size / 2, -size / 2, -(z1 - z0) / 2), (size / 2, size / 2, (z1 - z0) / 2), look, "z- z+"); return p
def footed(p):
    """On the Quad half the hill is right under the lobby floor: let the panel reach down into it."""
    lo, hi = p.center[2] - p.props["size"][1] / 2, p.center[2] + p.props["size"][1] / 2; old = p.center; p.center = (*old[:2], (0.3 + hi) / 2); p.props["size"][1] = round(hi - 0.3, 4); p.props["storey"] = 0; d = old[2] - p.center[2]
    if p.props.get("opening"): o = p.props["opening"]; p.props["opening"] = [o[0], round(o[1] + d, 4), o[2], round(o[3] + d, 4)]
    p.meshes = {((c[0], c[1], c[2]) , i, t): q for (c, i, t), q in p.meshes.items()}  # meshes keep their own origin
    return p
for p in NE_GRADE: footed(p)
for u in PU[1:]:
    if u < 30: footed(column(E, u, VG + 0.75, 2, shown=True))
for u, v in ((5.9, 11.0), (11.35, 11.0), (5.9, 19.8), (11.35, 19.75), (16.75, 20.2)): (footed if v < 19.9 else lambda p: p)(column(E, u, v, 2))
for k in (3, 4): [column(E, u, v, k) for u, v in ((5.9, 8.9), (11.3, 8.9), (17.0, 8.9), (24.4, 8.9), (5.9, 19.6), (11.45, 20.2), (17.0, 19.6), (24.4, 19.6), (24.4, 11.7), (17.0, 11.7), (5.9, 11.7))]
BARX = (-29.5, -24.4, -18.6, -10.6, -5.4, 0.2)
for k in (0, 1, 2, 3, 4):
    for x in BARX:
        if k == 0 and x < -24 or k == 0 and x > XG: continue
        for y in (6.5, 9.5):
            if x == -29.5 and y == 9.5: continue
            column(O, x, y, k, tag="b")
    if k: [column(O, x, y, k, tag="c") for x, y in ((6.0, 10.0), (12.0, 11.2), (17.0, 10.02))]
for p in kit.panels:
    if p.name.startswith(("col1b", "col1c")) and p.center[0] > XG: storeyfix(p, 0)
def concrete(name, a, z, z0, z1, k, doors=(), looks=None, **more): return b.partition(name, a, z, z0, z1, k, doors, thick=0.3, build="concrete", looks=looks, dado=(False, False), **more)
E2 = lambda u, v: E(u, v)
# The hill is cut away under the rooms.
def cuts():
    info = json.loads((HERE / "hero.json").read_text())
    info["clear"] = [[[round(v, 2) for v in p] for p in ring] for ring in ([E(-7.6, -3.0), E(UL + 2.6, -3.0), E(UL + 2.6, V6 + 1.5), (Q[6][0], 19.0), (-24.8, 19.0), (-41.0, 5.0), (-36.0, -6.0), (-23.6, -2.4), Q[17], E(0, 20.0), E(-3.0, 20.0), E(-7.6, 14.0)],)]
    (HERE / "hero.json").write_text(json.dumps(info, indent=1) + "\n")
    hall = [([E(HU, HA + DV * i), E(UL, HA + DV * i), E(UL, HA + DV * (i + 1)), E(HU, HA + DV * (i + 1))], B_ - DZ * (i + 1)) for i in range(ROWS)]
    parts.carve(HERE, Land(HERE), [([(XG, 16.57), Q[7], (-23.9, GS), (XG, GS)], G_), (list(zip((-16.4, -12.8, -12.8, -16.4), (1.2, 1.2, GS, GS))), (G_ + A_) / 2), ([(XG, 16.57), *WESTEND, (XG, -0.44)], A_), ([E(US, 20.0), E(HU, 20.0), E(HU, HF), E(UL, HF), Q[6], (XG, 16.57), (XG, -0.44), E(US, 34.0)], A_), *hall, ([E(-2.3, -2.4), E(UL + 2.0, -2.4), E(UL + 2.0, 9.8), E(UL, 9.8), E(UL, HA), E(HU, HA), E(HU, 20.0), E(-0.35, 20.0), E(-0.35, 14.6), E(-2.3, 14.6)], B_),
        ([Q[i] for i in (2, 1, 0, 25, 24, 23, 22, 21, 20, 19)], B_), ([(-23.8, 16.5), (-13.6, 16.5), (-13.6, 18.6), (-23.8, 18.6)], G_), ([(-13.5, -0.4), (-10.3, -0.4), (-10.3, -2.9), (-13.5, -2.9)], A_), ([(12.9, 16.5), (16.7, 16.5), (16.7, 18.8), (12.9, 18.8)], A_)])
exec(compile((HERE / "rooms.py").read_text(), "rooms.py", "exec"))
cuts()
exec(compile((HERE / "dress.py").read_text(), "dress.py", "exec"))
exec(compile((HERE / "outside.py").read_text(), "outside.py", "exec"))
exec(compile((HERE / "furnish.py").read_text(), "furnish.py", "exec"))
exec(compile((HERE / "occupy.py").read_text(), "occupy.py", "exec"))
parts.bearing(kit)
exec(compile((HERE / "places.py").read_text(), "places.py", "exec"))
h.finish()
if "--count" in sys.argv: parts.count(kit)
