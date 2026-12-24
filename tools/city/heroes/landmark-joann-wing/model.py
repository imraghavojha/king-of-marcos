"""The wing of Joann Cole Mitte: a small square tower in the kiln yard. Drawing archive and workrooms, one room to a storey.
Plain Python on quad-kit, science-kit and the pieces of landmark-joann. python3 model.py"""
import json, math, random, sys
from pathlib import Path
HERE = Path(__file__).resolve().parent; JOANN = HERE.parent / "landmark-joann"
for kit_ in ("quad-kit", "science-kit"): sys.path.insert(0, str(HERE.parent / kit_))
from lab import *  # noqa: E402,F403
import lab, halls  # noqa: E402
from kit import clip, area2  # noqa: E402
from inside import Inside, Looks  # noqa: E402

HIGH = True  # The brief's tower of 16 m. False builds the low shed of 5 m that the 2024 aerial suggests; then set eave, ridge and storeys in hero.json as well.
L = [0.1, 4.6, 9.1, 12.45] if HIGH else [0.1]; TOP = 15.75 if HIGH else 4.8; LV = L + [TOP]; N = len(L)
h = Hall(HERE); kit, b, s = h.kit, h.inside, h.street
TAN, COPE, BLACK, BRONZE = "brickTan#d0b9a2@0.22", "paint#5a4534@0.2", "paint#17181a@0.1", "paint#2e2620@0.1"
WALL, CONC, BLOCKW, OAK, CEIL = "paint#e2ddd0@0.1", "concrete#b1ada2@0.25", "block#c4bfb2@0.15", "paint#a98a5e@0.1", "paint#cfcbc0@0.1"
WALK, STONEW, DARKTIN, TIMBERY, STACK = "concrete#c6bfb0@0.4", "concrete#c2bbab@0.4", "seamMetal#5b5054@0.35", "lumber#8b6f4e@0.4", "lumber#b08d5e@0.3"
FLOOR = {0: "concrete#9c988e@0.5", 1: "granite#cbc6ba@0.08", 2: "tileFloor#5d7078@0.15", 3: "planks#a88a63@0.4"}  # as in the main building
BANDS = {0: "paint#c08f38@0.2", 1: "paint#8c3b30@0.2", 2: "paint#3b6d70@0.2", 3: "paint#66753c@0.2"}
PAR = 0.5; ground = json.loads((HERE / "ground.json").read_text())
exec(compile((JOANN / "common.py").read_text(), "common.py", "exec"))
b.__class__ = Plain; b.looks = LOOK = Looks(WALL, None, None, "paint#57534c@0.1", OAK, None); LOOK.base = None; halls.WHITEWALL = WALL; lab.FRAME = halls.FRAME = FRAME = BRONZE

# ---- Four walls, clockwise from the south-west corner of the survey.
A, B, C, D = (-4.663, -4.535), (-4.678, 4.529), (4.671, 4.529), (4.678, -4.529); low = -1.3
sh = Shell(h, L, TOP, TAN); WALLS = {}
def wall(name, a, z, bays): WALLS[name] = sh.run(name, a, z, tuple(range(N)), lambda k, n: spots(n, bays[k]), foot=low, mitre=(1, 1))
HATCH = steel(1.8, 2.5); HY = -0.35  # the loading door of the hoist, up on level 3
SMALL = dict(w=1.3, h=1.3, sill=1.4, cols=1, rows=1, frame=BRONZE, pane=GLASS, deep=0.2)
wall("w", A, B, [[(1.5, SMALL)], [(1.5, SMALL)], [(1.5, SMALL)], [(2.6, band(3.2, 1.7, 1.0))]])
wall("n", B, C, [[(6.6, steel())], [(6.6, band(3.0))], [(6.6, band(3.0, 1.3))], [(2.4, band(3.0, 1.9, 0.8)), (6.8, dict(w=3.0, h=1.9, sill=0.8, open=True, frame=BRONZE))]])
wall("e", C, D, [[(4.6, roller(3.2, 3.0))], [(2.3, band(3.2)), (6.7, band(3.2))], [(4.529 - HY, HATCH)], [(2.3, band(3.2, 1.7, 1.0)), (6.7, band(3.2, 1.7, 1.0))]])
wall("s", D, A, [[(1.7, steel()), (5.6, band(3.0))], [(4.6, band())], [(4.6, band(4.3, 1.3))], [(2.4, band(3.2, 1.7, 1.0)), (6.8, band(3.2, 1.7, 1.0))]])

