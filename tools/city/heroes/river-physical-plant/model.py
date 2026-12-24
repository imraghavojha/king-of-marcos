"""The physical plant: workshops, stores and offices in a yard between Sessom Drive and the hill. python3 tools/city/heroes/river-physical-plant/model.py

x points along the long sheds, y up the hill. Heights are above the origin, -20.49 m in the world. Ten houses:
garage (vehicle bays), stores (warehouse against the hill), shops (carpenters and fitters under a saw-tooth roof), grounds (mowers),
office (red roofs), storage (salt, sand, mulch), carts (long open shed), fuel (island on a terrace), gate. NOTES.md says what is known."""
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE.parent / "river-kit"))
from yard import *  # noqa: E402,F403

h = begin(HERE, Looks("paint#cfcdbf@0.18", None, None, "paint#3a3634@0.2", OAK, "paint#38413d@0.2")); kit, b, s = h.kit, h.inside, h.street
P = rooms(h); land = terrain(HERE); gr = lambda x, y, up=0.01: (x, y, land(x, y) + up)
N, S_, E_, W_ = Frame(), Frame(0, 0, math.pi), Frame(0, 0, -math.pi / 2), Frame(0, 0, math.pi / 2)  # they look to -y, +y, -x, +x
sgn = lambda F, x, y: (x * F.c + y * F.s, -x * F.s + y * F.c)
G, FC, FD, GR, AF, AL, CS, FU, AN, GT = 0.1, -2.85, -2.25, -1.75, -3.1, -6.6, 3.5, 3.9, -1.65, -1.6  # floors: garage and stores, carpenters, fitters, grounds, office, office below, storage, fuel, carts, gate
CONC, FOOT, OLDC, PLAST = "concrete#b0a899@0.45", "concrete#9c9486@0.5", "concreteWorn#a39b8b@0.55", "paint#cfcdbf@0.18"
STEELD = dict(frame=CHAR, solid="paint#5a1f22@0.3"); BL = "block#bdb8a8@0.35"
near_ = lambda W, edge, u, e: W.at(edge, u, e)[1].name
cols_ = lambda *names: [q for q in kit.panels if q.kind == "column" and q.name.startswith(names)]
walls_ = lambda *names: [q for q in kit.panels if q.kind == "wall" and q.name.startswith(names) and q.props["size"][1] > 1]
hi = lambda at, w=3.4, z=4.75: win(at, w, 0.95, z, 3, 1, frame=CHAR, deep=0.1)


def roller(at, z, w=3.8, high=4.0, shut=False, colour="paint#8d9490@0.35", **k): return (rolled if shut else roll)(at, z, w, high, solid=colour, **k)


# ==== Garage: five bays to the yard, a drive-through to the north, a gallery of spare parts.
GX0, GX1, GY0, GY1, GROOF, GTOP, M = -15.5, 15.42, -10.89, 11.03, 6.1, 6.55, 3.4
gn, ge, gs, gw = (lambda x: x - GX0), (lambda y: GY1 - y), (lambda x: GX1 - x), (lambda y: y - GY0)
PALE, MRED = "corrugated#c4c2b6@0.4", "corrugated#6d2c2c@0.35"
BAYS = (-12.2, -7.0, -1.8, 3.4, 8.6)
GA = Walls(h, "ga", [("north", (GX0, GY1)), ("east", (GX1, GY1)), ("south", (GX1, GY0)), ("west", (GX0, GY0))], {
    "south": [*[roller(gs(x), G, shut=x == 3.4) for x in BAYS], *[hi(gs(x)) for x in BAYS], way(gs(12.9), G, 1.15, 2.3, **STEELD)],
    "north": [roller(gn(-9.0), G, 4.0, 3.0), roller(gn(3.0), G, 4.0, 3.0, shut=True), way(gn(10.0), G, 1.2, 2.3, **STEELD), *[hi(gn(x)) for x in (-12, -5, 2, 9)]],
    "west": [way(gw(-6.4), G, 1.2, 2.3, **STEELD), win(gw(8.2), 3.4, 1.3, 1.1, 3, 1, frame=CHAR), hi(gw(-5)), hi(gw(1)), hi(gw(7))],
    "east": {"open": [way(ge(-0.1), G, 1.7, 2.35, **STEELD), way(ge(-7.6), G, 1.15, 2.3, **STEELD), hi(ge(-4.8), 3.0)]}},
    [(-2.4, 4.4, 0), (4.4, GTOP, 1)], [(-2.4, 1.1, CONC, 0.05), (1.1, 5.9, PALE, 0.0), (5.9, GTOP, MRED, 0.05)], [(G, 1.6, "paint#7b8484@0.3"), (1.6, GROOF, PLAST), (GROOF, GTOP, CHAR)], 0.28, "metalSheet", "paint#6d2c2c@0.3", 3.9)
