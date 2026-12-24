"""Mesquite Hall: a small white stone palazzo with a Spanish hall. python3 tools/city/heroes/dorm-mesquite/model.py

x points west to the walk along North LBJ, y south. Eleven bays of rooms along each long side, two corridors, and between them stairs and washrooms.
In the middle of the west side five round arches with an open gallery over them, and behind these the hall, two storeys high. The hill falls to the
south-east, where a lower floor with the laundry opens to the ground. Outline, eaves, ridge and roof colour are surveyed. See NOTES.md.
"""
import math
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
sys.path[:0] = [str(HERE.parent / "quad-kit"), str(HERE.parent / "quad-boiler"), str(HERE.parent / "quad-stops"), str(HERE)]
from dorm import BLINDS, Dorm, stout, tile_roof, window  # noqa: E402
from halls import Hall, switchback, well  # noqa: E402
from hillside import Site  # noqa: E402
from shell import Front  # noqa: E402

PI = math.pi; L, G, U, V, E, TOP = -2.3, 1.05, 4.25, 6.85, 9.4, 9.3  # laundry, hall, gallery, top floor, wall top, ceiling
WHITE_, ROUGH, TRIM, PLASTER = "ashlar#e6e1d5@0.3", "ledgestone#d3cbb9@0.45", "stucco#d8cfb9@0.35", "plaster#e4dcc8@0.2"
TILE, TERRA, VINYL, CARPET, CEIL = "clayTile#c98a68@0.35", "tileFloor#a5593c@0.35", "tileFloor#b9b19d@0.3", "carpet#6f3a34@0.4", "plaster#e0dacb@0.15"
BROWN, REDDOOR, FRAME = "planks#5a3a26@0.3", "planks#8c2f28@0.25", "paint#4a372b@0.3"
INSET = {REDDOOR: "planks#742521@0.3", BROWN: "planks#4a2f20@0.3"}
h = Hall(HERE); kit, b, s = h.kit, h.inside, h.street; site = Site(kit); b.looks.wall, b.looks.trim, b.looks.base, b.looks.door = PLASTER, BROWN, "planks#5a3a26@0.3", "planks#9a4a34@0.25"; dorm = Dorm(h, site, seed=1)
X, Y, IX, IY, B = 10.5, 19.62, 10.1, 19.22, 38.44 / 11; Q = 2.5 * B  # half the outline, half the room inside, one bay, half the arcade
CX, WX = 4.87, 2.93  # corridor walls: of the rooms, of the core

# ---- The hill: hall floor, lower floor, the terrace in front of the arches.
site.fit([(-X, -Y, X, Y, G - 0.06), (-X, 1.6, 3.1, Y, L - 0.06), (X, -Q - 0.2, X + 3.0, Q + 0.2, G - 0.1)], 1.6, 6.0)


def wall(name, a, c, tiers, storeys, cuts, holes, mitre=(1, 1), **k): return Front(kit, name, a, c, tiers, storeys, cuts, thick=0.4, out=WHITE_, into=PLASTER, holes=holes, mitre=mitre, **k)
def win(at, z, seed, w=1.5, sill=0.85, hh=1.35, blind=None): return dict(at=at, w=w, sill=z + sill, h=hh, fill=window(2, 2, FRAME, 0.18, BLINDS[seed % 7] if blind is None else blind), ledge=TRIM, lintel=TRIM)
def door(at, z, w=1.1, hh=2.15, n=1, tone=REDDOOR, rise=0, **k): return dict(at=at, w=w, sill=z, h=hh, door=True, fill=stout(n, tone, FRAME, inset=INSET[tone]), ledge="granite#8f887a@0.4", lintel=TRIM, rise=rise, arch=TRIM, **k)
bay = lambda i: 0.4 + B * (i + 0.5)


