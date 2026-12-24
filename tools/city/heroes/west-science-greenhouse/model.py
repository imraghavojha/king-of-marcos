"""The science greenhouse: three glass bays stepping down the slope beside a flat-roofed head house with a red roof.
Plain Python on quad-kit, science-kit and the pieces of landmark-joann. python3 model.py"""
import json, math, random, sys
from zlib import crc32
from pathlib import Path
HERE = Path(__file__).resolve().parent; JOANN = HERE.parent / "landmark-joann"
for kit_ in ("quad-kit", "science-kit"): sys.path.insert(0, str(HERE.parent / kit_))
from lab import *  # noqa: E402,F403
import lab, halls  # noqa: E402
from kit import clip, area2  # noqa: E402
from inside import Inside, Looks  # noqa: E402

GZ, HZ, TOP, RIDGE = -0.55, 0.1, 3.9, 6.45; L = [GZ, HZ]; LV = L + [TOP]  # "storey" 0 is the glass, 1 the head house: the same storey for the game, two heights for the furniture
h = Hall(HERE); kit, b, s = h.kit, h.inside, h.street
TAN, COPE, BRONZE, RED = "brickTan#c8ae96@0.35", "paint#5a4534@0.2", "paint#2e2620@0.1", "membrane#8a4f45@0.5"
WALL, CONC, OAK, CEIL = "paint#dfe2d6@0.2", "concrete#b1ada2@0.3", "paint#a98a5e@0.1", "paint#cfcbc0@0.15"
WALK, STONEW, DARKTIN, TIMBERY, STACK = "concrete#c6bfb0@0.4", "concrete#c2bbab@0.4", "seamMetal#574a4c@0.4", "lumber#8b6f4e@0.4", "lumber#b08d5e@0.3"
ALU, PANE, KNEE = "steel#c3c8c6@0.3", "glass#b4c6bc", "block#b9b3a4@0.5"
PAR = 0.4; ground = json.loads((HERE / "ground.json").read_text())
exec(compile((JOANN / "common.py").read_text(), "common.py", "exec"))
b.__class__ = Plain; b.looks = LOOK = Looks(WALL, "paint#5d7a5a@0.2", "paint#3a3835@0.1", "paint#57534c@0.1", OAK, None, 1.15); LOOK.base = None; halls.WHITEWALL = WALL; lab.FRAME = halls.FRAME = FRAME = BRONZE

