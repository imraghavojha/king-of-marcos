"""Hines, the academic centre below Old Main. python3 tools/city/heroes/landmark-hines/model.py

Old Main and State Street lie to -y, uphill; the ground falls to the north-east. Three floors in the east, two in the west wing, a stair
tower to the north, a paved terrace in the south-east corner. The street door leads into the middle floor. Known and guessed: NOTES.md.
"""
import random
import re
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE)); sys.path.insert(0, str(HERE.parent / "landmark-chem"))
from parts import *  # noqa: E402,F403
import parts  # noqa: E402

h = Hall(HERE); kit, b, s = h.kit, h.inside, h.street; land = Land(HERE); O = lab.Frame()
from inside import Looks, BOOKS  # noqa: E402

BRICK, BAND, RED, BRONZE, DARKGLASS = "brickTan#cbb283@0.2", "concrete#c6beab@0.28", "membrane#97473a@0.4", "paint#5b4630@0.15", "glass#4c4a3f"
WALK, OAK, WHITE, VINYL, STONE = "concrete#bdb5a4@0.3", "planks#a57c50@0.08", "paint#e4e1d6@0.15", "tileFloor#b9b29d@0.15", BAND
WALL, TERRAZZO, WALNUT, WAFFLE, GRAVEL = "paint#ece4d0@0.06", "granite#c9bfa9@0.06", "planks#6b4630@0.08", "concrete#cfc9ba@0.12", "gravelRoof#b8ab92@0.3"
halls.WHITEWALL = WALL; halls.FRAME = BRONZE
G, S_, U, R = LV = [-2.3, 2.2, 6.7, 11.2]; T = 0.4; WTOP, ETOP, TTOP = 7.35, 11.85, 12.55  # floors; parapets of wing, house and tower
CEILZ = lambda k: LV[k + 1] - 0.35
LOOK = {0: Looks("paint#dcdccf@0.12", "paint#c99a35@0.12", "paint#2c2b28@0.1", "paint#3a3a36@0.15", "paint#c99a35@0.15", "paint#2c2b28@0.15", 1.2), 1: Looks(WALL, "planks#8a5c38@0.08", "planks#5a3a24@0.08", BRONZE, WALNUT, "granite#7d6f5c@0.1", 1.05), 2: Looks("paint#e9e8e0@0.05", None, None, WALNUT, WALNUT, WALNUT)}
b.looks = LOOK[1]; parts.slim_doors(b)
X0, X1, XM, Y0, Y1 = -25.12, 24.74, 5.5, -12.9, 11.85  # the block; XM is where the wing begins
FX0, FX1, FY = -0.62, 13.4, -18.26; TX0, TX1, TY = -17.28, -12.49, 20.47  # foyer, tower
rect = lambda x0, y0, x1, y1: [(x0, y0), (x1, y0), (x1, y1), (x0, y1)]

def win(w=1.9, sill=0.9, top=3.35, cols=2): return dict(w=w, h=top - sill, sill=sill, cols=cols, rows=2 if top - sill > 1.6 else 1, frame=BRONZE, pane=DARKGLASS, deep=0.16, shelf=BAND)
def door(w=1.5, hh=2.4, **more): return dict(w=w, h=hh, door=True, cols=2 if w > 1.45 else 1, rows=1, frame=BRONZE, pane=DARKGLASS, deep=0.2, **more)
def at(L, *spots):
    """Bays round openings: (position, opening), cut halfway between neighbours and every 4 m of blank wall."""
    row, e = [], 0.0; spots = sorted(spots, key=lambda q: q[0]); ends = [min((p[0] + q[0]) / 2, p[0] + 2.0) for p, q in zip(spots, spots[1:])]
    for i, (c, o) in enumerate(spots):
        lo, hi = max(e, c - 2.0), min(L, c + 2.0) if i == len(spots) - 1 else ends[i]
        if lo - e > 0.3: n = max(1, round((lo - e) / 3.6)); row += [(e + (lo - e) * j / n, e + (lo - e) * (j + 1) / n, None) for j in range(n)]
        else: lo = e
        if L - hi < 0.4: hi = L
        row.append((lo, hi, {**o, "at": c})); e = hi
    if L - e > 0.05: n = max(1, round((L - e) / 3.6)); row += [(e + (L - e) * j / n, e + (L - e) * (j + 1) / n, None) for j in range(n)]
    return row

