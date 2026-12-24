"""The building from more than 300 metres: walls, bands, dark holes, slot, terrace. Kept under 1,500 triangles."""
from plan import *
from skin import OUT, WALLS

HOLE, SHADE = "paint#3b3a38@0.1", "paint#5c5a55@0.2"


def shape(m):
    lines = {}
    for name, (f, k, o) in WALLS.items(): lines.setdefault(f.name, [f, set(), []]); lines[f.name][1].add(k); lines[f.name][2].append(o)
    for name, (f, ks, gaps) in lines.items():
        if name[0] == "h" or f.length < 0.8: continue
        out = (-f.dir[1], f.dir[0], 0); q = lambda s0, s1, z0, z1, d, mat: m.quad(f.point(s0, d, z0), f.point(s1, d, z0), f.point(s1, d, z1), f.point(s0, d, z1), mat, out)
        z0, z1 = Z[min(ks)] - 0.3, Z[max(ks) + 1] - 0.3; tower = min(ks) == 3; low = max(f.a[0], f.b[0]) < -19.1
        if tower: z1 = (LOW if low else Z[8]) + (1.1 if name[0] != "r" else -0.3)
        q(0, f.length, z0, z1, OUT, (LIME if name[0] == "r" else TAN) if tower else LIME if name in ("bse", "bsw") else SHEATH)
        if tower and name[0] != "r":
            for k in (4, 5): q(0, f.length, Z[k] - 0.6, Z[k] + 0.4, OUT + 0.06, BAND)
        seen = set()
        for o in gaps:
            if o and (key := round(o[0], 2), round(o[1], 1)) not in seen: seen.add(key); q(o[0], o[2], o[1], o[3], OUT + 0.04, HOLE)
    ring = lambda r, z, mat, up=1: [m.face([(x, y, z) for x, y in p], mat, (0, 0, up)) for p in cells(r, 60)]
    ring(clip(TOWER, -1, 0, 19.2), Z[8], "membrane#cfcabd@0.3"); ring(clip(TOWER, 1, 0, -19.2), LOW, "membrane#cfcabd@0.3"); ring(BASE, Z[3], CONC); ring(BASE, Z[3] - SLAB, SHADE, -1)
    for k in range(4, 9):  # the slot
        for y, n in ((4.6, 1), (-14.85, -1)): m.quad((-3.6, y, Z[k] - SLAB), (3.6, y, Z[k] - SLAB), (3.6, y, Z[k]), (-3.6, y, Z[k]), CONC, (0, n, 0))
    m.quad((-3.6, 0, Z[3]), (3.6, 0, Z[3]), (3.6, 0, Z[8]), (-3.6, 0, Z[8]), HOLE, (0, 1, 0)); m.quad((-3.6, -10, Z[3]), (3.6, -10, Z[3]), (3.6, -10, Z[8]), (-3.6, -10, Z[8]), HOLE, (0, -1, 0))
    m.quad((-19.2, -16, LOW), (-19.2, 8.9, LOW), (-19.2, 8.9, Z[8] + 1.1), (-19.2, -16, Z[8] + 1.1), TAN2, (-1, 0, 0))
    rim = [(33.4, -13.3), *CURVE]
    for a, b in zip(rim, rim[1:]): m.quad((*a, Z[3] - SLAB), (*b, Z[3] - SLAB), (*b, Z[3]), (*a, Z[3]), CONC, (b[1] - a[1], a[0] - b[0], 0))
    for a, b, n in (((8.6, 8.9), (27.1, 8.9), (0, 1, 0)), ((27.1, 8.9), (27.1, 2), (1, 0, 0)), ((27.1, 2), (33, 2), (0, 1, 0)), ((8.6, 17.4), (8.6, 8.9), (1, 0, 0))): m.quad((*a, Z[1]), (*b, Z[1]), (*b, Z[3]), (*a, Z[3]), LIME, n)
    for x, y in HALLWAY: m.tube((x, y, Z[1]), (x, y, Z[3]), 0.45, CONC, 5, caps=False)
    for x0, y0, x1, y1, z in ((-33.0, -12.0, -28.4, -4.0, LOW), (18.9, -26.1, 23.4, -17.6, Z[8])): m.box((x0, y0, z), (x1, y1, z + 2.7), "block#a7a298@0.2", "z-")


KIT.far.append(shape)
