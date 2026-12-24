"""Laurel Hall: an L of pale stone with a round corner, two floors above North LBJ and four above the court. python3 tools/city/heroes/dorm-laurel/model.py

x points west to the walk along North LBJ, y south to the street. The north wing has its corridor along y, the south wing along x; they meet in the
round corner. The lobby takes the whole width of the north wing behind the long porch. Outline, eaves and ridge are surveyed. See NOTES.md.
"""
import math
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
sys.path[:0] = [str(HERE.parent / d) for d in ("quad-kit", "quad-boiler", "quad-stops", "dorm-mesquite")] + [str(HERE)]
from dorm import BLINDS, Dorm, stout, tile_roof, window  # noqa: E402
from halls import Hall, gable_wall, switchback, well  # noqa: E402
from hillside import Site  # noqa: E402
from kit import Facade  # noqa: E402
from shell import Front, deck  # noqa: E402

K, L, M, T, E = -3.3, 0.0, 3.3, 6.95, 10.55  # lowest floor, court floor, porch floor, top floor, wall top
STONE, ROUGH, TRIM, PLASTER = "ashlar#d9cfb8@0.35", "ledgestone#c4b99f@0.5", "stucco#cfc3a6@0.35", "plaster#dfd8c8@0.2"
TILE, TERRAZZO, VINYL, CARPET, CEIL = "clayTile#c08462@0.35", "granite#bdb6a6@0.15", "tileFloor#aaa594@0.3", "carpet#77797b@0.4", "plaster#ddd8cc@0.15"
REDDOOR, FRAME = "planks#8f2f27@0.25", "paint#4d443c@0.3"
h = Hall(HERE); kit, b = h.kit, h.inside; site = Site(kit); b.looks.wall, b.looks.trim, b.looks.base, b.looks.door = PLASTER, "paint#6b5a49@0.25", "paint#4d443c@0.3", "planks#a9713f@0.25"; dorm = Dorm(h, site, plate="paint#8a3f1f@0.1", seed=2)

# ---- The hill.
def flight(x, y, dx, dy, top, run, wide):
    """No earth through a flight of steps that starts at (x, y) and goes down along (dx, dy)."""
    g = site.natural(x + dx * run, y + dy * run); n = max(1, round(run / 0.3)); out = []
    for i in range(n): a, c = (x + dx * run * i / n, y + dy * run * i / n), (x + dx * run * (i + 1) / n, y + dy * run * (i + 1) / n); out.append((min(a[0], c[0]) - abs(dy) * wide, min(a[1], c[1]) - abs(dx) * wide, max(a[0], c[0]) + abs(dy) * wide, max(a[1], c[1]) + abs(dx) * wide, top + (g - top) * (i + 1) / n - 0.06))
    return out


site.fit([*flight(0.4, 0.25, -1, 0, L, 1.8, 1.0), *flight(8.88, -25.7, 0, -1, M, 1.5, 0.95), *flight(1.48, 24.3, 0, 1, K, 1.5, 1.1), *flight(17.2, -9.1, 0, 1, M, 1.8, 0.95), *flight(18.75, -14.75, 1, 0, M, 0.4, 2.0), (-17.9, 9.59, 7.17, 22.6, K - 0.06), (7.17, 9.59, 9.85, 17.1, K - 0.06), (2.3, -23.8, 15.42, 14.02, L - 0.06), (7.17, 14.0, 12.6, 20.2, L - 0.06), (1.94, -1.0, 2.34, 1.5, L - 0.06), (0.4, -0.95, 1.94, 1.45, L - 0.06), (15.8, -20.4, 18.75, -9.1, M - 0.12), (-10.8, 7.3, -8.2, 9.6, K - 0.1)], 1.0, 6.0)