# ---- Outer walls. Every window of a bay stands over the next, joined by a bronze sheet: thin upright strips between brick.
shE, shW, shT = (Shell(h, LV[:n], top, BRICK, thick=T) for n, top in ((3, ETOP), (2, WTOP), (3, TTOP)))
def outer(sh, name, a, z, ks, spots, mitre=(1, 1), foot=None, par=None, strips=True):
    """`spots(k)`: openings of a storey, metres from a. `par` is the roof behind the parapet of the last storey."""
    f = sh.run(name, a, z, ks, lambda k, n: at(n, *spots(k)) if spots(k) else even(n, 3.6), mitre=mitre, foot=foot); top = (sh.levels + [sh.top])
    for k in ks:
        row = [p for p in kit.panels if p.name.startswith(f"{name}.{k}.") and p.kind == "wall"]
        for j, p in enumerate(row):
            w = p.props["size"][0]; c = (p.center[0] - a[0]) * f.dir[0] + (p.center[1] - a[1]) * f.dir[1]; s0, s1 = c - w / 2, c + w / 2; m = f.mesh(p); m0, m1 = (f.mitre0 if j == 0 else 0), (f.mitre1 if j == len(row) - 1 else 0); o = p.props.get("opening"); cz = p.center[2]; dr = o and cz + o[1] < sh.levels[k] + 0.05
            lo, hi = sh.levels[k], top[k + 1]
            if not dr or k: m.sweep([(0, lo - 0.02), (0.05, lo - 0.02), (0.05, lo + 0.34), (0, lo + 0.34)], s0, s1, BAND, m0, m1) if not dr else [m.sweep([(0, lo - 0.02), (0.05, lo - 0.02), (0.05, lo + 0.34), (0, lo + 0.34)], u, v, BAND, q0, q1) for u, v, q0, q1 in ((s0, c + o[0], m0, 0), (c + o[2], s1, 0, m1))]
            if foot is not None and k == ks[0]: [m.sweep([(0.07, foot), (0.07, lo - 0.02), (0, lo - 0.02)], s0, s1, BAND, m0, m1)]
            if k == ks[-1]:
                m.sweep([(0, hi - 0.5), (0.05, hi - 0.5), (0.05, hi - 0.12), (0.12, hi - 0.12), (0.12, hi + 0.05), (-T - 0.05, hi + 0.05), (-T - 0.05, hi - 0.05)], s0, s1, BAND, m0, m1)
                if par: m.upright([(s0 + T * m0, par), (s1 - T * m1, par), (s1 - T * m1, hi), (s0 + T * m0, hi)], -T - 0.004, BRICK, -1)
            if o and not dr and strips:  # sheets under and over the window
                u, v, z0, z1 = c + o[0], c + o[2], cz + o[1], cz + o[3]
                if z0 - lo > 0.5 and o[3] - o[1] > 1.6: m.box((u - 0.06, 0, lo + 0.34), (v + 0.06, 0.03, z0 - 0.14), BRONZE, "y-"); [m.box((u + (v - u) * t - 0.02, 0.03, lo + 0.34), (u + (v - u) * t + 0.02, 0.06, z0 - 0.14), "paint#45341f@0.15", "y-") for t in (0.02, 0.26, 0.5, 0.74, 0.98)]
                if hi - z1 > 0.9 and o[3] - o[1] > 1.6 and k != ks[-1]: m.box((u - 0.06, 0, z1), (v + 0.06, 0.03, hi - 0.02), BRONZE, "y-"); [m.box((u + (v - u) * t - 0.02, 0.03, z1), (u + (v - u) * t + 0.02, 0.06, hi - 0.02), "paint#45341f@0.15", "y-") for t in (0.02, 0.26, 0.5, 0.74, 0.98)]
    return f
def low(x, y, w=1.9, top=3.35, least=0.9):
    """A window of the lowest floor whose sill stays clear of the ground."""
    sill = max(least, land(x, y) + 0.4 - G); return win(w, sill, top) if top - sill > 0.5 else None
def spots(cs, at_, top=3.35, doors={}):  # openings of the ground storey at centres `cs`; at_(c) is the place on the ground
    return [(c, doors[c]) if c in doors else (c, low(*at_(c), top=top)) for c in cs if c in doors or low(*at_(c), top=top)]
