"""McCarty Student Center: a student ministry under one wide white roof. python3 tools/city/heroes/quad-mccarty/model.py

x points north, y west (building axes). The ridge runs along x. In the middle, under open trusses: lounge with a loft, hall, stage. On the west the porch,
foyer and office, on the east kitchen, games room, washroom and prayer room. The hill rises to the north, so the stage end is cut into it. See NOTES.md.
"""
import math
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
sys.path[:0] = [str(HERE.parent / "quad-kit"), str(HERE.parent / "quad-boiler"), str(HERE)]
from halls import Hall  # noqa: E402
from hillside import Site  # noqa: E402
from modern import BRONZE, flat, leaves, ribbon  # noqa: E402
from plant import IRON  # noqa: E402
from shell import Front  # noqa: E402

PI = math.pi; F, G, U, C = 0.25, 1.5, 3.65, 3.1  # floor, stage, loft, ceilings of the side rooms
BRICK, CREAM, DADO, BAND = "brickRed#8f5c46@0.4", "plaster#d8d0bb@0.2", "planks#8f6a40@0.25", "stucco#d2c8b0@0.35"
SEAM, WHITE_, TIMBER, BOARDS = "seamMetal#d6d9d6@0.3", "paint#dcdad0@0.3", "planks#8a6238@0.3", "planks#b08a58@0.25"
FLOOR, CARPET, LINO = "woodFloor#a9783f@0.3", "carpet#6d5a48@0.4", "tileFloor#a49f8c@0.35"
GLASSES = ["paint#b03a2e@0.05!0.35", "paint#d39a2b@0.05!0.4", "paint#2f6f8f@0.05!0.35", "paint#3f7f52@0.05!0.3", "paint#e6d9a8@0.05!0.45", "paint#6a3f7a@0.05!0.3"]
h = Hall(HERE); kit, b, s = h.kit, h.inside, h.street; site = Site(kit); b.looks.wall = CREAM
RY, RZ, KW, KE = 0.6, 8.36, 0.329, 0.28
def roof(y): return RZ - (KW * (y - RY) if y > RY else KE * (RY - y))
X0, X1, XS = -13.79, 14.06, 9.74


def stained(front, p, arch, box, storey, seed=0, low=True):
    """A tall window of coloured panes in lead; every third pane is clear."""
    x0, z0, x1, z1 = box; q = front.f.panel(f"{p.name}w", x0, x1, z0, z1, "glass", 0.06, storey, kind="window", out=-0.12, supports=p.name); m = front.f.mesh(q); w = (x1 - x0) / 3; n = max(1, round((z1 - z0) / 0.36)); hh = (z1 - z0) / n; k = int(z0 * 10) + round(x0 * 7)
    for j in range(n):
        for i in range(3):
            t = (i * 5 + j * 7 + k + (i * j) % 3) % 9; tone = GLASSES[t] if t < 6 else "glass#c9cfb8"; a, c, e, g = x0 + i * w + 0.012, x0 + (i + 1) * w - 0.012, z0 + j * hh + 0.012, z0 + (j + 1) * hh - 0.012
            for o in (1, -1): m.quad((a, -0.15 + o * 0.006, e), (c, -0.15 + o * 0.006, e), (c, -0.15 + o * 0.006, g), (a, -0.15 + o * 0.006, g), tone, (0, o, 0))
    for i in range(4): u = x0 + i * w; m.box((max(u - 0.014, x0), -0.17, z0), (min(u + 0.014, x1), -0.13, z1), BRONZE, "z- z+")
    for j in range(n + 1): v = z0 + j * hh; m.box((x0, -0.17, max(v - 0.014, z0)), (x1, -0.13, min(v + 0.014, z1)), BRONZE, "x- x+")


RIB = ribbon(3)
def win(at, w, sill=F + 0.95, hh=1.45): return dict(at=at, w=w, sill=sill, h=hh, fill=RIB, ledge=BAND)
def door(at, sill, w=1.0, n=1, hh=2.2, solid=None, **k): return dict(at=at, w=w, sill=sill, h=hh, door=True, fill=leaves(n, solid, BRONZE), lintel=BAND, ledge="concrete#8f8a7d@0.5", **k)
def wall(name, a, c, tiers, cuts, holes, mitre=(1, 1)): return Front(kit, name, a, c, tiers, [0] * (len(tiers) - 1), cuts, thick=0.3, out=BRICK, into=CREAM, holes=holes, mitre=mitre)


