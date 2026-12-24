"""Retama Hall: a U of cream render and red brick round a court on North LBJ. python3 tools/city/heroes/dorm-retama/model.py

x points west, y south; the court opens to the east, to the street. Two wings with a corridor each, and between them the lobby behind a raised porch;
over the lobby a reading hall. The hill falls to the south-east, where the south wing has a lower floor. Outline, eaves, ridge and roof colour are
surveyed. See NOTES.md.
"""
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
sys.path[:0] = [str(HERE.parent / d) for d in ("quad-kit", "quad-boiler", "quad-stops", "dorm-mesquite")] + [str(HERE)]
from dorm import BLINDS, Dorm, stout, tile_roof, window  # noqa: E402
from halls import Hall, gable_wall, switchback, well  # noqa: E402
from hillside import Site  # noqa: E402
from shell import Front  # noqa: E402

D, G, U, E = -1.8, 1.35, 4.85, 8.3  # lower floor, lobby, upper floor, wall top
CREAM, BRICK, BAND, PLASTER = "stucco#e9dfc6@0.3", "brickRed#94503f@0.4", "stucco#d9cdb0@0.3", "plaster#e7e1d2@0.15"
METAL, VINYL, CARPET, CEIL = "seamMetal#6d7a83@0.3", "tileFloor#a8a69b@0.3", "carpet#6b6e72@0.45", "plaster#e2ddd0@0.15"
BLUE, FRAME = "planks#3d4b5a@0.25", "paint#3a4654@0.25"
h = Hall(HERE); kit, b = h.kit, h.inside; site = Site(kit); b.looks.wall, b.looks.trim, b.looks.base, b.looks.door = PLASTER, "paint#4a5663@0.25", "paint#3f464d@0.3", "planks#b98a55@0.25"; dorm = Dorm(h, site, plate="paint#3a4654@0.1", seed=4)
NX0, NX1, SX0, SX1, MX0, MX1 = -18.18, 17.73, -17.72, 17.65, -2.9, 14.34; NY0, NY1, SY0, SY1 = -21.32, -7.8, 7.6, 21.39  # north wing, south wing, middle
NB, SB = (NX1 - NX0 - 0.8) / 10, (SX1 - SX0 - 0.8) / 10; nx, sx = lambda i: NX0 + 0.4 + NB * i, lambda i: SX0 + 0.4 + SB * i  # edges of the rooms in each wing
NC, SC = -14.56, 14.5; S1, S2 = (sx(6.5), SC - 1.45, (0, -1)), (nx(6.5), NC + 1.46, (0, 1)); C = -0.2  # corridors, stairs, the court

# ---- The hill.
site.fit([(NX0 + 0.4, NY0 + 0.4, NX1 - 0.4, NY1 - 0.4, G - 0.06), (MX0, NY1 - 0.5, MX1 - 0.4, SY0 + 0.5, G - 0.06), (SX0 + 0.4, SY0 + 0.4, SX1 - 0.4, SY1 - 0.4, G - 0.06), (SX0 + 0.4, SY0 + 0.4, sx(7), SY1 - 0.4, D - 0.06), (-15.9, -4.2, -7.4, 4.2, C - 0.08), (-19.4, SC - 1.1, SX0, SC + 1.1, D - 0.08), (sx(5.5) - 1.1, SY1, sx(5.5) + 1.1, SY1 + 1.4, D - 0.08), (MX1, -7.0, MX1 + 1.6, -4.8, G - 0.08)], 1.2, 6.0)


def wall(name, a, c, tiers, storeys, cuts, holes, mitre=(1, 1), **k): return Front(kit, name, a, c, tiers, storeys, cuts, **{**dict(thick=0.4, out=CREAM, into=PLASTER, holes=holes, mitre=mitre, build="block"), **k})
def win(at, z, seed, w=1.5, sill=0.9, hh=1.55, blind=None): return dict(at=at, w=w, sill=z + sill, h=hh, fill=window(2, 2, FRAME, 0.16, BLINDS[seed % 7] if blind is None else blind), ledge=BAND)
def door(at, z, w=1.15, hh=2.2, n=1): return dict(at=at, w=w, sill=z, h=hh, door=True, fill=stout(n, BLUE, FRAME, inset="planks#334150@0.3"), ledge="granite#8f887a@0.4", lintel=BAND)


