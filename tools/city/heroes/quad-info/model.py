"""The information booth at the edge of the car park. python3 tools/city/heroes/quad-info/model.py

Two metres and a half by three and a half: brick to the counter, glass above it, a tile hat with a big "i" on top. x points away from the drive to the
trees, so the hatch looks along -x; y runs along the drive. Outline and height are surveyed, the rest is made up. See NOTES.md.
"""
import math
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
sys.path[:0] = [str(HERE.parent / "quad-kit"), str(HERE.parent / "quad-boiler"), str(HERE)]
from halls import Hall, tiled  # noqa: E402
from hillside import Site  # noqa: E402
from modern import PANE, leaves, ribbon  # noqa: E402
from plant import BLACK, IRON, STEEL, WOOD  # noqa: E402
from shell import Front  # noqa: E402

PI = math.pi; F, TOP = 0.17, 3.05; X, Y0, Y1 = 1.32, -1.7, 1.69
BUFF, CREAM, STONE, FRAME = "brickTan#b79a6d@0.35", "plaster#d6cdb6@0.2", "stucco#d2c8b0@0.35", "paint#6a2329@0.3"
PAVE, KERB = "concrete#a79f90@0.5", "concrete#8f8878@0.5"
h = Hall(HERE); kit, b, s = h.kit, h.inside, h.street; site = Site(kit); b.looks.wall = CREAM; g = site.natural


def hatch(front, p, arch, box, storey):
    """Two panes are pushed to the sides; the metre between them is open."""
    x0, z0, x1, z1 = box; w = (x1 - x0) / 3; m = front.f.mesh(p)
    for i, (a, c) in enumerate(((x0, x0 + w), (x1 - w, x1))):
        q = front.f.panel(f"{p.name}w{i}", a, c, z0, z1, "glass", 0.06, storey, kind="window", out=-0.08); e = front.f.mesh(q); e.box((a, -0.115, z0), (c, -0.105, z1), PANE, "x- x+ z- z+")
        for u, v, k, l in ((a, a + 0.05, z0, z1), (c - 0.05, c, z0, z1), (a, c, z0, z0 + 0.05), (a, c, z1 - 0.05, z1)): e.box((u, -0.14, k), (v, -0.08, l), FRAME)
    m.box((x0 + w, -0.14, z1 - 0.05), (x1 - w, -0.08, z1), FRAME); m.box((x0, -0.17, z0), (x1, -0.05, z0 + 0.025), STEEL, "z-"); m.box((x0 + w - 0.15, 0, z0 - 0.06), (x1 - w + 0.15, 0.24, z0), "planks#a5793f@0.35", "y-"); [m.beam((u, 0.02, z0 - 0.28), (u, 0.2, z0 - 0.06), 0.03, 0.03, IRON) for u in (x0 + w, x1 - w)]


def wall(name, a, c, cuts, holes): return Front(kit, name, a, c, [-0.75, TOP], [0], cuts, thick=0.2, out=BUFF, into=CREAM, holes=holes, mitre=(1, 1))
def win(at, w): return dict(at=at, w=w, sill=1.1, h=1.45, fill=ribbon(1, 1, FRAME, deep=0.12, blinds=False), ledge=STONE)
def door(at): return dict(at=at, w=0.95, sill=F, h=2.2, door=True, fill=leaves(1, None, FRAME, deep=0.1), ledge=KERB)
f_d = wall("drive", (-X, Y0), (-X, Y1), [0, Y1 - Y0], [dict(at=1.695, w=2.86, sill=1.1, h=1.45, fill=hatch, ledge=STONE, ledge_out=False)])
f_b = wall("back", (X, Y1), (X, Y0), [0, 1.62, Y1 - Y0], [win(0.89, 1.3)])
f_n = wall("north", (-X, Y1), (X, Y1), [0, 1.36, 2 * X], [win(0.74, 0.96), door(1.93)])
f_s = wall("south", (X, Y0), (-X, Y0), [0, 1.28, 2 * X], [door(0.71), win(1.9, 0.96)])
for f in (f_d, f_b, f_n, f_s):
    for i, (a, c) in enumerate(zip(f.cuts, f.cuts[1:])):
        m = f.mesh(0, i); hole = f.panels[0, i].props.get("opening"); e0, e1 = 0.05 * (i == 0), 0.05 * (i == len(f.cuts) - 2); gate = hole and f.panels[0, i].center[2] + hole[1] < 0.5; mid = (a + c) / 2
        for u, v in ([(a - e0, c + e1)] if not gate else [(a - e0, mid + hole[0]), (mid + hole[2], c + e1)]): m.box((u, 0, -0.75), (v, 0.05, 0.42), STONE, "y- z-")
        m.box((a - e0, 0, 2.62), (c + e1, 0.05, 2.78), STONE, "y-")
