"""Hill House, 1956: offices on the slope east of the Quad. python3 tools/city/heroes/quad-hill/model.py

x points east, y north. The west side is one or two storeys over the walk from the Quad; the slanted east wing has one more below, where the hill
falls away. Outline, eaves, ridge and roof colour are surveyed; everything else is made up. See NOTES.md.
"""
import json
import math
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
sys.path[:0] = [str(HERE.parent / "quad-kit"), str(HERE.parent / "quad-boiler"), str(HERE)]
import plant as pl  # noqa: E402
from halls import Hall  # noqa: E402
from heraldry import hang, sandbags, standard  # noqa: E402
from hillside import Site  # noqa: E402
from modern import BRONZE, bookcase, cabinet, copier, desk, flat, fridge, grow, kitchen, leaves, office_chair, plant_pot, ribbon, shut, sofa  # noqa: E402
from plant import BLACK, BRASS, GREEN, GREY, IRON, PAPER, RED, STEEL, WHITE, WOOD, YELLOW, put  # noqa: E402
from shell import Front, rnd  # noqa: E402
from shops import EMBER, embers, monitor, mug, papers, sword  # noqa: E402

PI = math.pi; B, M, A, R = -2.75, 0.6, 3.75, 7.0  # lower floor, main floor, upper floor and terrace, roof
BUFF, CREAM, BAND, POST = "brickTan#b79a6d@0.35", "plaster#d6cdb6@0.2", "limestone#d6cdb8@0.3", "paint#e3ddcc@0.3"
BAND = "stucco#d2c8b0@0.35"; SOFFIT, FASCIA, REDROOF = "lumber#b98f5c@0.25", "paint#e3ddcc@0.3", "gravelRoof#ad6c60@0.5"
OAK, LINO, SLATE = "planks#a5793f@0.2", "tileFloor#8b8f7e@0.35", "slate#5d6260@0.3"
h = Hall(HERE); kit, b, s = h.kit, h.inside, h.street; site = Site(kit); b.looks.wall = CREAM

# The slanted wing has its own axes: u from its inner side to the slope, v along it to the north.
P0, V = (3.909, -3.975), (-0.29815, 0.95452); UU = (V[1], -V[0])
w = lambda u, v: (P0[0] + UU[0] * u + V[0] * v, P0[1] + UU[1] * u + V[1] * v)
SE, NE, NW, N2, N1, C1, C2, SW = (14.623, -8.849), (8.142, 11.899), (0.899, 9.785), (0.898, 11.24), (-1.26, 11.24), (-1.26, -4.817), P0, (6.512, -11.668)
back = lambda a, c, n, sill, hh, wd, **k: [dict(at=math.dist(a, c) * (i + 0.5) / n, w=wd, sill=sill, h=hh, ledge=BAND, **k) for i in range(n)]
def door(at, sill, wide=1.8, high=2.2, fill=None, **k): return dict(at=at, w=wide, sill=sill, h=high, door=True, fill=fill or leaves(2, frame=BRONZE), lintel=BAND, **k)
RIB = ribbon(3)
def front(name, a, c, tiers, storeys, cuts, holes, **k): return Front(kit, name, a, c, tiers, storeys, cuts, thick=0.3, out=BUFF, into=CREAM, holes=holes, **{"mitre": (1, 1), **k})
def trim(f, z, tier=None):
    """What makes a row of windows a ribbon: stone above and below, bronze on the brick between."""
    for i, (a, c) in enumerate(zip(f.cuts, f.cuts[1:])):
        for k in range(len(f.panels)):
            p = f.panels.get((k, i))
            if p and abs(p.center[2] - p.props["size"][1] / 2 - z) < 0.02: m = f.f.mesh(p); e0, e1 = (0.07 if i == 0 and f.f.mitre0 == 1 else 0), (0.07 if i == len(f.cuts) - 2 and f.f.mitre1 == 1 else 0); [m.box((a - e0, 0, u), (c + e1, 0.07, v), BAND, "y-") for u, v in ((z + 0.84, z + 0.95), (z + 2.5, z + 2.6))]

