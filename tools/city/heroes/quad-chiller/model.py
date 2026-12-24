"""The Centennial Chiller: cold water for the halls round the Quad. python3 tools/city/heroes/quad-chiller/model.py

x points east, y north. A brick machine hall with louvred walls, a deck with two cooling towers behind louvres on top of it, a stair bay on the east
and a fenced yard on the north. Outline, height and the round fan are surveyed; the rest is made up. See NOTES.md.
"""
import math
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
sys.path[:0] = [str(HERE.parent / "quad-kit"), str(HERE.parent / "quad-boiler"), str(HERE)]
import plant as pl  # noqa: E402
from halls import Hall  # noqa: E402
from hillside import Site  # noqa: E402
from modern import BRONZE, flat, leaves  # noqa: E402
from plant import IRON, YELLOW  # noqa: E402
from shell import Front  # noqa: E402

PI = math.pi; F, L, C, D, T = -0.5, 1.1, 2.4, 4.9, 9.2  # machine floor and yard, south landing, catwalk, tower deck, top of the louvres
BUFF, BLOCK, DADO, BAND = "brickTan#b79a6d@0.4", "block#cdc9bb@0.4", "block#5f7370@0.4", "stucco#d2c8b0@0.4"
SLAT, SLAB, GRATE = "seamMetal#8d8672@0.35", "concreteWorn#8b877c@0.55", "corrugated#6c7070@0.45"
RAIL = {"top": YELLOW, "bars": YELLOW, "steel": True}
h = Hall(HERE); kit, b, s = h.kit, h.inside, h.street; site = Site(kit); b.looks.wall = BLOCK
W, E1, E, S1, S, NB, N = -5.28, 2.69, 5.188, -5.15, -3.457, 3.82, 4.46


def slats(m, x0, x1, z0, z1, y=0.0, pitch=0.17, deep=0.13, material=SLAT, both=True):
    """Sloping blades that let the air through; y is their middle, -y the weather side."""
    n = max(1, round((z1 - z0) / pitch)); g = (z1 - z0) / n
    for i in range(n):
        z = z0 + g * i; a, c = (y - deep / 2, z + 0.02), (y + deep / 2, z + g * 0.95); m.quad((x0, *a), (x1, *a), (x1, *c), (x0, *c), material, (0, -1, 0.8)); both and m.quad((x0, *a), (x1, *a), (x1, *c), (x0, *c), material, (0, 1, -0.8))


def louvre(front, p, arch, box, storey):
    """A louvred opening in the wall of the hall, with a wire screen behind it."""
    q = front.f.panel(f"{p.name}w", box[0], box[2], box[1], box[3], "metalSheet", 0.14, storey, kind="window", out=-0.14); m = front.f.mesh(q); x0, x1, z0, z1 = box[0], box[2], box[1], box[3]; n = max(1, round((x1 - x0) / 1.3))
    for v in (z0, z1 - 0.06): m.box((x0, -0.22, v), (x1, -0.05, v + 0.06), SLAT)
    for i in range(n + 1): u = x0 + (x1 - x0 - 0.06) * i / n; m.box((u, -0.22, z0), (u + 0.06, -0.05, z1), SLAT)
    k = max(1, round((z1 - z0 - 0.12) / 0.17)); g = (z1 - z0 - 0.12) / k
    for i in range(k):
        z = z0 + 0.06 + g * i; a, c = (-0.06, z + 0.02), (-0.2, z + g * 0.98); [m.quad((x0, *a), (x1, *a), (x1, *c), (x0, *c), SLAT, (0, o, 0.8 * o)) for o in (1, -1)]
    m.quad((x0, -0.215, z0), (x1, -0.215, z0), (x1, -0.215, z1), (x0, -0.215, z1), "paint#33383a@0.5", (0, 1, 0)); f_ = front.f.mesh(p, True); f_.quad((x0, -0.22, z0), (x1, -0.22, z0), (x1, -0.22, z1), (x0, -0.22, z1), "paint#565c5b@0.5", (0, -1, 0)); [f_.box((x0, -0.25, z0 + 0.06 + g * i), (x1, -0.22, z0 + 0.075 + g * i), "paint#7d8178@0.4", "x- x+") for i in range(k)]


