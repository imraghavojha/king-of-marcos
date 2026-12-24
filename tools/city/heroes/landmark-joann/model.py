"""Joann Cole Mitte, the art and design building. python3 tools/city/heroes/landmark-joann/model.py

y points north-east, to the service yard and North Comanche Street. Four storeys in the main block, two in the long block to the west,
two behind it on the yard, three to the south. A bridge comes down from the hill to the second storey. Outline from the survey,
levels and court from the photographs, rooms invented for the uses the building is known for. NOTES.md says which is which.
"""
import json
import math
import random
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE.parent / "science-kit"))
from lab import *  # noqa: E402,F403
import lab, halls  # noqa: E402
from kit import clip  # noqa: E402

h = Hall(HERE); kit, b, s = h.kit, h.inside, h.street
from inside import Inside, Looks  # noqa: E402
exec(compile((HERE / "common.py").read_text(), "common.py", "exec"))



TAN, COPE, BLACK, BRONZE, RED = "brickTan#d0b9a2@0.22", "paint#5a4534@0.2", "paint#17181a@0.1", "paint#2e2620@0.1", "membrane#985648@0.5"
SOFT = "brickTan#c8b19a@0.3"  # low walls; both brick tones are those of the twin
WALL, CONC, BLOCKW, OAK = "paint#e2ddd0@0.1", "concrete#b1ada2@0.25", "block#c4bfb2@0.15", "paint#a98a5e@0.1"
CEIL, DECKED, WALK, MULCH = "paint#cfcbc0@0.1", "corrugated#b9b7b0@0.15", "concrete#c6bfb0@0.4", "gravelRoof#4f3b2c@0.6"
FLOOR = {0: "concrete#9c988e@0.5", 1: "granite#cbc6ba@0.08", 2: "tileFloor#5d7078@0.15", 3: "planks#a88a63@0.4"}  # one floor finish for each storey, to know them apart
b.__class__ = Plain; b.looks = LOOK = Looks(WALL, None, None, "paint#57534c@0.1", OAK, None); LOOK.base = None; halls.WHITEWALL = WALL
lab.FRAME = halls.FRAME = FRAME = BRONZE
L = [0.1, 4.19, 8.99, 13.79]; TOP = 20.2; LV = L + [TOP]; HEAD = 23.3; PAR = 0.95; LOWF = -0.5  # L[1] is 16.5 above the sea, where the joint to Roy Mitte begins
ground = json.loads((HERE / "ground.json").read_text())



# ---- The outline, clockwise, corner by corner from the survey. The south block and the wall of the court stand 4.8 degrees out of square.
W0, W1, W2, M0, M1, M2 = (-37.526, -25.795), (-37.526, 32.226), (-6.68, 32.244), (-6.766, 32.932), (12.208, 34.105), (12.202, 17.425)
N1, E1, C0, S1, S2, S3, S4, S5 = (44.976, 19.755), (45.38, -22.54), (20.679, -24.631), (22.725, -49.038), (-2.372, -51.142), (-3.769, -34.509), (-1.408, -34.312), (-2.113, -25.798)
E = lab.Frame(); S = lab.Frame(*C0, math.atan2(E1[1] - C0[1], E1[0] - C0[0])); X0, X1 = (-6.5, -25.796), (-6.5, 17.425)
GW = 9.9; G0 = S(GW, 0); T0, T1 = S(0, -8.0), S(-7.2, -8.0); T2 = S(-7.2, inv(S, S5)[1] * 7.2 / -inv(S, S5)[0])
TAN4 = math.tan(math.radians(34))



# ---- Openings: dark bronze, lying down, in calm rows.

sh = Shell(h, L, TOP, TAN); run = sh.run; NORTH = band(4.4, 3.1, 1.3)  # tall north light for the painters
WALLS = {}
OUTLINE = [W0, W1, W2, M0, M1, M2, N1, E1, G0, C0, S1, S2, S3, S4, S5]
def corner(p):
    """How the foot of the wall turns here: 1 round an outer corner, -1 into an inner one."""
    if p not in OUTLINE: return 0
    i = OUTLINE.index(p); a, c = OUTLINE[i - 1], OUTLINE[(i + 1) % len(OUTLINE)]; t = (p[0] - a[0]) * (c[1] - p[1]) - (p[1] - a[1]) * (c[0] - p[0]); return 0 if abs(t) < 0.5 else 1 if t < 0 else -1