# ---- Outer walls, outdoors on the left.
EARTH, LOW = ([-1.6, G, U, E], [0, 1, 2]), ([-3.4, D, G, U, E], [0, 0, 1, 2]); mid, cut = lambda i: 0.4 + NB * (i + 0.5), [0, *[0.4 + NB * i for i in range(1, 10)], NX1 - NX0]; mis, cus = lambda i: 0.4 + SB * (i + 0.5), [0, *[0.4 + SB * i for i in range(1, 10)], SX1 - SX0]
f_ne = wall("ne", (NX0, NY0), (NX0, NY1), *EARTH, [0, 1.6, 4.9, 8.62, 11.9, NY1 - NY0], [door(6.76, G), win(6.76, U, 0, 1.2, blind=0), *[win(s, z, int(s) + k) for k, z in enumerate((G, U)) for s in (3.25, 10.26)]])
f_cn = wall("cn", (NX0, NY1), (MX0, NY1), *EARTH, [0, *[0.4 + NB * i for i in range(1, 5)], MX0 - NX0], [win(mid(i), z, i * 2 + k) for k, z in enumerate((G, U)) for i in range(4)], (1, -1))
B5 = (SY0 - NY1) / 5; f_m = wall("mid", (MX0, NY1), (MX0, SY0), *EARTH, [B5 * i for i in range(6)], [*[door(B5 * (i + 0.5), G, 1.8, 2.4, 2) for i in (1, 3)], *[dict(at=B5 * (i + 0.5), w=2.3, sill=G + 0.35, h=2.1, fill=window(3, 2, FRAME, 0.16), ledge=BAND) for i in (0, 2, 4)], *[win(B5 * (i + 0.5), U, 0, 2.2, 0.85, 1.75, 0) for i in range(5)]], (-1, -1))
f_cs = wall("cs", (MX0, SY0), (SX0, SY0), *LOW, [0, *[MX0 - sx(i) for i in (4, 3, 2, 1)], MX0 - SX0], [*[win(MX0 - sx(i + 0.5), z, i * 3 + k) for k, z in enumerate((G, U)) for i in range(4)], *[win(MX0 - sx(i + 0.5), D, i, 1.5, 1.75, 0.8, 0.0) for i in (0, 1)]], (-1, 1))
f_se = wall("se", (SX0, SY0), (SX0, SY1), *LOW, [0, 1.7, 5.0, 8.8, 12.1, SY1 - SY0], [door(SC - SY0, D), *[win(s, D, 3, 1.5, 1.05, 1.15, 0.0) for s in (3.35, 10.45)], *[win(SC - SY0, z, 0, 1.2, blind=0) for z in (G, U)], *[win(s, z, int(s) + k) for k, z in enumerate((G, U)) for s in (3.35, 10.45)]])
f_s = wall("s", (SX0, SY1), (SX1, SY1), *LOW, cus, [*[win(mis(i), z, i * 3 + k + 2) for k, z in enumerate((G, U)) for i in range(10)], *[win(mis(i), D, i, 1.5, 1.05, 1.15, 0.0) for i in (0, 1, 2, 3, 4, 6)], door(mis(5), D, 1.2)])
f_sw = wall("sw", (SX1, SY1), (SX1, SY0), *EARTH, [0, 1.7, 5.0, 8.8, 12.1, SY1 - SY0], [door(SY1 - SC, G), win(SY1 - SC, U, 0, 1.2, blind=0), *[win(s, z, int(s) + k + 1, blind=0.65 - 0.2 * k) for k, z in enumerate((G, U)) for s in (3.35, 10.45)]])
f_js = wall("js", (SX1, SY0), (MX1, SY0), *EARTH, [0, SX1 - MX1], [win(1.95, z, 3 + int(z), 1.3) for z in (G, U)], (1, -1))
B4 = (SY0 - NY1) / 4; f_w = wall("w", (MX1, SY0), (MX1, NY1), *EARTH, [B4 * i for i in range(5)], [*[win(B4 * (i + 0.5), U, i * 2 + 1) for i in range(4)], *[win(B4 * (i + 0.5), G, 0, 2.2, 1.35, 1.1, 0) for i in range(3)], door(B4 * 3.5, G)], (-1, -1))
f_jn = wall("jn", (MX1, NY1), (NX1, NY1), *EARTH, [0, NX1 - MX1], [win(1.4, z, 5 + int(z), 1.3) for z in (G, U)], (-1, 1))
f_nw = wall("nw", (NX1, NY1), (NX1, NY0), *EARTH, [0, 1.6, 4.9, 8.62, 11.9, NY1 - NY0], [win(6.76, G, 0, 1.2, 1.35, 1.1, 0), win(6.76, U, 0, 1.2, blind=0), *[win(s, z, int(s) + k + 1, blind=0.45 + 0.2 * k) for k, z in enumerate((G, U)) for s in (3.25, 10.26)]])
f_n = wall("n", (NX1, NY0), (NX0, NY0), *EARTH, cut, [win(mid(i), z, i * 3 + k, 1.5, 1.4 if z == G and i < 3 else 0.9, 1.05 if z == G and i < 3 else 1.55) for k, z in enumerate((G, U)) for i in range(10)])
FRONTS = (f_ne, f_cn, f_m, f_cs, f_se, f_s, f_sw, f_js, f_w, f_jn, f_nw, f_n)
for f in FRONTS:
    f.course(U - 0.42, 0.3, 0.05, BAND); f.course(E - 0.3, 0.3, 0.07, BAND)
    for (k, i), p in f.panels.items():  # brick: a plinth up to the lobby floor, and an upright panel round every window above it
        z, half, m = p.center[2], p.props["size"][1] / 2, f.f.mesh(p); z0, z1, a, c = z - half, z + half, f.cuts[i], f.cuts[i + 1]; o = p.props.get("opening"); cx = (a + c) / 2
        if z1 < G + 0.01:
            e0, e1 = 0.05 * (i == 0 and f.f.mitre0 == 1), 0.05 * (i == len(f.cuts) - 2 and f.f.mitre1 == 1); u, v, t0, t1 = a - e0, c + e1, z0, z1
        elif o and not p.props.get("door") and o[1] + z > z0 + 0.2: u, v, t0, t1 = max(a + 0.03, cx + o[0] - 0.34), min(c - 0.03, cx + o[2] + 0.34), z0 if z0 > G + 0.1 else z0, z1 - (0.42 if z1 < E - 0.1 else 0.3)
        else: continue
        if not o: m.box((u, 0, t0), (v, 0.05, t1), BRICK, "y- z-"); continue
        w0, w1, s0, s1 = cx + o[0], cx + o[2], max(t0, z + o[1]), min(t1, z + o[3]); m.box((u, 0, t0), (w0, 0.05, t1), BRICK, "y- z-"); m.box((w1, 0, t0), (v, 0.05, t1), BRICK, "y- z-"); s0 > t0 + 0.03 and m.box((w0, 0, t0), (w1, 0.05, s0 - 0.02), BRICK, "y- z- z+"); t1 > s1 + 0.03 and m.box((w0, 0, s1), (w1, 0.05, t1), BRICK, "y-")