NE, NW = [1.95 + 3.85 * i for i in range(5)], [2.0 + 3.6 * i for i in range(5)]  # window axes east and west, north side
outer(shE, "en", (XM, Y1), (X1, Y1), (0, 1, 2), lambda k: spots([2.4, *NE[1:]], lambda c: (XM + c, Y1 + 0.5), doors={2.4: door(2.0)}) if k == 0 else [(c, win()) for c in NE], mitre=(0, 1), foot=-5.6, par=R)
EE = [1.9, 5.8, 9.3, 11.85, 14.6, 18.3, 22.4]
outer(shE, "ee", (X1, Y1), (X1, Y0), (0, 1, 2), lambda k: spots([*EE[:3], 11.85, 14.6, 18.3], lambda c: (X1 + 0.5, Y1 - c), doors={11.85: door(1.6)}) if k == 0 else [(c, win(1.4 if c == 11.85 else 1.9)) for c in EE], foot=-5.6, par=R)
ES = [2.2, 5.8, 9.4]  # south wall over the terrace, from the east
outer(shE, "es", (X1, Y0), (FX1, Y0), (1,), lambda k: [(2.2, door(1.6)), (5.8, door(2.4, 2.9)), (9.4, door(1.6))], mitre=(1, 0))
outer(shE, "eu", (X1, Y0), (XM, Y0), (2,), lambda k: [(c, win()) for c in (2.2, 5.8, 9.4, 13.0, 16.9)], mitre=(1, 1), par=R)
outer(shE, "ew", (XM, Y0), (XM, Y1), (2,), lambda k: [(1.05, door(1.2)), (12.8, door(1.5)), (17.0, win()), (21.0, win())], mitre=(1, 1), par=R)
outer(shW, "wn", (TX1, Y1), (XM, Y1), (0, 1), lambda k: spots(NW, lambda c: (TX1 + c, Y1 + 0.5)) if k == 0 else [(c, win()) for c in NW], mitre=(-1, 0), foot=-3.6, par=U)
outer(shW, "wm", (X0, Y1), (TX0, Y1), (0, 1), lambda k: spots([2.1, 5.6], lambda c: (X0 + c, Y1 + 0.5), top=3.7) if k == 0 else [(2.1, win()), (5.6, win())], mitre=(1, -1), foot=-3.0, par=U)
outer(shW, "ww", (X0, Y0), (X0, Y1), (0, 1), lambda k: [] if k == 0 else [(3.0, win()), (6.8, win()), (12.8, door(1.6)), (18.0, win()), (21.8, win())], foot=-3.0, par=U)
outer(shW, "ws", (FX0, Y0), (X0, Y0), (0, 1), lambda k: [] if k == 0 else [(2.2, win()), (5.6, win()), (9.0, win()), (12.88, door(2.0)), (16.6, win()), (20.2, win())], mitre=(-1, 1), foot=-3.0, par=U)
outer(shW, "fe", (FX1, Y0), (FX1, FY), (1,), lambda k: [(2.7, win(1.6))], mitre=(-1, 1), foot=-0.6, par=U)
outer(shW, "fw", (FX0, FY), (FX0, Y0), (1,), lambda k: [], mitre=(1, -1), foot=0.4, par=U)
# The cellar under the hall and the instrument store under the terrace: walls against the hill, parapet round the terrace.
for nm, a, z, foot in (("cs", (FX1, Y0), (FX0, Y0), -3.0), ("tw", (FX1, FY + 0.14), (FX1, Y0), -3.0)): shW.run(nm, a, z, (0,), lambda k, n: even(n, 3.6), foot=foot)
shB = Shell(h, [G], 3.2, BRICK, thick=0.3)
TERR = [(X1, Y0), (X1, -18.12), (FX1, -18.12)]
for i, (a, z, sp) in enumerate(((TERR[0], TERR[1], [(1.8, win(1.6, 2.35, 3.3)), (4.0, win(1.4, 2.6, 3.3))]), (TERR[1], TERR[2], [(2.2, win(1.6, 2.9, 3.45)), (6.2, win(1.6, 3.4, 3.95))]))):
    f = shB.run(f"tb{i}", a, z, (0,), lambda k, n: at(n, *sp), mitre=((0, 1), (1, 0))[i], foot=(-3.4, -3.0)[i])
    for p in [p for p in kit.panels if p.name.startswith(f"tb{i}.0.") and p.kind == "wall"]: w = p.props["size"][0]; c = (p.center[0] - a[0]) * f.dir[0] + (p.center[1] - a[1]) * f.dir[1]; m = f.mesh(p); m.sweep([(0, 1.86), (0.05, 1.86), (0.05, 2.22), (0, 2.22)], c - w / 2, c + w / 2, BAND); m.sweep([(0, 3.1), (0.08, 3.1), (0.08, 3.26), (-0.36, 3.26), (-0.36, 3.14)], c - w / 2, c + w / 2, BAND); m.upright([(c - w / 2, S_), (c + w / 2, S_), (c + w / 2, 3.2), (c - w / 2, 3.2)], -0.304, BRICK, -1)