def wall(name, a, z, ks, bays, foot=None, **more): WALLS[name] = run(name, a, z, ks, bays, foot=foot, mitre=(corner(a), corner(z)) if foot else (0, 0), **more); return WALLS[name]
JOINT = dict(w=3.0, h=3.0, open=True, frame=BRONZE); JY = -3.5; JS = math.dist(N1, E1) * (N1[1] - JY) / (N1[1] - E1[1])
low = LOWF
# West block: two storeys, bands above, doors to the sculpture yard, the footpath and the kiln yard.
wall("ww", W0, W1, (0, 1), lambda k, n: spots(n, [(8, roller(3.4)), (15.4, band()), (22.3, ajar(2.0)), (30, band()), (36.4, band()), (43, roller(3.0)), (50.4, band())]) if k == 0 else row(n, 5.8, band()), low)
wall("wn", W1, W2, (0, 1), lambda k, n: spots(n, [(5.4, band()), (11.4, band()), (16.7, ajar(2.0)), (24.6, roller(3.8))]) if k == 0 else row(n, 5.15, band()), low)
wall("mw", W2, M0, (0, 1), lambda k, n: [(0, n, None)], low)
wall("mn", M0, M1, (0, 1), lambda k, n: spots(n, [(4.0, roller(4.2)), (10.2, roller(4.2)), (15.6, steel())]) if k == 0 else row(n, 4.75, band(3.6)), low)
wall("me", M1, M2, (0, 1), lambda k, n: spots(n, [(9.6, steel())]) if k == 0 else row(n, 5.56, band(3.6), skip=(0,)), low)
# Main block, to the yard: four calm rows. The painters on top have the tall ones.
wall("nn", M2, N1, (0, 1, 2, 3), lambda k, n: spots(n, [(4.2, steel(1.6)), (10.0, band(3.4)), (15.4, roller(4.4)), (21.0, band(3.4)), (26.0, roller(3.4)), (30.6, steel())]) if k == 0 else row(n, n / 6, NORTH if k == 3 else band(4.4), skip=() if k != 1 else ()), low)
wall("ee", N1, E1, (0, 1, 2, 3), lambda k, n: spots(n, [(JS, JOINT)] + ([(5.4, band(3.4)), (15.4, band())] if k > 1 else [(15.4, band())])) if k in (1, 2) else spots(n, [(15.4, band()), (JS, band(2.6))] if k == 3 else []), low)
# The right wall of the court: plain, with one narrow strip of window high up.
STRIP = dict(w=0.62, h=3.5, sill=1.6, cols=1, rows=3, frame=BLACK, pane=GLASS, deep=0.22)
wall("se", E1, G0, (0, 1, 2, 3), lambda k, n: spots(n, [(n - 4.4, STRIP)]) if k == 3 else row(n, 5.0, None), low)
# The left wall: the lift tower and the south block, plain as well.
wall("tw", C0, T0, (0, 1, 2, 3), lambda k, n: row(n, 4.0, None), low)
wall("sx", T0, S1, (0, 1, 2), lambda k, n: spots(n, [(5.0, steel())]) if k == 0 else row(n, 5.5, None), low)
wall("ss", S1, S2, (0, 1, 2), lambda k, n: spots(n, [(4.0, band()), (10.4, band()), (15.6, ajar(2.0)), (20.8, band(3.4))]) if k == 0 else row(n, 5.04, band() if k != 1 else band(4.3, 0.75, 2.3)), low)
wall("sw", S2, S3, (0, 1, 2), lambda k, n: row(n, 5.56, band()) if k else spots(n, [(2.8, band(3.4)), (8.4, band()), (13.9, band(3.4))]), low)
wall("s3", S3, S4, (0, 1, 2), lambda k, n: [(0, n, None)], low)
wall("s4", S4, S5, (0, 1, 2), lambda k, n: row(n, 4.27, band(3.0)) if k else spots(n, [(4.3, door(1.6))]), low)
wall("ws", S5, W0, (0, 1), lambda k, n: spots(n, [(6.6, band()), (12.4, band()), (18.7, ajar(2.0)), (25.6, band()), (31.6, band())]) if k == 0 else row(n, 5.9, band()), low)
# Main block above the low roofs.
wall("us", S5, X0, (2, 3), lambda k, n: [(0, n, None)])
wall("uw", X0, X1, (2, 3), lambda k, n: spots(n, [(8, band()), (22.3, door(1.6)), (30.5, band()), (37.6, band())] if k == 2 else [(8, NORTH), (22.3, band(2.6)), (30.5, NORTH), (37.6, NORTH)]))
wall("un", X1, M2, (2, 3), lambda k, n: spots(n, [(4.2, band()), (9.6, door(1.6)), (15.2, band())]) if k == 2 else row(n, n / 3, NORTH))
wall("ut", T0, T1, (3,), lambda k, n: [(0, n, None)])
wall("ut2", T1, T2, (3,), lambda k, n: spots(n, [(3.0, door(1.1))]))
wall("ut3", T2, S5, (3,), lambda k, n: spots(n, [(4.0, band()), (11.4, band())]))