# ---- The head house: tan brick round ten corners. The outline is the survey's, the line toward the glass is from the aerial.
Ha, Hb, Hc, Hd, He, Hf, Hg, Hh, Hi, Hj = (-3.6, 2.2), (-3.6, 8.746), (4.98, 8.744), (4.984, 7.825), (9.184, 7.817), (9.184, -8.908), (1.8, -8.908), (1.8, -3.26), (-0.9, -3.26), (-0.9, 2.2)
RINGH = [Ha, Hb, Hc, Hd, He, Hf, Hg, Hh, Hi, Hj]; sh = Shell(h, [HZ], TOP, TAN); WALLS = {}; low = -1.2
def wall(name, a, z, bays, mitre=(1, 1)): WALLS[name] = sh.run(name, a, z, (0,), lambda k, n: spots(n, bays, 4.6), foot=low, mitre=mitre)
PASS = dict(w=1.3, h=2.35, door=True, cols=1, rows=1, frame=BRONZE, pane=GLASS, deep=0.2)
wall("g1", Ha, Hb, [(3.3, PASS)], (0, 1)); wall("n", Hb, Hc, [(2.2, band(2.6, 1.3, 1.1)), (6.2, door(2.0))], (1, 1)); wall("n2", Hc, Hd, [], (1, -1)); wall("n3", Hd, He, [(2.1, band(2.4, 1.3, 1.1))], (-1, 1))
wall("e", He, Hf, [(2.6, band(3.2, 1.3, 1.1)), (8.0, band(1.6, 0.7, 1.9)), (14.0, band(2.4, 0.7, 1.9))]); wall("s", Hf, Hg, [(2.3, band(1.8, 0.7, 1.9)), (6.18, door(1.8))], (1, 0))
wall("g3", Hg, Hh, [(3.0, PASS)], (0, -1)); wall("g3n", Hh, Hi, [], (-1, 1)); wall("g2", Hi, Hj, [(2.7, PASS)], (1, -1)); wall("g2n", Hj, Ha, [], (-1, 1))
sheet("f1", RINGH, HZ, 0.45, "slab", 0, "tileFloor#a4553c@0.4", None)
VENTS = [(5.6, -1.6, 7.4, 1.0)]; sheet("roof", RINGH, TOP, 0.3, "steelDeck", 1, RED, CEIL, kind="roof", shown=True, step=5.0, holes=VENTS)
parapet("pa", [Hb, Hc, Hd, He, Hf, Hg], TOP, 1)
x0, y0, x1, y1 = VENTS[0]
for i in range(2): u0, u1 = x0 + 0.9 * i, x0 + 0.9 * (i + 1); p = kit.panel(f"sky.{i}", "window", "glass", ((u0 + u1) / 2, (y0 + y1) / 2, TOP + 0.03), 0, 0, (0.9, 0.08, y1 - y0 + 0.2), 1, supports=min((f for f in b.floors if abs(f[4] - TOP) < 0.01), key=lambda f: max(f[0] - x0, 0, x0 - f[2]) + max(f[1] - y0, 0, y0 - f[3]))[5].name); m = p.mesh(None); [m.box((x - 0.02, -1.4, -0.04), (x + 0.02, 1.4, 0.05), ALU) for x in (-0.43, 0, 0.43)]
D_ = lambda at, leaf="open", **k: {"at": at, "wide": 1.15, "high": 2.2, "leaf": leaf, "panels": "half", "casing": 0.07, "knob": False, **k}
O = lambda at, w=2.4, high=2.6: {"at": at, "wide": w, "high": high, "leaf": None, "casing": 0.06}
def P(name, a, z, doors): b.partition(name, a, z, HZ, TOP - 0.3, 0, doors, thick=0.18, build="block", step=4.4)
P("pn", (-0.52, 2.2), (4.0, 2.2), [O(2.6)]); P("pe", (4.0, -8.5), (4.0, 7.45), [D_(2.6), D_(8.6), D_(13.6, None)]); P("po", (4.1, 2.6), (8.78, 2.6), [D_(3.6)]); P("ps", (4.1, -3.2), (8.78, -3.2), [D_(3.6, None)]); P("pc", (2.18, -3.26), (3.92, -3.26), [O(0.87, 1.3, 2.4)])

# ---- The glass. Each bay is posts, rafters and panes; the panes break one by one, and a bay stands while its posts stand.
def lineup(m, pts, w, mat=ALU):
    for a, e in zip(pts, pts[1:]): m.beam(a, e, w, 0.05, mat, caps=False)
