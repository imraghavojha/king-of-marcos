"""The roof in the week before Christmas: the north end is finished, on the south end the roofers stopped halfway across.

From south-east to north: black vapour barrier, tan insulation boards, the first strips of new membrane, then finished roof
with its seams. Everything heavy stands on timber sleepers, so that it does not cut the membrane.
"""
import math

from plan import *
from lab import Frame
from props import PLASTIC, RED, WRAP, bucket, gangbox, machine, wrapped
from rooms import paving
from shell import LIFTS, carriers
from yard import solid, stack
import lab

T, TAR, NEW, SEAM = Z[8], "membrane#33322f@0.3", "membrane#d8d4c8@0.15", "membrane#8c877a@0.4"
FOAM, BLOCKWORK = "osb#c9a566@0.15", "block#a7a298@0.2"


def flat(x, y, points, mat, e, z=T):
    floor(8, x, y).face([(x + u, y + v, z + e) for u, v in points], mat, (0, 0, 1))


def blot(x, y, a, b, mat, e, n=11, z=T):
    """An uneven patch: a puddle, a stain."""
    flat(x, y, [(a * math.cos(i * math.tau / n) * (0.78 + 0.34 * roll("blot", x, i)), b * math.sin(i * math.tau / n) * (0.78 + 0.34 * roll("blot", y, i))) for i in range(n)], mat, e, z)


def puddle(x, y, a, b, z=T):
    """Rain that finds no drain: a dark wet edge and the water in it."""
    dark = y > 2.4 and x > 3.8
    if not dark: blot(x + 0.22 * a, y - 0.12 * b, a * 1.5, b * 1.35, "membrane#a29d8f@0.5", 0.014, 13, z); blot(x - 0.3 * a, y + 0.3 * b, a * 0.9, b * 1.2, "membrane#a29d8f@0.5", 0.0155, 9, z)
    blot(x, y, a, b, "granite#3a3c3d@0" if dark else "granite#7d7c75@0", 0.02, 13, z); blot(x + 0.7 * a, y - 0.4 * b, a * 0.55, b * 0.6, "granite#3a3c3d@0" if dark else "granite#7d7c75@0", 0.0215, 9, z)


def sleeper(m, x, y, long=1.2, along=0.0, z=T, high=0.14):
    F = Frame(x, y, along); F.box(m, (-long / 2, -0.06, z), (long / 2, 0.06, z + high), LUMBER, "z-")