# ---- The glass front of the court: a black grid over all four storeys, clear, with doors below and doors at the bridge.
def grille(name, a, z, tiers, cols, F_=None):
    """Panes in a black grid. Each cell is a light steel panel with its own glass, hung on its neighbours."""
    g = Facade(kit, name, a, z); n = len(cols) - 1
    for t, (z0, z1, k, doors) in enumerate(tiers):
        for i, (s0, s1) in enumerate(zip(cols, cols[1:])):
            dr = i in doors; c, w = (s0 + s1) / 2, (s1 - s0) / 2 - 0.05; lo, hi = z0 + (0 if dr else 0.05), z1 - 0.07; ar = Arch(c, w, hi, "flat")
            p = g.panel(f"{name}.{t}.{i}", s0, s1, z0, z1, "metalSheet", 0.24, k, out=-0.12, opening=(c - w, lo, c + w, hi)); m = g.mesh(p)
            for o, y in ((1, -0.12), (-1, -0.36)): m.pierced(s0, s1, z0, z1, y, BLACK, ar, lo, o)
            m.reveal(ar, lo, -0.36, -0.12, BLACK)
            if (t, i) in OPENED: halls.ajar(m, ar, lo, -0.12, 2, BLACK, GLASS); continue
            q = g.panel(f"{name}.{t}.{i}{'d' if dr else 'w'}", c - w, c + w, lo, hi, "metalDoor" if dr else "curtainWall", 0.1, k, kind="door" if dr else "window", out=-0.19); lab.glaze(g.mesh(q), ar, lo, -0.19, 2, 1 if dr or z1 - z0 < 2 else 2, BLACK, "clear", dr)
    return g
OPENED = {(0, 1), (2, 1)}  # one pair stands open in the court and one on the bridge
GLASSCOLS = [0, 2.475, 4.95, 7.425, 9.9]
grille("front", G0, C0, [(low + 0.55, L[0] + 2.65, 0, (1, 2)), (L[0] + 2.65, L[1], 0, ()), (L[1], L[1] + 2.65, 1, (1, 2)), (L[1] + 2.65, L[2], 1, ()), (L[2], L[2] + 2.4, 2, ()), (L[2] + 2.4, L[3], 2, ()), (L[3], L[3] + 2.3, 3, ()), (L[3] + 2.3, L[3] + 4.6, 3, ())], GLASSCOLS)
g = Facade(kit, "front.top", G0, C0); 
for i in range(2): p = g.panel(f"front.top.{i}", GW * i / 2, GW * (i + 1) / 2, L[3] + 4.6, TOP, "studBrick", 0.4, 3); g.mesh(p).upright([(GW * i / 2, L[3] + 4.6), (GW * (i + 1) / 2, L[3] + 4.6), (GW * (i + 1) / 2, TOP), (GW * i / 2, TOP)], 0, TAN); g.mesh(p, True).upright([(GW * i / 2, L[3] + 4.6), (GW * (i + 1) / 2, L[3] + 4.6), (GW * (i + 1) / 2, TOP), (GW * i / 2, TOP)], -0.4, WALL, -1); g.mesh(p).quad((GW * i / 2, 0, L[3] + 4.6), (GW * (i + 1) / 2, 0, L[3] + 4.6), (GW * (i + 1) / 2, -0.4, L[3] + 4.6), (GW * i / 2, -0.4, L[3] + 4.6), BLACK, (0, 0, -1))