def slots(n=3, high=0, stone=TRIM):
    """Tall narrow lights between stone bars."""
    def fill(front, p, arch, box, storey):
        q = front.f.panel(f"{p.name}w", box[0], box[2], box[1], box[3], "glass", 0.08, storey, kind="window", out=-0.2); m = front.f.mesh(q); w = (box[2] - box[0]) / n; m.box((box[0], -0.24, box[1]), (box[2], -0.22, box[3]), "glass#93a5a4", "x- x+ z- z+")
        for i in range(n + 1): x = box[0] + i * w; m.box((max(box[0], x - 0.13), -0.32, box[1]), (min(box[2], x + 0.13), -0.03, box[3]), stone, "z- z+")
        for z in (box[1] + 0.9, box[3] - 0.7): m.box((box[0], -0.25, z), (box[2], -0.2, z + 0.04), FRAME, "x- x+")
    return fill


def wall(name, a, c, tiers, storeys, cuts, holes, mitre=(1, 1), **k): return Front(kit, name, a, c, tiers, storeys, cuts, **{**dict(thick=0.4, out=STONE, into=PLASTER, holes=holes, mitre=mitre), **k})
def win(at, z, seed, w=1.45, sill=0.85, hh=1.5, blind=None): return dict(at=at, w=w, sill=z + sill, h=hh, fill=window(2, 3, FRAME, 0.2, BLINDS[seed % 7] if blind is None else blind), ledge=TRIM, lintel=TRIM)
def tall(at, w=1.7): return dict(at=at, w=w, sill=M + 0.25, h=2.75, fill=slots(3 if w > 1.5 else 2), ledge=TRIM, lintel=TRIM)
def door(at, z, w=1.1, hh=2.2, n=1, **k): return dict(at=at, w=w, sill=z, h=hh, door=True, fill=stout(n, REDDOOR, FRAME, inset="planks#74241e@0.3"), ledge="granite#8f887a@0.4", lintel=TRIM, **k)


