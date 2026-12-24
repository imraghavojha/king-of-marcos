"""Brogdon Hall: white limestone, four round arches over square openings, an open gallery above. python3 tools/city/heroes/dorm-brogdon/model.py

x points west (the Commons touch that side), y south. Two corridors run along the building and meet at both ends; between them lie stairs, washrooms
and common rooms. The lobby fills the middle of the ground floor behind the arches on the east side. The hill falls to the south-east, where the
lowest floor opens to the ground. Outline, eaves, ridge and roof colour are surveyed. See NOTES.md.
"""
import math
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
sys.path[:0] = [str(HERE.parent / d) for d in ("quad-kit", "quad-boiler", "quad-stops", "dorm-mesquite")] + [str(HERE)]
from dorm import BLINDS, Dorm, stout, tile_roof, window  # noqa: E402
from halls import Hall, switchback, well  # noqa: E402
from hillside import Site  # noqa: E402
from shell import Front  # noqa: E402

L, G, U, V, E = -2.1, 1.2, 4.5, 7.8, 11.2  # lowest floor, lobby, gallery floor, top floor, wall top
WHITE_, ROUGH, TRIM, PLASTER = "ashlar#ece8dc@0.25", "ledgestone#d5cfbf@0.45", "stucco#dcd5c3@0.3", "plaster#e6e2d6@0.15"
TILE, VINYL, CARPET, CEIL, DARK, POLISH, TERRA = "clayTile#cc9275@0.35", "tileFloor#a9aca5@0.3", "carpet#4d5b57@0.4", "plaster#e2dfd4@0.15", "paint#23262a@0.15", "concrete#a7a59d@0.15", "tileFloor#a5593c@0.35"
GREEN, FRAME = "planks#2f5a50@0.25", "paint#33453f@0.25"
h = Hall(HERE); kit, b = h.kit, h.inside; site = Site(kit); b.looks.wall, b.looks.trim, b.looks.base, b.looks.door = PLASTER, "paint#3f5a52@0.25", "paint#4a4a46@0.3", "planks#c8975c@0.2"; dorm = Dorm(h, site, frame="planks#c39a63@0.2", plate="paint#2f5a50@0.1", seed=3)
X, XF, Y0, Y1, IX, IF, IY0, IY1 = 10.45, 10.96, -20.82, 18.42, 10.05, 10.56, -20.42, 18.02  # outline, front of the arcade, and the same inside
B = 38.44 / 11; Q0, Q1, N0, N1, CX, WX = IY0 + 3 * B, IY0 + 8 * B, -18.53, 16.13, 4.87, 2.93; A = (Q1 - Q0) / 4  # one room, the arcade, the end corridors, corridor walls, one arch
arch = lambda i: Q0 + A * (i + 0.5); bay = lambda i: 0.4 + B * (i + 0.5); PATH = arch(2)

# ---- The hill: floors, the areaway in front of the square openings, the flights down.
W = -1.42
site.fit([(-IX, IY0, IX, IY1, G - 0.06), (-IX, Q0, WX, IY1, L - 0.06), (-IF, Q0 + 0.4, -IX, Q1 - 0.4, L - 0.06), (-12.75, Q0 - 0.1, -XF, Q1 + 0.3, W - 0.06), (-13.2, 10.9, -IX, 14.2, L - 0.08), (-3.4, IY1, -1.2, 24.0, L - 0.5), (X, -12.8, 12.2, -10.6, G - 0.08), (-5.0, -22.4, -2.8, Y0, G - 0.08)], 1.2, 6.0)


def wall(name, a, c, tiers, storeys, cuts, holes, mitre=(1, 1), **k): return Front(kit, name, a, c, tiers, storeys, cuts, **{**dict(thick=0.4, out=WHITE_, into=PLASTER, holes=holes, mitre=mitre), **k})
def win(at, z, seed, w=1.45, sill=0.85, hh=1.45, blind=None): return dict(at=at, w=w, sill=z + sill, h=hh, fill=window(2, 3, FRAME, 0.2, BLINDS[seed % 7] if blind is None else blind), ledge=TRIM, lintel=TRIM)
def door(at, z, w=1.15, hh=2.2, n=1, **k): return dict(at=at, w=w, sill=z, h=hh, door=True, fill=stout(n, GREEN, FRAME, inset="planks#254a42@0.3"), ledge="granite#8f887a@0.4", lintel=TRIM, **k)