# ---- Stairs first, because the floors need their holes.
NF, WF = lab.Frame(42.75, 11.9, 0), lab.Frame(-4.25, -6.7, math.pi); SF = lab.Frame(*S(-22.8, -12.3), S.angle + math.pi)
WELLN, WELLW = [shaft(NF, 0, 0, L[k], LV[k + 1]) for k in range(4)], [shaft(WF, 0, 0, L[k], LV[k + 1]) for k in range(4)]
_w = lab.well(0, 0, L[1], L[2]); WELLS = (-22.8 - _w[2], -12.3 - _w[3], -22.8 - _w[0], -12.3 - _w[1])  # in the axes of the south block
for k in range(4): switchback(h, f"yard.{k}", NF, 0, 0, L[k], LV[k + 1], k); switchback(h, f"west.{k}", WF, 0, 0, L[k], LV[k + 1], k)
for k in range(3): switchback(h, f"south.{k}", SF, 0, 0, L[k], LV[k + 1], k)
HX0, HX1, HY = 20.9, 28.2, -5.4  # the open well of the hall
VOID = {1: [(HX0, -17.9, 27.4, HY)], 2: [(HX0, -26, HX1, -21.6), (HX0, -19.0, HX1, -9.2)], 3: [(HX0, -26, HX1, -15.6), (HX0, -13.0, HX1, HY)]}
RING0 = [W0, W1, W2, M0, M1, M2, N1, E1, C0, S5]; MAIN = [X0, X1, M2, N1, E1, C0, S5]; SOUTH = [S5, C0, S1, S2, S3, S4]; TOWER = [T2, C0, T0, T1]
sheet("f0", RING0, L[0], 0.45, "slab", 0, FLOOR[0], None); sheet("f0s", SOUTH, L[0], 0.45, "slab", 0, FLOOR[0], None, S)
sheet("f1", RING0, L[1], 0.3, "slab", 1, FLOOR[1], CONC, holes=[WELLN[0], WELLW[0], *VOID[1]]); sheet("f1s", SOUTH, L[1], 0.3, "slab", 1, FLOOR[1], CONC, S, [WELLS])
sheet("f2", MAIN, L[2], 0.3, "slab", 2, FLOOR[2], CEIL, holes=[WELLN[1], WELLW[1], *VOID[2]]); sheet("f2s", SOUTH, L[2], 0.3, "slab", 2, FLOOR[2], CEIL, S, [WELLS])
sheet("f3", MAIN, L[3], 0.3, "slab", 3, FLOOR[3], CEIL, holes=[WELLN[2], WELLW[2], *VOID[3]]); sheet("f3t", TOWER, L[3], 0.3, "slab", 3, FLOOR[3], CEIL, S)
# Roofs. The low ones are terraces for whoever comes out of the doors above them.
RW, RS = L[2] - 0.04, L[3] - 0.04
LIGHTS = [(-31.4, -18.5, -28.0, -12.5), (-31.4, 3.6, -28.0, 9.6), (-31.4, 20.4, -28.0, 26.4), (-14.6, -20.6, -11.4, -14.6), (-14.6, -8.6, -11.4, 2.4), (-14.6, 8.6, -11.4, 14.6)]  # the long one is in the aerial, the others light the drawing studios
sheet("rw", [W0, W1, W2, M0, M1, M2, X1, X0], RW, 0.3, "steelDeck", 2, RED, DECKED, kind="roof", shown=True, holes=LIGHTS, step=6.0)
sheet("rs", [S5, T2, T1, T0, S1, S2, S3, S4], RS, 0.3, "steelDeck", 3, RED, DECKED, S, [WELLS], kind="roof", shown=True, step=6.0)
MAINROOF = [X0, X1, M2, N1, E1, C0, T0, T1, T2, S5]
sheet("rm", [X0, X1, M2, N1, E1, C0, S5], TOP, 0.35, "steelDeck", 4, RED, DECKED, kind="roof", shown=True, holes=[WELLN[3], WELLW[3]], step=6.0); sheet("rt", TOWER, TOP, 0.35, "steelDeck", 4, RED, WALL, S, kind="roof", shown=True)


# ---- The frame: columns and beams of bare concrete. Take a row away and the floor above comes down.
def beam(name, a, z, k, marks, F=E, deep=0.5, thick=0.4, size=0.45, posts=True):
    """Beams from a to z under the floor over storey k, with a column at each mark (metres from a)."""
    A, Z = F(*a), F(*z); hi = LV[k + 1] - (0.35 if k == 3 else 0.3) if k < 3 or True else 0; hi = min(hi, RW - 0.3) if k == 1 and A[0] < X0[0] and Z[0] < X0[0] + 0.2 or k == 1 and a[1] > 20 else hi; lo = hi - deep; n = math.dist(A, Z); d = ((Z[0] - A[0]) / n, (Z[1] - A[1]) / n); yaw = math.atan2(d[1], d[0]); at = lambda t: (A[0] + d[0] * t, A[1] + d[1] * t)
    for i, t in enumerate(marks if posts else ()):
        p = kit.panel(f"col.{name}.{k}.{i}", "column", "concrete", (*at(t), (L[k] + lo) / 2), yaw, 0, (size, lo - L[k], size), k); H = (lo - L[k]) / 2; p.mesh(None, True).box((-size / 2, -size / 2, -H), (size / 2, size / 2, H), CONC, "z- z+")
    ends = [0.0, *[t for t in marks if 0.5 < t < n - 0.5], n]
    for i, (t0, t1) in enumerate(zip(ends, ends[1:])):
        p = kit.panel(f"beam.{name}.{k}.{i}", "wall", "concrete", (*at((t0 + t1) / 2), (lo + hi) / 2), yaw, 0, (t1 - t0, deep, thick), k); w = (t1 - t0) / 2
        m = p.mesh(None, True); m.box((-w, -thick / 2, -deep / 2), (w, thick / 2, deep / 2), CONC, "z+ x- x+")
for k in range(4):
    beam("n", (-6.2, 8.2), (40.6, 8.2), k, [6.2, 12.4, 18.8, 25.3, 31.8, 38.3])
    beam("s", (-1.9, -15.0), (17.7, -15.0), k, [6.4, 13.0]); beam("e", (30.4, -14.0), (45.0, -14.0), k, [4.9, 9.8])
    beam("h", (20.65, -24.2), (20.65, -1.8), k, [0.3, 6.6, 13.0, 18.9]); beam("hb", (30.3, -23.6), (30.3, -5.2), k, [0.3], posts=False)
    if k < 2: beam("wa", (-29.7, -25.4), (-29.7, 31.9), k, [6.6, 13.4, 20.4, 23.6, 30.4, 37.2, 43.6, 50.4]); beam("wb", (-13.0, -25.4), (-13.0, 31.9), k, [6.6, 13.4, 20.4, 23.6, 30.4, 37.2, 42.8, 50.4]); beam("m", (-6.4, 25.6), (11.9, 25.6), k, [6.2, 12.3])
    if k < 3: beam("sb", (-20.8, -17.3), (-0.4, -17.3), k, [7.0, 13.8], S)