# ---- Outer walls: court, south wing round to the street, round corner, North LBJ, north end.
PC, PN, PS, PW = 3.736, 3.378, 3.524, 3.303
cc = [0, *[3.92 + PC * i for i in range(8)], 33.41]; mid = lambda i: 3.92 + PC * (i + 0.5)
f_c = wall("c", (1.94, -24.22), (1.94, 9.19), [-1.7, M, T, 11.05], [1, 2, 3], cc, [*[win(mid(i), L, i) for i in range(8) if i != 5], door(mid(5), L, 1.3), *[tall(mid(i)) for i in range(3)], *[win(mid(i), M, i + 3) for i in range(3, 8)], *[win(mid(i), T, i * 2 + 1) for i in range(8)], win(1.95, M, 0, blind=0), win(1.95, T, 0, blind=0)], (1, -1), into=PLASTER)
cj = [0, *[PN * i - 0.4 for i in range(1, 6)]]; mj = lambda i: PN * (i + 0.5) - 0.4
f_j = wall("j", (1.94, 9.19), (-14.55, 9.19), [-5.0, L, M, T, E], [0, 1, 2, 3], cj, [*[win(mj(i), z, i + int(z)) for z in (L, M, T) for i in range(5)], door(mj(3), K, 1.3), *[win(mj(i), K, i, sill=1.2, hh=1.2, blind=0) for i in (2, 4)]], (-1, 0))
f_j2 = wall("j2", (-14.55, 9.19), (-18.32, 9.19), [-5.2, L, M, T, 11.05], [0, 1, 2, 3], [0, 3.77], [win(1.7, z, 0, blind=0) for z in (K, L, M, T)], (0, 1))
f_e = wall("e", (-18.32, 9.19), (-18.32, 23.01), [-6.4, K, L, M, T, 11.05], [0, 0, 1, 2, 3], [0, 2.97, 5.94, 7.88, 10.85, 13.82], [win(6.91, z, 0, 1.2, blind=0) for z in (K, L, M, T)])
cs = [*[PS * i for i in range(7)], 21.546]; ms = lambda i: PS * (i - 0.5)
f_s2 = wall("s2", (-18.32, 23.01), (-14.376, 23.01), [-6.5, K, L, M, T, 11.05], [0, 0, 1, 2, 3], [0, 3.944], [win(2.18, z, 4 + int(z)) for z in (K, L, M, T)], (1, 0))
f_s = wall("s", (-14.376, 23.01), (7.17, 23.01), [-6.3, K, L, M, T, E], [0, 0, 1, 2, 3], cs, [*[win(ms(i), z, i * 2 + int(z)) for z in (L, M, T) for i in range(1, 7)], *[win(ms(i), K, i) for i in (1, 2, 3, 4)], door(ms(5), K, 1.3)], (0, 1))
f_k = wall("k", (7.17, 23.01), (7.17, 19.68), [-3.6, L, M, T, E], [0, 1, 2, 3], [0, 3.33], [win(1.75, z, 6, 1.2, blind=0) for z in (L, M, T)], (1, -1.5))
CX, CY, R, NT = 9.9, 17.3, 3.62, 8; a0, a1 = math.atan2(19.68 - CY, 7.17 - CX), math.atan2(14.42 - CY, 12.09 - CX); ring = [(CX + R * math.cos(a0 + (a1 - a0) * i / NT), CY + R * math.sin(a0 + (a1 - a0) * i / NT)) for i in range(NT + 1)]; side, bend = math.dist(ring[0], ring[1]), math.tan((a0 - a1) / NT / 2)
f_t = [wall(f"t{i}", ring[i], ring[i + 1], [-2.6, L, M, T, 11.35], [0, 1, 2, 3], [0, side], [dict(at=side / 2, w=0.74, sill=z + 0.75, h=1.95 if z > L else 1.5, fill=window(1, 3, FRAME, 0.2), ledge=TRIM, lintel=TRIM) for z in ((L, M, T) if i < 6 else (M, T))], (bend, bend), thick=0.35) for i in range(NT)]
f_g = wall("g", ring[-1], (15.82, 14.42), [-1.3, L, M, T, E], [0, 1, 2, 3], [0, 15.82 - ring[-1][0]], [win(2.0, z, 3, 1.3, blind=0) for z in (M, T)], (-0.6, 1))
cw = [0, *[0.4 + PW * i for i in range(1, 8)], *[23.52 + PC * i for i in (1, 2, 3)], 38.64]; mw = lambda i: 0.4 + PW * (i + 0.5); mp = lambda i: 23.52 + PC * (i + 0.5)
f_w = wall("w", (15.82, 14.42), (15.82, -24.22), [-0.7, M, T, E], [0, 2, 3], cw, [*[win(mw(i), z, i * 3 + int(z)) for z in (M, T) for i in range(7)], door(mp(0), M, 1.8, 2.4, 2), tall(mp(1), 2.1), door(mp(2), M, 1.8, 2.4, 2), *[win(mp(i), T, i + 2) for i in range(3)], win(36.6, M, 0, blind=0.3), win(36.6, T, 5)])
f_n = wall("n", (15.82, -24.22), (1.94, -24.22), [-0.7, M, T, E], [0, 2, 3], [0, 1.3, 4.6, 5.97, 7.91, 11.0, 13.88], [door(6.94, M, 1.2), win(6.94, T, 0, 1.2, blind=0), win(2.95, T, 2), win(2.95, M, 0, blind=0)])
FRONTS = [f_c, f_j, f_j2, f_e, f_s2, f_s, f_k, *f_t, f_g, f_w, f_n]
for f in FRONTS: f.course(M - 0.2, 0.2, 0.08, TRIM); f.course(E - 0.24, 0.24, 0.1, TRIM)
for f in FRONTS:  # rough stone below the porch floor on the street sides, below the court floor on the others
    top = M - 0.2 if f in (f_w, f_n, f_g) else L - 0.05
    for (k, i), p in f.panels.items():
        if p.center[2] + p.props["size"][1] / 2 > M + 0.01 or f in f_t: continue
        a, c = f.cuts[i], f.cuts[i + 1]; hole = p.props.get("opening"); m = f.f.mesh(p); z0, z1 = p.center[2] - p.props["size"][1] / 2, min(top, p.center[2] + p.props["size"][1] / 2); mid_ = (a + c) / 2; e0, e1 = 0.05 * (i == 0 and f.f.mitre0 == 1), 0.05 * (i == len(f.cuts) - 2 and f.f.mitre1 == 1)
        if z1 - z0 < 0.05: continue
        if hole and p.center[2] + hole[1] < z1:
            for u, v in ((a - e0, mid_ + hole[0]), (mid_ + hole[2], c + e1)): m.box((u, 0, z0), (v, 0.05, z1), ROUGH, "y- z-")
            if p.center[2] + hole[1] > z0 + 0.05: m.box((mid_ + hole[0], 0, z0), (mid_ + hole[2], 0.05, p.center[2] + hole[1]), ROUGH, "y- z-")
            if p.center[2] + hole[3] < z1 - 0.05: m.box((mid_ + hole[0], 0, p.center[2] + hole[3]), (mid_ + hole[2], 0.05, z1), ROUGH, "y-")
        else: m.box((a - e0, 0, z0), (c + e1, 0.05, z1), ROUGH, "y- z-")