PIPE = "steel#55616c@0.3"
for f, at in ((f_n, (cut[2], cut[5], cut[8])), (f_s, (cus[2], cus[5], cus[8])), (f_cn, (0.4 + 2 * NB,)), (f_cs, (MX0 - sx(2),)), (f_w, (2 * B4,))):
    for (k, i), p in f.panels.items():
        for u in at:
            if f.cuts[i] <= u - 0.05 < f.cuts[i + 1]: m, z, half = f.f.mesh(p), p.center[2], p.props["size"][1] / 2; m.box((u - 0.1, 0.06, z - half), (u - 0.01, 0.15, z + half), PIPE, "y- z-"); m.box((u - 0.13, 0.04, z - half + 0.5), (u + 0.02, 0.16, z - half + 0.55), PIPE, "y-")

# ---- Floors and stairs.
hole = lambda st, z0, z1: well(st[0], st[1], z0, z1, st[2])


def tiled(name, rects, z, thick, build, storey, over, under, holes=(), step=3.7):
    """Like Inside.tiled, but a stair well cuts only the bay it lies in."""
    for i, r in enumerate(rects): b.tiled(f"fl.{name}.{i}", [r], z, thick, build, storey, over, under, holes=[w for w in holes if w[0] < r[2] - 0.05 and w[2] > r[0] + 0.05 and w[1] < r[3] - 0.05 and w[3] > r[1] + 0.05], step=step)