# ---- Walls between rooms. The two lines that carry the upper walls are block, the rest is board.
D_ = lambda at, leaf="open", **k: {"at": at, "wide": 1.15, "high": 2.2, "leaf": leaf, "panels": "half", "casing": 0.07, "knob": False, **k}
O = lambda at, w=2.6, high=2.7: {"at": at, "wide": w, "high": high, "leaf": None, "casing": 0.06}
BLK = Looks(BLOCKW, None, None, "paint#57534c@0.1", OAK, "paint#4b4a48@0.1")
BANDS = {0: "paint#c08f38@0.2", 1: "paint#8c3b30@0.2", 2: "paint#3b6d70@0.2", 3: "paint#66753c@0.2"}  # the corridors of each storey are painted to the hip in its own colour
BANDED = {"cn": 1, "cs": 0, "sp": 1, "hb": 0, "wva": 1, "wvb": 0, "wvc": 1, "wvd": 0, "wha": 0, "whb": 1, "whc": 0, "whd": 1, "sn": 1, "so": 0, "yw": 1}; NUMBERED = []
BANDLOOK = {k: Looks(WALL, c, "paint#3a3835@0.1", "paint#57534c@0.1", OAK, None, 1.15) for k, c in BANDS.items()}
for q in BANDLOOK.values(): q.base = None
def P(name, a, z, k, doors=(), F=E, thick=0.18, top=None, **more):
    key = "".join(c for c in name if not c.isdigit()); side = {"n0b": 1, "n0c": 1}.get(name, BANDED.get(key)); side = None if name[:3] in ("sp2", "sp3") and F is S else side
    if side is not None: more = {"looks": BANDLOOK[k], "dado": (side == 0, side == 1), **more}; NUMBERED.append((F(*a), F(*z), k, doors, 1 if side == 0 else -1))
    return b.partition(name, F(*a), F(*z), L[k], top or LV[k + 1] - (0.35 if k == 3 else 0.3), k, doors, thick=thick, **{"step": 4.6, **more})
def Bk(name, a, z, k, doors=(), F=E, **more): return P(name, a, z, k, doors, F, thick=0.3, build="block", looks=BLK, **more)
def glasswall(name, a, z, k, F=E, top=2.7, skip=(), sill=0.0, pitch=2.6):
    """A storefront between a corridor and a studio: panes to shoot out, a strip of wall above."""
    A, Z = F(*a), F(*z); n = max(1, round(math.dist(A, Z) / pitch)); hi = LV[k + 1] - (0.35 if k == 3 else 0.3); g = Facade(kit, name, A, Z)
    for j in range(n):
        s0, s1 = g.length * j / n, g.length * (j + 1) / n; c = (s0 + s1) / 2; dr = j in skip; w = (s1 - s0) / 2 - 0.06; lo = L[k] + (0 if dr else sill); ar = Arch(c, w, L[k] + top, "flat")
        p = g.panel(f"{name}.{j}", s0, s1, L[k], hi, "drywall", 0.16, k, kind="partition", out=0.08, opening=(c - w, lo, c + w, L[k] + top)); m = g.mesh(p, True); [m.pierced(s0, s1, L[k], hi, 0.08 * o, WALL, ar, lo, o) for o in (1, -1)]; m.reveal(ar, lo, -0.08, 0.08, BLACK)
        q = g.panel(f"{name}.{j}{'d' if dr else 'w'}", c - w, c + w, lo, L[k] + top, "metalDoor" if dr else "glass", 0.08, k, kind="door" if dr else "window", out=0.04); lab.glaze(g.mesh(q, True), ar, lo, 0.04, 2, 1, BLACK, "clear", dr)