GUT = "steel#6a5140@0.35"
for f, at in ((f_w, (7.0, 23.1, 34.9)), (f_s, (0.35, 7.05, 14.1, 21.2)), (f_c, (3.92, 18.864, 26.336)), (f_j, (6.356, 13.112))):  # rain pipes, each on the seam between two bays
    for (k, i), p in f.panels.items():
        for u in at:
            if f.cuts[i] <= u - 0.05 < f.cuts[i + 1] and f not in f_t:
                m, z, half = f.f.mesh(p), p.center[2], p.props["size"][1] / 2; m.box((u - 0.1, 0.07, z - half), (u - 0.01, 0.16, min(z + half, E - 0.3)), GUT, "y- z-"); m.box((u - 0.13, 0.05, z - half + 0.5), (u + 0.02, 0.17, z - half + 0.55), GUT, "y-")
                if z + half > E - 0.1: m.beam((u - 0.055, 0.12, E - 0.32), (u - 0.055, 0.66, E - 0.14), 0.09, 0.09, GUT)

# ---- Floors and stairs.
S1, S2, S3 = (7.85, 12.4, (-1, 0)), (7.85, -22.05, (-1, 0)), (-16.25, 15.07, (0, -1)); hole = lambda st, z0, z1: well(st[0], st[1], z0, z1, st[2])
arc = [(CX + 3.27 * math.cos(a0 + (a1 - a0) * i / NT), CY + 3.27 * math.sin(a0 + (a1 - a0) * i / NT)) for i in range(NT + 1)]; RING = [(6.77, 14.02), (arc[-1][0], 14.02), *arc[::-1][1:-1], (arc[0][0], arc[0][1]), (6.77, arc[0][1])]
HEARTH = (2.34, -12.83, 7.85, -9.1); GX, SX = (2.34, 7.91, 9.85, 15.42), (-17.9, -14.55, 2.34, 6.77)
grid = lambda xs, ys: [(x0, y0, x1, y1) for x0, x1 in zip(xs, xs[1:]) for y0, y1 in zip(ys, ys[1:])]
NW = grid(GX, (-23.8, -20.3, -9.1, 9.59)); NS = grid(GX, (9.59, 14.02)); SW = grid((-17.9, -14.55, 2.34), (9.59, 15.13, 17.07, 22.61)) + grid((2.34, 6.77), (14.02, 15.13, 17.07, 22.61)); W3 = 3.6
hall = lambda x, y: abs(x - 8.88) < 0.97 or 15.13 < y < 17.07
over = lambda x, y: CARPET if hall(x, y) else VINYL
def tiled(name, rects, z, thick, build, storey, over, under, holes=(), step=W3):
    """Like Inside.tiled, but a stair well cuts only the bay it lies in."""
    for i, r in enumerate(rects): b.tiled(f"fl.{name}.{i}", [r], z, thick, build, storey, over, under, holes=[w for w in holes if w[0] < r[2] - 0.05 and w[2] > r[0] + 0.05 and w[1] < r[3] - 0.05 and w[3] > r[1] + 0.05], step=step)