def grille(front, p, arc, box, storey):
    """Glass far back in a square opening, and black iron bars with a ring in the middle before it."""
    window(3, 3, FRAME, 0.26, 0.0)(front, p, arc, box, storey); m = front.f.mesh(p); cx, cz = (box[0] + box[2]) / 2, (box[1] + box[3]) / 2; IRON_ = "paint#24272a@0.3"
    for i in range(1, 8): u = box[0] + (box[2] - box[0]) * i / 8; m.box((u - 0.011, -0.1, box[1]), (u + 0.011, -0.078, box[3]), IRON_, "z- z+")
    for z in (box[1] + 0.12, box[3] - 0.12): m.box((box[0], -0.105, z - 0.014), (box[2], -0.073, z + 0.014), IRON_, "x- x+")
    ring = [(cx + 0.36 * math.cos(math.pi * i / 10), -0.07, cz + 0.36 * math.sin(math.pi * i / 10)) for i in range(21)]; [m.beam(p0, p1, 0.024, 0.02, IRON_, up=(0, 1, 0), caps=False) for p0, p1 in zip(ring, ring[1:])]


# ---- Outer walls. s runs from the first corner, outdoors on the left.
ALL, ST = [-3.9, G, U, V, E], [0, 1, 2, 3]; three = [0, 0.4 + B, 0.4 + 2 * B, Q0 - Y0]; back = [0, B, 2 * B, Y1 - Q1]
f_en = wall("en", (-X, Y0), (-X, Q0), [-0.9, *ALL[1:]], ST, three, [*[win(bay(2), G, 2)], *[win(bay(i), z, i + k) for k, z in ((1, U), (2, V)) for i in range(3) if not (z == U and i == 2)], door(bay(2), U, 1.15, 2.15)], (1, -1))
wall("ps", (-X, Q0), (-XF, Q0), [-3.6, G, U, V, E], ST, [0, XF - X], [], (-1, 1))
AR = [A * i for i in range(5)]
f_a = wall("arc", (-XF, Q0), (-XF, Q1), [-3.6, G, U], [0, 1], AR, [*[dict(at=A * (i + 0.5), w=2.05, sill=L + 0.95, h=1.85, fill=grille, ledge=TRIM, lintel=TRIM) for i in range(4)], *[dict(at=A * (i + 0.5), w=2.9, sill=G, h=2.98, rise=1.45, fill=None, ledge=TERRA, ledge_out=False, arch=TRIM) for i in range(4)]])
f_t = wall("top", (-XF, Q0), (-XF, Q1), [V, E], [3], AR, [win(A * (i + 0.5), V, i * 3 + 1, 1.7) for i in range(4)])
wall("pn", (-XF, Q1), (-X, Q1), [-3.6, G, U, V, E], ST, [0, XF - X], [], (1, -1))
f_es = wall("es", (-X, Q1), (-X, Y1), ALL, ST, back, [*[win(B * (i + 0.5), z, i * 2 + k) for k, z in enumerate((G, U, V)) for i in range(3)], door(B * 1.5, L), *[win(B * (i + 0.5), L, i, sill=1.15, hh=1.1, blind=0) for i in (0, 2)]], (-1, 1))
SN = [0, 2.6, 5.3, 8.3, 12.6, 15.6, 18.3, 2 * X]; mids = (3.95, 10.45, 16.95)
f_s = wall("s", (-X, Y1), (X, Y1), ALL, ST, SN, [door(X - 3.6, L, 1.2), *[win(c, z, int(c) + k, 1.7, blind=0) for k, z in enumerate((G, U, V)) for c in mids]])
f_w = wall("w", (X, Y1), (X, Y0), [-2.6, *ALL[1:]], ST, [0, *[0.4 + B * i for i in range(1, 11)], Y1 - Y0], [*[win(bay(i), z, i * 3 + k + 1) for k, z in enumerate((G, U, V)) for i in range(11) if not (z < V and i in (3, 4)) and not (z == G and i == 8)], door(bay(8), G, 1.2)])
f_n = wall("n", (X, Y0), (-X, Y0), [-0.9, *ALL[1:]], ST, SN, [door(X + 3.9, G, 1.2) | dict(at=14.1), *[win(c, z, int(c) + k + 2, 1.7, blind=0) for k, z in enumerate((G, U, V)) for c in mids if not (z == G and c > 12)]])
Front(kit, "inner", (-8.1, Q0), (-8.1, Q1), [G, U, V - 0.25], [1, 2], AR, thick=0.3, out=WHITE_, into=PLASTER, holes=[*[door(A * (i + 0.5), G, 1.9, 2.55, 2) for i in (0, 2)], *[dict(at=A * (i + 0.5), w=2.6, sill=G + 0.35, h=2.3, fill=window(4, 2, FRAME, 0.1), ledge=TRIM, lintel=TRIM) for i in (1, 3)], *[door(A * (i + 0.5), U, 1.6, 2.3, 2) for i in (0, 2)], *[dict(at=A * (i + 0.5), w=2.0, sill=U + 0.85, h=1.45, fill=window(3, 2, FRAME, 0.1), ledge=TRIM, lintel=TRIM) for i in (1, 3)]])
RING = (f_en, f_es, f_s, f_w, f_n, f_a)
for f in RING:
    f.course(G - 0.2, 0.2, 0.09, TRIM); f is f_a or f.course(V - 0.16, 0.16, 0.05, TRIM)
    for i, (a, c) in enumerate(zip(f.cuts, f.cuts[1:])):  # rough stone up to the lobby floor
        p = f.panels[0, i]; hole = p.props.get("opening"); m = f.f.mesh(p); z0 = p.center[2] - p.props["size"][1] / 2; mid = (a + c) / 2; e0, e1 = 0.06 * (i == 0 and f.f.mitre0 == 1), 0.06 * (i == len(f.cuts) - 2 and f.f.mitre1 == 1)
        for u, v in ([(a - e0, c + e1)] if not hole else [(a - e0, mid + hole[0]), (mid + hole[2], c + e1)]): m.box((u, 0, z0), (v, 0.06, G - 0.2), ROUGH, "y- z-")
        if hole: m.box((mid + hole[0], 0, p.center[2] + hole[3]), (mid + hole[2], 0.06, G - 0.2), ROUGH, "y-"); hole[1] + p.center[2] > z0 + 0.1 and m.box((mid + hole[0], 0, z0), (mid + hole[2], 0.06, p.center[2] + hole[1]), ROUGH, "y- z-")