def pane(name, F_, s0, s1, z0, tops, sup=None, dr=False, off=0.0):
    """One upright sheet between two posts. `tops` are its heights at the left and the right (and the middle, when the roof bends there)."""
    w = s1 - s0; hi = max(tops); q = [(0, z0), (w, z0), (w, tops[1]), (0, tops[0])]; mid = (z0 + hi) / 2; q = [p for i, p in enumerate(q) if i == 0 or math.dist(p, q[i - 1]) > 0.02]; q = q[:-1] if math.dist(q[0], q[-1]) < 0.02 else q
    p = F_.panel(name, s0, s1, z0, hi, "metalDoor" if dr else "glass", 0.06, 0, kind="door" if dr else "window", out=0.03 + off, outline=None if abs(tops[0] - tops[1]) < 0.01 else [round(v, 4) for u, z in q for v in (u - w / 2, z - mid)], supports=sup); m = F_.mesh(p); q = [(s0 + u, z) for u, z in q]
    if dr:
        for a, c, d, e in ((s0, s0 + 0.12, z0 + 0.01, hi), (s1 - 0.12, s1, z0 + 0.01, hi), (s0 + 0.12, s1 - 0.12, hi - 0.12, hi), (s0 + 0.12, s1 - 0.12, z0 + 0.01, z0 + 0.9)): m.box((a, off - 0.025, d), (c, off + 0.025, e), ALU)
        m.box((s0 + 0.2, off - 0.08, z0 + 1.0), (s1 - 0.2, off + 0.08, z0 + 1.04), "steel#8f9596@0.3")
    else:
        wash = 0.55 if crc32(name.encode()) % 9 == 0 else 0.07; low_ = min(tops); top_ = z0 + (low_ - z0) * wash if wash > 0.1 else min(z0 + wash, low_)
        if low_ - z0 > 0.1: [m.upright([(s0, z0), (s1, z0), (s1, top_), (s0, top_)], off + y * 0.4, "paint#dde1d6@0.45" if wash > 0.1 else "paint#9fae98@0.6", o) for o, y in ((1, 0.03), (-1, -0.03))]  # algae along the edge, and a few panes still white with last summer's lime
        r = [(u, off, z) for u, z in q]; lineup(m, r + r[:1], 0.05); c = (s0 + s1) / 2; m.beam((c, off, z0), (c, off, sum(tops) / 2), 0.035, 0.035, ALU, caps=False); zz = min(tops); zz - z0 > 2 and m.beam((s0, off, z0 + 1.45), (s1, off, z0 + 1.45), 0.035, 0.035, ALU, caps=False)
    return p
KZ = GZ + 0.7; GD = []; HOLDS = {"ga": "g1.0.", "gb": "g2.0.", "gc": "g3.0."}
def knee(m, a, e, s0, s1):
    """The low block wall under the glass, open at a door, so its ends are drawn too."""
    m.box((a, -0.14, GZ - 0.75), (e, 0.06, KZ), KNEE, "z- z+"); m.box((a - 0.01, -0.17, KZ), (e + 0.01, 0.09, KZ + 0.05), CONC, "z-")