# The stair tower: brick with a slit up each side; its top storey is open to the wind.
TS = lambda k: [(1.2, win(0.7, 0.9, 3.6, 1)), (6.0, win(0.7, 0.9, 3.6, 1))] if k else [(6.0, win(0.7, 2.6, 3.7, 1))]
def lookout(w): return dict(w=w, h=2.35, sill=1.05, open=True, reveal=BAND, shelf=BAND)
outer(shT, "tw0", (TX0, Y1), (TX0, TY), (0, 1, 2), lambda k: TS(k) if k < 2 else [(2.1, lookout(1.7)), (5.6, lookout(1.7))], mitre=(-1, 1), foot=-3.4, par=R, strips=False)
outer(shT, "tn0", (TX0, TY), (TX1, TY), (0, 1, 2), lambda k: [(2.4, win(1.0, 0.9 if k else 2.2, 3.6, 1))] if k < 2 else [(2.4, lookout(2.4))], foot=-3.4, par=R, strips=False)
outer(shT, "te0", (TX1, TY), (TX1, Y1), (0, 1, 2), lambda k: [(8.62 - c, o) for c, o in TS(k)] if k < 2 else [(3.0, lookout(1.7)), (6.5, lookout(1.7))], mitre=(1, -1), foot=-3.4, par=R, strips=False)
outer(shT, "ts0", (TX1, Y1), (TX0, Y1), (2,), lambda k: [(2.4, door(1.3))], par=R, strips=False)

# ---- Floors. Terrazzo below, a red roof above; the foyer and the wing end one storey lower than the house.
P_ = lambda name, ring, z, t, build, st, over, under, **more: pieces(kit, b, name, ring, z, t, build, st, over, under, **more)
CORE, TOWER = lab.Frame(22.75, 1.2, 0), lab.Frame((TX0 + TX1) / 2 - 0.35, 14.75, 0)
hole = lambda F, k: (lambda r: (F.x + r[0], F.y + r[1], F.x + r[2], F.y + r[3]))(well(0, 0, LV[k], LV[k + 1]))
SDX0, SDX1, SUY, SDY = 6.4, 15.4, -5.55, -8.1; DOWN, VOID = (7.6, -9.25, SDX1, -6.95), (XM, -11.0, SDX1, -4.4)  # the hall: up along the mural, down beside it
HOUSE = [(X0, Y0), (X1, Y0), (X1, Y1), (TX1, Y1), (TX1, TY), (TX0, TY), (TX0, Y1), (X0, Y1)]
P_("g", HOUSE, G, 0.45, "slab", 0, "concrete#a8a396@0.25", None); P_("gt", rect(FX1, -18.12, X1, Y0), G, 0.45, "slab", 0, "concrete#a8a396@0.25", None); P_("sf", rect(FX0, FY, FX1, Y0), S_, 2.6, "slab", 0, TERRAZZO, None)
P_("s", HOUSE, S_, 0.35, "slab", 1, TERRAZZO, WAFFLE, holes=[hole(CORE, 0), hole(TOWER, 0), DOWN]); P_("st", rect(FX1, -18.12, X1, Y0), S_, 0.35, "slab", 1, "tileFloor#b3664a@0.25", WAFFLE)
P_("u", [(XM, Y0), (X1, Y0), (X1, Y1), (XM, Y1)], U, 0.35, "slab", 2, "carpet#3f5670@0.12", WAFFLE, holes=[hole(CORE, 1), VOID]); P_("ut", rect(TX0, Y1, TX1, TY), U, 0.35, "slab", 2, TERRAZZO, WAFFLE, holes=[(*hole(TOWER, 1)[:3], 18.2)])
P_("rw", [(X0, Y0), (FX0, Y0), (FX0, FY), (FX1, FY), (FX1, Y0), (XM, Y0), (XM, Y1), (X0, Y1)], U, 0.35, "steelDeck", 2, RED, WAFFLE, kind="roof", shown=True)
P_("re", rect(XM, Y0, X1, Y1), R, 0.35, "steelDeck", 3, RED, WAFFLE, kind="roof", shown=True, holes=[hole(CORE, 2)]); P_("rt", rect(TX0, Y1, TX1, TY), R, 0.35, "steelDeck", 3, RED, WAFFLE, kind="roof", shown=True)