for f, at in ((f_w, (B + 0.4, 5 * B + 0.4, 8 * B + 0.4)), (f_es, (2 * B,)), (f_en, (B + 0.4,))):  # rain pipes on the joints
    for (k, i), p in f.panels.items():
        for u in at:
            if f.cuts[i] <= u - 0.05 < f.cuts[i + 1]: m, z, half = f.f.mesh(p), p.center[2], p.props["size"][1] / 2; m.box((u - 0.1, 0.08, z - half), (u - 0.01, 0.17, min(z + half, E - 0.1)), "steel#8a8f8a@0.3", "y- z-"); m.box((u - 0.13, 0.05, z - half + 0.5), (u + 0.02, 0.18, z - half + 0.55), "steel#8a8f8a@0.3", "y-")

# ---- Floors and stairs.
S1, S2 = (-WX - 0.02, Q1 + 1.72, (1, 0)), (-WX - 0.02, Q0 - 1.72, (1, 0)); hole = lambda st, z0, z1: well(st[0], st[1], z0, z1, st[2])
XS, YS = (-IX, -CX, -WX, WX, CX, IX), (IY0, N0, Q0, Q1, N1, IY1)


def tiled(name, rects, z, thick, build, storey, over, under, holes=(), step=3.8):
    """Like Inside.tiled, but a stair well cuts only the bay it lies in."""
    for i, r in enumerate(rects): b.tiled(f"fl.{name}.{i}", [r], z, thick, build, storey, over, under, holes=[w for w in holes if w[0] < r[2] - 0.05 and w[2] > r[0] + 0.05 and w[1] < r[3] - 0.05 and w[3] > r[1] + 0.05], step=step)


ALLR = [(x0, y0, x1, y1) for x0, x1 in zip(XS, XS[1:]) for y0, y1 in zip(YS, YS[1:])]; low = lambda r: r[0] < WX - 0.1 and r[1] > Q0 - 0.1; LOGGIA = (-IF, Q0 + 0.4, -IX, Q1 - 0.4)
hall = lambda x, y: abs(abs(x) - 3.9) < 0.98 or (y < N0 or y > N1) and abs(x) < 4.9
lobby = lambda x, y: -8 < x < WX and Q0 < y < Q1
ground = lambda x, y: POLISH if lobby(x, y) else TERRA if x < -8 and Q0 < y < Q1 else CARPET if hall(x, y) else VINYL
split = lambda rs: [q for r in rs for q in ([(r[0], r[1], -8.1, r[3]), (-8.1, r[1], r[2], r[3])] if r[0] == -IX and r[1] == Q0 else [r])]
tiled("g", [r for r in ALLR if not low(r)], G, 0.72, "slab", 0, ground, None); tiled("h", [*split([r for r in ALLR if low(r)]), LOGGIA], G, 0.3, "slab", 1, ground, "concrete#b9b6ab@0.3", [hole(S1, L, G)])
tiled("l", [*[r for r in ALLR if low(r)], LOGGIA], L, 0.4, "slab", 0, lambda x, y: "concreteWorn#a5a298@0.35", None)
upper = lambda x, y: TERRA if x < -8 and Q0 < y < Q1 else CARPET if hall(x, y) else VINYL
tiled("u", [*split(ALLR), LOGGIA], U, 0.25, "slab", 2, upper, lambda x, y: DARK if lobby(x, y) else "planks#7a5a40@0.3" if x < -8 and Q0 < y < Q1 else CEIL, [hole(S1, G, U), hole(S2, G, U)])
tiled("v", [*split(ALLR), LOGGIA], V, 0.25, "slab", 3, lambda x, y: CARPET if hall(x, y) else VINYL, lambda x, y: "planks#7a5a40@0.3" if x < -8 and Q0 < y < Q1 else CEIL, [hole(S1, U, V), hole(S2, U, V)])
tiled("top", [*ALLR, LOGGIA], E, 0.12, "drywall", 4, "insulation#c9a9a0@0.4", CEIL, step=4.6)
for (x, y, d), tag, runs in ((S1, "sa", ((L, G, 0), (G, U, 1), (U, V, 2))), (S2, "sb", ((G, U, 1), (U, V, 2)))):
    for z0, z1, st in runs: switchback(h, f"{tag}{st}", x, y, z0, z1, st, d, tread="granite#7f8380@0.3", side="paint#dcd8cb@0.25")