kit.slab("floor", -X + 0.18, Y0 + 0.18, X - 0.18, Y1 - 0.18, F, 0.4, "slab", 0, "tileFloor#8d8f82@0.35", None); b.floors.append((-X, Y0, X, Y1, F, kit.panels[-1]))
for nm, y0, y1 in (("sill.n", Y1 - 0.21, Y1), ("sill.s", Y0, Y0 + 0.21)): kit.slab(nm, 0.13, y0, 1.09, y1, F + 0.003, 0.3, "slab", 0, KERB, None)
kit.slab("ceiling", -X + 0.05, Y0 + 0.05, X - 0.05, Y1 - 0.05, 2.86, 0.08, "drywall", 0, "drywall#d8d2c2@0.2", "planks#c2a473@0.2", kind="roof", supports="drive.0.0")

# ---- The hat: four sheets of tile, rafters under the eaves, coloured lamps along the edge, and the sign on top.
ex, e0, e1, ze, zr = X + 0.75, Y0 - 0.75, Y1 + 0.75, 2.74, 4.25; r0, r1 = -0.4, 0.4
for nm, pts, carrier in (("roof.d", [(-ex, e0, ze), (-ex, e1, ze), (0, r1, zr), (0, r0, zr)], "drive.0.0"), ("roof.b", [(ex, e1, ze), (ex, e0, ze), (0, r0, zr), (0, r1, zr)], "back.0.0"), ("roof.n", [(-ex, e1, ze), (ex, e1, ze), (0, r1, zr)], "north.0.0"), ("roof.s", [(ex, e0, ze), (-ex, e0, ze), (0, r0, zr)], "south.0.0")):
    for p in tiled(kit, nm, pts, 0, step=(9, 9)): p.props["supports"] = carrier
    a, c = pts[0], pts[1]; m = kit.panel(f"eave{nm[4:]}", "rail", "woodPost", ((a[0] + c[0]) / 2, (a[1] + c[1]) / 2, ze - 0.09), 0, 0, (max(0.05, abs(c[0] - a[0])), 0.22, max(0.05, abs(c[1] - a[1]))), 0, supports=p.name).mesh((0, 0, 0)); l = math.dist(a, c); n = round(l / 0.55); mx, my = sum(q[0] for q in pts[2:]) / len(pts[2:]), sum(q[1] for q in pts[2:]) / len(pts[2:]); d = ((c[0] - a[0]) / l, (c[1] - a[1]) / l); o = (d[1], -d[0]); o = o if o[0] * a[0] + o[1] * a[1] > 0 else (-o[0], -o[1])
    m.beam((a[0], a[1], ze - 0.09), (c[0], c[1], ze - 0.09), 0.04, 0.2, FRAME); fall = (zr - ze) / (ex if o[0] else e1 - r1)
    for i in range(1, n): x, y = a[0] + (c[0] - a[0]) * i / n, a[1] + (c[1] - a[1]) * i / n; m.beam((x, y, ze - 0.24), (x - o[0] * 0.72, y - o[1] * 0.72, ze - 0.24 + fall * 0.72), 0.07, 0.1, WOOD) if min(i, n - i) * l / n > 0.72 else None
    k = round(l / 0.32)
    for i in range(k):
        t = (i + 0.5) / k; sag = 0.05 * math.sin(PI * (t * 5 % 1)); x, y, z = a[0] + (c[0] - a[0]) * t + o[0] * 0.05, a[1] + (c[1] - a[1]) * t + o[1] * 0.05, ze - 0.2 - sag; m.lathe([(0, -0.07), (0.022, -0.045), (0.024, -0.02), (0.012, 0.0), (0, 0.0)], (x, y, z), ("paint#ff5a3c@0!1.1", "paint#ffc23c@0!1.1", "paint#58c46a@0!0.9", "paint#4f8fe0@0!1.1")[i % 4], 6)
        t2 = (i + 1.5) / k; m.beam((x, y, z), (a[0] + (c[0] - a[0]) * t2 + o[0] * 0.05, a[1] + (c[1] - a[1]) * t2 + o[1] * 0.05, ze - 0.2 - 0.05 * math.sin(PI * (t2 * 5 % 1))), 0.007, 0.007, BLACK, caps=False) if i < k - 1 else None
