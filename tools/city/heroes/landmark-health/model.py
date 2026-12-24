"""The Student Health Center on the hill. python3 tools/city/heroes/landmark-health/model.py

The front with the covered drive looks to -y (south-east), West Sessom Drive runs along +y. One storey over the whole outline; the second
lies under the big grey hipped roof. The waiting hall in the middle is open up to the vault of the dormer. Known and guessed: NOTES.md.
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
from inside import Looks  # noqa: E402

BRICK, STONE, SHINGLE, RED = "brickTan#cdbf9f@0.18", "ashlar#d8cfb9@0.2", "shingle#4b4e53@0.3", "membrane#8a4137@0.4"
WHITE, SEAM, GRAVEL = "paint#e4e1d6@0.15", "seamMetal#54585d@0.2", "gravelRoof#c9c1ad@0.3"
FRAME, DARKGLASS = "paint#4a4d4c@0.1", "glass#4a5a5c"
WALL, VINYL, CEIL, WALK, OAK, CARPET = "paint#e9e7dc@0.06", "tileFloor#cfcbb9@0.15", "ceilingTile#e2dfd6@0.08", "concrete#c9c2b2@0.3", "planks#a57c50@0.08", "carpet#5d6b66@0.2"
halls.WHITEWALL = WALL; halls.FRAME = FRAME
FL, UP, FLAT = 0.12, 4.1, 7.0  # ground floor, floor under the roof, flat ceiling up there
LV = [FL, UP, 11.9]; CEILZ = lambda k: UP - 0.35 if k == 0 else FLAT - 0.12
PARA, T = 4.75, 0.35
b.looks = Looks(WALL, None, None, "paint#7d8783@0.1", OAK, "paint#5c6663@0.1"); parts.slim_doors(b)
LOOK = {0: Looks(WALL, "paint#6fa39a@0.1", "paint#3f6f69@0.1", "paint#7d8783@0.1", OAK, "paint#5c6663@0.1", 1.0), 1: Looks("paint#e6dcc4@0.06", None, None, "planks#7d5b3b@0.1", "planks#7d5b3b@0.1", "planks#7d5b3b@0.1")}

# ---- The roof: a hip with its ridge north of the middle, and the vault of the dormer in front.
HX0, HX1, HY0, HY1 = -22.5, 12.0, -11.5, 12.0; RX0, RX1, RY = -15.0, 2.5, 2.5; EAVE, RIDGE = 4.52, 11.92; RISE = RIDGE - EAVE
def roofz(x, y): return EAVE + RISE * min((y - HY0) / (RY - HY0), (HY1 - y) / (HY1 - RY), (x - HX0) / (RX0 - HX0), (HX1 - x) / (HX1 - RX1))
DC, DR, DS = -5.5, 4.0, 5.6  # the dormer: middle, radius, springing
SLOPE = RISE / (RY - HY0); meet = lambda z: HY0 + (z - EAVE) / SLOPE
VX0, VX1, VY0, VY1 = DC - DR, DC + DR, -11.2, -2.4  # the waiting hall is open here
HW, HE = -10.1, -0.9  # its walls below

# ---- Outer walls of the ground floor, clockwise from the north-west corner: (corner, name, bays from it to the next).
def win(w=1.7, hh=1.55, sill=1.05, **more): return dict(w=w, h=hh, sill=sill, cols=2, rows=2, frame=FRAME, pane=DARKGLASS, deep=0.18, shelf=STONE, **more)
def high(w=1.2): return dict(w=w, h=0.7, sill=1.95, cols=1, rows=1, frame=FRAME, pane=DARKGLASS, deep=0.18, shelf=STONE)
def door(w=1.3, hh=2.35, **more): return dict(w=w, h=hh, door=True, cols=2 if w > 1.4 else 1, rows=1, frame=FRAME, pane=DARKGLASS, deep=0.2, **more)
def at(L, *spots):
    """Bays round openings: (position, opening), cut halfway between neighbours and every 4 m of blank wall."""
    row, e = [], 0.0; spots = sorted(spots, key=lambda q: q[0])
    ends = [min((p[0] + q[0]) / 2, p[0] + 2.0) for p, q in zip(spots, spots[1:])]
    for i, (c, o) in enumerate(spots):
        lo, hi = max(e, c - 2.0), min(L, c + 2.0) if i == len(spots) - 1 else ends[i]
        if lo - e > 0.3: n = max(1, round((lo - e) / 3.6)); row += [(e + (lo - e) * j / n, e + (lo - e) * (j + 1) / n, None) for j in range(n)]
        else: lo = e
        if L - hi < 0.4: hi = L
        row.append((lo, hi, {**o, "at": c})); e = hi
    if L - e > 0.05: n = max(1, round((L - e) / 3.6)); row += [(e + (L - e) * j / n, e + (L - e) * (j + 1) / n, None) for j in range(n)]
    return row
AX = -3.0  # the back door in the north bump
RING = [((-25.29, 12.8), "n1", [(2.1, win()), (5.8, win()), (9.4, win()), (13.0, win())]), ((-9.99, 12.8), "nb", []), ((-9.99, 15.55), "n2", [(1.7, high()), (9.99 + AX, door(2.0)), (12.5, high())]), ((4.14, 15.55), "nc", []),
        ((4.14, 12.8), "n3", [(1.9, win()), (5.5, win()), (9.1, win()), (13.0, win()), (17.2, win()), (21.4, win())]), ((28.18, 12.8), "e1", [(2.4, win()), (5.6, door()), (9.6, high(1.6)), (14.3, door(2.4, 2.5))]), ((28.18, -4.6), "s1", [(3.0, door(1.6))]),
        ((22.06, -4.6), "e2", [(4.4, win()), (8.2, win())]), ((22.06, -14.8), "s2", [(1.8, door()), (5.4, win())]), ((14.55, -14.8), "sj", []), ((14.55, -15.5), "s3", [(1.5, win()), (5.2, high()), (8.2, high())]),
        ((4.6, -15.5), "pe", [(2.2, door(1.2))]), ((4.6, -11.2), "f1", []), ((2.2, -11.2), "pa", []), ((2.2, -12.6), "pb", [(1.7, win(0.8, 2.0, 0.9))]), ((-1.2, -12.6), "pc", []), ((-1.2, -11.2), None, None),
        ((-9.8, -11.2), "pd", []), ((-9.8, -12.6), "pf", [(1.7, high(1.2))]), ((-13.2, -12.6), "pg", []), ((-13.2, -11.2), "f2", []), ((-15.12, -11.2), "pw", [(3.2, door())]), ((-15.12, -17.16), "s4", [(1.9, win(2.2)), (5.1, win(2.2)), (8.3, win(2.2))]),
        ((-25.29, -17.16), "w1", [(2.2, win()), (5.6, win()), (12.2, win()), (16.76, win(1.2)), (20.6, win()), (24.36, door()), (27.6, win())])]
sh = Shell(h, [FL], PARA, BRICK, thick=T); N = len(RING)
def turn(i):
    (a, _, _), (c, _, _), (d, _, _) = RING[i - 1], RING[i], RING[(i + 1) % N]; return 1 if (c[0] - a[0]) * (d[1] - c[1]) - (c[1] - a[1]) * (d[0] - c[0]) < 0 else -1
WALLS = {}
for i, (a, name, spots) in enumerate(RING):
    if not name: continue
    z = RING[(i + 1) % N][0]; f = sh.run(name, a, z, (0,), lambda k, n: at(n, *spots) if spots else even(n, 3.6), mitre=(turn(i), turn((i + 1) % N)), foot=-1.0); WALLS[name] = f
    row = [p for p in kit.panels if p.name.startswith(f"{name}.0.") and p.kind == "wall"]
    for j, p in enumerate(row):  # a stone foot, a stone band over the windows, the inner face and the coping of the parapet
        w = p.props["size"][0]; c = (p.center[0] - a[0]) * f.dir[0] + (p.center[1] - a[1]) * f.dir[1]; s0, s1 = c - w / 2, c + w / 2; m = f.mesh(p); m0, m1 = (f.mitre0 if j == 0 else 0), (f.mitre1 if j == len(row) - 1 else 0); o = p.props.get("opening")
        dr = o and o[3] - o[1] > 2.2 and o[1] < FL - (p.center[2]) + 0.01
        for u, v, q0, q1 in ([(s0, s1, m0, m1)] if not dr else [(s0, c + o[0], m0, 0), (c + o[2], s1, 0, m1)]): m.sweep([(0.06, FL - 0.5), (0.06, FL + 0.62), (0, FL + 0.68)], u, v, STONE, q0, q1)
        m.sweep([(0, 3.42), (0.05, 3.42), (0.05, 3.62), (0, 3.62)], s0, s1, STONE, m0, m1); m.sweep([(0, PARA - 0.14), (0.07, PARA - 0.14), (0.07, PARA + 0.05), (-T - 0.04, PARA + 0.05), (-T - 0.04, PARA - 0.06)], s0, s1, STONE, m0, m1)
        m.upright([(s0 + T * m0, UP), (s1 - T * m1, UP), (s1 - T * m1, PARA), (s0 + T * m0, PARA)], -T - 0.004, BRICK, -1)
        if o and not dr: m.box((c + o[0] - 0.12, 0, p.center[2] + o[3]), (c + o[2] + 0.12, 0.04, p.center[2] + o[3] + 0.2), STONE, "y-")

# ---- The glass front between the pylons, with automatic doors, and the lobby lock behind it.
def glasswall(name, a, z, marks, doors, z0, z1, storey, top=2.55, gap=()):
    f = Facade(kit, name, a, z); marks = [0, *marks, f.length]
    for i, (s0, s1) in enumerate(zip(marks, marks[1:])):
        c, w = (s0 + s1) / 2, (s1 - s0) / 2; zt = z0 + top
        if i not in gap: p = f.panel(f"{name}.{i}", s0, s1, z0, zt, "metalDoor" if i in doors else "curtainWall", 0.12, storey, kind="door" if i in doors else "window"); lab.glaze(f.mesh(p), Arch(c, w, zt, "flat"), z0, 0, 1, 1, FRAME, "clear", i in doors)
        if i in doors: q = f.mesh(p); q.upright([(c - 0.3, z0 + 1.45), (c + 0.3, z0 + 1.45), (c + 0.3, z0 + 1.53), (c - 0.3, z0 + 1.53)], 0.0, "paint#3f8f84@0.05")
        p = f.panel(f"{name}.t{i}", s0, s1, zt, z1, "curtainWall", 0.12, storey, kind="window", supports=None); lab.glaze(f.mesh(p), Arch(c, w, z1, "flat"), zt, 0, 1, 1, FRAME, "clear")
    return f
glasswall("front", (-1.2, -11.25), (-9.8, -11.25), (1.6, 3.1, 4.3, 5.5, 7.0), (2, 3), FL, UP - 0.35, 0)
LOCKY = -8.7
glasswall("lock", (-2.7, LOCKY), (-8.3, LOCKY), (1.5, 4.1), (), FL, 3.05, 0, 2.5, gap=(1,))
for nm, x, o in (("locke", -2.7, 1), ("lockw", -8.3, -1)): glasswall(nm, *(((x, -11.1), (x, LOCKY)) if o > 0 else ((x, LOCKY), (x, -11.1))), (), (), FL, 3.05, 0, 2.5)

# ---- Floors and flat roofs.
P_ = lambda name, ring, z, t, build, st, over, under, **more: pieces(kit, b, name, ring, z, t, build, st, over, under, **more)
rect = lambda x0, y0, x1, y1: [(x0, y0), (x1, y0), (x1, y1), (x0, y1)]
IN = [p[0] for p in RING]
P_("g", IN, FL, 0.45, "slab", 0, VINYL, None)
WA, WB = lab.Frame(-17.2, 0.6, 0), lab.Frame(6.3, 0.6, 0)
holes = [(F.x + r[0], F.y + r[1], F.x + r[2], F.y + r[3]) for F in (WA, WB) for r in (well(0, 0, FL, UP),)]
P_("u", rect(HX0, VY0, HX1, HY1), UP, 0.35, "slab", 1, CARPET, CEIL, holes=[*holes, (VX0, VY0, VX1, VY1)])
for nm, ring in (("rw", rect(-25.29, -17.16, HX0, 12.8)), ("rn", [(HX0, HY1), (HX1, HY1), (HX1, 12.8), (4.14, 12.8), (4.14, 15.55), (-9.99, 15.55), (-9.99, 12.8), (HX0, 12.8)]), ("rs", rect(HX0, -17.16, -15.12, VY0)), ("rt", rect(4.6, -15.5, 14.55, VY0)), ("re", [(HX1, VY0), (14.55, VY0), (14.55, -14.8), (22.06, -14.8), (22.06, -4.6), (28.18, -4.6), (28.18, 12.8), (HX1, 12.8)]), ("rp", rect(-13.2, -12.6, -9.8, VY0)), ("rq", rect(-1.2, -12.6, 2.2, VY0))):
    P_(nm, ring, UP, 0.35, "steelDeck", 1, RED, CEIL, kind="roof", shown=True)
P_("lockroof", rect(-8.36, -11.1, -2.64, LOCKY + 0.06), 3.2, 0.15, "slab", 1, WHITE, WHITE, supports="lock.0,lock.2,locke.0,lockw.0", edge=WHITE)

slabs = [p for p in kit.panels if p.name.startswith("g.")]; ring_ = lambda p: (p.center[0] - p.props["size"][0] / 2, p.center[1] - p.props["size"][1] / 2, p.center[0] + p.props["size"][0] / 2, p.center[1] + p.props["size"][1] / 2)
for p in kit.panels:  # glass stands on the floor under it, the panes on top on the panes below
    if p.name.split(".")[0] in ("front", "lock", "locke", "lockw"): t = p.name.replace(".t", "."); p.props["supports"] = min(slabs, key=lambda q: max(0, ring_(q)[0] - p.center[0], p.center[0] - ring_(q)[2]) + max(0, ring_(q)[1] - p.center[1], p.center[1] - ring_(q)[3])).name if t == p.name else t if any(q.name == t for q in kit.panels) else "lock.0,lock.2"

# ---- The covered drive: a slab on four round columns, a stone band with the name.
CANX = (-12.4, -9.0, -2.0, 1.4); COLY = -15.05
def drum(name, x, y, z0, z1, r, k=0, mat=STONE, n=14, foot=None, inside=False):
    lo = z0 if foot is None else foot; p = kit.panel(name, "column", "concrete", (x, y, (lo + z1) / 2), 0, 0, (2 * r, z1 - lo, 2 * r), k); m = p.mesh((x, y, 0), inside); m.lathe([(r * 1.25, z0 - 0.1), (r * 1.25, z0 + 0.16), (r, z0 + 0.22), (r * 0.94, z1 - 0.3), (r * 1.12, z1 - 0.24), (r * 1.12, z1)], (0, 0, 0), mat, n); return p
for x in CANX: drum(f"porch.{x}", x, COLY, 0.1, 3.5, 0.29, foot=-1.0)
P_("canopy.o", rect(-15.12, -15.5, 4.6, -13.4), UP, 0.35, "slab", 1, GRAVEL, "planks#b08a5e@0.08", kind="roof", shown=True); P_("canopy.i", [(-15.12, -13.4), (4.6, -13.4), (4.6, -11.2), (2.2, -11.2), (2.2, -12.6), (-1.2, -12.6), (-1.2, -11.2), (-9.8, -11.2), (-9.8, -12.6), (-13.2, -12.6), (-13.2, -11.2), (-15.12, -11.2)], UP, 0.35, "slab", 1, GRAVEL, "planks#b08a5e@0.08", kind="roof", shown=True)
f = Facade(kit, "band", (4.6, -15.5), (-15.12, -15.5)); n = f.length
for i in range(6):
    s0, s1 = n * i / 6, n * (i + 1) / 6; p = f.panel(f"band.{i}", s0, s1, 3.5, PARA + 0.1, "limestone", 0.5, 1, kind="parapet"); m = f.mesh(p); m.box((s0, -0.5, 3.5), (s1, 0, PARA + 0.1), STONE, "x- x+"); m.sweep([(0, PARA - 0.06), (0.09, PARA - 0.06), (0.09, PARA + 0.16), (-0.55, PARA + 0.16), (-0.55, PARA + 0.02)], s0, s1, WHITE); m.sweep([(0, 3.5), (0.05, 3.5), (0.05, 3.66), (0, 3.66)], s0, s1, WHITE)
NAME = "STUDENT HEARTH CENTER"  # differs by one letter
f.mesh(next(p for p in kit.panels if p.name == "band.3")).text(NAME, (n / 2 + 0.75, 0.0, 3.92), 0.5, "paint#3a3d3c@0.1", 0.05, right=(-1, 0, 0), fit=9.6, solid=0.04)

# ---- The two pylons beside the dormer.
PT = 7.1
for nm, x0, x1 in (("tw", -13.2, -9.8), ("te", -1.2, 2.2)):
    q = [(x0, -9.2), (x1, -9.2), (x1, -12.6), (x0, -12.6)]
    for i in range(4):
        f = Facade(kit, f"{nm}{i}", q[i], q[(i + 1) % 4], 1, 1); n = f.length; p = f.panel(f"{nm}.{i}", 0, n, UP, PT, "studBrick", 0.3, 1); m = f.mesh(p); m.upright([(0, UP), (n, UP), (n, PT), (0, PT)], 0, BRICK); m.upright([(0.3, PT - 0.5), (n - 0.3, PT - 0.5), (n - 0.3, PT), (0.3, PT)], -0.3, BRICK, -1)
        m.sweep([(0, PT - 0.12), (0.08, PT - 0.12), (0.08, PT + 0.08), (-0.36, PT + 0.08), (-0.36, PT - 0.1)], 0, n, STONE, 1, 1); m.sweep([(0, 6.3), (0.05, 6.3), (0.05, 6.45), (0, 6.45)], 0, n, STONE, 1, 1)
        if i in (0, 2): sh.facades.append(f)
        if i == 2: m.box((n / 2 - 0.42, 0, 5.25), (n / 2 + 0.42, 0.05, 6.0), STONE, "y-"); m.upright([(n / 2 - 0.3, 5.35), (n / 2 + 0.3, 5.35), (n / 2 + 0.3, 5.9), (n / 2 - 0.3, 5.9)], 0.052, "paint#3f8f84@0.1"); [m.upright([(n / 2 - a, 5.625 - c), (n / 2 + a, 5.625 - c), (n / 2 + a, 5.625 + c), (n / 2 - a, 5.625 + c)], 0.055, WHITE) for a, c in ((0.18, 0.06), (0.06, 0.18))]
    kit.slab(f"{nm}.roof", x0 + 0.3, -12.3, x1 - 0.3, -9.5, PT - 0.45, 0.2, "steelDeck", 2, RED, None, kind="roof", inside=False, supports=f"{nm}.0,{nm}.1,{nm}.2,{nm}.3")

# ---- Kerbs and slopes.
def kerb(name, a, z, z1=EAVE):
    f = Facade(kit, name, a, z); n = max(1, round(f.length / 3.6))
    for i in range(n): s0, s1 = f.length * i / n, f.length * (i + 1) / n; p = f.panel(f"{name}.{i}", s0, s1, UP, z1, "studSiding", 0.25, 1); m = f.mesh(p); m.upright([(s0, UP), (s1, UP), (s1, z1), (s0, z1)], 0, WHITE); m.sweep([(0, z1 - 0.18), (0.16, z1 - 0.16), (0.16, z1 + 0.03), (0.0, z1 + 0.03)], s0, s1, "paint#3f4246@0.2")
kerb("kn", (HX0, HY1), (HX1, HY1)); kerb("ke", (HX1, HY1), (HX1, HY0)); kerb("ks1", (HX1, HY0), (2.2, HY0)); kerb("ks2", (-13.2, HY0), (HX0, HY0)); kerb("kw", (HX0, HY0), (HX0, HY1))
WOOD_ = "planks#d8c9a8@0.08"
def slope(name, pts, over=SHINGLE, back=WOOD_, step=(3.6, 3.4)): return kit.slope(name, pts, "trussShingle", 2, over, step=step, thickness=0.2, back=back)
z_ = lambda x, y: (x, y, roofz(x, y))
slope("hn", [z_(HX0, HY1), z_(HX1, HY1), z_(RX1, RY), z_(RX0, RY)]); slope("hw", [z_(HX0, HY1), z_(RX0, RY), z_(HX0, HY0)]); slope("he", [z_(HX1, HY0), z_(RX1, RY), z_(HX1, HY1)])
slope("hs.w", [z_(HX0, HY0), z_(VX0, HY0), z_(VX0, RY), z_(RX0, RY)]); slope("hs.e", [z_(VX1, HY0), z_(HX1, HY0), z_(RX1, RY), z_(VX1, RY)])
NV = 10; ARC = [(DC - DR * math.cos(math.pi * i / NV), DS + DR * math.sin(math.pi * i / NV)) for i in range(NV + 1)]; VF = -11.6
YT = max(meet(z) for _, z in ARC); slope("hs.t", [z_(VX0, YT), z_(VX1, YT), z_(VX1, RY), z_(VX0, RY)])
for i, ((x0, z0), (x1, z1)) in enumerate(zip(ARC, ARC[1:])):
    y0, y1 = meet(z0), meet(z1); ring = [(x0, y0, z0), (x1, y1, z1), (x1, YT, roofz(x1, YT)), (x0, YT, roofz(x0, YT))]
    ring = [p for j, p in enumerate(ring) if math.dist(p, ring[j - 1]) > 0.02]
    if len(ring) > 2: slope(f"hs.v{i}", ring, step=(3.6, 4.0))
    kit.slope(f"vault.{i}", [(x0, VF, z0), (x1, VF, z1), (x1, y1, z1), (x0, y0, z0)], "steelDeck", 2, SEAM, step=(2.4, 5.0) if 1 < i < NV - 2 else (3, 3), thickness=0.16, back=WOOD_)
for i, ((x0, z0), (x1, z1)) in enumerate(zip(ARC, ARC[1:])):  # an oak rib where the vault runs into the roof
    g = next(p for p in kit.panels if p.name.startswith(f"vault.{i}.")); m = g.mesh(None, True); m.beam(g.local((x0, meet(z0), z0 - 0.16)), g.local((x1, meet(z1), z1 - 0.16)), 0.5, 0.2, OAK)
# The small gable over the back door.
GW, GZ = 4.0, 6.9; gy = HY1 - (GZ - EAVE) / RISE * (HY1 - RY)
for o in (-1, 1): slope(f"gb{o}", [(AX + o * GW, 15.75, EAVE), (AX, 15.75, GZ), (AX, gy, GZ), (AX + o * GW, HY1, EAVE)], step=(3.4, 2.6))
f = Facade(kit, "gbl", (AX - GW, 15.5), (AX + GW, 15.5)); halls.gable_wall(kit, f, "gbl", 0, 2 * GW, EAVE - 0.05, GZ, 1, STONE, thick=0.25, build="limestone", coping=None)
for nm, a, z in (("gbk0", (AX - GW, 12.0), (AX - GW, 15.5)), ("gbk1", (AX + GW, 15.5), (AX + GW, 12.0))): kerb(nm, a, z)
def cap(a, c, step=3.0, mat="slate#3f4247@0.2", w=0.34):
    """Ridge and hip tiles, each length on the panel under it."""
    n = max(1, round(math.dist(a, c) / step)); L_ = lambda t: tuple(a[i] + (c[i] - a[i]) * t for i in range(3))
    for i in range(n): p0, p1, mid = L_(i / n), L_((i + 1) / n), L_((i + 0.5) / n); near = min((p for p in kit.panels if p.kind == "roof" and abs(p.tilt) > 0.05), key=lambda p: math.dist(p.center, mid)); m = near.mesh(None); m.beam(near.local(p0), near.local(p1), w, 0.09, mat, up=(0, 0, 1))
R0, R1 = (RX0, RY, RIDGE), (RX1, RY, RIDGE); cap(R0, R1)
for x, y, r in ((HX0, HY0, R0), (HX0, HY1, R0), (HX1, HY0, R1), (HX1, HY1, R1)): cap((x, y, EAVE), r)
cap((AX, 15.75, GZ), (AX, gy, GZ))

# ---- The end of the vault: a stone wall round a half round window.
f = Facade(kit, "fan", (VX1, VY0), (VX0, VY0)); sh.facades.append(f); WR, WZ, SILL = 3.0, 5.95, 5.0; TH = 0.3
for tag, sg in (("r", -1), ("l", 1)):
    s0, s1 = (0, DR) if sg < 0 else (DR, 2 * DR); hi = DS + DR * 0.86; p = f.panel(f"fan.{tag}", s0, s1, UP, hi, "limestone", TH, 1, opening=(DR - WR if sg < 0 else DR, SILL, DR if sg < 0 else DR + WR, hi - 0.1)); m = f.mesh(p); n = 8
    out = [(DR + sg * DR * math.cos(math.pi / 2 * i / n), DS + DR * math.sin(math.pi / 2 * i / n)) for i in range(n + 1)]; inn = [(DR + sg * WR * math.cos(math.pi / 2 * i / n), WZ + WR * math.sin(math.pi / 2 * i / n)) for i in range(n + 1)]
    for y, o in ((0, 1), (-TH, -1)):
        mat = STONE if o > 0 else WALL; m.upright([(s0, UP), (s1, UP), (s1, SILL), (s0, SILL)], y, mat, o); m.upright([(DR + sg * WR, SILL), (DR + sg * DR, SILL), out[0], inn[0]], y, mat, o)
        for i in range(n): m.upright([inn[i], out[i], out[i + 1], inn[i + 1]], y, mat, o)
    for i in range(n): m.quad((inn[i][0], 0, inn[i][1]), (inn[i + 1][0], 0, inn[i + 1][1]), (inn[i + 1][0], -TH, inn[i + 1][1]), (inn[i][0], -TH, inn[i][1]), STONE, (DR - inn[i][0], 0, WZ - inn[i][1]))
    e = DR + sg * WR; m.quad((e, 0, SILL), (e, -TH, SILL), (e, -TH, WZ), (e, 0, WZ), STONE, (-sg, 0, 0)); m.box((min(DR, e + sg * 0.1), 0, SILL - 0.14), (max(DR, e + sg * 0.1), 0.12, SILL), WHITE, "y-")
    m.quad((DR, 0, SILL), (e, 0, SILL), (e, -TH, SILL), (DR, -TH, SILL), WHITE, (0, 0, 1))
q = f.panel("fan.w", DR - WR, DR + WR, SILL, WZ + WR, "glass", 0.1, 1, kind="window", out=-0.14, supports="fan.l,fan.r"); m = f.mesh(q); arc = Arch(DR, WR, WZ, "round", n=16).at(); m.face([(x, -0.15, z) for x, z in arc] + [(DR + WR, -0.15, SILL), (DR - WR, -0.15, SILL)][::1], DARKGLASS, (0, 1, 0))  # dark from the street; from the hall one looks out
m.band(arc, [(DR + (x - DR) * 0.97, WZ + (z - WZ) * 0.97) for x, z in arc], -0.18, -0.1, FRAME)
for i in range(1, 6): x = DR - WR + i * WR / 3; m.box((x - 0.03, -0.18, SILL), (x + 0.03, -0.1, WZ + math.sqrt(max(0, WR ** 2 - (x - DR) ** 2))), FRAME, "z- z+")
for z in (SILL + 0.03, WZ, WZ + 1.3): w = WR if z <= WZ else math.sqrt(WR ** 2 - (z - WZ) ** 2); m.box((DR - w, -0.18, z - 0.03), (DR + w, -0.1, z + 0.03), FRAME, "x- x+")
exec(compile((HERE / "rooms.py").read_text(), "rooms.py", "exec"))
def cuts():
    info = json.loads((HERE / "hero.json").read_text()); info["clear"] = [[[-28.0, -20.0], [-28.0, 15.0], [-11.0, 18.5], [5.5, 18.5], [30.5, 15.0], [30.5, 1.5], [33.5, 1.5], [33.5, -18.0], [5.5, -20.0]]]; (HERE / "hero.json").write_text(json.dumps(info, indent=1) + "\n")
    parts.carve(HERE, land, [(IN, FL), (rect(22.1, -8.2, 31.5, -4.6), 0.1)], under=0.16)
cuts()
parts.borrow(globals(), "dress", "furnish", "outside", "occupy")
for name in ("dress", "furnish", "outside", "occupy", "places"):
    if name == "places": parts.bearing(kit)
    if (HERE / f"{name}.py").exists(): exec(compile((HERE / f"{name}.py").read_text(), f"{name}.py", "exec"))
h.finish()
if "--count" in sys.argv: parts.count(kit)