# ---- The front: glass between slim concrete fins, and a folded roof on thin posts before it.
def glasswall(name, a, z, marks, doors, z0, z1, storey, top=2.6):
    f = Facade(kit, name, a, z); marks = [0, *marks, f.length]
    for i, (s0, s1) in enumerate(zip(marks, marks[1:])):
        c, w = (s0 + s1) / 2, (s1 - s0) / 2; zt = z0 + top; p = f.panel(f"{name}.{i}", s0, s1, z0, zt, "metalDoor" if i in doors else "curtainWall", 0.12, storey, kind="door" if i in doors else "window", supports=min((q for q in kit.panels if q.name.startswith("sf.")), key=lambda q: abs(q.center[0] - f.point(c)[0])).name); lab.glaze(f.mesh(p), Arch(c, w, zt, "flat"), z0, 0, 1, 1, BRONZE, "clear", i in doors)
        p = f.panel(f"{name}.t{i}", s0, s1, zt, z1, "curtainWall", 0.12, storey, kind="window", supports=f"{name}.{i}"); lab.glaze(f.mesh(p), Arch(c, w, z1, "flat"), zt, 0, 1, 1, BRONZE, "clear")
    return f
FN_ = 7; fw_ = (FX1 - FX0) / FN_
glasswall("front", (FX1 - 0.4, FY + 0.1), (FX0 + 0.4, FY + 0.1), [1.6, 3.6, 5.6, 6.8, 8.0, 9.2, 11.2], (3, 4), S_, CEILZ(1), 1)
f = Facade(kit, "head", (FX1, FY), (FX0, FY), 1, 1)
for i in range(4): s0, s1 = f.length * i / 4, f.length * (i + 1) / 4; p = f.panel(f"head.{i}", s0, s1, CEILZ(1), WTOP, "concrete", 0.4, 2, kind="parapet"); m = f.mesh(p); m.box((s0, -0.4, CEILZ(1)), (s1, 0, WTOP), BAND, ""); m.box((s0, 0, WTOP - 0.12), (s1, 0.1, WTOP + 0.05), BAND, "y-")
for i in range(5):
    x = FX0 + 0.2 + (FX1 - FX0 - 0.4) * i / 4; p = kit.panel(f"fin.{i}", "column", "concrete", (x, FY - 0.05, (1.2 + CEILZ(1)) / 2), 0, 0, (0.24, CEILZ(1) - 1.2, 0.5), 1, supports=min((q for q in kit.panels if q.name.startswith("sf.")), key=lambda q: abs(q.center[0] - x)).name); p.mesh((x, FY - 0.05, 0)).box((-0.12, -0.25, 1.2), (0.12, 0.25, CEILZ(1)), BAND, "z-")
NAME = "HINDS ACADEMIC CENTER"  # differs by one letter
f.mesh(next(p for p in kit.panels if p.name == "head.1")).text(NAME, (f.length / 2, 0.0, 6.55), 0.46, BRONZE, 0.05, right=(-1, 0, 0), fit=9.0, solid=0.04)
CY0, CY1, CX0, CX1, CZ = -20.9, FY - 0.02, 1.6, 13.9, 5.35; n = 6; w = (CX1 - CX0) / n
for i in range(n + 1):
    if i in (0, 2, 4, 6): x = CX0 + w * i; x = min(max(x, CX0 + 0.15), CX1 - 0.15); z0 = min(0.3, land(x, CY0 + 0.6) - 0.8); p = kit.panel(f"cpost.{i}", "column", "concrete", (x, CY0 + 0.6, (z0 + CZ) / 2), 0, 0, (0.2, CZ - z0, 0.2), 0); p.mesh((x, CY0 + 0.6, 0)).lathe([(0.1, z0), (0.075, CZ)], (0, 0, 0), "concrete#d8d2c4@0.15", 10)