def even(l, n): return [l * i / n for i in range(n + 1)]
def windows(l, n, z, skip=(), gap=0.36, **k): return [dict(at=l * (i + 0.5) / n, w=l / n - gap, sill=z + 0.95, h=1.55, fill=RIB, ledge_out=False, ledge=BAND, ring=False, **k) for i in range(n) if i not in skip]

# ---- West block: the hall and offices of two storeys, and the model room on the south of it.
WA, WB, WC = (-13.399, -10.82), (-13.399, -4.817), (-13.399, 11.24); top = R - 0.3
l1, l2 = 6.003, 16.057
f_w1 = front("w1", WA, WB, [-0.7, M, A - 0.3], [0, 0], even(l1, 2), windows(l1, 2, M), mitre=(1, 0))
f_w2 = front("w2", WB, WC, [-0.7, M, A - 0.3, top], [0, 0, 1], [0, 2.9, 6.1, 9.0, 11.35, 13.7, l2], [door(4.5, M, 2.0), *[dict(at=c, w=e, sill=M + 0.95, h=1.55, fill=RIB, ledge_out=False, ledge=BAND) for c, e in ((1.45, 2.5), (7.55, 2.5), (10.175, 2.0), (12.525, 2.0), (14.88, 2.0))], *[dict(at=c, w=e, sill=A + 0.95, h=1.55, fill=RIB, ledge_out=False, ledge=BAND) for c, e in ((1.45, 2.5), (4.5, 2.8), (7.55, 2.5), (10.175, 2.0), (12.525, 2.0), (14.88, 2.0))]], mitre=(0, 1))
f_s = front("s", (-1.26, -10.82), WA, [-0.9, M, A - 0.3], [0, 0], even(12.139, 4), windows(12.139, 4, M))
f_c0 = front("c0", C1, (-1.26, -10.82), [-0.9, M, A - 0.3], [0, 0], [0, 2.0, 4.0, 6.003], [door(1.0, M, 1.7), *[dict(at=c, w=1.64, sill=M + 0.95, h=1.55, fill=RIB, ledge_out=False, ledge=BAND) for c in (3.0, 5.0)]], mitre=(-1, 1))
f_n = front("n", WC, N1, [-3.4, M, A - 0.3, top], [0, 0, 1], even(12.139, 4), [*windows(12.139, 4, M), *windows(12.139, 4, A)], mitre=(1, 0))
f_up = front("up", N1, C1, [-3.4, M, A, top], [0, 0, 1], [0, 3.2, 6.4, 9.2, 12.0, l2], [dict(at=c, w=wd, sill=M, h=2.5, door=True, fill=None, ledge=OAK, lintel=None) for c, wd in ((4.8, 2.2), (10.6, 2.2), (13.4, 2.2))] + [door(7.8, A, 1.7), *[dict(at=c, w=e, sill=A + 0.95, h=1.55, fill=RIB, ledge_out=False, ledge=BAND) for c, e in ((1.6, 2.7), (4.8, 2.7), (10.6, 2.3), (14.0, 3.2))]], mitre=(0, 0))
f_us = front("us", C1, WB, [-0.9, M, A, top], [0, 0, 1], [0, 3.4, 6.8, 9.0, 12.139], [dict(at=c, w=1.9, sill=M, h=2.4, door=True, fill=None, ledge=OAK, lintel=None) for c in (1.7, 10.6)] + [dict(at=c, w=e, sill=A + 0.95, h=1.55, fill=RIB, ledge_out=False, ledge=BAND) for c, e in ((1.7, 3.0), (5.1, 3.0), (7.9, 1.8), (10.57, 2.7))], mitre=(0, 0))

