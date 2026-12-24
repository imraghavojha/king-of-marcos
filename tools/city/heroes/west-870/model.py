"""Building 870: a small plain equipment house on the service yard behind the Mitte pair. One storey under a lean-to roof.
Plain Python on quad-kit, science-kit and the pieces of landmark-joann. python3 model.py"""
import json, math, random, sys
from pathlib import Path
HERE = Path(__file__).resolve().parent; JOANN = HERE.parent / "landmark-joann"
for kit_ in ("quad-kit", "science-kit"): sys.path.insert(0, str(HERE.parent / kit_))
from lab import *  # noqa: E402,F403
import lab, halls  # noqa: E402
from kit import clip, area2  # noqa: E402
from inside import Inside, Looks  # noqa: E402

L = [0.1]; EAVE, HIGH = 2.46, 2.9; TOP = EAVE; LV = L + [EAVE + 0.35]
h = Hall(HERE); kit, b, s = h.kit, h.inside, h.street
WALLB, COPE, BRONZE = "block#b9ad97@0.4", "paint#5a4534@0.3", "paint#2e2620@0.1"; TAN = WALLB
WALL, CONC, OAK = "block#d6d2c4@0.35", "concrete#b1ada2@0.25", "paint#a98a5e@0.1"
WALK, STONEW, DARKTIN, TIMBERY, STACK, YEL = "concrete#c6bfb0@0.4", "concrete#c2bbab@0.4", "seamMetal#574a4c@0.4", "lumber#8b6f4e@0.4", "lumber#b08d5e@0.3", "paint#d2a62f@0.3"
PAR = 0.5; ground = json.loads((HERE / "ground.json").read_text())
exec(compile((JOANN / "common.py").read_text(), "common.py", "exec"))
b.__class__ = Plain; b.looks = LOOK = Looks(WALL, None, None, "paint#57534c@0.1", OAK, None); LOOK.base = None; halls.WHITEWALL = WALL; lab.FRAME = halls.FRAME = FRAME = BRONZE

# ---- Four block walls, clockwise. The front to the yard (south) is higher, the roof falls to the hill.
A, B, C, D = (-6.149, -1.832), (-6.149, 1.828), (6.147, 1.828), (6.142, -1.832); low, T = -0.7, 0.3; WALLS = {}
def wall(name, a, z, top, bays):
    sh = Shell(h, L, top, WALLB, thick=T, build="block"); WALLS[name] = sh.run(name, a, z, (0,), lambda k, n: spots(n, bays, 4.4), foot=low, mitre=(1, 1))
HIGHW = lambda w: dict(w=w, h=0.5, sill=1.62, cols=2, rows=1, frame=BRONZE, pane=GLASS, deep=0.12)
wall("w", A, B, EAVE, [(1.83, HIGHW(1.4))])
wall("n", B, C, EAVE, [(2.0, HIGHW(1.6)), (5.15, steel(1.2, 2.1)), (8.0, HIGHW(1.6)), (10.9, HIGHW(1.2))])
wall("e", C, D, EAVE, [(1.83, steel(1.2, 2.1))])
wall("s", D, A, HIGH, [(1.5, HIGHW(1.2)), (5.0, steel(1.5, 2.15)), (9.4, roller(2.5, 2.3))])
for name, a, z, up in (("w", A, B, 0), ("e", C, D, 1)):  # the wedge over the end walls
    g = Facade(kit, f"{name}.top", a, z); n = g.length; q = [(0, EAVE), (n, EAVE), (n, HIGH)] if up else [(0, EAVE), (n, EAVE), (0, HIGH)]; mid = ((EAVE + HIGH) / 2)
    p = g.panel(f"{name}.top", 0, n, EAVE, HIGH, "block", T, 0, outline=[round(v, 4) for u, zz in q for v in (u - n / 2, zz - mid)]); m = g.mesh(p); [m.upright(q, o, WALLB, d) for o, d in ((0, 1), (-T, -1))]
sheet("f0", [A, B, C, D], L[0], 0.45, "slab", 0, "concrete#96928a@0.55", None)
o_ = 0.38; k_ = (HIGH - EAVE) / 3.66; z_ = lambda y: HIGH + 0.13 - k_ * (y - A[1])
kit.slope("roof", [(A[0] - o_, A[1] - o_, z_(A[1] - o_)), (C[0] + o_, A[1] - o_, z_(A[1] - o_)), (C[0] + o_, C[1] + o_, z_(C[1] + o_)), (A[0] - o_, C[1] + o_, z_(C[1] + o_))], "trussMetal", 1, DARKTIN, step=(4.3, 5), thickness=0.13, back="corrugated#a5a297@0.3")
for p in [q for q in kit.panels if q.name.startswith("roof")]:  # seams and the edge
    w, d, t = p.props["size"]; m = p.mesh(None); [m.box((-w / 2 + 0.12 + 0.5 * i, -d / 2, t / 2), (-w / 2 + 0.16 + 0.5 * i, d / 2, t / 2 + 0.05), DARKTIN, "z-") for i in range(int((w - 0.1) / 0.5) + 1)]
    m.box((-w / 2, -d / 2 - 0.02, -t / 2 - 0.05), (w / 2, -d / 2, t / 2 + 0.05), COPE); m.box((-w / 2, d / 2, -t / 2 - 0.05), (w / 2, d / 2 + 0.02, t / 2 + 0.02), COPE); [m.box((o * w / 2 - 0.02, -d / 2, -t / 2 - 0.03), (o * w / 2 + 0.02, d / 2, t / 2 + 0.03), COPE) for o in (-1, 1) if abs(p.center[0] + o * w / 2) > 6]
b.partition("sw", (3.35, A[1] + T), (3.35, B[1] - T), L[0], 2.5, 0, [{"at": 1.36, "wide": 1.15, "high": 2.05, "leaf": None, "casing": 0.06}], thick=0.15, build="block", looks=LOOK)

SHAFTS = []
exec(compile((JOANN / "things.py").read_text(), "things.py", "exec"))
exec(compile((HERE / "dress.py").read_text(), "dress.py", "exec"))
h.finish()
exec(compile((JOANN / "panes.py").read_text(), "panes.py", "exec")); office_panes(HERE / "model.glb")
if "--count" in sys.argv: print("left out", dropped)