def wall(name, a, c, tiers, storeys, cuts, holes, mitre): return Front(kit, name, a, c, tiers, storeys, cuts, thick=0.3, out=BUFF, into=BLOCK, dado=DADO, floors=(F, L), holes=holes, mitre=mitre)
def vent(at, sill, hh, w): return dict(at=at, w=w, sill=sill, h=hh, fill=louvre, ring=False, ledge=BAND)
def door(at, sill, w, hh, fill, **k): return dict(at=at, w=w, sill=sill, h=hh, door=True, fill=fill, lintel=BAND, ledge="concrete#8f8a7d@0.5", **k)


def roller(front, p, arch, box, storey):
    """The big door stands open: the curtain is rolled up behind the lintel and its last slats hang down."""
    m = front.f.mesh(p); x0, x1, z1 = box[0], box[2], box[3]; m.box((x0, -0.2, z1 - 0.42), (x1, -0.16, z1), "corrugated#8d948f@0.4", "z+"); m.box((x0, -0.23, z1 - 0.46), (x1, -0.13, z1 - 0.42), IRON); [m.box((u, -0.24, box[1]), (u + 0.09, -0.12, z1), IRON, "z-") for u in (x0, x1 - 0.09)]; front.f.mesh(p, True).tube((x0 - 0.1, -0.5, z1 + 0.2), (x1 + 0.1, -0.5, z1 + 0.2), 0.19, "corrugated#8d948f@0.4", 14)


low, bay = [-2.1, 4.6], [-2.1, 4.6, 7.5]
f_w = wall("w", (W, S), (W, N), low, [0], [0, 3.96, N - S], [vent(1.98, 0.7, 3.2, 2.7), vent(5.94, 0.7, 3.2, 2.7)], (1, 1))
f_n = wall("n", (W, N), (E1 - 0.044, N), low, [0], [0, 3.9, 7.926], [vent(1.95, 0.7, 3.2, 2.7), door(5.9, F, 2.8, 2.7, roller)], (1, 1))
f_n1 = wall("n1", (E1 - 0.044, N), (E1 - 0.044, NB), low, [0], [0, 0.64], [], (0, -1))
f_nb = wall("nb", (E1 - 0.044, NB), (E, NB), bay, [0, 1], [0, 1.5, 2.542], [door(0.78, F, 1.1, 2.25, leaves(1, "paint#4f6a72@0.4", BRONZE)), vent(0.78, 5.6, 1.3, 0.9)], (-1, 1))
f_e = wall("e", (E, NB), (E, S1), bay, [0, 1], [0, 3.0, 6.0, 8.97], [vent(1.5, 0.9, 1.6, 1.6), vent(4.5, 3.0, 1.4, 1.2), vent(1.5, 5.6, 1.3, 1.6), vent(4.5, 5.6, 1.3, 1.6)], (1, 1))
f_sb = wall("sb", (E, S1), (E1, S1), bay, [0, 1], [0, 2.498], [door(1.25, L, 1.1, 2.25, leaves(1, "paint#4f6a72@0.4", BRONZE)), vent(1.25, 5.6, 1.3, 1.2)], (1, 1))
f_wb = wall("wb", (E1, S1), (E1, S), bay, [0, 1], [0, 1.693], [], (1, -1))
f_s = wall("s", (E1, S), (W, S), low, [0], [0, 3.98, 7.97], [vent(1.99, 3.0, 1.2, 2.4), vent(5.97, 3.0, 1.2, 2.4)], (-1, 1))