grid = lambda xs, ys: [(x0, y0, x1, y1) for x0, x1 in zip(xs, xs[1:]) for y0, y1 in zip(ys, ys[1:])]
NW, SWX = (nx(0), nx(6), nx(7), nx(10)), (sx(0), sx(6), sx(7), sx(10)); NYS, SYS = (NY0 + 0.4, NC - 0.9, NC + 0.9, NY1 - 0.4), (SY0 + 0.4, SC - 0.9, SC + 0.9, SY1 - 0.4)
wings_n, wings_s, middle = grid(NW, NYS), grid(SWX, SYS), grid((MX0 + 0.4, 7.25, 9.05, MX1 - 0.4), (NY1 - 0.4, SY0 + 0.4)); below = lambda r: r[1] > 5 and r[2] < sx(7) + 0.1
def over(x, y): return CARPET if abs(y - NC) < 0.92 or abs(y - SC) < 0.92 or NY1 - 0.3 < y < SY0 + 0.3 else VINYL
tiled("g", [*wings_n, *middle, *[r for r in wings_s if r[1] > 5 and not below(r)]], G, 0.85, "slab", 0, over, None); tiled("h", [r for r in wings_s if below(r)], G, 0.3, "slab", 1, over, "concrete#b9b2a2@0.3", [hole(S1, D, G)])
tiled("d", [r for r in wings_s if below(r)], D, 0.4, "slab", 0, lambda x, y: "concreteWorn#a5a298@0.35" if abs(y - SC) > 0.92 else VINYL, None)
tiled("u", [*wings_n, *middle, *wings_s], U, 0.25, "slab", 2, over, CEIL, [hole(S1, G, U), hole(S2, G, U)])
tiled("top", [*grid((nx(0), nx(10)), (NYS[0], NYS[3])), *middle, *grid((sx(0), sx(10)), (SYS[0], SYS[3]))], E, 0.12, "drywall", 3, "insulation#c9a9a0@0.4", CEIL, step=4.6)
for (x, y, d), tag, runs in ((S1, "sa", ((D, G, 0), (G, U, 1))), (S2, "sb", ((G, U, 1),))):
    for z0, z1, st in runs: switchback(h, f"{tag}{st}", x, y, z0, z1, st, d, tread="granite#6f7478@0.3", side="paint#d6d0c0@0.25")

# ---- Roofs: a ridge over each wing and one between them, all of dark metal.
ZW, ZR, OV = 8.62, 10.31, 0.7; Z0 = ZW - OV * (ZR - ZW) / 6.76; n0, n1, s0, s1, e0, e1 = NY0 - OV, NY1 + OV, SY0 - OV, SY1 + OV, MX0 - OV, MX1 + OV; RX = (e0 + e1) / 2; xa, xb, xc, xd = NX0 - 0.6, NX1 + 0.6, SX0 - 0.6, SX1 + 0.6
SHEETS = [[(xa, n0, Z0), (xb, n0, Z0), (xb, NC, ZR), (xa, NC, ZR)], [(xa, n1, Z0), (e0, n1, Z0), (RX, NC, ZR), (xa, NC, ZR)], [(e1, n1, Z0), (xb, n1, Z0), (xb, NC, ZR), (RX, NC, ZR)],
          [(xc, s1, Z0), (xd, s1, Z0), (xd, SC, ZR), (xc, SC, ZR)], [(xc, s0, Z0), (e0, s0, Z0), (RX, SC, ZR), (xc, SC, ZR)], [(e1, s0, Z0), (xd, s0, Z0), (xd, SC, ZR), (RX, SC, ZR)],
          [(e0, n1, Z0), (e0, s0, Z0), (RX, SC, ZR), (RX, NC, ZR)], [(e1, n1, Z0), (e1, s0, Z0), (RX, SC, ZR), (RX, NC, ZR)]]