tiled("g", NW + [r for r in NS if r[0] > 9], L, 0.5, "slab", 0, lambda x, y: "concreteWorn#a09a8c@0.35" if x > 9.85 else over(x, y), None, step=W3)
tiled("g1", [r for r in NS if r[0] < 9] + SW, L, 0.3, "slab", 1, over, "concrete#b0a99b@0.3", holes=[hole(S1, K, L), hole(S3, K, L)], step=W3)
tiled("k", grid((-17.9, 6.77), (9.59, 15.13, 17.07, 22.61)) + [(6.77, 9.59, 9.78, 17.0)], K, 0.4, "slab", 0, lambda x, y: "concreteWorn#a09a8c@0.35" if y < 15.13 else over(x, y), None, step=W3)
lobby = lambda x, y: TERRAZZO if -20.3 < y < -9.1 else over(x, y)
tiled("m", NW + NS + SW, M, 0.25, "slab", 2, lobby, CEIL, holes=[hole(S1, L, M), hole(S2, L, M), hole(S3, L, M)], step=W3)
tiled("t", NW + NS + SW, T, 0.25, "slab", 3, over, CEIL, holes=[hole(S1, M, T), hole(S2, M, T), hole(S3, M, T), HEARTH], step=W3)
tiled("top", grid(GX, (-23.8, -9.1, 9.59, 14.02)) + SW, E, 0.12, "drywall", 4, lambda x, y: "gravelRoof#b9b4a6@0.4" if x < -14.5 or y < 9.6 and x < 4.9 else "insulation#c9a9a0@0.4", CEIL, step=4.6)
for z, st, thick, nm in ((L, 1, 0.3, "g"), (M, 2, 0.25, "m"), (T, 3, 0.25, "t"), (E, 4, 0.12, "top")): deck(b, f"fl.{nm}.round", RING, z, st, "tileFloor#8f4a35@0.3" if z < E else "insulation#c9a9a0@0.4", CEIL, thick, "slab" if z < E else "drywall", "floor", step=3.4, inside=True)
for (x, y, d), tag, runs in ((S1, "sa", ((K, L, 0), (L, M, 1), (M, T, 2))), (S2, "sb", ((L, M, 1), (M, T, 2))), (S3, "sc", ((K, L, 0), (L, M, 1), (M, T, 2)))):
    for z0, z1, st in runs: switchback(h, f"{tag}{st}", x, y, z0, z1, st, d, tread="granite#8b7f70@0.3", side="paint#cfc7b6@0.25")

# ---- Roofs: two ridges, a cone over the round corner, flat strips along the court and at the east end.
Z0, ZR, RX, RY = E - 0.03, 13.2, 10.7, 16.1; W0, SY, NY, GY, EX = 16.52, 23.71, 8.49, -24.8, -14.9; ez = 4.85
sheets = [[(W0, GY, Z0), (W0, 15.0, Z0), (RX, RY, ZR), (RX, GY, ZR)], [(ez, GY, Z0), (ez, NY, Z0), (RX, RY, ZR), (RX, GY, ZR)], [(EX, NY, Z0), (ez, NY, Z0), (RX, RY, ZR), (EX, RY, ZR)], [(EX, SY, Z0), (7.9, SY, Z0), (RX, RY, ZR), (EX, RY, ZR)]]
tile_roof(kit, "roof", sheets, 4, Z0, TILE, caps=(((RX, GY, ZR), (RX, RY, ZR)), ((EX, RY, ZR), (RX, RY, ZR))), wood="planks#5b4334@0.35", cap="clayTile#a5603f@0.4", gutter=GUT)
RC, ZC, ZA = 4.35, 11.2, 13.7; eave = [(CX + RC * math.cos(a0 + 0.35 - (a0 - a1 + 0.7) * i / 10), CY + RC * math.sin(a0 + 0.35 - (a0 - a1 + 0.7) * i / 10), ZC) for i in range(11)]
tile_roof(kit, "cone", [[p, q, (CX, CY, ZA)] for p, q in zip(eave, eave[1:])], 4, ZC, TILE, step=(4, 9), caps=[(p, (CX, CY, ZA)) for p in eave[1:-1]], cap="clayTile#a5603f@0.4", wood="planks#5b4334@0.35", supports=",".join(f"t{i}.3.0" for i in range(NT)))
gable_wall(kit, f_n.f, "gable.n", 0.0, 15.82 - 5.0, E, ZR - 0.2, 4, STONE, at=15.82 - RX, coping=None)
fe = Facade(kit, "gable.e", (-14.55, 9.19), (-14.55, 23.01), 0, 0); gable_wall(kit, fe, "gable.e", 0.0, 13.82, E, ZR - 0.2, 4, "stucco#cfc3a6@0.4", thick=0.2, build="studStucco", coping=None)
for nm, a, c in (("gable.g", (11.6, 14.42), (15.82, 14.42)), ("gable.k", (7.17, 23.01), (7.17, 19.2))):
    f = Facade(kit, nm, a, c, 0, 0); l = math.dist(a, c); x = 10.7 if nm == "gable.g" else 16.1; full = (abs(15.82 - x) if nm == "gable.g" else 23.01 - x); high = (ZR - 0.25 - E) * l / full; low_first = nm == "gable.k"; pts = [(0, E), (l, E), (l, E + high)] if low_first else [(0, E), (l, E), (0, E + high)]
    p = f.panel(nm, 0, l, E, E + high, "brick", 0.3, 4, outline=[round(v, 4) for q in pts for v in (q[0] - l / 2, q[1] - E - high / 2)]); m = f.mesh(p); m.upright(pts, 0, STONE); m.upright(pts, -0.3, STONE, -1)