# ---- Outer walls. The south gable has five windows of coloured glass that step up under the roof like organ pipes.
PIPES = [(-4.4, 6.0), (-1.9, 6.7), (0.6, 7.4), (3.1, 6.6), (5.6, 5.8)]; EAVE = 4.35
f_s = wall("s", (X0, -11.85), (X0, 11.2), [-1.1, EAVE], [0, 2.0, 5.2, 6.2, 8.7, 11.2, 13.7, 16.2, 18.7, 23.05], [win(3.6, 1.8), *[dict(at=y + 11.85, w=0.95, sill=0.8, h=9, fill=stained, ledge=BAND, ring=False) for y, _ in PIPES], door(20.9, F, 1.0, 1)])
f_w = wall("w", (X0, 11.2), (4.85, 11.2), [-1.1, 4.62], [0, 2.9, 5.8, 8.79, 11.4, 16.0, 18.64], [win(1.5, 2.0), win(4.35, 2.0), win(7.3, 2.0), win(10.1, 1.5), door(13.7, F, 1.9, 2, 2.4), win(17.3, 1.5)], (1, 0))
f_nw = wall("nw", (4.85, 10.92), (X1, 10.92), [-1.1, 4.68], [0, 2.4, 4.85, 9.21], [win(1.3, 1.6), win(3.65, 1.6), win(7.0, 1.8, G + 1.0, 1.1)], (0, 1))
f_n = wall("n", (X1, 10.92), (X1, -9.45), [-0.6, EAVE], [0, 3.4, 6.8, 10.32, 13.6, 17.0, 20.37], [])
f_ne = wall("ne", (X1, -9.45), (XS, -9.45), [-0.6, 5.0], [0, 4.32], [door(1.75, G, 1.0, 1, solid="paint#4f6a72@0.4")], (1, -1))
f_ne2 = wall("ne2", (XS, -9.45), (XS, -11.9), [-1.1, 4.62], [0, 2.45], [], (-1, 1))
f_e = wall("e", (XS, -11.9), (-1.17, -11.9), [-1.1, 4.62], [0, 2.7, 5.5, 8.2, 10.91], [win(1.5, 1.2, F + 1.3, 1.1), win(4.1, 1.2, F + 1.3, 1.1), win(6.9, 0.8, F + 1.6, 0.7), win(9.5, 0.8, F + 1.6, 0.7)], (1, -1))
f_b1 = wall("b1", (-1.17, -11.9), (-1.17, -12.97), [-1.1, 4.3], [0, 1.07], [], (-1, 1))
f_b = wall("b", (-1.17, -12.97), (-8.315, -12.97), [-1.1, 4.3], [0, 3.57, 7.145], [win(1.85, 2.8, F + 0.6, 1.9), win(5.3, 2.8, F + 0.6, 1.9)])
f_b2 = wall("b2", (-8.315, -12.97), (-8.315, -11.85), [-1.1, 4.3], [0, 1.12], [], (1, -1))
f_e2 = wall("e2", (-8.315, -11.85), (X0, -11.85), [-1.1, 4.62], [0, 2.7, 5.475], [win(1.4, 1.8), door(4.1, F, 1.0, 1, solid="paint#4f6a72@0.4")], (-1, 1))


def gable(front, y_of, cuts, pipes=()):
    """The wall over the eaves line, bay by bay, each piece a flat polygon under the slope. `pipes` are (middle, top) of windows that go on up."""
    f = front.f; apex = next(q for q in cuts if abs(y_of(q) - RY) < 0.02) if any(abs(y_of(q) - RY) < 0.02 for q in cuts) else None
    top = lambda q: roof(y_of(q)) - 0.2
    def piece(name, u, v, z0, supports=None):
        mid = (RY - y_of(u)) / (y_of(v) - y_of(u)) * (v - u) + u; pts = [(u, z0), (v, z0), (v, top(v)), *([(mid, top(mid))] if u + 0.01 < mid < v - 0.01 else []), (u, top(u))]; hi = max(z for _, z in pts)
        p = f.panel(name, u, v, z0, hi, "brick", 0.3, 1, supports=supports, outline=[round(e, 4) for q in pts for e in (q[0] - (u + v) / 2, q[1] - (z0 + hi) / 2)]); m = f.mesh(p); m.upright(pts, 0, BRICK); f.mesh(p, True).upright(pts, -0.3, CREAM, -1); return p, m
    for i, (u, v) in enumerate(zip(cuts, cuts[1:])):
        name = f"{front.name}.g{i}"; pipe = next(((c, t) for c, t in pipes if u < c < v), None)
        if not pipe: piece(name, u, v, EAVE); continue
        c, t = pipe; a, e = c - 0.475, c + 0.475; p, m = piece(f"{name}a", u, a, EAVE); m.quad((a, 0, EAVE), (a, -0.3, EAVE), (a, -0.3, t), (a, 0, t), BRICK, (1, 0, 0)); p2, m2 = piece(f"{name}b", e, v, EAVE); m2.quad((e, 0, EAVE), (e, -0.3, EAVE), (e, -0.3, t), (e, 0, t), BRICK, (-1, 0, 0))
        p3, m3 = piece(f"{name}c", a, e, t, f"{name}a,{name}b"); m3.quad((a, 0, t), (e, 0, t), (e, -0.3, t), (a, -0.3, t), BAND, (0, 0, -1)); stained(front, p, None, (a, EAVE, e, t), 1)