def glasshouse(n, x0, y0, x1, y1, south, west, north=None):
    """Ridge along y, the eastern eave on the wall of the head house. `south`, `west`, `north` say which bay is a door; north None: only the gable over the neighbour's roof."""
    xm = (x0 + x1) / 2; NB = 4; ys = [y0 + (y1 - y0) * i / NB for i in range(NB + 1)]; xs = [x0 + (x1 - x0) * i / 4 for i in range(5)]; rise = (RIDGE - TOP) / (xm - x0); top = lambda x: TOP + rise * (min(x, 2 * xm - x) - x0); run = math.hypot(xm - x0, RIDGE - TOP); tilt = math.atan(rise)
    def post(name, x, y, z1): hh = z1 - GZ; p = kit.panel(name, "column", "steelColumn", (x, y, GZ + hh / 2), 0, 0, (0.1, hh, 0.1), 0); p.mesh(None).box((-0.05, -0.05, -hh / 2), (0.05, 0.05, hh / 2), ALU, "z-")
    for i, y in enumerate(ys):
        y = min(max(y, y0 + 0.06), y1 - 0.06); post(f"{n}.post.{i}", x0 + 0.06, y, TOP)
        for side, d in (("w", -1), ("e", 1)): c = ((x0 + xm) / 2 if d < 0 else (x1 + xm) / 2, y, (TOP + RIDGE) / 2 - 0.07); p = kit.panel(f"beam.{n}.{side}{i}", "wall", "trussMetal", c, d * math.pi / 2, -tilt, (0.07, run, 0.12), 1, supports=f"{n}.post.{i}" if d < 0 else min((q for q in kit.panels if q.name.startswith(HOLDS[n]) and q.kind == "wall"), key=lambda q: abs(q.center[1] - y)).name); p.mesh(None).box((-0.035, -run / 2, -0.06), (0.035, run / 2, 0.06), ALU, "y- y+")
    for i in range(NB):  # ridge and eave in lengths, and hot pipes under the eave
        ya, yb = ys[i], ys[i + 1]; p = kit.panel(f"beam.{n}.r{i}", "wall", "trussMetal", (xm, (ya + yb) / 2, RIDGE - 0.02), 0, 0, (0.14, 0.14, yb - ya), 1, supports=",".join(f"beam.{n}.{q}{j}" for q in "we" for j in (i, i + 1))); p.mesh(None).box((-0.07, -(yb - ya) / 2, -0.07), (0.07, (yb - ya) / 2, 0.09), ALU, "y- y+"); p = kit.panel(f"beam.{n}.v{i}", "wall", "trussMetal", (x0 + 0.03, (ya + yb) / 2, TOP - 0.02), 0, 0, (0.14, 0.12, yb - ya), 1, supports=f"{n}.post.{i},{n}.post.{i + 1}"); m = p.mesh(None); m.box((-0.09, -(yb - ya) / 2, -0.06), (0.06, (yb - ya) / 2, 0.06), ALU, "y- y+")
    def each(p, cell):
        [q.parts.pop(PANE, None) for q in p.meshes.values()]; c0, c1 = min(q[0] for q in p.cell), max(q[0] for q in p.cell); d1 = max(q[1] for q in p.cell); [p.mesh(p.frame[0]).face([(c0, d1 - 0.07, 0.004 * o), (c1, d1 - 0.07, 0.004 * o), (c1, d1, 0.004 * o), (c0, d1, 0.004 * o)], "paint#9fae98@0.6", (0, 0, o)) for o in (1, -1)]  # the glass itself is not drawn: one looks in
        j = int(p.name.split(".")[-1]); sd = p.name.split(".")[1][-1]; j = j if sd == "e" else NB - 1 - j; p.props["supports"] = f"beam.{n}.{sd}{j},beam.{n}.{sd}{j + 1}"; (lineup(p.mesh(p.frame[0]), [(*q, 0.02) for q in (*cell, cell[0])], 0.045), p.mesh(p.frame[0]).beam((*[(cell[0][k] + cell[1][k]) / 2 for k in (0, 1)], 0.02), (*[(cell[2][k] + cell[3][k]) / 2 for k in (0, 1)], 0.02), 0.03, 0.03, ALU, caps=False))
    for side, a, e in (("w", x0 - 0.1, xm), ("e", xm, x1 + 0.02)):
        za = lambda x: top(x) if x0 <= x <= x1 else TOP - 0.1 * rise; kit.slope(f"{n}.pane{side}", [(a, y0, za(a) + 0.05), (e, y0, za(e) + 0.05), (e, y1, za(e) + 0.05), (a, y1, za(a) + 0.05)], "glass", 1, PANE, step=((y1 - y0) / NB, 1.7), thickness=0.05, kind="window", back=PANE, each=each)
    def side(tag, a, e, marks, dr, tops):
        g = Facade(kit, f"{n}.{tag}", a, e)
        for i, (s0, s1) in enumerate(zip(marks, marks[1:])):
            t = (tops(s0) - 0.05, tops(s1) - 0.05)
            if i == dr:
                pane(f"{n}.{tag}.{i}d", g, s0 + 0.05, s1 - 0.05, GZ, (GZ + 2.3, GZ + 2.3), dr=True, sup=f"{n}.{tag}.p{i},{n}.{tag}.p{i + 1}"); pane(f"{n}.{tag}.{i}t", g, s0, s1, GZ + 2.34, t, sup=f"{n}.{tag}.p{i},{n}.{tag}.p{i + 1}"); q = g.point((s0 + s1) / 2); GD.append(q)
            else:
                p = g.panel(f"{n}.{tag}.{i}k", s0, s1, GZ - 0.75, KZ, "block", 0.2, 0, out=0.06); m = g.mesh(p); knee(m, s0 - 0.06 * (i == 0), s1 + 0.06 * (i == 3), s0, s1); pane(f"{n}.{tag}.{i}", g, s0, s1, KZ + 0.05, t, sup=f"{n}.{tag}.{i}k")
        for i, u in enumerate(marks):
            if tag == "w": continue
            q = g.point(min(max(u, 0.08), marks[-1] - 0.08), -0.02); post(f"{n}.{tag}.p{i}", *q[:2], tops(u) - 0.1)
        return g
    if south is not None: side("s", (x1, y0), (x0, y0), [x1 - x for x in xs[::-1]], south, lambda u: top(x1 - u))
    g = Facade(kit, f"{n}.w", (x0, y0), (x0, y1))
    for i in range(NB):
        s0, s1 = ys[i] - y0, ys[i + 1] - y0
        if i == west: pane(f"{n}.w.{i}d", g, s0 + 0.05, s1 - 0.05, GZ, (GZ + 2.3, GZ + 2.3), dr=True, sup=f"{n}.post.{i},{n}.post.{i + 1}"); pane(f"{n}.w.{i}t", g, s0, s1, GZ + 2.34, (TOP - 0.06, TOP - 0.06), sup=f"{n}.post.{i},{n}.post.{i + 1}"); GD.append(g.point((s0 + s1) / 2))
        else: p = g.panel(f"{n}.w.{i}k", s0, s1, GZ - 0.75, KZ, "block", 0.2, 0, out=0.06); m = g.mesh(p); knee(m, s0 - 0.06 * (i == 0), s1 + 0.06 * (i == 3), s0, s1); pane(f"{n}.w.{i}", g, s0, s1, KZ + 0.05, (TOP - 0.06, TOP - 0.06), sup=f"{n}.w.{i}k")
    if north is not None: side("n", (x0, y1), (x1, y1), [x - x0 for x in xs], north, lambda u: top(x0 + u))
    else:
        g = Facade(kit, f"{n}.up", (x0, y1), (x1, y1)); [pane(f"{n}.up.{i}", g, xs[i] - x0 + (0.05 if i == 0 else 0), xs[i + 1] - x0 - (0.05 if i == 3 else 0), TOP + 0.02, (top(xs[i]) - 0.0 if i else TOP + 0.04, top(xs[i + 1]) if i < 3 else TOP + 0.04), sup=f"beam.{n}.{'w' if i < 2 else 'e'}{NB}", off=-0.04) for i in range(4)]
    return xm