plate(h, "ga.f", [(GX0, GY0, GX1, GY1)], G, 0.35, "slab", 0, OLDC, None, step=5.6)
plate(h, "ga.m", [(-15.2, 5.6, 15.1, 10.75)], M, 0.2, "steelDeck", 1, "planks#8a7250@0.45", "corrugated#8d9088@0.3", step=5.2)
for i, x in enumerate((-14.9, -11.5, -6.5, -0.6, 5.8, 14.9)): post(h, f"ga.p{i}", x, 5.7, G, M - 0.2, 0, 0.1, "paint#5f6d72@0.35"); post(h, f"ga.q{i}", x, 5.7, M, GROOF - 0.7, 1, 0.1, "paint#5f6d72@0.35")
rest(pieces(h, "ga.m."), lambda p: nearest(cols_("ga.p"), p, 2) + nearest(walls_("ga.north.0", "ga.east.0", "ga.west.0"), p, 1), 0.5)
flat_roof(h, "ga.r", [(GX0, GY0, GX1, GY1)], GROOF, 2, "membrane#c6c8c7@0.35", "corrugated#a9aca6@0.3", step=5.6)
rest(pieces(h, "ga.r."), lambda p: nearest(cols_("ga.q"), p, 2) + nearest(walls_("ga.north.1", "ga.south.1", "ga.east.1", "ga.west.1"), p, 2), 0.6)
for x in (-14.9, -11.5, -6.5, -0.6, 5.8, 14.9): [girder(b.above(x, (y0 + y1) / 2, 5), (x, y0, GROOF - 0.27), (x, y1, GROOF - 0.27), 0.5, "paint#5f6d72@0.35", 1.6) for y0, y1 in ((-10.6, 5.7), (5.7, 10.75))]

# ==== Stores: the long arm of the locksmith, the hall against the hill, a high nave of light in its middle.
AX, X0, X1, ROOF, TOP = 15.42, 40.3, 71.4, 5.0, 5.45
R_ST = [("north", (AX, GY1)), ("east", (X1, GY1)), ("ssouth", (X1, -45.86)), ("swest", (61.65, -45.86)), ("south", (61.65, -38.3)), ("wd", (X0, -38.3)), ("b2s", (X0, -32.4)), ("b2w", (37.0, -32.4)), ("b2n", (37.0, -19.8)), ("wc", (X0, -19.8)), ("b1s", (X0, -13.2)), ("b1w", (36.6, -13.2)), ("b1n", (36.6, -3.7)), ("wn", (X0, -3.7)), ("arm", (X0, -1.43)), ("end", (AX, -1.43))]
GREYB = "block#b9ae98@0.4"
ea, so, ar = (lambda y: GY1 - y), (lambda x: 61.65 - x), (lambda x: X0 - x)
ST = Walls(h, "st", R_ST, {
    "end": {"none": True}, "north": {"open": [], "tiers": [(-2.4, ROOF + 0.04, 0)], "cope": None},
    "east": [way(ea(-18.0), 1.62, 1.2, 2.3, **STEELD), way(ea(-30.6), G + 0.35, 1.2, 2.3, **STEELD), win(ea(-37.0), 2.6, 1.2, 1.6, 3, 1, frame=CHAR), roller(ea(-42.6), G, 3.0, 3.2, shut=True)],
    "ssouth": [win(4.9, 3.0, 1.2, 1.6, 3, 1, frame=CHAR)], "swest": [roller(3.6, G, 3.4, 3.2)],
    "south": [roller(so(x), G, 3.0, 3.1, shut=x == 56.0) for x in (45.2, 50.6, 56.0)] + [win(so(59.6), 2.4, 1.2, 1.6, 3, 1, frame=CHAR)],
    "b2w": [win(3.0, 2.0, 1.2, 1.7, 2, 1, frame=CHAR), louvres(6.6, 2.4, 1.2, 2.9), win(10.0, 2.0, 1.2, 1.7, 2, 1, frame=CHAR)], "wc": [way(3.2, G, 1.5, 2.35, **STEELD)],
    "b1w": [roller(4.6, G, 4.0, 3.3)], "arm": [win(ar(38), 2.6, 1.3, 1.1, 2, 1, frame=CHAR), way(ar(33.6), G, 1.2, 2.3, **STEELD), win(ar(29.4), 3.2, 1.3, 1.1, 3, 1, frame=CHAR), win(ar(24.6), 3.2, 1.3, 1.1, 3, 1, frame=CHAR), way(ar(20.0), G, 1.2, 2.3, **STEELD), win(ar(17.4), 1.8, 1.3, 1.1, 2, 1, frame=CHAR)]},
    [(-2.4, TOP, 0)], [(-2.4, 0.6, CONC, 0.06), (0.6, 4.7, GREYB, 0.0), (4.7, TOP, MRED, 0.05)], [(G, 1.4, "paint#8b8f86@0.3"), (1.4, ROOF, PLAST), (ROOF, TOP, CHAR)], 0.3, "tiltUp", "paint#6d2c2c@0.3", 3.9)