CN, CS, SX, HE = -1.8, -5.2, 17.8, 30.3  # corridor, north and south side; the spine beside the hall; the wall behind the hall
S5v = inv(S, S5)[1]; line = lambda x: S5[1] + (C0[1] - S5[1]) * (x - S5[0]) / (C0[0] - S5[0])
for k in range(4):
    # The east-west corridor, the stair by the yard, the stair to the west roof.
    if k: P(f"cn{k}", (-6.35, CN), (40.7, CN), k, {1: [D_(8), O(17.2, 1.8, 2.4), D_(27.6), D_(38)], 2: [D_(5.4), D_(15.4), O(26.4, 2.2, 2.4), D_(41.6)], 3: [D_(9), O(24.4, 3.0, 2.8), D_(39.6)]}[k])
    P(f"yw{k}", (40.7, CN), (40.7, 19.05), k, [D_(4.6, None, wide=1.6), *([D_(12.9)] if k else [])] if k != 0 else [O(3.6, 2.4, 2.6)]); P(f"yl{k}", (40.8, 10.3), (44.7, 10.3), k, [O(1.95, 2.0, 2.4)])
    P(f"cs{k}", (-2.1, CS), (SX, CS), k, [D_(4.0), D_(15.4)] if k else [D_(3.0), O(14.0, 2.4, 2.8)]); P(f"we{k}", (-2.1, -13.6), (-2.1, CS), k); P(f"wd{k}", (-6.35, -13.6), (-2.1, -13.6), k)
    P(f"sp{k}", (SX, line(SX) + 0.2), (SX, CS), k, [D_(4.6), D_(14.0)]); P(f"hb{k}", (HE, -23.6), (HE, CS), k, {0: [O(4.0, 2.6, 2.8), D_(13.6)], 1: [O(3.6, 3.0, 3.0), O(14.4, 2.2, 2.6)], 2: [D_(3.4, "open", wide=1.4), D_(13.0)], 3: [D_(2.8), D_(9.0), D_(14.6)]}[k])
    P(f"ce{k}", (HE, CS), (44.8, CS), k, {0: [D_(3.0), D_(11.2)], 1: [O(6.0, 2.4, 2.7)], 2: [D_(8.0)], 3: [D_(3.0), D_(11.0)]}[k])
    # Block walls that carry what stands above.
    if k < 3: Bk(f"bs{k}", (S5[0] - 0.02, S5[1] + 0.12), (SX, line(SX)), k, {0: [D_(9.0), D_(17.0)], 1: [D_(8.0)], 2: [D_(4.6), D_(16.0)]}[k]); Bk(f"bsp{k}", (SX, line(SX)), (20.4, line(20.4)), k, [O(1.35, 1.9, 2.4)])
    else: P("bs3", (S5[0] + 0.02, S5[1] + 0.12), (SX, line(SX)), 3); P("bsp3", (SX, line(SX)), (20.4, line(20.4)), 3, [O(1.35, 1.9, 2.4)])
    if k < 2:
        Bk(f"bw{k}", (-6.5, -25.4), (-6.5, 17.2), k, [D_(6.0), O(21.9, 2.6, 2.7), D_(33.0)] if k == 0 else [D_(6.0), O(21.9, 2.6, 2.7), D_(30.0)]); Bk(f"bn{k}", (-6.35, 17.425), (12.0, 17.425), k, [O(5.0, 2.6, 2.8), D_(14.6)] if k == 0 else [D_(5.0), D_(14.6)]); Bk(f"bm{k}", (-6.6, 17.6), (-6.6, 32.0), k, [O(4.0, 3.0, 3.0), D_(11.0)] if k == 0 else [D_(4.0), D_(11.0)])
# South block: a corridor across it, two big rooms beyond, small ones toward the main block, the lifts.
for k in range(3):
    P(f"sn{k}", (-22.4, -7.9), (-3.1, -7.9), k, [D_(3.0), D_(11.0)], S); P(f"so{k}", (-24.8, -10.7), (-0.4, -10.7), k, [O(2.0, 2.4, 2.5), D_(8.4), D_(16.0), D_(22.0)], S)
    P(f"sl{k}", (-3.1, -7.9), (-3.1, -0.3), k, [O(2.4, 1.2, 2.2), O(5.2, 1.2, 2.2)], S); P(f"sj{k}", (-7.2, -7.9), (-7.2, 0.0), k, [], S); P(f"sm{k}", (-20.8, -24.1), (-20.8, -10.7), k, [D_(4.4)], S); P(f"sp2{k}", (-10.4, -24.1), (-10.4, -10.7), k, [D_(2.6), D_(10.6)], S); P(f"sk{k}", (-15.2, -7.9), (-15.2, 0.35), k, [D_(4.0)], S)
P("sl3", (-3.1, -7.6), (-3.1, -0.3), 3, [D_(4.6)], S)
# West block: a passage down the middle, one across, studios on both sides.
for k in range(2):
    P(f"wv{k}a", (-22.2, -25.4), (-22.2, CS), k, [D_(5.0), D_(15.0)]); P(f"wv{k}b", (-19.4, -25.4), (-19.4, CS), k, [D_(7.0), D_(17.0)]); P(f"wv{k}c", (-22.2, CN), (-22.2, 31.9), k, [D_(4.0), D_(13.0), D_(20.0), D_(30.0)]); P(f"wv{k}d", (-19.4, CN), (-19.4, 31.9), k, [D_(5.0), D_(14.0), O(26.0, 2.4, 2.7)])
    P(f"wh{k}a", (-37.1, CS), (-22.2, CS), k, [D_(4.0), D_(11.6)]); P(f"wh{k}b", (-37.1, CN), (-22.2, CN), k, [D_(6.0)]); P(f"wh{k}c", (-19.4, CS), (-6.7, CS), k, [D_(4.4)]); P(f"wh{k}d", (-19.4, CN), (-6.7, CN), k, [D_(8.6)]); P(f"wh{k}e", (-37.1, 15.0), (-22.2, 15.0), k, [D_(7.4)]); P(f"wh{k}f", (-19.4, 17.3), (-6.7, 17.3), k, [D_(3.0)])