B1, B2, B3 = (-9.206, 2.215, -3.6, 8.746), (-6.542, -3.262, -0.9, 2.2), (-3.824, -8.908, 1.8, -3.262)
glasshouse("ga", *B1, 1, 2, 9); glasshouse("gb", *B2, 1, 2); glasshouse("gc", *B3, 2, 9)
RINGG = [(-9.206, 2.215), (-9.206, 8.746), Hb, Ha, Hj, Hi, Hh, Hg, (-3.824, -8.908), (-3.824, -3.262), (-6.542, -3.262), (-6.542, 2.215)]
sheet("f0", RINGG, GZ, 0.45, "slab", 0, "concrete#8d8a7e@0.7", None, edge=CONC)
# Two steps down from each door of the head house.
STEPS = [(-3.6, 5.5, -1), (-0.9, -0.56, -1), (1.8, -5.9, -1)]
for i, (x, y, d) in enumerate(STEPS):
    for j, (u0, u1, z) in enumerate(((0.0, 1.0, HZ - 0.01), (1.0, 1.45, -0.225))): p = kit.panel(f"step.{i}.{j}", "floor", "slab", (x - (u0 + u1) / 2, y, (GZ - 0.02 + z) / 2), 0, 0, (u1 - u0, z - GZ + 0.02, 1.8), 0); hh = z - GZ + 0.02; p.mesh(None).box((-(u1 - u0) / 2, -0.9, -hh / 2), ((u1 - u0) / 2, 0.9, hh / 2), CONC, "z- x+")

SHAFTS = []
exec(compile((JOANN / "things.py").read_text(), "things.py", "exec"))
exec(compile((HERE / "dress.py").read_text(), "dress.py", "exec"))
h.finish()
exec(compile((JOANN / "panes.py").read_text(), "panes.py", "exec")); office_panes(HERE / "model.glb")
if "--count" in sys.argv: print("left out", dropped)