plate(h, "st.f", [(AX, -1.43, X0, GY1), (X0, -38.3, X1, GY1), (36.6, -13.2, X0, -3.7), (37.0, -32.4, X0, -19.8), (61.65, -45.86, X1, -38.3)], G, 0.35, "slab", 0, lambda x, y: "tileFloor#a59f8e@0.4" if x < X0 and y > -1.4 else OLDC, None, step=6.0)
NX0, NX1, NY0, NY1, NR, NT = 47.0, 65.0, -34.2, 6.4, 6.75, 7.05
CY = [NY1 - i * (NY1 - NY0) / 7 for i in range(8)]
nave = Walls(h, "nv", [("north", (NX0, NY1)), ("east", (NX1, NY1)), ("south", (NX1, NY0)), ("west", (NX0, NY0))], {k: [win((i + 0.5) * L_ / n, L_ / n - 0.5, 1.0, 5.42, 4, 1, frame=CHAR, deep=0.08) for i in range(n)] for k, L_, n in (("east", NY1 - NY0, 9), ("west", NY1 - NY0, 9), ("north", 18, 4), ("south", 18, 4))}, [(ROOF - 0.25, NT, 1)], [(ROOF - 0.25, NT, "corrugated#c1c4c4@0.35", 0.0)], [(ROOF - 0.25, NT, PLAST)], 0.16, "metalSheet", CHAR, 4.8)
for i, y in enumerate(CY):
    for t, x in (("w", NX0 + 0.1), ("e", NX1 - 0.1)): post(h, f"st.c{t}{i}", x, y, G, ROOF - 0.25, 0, 0.12, "paint#6b7a80@0.35")
flat_roof(h, "st.r", [(AX, -1.43, X0, GY1), (X0, -38.3, NX0, GY1), (NX1, -38.3, X1, GY1), (NX0, NY1, NX1, GY1), (NX0, -38.3, NX1, NY0), (36.6, -13.2, X0, -3.7), (37.0, -32.4, X0, -19.8), (61.65, -45.86, X1, -38.3)], ROOF, 1, "membrane#c1c4c4@0.35", "corrugated#a9aca6@0.3", step=6.0)
flat_roof(h, "nv.r", [(NX0, NY0, NX1, NY1)], NR, 2, "membrane#cfd0cc@0.3", "corrugated#a9aca6@0.3", step=6.0)
rest([p for p in kit.panels if p.name.startswith("nv.") and p.kind == "wall"], lambda p: nearest(cols_("st.c"), p, 3), 0.6)
rest(pieces(h, "nv.r."), lambda p: nearest([q for q in kit.panels if q.name.startswith("nv.") and q.kind == "wall"], p, 4), 0.5)
rest(pieces(h, "st.r.", X0 - 0.1, -39, 80, 12), lambda p: nearest(cols_("st.c"), p, 2) + nearest(walls_("st."), p, 2), 0.6)
for y in CY: girder(b.above(56, y, 6), (NX0, y, NR - 0.27), (NX1, y, NR - 0.27), 0.7, "paint#6b7a80@0.35", 1.8)