tile_roof(kit, "roof", SHEETS, 3, Z0, METAL, caps=(((xa, NC, ZR), (xb, NC, ZR)), ((xc, SC, ZR), (xd, SC, ZR)), ((RX, NC, ZR), (RX, SC, ZR))), cap="steel#5d6a73@0.3", wood="planks#4b5663@0.3", gutter=PIPE)
for f, nm, full, c in ((f_ne, "gable.ne", NY1 - NY0, NC - NY0), (f_nw, "gable.nw", NY1 - NY0, NY1 - NC), (f_se, "gable.se", SY1 - SY0, SC - SY0), (f_sw, "gable.sw", SY1 - SY0, SY1 - SC)):
    m = f.f.mesh(gable_wall(kit, f.f, nm, 0.0, full, E, ZR - 0.2, 3, CREAM, at=c, coping=None)[2]); m.box((c - 0.62, 0, 8.62), (c + 0.62, 0.05, 9.5), BRICK, "y-"); m.box((c - 0.42, 0.05, 8.76), (c + 0.42, 0.09, 9.38), BLUE, "y-"); [m.box((c - 0.36, 0.09, 8.8 + 0.09 * i), (c + 0.36, 0.12, 8.84 + 0.09 * i), FRAME, "y-") for i in range(6)]

from retama import inside, outside  # noqa: E402
inside(h, dorm, site); outside(h, dorm, site, f_m)


def far(m):
    ring = [(NX0, NY0), (NX0, NY1), (MX0, NY1), (MX0, SY0), (SX0, SY0), (SX0, SY1), (SX1, SY1), (SX1, SY0), (MX1, SY0), (MX1, NY1), (NX1, NY1), (NX1, NY0)]
    for p, w in zip(ring, ring[1:] + ring[:1]): m.quad((*p, -3.4), (*w, -3.4), (*w, E + 0.2), (*p, E + 0.2), CREAM, (p[1] - w[1], w[0] - p[0], 0))
    for z in (G, U):
        for i in range(10): x = nx(i + 0.5); m.quad((x - 1, NY0 - 0.03, z), (x + 1, NY0 - 0.03, z), (x + 1, NY0 - 0.03, z + 2.8), (x - 1, NY0 - 0.03, z + 2.8), BRICK, (0, -1, 0)); x = sx(i + 0.5); m.quad((x - 1, SY1 + 0.03, z), (x + 1, SY1 + 0.03, z), (x + 1, SY1 + 0.03, z + 2.8), (x - 1, SY1 + 0.03, z + 2.8), BRICK, (0, 1, 0))
    for sheet in SHEETS: m.face(sheet, METAL, (0, 0, 1))
    m.face([(-8.0, -7.7, 4.2), (-8.0, 7.5, 4.2), (-2.9, 7.5, 4.9), (-2.9, -7.7, 4.9)], METAL, (0, 0, 1))


kit.far.append(far)
OPEN = [[-3.1, NY1 + B5 + 0.4, G, -2.4, NY1 + 2 * B5 - 0.4, 3.9], [-3.1, NY1 + 3 * B5 + 0.4, G, -2.4, NY1 + 4 * B5 - 0.4, 3.9], [NX0 - 0.1, NC - 0.8, G, NX0 + 0.5, NC + 0.8, 3.7], [SX0 - 0.1, SC - 0.8, D, SX0 + 0.5, SC + 0.8, 0.6], [SX1 - 0.5, SC - 0.8, G, SX1 + 0.1, SC + 0.8, 3.7], [sx(5.5) - 0.8, SY1 - 0.5, D, sx(5.5) + 0.8, SY1 + 0.1, 0.6], [MX1 - 0.5, -6.8, G, MX1 + 0.1, -5.0, 3.7]]
site.write(storeys=3, open=[[round(v, 2) for v in o] for o in OPEN], clear=[[[-26, -2.2], [-7.4, -2.2], [-7.4, 2.2], [-26, 2.2]], [[-16.5, -6.5], [-2.9, -6.5], [-2.9, 6.5], [-16.5, 6.5]], [[-21.5, NC - 1.8], [NX0, NC - 1.8], [NX0, NC + 1.8], [-21.5, NC + 1.8]], [[-21.5, SC - 1.6], [SX0, SC - 1.6], [SX0, SC + 1.6], [-21.5, SC + 1.6]], [[SX1, SC - 1.6], [21.0, SC - 1.6], [21.0, SC + 1.6], [SX1, SC + 1.6]], [[0, SY1], [3.4, SY1], [3.4, 25], [0, 25]], [[MX1, -7.8], [18.5, -7.8], [18.5, -4], [MX1, -4]]]); kit.write()