# ---- The stair in the north-west corner, floors, the roof.
SF = lab.Frame(-2.66, -0.84, 0); WELL = [shaft(SF, 0, 0, L[k], LV[k + 1]) for k in range(N - 1)]
for k in range(N - 1): switchback(h, f"st.{k}", SF, 0, 0, L[k], L[k + 1], k)
RING = [A, B, C, D]
sheet("f0", RING, L[0], 0.45, "slab", 0, FLOOR[0], None)
for k in range(1, N): sheet(f"f{k}", RING, L[k], 0.3, "slab", k, FLOOR[k], CEIL if k > 1 else CONC, holes=[WELL[k - 1]], step=5.4)
o_ = 0.32; sheet("roof", [(A[0] - o_, A[1] - o_), (B[0] - o_, B[1] + o_), (C[0] + o_, C[1] + o_), (D[0] + o_, D[1] - o_)], TOP + 0.22, 0.24, "steelDeck", N, DARKTIN, "corrugated#8c8980@0.3", kind="roof", shown=True, edge=COPE, step=4.9)
rf = [p for p in kit.panels if p.name.startswith("roof.")]
for p in rf:  # standing seams, falling toward the yard wall in the west
    w, _, d = p.props["size"][0], 0, p.props["size"][1]; m = p.mesh(None); [m.box((-w / 2, y - 0.02, 0.12), (w / 2, y + 0.02, 0.17), DARKTIN, "z- x- x+") for y in [-d / 2 + 0.3 + 0.55 * i for i in range(int((d - 0.3) / 0.55) + 1)]]

# ---- Walls inside: block round the stair below, open above.
D_ = lambda at, leaf="open", **k: {"at": at, "wide": 1.15, "high": 2.2, "leaf": leaf, "panels": "half", "casing": 0.07, "knob": False, **k}
SX = -0.98
for k in range(min(N, 2)):
    look = Looks(BLOCKW, BANDS[k], "paint#3a3835@0.1", "paint#57534c@0.1", OAK, None, 1.15); look.base = None; hi = LV[k + 1] - 0.3
    if N > 1: b.partition(f"wa{k}", (SX, -2.45), (SX, 4.13), L[k], hi, k, [D_(0.85, None)], thick=0.2, build="block", looks=look, dado=(True, True), step=3.4); b.partition(f"wb{k}", (-4.26, -2.35), (SX - 0.1, -2.35), L[k], hi, k, [D_(1.7, None)], thick=0.2, build="block", looks=look, dado=(True, True), step=3.4)
for k in range(2, N):
    w = WELL[k - 1]; glass_rail(h, f"r{k}e", (w[2] + 0.05, w[1], L[k]), (w[2] + 0.05, w[3], L[k]), 0, k)
    p = kit.panel(f"col.{k}", "column", "concrete", (SX + 0.05, -0.98, (L[k] + LV[k + 1] - (0.8 if k < N - 1 else 0.5)) / 2), 0, 0, (0.26, LV[k + 1] - (0.8 if k < N - 1 else 0.5) - L[k], 0.26), k); q = p.props["size"][1] / 2; p.mesh(None, True).box((-0.13, -0.13, -q), (0.13, 0.13, q), CONC, "z- z+")
for k in range(N):  # one beam under each ceiling
    if k < 2 and N > 1: continue
    hi = LV[k + 1] - (0.3 if k < N - 1 else 0.0); lo = hi - 0.5; p = kit.panel(f"beam.{k}", "wall", "concrete", (SX + 0.05, 0, (lo + hi) / 2), math.pi / 2, 0, (8.2, 0.5, 0.26), k); p.mesh(None, True).box((-4.1, -0.13, -0.25), (4.1, 0.13, 0.25), CONC, "z+ x- x+")

SHAFTS = [(E, q[0], q[1] - 1.3, q[2], q[3], j) for i, q in enumerate(WELL) for j in (i, i + 1)]
exec(compile((JOANN / "things.py").read_text(), "things.py", "exec"))
for part in ("dress.py", "outside.py"): exec(compile((HERE / part).read_text(), part, "exec"))
h.finish()
exec(compile((JOANN / "panes.py").read_text(), "panes.py", "exec")); office_panes(HERE / "model.glb")
if "--count" in sys.argv: print("left out", dropped)