# ==== Shops: three teeth of a saw over two halls, glass to the north, slopes to the south.
SX0, SXM, SX1 = -5.05, 36.1, 69.4; EAVE, PEAK = 1.55, 3.3
def teeth(tag, x0, x1, y1, y0, floor, wall_w, wall_e, inner):
    """Roof, valley windows and posts of one hall. y1 is the front, y0 the back."""
    p_ = (y1 - y0) / 3; n = round((x1 - x0) / 6.9); xs = [x0 + (x1 - x0) * i / n for i in range(n + 1)]
    for k in range(1, 3):
        y = y1 - k * p_
        for i, x in enumerate(xs[1:-1]): post(h, f"{tag}.c{k}{i}", x, y, floor, EAVE - 0.25, 0, 0.13, "paint#5f6d72@0.35")
        f = Facade(kit, f"{tag}.v{k}", (x0, y), (x1, y)); w = Walls.__new__(Walls); w.h, w.name, w.faces = h, f"{tag}.v{k}", {"w": f}; f.ends = (0.0, 0.0)
        w.run(f, [win((a + c) / 2 - x0, c - a - 0.5, 1.15, EAVE + 0.3, 5, 1, frame="paint#3d4a44@0.3", deep=0.08) for a, c in zip(xs, xs[1:])], [(EAVE - 0.25, PEAK, 1)], [(EAVE - 0.25, PEAK, MRED, 0.0)], [(EAVE - 0.25, PEAK, PLAST)], 0.14, "metalSheet", None, 7.2, None, CHAR, True)
    for k in range(3):
        ya, yb = y1 - k * p_, y1 - (k + 1) * p_
        kit.slope(f"{tag}.r{k}", [(x0, ya, PEAK), (x1, ya, PEAK), (x1, yb, EAVE), (x0, yb, EAVE)], "steelDeck", 2, "corrugated#bbbebc@0.35", step=(5.2, 4.0), thickness=0.16, back="corrugated#a9aca6@0.3")
        if wall_w: gable(h, f"{tag}.gw{k}", (x0, yb), (x0, ya), EAVE, PEAK, 1, 0.26, PALE, inner, at=1.0, za=EAVE, zc=PEAK)
        if wall_e: gable(h, f"{tag}.ge{k}", (x1, ya), (x1, yb), EAVE, PEAK, 1, 0.26, PALE, inner, at=0.0, zc=EAVE)
        h.lids.append(([(x0, yb), (x1, yb), (x1, ya), (x0, ya)], EAVE + 0.8, "corrugated#bbbebc@0.35"))
    return xs, p_
sn, se_, ss = (lambda x: x - SX0), (lambda y: -64.4 - y), (lambda x: SXM - x)
front = lambda x, w=5.0: win(x, w, 0.9, 2.05, 5, 1, frame="paint#3d4a44@0.3", deep=0.1)
TW, TE = [(-5.4, 1.05, 0), (1.05, PEAK, 1)], [(-5.0, 1.05, 0), (1.05, PEAK, 1)]
SKW, SKI = lambda z: [(-5.4, z + 0.9, CONC, 0.05), (z + 0.9, 2.9, PALE, 0.0), (2.9, PEAK + 0.1, MRED, 0.05)], lambda z: [(z, z + 1.5, "paint#7f8a84@0.3"), (z + 1.5, PEAK, PLAST)]
low_ = lambda z: [(-5.4, z + 0.9, CONC, 0.05), (z + 0.9, EAVE, PALE, 0.0)]; T1 = [(-5.4, EAVE, 0)]
CA = Walls(h, "ca", [("north", (SX0, -61.3)), ("mid", (SXM, -61.3)), ("south", (SXM, -82.8)), ("west", (SX0, -82.8))], {
    "north": {"open": [roller(sn(x), FC, 3.6, 3.3, shut=x == 24.2) for x in (2.4, 13.4, 24.2)] + [way(sn(8.0), FC, 1.2, 2.3, **STEELD), way(sn(31.6), FC, 1.2, 2.3, **STEELD), win(sn(18.8), 3.0, 1.4, FC + 1.1, 3, 1, frame=CHAR), *[front(sn(x)) for x in (0.6, 7.6, 14.6, 21.6, 28.6)]], "tiers": TW, "skins": SKW(FC), "cope": "paint#6d2c2c@0.3"},
    "mid": {"none": True}, "south": {"open": [way(ss(4.0), FC, 1.3, 2.3, **STEELD), way(ss(29.0), FC, 1.3, 2.3, **STEELD), *[win(ss(x), 3.4, 1.2, FC + 1.5, 4, 1, frame=CHAR) for x in (-1.6, 10.4, 16.6, 22.8, 33.4)]], "tiers": T1, "skins": low_(FC)},
    "west": {"open": [way(1.2 + 14.0, FC, 1.3, 2.3, **STEELD), win(5.0, 3.0, 1.2, FC + 1.5, 3, 1, frame=CHAR)], "tiers": T1, "skins": low_(FC)}}, T1, low_(FC), SKI(FC), 0.26, "metalSheet", None, 3.9)