from laurel import inside, outside  # noqa: E402
inside(h, dorm, site, dict(ring=RING, arc=arc)); outside(h, dorm, site, f_w)


def far(m):
    ring_ = [(1.94, -24.22), (1.94, 9.19), (-18.32, 9.19), (-18.32, 23.01), (7.17, 23.01), *ring, (15.82, 14.42), (15.82, -24.22)]
    for p, w in zip(ring_, ring_[1:] + ring_[:1]): m.quad((*p, -6.0), (*w, -6.0), (*w, E), (*p, E), STONE, (p[1] - w[1], w[0] - p[0], 0))
    for z in (M, T): m.quad((15.84, -23, z + 0.9), (15.84, 13, z + 0.9), (15.84, 13, z + 2.3), (15.84, -23, z + 2.3), "paint#9c968a@0.3", (1, 0, 0)); m.quad((-17, 23.03, z + 0.9), (6, 23.03, z + 0.9), (6, 23.03, z + 2.3), (-17, 23.03, z + 2.3), "paint#9c968a@0.3", (0, 1, 0))
    for sheet in sheets: m.face(sheet, TILE, (0, 0, 1))
    for p, q in zip(eave, eave[1:]): m.face([p, q, (CX, CY, ZA)], TILE, (p[0] + q[0] - 2 * CX, p[1] + q[1] - 2 * CY, 4))
    m.face([(15.8, -20.4, 6.4), (15.8, -9.1, 6.4), (19.2, -9.1, 5.7), (19.2, -20.4, 5.7)], TILE, (0, 0, 1))


kit.far.append(far)
OPEN = [[1.8, -1.0, L, 2.5, 1.5, 2.5], [-10.5, 9.1, K, -8.5, 9.8, -0.9], [0.5, 22.4, K, 2.5, 23.1, -0.9], [15.3, -12.5, M, 15.9, -10.0, 5.9], [15.3, -19.9, M, 15.9, -17.4, 5.9], [8.0, -24.3, M, 9.8, -23.7, 5.7]]
site.write(storeys=4, open=OPEN, clear=[[[15.8, -21.5], [21.5, -21.5], [21.5, -5.5], [15.8, -5.5]], [[-1.0, -2.5], [1.94, -2.5], [1.94, 4], [-1.0, 4]], [[-12, 6.5], [-7, 6.5], [-7, 9.2], [-12, 9.2]], [[-1, 23], [4, 23], [4, 25.6], [-1, 25.6]], [[7, -27.5], [11, -27.5], [11, -24.2], [7, -24.2]]]); kit.write()