gable(f_s, lambda q: q - 11.85, f_s.cuts, [(y + 11.85, t) for y, t in PIPES]); gable(f_n, lambda q: 10.92 - q, f_n.cuts)
for nm, x0, y0, x1, y1, on in (("high.ne", 9.74, -9.45, 14.06, -9.45, f_ne), ("high.ne2", 9.74, -11.9, 9.74, -9.45, f_ne2)):  # over the lower eaves line, where the plan steps back
    t0, t1 = roof(y0) - 0.19, roof(y1) - 0.19; m = kit.panel(nm, "wall", "brick", ((x0 + x1) / 2, (y0 + y1) / 2 + 0.15 * (y0 == y1), 4.95), 0, 0, (max(x1 - x0, 0.3), 0.66, max(y1 - y0, 0.3)), 1, supports=on.panels[0, 0].name).mesh((0, 0, 0)); z = 4.6
    if y0 == y1: m.quad((x0, y0, z), (x1, y0, z), (x1, y0, t0), (x0, y0, t0), BRICK, (0, -1, 0))
    else: m.quad((x0, y0, z), (x0, y1, z), (x0, y1, t1), (x0, y0, t0), BRICK, (1, 0, 0))
for f in (f_s, f_w, f_nw, f_n, f_ne, f_ne2, f_e, f_b1, f_b, f_b2, f_e2):  # a stone foot, broken at the doors
    for i, (a, c) in enumerate(zip(f.cuts, f.cuts[1:])):
        p = f.panels[0, i]; hole = p.props.get("opening"); mid = (a + c) / 2; sill = p.center[2] + hole[1] if hole else 9; up = G + 0.4 if f in (f_n, f_ne) else F + 0.35; last = len(f.cuts) - 2; e0, e1 = 0.05 * (i == 0 and f.f.mitre0 == 1), 0.05 * (i == last and f.f.mitre1 == 1)
        for u, v in ([(a - e0, c + e1)] if sill > up else [(a - e0, mid + hole[0]), (mid + hole[2], c + e1)]): m = f.f.mesh(p); m.box((u, 0, -1.1), (v, 0.05, up), BAND, "y- z-")

# ---- Floors, loft, stage.
for nm, ring, tone in (("study", [(X0 + 0.28, 5.0), (-5.0, 5.0), (-5.0, 10.92), (X0 + 0.28, 10.92)], CARPET), ("lounge", [(X0 + 0.28, -5.0), (-2.5, -5.0), (-2.5, 5.0), (X0 + 0.28, 5.0)], CARPET), ("hall", [(-2.5, -5.0), (9.56, -5.0), (9.56, 5.0), (-2.5, 5.0)], FLOOR), ("foyer", [(-5.0, 5.0), (4.75, 5.0), (4.75, 10.64), (4.6, 10.64), (4.6, 10.92), (-5.0, 10.92)], LINO), ("office", [(4.75, 5.0), (9.56, 5.0), (9.56, 10.64), (4.75, 10.64)], LINO), ("east", [(X0 + 0.28, -11.57), (-8.05, -11.57), (-8.05, -12.69), (-1.45, -12.69), (-1.45, -11.62), (9.56, -11.62), (9.56, -5.0), (X0 + 0.28, -5.0)], LINO)):
    flat(b, f"floor.{nm}", ring, F, 0, tone, None, kind="floor", build="slab", inside=True, thick=0.4, step=4.6)  # the seams run under the partitions