# ---- Outer walls. s runs from the first corner, clockwise.
ALL, ST = [-3.9, G, U, V, E], [0, 1, 2, 3]; cuts = [0, *[0.4 + B * i for i in range(1, 11)], 2 * Y]
east = [win(bay(i), z, i * 3 + k) for k, z in enumerate((G, U, V)) for i in range(11) if not (z == G and i == 4) and not (z < V and i in (6, 7))]
f_e = wall("e", (-X, -Y), (-X, Y), ALL, ST, cuts, [*east, door(bay(4), G, 1.2), door(bay(9), L, 1.2, 2.2), win(bay(10), L, 3, 1.5, 1.2, 1.0, 0.0), win(bay(8), L, 3, 1.5, 1.4, 0.9, 0.0)])
SN = [0, 2.4, 4.7, 8.7, 12.3, 16.3, 18.6, 21.0]; f_n = wall("n", (X, -Y), (-X, -Y), ALL, ST, SN, [door(X + 3.9, G, 1.2), *[win(c, z, int(c) + k, 1.7, blind=0) for k, z in enumerate((G, U, V)) for c in (X - 3.9, X, X + 3.9) if not (z == G and c > X + 1)]])
f_s = wall("s", (-X, Y), (X, Y), ALL, ST, SN, [door(X - 3.9, L, 1.2, 2.2), *[win(c, z, int(c) + k, 1.7, blind=0) for k, z in enumerate((G, U, V)) for c in (X - 3.9, X, X + 3.9)]])
side = lambda k0, z, k, skip=(): [win(0.4 + B * (i + 0.5) if k0 == 0 else B * (i + 0.5), z, i * 5 + k + k0) for i in range(3) if i not in skip]
WS, WN = [0, 0.4 + B, 0.4 + 2 * B, Y - Q], [0, B, 2 * B, Y - Q]
f_ws = wall("ws", (X, Y), (X, Q), [-1.3, G, U, V, E], ST, WS, [*side(0, G, 0, (1, 2)), *side(0, U, 1, (2,)), *side(0, V, 2), door(0.4 + B * 2.5, U, 1.15, 2.1, tone=BROWN, rise=0.3)], (1, 0))
f_wn = wall("wn", (X, -Q), (X, -Y), [-1.3, G, U, V, E], ST, WN, [w for k, z in enumerate((G, U, V)) for w in side(3, z, k)], (0, 1))
AR = [B * i for i in range(6)]; ARCH = dict(sill=G, h=2.72, rise=1.27, fill=None, ledge=TERRA, ledge_out=False, arch=TRIM)
f_a = wall("arc", (X, Q), (X, -Q), [-1.3, G, U], [0, 1], AR, [dict(at=B * (i + 0.5), w=2.54, **ARCH) for i in range(5)], (0, 0))
f_t = wall("top", (X, Q), (X, -Q), [V, E], [3], AR, [win(B * (i + 0.5), V, i * 2 + 1) for i in range(5)], (0, 0))
f_in = Front(kit, "inner", (7.3, Q), (7.3, -Q), [G, U, V - 0.25], [1, 2], AR, thick=0.3, out=PLASTER, into=PLASTER, mitre=(0, 0), holes=[*[door(B * (i + 0.5), G, 1.7, 2.6, 2, rise=0.5) for i in (0, 2, 4)], *[dict(at=B * (i + 0.5), w=1.7, sill=G + 0.9, h=1.7, rise=0.5, arch=TRIM, ledge=TRIM, fill=window(2, 2, FRAME, 0.1)) for i in (1, 3)], *[dict(at=B * (i + 0.5), w=1.5, sill=U + 0.45, h=1.75, rise=0.45, arch=TRIM, ledge=TRIM, fill=window(2, 2, FRAME, 0.1)) for i in range(5)]])
for f in (f_e, f_n, f_s, f_ws, f_wn, f_a): f.course(G - 0.2, 0.2, 0.09, TRIM); f is f_a or f.course(V - 0.16, 0.16, 0.05, TRIM)
for f in (f_e, f_n, f_s, f_ws, f_wn, f_a):  # rough stone up to the floor
    for i, (a, c) in enumerate(zip(f.cuts, f.cuts[1:])):
        p = f.panels[0, i]; hole = p.props.get("opening"); m = f.f.mesh(p); z0 = p.center[2] - p.props["size"][1] / 2; mid = (a + c) / 2; last = i == len(f.cuts) - 2; e0, e1 = 0.06 * (i == 0 and f.f.mitre0 == 1), 0.06 * (last and f.f.mitre1 == 1)
        for u, v in ([(a - e0, c + e1)] if not hole else [(a - e0, mid + hole[0]), (mid + hole[2], c + e1)]): m.box((u, 0, z0), (v, 0.06, G - 0.2), ROUGH, "y- z-")
        if hole: m.box((mid + hole[0], 0, p.center[2] + hole[3]), (mid + hole[2], 0.06, G - 0.2), ROUGH, "y-"); hole[1] + p.center[2] > z0 + 0.1 and m.box((mid + hole[0], 0, z0), (mid + hole[2], 0.06, p.center[2] + hole[1]), ROUGH, "y- z-")