# ---- Floors, the wall between hall and stair bay, stairs, catwalk, deck.
flat(b, "f.floor", [(W + 0.28, S + 0.28), (2.95, S + 0.28), (2.95, -3.52), (4.93, -3.52), (4.93, NB - 0.28), (E1 - 0.1, NB - 0.28), (E1 - 0.1, N - 0.28), (W + 0.28, N - 0.28)], F, 0, SLAB, None, kind="floor", build="slab", inside=True, thick=0.45, step=4.2)
for nm, x0, x1, y0, y1 in (("sill.n", -0.8, 2.05, N - 0.31, N), ("sill.nb", 2.85, 3.99, NB - 0.31, NB)): kit.slab(nm, x0, y0, x1, y1, F + 0.003, 0.4, "slab", 0, SLAB, None)
p = kit.slab("l.floor", E1 + 0.2, S1 + 0.02, 4.93, -3.5, L, 1.7, "slab", 0, SLAB, None); p.mesh((0, 0, 0), True).quad((E1, -3.5, F), (4.93, -3.5, F), (4.93, -3.5, L), (E1, -3.5, L), BLOCK, (0, 1, 0)); b.floors.append((E1, S1, 4.93, -3.5, L, p))
M = 2.65; D_ = lambda at, w=1.0, **k: {"at": at + 3.2, "wide": w, "high": 2.1, "leaf": None, **k}
b.partition("mid0", (M, -3.2), (M, 4.16), F, C - 0.12, 0, [D_(0.1, 1.3)], thick=0.25, build="block")
for nm, y0, y1, z0, z1 in (("mid1a", -3.2, -1.75, C - 0.12, 4.6), ("mid1b", -0.75, 4.16, C - 0.12, 4.6), ("mid1c", -1.75, -0.75, C + 2.1, 4.6)): b.partition(nm, (M, y0), (M, y1), z0, z1, 1, [], thick=0.25, build="block", supports="mid1a.0" if nm == "mid1c" else None)
for nm, y0, y1, z0, z1 in (("mid2a", -3.45, 2.55, D, 7.2), ("mid2b", 3.5, NB, D, 7.2), ("mid2c", 2.55, 3.5, D + 2.1, 7.2)): b.partition(nm, (M, y0), (M, y1), z0, z1, 2, [], thick=0.25, build="block", supports="mid2a.0" if nm == "mid2c" else None)
b.stairs("st.down", (3.38, -1.3, F), (3.38, -3.5, L), 1.0, 0, GRATE, build="steelDeck", open_sides=(-1,), rail=RAIL); b.stairs("st.up1", (4.42, -3.5, L), (4.42, -1.75, C), 1.0, 0, GRATE, build="steelDeck", open_sides=(1,), rail=RAIL, supports="l.floor"); b.stairs("st.up2", (4.42, -0.75, C), (4.42, 2.55, D), 1.0, 1, GRATE, build="steelDeck", open_sides=(1,), rail=RAIL, supports="ld.c")
def grid(name, x0, y0, x1, y1, z, storey, supports=None): p = kit.slab(name, x0, y0, x1, y1, z, 0.1, "steelDeck", storey, GRATE, "paint#5a5e5c@0.4", supports=supports); b.floors.append((x0, y0, x1, y1, z, p)); m = p.mesh((0, 0, 0), True); [m.box((min(p0[0], p1[0]) - 0.02, min(p0[1], p1[1]) - 0.02, z - 0.16), (max(p0[0], p1[0]) + 0.02, max(p0[1], p1[1]) + 0.02, z + 0.08), YELLOW) for p0, p1 in (((x0, y0), (x1, y0)), ((x0, y1), (x1, y1)))] if x1 - x0 > 2 else None; return p
for i, (x, y, z1) in enumerate(((1.66, -1.7, C), (1.66, 0.9, C), (1.66, 3.2, C), (-1.2, 3.2, C), (-3.92, 3.2, C), (3.9, -0.85, C), (4.85, -0.85, C))): kit.panel(f"post{i}", "column", "steelColumn", (x, y, (F + z1 - 0.1) / 2), 0, 0, (0.1, z1 - 0.1 - F, 0.1), 0).mesh((0, 0, 0), True).box((x - 0.05, y - 0.05, F), (x + 0.05, y + 0.05, z1 - 0.1), YELLOW, "z- z+")
grid("ld.c", 2.5, -1.75, 4.93, -0.75, C, 1, "post5"); grid("cat.e", 1.6, -1.8, 2.53, 3.15, C, 1, "post1"); grid("cat.n1", -1.2, 3.15, 2.53, N - 0.28, C, 1, "post2"); grid("cat.n2", W + 0.28, 3.15, -1.2, N - 0.28, C, 1, "post3"); grid("ld.d", 2.5, 2.55, 4.93, NB - 0.28, D, 2, "nb.0.1")
b.stairs("st.hall", (-4.52, -0.65, F), (-4.52, 3.15, C), 0.95, 0, GRATE, build="steelDeck", open_sides=(-1,), rail=RAIL)
for nm, a, c, z, st in (("r1", (1.63, -1.8), (1.63, 3.12), C, 1), ("r2", (1.63, -1.77), (2.5, -1.77), C, 1), ("r3", (-3.98, 3.18), (1.6, 3.18), C, 1), ("r4", (2.8, -0.78), (3.88, -0.78), C, 1), ("r5", (2.8, -1.72), (3.88, -1.72), C, 1), ("r6", (2.8, 2.58), (3.88, 2.58), D, 2)): b.rail(nm, a, c, z, st, 1.0, RAIL, supports={"r4": "ld.c", "r5": "ld.c", "r6": "ld.d"}.get(nm))
flat(b, "deck", [(W, S), (M, S), (M, N), (W, N)], D, 2, "membrane#8f8b80@0.55", "concrete#a8a294@0.35", kind="floor", build="slab", inside=False, step=3.9)
flat(b, "bay", [(M - 0.1, S1 - 0.12), (E + 0.12, S1 - 0.12), (E + 0.12, NB + 0.12), (M - 0.1, NB + 0.12)], 7.5, 2, "membrane#8f8b80@0.55", "concrete#a8a294@0.35", BAND, thick=0.3)
for f, k, z0, z1 in ((f_w, 0, 4.58, 4.92), (f_n, 0, 4.58, 4.92), (f_s, 0, 4.58, 4.92), (f_n1, 0, 4.58, 4.92)):  # the edge of the deck shows as a pale band
    for i, (a, c) in enumerate(zip(f.cuts, f.cuts[1:])): f.mesh(k, i).box((a - (0.06 if i == 0 else 0), -0.02, z0), (c + (0.06 if i == len(f.cuts) - 2 else 0), 0.06, z1), BAND)