FI = Walls(h, "fi", [("north", (SXM, -64.4)), ("east", (SX1, -64.4)), ("south", (SX1, -85.74)), ("west", (SXM, -85.74))], {
    "north": {"open": [roller(x - SXM, FD, 3.6, 3.0, shut=x == 66.0) for x in (42.6, 54.6, 66.0)] + [way(48.8 - SXM, FD, 1.2, 2.3, **STEELD), way(60.6 - SXM, FD, 1.2, 2.3, **STEELD), *[front(x - SXM) for x in (39.6, 46.6, 53.6, 60.6, 66.6)]], "tiers": TE, "skins": SKW(FD), "cope": "paint#6d2c2c@0.3"},
    "east": {"open": [way(se_(-73.0), FD, 1.3, 2.3, **STEELD), win(se_(-80), 3.0, 1.2, FD + 1.4, 3, 1, frame=CHAR)]}, "south": {"open": [way(SX1 - 45.0, FD, 1.3, 2.3, **STEELD), *[win(SX1 - x, 3.4, 1.2, FD + 1.4, 4, 1, frame=CHAR) for x in (40, 51.4, 57.6, 63.8)]]},
    "west": {"none": True}}, [(-5.0, EAVE, 0)], low_(FD), SKI(FD), 0.26, "metalSheet", None, 3.9)
MIDW = iwall(h, "midw", (SXM, -82.9), (SXM, -64.1), [(FC, EAVE - 0.1, 0)], [way(4.3, FC, 1.5, 2.3, **STEELD), hole(13.7, 3.4, 3.0, FC)], [(FC, EAVE, BL)], [(FD, EAVE, BL)], 0.3, "block", base=None)
for nm, a, c, e in (("caend", (SXM, -61.3), (SXM, -64.4), (1, 0)), ("fiend", (SXM, -85.74), (SXM, -82.8), (-1, 0))):
    f = Facade(kit, f"{nm}", a, c); w = Walls.__new__(Walls); w.h, w.name, w.faces = h, nm, {"w": f}; f.ends = (0.0, 0.0); w.run(f, [], [(-5.0, PEAK if nm == "caend" else EAVE, 0)], [(-5.0, FC + 0.9, CONC, 0.05), (FC + 0.9, PEAK if nm == "caend" else EAVE, PALE, 0.0)], [(FC, PEAK, PLAST)], 0.26, "metalSheet", None, 3.9, None, CHAR, True)
plate(h, "ca.f", [(SX0, -82.8, SXM, -61.3)], FC, 0.35, "slab", 0, lambda x, y: "woodFloor#8a7250@0.45" if y < -75.6 and x < 20 else OLDC, None, step=6.0); plate(h, "fi.f", [(SXM + 0.15, -85.74, SX1, -64.4)], FD, 0.35, "slab", 0, OLDC, None, step=6.0)
CXS, _ = teeth("ca", SX0, SXM, -61.3, -82.8, FC, True, True, PLAST); FXS, _ = teeth("fi", SXM, SX1, -64.4, -85.74, FD, True, True, PLAST)
for t, W_n in (("ca", "ca.north.1"), ("fi", "fi.north.1")):
    rest([p for p in pieces(h, f"{t}.v") if p.kind == "wall"], lambda p: nearest(cols_(f"{t}.c"), p, 2) + nearest(walls_(f"{t}.north.0", f"{t}.south.0", "ca.west.0", "fi.east.0", "midw.0"), p, 1), 0.5)
    rest(pieces(h, f"{t}.r"), lambda p: nearest(cols_(f"{t}.c"), p, 2) + nearest([q for q in kit.panels if q.kind == "wall" and q.name.startswith((f"{t}.v", W_n, f"{t}.south.0"))], p, 2), 0.6)
# The low room at the west end: tea kitchen and foreman.
TR = Walls(h, "tr", [("north", (-17.17, -61.6)), ("east", (SX0, -61.6)), ("south", (SX0, -72.72)), ("west", (-17.17, -72.72))], {
    "north": [win(3.0, 2.2, 1.3, FC + 1.0, 2, 1, frame=CHAR), way(6.0, FC, 1.2, 2.3, **STEELD), win(9.2, 2.6, 1.3, FC + 1.0, 3, 1, frame=CHAR)], "east": {"none": True}, "south": [win(3.4, 2.4, 1.3, FC + 1.0, 2, 1, frame=CHAR), win(9.0, 2.4, 1.3, FC + 1.0, 2, 1, frame=CHAR)], "west": [way(5.6, FC, 1.2, 2.3, **STEELD)]},
    [(-5.4, 0.55, 0)], [(-5.4, FC + 0.9, CONC, 0.05), (FC + 0.9, 0.3, GREYB, 0.0), (0.3, 0.55, MRED, 0.05)], [(FC, 0.3, PLAST), (0.3, 0.55, CHAR)], 0.26, "block", "paint#6d2c2c@0.3", 3.9)