# Rooms along the yard, split another way on each floor.
P("n0a", (12.3, CN), (12.3, 17.2), 0, [O(4.0, 2.6, 2.8), D_(13.0)]); P("n0b", (-6.35, CN), (12.3, CN), 0, [D_(5.0), D_(14.0)]); P("n0c", (12.3, CN), (40.7, CN), 0, [O(4.4, 2.6, 2.8), D_(15.0), D_(25.4)])
P("n1a", (3.0, CN), (3.0, 17.2), 1, [D_(12.6)]); P("n1b", (18.9, CN), (18.9, 17.6), 1, [D_(13.6)]); P("n2a", (8.4, CN), (8.4, 17.2), 2, [D_(13.0)]); P("n2b", (25.4, CN), (25.4, 18.0), 2, [D_(13.6)]); P("n3a", (6.2, CN), (6.2, 17.2), 3, [O(5.4, 2.6, 2.8), D_(14.6)])

# ---- The hall behind the glass: two flights across the void, bridges above them, galleries on both sides.
flight(h, "grand.1", (22.2, -9.0, L[0]), (22.2, -17.9, L[1]), 2.3, 0, tread=CONC); flight(h, "grand.2", (25.0, -17.9, L[1]), (25.0, -9.2, L[2]), 2.3, 1, base=L[0], tread=CONC)
def gr(name, a, z, k): glass_rail(h, name, (*a, L[k]), (*z, L[k]), 0, k)
gr("r1w", (20.95, -17.85), (20.95, HY), 1); gr("r1n", (20.95, HY - 0.03), (27.4, HY - 0.03), 1); gr("r1e", (27.45, -17.9), (27.45, HY), 1); gr("r1s", (26.25, -17.95), (27.4, -17.95), 1)
for k, marks in ((2, ((-24.0, -21.6), (-19.0, -9.2))), (3, ((-24.0, -15.6), (-13.0, HY)))):
    for i, (y0, y1) in enumerate(marks): gr(f"r{k}w{i}", (20.95, y0), (20.95, y1), k); gr(f"r{k}e{i}", (28.15, y0 + 0.3), (28.15, y1), k)
gr("r2b0", (HX0, -21.55), (HX1, -21.55), 2); gr("r2b1", (HX0, -19.05), (HX1, -19.05), 2); gr("r2n0", (20.95, -9.15), (23.8, -9.15), 2); gr("r2n1", (26.2, -9.15), (28.2, -9.15), 2)
gr("r3b0", (HX0, -15.55), (HX1, -15.55), 3); gr("r3b1", (HX0, -13.05), (HX1, -13.05), 3); gr("r3n", (20.95, HY - 0.03), (28.2, HY - 0.03), 3)


# ---- Parapets with a thin brown coping, stair heads, skylights.
parapet("pwa", [W0, W1, W2, M0, M1, M2], RW, 2); parapet("pwb", [X0, W0], RW, 2); parapet("psa", [T0, S1, S2, S3, S4, S5], RS, 3)
parapet("pma", [X0, X1, M2, N1, E1, C0, T0, T1, T2, S5, X0], TOP, 4)
def house(name, x0, y0, x1, y1, z, top, st, F=E, door_=None, first=None):
    """The head of a stair above a roof: four walls, a door on side `door_` (0 left, 1 far, 2 right, 3 near) and a flat top."""
    c = [F(x0, y0), F(x0, y1), F(x1, y1), F(x1, y0)]
    for i, (a, e) in enumerate(zip(c, c[1:] + c[:1])):
        g = Facade(kit, f"{name}{i}", a, e, 1, 1); n = g.length
        for j, (s0, s1, o) in enumerate(spots(n, [(door_[1], door(1.15, 2.2, solid="paint#6a6558@0.25"))]) if door_ and door_[0] == i else row(n, 4.6, None)): sh.bay(g, 0, j, s0, s1, z, top, o, False, top, None, True, j == 0, False, z, None)
        for p in kit.panels[-(3 if door_ and door_[0] == i else 1) - 6:]:
            if p.name.startswith(f"{name}{i}."): p.props["storey"] = st
        k = [p for p in kit.panels if p.name.startswith(f"{name}{i}.") and p.kind == "wall"]; m = g.mesh(k[0])
        for p in k: w = p.props["size"][0] / 2; q = g.mesh(p); mid = (p.center[0] - a[0]) * g.dir[0] + (p.center[1] - a[1]) * g.dir[1]; q.box((mid - w, -0.42, top), (mid + w, 0.05, top + 0.09), COPE)
    sheet(f"{name}.top", c, top + 0.02, 0.25, "steelDeck", st + 1, RED, WALL, F, kind="roof", shown=True)