for f in (f_w, f_n, f_e, f_sb, f_nb, f_s):  # base course
    for i, (a, c) in enumerate(zip(f.cuts, f.cuts[1:])):
        hole = f.panels[0, i].props.get("opening"); mid = (a + c) / 2; runs = [(a, c)] if not hole or hole[1] + f.panels[0, i].center[2] > 0.5 and f is not f_sb else [(a, mid + hole[0]), (mid + hole[2], c)]; top = 1.35 if f is f_sb else 0.1
        [f.mesh(0, i).box((u, 0, -2.1), (v, 0.05, top), "stucco#a79f8b@0.55", "y- z-") for u, v in runs if v - u > 0.02]

from works import army, deck, hall, places, yard  # noqa: E402
hall(h, b); deck(h, slats); yard(h, site, f_n, f_nb, f_sb, f_e); army(h, site); places(kit)
def far(m):
    for x0, y0, x1, y1, z in ((W, S, E1, N, T), (E1, S1, E, NB, 7.5)): m.box((x0, y0, -2), (x1, y1, 4.9 if z == T else z), BUFF, "z-"); z == T and m.box((x0 + 0.05, y0 + 0.05, 4.9), (x1, y1 - 0.05, z), SLAT, "z-")
# The first ring of `clear` keeps a view of 20 degrees to the big door free, out to the road, and a crown's width on both sides of it.
kit.far.append(far); site.write(storeys=3, open=[[-0.8, 4.0, -0.6, 2.1, 4.7, 2.3], [2.7, 3.4, -0.6, 4.1, 4.0, 1.9], [3.2, -5.3, 1.0, 4.6, -4.8, 3.5], [2.3, 2.4, 4.8, 2.8, 3.6, 7.1]], clear=[[[-7.4, 4.5], [8.6, 4.5], [14.8, 39.5], [-13.6, 39.5]], [[-7.5, -7], [7.5, -7], [7.5, 11.5], [-7.5, 11.5]]]); kit.write()