flat(b, "stage", [(9.56, -9.17), (X1 - 0.28, -9.17), (X1 - 0.28, 10.64), (9.56, 10.64)], G, 0, "woodFloor#6f5033@0.35", None, kind="floor", build="slab", inside=True, thick=0.5, step=4.2)
flat(b, "loft", [(-12.3, -4.92), (-0.6, -4.92), (-0.6, 5.08), (-11.1, 5.08), (-11.1, 6.2), (-12.3, 6.2)], U, 1, "planks#a07a4a@0.3", BOARDS, TIMBER, thick=0.3, high=0.34, lip=0.0, kind="floor", inside=True, step=4.0)
for nm, x0, y0, x1, y1, z in (("sill.w", -1.04, 10.9, 0.86, 11.2, F), ("sill.s", X0, 8.55, X0 + 0.3, 9.55, F), ("sill.k", -12.92, -11.85, -11.9, -11.55, F), ("sill.b", 11.8, -9.45, 12.82, -9.15, G)): kit.slab(nm, x0, y0, x1, y1, z + 0.003, 0.4, "slab", 0, "concrete#8f8a7d@0.5", None)
q = kit.panel("stage.front", "partition", "woodFloor", (9.05, 0, (F + G) / 2 - 0.06), 0, 0, (0.1, G - F - 0.12, 9.8), 0).mesh((0, 0, 0), True); q.box((9.0, -4.92, F), (9.03, 4.92, G - 0.1), "planks#6b4a2c@0.35", "x+"); kit.slab("stage.lip", 8.96, -4.92, 9.56, 4.92, G, 0.12, "woodFloor", 0, "woodFloor#6f5033@0.35", None, edge="planks#6b4a2c@0.35", supports="stage.front"); b.floors.append((8.96, -4.92, 9.56, 4.92, G, kit.panels[-1])); [q.box((8.98, -4.9 + i * 0.7, F + 0.1), (9.0, -4.9 + i * 0.7 + 0.6, G - 0.2), "planks#7d5836@0.35", "x+") for i in range(14)]
b.stairs("st.e", (7.26, -4.42, F), (8.96, -4.42, G), 0.95, 0, "woodFloor#6f5033@0.35", "planks#6b4a2c@0.3"); b.stairs("st.w", (7.26, 4.42, F), (8.96, 4.42, G), 0.95, 0, "woodFloor#6f5033@0.35", "planks#6b4a2c@0.3")
OAKRAIL = {"top": TIMBER, "bars": IRON, "steel": True}
b.stairs("st.loft", (-6.3, 5.66, F), (-11.1, 5.66, U), 1.0, 0, "planks#a07a4a@0.3", TIMBER, open_sides=(-1, 1), rail=OAKRAIL, supports="floor.study.1")