# ---- The slanted wing and the link.
le, ls, li = math.dist(NE, SE), math.dist(SE, SW), math.dist(SW, C2)
f_e = front("e", NE, SE, [-3.4, M, A - 0.3], [0, 1], even(le, 7), [*windows(le, 7, M), *[dict(at=le * (i + 0.5) / 7, w=2.3, sill=B + 1.35, h=1.1, fill=ribbon(3, low=0), ledge_out=False, ledge=BAND) for i in (0, 2, 3)], door(le * 1.5 / 7, B, 1.7)])
f_se = front("se", SE, SW, [-3.4, M, A - 0.3], [0, 1], even(ls, 3), windows(ls, 3, M))
f_i = front("i", SW, C2, [-3.4, M, A - 0.3], [0, 1], even(li, 3), [*windows(li, 3, M, skip=(2,)), door(li * 2.5 / 3, M, 1.7)], mitre=(1, -1))
f_c = front("c", C2, C1, [-3.4, M, A - 0.3], [0, 0], even(math.dist(C2, C1), 2), windows(math.dist(C2, C1), 2, M), mitre=(-1, 0))
f_n2 = front("n2", N1, N2, [-3.4, M, A - 0.3], [0, 0], [0, 2.158], [dict(at=1.08, w=1.5, sill=M + 0.95, h=1.55, fill=RIB, ledge_out=False, ledge=BAND)], mitre=(0, 1))
f_n3 = front("n3", N2, NW, [-3.4, M, A - 0.3], [0, 0], [0, 1.455], [], mitre=(1, -1))
f_ne = front("ne", NW, NE, [-3.4, M, A - 0.3], [0, 1], [0, 2.6, 5.0, math.dist(NW, NE)], [*[dict(at=c, w=e, sill=M + 0.95, h=1.55, fill=RIB, ledge_out=False, ledge=BAND) for c, e in ((1.3, 2.2), (3.8, 2.0), (6.27, 2.1))], door(3.8, B, 1.8), dict(at=6.27, w=2.0, sill=B + 1.35, h=1.1, fill=ribbon(3), ledge_out=False, ledge=BAND)], mitre=(-1, 1))
Front(kit, "bw", (3.85, -4.0), (0.95, 4.95), [-3.4, M - 0.3], [0], thick=0.3, build="block", out="concreteWorn#8d877b@0.6", into="block#c9c3b2@0.35", pitch=3.2); Front(kit, "bw2", (0.95, 4.95), (0.95, 9.75), [-3.4, M - 0.3], [0], thick=0.3, build="block", out="concreteWorn#8d877b@0.6", into="block#c9c3b2@0.35", pitch=2.4)
for f in (f_w1, f_w2, f_s, f_c0, f_n, f_e, f_se, f_i, f_c, f_n2, f_n3, f_ne): trim(f, M)
for f in (f_w2, f_n, f_up, f_us):
    for (k, i), p in f.panels.items():
        lo, hi = p.center[2] - p.props["size"][1] / 2, p.center[2] + p.props["size"][1] / 2
        if hi > 6: m = f.f.mesh(p); a, c = f.cuts[i], f.cuts[i + 1]; hole = p.props.get("opening"); [m.box((a, 0, u), (c, 0.07, v), BAND, "y-") for u, v in ((A + 0.84, A + 0.95), (A + 2.5, A + 2.6)) if not (f is f_up and i == 2 and u < A + 1)]