house("hn", 40.75, 10.3, 45.02, 19.2, TOP, HEAD - 0.1, 4, door_=(0, 0.85)); house("hw", -6.4, -14.0, -2.0, -5.2, TOP, HEAD - 0.1, 4, door_=(2, 0.9)); house("hs", -24.9, -18.2, -20.8, -10.5, RS, RS + 3.0, 3, S, door_=(2, 1.1))
for i, (x0, y0, x1, y1) in enumerate(LIGHTS):  # a curb with a sloping light on it, the glass to the north
    c = [(x0, y0), (x0, y1), (x1, y1), (x1, y0)]
    for j, (a, e) in enumerate(zip(c, c[1:] + c[:1])): p = kit.panel(f"sky{i}.{j}", "parapet", "metalSheet", ((a[0] + e[0]) / 2, (a[1] + e[1]) / 2, RW + 0.27), math.atan2(e[1] - a[1], e[0] - a[0]), 0, (math.dist(a, e), 0.54, 0.1), 2); m = p.mesh(None); w = math.dist(a, e) / 2; m.box((-w, -0.05, -0.59), (w, 0.05, 0.27), "paint#b9b3a4@0.3", "z-")
    n = max(3, round((y1 - y0) / 2))
    for j in range(n): u0, u1 = y0 + (y1 - y0) * j / n, y0 + (y1 - y0) * (j + 1) / n; p = kit.panel(f"sky{i}.g{j}", "window", "glass", ((x0 + x1) / 2, (u0 + u1) / 2, RW + 0.58), 0, 0, (x1 - x0, 0.08, u1 - u0), 2, supports=f"sky{i}.0,sky{i}.2"); m = p.mesh(None); X, Y = (x1 - x0) / 2, (u1 - u0) / 2; m.box((-X, -Y - 0.03, -0.04), (X, -Y + 0.03, 0.06), "paint#b9b3a4@0.3", "x- x+"); [m.box((q - 0.03, -Y, -0.04), (q + 0.03, Y, 0.06), "paint#b9b3a4@0.3", "y- y+") for q in (-X + 0.03, 0, X - 0.03)]; m.box((-X, Y - 0.1, 0.0), (X, Y - 0.03, 0.02), "membrane#77786a@0.8", "x- x+ y- y+")  # open, with a line of dirt at the lower edge

SHAFTS = [(E, q[0], q[1] - 1.3, q[2], q[3] + 1.3, k) for w in (WELLN, WELLW) for k, q in enumerate(w)] + [(S, WELLS[0], WELLS[1] - 1.3, WELLS[2], WELLS[3] + 1.3, k) for k in range(3)] + [(E, *q, k) for k, v in VOID.items() for q in v]  # where no furniture may stand
for part in ("outside.py", "things.py", "dress.py", "army.py"):
    if (HERE / part).exists(): exec(compile((HERE / part).read_text(), part, "exec"))
exec(compile((HERE / "places.py").read_text(), "places.py", "exec"))
# Rooms are drawn only round the camera. What one sees of them through the open glass from further off goes with the outside: seen.py picks it.
for name in json.loads((HERE / "seen.json").read_text()) if (HERE / "seen.json").exists() and "--all-inside" not in sys.argv else []:
    p = next((p for p in kit.panels if p.name == name), None)
    if not p: print(f"  seen.json names {name}, which is gone: run seen.py"); continue
    p.meshes = {(at, False, f"{tag}{'seen' if inside else ''}"): m for (at, inside, tag), m in p.meshes.items()}
h.finish()
exec(compile((HERE / "panes.py").read_text(), "panes.py", "exec")); print(f"  {office_panes(HERE / 'model.glb')} panes with blinds or nothing")
if "--count" in sys.argv:
    from collections import Counter
    import re
    n, mats_ = Counter(), Counter()
    for p in kit.panels:
        for (_, i, tag), m in p.meshes.items(): n[("in " if i else "out ") + re.sub(r"[\d.\-]+.*", "", p.name) + ("/" + tag if tag else "")] += m.triangles; [mats_.update({("in " if i else "out ") + s_: len(q[2]) // 3}) for s_, q in m.parts.items()]
    it = Counter()
    for p in kit.panels:
        if p.name.startswith("i."): it[re.sub(r"[\d.\-]+$", "", p.name)] += sum(m.triangles for m in p.meshes.values())
    print(it.most_common(40)); print(n.most_common(40)); print(mats_.most_common(24)); print(Counter(p.kind for p in kit.panels))