# ---- Inner walls: two long ones carry the roof over the middle.
D = lambda at, w=1.0, hh=2.1, **k: {"at": at, "wide": w, "high": hh, "leaf": None, **k}
xe = X0 + 0.3; b.partition("e.low", (xe, -5.0), (9.6, -5.0), F, 3.35, 0, [D(-8.9 - xe, 1.0), D(-4.5 - xe, 1.2, leaf="open", swing=-1), D(1.4 - xe, 1.2, leaf="open", swing=-1), D(6.4 - xe, 0.95, leaf="open", swing=-1)] + [D(-11.6 - xe, 2.0, 2.0)])
b.partition("w.low", (-5.0, 5.0), (9.6, 5.0), F, 3.35, 0, [D(1.3, 1.4, 2.2), D(6.2, 1.8, 2.3), D(11.2, 0.95, leaf="open")])
for side, y in (("e", -5.0), ("w", 5.0)): b.partition(f"{side}.stage", (9.6, y), (X1 - 0.3, y), G, 4.0, 0, [D(1.9 if side == "e" else 2.4, 1.0)]); b.partition(f"{side}.top2", (9.6, y), (X1 - 0.3, y), 4.0, 6.5, 1)
b.partition("e.top", (xe, -5.0), (9.6, -5.0), 3.35, 6.5, 1, plain=True); b.partition("w.top", (-5.0, 5.0), (9.6, 5.0), 3.35, 6.5, 1, plain=True)
kit.panel("hatch", "partition", "drywall", (-11.6, -5.0, F + 0.5), 0, 0, (2.0, 1.0, 0.16), 0).mesh((0, 0, 0), True).box((-12.6, -5.08, F), (-10.6, -4.92, F + 1.0), DADO, "z-"); kit.slab("hatch.top", -12.65, -5.25, -10.55, -4.7, F + 1.04, 0.05, "woodDoor", 0, "planks#a5793f@0.25", TIMBER, kind="parapet", edge=TIMBER, supports="hatch")
b.partition("mid", (-2.5, -4.92), (-2.5, 4.92), F, 3.35, 0, [D(4.9, 2.6, 2.45)]); b.partition("arch", (9.7, -4.92), (9.7, 4.92), G, 6.5, 0, [D(0.55, 0.9), D(4.92, 6.2, 3.7), D(9.29, 0.9)], thick=0.24)
b.partition("study", (-5.0, 5.08), (-5.0, 10.9), F, 3.35, 0, [D(4.3, 1.1)]); b.partition("foyer", (4.75, 5.08), (4.75, 10.9), F, 3.2, 0, [])
b.partition("k.g", (-8.15, -11.6), (-8.15, -5.08), F, 3.2, 0, [D(5.6, 1.0)]); b.partition("g.c", (-1.2, -11.7), (-1.2, -5.08), F, 3.2, 0, [D(5.85, 1.0)]); b.partition("c.w", (-1.12, -6.7), (4.0, -6.7), F, 3.2, 0, [D(3.9, 0.95, leaf="open", swing=-1)]); b.partition("c.p", (4.0, -11.6), (4.0, -5.08), F, 3.2, 0, [D(5.75, 0.95)])
def sloped(name, x, y0, y1, z0, t=0.16):
    pts = [(y0, z0), (y1, z0), (y1, roof(y1) - 0.22), (y0, roof(y0) - 0.22)]; hi = max(z for _, z in pts); m = kit.panel(name, "partition", "drywall", (x, (y0 + y1) / 2, (z0 + hi) / 2), PI / 2, 0, (y1 - y0, hi - z0, t), 1, outline=[round(e, 4) for q in pts for e in (q[0] - (y0 + y1) / 2, q[1] - (z0 + hi) / 2)]).mesh((x, 0, 0), True); [m.upright(pts, o * t / 2, CREAM, o) for o in (1, -1)]
sloped("study.g0", -5.0, 5.08, 8.0, 3.35); sloped("study.g1", -5.0, 8.0, 10.9, 3.35)
for nm, ring in (("c.kitchen", [(xe, -11.57), (-8.1, -11.57), (-8.1, -5.05), (xe, -5.05)]), ("c.games", [(-8.1, -12.69), (-1.4, -12.69), (-1.2, -5.05), (-8.1, -5.05)]), ("c.wash", [(-1.2, -11.6), (4.0, -11.6), (4.0, -5.05), (-1.2, -5.05)]), ("c.prayer", [(4.0, -11.6), (9.46, -11.6), (9.46, -5.05), (4.0, -5.05)]), ("c.foyer", [(-5.0, 5.05), (4.75, 5.05), (4.75, 10.9), (-5.0, 10.9)]), ("c.office", [(4.75, 5.05), (9.6, 5.05), (9.6, 10.62), (4.75, 10.62)])): flat(b, nm, ring, C + 0.1, 0, "drywall#a9a294@0.4", "ceilingTile#d9d5c8@0.2", thick=0.1, build="drywall", step=3.6)
for nm, y0, y1 in (("c.store", 5.05, 10.62), ("c.back", -9.17, -5.05)): flat(b, nm, [(9.6, y0), (X1 - 0.3, y0), (X1 - 0.3, y1), (9.6, y1)], 4.05, 0, "drywall#a9a294@0.4", "ceilingTile#d9d5c8@0.2", thick=0.1, build="drywall", step=3.6)
kit.panel("off.back", "partition", "drywall", (9.6, 7.85, (F + 4.0) / 2), 0, 0, (0.16, 4.0 - F, 5.6), 0).mesh((0, 0, 0), True).box((9.52, 5.08, F), (9.68, 10.62, 4.0), CREAM, "z-"); kit.panel("pr.back", "partition", "drywall", (9.55, -7.3, (F + 4.0) / 2), 0, 0, (0.16, 4.0 - F, 4.4), 0).mesh((0, 0, 0), True).box((9.47, -9.5, F), (9.63, -5.08, 4.0), CREAM, "z-")
for i, x in enumerate((-12.2, -8.7, -5.1)):  # posts and a beam under the west edge of the loft
    kit.panel(f"post{i}", "column", "woodPost", (x, 5.0, (F + 3.35) / 2), 0, 0, (0.18, 3.35 - F, 0.18), 0).mesh((0, 0, 0), True).box((x - 0.09, 4.91, F), (x + 0.09, 5.09, 3.35), TIMBER, "z- z+")