# ---- Floors. The strip over the earth stands on it, the part over the lower floor on that floor's walls.
W1, W0 = well(-WX - 0.02, 10.47, G, U, (1, 0)), well(-WX - 0.02, -10.47, G, U, (1, 0)); WL = well(-WX - 0.02, 10.47, L, G, (1, 0))
FLOORS = lambda y0, y1: [(-IX, y0, -CX, y1), (-CX, y0, -WX, y1), (-WX, y0, WX, y1), (WX, y0, CX, y1), (CX, y0, IX, y1)]
paint = lambda x, y: CARPET if abs(abs(x) - 3.9) < 0.98 or abs(y) > 17.35 and abs(x) < 4 else VINYL
ground = lambda x, y: TERRA if x > 0 and abs(y) < Q or x > 7 and abs(y) < Q else paint(x, y)
b.tiled("g.n", [r for y0, y1 in ((-IY, -17.33), (-17.33, -Q), (-Q, 1.6)) for r in FLOORS(y0, y1)] + [(3.1, 1.6, CX, Q), (CX, 1.6, IX, Q), (3.1, Q, CX, 17.33), (3.1, 17.33, CX, IY), (CX, Q, IX, IY)], G, 0.5, "slab", 0, ground, None, step=4.0)
b.tiled("g.s", [(-IX, 1.6, -CX, Q), (-CX, 1.6, -WX, Q), (-WX, 1.6, 3.1, Q), (-IX, Q, -CX, IY), (-CX, Q, -WX, IY), (-WX, Q, 3.1, 17.33), (-WX, 17.33, 3.1, IY)], G, 0.3, "slab", 1, ground, "concrete#b5ae9f@0.3", holes=[WL], step=4.0)
b.tiled("l", [(-IX, 1.95, -CX, IY), (-CX, 1.95, -WX, IY), (-WX, 1.95, 2.95, IY)], L, 0.4, "slab", 0, "concreteWorn#a39c8d@0.4", None, step=4.0)
up = lambda x, y: TERRA if x > 7 and abs(y) < Q else "woodFloor#7a4a30@0.3" if -WX < x < 0.1 and abs(y) < Q else paint(x, y)
HALLHOLE = (0.07, -Q + 0.07, 7.0, Q - 0.07)
b.tiled("u", [r for y0, y1 in ((-IY, -17.33), (-17.33, -Q), (Q, 17.33), (17.33, IY)) for r in FLOORS(y0, y1)] + [(-IX, -Q, -CX, Q), (-CX, -Q, -WX, Q), (-WX, -Q, 7.0, Q), (7.0, -Q, IX, Q)], U, 0.25, "slab", 2, up, CEIL, holes=[W0, W1, HALLHOLE], step=4.0)
b.tiled("v", [r for y0, y1 in ((-IY, -17.33), (-17.33, -Q), (-Q, Q), (Q, 17.33), (17.33, IY)) for r in FLOORS(y0, y1)], V, 0.25, "slab", 3, paint, lambda x, y: "planks#6a4a34@0.3" if 0 < x < 7 and abs(y) < Q else CEIL, holes=[W0, W1], step=4.0)
b.tiled("c", [r for y0, y1 in ((-IY, 0), (0, IY)) for r in FLOORS(y0, y1)], E, 0.1, "drywall", 4, "insulation#c9a9a0@0.4", CEIL, step=4.4)
for z0, z1, st, nm, y in ((L, G, 0, "s1l", 10.47), (G, U, 1, "s1g", 10.47), (U, V, 2, "s1u", 10.47), (G, U, 1, "s2g", -10.47), (U, V, 2, "s2u", -10.47)): switchback(h, nm, -WX - 0.02, y, z0, z1, st, (1, 0), tread="tileFloor#8f4a35@0.3", side="paint#d8d0bd@0.25")