def covering():
    """What lies on the slab, from the oldest layer to the newest."""
    paving(8, 3.9, 2.4, 26.9, 8.6, TAR, 1, 0.006)
    for i in range(7): x = 4.6 + 3.1 * i; paving(8, x, 2.4, x + 0.05, 8.6, "membrane#55524b@0.3", 1, 0.01)
    for i in range(18):  # insulation, laid in half bond and still open toward the east
        j, k = i % 9, i // 9; x = 3.95 + 2.5 * j + 1.25 * k
        if x > 25.6 or (k and roll("foam", i) < 0.4) or abs(x + 1.2 - 14.4) < 2.4: continue
        floor(8, x + 1.2, 1.4 + 1.25 * k).box((x, 0.9 + 1.25 * k, T), (x + 2.44, 2.1 + 1.25 * k, T + 0.07), FOAM, "z-")
    for i, x1 in enumerate((26.9, 21.4, 24.6, 15.2)): paving(8, 3.9, -7.0 + 2 * i, x1, -5.05 + 2 * i, NEW, 1, 0.009 + 0.002 * i)  # new strips, each stopped where its roll ran out
    for y in (-24.4, -22.4, -20.4, -16.4, -14.4, -12.4, -10.4, -8.4): paving(8, 3.9, y, 26.9, y + 0.05, SEAM, 1, 0.008)
    for y in (-14.0, -11.9, -9.8, -7.7, -5.6, -3.5, -1.4, 0.7, 2.8, 4.9, 7.0): paving(8, -19.0, y, -3.7 if y > 4.5 else 3.6, y + 0.05, SEAM, 1, 0.008)
    for x, y, w, d in ((21.2, -15.9, 1.0, 2.4), (21.2, -13.2, 1.0, 2.4), (18.6, -10.7, 2.4, 1.0), (15.8, -10.7, 2.4, 1.0), (-17.6, -10.0, 2.4, 1.0), (-14.6, -8.3, 2.4, 1.0), (-14.6, -4.6, 2.4, 1.0)): flat(x, y, [(-w / 2, -d / 2), (w / 2, -d / 2), (w / 2, d / 2), (-w / 2, d / 2)], "membrane#6f6c64@0.4", 0.024)  # walkway pads
    for x, y, a, b in ((-13.2, 3.4, 1.7, 0.8), (-6.2, -13.2, 1.3, 0.7), (-9.6, 0.4, 0.8, 0.5), (8.2, -16.0, 1.5, 0.9), (17.6, -13.6, 1.1, 0.6), (18.6, 5.8, 1.6, 0.7), (6.4, 7.0, 0.7, 0.5), (1.2, -1.2, 1.3, 0.6), (-1.6, -9.6, 0.9, 0.7)): puddle(x, y, a, b)
    puddle(-24.6, 3.0, 1.6, 0.9, LOW); puddle(-26.0, -13.4, 0.9, 0.6, LOW)
    for x, y in ((-12.0, 7.6), (-5.0, -14.6), (8.6, -25.0), (25.6, -11.8)):  # drains: a sump, a clamping ring, a strainer
        m = floor(8, x, y); blot(x, y, 0.42, 0.42, SEAM, 0.022, 8); m.tube((x, y, T), (x, y, T + 0.05), 0.19, DARK, 8); m.lathe([(0.13, 0.05), (0.12, 0.13), (0.0, 0.17)], (x, y, T), "steel#6d7074@0.4", 6)


def lifthead():
    """The motor house over the lift shafts. Its door is not hung yet; inside there is a beam and nothing on it."""
    (x0, y0, _, _), (_, _, x1, y1) = LIFTS; x0, y0, x1, y1 = x0 - 0.2, y0 - 0.2, x1 + 0.2, y1 + 0.2; top = T + 2.5; f = []
    for i, (a, b) in enumerate((((x1, y1), (x1, y0)), ((x1, y0), (x0, y0)), ((x0, y0), (x0, y1)), ((x0, y1), (x1, y1)))):
        w = Facade(KIT, f"lh{i}", a, b); L = w.length; o = (0.9, T, 2.2, T + 2.15) if i == 3 else None
        p = w.panel(f"lh.w{i}", 0, L, T, top, "block", 0.2, 8, opening=o, supports=carriers(8, [w.point(s, -0.1)[:2] for s in (0.4, L / 2, L - 0.4)], 0.8), need=0.4); f.append(p.name); m = w.mesh(p, True); arch = lab.Arch(1.55, 0.65, T + 2.15, "flat") if o else None
        m.pierced(0, L, T, top, 0, BLOCKWORK, arch, o and T); m.pierced(0, L, T, top, -0.2, BLOCKWORK, arch, o and T, -1)
        if o: m.reveal(arch, T, -0.2, 0, STUD); m.box((0.7, 0, T + 2.2), (2.4, 0.5, T + 2.26), GALV); m.box((3.6, 0, T + 1.0), (4.5, 0.05, T + 1.6), "paint#4c5459@0.2", "y-"); [m.box((3.65, 0.05, T + 1.08 + 0.1 * j), (4.45, 0.07, T + 1.12 + 0.1 * j), DARK, "y-") for j in range(5)]
        if i == 2:  # a ladder to its roof
            for u in (1.2, 1.62): m.beam((u, 0.16, T), (u, 0.16, T + 3.3), 0.04, 0.05, GALV, up=(0, 1, 0))
            for j in range(9): m.beam((1.2, 0.16, T + 0.3 + 0.3 * j), (1.62, 0.16, T + 0.3 + 0.3 * j), 0.03, 0.03, GALV, caps=False)
        if i == 0: m.upright([(0.0, T), (L, T), (L, T + 0.35), (0.0, T + 0.35)], 0.012, TAR)
    p = KIT.slab("lh.roof", x0 - 0.12, y0 - 0.12, x1 + 0.12, y1 + 0.12, top + 0.18, 0.18, "steelDeck", 9, "membrane#8f8a7d@0.4", GALV, kind="roof", edge=DARK, inside=True, supports=",".join(f), need=0.4); m = p.mesh((0, 0, 0), True)
    m.beam((x0 + 0.3, (y0 + y1) / 2, top - 0.12), (x1 - 0.3, (y0 + y1) / 2, top - 0.12), 0.12, 0.22, YELLOW); m.lathe([(0.2, 0.18), (0.2, 0.42), (0.34, 0.46), (0.3, 0.6), (0.0, 0.7)], (x1 - 0.9, y0 + 0.9, top), GALV, 8)