hips = [(-ex, e0, r0), (ex, e0, r0), (ex, e1, r1), (-ex, e1, r1)]
p = kit.panel("sign", "rail", "metalSheet", (0, 0, zr + 0.6), 0, 0, (0.16, 1.5, 1.04), 0, supports="roof.d.0.0"); m = p.mesh((0, 0, 0)); zc = zr + 0.83
[m.tube((ax, ay, ze + 0.02), (0, top, zr + 0.03), 0.06, "clayTile#a4573a@0.45", 8) for ax, ay, top in hips]; m.tube((0, 0, zr - 0.15), (0, 0, zr + 0.4), 0.05, IRON, 10); m.tube((0, r0 - 0.05, zr + 0.03), (0, r1 + 0.05, zr + 0.03), 0.08, "clayTile#a4573a@0.45", 10); m.tube((-0.07, 0, zc), (0.07, 0, zc), 0.52, "paint#e8e2d0@0.15", 32); m.tube((-0.075, 0, zc), (0.075, 0, zc), 0.46, "paint#6a2329@0.15!0.12", 32)
for o in (-1, 1): m.box((o * 0.076 - 0.004, -0.075, zc - 0.28), (o * 0.076 + 0.004, 0.075, zc + 0.08), "paint#f3eee0@0!0.45"); m.box((o * 0.076 - 0.004, -0.12, zc - 0.28), (o * 0.076 + 0.004, 0.12, zc - 0.22), "paint#f3eee0@0!0.45"); m.box((o * 0.076 - 0.004, -0.12 if o > 0 else -0.075, zc + 0.03), (o * 0.076 + 0.004, 0.075 if o > 0 else 0.12, zc + 0.08), "paint#f3eee0@0!0.45"); m.tube((o * 0.072, 0, zc + 0.23), (o * 0.08, 0, zc + 0.23), 0.075, "paint#f3eee0@0!0.45", 16)

from things import army, inside, outside, places  # noqa: E402
inside(h, F); outside(h, site, F, PAVE, KERB, f_d, f_b); army(h, site, F); places(kit, F, g)
def far(m):
    m.box((-X, Y0, -0.6), (X, Y1, 1.1), BUFF, "z-"); m.box((-X + 0.1, Y0 + 0.1, 1.1), (X - 0.1, Y1 - 0.1, 2.75), "paint#4c5553@0.3", "z-")
    for q in ([(-ex, e0, ze), (-ex, e1, ze), (0, r1, zr), (0, r0, zr)], [(ex, e1, ze), (ex, e0, ze), (0, r0, zr), (0, r1, zr)], [(-ex, e1, ze), (ex, e1, ze), (0, r1, zr)], [(ex, e0, ze), (-ex, e0, ze), (0, r0, zr)]): m.face(q, "clayTile#b0623f@0.35", (0, 0, 1))
kit.far.append(far); site.write(storeys=1, open=[[0.0, 1.4, 0.1, 1.2, 1.9, 2.5], [0.0, -1.9, 0.1, 1.2, -1.4, 2.5], [-1.6, -0.7, 1.0, -1.1, 0.7, 2.6]], clear=[[[-2.6, -3.4], [2.9, -3.4], [2.9, 3.4], [-2.6, 3.4]]]); kit.write()