for i in range(n):  # one fold: up to the middle and down again
    x0, x1, xm = CX0 + w * i, CX0 + w * (i + 1), CX0 + w * (i + 0.5); sup = [f"cpost.{j}" for j in (0, 2, 4, 6) if abs(j - i - 0.5) < 1.6]
    p = kit.panel(f"fold.{i}", "roof", "slab", ((x0 + x1) / 2, (CY0 + CY1) / 2, CZ + 0.35), 0, 0, (w, CY1 - CY0, 0.5), 2, supports=",".join(sup)); m = p.mesh((0, 0, 0)); C_ = "concrete#dad4c5@0.15"
    for a, za, c, zc in ((x0, CZ, xm, CZ + 0.7), (xm, CZ + 0.7, x1, CZ)): up = (za - zc, 0, abs(c - a)); m.quad((a, CY0, za + 0.12), (c, CY0, zc + 0.12), (c, CY1, zc + 0.12), (a, CY1, za + 0.12), C_, up); m.quad((a, CY0, za), (c, CY0, zc), (c, CY1, zc), (a, CY1, za), C_, tuple(-v for v in up)); [m.quad((a, y, za), (c, y, zc), (c, y, zc + 0.12), (a, y, za + 0.12), "paint#a8563a@0.1", (0, o, 0)) for y, o in ((CY0, -1), (CY1, 1))]

# ---- The stair house on the roof.
HX0, HX1, HY1 = 20.95, X1 - 0.05, 7.2; HT = 13.9
shH = Shell(h, [R], HT, "corrugated#8d7a5e@0.2", thick=0.2, build="metalSheet", first=3); HYS = -0.6
for nm, a, z, sp in (("hw", (HX0, HYS), (HX0, HY1), []), ("hn", (HX0, HY1), (HX1, HY1), []), ("he", (HX1, HY1), (HX1, HYS), [(3.0, win(1.6, 1.2, 2.0))]), ("hs", (HX1, HYS), (HX0, HYS), [(1.9, door(1.4, 2.2))])): shH.run(nm, a, z, (0,), lambda k, n: at(n, *sp) if sp else even(n, 3.6), mitre=(1, 1))
next(p for p in kit.panels if p.name == "hs.0.0d").props["supports"] = "hs.0.0"
P_("rh", rect(HX0, HYS, HX1, HY1), HT, 0.2, "steelDeck", 4, GRAVEL, "paint#e9e8e0@0.05", kind="roof", shown=True, edge=BRONZE)

for p in kit.panels:
    if p.name.startswith("rt."): p.props["supports"] = ",".join(q.name for q in kit.panels if re.match(r"(tw0|tn0|te0|ts0)\.2\.", q.name) and q.kind == "wall")
exec(compile((HERE / "rooms.py").read_text(), "rooms.py", "exec"))
def cuts():
    info = json.loads((HERE / "hero.json").read_text()); info["clear"] = [[[-28.5, -17.0], [-28.5, 14.5], [-20.0, 23.0], [-10.0, 23.0], [-9.0, 15.0], [28.5, 15.5], [29.5, -21.0], [16.0, -24.0], [-17.0, -21.5]]]; (HERE / "hero.json").write_text(json.dumps(info, indent=1) + "\n")
    parts.carve(HERE, land, [(HOUSE, G), (rect(FX1, -18.12, X1, Y0), G), (rect(FX0, FY, FX1, Y0), S_), *REGIONS], under=0.16)
REGIONS = []
keep = dict(globals()); parts.borrow(globals(), "dress", "furnish", "outside", "occupy", "../landmark-health/dress", "../landmark-health/furnish"); globals().update({k: v for k, v in keep.items() if k.isupper()}); TOP = R; walls_ = [f for sh in (shE, shW, shT, shB) for f in sh.facades]
for name in ("dress", "furnish", "outside", "occupy", "places"):
    if name == "places": parts.bearing(kit)
    if (HERE / f"{name}.py").exists(): exec(compile((HERE / f"{name}.py").read_text(), f"{name}.py", "exec"))
cuts(); h.finish()
if "--count" in sys.argv: parts.count(kit)