for nm, x, y in (("post3", -12.2, 1.4), ("post4", -12.2, -2.6)): kit.panel(nm, "column", "woodPost", (x, y, (F + 3.35) / 2), 0, 0, (0.18, 3.35 - F, 0.18), 0).mesh((0, 0, 0), True).box((x - 0.09, y - 0.09, F), (x + 0.09, y + 0.09, 3.35), TIMBER, "z- z+")
for nm, a, c in (("r.void", (-12.26, -4.9), (-12.26, 6.16)), ("r.head", (-12.26, 6.16), (-11.12, 6.16)), ("r.stair", (-11.05, 5.04), (-5.1, 5.04)), ("r.hall0", (-0.65, -4.9), (-0.65, 0)), ("r.hall1", (-0.65, 0), (-0.65, 3.75))): b.rail(nm, a, c, U, 1, 1.0, OAKRAIL)
for i, x in enumerate((-9.6, -6.1, -2.6, 0.9, 4.0, 7.0)):  # trusses, open to the room
    m = kit.panel(f"truss{i}", "parapet", "woodPost", (x, 0, 6.9), 0, 0, (0.16, 0.7, 9.8), 1, supports=f"e.top.{min(i, 3)}").mesh((0, 0, 0), True); t = lambda y: roof(y) - 0.34; m.box((x - 0.08, -4.92, 6.5), (x + 0.08, 4.92, 6.72), TIMBER); m.box((x - 0.07, RY - 0.08, 6.72), (x + 0.07, RY + 0.08, t(RY)), TIMBER, "z-")
    for y in (-4.9, 4.9): m.beam((x, y, t(y)), (x, RY, t(RY)), 0.14, 0.2, TIMBER); m.beam((x, RY + 0.35 * (y - RY) * 0.2, 6.75), (x, RY + (y - RY) * 0.48, t(RY + (y - RY) * 0.48)), 0.1, 0.12, TIMBER)
    m.box((x - 0.09, RY - 0.2, 6.44), (x + 0.09, RY + 0.2, 6.78), IRON)


# ---- The roof: pale metal with standing seams, a cross gable over the porch, three dormers.
def sheet(p, cell):
    o = p.frame[0]; m = p.mesh(o); us, vs = [q[0] for q in cell], [q[1] for q in cell]; a, c, e, g = min(us), max(us), min(vs), max(vs); n = max(1, round((c - a) / 0.46))
    if len(cell) == 4: [m.box((a + (c - a) * i / n - 0.012, e, 0), (a + (c - a) * i / n + 0.012, g, 0.035), SEAM, "z-") for i in range(n)]
def slab(name, x0, x1, y0, y1, edges=""):
    """A piece of the main roof between two lines along x; `edges` names the sides that show: s, n or e (the eave)."""
    made = kit.slope(name, [(x0, y0, roof(y0)), (x1, y0, roof(y0)), (x1, y1, roof(y1)), (x0, y1, roof(y1))], "trussMetal", 1, SEAM, step=(3.7, 3.9), thickness=0.18, back=BOARDS, each=sheet); x_lo, y_far = min(x0, x1), max(abs(y0 - RY), abs(y1 - RY))
    for p in made:
        o, ux, uy, n = p.frame; m = p.mesh(o); us, vs = [q[0] for q in p.cell], [q[1] for q in p.cell]; at = lambda u, v: (o[0] + ux[0] * u + uy[0] * v, o[1] + ux[1] * u + uy[1] * v)
        for u, k in ((min(us), -1), (max(us), 1)):
            x = at(u, 0)[0]
            if ("s" in edges and abs(x - x0) < 0.02) or ("n" in edges and abs(x - x1) < 0.02): m.box((u - 0.03, min(vs), -0.3), (u + 0.03, max(vs), 0.05), WHITE_)
        v = max(vs)
        if "e" in edges and abs(abs(at(0, v)[1] - RY) - y_far) < 0.02: m.box((min(us), v - 0.02, -0.24), (max(us), v + 0.12, 0.0), WHITE_)
    return made