plate(h, "tr.f", [(-17.17, -72.72, SX0, -61.6)], FC, 0.35, "slab", 0, "tileFloor#b3a78f@0.3", None, step=6.0); flat_roof(h, "tr.r", [(-17.17, -72.72, SX0, -61.6)], 0.3, 1, "membrane#bbbebc@0.4", "corrugated#a9aca6@0.3", step=5.6)

# ==== Grounds: a gabled barn for mowers and seed.
HX0, HX1, HY0, HY1, HE, HR = -57.8, -36.4, -50.17, -19.83, 2.15, 3.85; HM = -35.0
BARN, BRED = "corrugated#a9ada3@0.4", "corrugated#4f5f52@0.35"
gna, gea, gso, gwe = (lambda x: x - HX0), (lambda y: HY1 - y), (lambda x: HX1 - x), (lambda y: y - HY0)
BA = Walls(h, "ba", [("north", (HX0, HY1)), ("east", (HX1, HY1)), ("south", (HX1, HY0)), ("west", (HX0, HY0))], {
    "north": [way(gna(-46.0), GR, 1.3, 2.3, **STEELD), win(gna(-52), 3.0, 1.2, GR + 1.4, 3, 1, frame=CHAR), win(gna(-40.6), 3.0, 1.2, GR + 1.4, 3, 1, frame=CHAR)], "east": [roller(gea(-24.4), GR, 3.8, 3.4), roller(gea(-31.4), GR, 3.8, 3.4), way(gea(-36.6), GR, 1.2, 2.3, **STEELD), roller(gea(-43.4), GR, 3.8, 3.4)],
    "south": [win(gso(-41), 3.0, 1.2, GR + 1.4, 3, 1, frame=CHAR), way(gso(-46.4), GR, 1.3, 2.3, **STEELD), win(gso(-52), 3.0, 1.2, GR + 1.4, 3, 1, frame=CHAR)], "west": [win(gwe(-45), 3.0, 1.2, GR + 1.4, 3, 1, frame=CHAR), way(gwe(-39.4), GR, 1.3, 2.3, **STEELD), win(gwe(-33), 3.0, 1.2, GR + 1.4, 3, 1, frame=CHAR), win(gwe(-25), 3.0, 1.2, GR + 1.4, 3, 1, frame=CHAR)]},
    [(-5.6, HE + 0.05, 0)], [(-5.6, GR + 0.8, CONC, 0.05), (GR + 0.8, HE + 0.05, BARN, 0.0)], [(GR, HE + 0.05, "planks#a58b62@0.3")], 0.24, "metalSheet", None, 3.9)
gable(h, "ba.gw", (HX0, HY0), (HX0, HY1), HE, HR + 0.06, 1, 0.24, BRED, "planks#a58b62@0.3", za=HE + 0.06, zc=HE + 0.06); gable(h, "ba.ge", (HX1, HY1), (HX1, HY0), HE, HR + 0.06, 1, 0.24, BRED, "planks#a58b62@0.3", za=HE + 0.06, zc=HE + 0.06)
plate(h, "ba.f", [(HX0, HY0, HX1, HY1)], GR, 0.35, "slab", 0, OLDC, None, step=6.0)
for i, x in enumerate((-53.4, -47.1, -40.8)):
    for t, y in (("a", -40.0), ("b", -30.0)): column(h, f"ba.p{i}{t}", x, y, GR, 3.02, 0, 0.12, "planks#7d6144@0.4", square=True, build="woodPost")
for t, y in (("s", HY0 - 0.45), ("n", HY1 + 0.45)): zE = HE - 0.45 * (HR - HE) / 15.17; kit.slope(f"ba.r{t}", [(HX0 - 0.4, y, zE + 0.14), (HX1 + 0.4, y, zE + 0.14), (HX1 + 0.4, HM, HR + 0.14), (HX0 - 0.4, HM, HR + 0.14)], "trussMetal", 2, "corrugated#c5c6c4@0.35", step=(5.6, 5.2), thickness=0.14, back="planks#8a7250@0.35"); h.lids.append(([(HX0, min(y, HM)), (HX1, min(y, HM)), (HX1, max(y, HM)), (HX0, max(y, HM))], 3.2, "corrugated#c5c6c4@0.35"))
rest(pieces(h, "ba.r"), lambda p: nearest(cols_("ba.p"), p, 2) + nearest(walls_("ba.north.0", "ba.south.0", "ba.east.0", "ba.west.0"), p, 2), 0.6)