# ---- Floors and roofs.
b.tiled("m.floor", [(-13.1, -10.52, -1.26, -4.8), (-13.1, -4.8, -1.26, 10.94)], M, 0.5, "slab", 0, LINO)
STAIR_A, STAIR_B = (-9.0, -4.5, -4.45, -3.22), (1.28, 4.5, 2.62, 9.2)
flat(b, "a.floor", [(-13.1, -4.52), (-1.56, -4.52), (-1.56, 10.94), (-13.1, 10.94)], A, 1, "carpet#6b6a58@0.35", CREAM, kind="floor", holes=[STAIR_A], build="slab", inside=True, step=3.9)
flat(b, "l.floor", [C1, C2, w(0.35, -0.2), w(0.35, -7.75), w(8.35, -7.55), (8.06, 11.57), NW, (0.75, 9.9), (0.75, 10.94), (-1.26, 10.94)], M, 1, OAK, "block#c9c3b2@0.35", kind="floor", holes=[STAIR_B], build="slab", inside=True, step=3.9)
LOWER = [(3.75, -4.05), w(0.35, -0.2), w(0.35, -2.55), w(1.45, -2.55), w(1.45, -5.75), w(8.35, -5.75), (8.06, 11.57), (0.8, 9.6), (0.8, 4.9)]  # the hill keeps the south end
flat(b, "b.floor", LOWER, B, 0, "concreteWorn#8d8779@0.45", None, kind="floor", build="slab", inside=True, thick=0.4)
flat(b, "roof.s", grow([WA, (-1.26, -10.82), C1, WB], [1.0, 1.0, 0, 1.0]), A, 1, REDROOF, SOFFIT, FASCIA)
flat(b, "roof.t", grow([C1, C2, SW, SE, NE, NW, N2, N1], [0.8, 0.8, 0.9, 1.1, 0.9, 0.5, 0.9, 0]), A - 0.03, 2, lambda x, y: "concrete#a89f8d@0.45", SOFFIT, FASCIA)
flat(b, "roof.r", grow([(-13.4, -4.817), (-1.26, -4.817), (-1.26, 11.24), (-13.4, 11.24)], 1.25), R, 2, REDROOF, SOFFIT, FASCIA)
for i, (x, y) in enumerate(((3.35, -3.4), (3.0, 0.6), (3.0, 4.2), (3.3, 7.4))):
    for tag, z0, z1, st in (("m", M, A - 0.36, 1), ("b", B, M - 0.3, 0)):
        if tag == "b" and i == 0: continue
        kit.panel(f"post.{tag}{i}", "column", "steelColumn", (x, y, (z0 + z1) / 2), 0, 0, (0.13, z1 - z0, 0.13), st).mesh((0, 0, 0), True).tube((x, y, z0), (x, y, z1), 0.065, POST, 12, caps=False)
STEELRAIL = {"top": WOOD, "bars": IRON, "steel": True}
b.stairs("stair.a", (-9.05, -3.88, M), (-4.45, -3.88, A), 1.2, 0, OAK, "planks#8a6334@0.2", open_sides=(1,), rail=STEELRAIL); b.stairs("stair.b", (1.95, 9.15, B), (1.95, 4.52, M), 1.2, 0, "concrete#9a9488@0.4", steps=19, build="slab", open_sides=(-1,), rail=STEELRAIL)
b.rail("a.rail1", (-9.0, -3.16), (-4.45, -3.16), A, 1, 1.0, STEELRAIL); b.rail("a.rail2", (-9.06, -4.5), (-9.06, -3.16), A, 1, 1.0, STEELRAIL)
for i, (p, q) in enumerate((((1.22, 4.5), (1.22, 9.2)), ((2.68, 4.5), (2.68, 9.2)), ((1.22, 9.26), (2.68, 9.26)))): b.rail(f"b.rail{i}", p, q, M, 1, 1.0, STEELRAIL)