A, Z = X0 - 0.7, X1 + 0.65; PX0, PX1, PM = -5.65, 5.5, -0.07
slab("roof.w0", A, PX0, RY, 11.95, "se"); slab("roof.w1", PX0, PX1, RY, 11.95, "e"); slab("roof.w2", PX1, Z, RY, 11.95, "ne"); slab("roof.e", A, Z, RY, -12.6, "sne"); slab("roof.b", -8.95, -0.5, -12.6, -13.6, "sne")
for i in range(8): x0 = A + (Z - A) * i / 8; x1 = A + (Z - A) * (i + 1) / 8; m = kit.panel(f"ridge{i}", "rail", "metalSheet", ((x0 + x1) / 2, RY, RZ + 0.02), 0, 0, (x1 - x0, 0.1, 0.5), 1, supports=f"roof.e.0.{i}").mesh((0, 0, 0)); [m.quad((x0, RY, RZ + 0.07), (x1, RY, RZ + 0.07), (x1, RY + o * 0.24, RZ - 0.01), (x0, RY + o * 0.24, RZ - 0.01), WHITE_, (0, o * 0.3, 1)) for o in (1, -1)]
PE, PR = 3.8, 6.1
for nm, xe_ in (("porch.a", PX0), ("porch.b", PX1)): kit.slope(nm, [(PM, 7.5, PR), (PM, 14.3, PR), (xe_, 14.3, PE), (xe_, 11.0, PE)], "trussMetal", 1, SEAM, step=(3.5, 3.0), thickness=0.16, back=BOARDS, each=sheet)
PIERS = (-4.75, -1.95, 1.81, 4.61)
for i, x in enumerate(PIERS): m = kit.panel(f"pier{i}", "column", "brick", (x, 13.25, 1.25), 0, 0, (0.52, 4.5, 0.52), 0).mesh((0, 0, 0)); m.box((x - 0.26, 12.99, -0.6), (x + 0.26, 13.51, 3.5), BRICK, "z-"); m.box((x - 0.31, 12.94, 3.38), (x + 0.31, 13.56, 3.5), BAND); m.box((x - 0.31, 12.94, -0.6), (x + 0.31, 13.56, F + 0.35), BAND, "z-")
m = kit.panel("porch.beam", "wall", "woodPost", (PM, 13.25, 3.64), 0, 0, (10.6, 0.28, 0.24), 0).mesh((0, 0, 0)); m.box((PX0 + 0.25, 13.13, 3.5), (PX1 - 0.25, 13.37, 3.78), TIMBER)
m = kit.panel("porch.truss", "parapet", "woodPost", (PM, 14.05, 4.9), 0, 0, (6.0, 2.0, 0.16), 1, supports="porch.beam").mesh((0, 0, 0)); fall = (PR - PE) / (PX1 - PM)
for o, xe_ in ((-1, PX0), (1, PX1)): m.beam((xe_, 14.22, PE - 0.1), (PM, 14.22, PR - 0.1), 0.06, 0.34, WHITE_); m.beam((xe_ - o * 0.5, 14.05, PE - 0.1 + 0.5 * fall), (PM, 14.05, PR - 0.32), 0.14, 0.2, TIMBER); m.beam((PM, 14.05, 4.2), (PM + o * 2.3, 14.05, PR - 0.38 - 2.3 * fall), 0.12, 0.14, TIMBER)
m.box((PM - 4.6, 13.97, 4.06), (PM + 4.6, 14.13, 4.28), TIMBER); m.box((PM - 0.09, 13.96, 4.28), (PM + 0.09, 14.14, PR - 0.35), TIMBER)
sign = kit.panel("sign", "rail", "woodPost", (PM, 14.18, 3.86), 0, 0, (5.2, 0.42, 0.06), 1, supports="porch.beam").mesh((0, 0, 0)); sign.box((PM - 2.6, 14.14, 3.64), (PM + 2.6, 14.2, 4.06), "paint#2f4a44@0.25"); sign.text("MCCARTY STUDENT CENTER", (PM, 14.2, 3.76), 0.24, "paint#e9e2cf@0.1", 0.012, right=(-1, 0, 0), fit=5.0); [sign.beam((PM + o * 2.2, 14.1, 3.7), (PM + o * 2.2, 13.3, 3.7), 0.05, 0.05, IRON) for o in (-1, 1)]
def dormer(name, x, side, face, high):
    """A small gable on the slope with louvres in its face."""
    y = lambda t: side * t; zf = roof(y(face)); zr = zf + high; back = face - 0.4
    while roof(y(back)) < zr: back -= 0.02
    ze = zr - 0.62; be = face
    while roof(y(be)) < ze: be -= 0.02
    m = kit.panel(name, "parapet", "metalSheet", (x, y((face + back) / 2), zf + high / 2), 0, 0, (2.2, high, face - back), 1, supports="roof.w0.1.1" if x < 0 and side > 0 else "roof.w2.1.0" if side > 0 else "roof.e.1.2").mesh((0, 0, 0)); w = 1.05
    m.face([(x - w, y(face), zf - 0.1), (x + w, y(face), zf - 0.1), (x + w, y(face), ze), (x, y(face), zr - 0.04), (x - w, y(face), ze)], WHITE_, (0, side, 0)); [m.beam((x - 0.6, y(face + 0.02), zf + 0.18 + i * 0.11), (x + 0.6, y(face + 0.02), zf + 0.18 + i * 0.11), 0.03, 0.08, "seamMetal#8d8f88@0.4") for i in range(max(2, int((ze - zf) / 0.11)))]
    for o in (-1, 1): m.face([(x + o * w, y(face), zf - 0.1), (x + o * w, y(face), ze), (x + o * w, y(be), ze)], WHITE_, (o, 0, 0)); [m.face([(x, y(face + 0.25), zr + d), (x + o * (w + 0.2), y(face + 0.25), ze - 0.12 + d), (x + o * (w + 0.2), y(be - 0.3), ze - 0.12 + d), (x, y(back - 0.1), zr + d)], SEAM, (o * 0.5 * k, 0, k)) for k, d in ((1, 0.05), (-1, 0.0))]; m.beam((x, y(face + 0.25), zr + 0.0), (x + o * (w + 0.2), y(face + 0.25), ze - 0.12), 0.05, 0.12, WHITE_)