# ---- The roof: one hip with its ridge along the building; the eave passes over the arcade.
OV, WH, RIDGE = 1.0, E + 0.28, 15.53; SL = (RIDGE - WH) / X; EZ = WH - OV * SL; ex, y0, y1 = X + OV, Y0 - OV, Y1 + OV; q = [(-ex, y0, EZ), (ex, y0, EZ), (ex, y1, EZ), (-ex, y1, EZ)]; a, c = (0, y0 + ex, RIDGE), (0, y1 - ex, RIDGE); SHEETS = [[q[0], q[1], a], [q[1], q[2], c, a], [q[2], q[3], c], [q[3], q[0], a, c]]
tile_roof(kit, "roof", SHEETS, 4, EZ, TILE, caps=((a, c), (q[0], a), (q[1], a), (q[2], c), (q[3], c)), cap="clayTile#b0714f@0.4", wood="planks#6f523c@0.35", gutter="steel#8a8f8a@0.3")

from brogdon import inside, outside  # noqa: E402
inside(h, dorm, site); outside(h, dorm, site, f_a, f_t)


def far(m):
    ring = [(-X, Y0), (-X, Q0), (-XF, Q0), (-XF, Q1), (-X, Q1), (-X, Y1), (X, Y1), (X, Y0)]
    for p, w in zip(ring, ring[1:] + ring[:1]): m.quad((*p, -3.9), (*w, -3.9), (*w, E + 0.2), (*p, E + 0.2), WHITE_, (p[1] - w[1], w[0] - p[0], 0))
    for i in range(4): y = arch(i); m.quad((-XF - 0.02, y - 1.4, G), (-XF - 0.02, y + 1.4, G), (-XF - 0.02, y + 1.0, 4.0), (-XF - 0.02, y - 1.0, 4.0), "paint#5f594e@0.3", (-1, 0, 0)); m.quad((-XF - 0.02, y - 1.9, U + 0.9), (-XF - 0.02, y + 1.9, U + 0.9), (-XF - 0.02, y + 1.9, 7.4), (-XF - 0.02, y - 1.9, 7.4), "paint#5f594e@0.3", (-1, 0, 0))
    for z in (U, V): m.quad((X + 0.02, Y0 + 1, z + 0.9), (X + 0.02, Y1 - 1, z + 0.9), (X + 0.02, Y1 - 1, z + 2.2), (X + 0.02, Y0 + 1, z + 2.2), "paint#a5a298@0.3", (1, 0, 0))
    for sheet in SHEETS: m.face(sheet, TILE, (0, 0, 1))


kit.far.append(far)
OPEN = [[-11.1, Q0 + 0.1, G, -8.12, Q1 - 0.1, V], [-10.6, 11.9, L, -10.0, 13.7, 0.2], [-10.6, -12.6, U, -10.0, -10.8, 6.8], [9.9, -12.6, G, 10.6, -10.8, 3.5], [-4.6, -21, G, -2.7, -20.3, 3.5], [-4.5, 17.9, L, -2.7, 18.6, 0.2], [-3.2, 21.9, L, -1.4, 22.5, 0.2]]
site.write(storeys=4, open=[[round(v, 2) for v in o] for o in OPEN], clear=[[[-22, PATH - 1.6], [-12.9, PATH - 1.6], [-12.9, PATH + 1.6], [-22, PATH + 1.6]], [[-13.2, Q0 - 0.3], [-X, Q0 - 0.3], [-X, 14.5], [-13.2, 14.5]], [[-13, -20.5], [-X, -20.5], [-X, Q0], [-13, Q0]], [[X, -13], [13.5, -13], [13.5, -10.2], [X, -10.2]], [[-5.2, -24], [-2.6, -24], [-2.6, Y0], [-5.2, Y0]], [[-5, Y1], [0.5, Y1], [0.5, 25], [-5, 25]]]); kit.write()