def condenser(name, x, y, turn):
    """An outdoor unit on two sleepers, its fan on top."""
    p, m = solid(name, (x, y), (0.95, 0.95, 1.15), turn=turn, k=8, health=300); C = "paint#c2c5bf@0.25"
    for v in (-0.32, 0.32): m.box((-0.62, v - 0.06, 0), (0.62, v + 0.06, 0.14), LUMBER, "z-")
    m.box((-0.44, -0.44, 0.14), (0.44, 0.44, 1.1), C, "z-"); m.tube((0, 0, 1.1), (0, 0, 1.15), 0.37, DARK, 10); m.tube((0, 0, 1.15), (0, 0, 1.17), 0.1, GALV, 6)
    for a in range(3): m.beam((-0.37 * math.cos(a * 1.05), -0.37 * math.sin(a * 1.05), 1.165), (0.37 * math.cos(a * 1.05), 0.37 * math.sin(a * 1.05), 1.165), 0.02, 0.01, GALV, caps=False)
    for j in range(5):
        for s in (-1, 1): m.upright([(-0.4, 0.26 + 0.15 * j), (0.4, 0.26 + 0.15 * j), (0.4, 0.34 + 0.15 * j), (-0.4, 0.34 + 0.15 * j)], 0.443 * s, "paint#5d605d@0.35", s)