# The chimney of the 1956 fireplace goes up through both floors.
CH = (-9.7, -7.7, 2.9, 3.85)
for k, (z0, z1) in enumerate(((M, A - 0.3), (A, R - 0.3), (R, 8.05))):
    x0, x1, y0, y1 = CH; p = kit.panel(f"chimney.{k}", "column", "brick", ((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2), 0, 0, (x1 - x0, z1 - z0, y1 - y0), k, **({"supports": f"chimney.{k - 1}"} if k else {})); m = p.mesh((0, 0, 0), k < 2); RB = "brickRed#8d5a43@0.35"
    if k: m.box((x0, y0, z0 if k == 1 else z0 - 0.3), (x1, y1, z1), RB, "z-"); k == 2 and [m.box((x0 - 0.06, y0 - 0.06, z1), (x1 + 0.06, y1 + 0.06, z1 + 0.09), BAND), m.lathe([(0.17, 0), (0.15, 0.3), (0.13, 0.3), (0.13, 0.05)], ((x0 + x1) / 2, (y0 + y1) / 2, z1 + 0.09), "clayTile#a9563b@0.45", 12)]; continue
    c = (x0 + x1) / 2; m.box((x0, y0, z0), (c - 0.55, y1, z1), RB, "z-"); m.box((c + 0.55, y0, z0), (x1, y1, z1), RB, "z-"); m.box((c - 0.55, y0, z0 + 1.1), (c + 0.55, y1, z1), RB); m.box((c - 0.55, y1 - 0.3, z0), (c + 0.55, y1, z0 + 1.1), "brickOld#2c2522@0.9"); m.box((c - 0.55, y0 + 0.02, z0), (c + 0.55, y1 - 0.3, z0 + 0.12), "brickOld#4b3730@0.8")
    m.box((x0 - 0.1, y0 - 0.12, z0 + 1.25), (x1 + 0.1, y0, z0 + 1.35), BAND, "y+"); m.box((x0 - 0.1, y0 - 0.5, z0), (x1 + 0.1, y0, z0 + 0.05), SLATE, "z- y+"); [m.tube((c - 0.35 + i * 0.05, y0 + 0.25 + 0.12 * (i % 2), z0 + 0.2 + 0.09 * (i // 2)), (c + 0.32 - i * 0.04, y0 + 0.3 + 0.1 * (i % 2), z0 + 0.2 + 0.09 * (i // 2)), 0.05, "planks#5e452f@0.7", 8) for i in range(5)]
    m.lathe([(0.09, 0), (0.12, 0.1), (0.07, 0.26), (0.05, 0.3), (0.045, 0.3), (0, 0.2)], (x0 + 0.35, y0 - 0.06, z0 + 1.35), GREEN, 12); m.box((c - 0.18, y0 - 0.05, z0 + 1.35), (c + 0.18, y0 - 0.03, z0 + 1.6), WOOD)

from rooms import army, outside, places, rooms  # noqa: E402
F = dict(w1=f_w1, w2=f_w2, s=f_s, c0=f_c0, n=f_n, up=f_up, us=f_us, e=f_e, se=f_se, i=f_i, c=f_c, n2=f_n2, ne=f_ne)
rooms(h, w, SOFFIT, STEELRAIL); outside(h, site, F, w, LOWER, POST, SOFFIT, FASCIA, STEELRAIL); army(h, site, F, w); places(kit, w)
def far(m):
    for ring, z0, z1 in (([WA, (-1.26, -10.82), C1, WB], -0.9, A), ([(-13.4, -4.817), (-1.26, -4.817), (-1.26, 11.24), (-13.4, 11.24)], -3.4, R), ([C1, C2, SW, SE, NE, NW, N1], -3.4, A)):
        for p, q in zip(ring, ring[1:] + ring[:1]): m.quad((*p, z0), (*q, z0), (*q, z1), (*p, z1), BUFF, (q[1] - p[1], p[0] - q[0], 0))
    for name in ("roof.s", "roof.t", "roof.r"):
        for p in kit.panels:
            if p.name.startswith(name + "."): x, y, z = p.center; a, c = p.props["size"][0] / 2, p.props["size"][1] / 2; m.face([(x - a, y - c, z + 0.15), (x + a, y - c, z + 0.15), (x + a, y + c, z + 0.15), (x - a, y + c, z + 0.15)], REDROOF, (0, 0, 1)) if not p.props.get("outline") else None
kit.far.append(far); site.write(storeys=3, open=[[-13.7, -1.4, 0.5, -13.0, 0.8, 2.9], [-1.6, -6.8, 0.5, -1.2, -4.9, 2.9], [3.2, -6.4, 0.5, 5.2, -4.4, 2.9], [3.2, 10.2, -2.8, 6.0, 11.8, -0.4], [8.7, 6.2, -2.8, 10.6, 8.6, -0.4], [-1.5, 2.5, 3.7, -1.1, 4.4, 6.0]], clear=[[[-20, -6], [-13, -6], [-13, 13], [-20, 13]], [[-16, -13.5], [16.5, -13.5], [16.5, -4], [-16, -4]], [[-13, 11], [11, 11], [11, 15], [-13, 15]], [[8, -9], [18, -9], [12, 13], [8, 13]]]); kit.write()