# ==== Office: three red wings round two corners of garden, set askew to the yard.
ZF = Frame(-30, -72, math.radians(-26)); RED, OCHRE = "trussTile", "stucco#cdbb97@0.35"
OE, OR_ = -0.2, 1.75  # eaves and ridges
OR = [("an", (-6.9, 12.6)), ("ae", (5.9, 12.6)), ("cn", (5.9, -0.7)), ("ce", (18.1, -0.7)), ("cs", (18.1, -25.9)), ("cw", (5.9, -25.9)), ("bs2", (5.9, -18.4)), ("bw2", (-3.3, -18.4)), ("bs", (-3.3, -12.0)), ("bw", (-23.4, -12.0)), ("bn", (-23.4, 4.7)), ("aw", (-6.9, 4.7))]
ow = lambda at, w=1.9, z=AF + 0.95: win(at, w, 1.45, z, 2, 1, frame=BRONZE, deep=0.12, ledge="ashlar#c4baa2@0.3"); OD = dict(frame=BRONZE)
OF = Walls(h, "of", [(n, ZF(*p)) for n, p in OR], {
    "an": [ow(2.4), way(6.6, AF, 2.0, 2.35, **OD), ow(10.6)], "ae": [ow(2.6, 1.6), ow(6.0), ow(10.0)], "cn": [ow(3.0), way(8.6, AF, 1.3, 2.3, **OD)], "ce": [louvres(21.8, 1.6, 0.8, -6.4), louvres(17.2, 1.6, 0.8, -5.6)] + [ow(x) for x in (3.4, 8.0, 12.6, 17.2, 21.8)], "cs": [blank(9.0, -8.35, 2.2, 2.3), louvres(4.6, 1.8, 0.8, -6.6), ow(3.2), way(6.1, AF, 1.3, 2.3, **OD), ow(9.4)], "cw": [ow(3.6), louvres(3.6, 1.6, 0.8, -6.2)], "bs2": [ow(2.4), ow(6.4)], "bw2": [ow(3.2)],
    "bs": [ow(3.0), ow(7.4), ow(12.0), ow(17.0), *[ow(x, 1.6, AL + 1.0) for x in (7.4, 12.0, 17.0)]], "bw": [ow(4.0), ow(12.6), way(8.35, AL, 1.6, 2.35, **OD), ow(3.4, 1.6, AL + 1.0), ow(13.4, 1.6, AL + 1.0)], "bn": [ow(3.4), ow(8.2), ow(13.0), ow(4.6, 1.6, AL + 1.0)], "aw": [ow(4.0)]},
    [(-9.4, AF - 0.3, 0), (AF - 0.3, OE, 1)], [(-9.4, AF - 0.05, "ledgestone#b5a88e@0.45", 0.05), (AF - 0.05, OE, OCHRE, 0.0)], [(AL, AF - 0.3, PLAST), (AF - 0.3, OE, PLAST)], 0.3, "studStucco", None, 3.8)