def gear():
    """The machines, and what joins them."""
    machine("rtu0", 8, 14.6, -8.0, 0.0, (4.6, 2.2, 1.9), "paint#b9bdb9@0.2"); wrapped("rtu1", 8, 14.4, 1.0, 0.0, (4.4, 2.1, 1.8)); wrapped("rtu2", 8, -11.4, -5.6, 1.57, (3.0, 1.8, 1.6))
    for i in range(4): condenser(f"cond{i}", -17.2 + 1.5 * i, -1.6, 0.03 * (i - 1))
    way = [(-17.2, -2.55), (-4.6, -2.55), (-4.6, -5.4), (-1.6, -5.4)]  # their pipes, wrapped in black foam, to the curb in the middle
    for a, b in zip(way, way[1:]):
        L = math.dist(a, b); d = ((b[0] - a[0]) / L, (b[1] - a[1]) / L); n = max(1, round(L / 2.4))
        for o, r in ((-0.09, 0.05), (0.07, 0.035)):
            for i in range(n): p, q = [(a[0] + d[0] * L * t - d[1] * o, a[1] + d[1] * L * t + d[0] * o) for t in (i / n, (i + 1) / n)]; floor(8, *p).tube((*p, T + 0.14 + r), (*q, T + 0.14 + r), r, DARK if r > 0.04 else "paint#4d4f50@0.2", 6, caps=False)
        for i in range(n): x, y = a[0] + d[0] * L * (i + 0.5) / n, a[1] + d[1] * L * (i + 0.5) / n; sleeper(floor(8, x, y), x, y, 0.6, math.atan2(d[1], d[0]) + math.pi / 2)
    for i, (u0, u1) in enumerate(((8.9, 12.2), (5.6, 8.9))):  # square duct from the big machine, waist high
        c = (u0 + u1) / 2; p, m = solid(f"duct8.{i}", (c, -8.0), (u1 - u0, 0.9, 1.1), k=8, health=200); w = (u1 - u0) / 2; m.beam((-w, 0, 0.72), (w, 0, 0.72), 0.86, 0.72, "steel#b4babd@0.15", caps=False)
        for u in (-w, 0.0): m.beam((u, 0, 0.72), (u + 0.05, 0, 0.72), 0.94, 0.8, GALV)
        for u in (-w * 0.6, w * 0.6): m.box((u - 0.06, -0.6, 0), (u + 0.06, 0.6, 0.14), LUMBER, "z-"); [m.box((u - 0.03, v - 0.03, 0.14), (u + 0.03, v + 0.03, 0.36), GALV, "z- z+") for v in (-0.35, 0.35)]
    p, m = solid("duct8.down", (5.05, -8.0), (1.1, 1.1, 1.15), k=8, health=200); m.box((-0.5, -0.47, 0), (0.55, 0.47, 1.12), "steel#b4babd@0.15", "z-"); m.box((-0.56, -0.53, 0), (0.6, 0.53, 0.3), GALV, "z-")
    for i, (x, y, w, d) in enumerate(((21.2, -9.0, 1.4, 1.4), (0.0, -6.0, 2.6, 1.6), (-7.0, -10.8, 1.2, 1.2), (9.4, -4.4, 1.2, 1.2))): p, m = solid(f"curb{i}", (x, y), (w, d, 0.5), "metalSheet", k=8); m.box((-w / 2, -d / 2, 0), (w / 2, d / 2, 0.42), GALV, "z-"); m.box((-w / 2 - 0.04, -d / 2 - 0.04, 0.42), (w / 2 + 0.04, d / 2 + 0.04, 0.5), PLY)
    for i, (x, y) in enumerate(((21.2, -9.0), (-7.0, -10.8), (-16.8, 6.4), (6.2, -18.6))):  # mushroom fans, two of them on the curbs
        z = 0.5 if i < 2 else 0.35; m = floor(8, x, y)
        if i > 1: Frame(x, y, 0).box(m, (-0.4, -0.4, T), (0.4, 0.4, T + 0.35), GALV, "z-")
        m.lathe([(0.26, z), (0.26, z + 0.22), (0.5, z + 0.24), (0.46, z + 0.42), (0.2, z + 0.56), (0.0, z + 0.58)], (x, y, T), "steel#9da2a3@0.25", 9)
    for x, y in ((3.0, -10.0), (12.0, -13.0), (25.0, 0.0), (-6.0, 1.0), (-17.0, -8.6), (-15.2, -9.9), (4.9, -12.0), (4.9, -14.6)):  # plain vents, in their boots
        h = 0.45 + 0.35 * roll("vent", x); m = floor(8, x, y); m.tube((x, y, T), (x, y, T + h), 0.07, "paint#d8d6cc@0.25", 7); m.tube((x, y, T), (x, y, T + 0.1), 0.2, "membrane#7d786c@0.3", 8, 0.1)
    for x, y, a in ((-8.2, -8.0, 0.4), (24.8, -8.6, 2.0), (10.2, -22.6, 1.2)):  # goosenecks
        m = floor(8, x, y); F = Frame(x, y, a); q = [F(0, 0, T), F(0, 0, T + 0.75), F(0.1, 0, T + 0.93), F(0.3, 0, T + 0.95), F(0.42, 0, T + 0.78)]
        for i, (s, t) in enumerate(zip(q, q[1:])): m.tube(s, t, 0.11, GALV, 7, caps=i == 3)
    for x, y in ((26.7, 8.5), (26.7, -2.0), (26.7, -12.9), (3.9, 8.5), (23.1, -26.1), (4.0, -26.1), (-4.0, 8.5), (-18.8, 8.5), (-4.0, -15.6), (-18.8, -15.6)): floor(8, x, y).beam((x, y, T + 1.0), (x, y, T + 1.75), 0.018, 0.018, "steel#a8794a@0.2", caps=False)  # lightning rods along the parapet