# ---- The roof: one low hip with its ridge along the building.
OV, SL = 0.9, (11.66 - 9.6) / X; EZ = 9.6 - OV * SL; ex, ey = X + OV, Y + OV; r0, r1 = -(ey - ex), ey - ex; q = [(-ex, -ey, EZ), (ex, -ey, EZ), (ex, ey, EZ), (-ex, ey, EZ)]; RZ = EZ + ex * SL; a, c = (0, r0, RZ), (0, r1, RZ)
tile_roof(kit, "roof", [[q[0], q[1], a], [q[1], q[2], c, a], [q[2], q[3], c], [q[3], q[0], a, c]], 4, EZ, TILE, caps=((a, c), (q[0], a), (q[1], a), (q[2], c), (q[3], c)), wood="planks#6a3f30@0.35")

from rooms import inside, outside  # noqa: E402
inside(h, dorm, site); outside(h, dorm, site, f_a, dict(e=f_e, ws=f_ws))


def far(m):
    for ring, z0, z1 in (([(-X, -Y), (-X, Y), (X, Y), (X, -Y)], -3.9, E),):
        for p, w in zip(ring, ring[1:] + ring[:1]): m.quad((*p, z0), (*w, z0), (*w, z1), (*p, z1), WHITE_, (p[1] - w[1], w[0] - p[0], 0))
    for i in range(5): y = -Q + B * (i + 0.5); m.quad((X + 0.02, y - 1.2, G), (X + 0.02, y + 1.2, G), (X + 0.02, y + 1.0, 3.6), (X + 0.02, y - 1.0, 3.6), "paint#6b5f52@0.3", (1, 0, 0)); m.quad((X + 0.02, y - 1.5, U + 0.8), (X + 0.02, y + 1.5, U + 0.8), (X + 0.02, y + 1.5, 6.4), (X + 0.02, y - 1.5, 6.4), "paint#6b5f52@0.3", (1, 0, 0))
    for z in (G, U, V): m.quad((-X - 0.02, -Y + 1, z + 0.9), (-X - 0.02, Y - 1, z + 0.9), (-X - 0.02, Y - 1, z + 2.1), (-X - 0.02, -Y + 1, z + 2.1), "paint#a39f95@0.3", (-1, 0, 0))
    for sheet in ([q[0], q[1], a], [q[1], q[2], c, a], [q[2], q[3], c], [q[3], q[0], a, c]): m.face(sheet, TILE, (0, 0, 1))


kit.far.append(far)
OPEN = [[7.32, -Q + 0.12, G, 10.6, Q - 0.12, V], [-10.6, -4.2, G, -10.0, -2.7, 3.4], [-10.6, 12.8, L, -10.0, 14.6, 0.1], [-4.7, -19.8, G, -3.2, -19.1, 3.4], [-4.7, 19.1, L, -3.2, 19.8, 0.1], [10.0, 9.8, U, 10.6, 11.2, 6.5]]
site.write(storeys=4, open=[[round(v, 2) for v in o] for o in OPEN], clear=[[[X, -10], [15.5, -10], [15.5, Y + 1], [X, Y + 1]], [[-13.5, -Y], [-X, -Y], [-X, 3], [-13.5, 3]], [[-13.5, 9], [-X, 9], [-X, Y + 3], [-13.5, Y + 3]], [[-X, -Y - 2.5], [X, -Y - 2.5], [X, -Y], [-X, -Y]], [[-X, Y], [X, Y], [X, Y + 3], [-X, Y + 3]]]); kit.write()