dormer("dormer.w0", -9.4, 1, 9.3, 1.35); dormer("dormer.w1", 8.4, 1, 9.3, 1.35); dormer("dormer.e", -7.9, -1, 9.2, 1.2)

from rooms import outside, places, rooms  # noqa: E402
from hospital import hospital  # noqa: E402
rooms(h, F, G, U, C, roof); outside(h, site, F, G, dict(s=f_s, w=f_w, nw=f_nw, n=f_n, ne=f_ne, ne2=f_ne2, e=f_e, b=f_b, e2=f_e2)); hospital(h, site, F, G); places(kit, F, G, U)
def far(m):
    ring = [(X0, -11.85), (X0, 11.2), (X1, 11.0), (X1, -9.45), (XS, -11.9)]
    for p, q in zip(ring, ring[1:] + ring[:1]): m.quad((*p, -0.8), (*q, -0.8), (*q, 4.6), (*p, 4.6), BRICK, (p[1] - q[1], q[0] - p[0], 0))
    for x, o in ((X0, -1), (X1, 1)): m.face([(x, -11.9, 4.5), (x, 11.2, 4.5), (x, RY, RZ - 0.2)], BRICK, (o, 0, 0))
    m.quad((A, RY, RZ), (Z, RY, RZ), (Z, 11.95, roof(11.95)), (A, 11.95, roof(11.95)), SEAM, (0, 0, 1)); m.quad((A, RY, RZ), (Z, RY, RZ), (Z, -12.6, roof(-12.6)), (A, -12.6, roof(-12.6)), SEAM, (0, 0, 1)); [m.quad((PM, 7.5, PR), (PM, 14.3, PR), (e, 14.3, PE), (e, 11, PE), SEAM, (0, 0, 1)) for e in (PX0, PX1)]
kit.far.append(far); site.write(storeys=2, open=[[-1.2, 10.8, 0.2, 1.0, 11.4, 2.8], [X0 - 0.2, 8.4, 0.2, X0 + 0.5, 9.7, 2.6], [-13.1, -12.1, 0.2, -11.7, -11.4, 2.6], [11.7, -9.7, 1.4, 12.9, -9.0, 3.8]], clear=[[[-16.5, -14.5], [16, -14.5], [16, 15.5], [-16.5, 15.5]]]); kit.write()