def roll_(m, a, b, r, z, mat=TAR): m.tube((*a, z), (*b, z), r, mat, 9); [m.tube((a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, z), (a[0] + (b[0] - a[0]) * (t + 0.02), a[1] + (b[1] - a[1]) * (t + 0.02), z), r * 0.4, PLASTIC, 6) for t in (-0.01, 0.99)]


def bottle(m, x, y, z, mat=RED): m.lathe([(0.15, 0.0), (0.15, 0.62), (0.05, 0.74), (0.05, 0.86), (0.0, 0.86)], (x, y, z), mat, 8)


def roofers():
    """Where they stopped: a strip half rolled out, torch and bottles, rolls on a pallet and loose, boards under a tarpaulin."""
    m = floor(8, 17, -0.6); roll_(m, (15.45, -0.95), (15.45, 0.9), 0.19, T + 0.2, NEW); m.quad((13.9, 2.25, T + 0.075), (15.4, 2.25, T + 0.075), (15.4, 3.2, T + 0.012), (13.9, 3.2, T + 0.012), NEW, (0, 0, 1))
    p, m = solid("rolls8", (18.6, 3.6), (1.25, 1.25, 1.15), "studBrick", 0.1, k=8)
    for v in (-0.45, 0, 0.45): m.box((-0.6, v - 0.05, 0), (0.6, v + 0.05, 0.13), LUMBER, "z-")
    for i in range(9):
        if i == 5: continue
        u, v = -0.4 + 0.4 * (i % 3), -0.4 + 0.4 * (i // 3); m.tube((u, v, 0.13), (u, v, 1.13), 0.185, TAR if i % 4 else "membrane#5b5a55@0.2", 9); m.tube((u, v, 0.5), (u, v, 0.66), 0.188, ("paint#c23b2a@0.1", "paint#d9d3c2@0.1")[i % 2], 9, caps=False)
    for x, y, a in ((9.7, 4.3, 0.0), (10.1, 4.4, 0.04), (9.9, 4.35, 0.02), (21.0, 7.4, 1.2), (7.4, 1.9, 0.5)):  # loose rolls, three of them stacked
        F = Frame(x, y, a); z = T + (0.47 if x == 9.9 else 0.17); roll_(floor(8, x, y), F(0, -0.5), F(0, 0.5), 0.17, z)
    m = floor(8, 16.8, 3.0)
    for i, (x, y) in enumerate(((16.6, 4.4), (16.95, 4.55), (16.5, 4.85))): bottle(m, x, y, T, RED if i else "paint#c9ccc8@0.2")
    hose = [(16.6, 4.4, T + 0.8), (16.2, 4.0, T + 0.04), (15.6, 4.3, T + 0.03), (15.0, 3.7, T + 0.03), (14.6, 3.6, T + 0.03)]
    for a, b in zip(hose, hose[1:]): m.beam(a, b, 0.025, 0.025, ORANGE, caps=False)
    m.beam((14.6, 3.6, T + 0.04), (13.8, 3.4, T + 0.12), 0.03, 0.03, GALV); m.tube((13.8, 3.4, T + 0.12), (13.62, 3.36, T + 0.1), 0.05, "steel#7d6a4c@0.4", 6)
    stack("in8a", 22.6, 4.6, 0.2, "board", 1.4, k=8); stack("in8c", -8.0, 4.8, 0.1, "board", 1.3, k=8); stack("in8b", 6.8, 5.0, 0.0, "board", 1.1, k=8); stack("in8d", 23.8, -5.4, 1.5, "board", 1.0, k=8)
    for x, y, a, h in ((22.6, 4.6, 0.2, 1.4), (-8.0, 4.8, 0.1, 1.3)):  # blue tarpaulins, weighted down
        F = Frame(x, y, a); m = floor(8, x, y); w, d = 1.3, 0.7; low = [0.35, 0.7, 0.45, 0.9]; c = [(-w, -d), (w, -d), (w, d), (-w, d)]; tarp = "canvas#3f6f9e@0.25"
        m.face([F(u * 0.97, v * 0.95, T + h + 0.02) for u, v in c], tarp, (0, 0, 1))
        for i in range(4): (u, v), (s, t) = c[i], c[(i + 1) % 4]; m.face([F(u * 1.03, v * 1.05, T + low[i]), F(s * 1.03, t * 1.05, T + low[(i + 1) % 4]), F(s * 0.97, t * 0.95, T + h + 0.02), F(u * 0.97, v * 0.95, T + h + 0.02)], tarp, F.way(u + s, v + t))
        for u, v in ((-0.8, 0.3), (0.7, -0.3), (0.9, 0.4)): F.box(m, (u - 0.2, v - 0.1, T + h + 0.02), (u + 0.2, v + 0.1, T + h + 0.22), "block#a9a49a@0.2", "z-")
    stack("sk8", 6.0, -13.2, 0.0, "stone", 1.0, k=8); stack("pv8", 8.2, -21.6, 0.1, "stone", 1.1, k=8); stack("bl8", -14.8, -12.4, 0.0, "sacks", 1.0, k=8); gangbox("g8", 8, -15.8, 3.8, 0.4); bucket(8, 10.8, 6.6, 3); bucket(8, 19.9, 1.6, 2); bucket(8, -12.6, -13.4, 2)
    for i in range(5): u = 17.6 + 0.5 * roll("cut", i) * 6; flat(u, 6.6 + roll("cut", i, 1) * 1.4, [(-0.4, -0.1), (0.3, -0.16), (0.36, 0.12), (-0.3, 0.15)], (NEW, FOAM, NEW)[i % 3], 0.02 + 0.003 * i)


def crane():
    """A small roof hoist on the James Street side, with counterweights: how the rolls came up."""
    x, y = -12.6, -15.2; F = Frame(x, y, -math.pi / 2); p, m = solid("hoist8", F(-0.9, 0), (1.0, 0.8, 0.75), "concrete", -math.pi / 2, k=8, health=700); m.box((-0.5, -0.4, 0), (0.5, 0.4, 0.7), CONC, "z-"); m = floor(8, *F(-0.4, 0))
    m.beam(F(-1.3, 0, T + 0.78), F(0.1, 0, T + 0.78), 0.1, 0.1, YELLOW); m.beam(F(-0.2, 0, T), F(-0.2, 0, T + 2.3), 0.1, 0.1, YELLOW, up=(1, 0, 0)); m.beam(F(-1.2, 0, T + 0.8), F(-0.2, 0, T + 2.25), 0.06, 0.06, YELLOW, caps=False); m.beam(F(-0.5, 0, T + 2.3), F(1.7, 0, T + 2.45), 0.09, 0.12, YELLOW); m.beam(F(-0.2, 0, T + 1.3), F(0.9, 0, T + 2.36), 0.06, 0.06, YELLOW, caps=False)
    m.tube(F(1.6, -0.04, T + 2.36), F(1.6, 0.04, T + 2.36), 0.1, DARK, 8); m.beam(F(1.6, 0, T + 2.3), F(1.6, 0, T + 0.6), 0.012, 0.012, DARK, up=(1, 0, 0), caps=False); m.box((F(1.6, 0)[0] - 0.12, F(1.6, 0)[1] - 0.08, T + 0.42), (F(1.6, 0)[0] + 0.12, F(1.6, 0)[1] + 0.08, T + 0.62), RED)


def everything(): covering(); lifthead(); gear(); roofers(); crane()