zr = lambda u0, v0, u1, v1: [ZF(u0, v0), ZF(u1, v0), ZF(u1, v1), ZF(u0, v1)]
WELL = (-14.4, -3.9, -9.0, -2.35)  # of the stair between the two office floors
OPARTS = [zr(-6.9, 4.7, 5.9, 12.6), zr(-3.3, -18.4, 5.9, 4.7), zr(5.9, -25.9, 18.1, -0.7), zr(-23.4, -12.0, WELL[0], 4.7), zr(WELL[2], -12.0, -3.3, 4.7), zr(WELL[0], -12.0, WELL[2], WELL[1]), zr(WELL[0], WELL[3], WELL[2], 4.7)]
for ring, st in zip(OPARTS, (0, 0, 0, 1, 1, 1, 1)): plate(h, f"of.f{OPARTS.index(ring)}", [ring], AF, 0.28, "slab", st, "carpet#6b6a58@0.25", "ceilingTile#d9d6cb@0.12" if st else None, step=5.6)
plate(h, "of.b", [zr(-23.4, -12.0, -3.3, 4.7)], AL, 0.35, "slab", 0, "tileFloor#a79f8c@0.35", None, step=5.6)
iwall(h, "of.cell", ZF(-3.4, -11.8), ZF(-3.4, 4.5), [(AL, AF - 0.28, 0)], [], [(AL, AF, BL)], [], 0.3, "block", base=None)  # the end of the cellar
def rf(name, *corners): p = kit.slope(name, [(*ZF(u, v), e) for u, v, e in corners], RED, 2, "clayTile#a46d65@0.35", step=(5.4, 4.6), thickness=0.16, back="lumber#8f6b47@0.3"); return p
o_, K = 0.55, (OR_ - OE) / 6.4; er = OE - o_ * K + 0.16; RZ = OR_ + 0.16  # overhang, pitch, eave and ridge of the skin
# A: ridge along v at u -0.5; C: ridge along v at u 12.0; B: ridge along u at v -3.65. Where they meet the lower runs on under the higher.
rf("of.rA0", (-7.45, 13.15, er), (-7.45, 2.5, er), (-0.5, -5.0, RZ), (-0.5, 6.6, RZ)); rf("of.rA1", (6.45, 13.15, er), (6.45, -3.65, er), (-0.5, -3.65, RZ), (-0.5, 6.6, RZ)); rf("of.rA2", (-7.45, 13.15, er), (6.45, 13.15, er), (-0.5, 6.6, RZ))
rf("of.rB0", (-23.95, 5.25, er), (-6.9, 5.25, er), (0.6, -3.65, RZ), (-16.2, -3.65, RZ)); rf("of.rB1", (-23.95, -12.55, er), (-3.3, -12.55, er), (0.6, -3.65, RZ), (-16.2, -3.65, RZ)); rf("of.rB2", (-23.95, 5.25, er), (-23.95, -12.55, er), (-16.2, -3.65, RZ))
rf("of.rC0", (18.65, -0.15, er), (18.65, -26.45, er), (12.0, -19.6, RZ), (12.0, -7.0, RZ)); rf("of.rC1", (5.35, -0.7, er), (5.35, -26.45, er), (12.0, -19.6, RZ), (12.0, -7.0, RZ)); rf("of.rC2", (18.65, -26.45, er), (5.35, -26.45, er), (12.0, -19.6, RZ)); rf("of.rC3", (18.65, -0.15, er), (5.35, -0.15, er), (12.0, -7.0, RZ))
rf("of.rD", (-3.85, -18.95, er), (6.0, -18.95, er), (6.0, -3.65, RZ), (-3.85, -3.65, RZ)); gable(h, "of.gd", ZF(-0.5, -3.7), ZF(6.4, -3.7), er - 0.1, RZ, 2, 0.12, OCHRE, "lumber#8f6b47@0.3", at=0.5, za=RZ, zc=RZ, supports="of.p1,of.p2"); h.lids += [(zr(-6.9, 0, 5.9, 12.6), 0.7, "clayTile#a46d65@0.35"), (zr(-23.4, -12, 5.9, 4.7), 0.8, "clayTile#a46d65@0.35"), (zr(5.9, -25.9, 18.1, -0.7), 0.75, "clayTile#a46d65@0.35"), (zr(-3.3, -18.4, 5.9, -12), 0.5, "clayTile#a46d65@0.35")]
for i, (u, v) in enumerate(((-0.5, 4.7), (-0.5, -3.6), (5.9, -9.0), (5.9, -15.4), (-9.0, -3.9), (-16.2, -3.9))): column(h, f"of.p{i}", *ZF(u, v), AF, OE - 0.05, 1, 0.14, "planks#7d6144@0.3", square=True, build="woodPost")
for i, (u, v) in enumerate(((-9.0, -3.9), (-16.2, -3.9), (-20.0, 0.4), (-9.0, -8.0), (-16.2, -8.0))): column(h, f"of.q{i}", *ZF(u, v), AL, AF - 0.28, 0, 0.15, "concrete#c2bcae@0.25", square=True)
rest(pieces(h, "of.r"), lambda p: nearest(cols_("of.p"), p, 2) + nearest(walls_("of.an.1", "of.ae.1", "of.cn.1", "of.ce.1", "of.cs.1", "of.cw.1", "of.bs", "of.bw", "of.bn.1", "of.aw.1"), p, 3), 0.55)
rest([p for t in (3, 4, 5, 6) for p in pieces(h, f"of.f{t}.")], lambda p: nearest(cols_("of.q"), p, 2) + nearest(walls_("of.bs.0", "of.bw.0", "of.bn.0", "of.cell.0"), p, 1), 0.6)

for name in ("sheds", "garage", "stores", "shops", "barn", "office", "yards", "army"):
    if (HERE / f"{name}.py").exists(): exec(compile((HERE / f"{name}.py").read_text(), f"{name}.py", "exec"))
h.finish()
