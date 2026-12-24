"""Step four, begun early because the outside looks wrong without it: gravel, fence, the wall being cast, skips, machines."""
import math

from lab import Frame
from plan import *
from shell import FILL, YELLOW, carriers, outside, rail, ramp
import shell

SITE = [(-38, -30), (39.6, -30), (39.6, 10.5), (36.2, 24), (30.4, 24.6), (27, 31), (23, 35), (16, 33.8), (9, 36), (2.3, 31.8), (-4.8, 25.8), (-12.6, 21.8), (-20.4, 18.2), (-27.2, 12.9), (-33, 8.5), (-38, 5)]
OPENED = [(33.3, -13.2), (37.55, -13.2), (37.55, 60), (-3.4, 60), (-3.4, 9)]  # here the ground stays as it was dug; elsewhere it was filled again
STEELGREEN, NET, SCREEN = "paint#1e3b30@0.25", "canvas#e8641a@0.1", "canvas#2f4a3c@0.25"
PADS = []


def level(x, y): return land(x, y, AFTER if inside(OPENED, x, y) else NODES) + 0.04


def pads():
    """Buried blocks that nothing can break: the gravel, the fence and the loose things of the yard hang on them."""
    for i, x in enumerate(range(-34, 41, 12)):
        for j, y in enumerate(range(-26, 35, 12)):
            if not inside(grow(SITE, 5), x, y) or inside(grow(BASE, 0.6), x, y): continue
            top = min(land(x + a, y + b, AFTER) for a in (-1, 0, 1) for b in (-1, 0, 1)) - 0.5; foot = min(0.3, top - 0.6)
            PADS.append((x, y, KIT.panel(f"pad{len(PADS)}", "column", "concrete", (x, y, (top + foot) / 2), 0, 0, (0.8, top - foot, 0.8), 0, health=65535)))


def pad(x, y): return min(PADS, key=lambda p: math.dist(p[:2], (x, y)))[2]


def gravel():
    hull = [h if area2(h) > 0 else h[::-1] for h in cells(SITE, 90)]
    for old, new in zip(triangles(NODES), triangles(AFTER)):
        c = (sum(p[0] for p in old) / 3, sum(p[1] for p in old) / 3)
        if not inside(grow(SITE, 3), *c): continue
        for nodes, open_ in ((new, True), (old, False)):
            flat = [p[:2] for p in nodes]
            if area2(flat) < 0: nodes, flat = nodes[::-1], flat[::-1]
            det = area2(flat) * 2; (ax, ay, az), (bx, by, bz), (cx, cy, cz) = nodes
            at = lambda x, y: ((bx - x) * (cy - y) - (cx - x) * (by - y)) / det * az + ((cx - x) * (ay - y) - (ax - x) * (cy - y)) / det * bz + ((ax - x) * (by - y) - (bx - x) * (ay - y)) / det * cz + 0.04
            if open_:
                row = [flat]
                for e in range(len(OPENED)): (px, py), (qx, qy) = OPENED[e], OPENED[(e + 1) % len(OPENED)]; a, b = qy - py, px - qx; row = [clip(r, a, b, a * px + b * py) for r in row if len(r) > 2]
            else: row = without(flat, OPENED)
            for r in row:
                for h in hull:
                    part = r
                    for (px, py), (qx, qy) in zip(h, h[1:] + h[:1]):
                        if len(part) > 2: a, b = qy - py, px - qx; part = clip(part, a, b, a * px + b * py)
                    if len(part) < 3 or abs(area2(part)) < 2e-3: continue
                    for q in outside(part):
                        if len(q) > 2 and abs(area2(q)) > 2e-3: pad(*c).mesh((0, 0, 0)).face([(x, y, at(x, y)) for x, y in q], GRAVEL, (0, 0, 1))


def solid(name, at, size, build="metalSheet", turn=0.0, kind="parapet", up=0.0, health=None, set_=None, z=None, k=None):
    """Something that stands on the gravel, or on floor k, and stops people and bullets. Returns its panel and a mesh from its foot."""
    x, y = at; w, d, h = size; z = z if z is not None else level(x, y) if k is None else Z[k]
    if k is not None:
        p = KIT.panel(name, kind, build, (x, y, z + up + h / 2), turn, 0, (w, h, d), max(k, 1), supports=carriers(k, [at], 1.0), need=0.4, health=health, set=set_); return p, p.mesh((x, y, z), True)
    p = KIT.panel(name, kind, build, (x, y, z + up + h / 2), turn, 0, (w, h, d), 1, supports=pad(x, y).name, need=0.1, health=health, set=set_); return p, p.mesh((x, y, z))


def fence():
    """Site fence on concrete feet: wire, green cloth or orange netting. Six gaps, because this is where the way in is."""
    gaps = [(33.3, 24.3), (19, 34.3), (-1.2, 28.8), (-29.4, 11.2), (-38, -12), (30, -30), (-9.6, -30)]; n = 0
    for a, b in zip(SITE, SITE[1:] + SITE[:1]):
        L = math.dist(a, b); m = max(1, round(L / 3.9)); d = ((b[0] - a[0]) / L, (b[1] - a[1]) / L); turn = math.atan2(d[1], d[0])
        for i in range(m):
            x, y = a[0] + d[0] * L * (i + 0.5) / m, a[1] + d[1] * L * (i + 0.5) / m; w = L / m
            if min(math.dist((x, y), g) for g in gaps) < 2.0: continue
            lean = 0.0; look = roll("fence", n); n += 1; look = 0.6 if x > 14 and y > 11 else look  # bare wire before the hall: the street sees in
            x0, x1 = (x - d[0] * w / 2, y - d[1] * w / 2), (x + d[0] * w / 2, y + d[1] * w / 2); z0, z1 = level(*x0), level(*x1); lo, hi = min(z0, z1), max(z0, z1)
            p = KIT.panel(f"fence{n}", "rail", "railing", (x, y, (lo + hi) / 2 + 0.95), turn, 0, (w, 1.9 + hi - lo, 0.05), 1, supports=pad(x, y).name, need=0.1, outline=None if hi - lo < 0.05 else [-w / 2, z0 - (lo + hi) / 2 - 0.95, w / 2, z1 - (lo + hi) / 2 - 0.95, w / 2, z1 - (lo + hi) / 2 + 0.95, -w / 2, z0 - (lo + hi) / 2 + 0.95]); m_ = p.mesh((x, y, 0)); q = lambda t, h: (-w / 2 + w * t, 0, z0 + (z1 - z0) * t + h)
            for t in (0.012, 0.988): m_.beam(q(t, 0), q(t, 1.92), 0.045, 0.045, GALV, up=(0, 1, 0), caps=False)
            for h in (0.12, 1.88): m_.beam(q(0, h), q(1, h), 0.035, 0.035, GALV, caps=False)
            m_.box((-w / 2 - 0.34, -0.12, z0), (-w / 2 + 0.34, 0.12, z0 + 0.14), CONC, "z-")
            if look < 0.42 or look > 0.86:
                top = 1.84 if look < 0.42 else 1.15; mat = SCREEN if look < 0.42 else NET
                for o in (1, -1): m_.face([(*q(0.02, 0.16)[:1], 0.006 * o, q(0.02, 0.16)[2]), (q(0.98, 0.16)[0], 0.006 * o, q(0.98, 0.16)[2]), (q(0.98, top)[0], 0.006 * o, q(0.98, top)[2]), (q(0.02, top)[0], 0.006 * o, q(0.02, top)[2])], mat, (0, o, 0))
            if look >= 0.42:
                for h in (0.7, 1.3): m_.beam(q(0.01, h), q(0.99, h), 0.008, 0.008, GALV, caps=False)
                for t in (0.5,): m_.beam(q(t, 0.12), q(t, 1.88), 0.008, 0.008, GALV, up=(0, 1, 0), caps=False)


def banks():
    """The finished walls that hold the hill back on the south side of the yard."""
    runs = [((33.42, -13.2), (37.55, -13.2), 1), ((37.55, -13.2), (37.55, 13.0), 6)]
    for r, (a, b, n) in enumerate(runs):
        d = ((b[0] - a[0]) / n, (b[1] - a[1]) / n); L = math.hypot(*d)
        for i in range(n):
            p0, p1 = (a[0] + d[0] * i, a[1] + d[1] * i), (a[0] + d[0] * (i + 1), a[1] + d[1] * (i + 1)); back = (0, -0.8) if r == 0 else (0.8, 0); top = max(land(p[0] + back[0], p[1] + back[1]) for p in (p0, p1)) + 0.45
            q = KIT.panel(f"bank{r}.{i}", "wall", "concrete", ((p0[0] + p1[0]) / 2, (p0[1] + p1[1]) / 2, (top - 4.4) / 2), math.atan2(d[1], d[0]), 0, (L, top + 4.4, 0.3), 0, health=6000); m = q.mesh((*p0, 0)); m.box((0, -0.15, -3.6), (L, 0.15, top), CONC, "z-" + (" x-" if i else ""))
            for o in (1, -1):
                for u in (0.25, 0.75):
                    for v in (0.7, 1.9): m.upright([(L * u - 0.035, top - v - 0.035), (L * u + 0.035, top - v - 0.035), (L * u + 0.035, top - v + 0.035), (L * u - 0.035, top - v + 0.035)], 0.153 * o, DARK, o)
            if top > -1.6: rail(f"bankrail{r}.{i}", p0, p1, top, 1, q.name)


def bars(m, x0, x1, z0, z1, y, step=0.3, rows=7, hook=True):
    """A mat of rusty rebar."""
    n = round((x1 - x0) / step)
    for i in range(n + 1): x = x0 + (x1 - x0) * i / n; h = z1 - 0.25 * roll("bar", round(x0 * 7), i); m.tube((x, y, z0), (x, y, h), 0.011, RUST, 3, caps=False)
    for i in range(rows): z = z0 + 0.25 + (z1 - z0 - 0.6) * i / (rows - 1); m.tube((x0 - 0.1, y + 0.02, z), (x1 + 0.1, y + 0.02, z), 0.009, RUST, 3, caps=False)


def casting():
    """The wall in front of the hall, from left to right: steel form, poured, shuttered on props, bare rebar."""
    a, b = (8.8, 26.2), (27.6, 20.8); L = math.dist(a, b); F = Frame(*a, math.atan2(b[1] - a[1], b[0] - a[0])); z = min(level(*F(L * t, 0)) for t in (0, 0.25, 0.5, 0.75, 1)); turn = F.angle
    def part(name, u0, u1, h, thick, build, kind="wall", v=0.0, up=0.0, health=None):
        c = F((u0 + u1) / 2, v); p = KIT.panel(name, kind, build, (*c, z + up + h / 2 - (0.4 if not up else 0)), turn, 0, (u1 - u0, h + (0.8 if not up else 0), thick), 1 if up else 0, supports=pad(*c).name if up else None, health=health); return p, p.mesh((*a, z))
    for i in range(4):
        u0, u1 = L * i / 4, L * (i + 1) / 4; p, m = part(f"cast.base{i}", u0, u1, 0.42, 1.5, "concrete", "parapet", health=4000); m.box((u0, -0.75, -0.5), (u1, 0.75, 0.42), CONC, "z- x- x+" if 0 < i < 3 else "z- x+" if i == 0 else "z- x-")
    U = 0.42
    p, m = part("cast.steel", 0.3, 3.3, 3.3, 0.42, "metalSheet", up=U, health=500); m.box((0.3, -0.21, U), (3.3, 0.21, U + 3.3), STEELGREEN, "z-")
    for i in range(6): x = 0.36 + i * 0.576; [m.box((x - 0.03, s * 0.21, U), (x + 0.03, s * 0.33, U + 3.3), STEELGREEN, "z- " + ("y-" if s > 0 else "y+")) for s in (1, -1)]
    for h in (0.3, 1.2, 2.1, 3.0): [m.box((0.3, s * 0.33, U + h - 0.05), (3.3, s * 0.41, U + h + 0.05), STEELGREEN, "y-" if s > 0 else "y+") for s in (1, -1)]
    p, m = part("cast.done", 3.3, 7.6, 2.5, 0.35, "concrete", up=U); m.box((3.3, -0.175, U), (7.6, 0.175, U + 2.5), WET, "z- x-"); bars(m, 3.5, 7.5, U + 2.5, U + 3.0, 0.1, 0.3, 2)
    for u in (4.2, 5.5, 6.8):
        for h in (0.6, 1.7): [m.upright([(u - 0.03, U + h - 0.03), (u + 0.03, U + h - 0.03), (u + 0.03, U + h + 0.03), (u - 0.03, U + h + 0.03)], 0.178 * o, DARK, o) for o in (1, -1)]
    p, m = part("cast.form", 7.6, 12.6, 2.6, 0.4, "woodDoor", up=U, health=300)
    m.box((7.6, -0.2, U), (12.6, 0.2, U + 2.6), PLY, "z-"); bars(m, 7.7, 12.5, U + 2.6, U + 3.1, 0.05, 0.3, 2)
    for h in (0.35, 1.1, 1.85, 2.45): [m.box((7.55, s * 0.2, U + h - 0.05), (12.65, s * 0.3, U + h + 0.05), LUMBER, "y-" if s > 0 else "y+") for s in (1, -1)]
    for u in (8.2, 9.6, 11.0, 12.2):
        for s in (1, -1): m.beam((u, s * 0.3, U + 2.0), (u, s * 1.9, -0.05), 0.055, 0.055, GALV, up=(1, 0, 0)); m.beam((u, s * 0.3, U + 0.5), (u, s * 1.9, 0.0), 0.04, 0.04, GALV, up=(1, 0, 0), caps=False); m.box((u - 0.12, s * 1.9 - 0.12, -0.08), (u + 0.12, s * 1.9 + 0.12, 0.02), GALV, "z-")
    for i, (u0, u1) in enumerate(((12.8, 16.0), (16.0, L - 0.2))):
        p, m = part(f"cast.bars{i}", u0, u1, 3.0, 0.24, "railing", "rail", up=U, health=120); bars(m, u0 + 0.05, u1 - 0.05, U, U + 3.05, 0.1); bars(m, u0 + 0.05, u1 - 0.05, U, U + 2.9, -0.1, 0.6, 3)


def centring():
    """Where the wide low arch will stand: two footings, and the timber it will be poured over."""
    F = Frame(16.4, 20.6, -0.24); half, rise, n = 4.6, 2.0, 6; z = level(16.4, 20.6); arc = [(half * -math.cos(math.pi * i / n), rise * math.sin(math.pi * i / n)) for i in range(n + 1)]
    for i, s in enumerate((-1, 1)):
        c = F(s * (half + 0.55), 0); p = KIT.panel(f"arch.foot{i}", "parapet", "concrete", (*c, z + 0.1), F.angle, 0, (1.0, 1.2, 1.6), 0, health=3000); m = p.mesh((*c, z)); m.box((-0.5, -0.8, -0.5), (0.5, 0.8, 0.7), CONC, "z-")
        for u in (-0.35, 0, 0.35):
            for v in (-0.6, -0.2, 0.2, 0.6): m.tube((u, v, 0.7), (u - s * 0.1, v, 1.5 + 0.2 * roll("arch", i, u, v)), 0.012, RUST, 3, caps=False)
    legs = []
    for i, u in enumerate((-2.3, 0.0, 2.3)):
        h = rise * math.sqrt(1 - (u / half) ** 2) - 0.12; c = F(u, 0); p = KIT.panel(f"arch.leg{i}", "wall", "studSiding", (*c, z + h / 2 - 0.2), F.angle + math.pi / 2, 0, (1.4, h + 0.4, 0.1), 0, health=160); m = p.mesh((*c, z)); legs.append(p.name)
        for v in (-0.65, 0, 0.65): m.box((v - 0.045, -0.045, -0.2), (v + 0.045, 0.045, h), LUMBER, "z-")
        m.beam((-0.65, 0.05, 0.2), (0.65, 0.05, h - 0.1), 0.03, 0.09, LUMBER); m.beam((-0.65, -0.05, h - 0.1), (0.65, -0.05, 0.2), 0.03, 0.09, LUMBER)
    for i in range(n):
        (u0, h0), (u1, h1) = arc[i], arc[i + 1]; near = [["arch.foot0", legs[0]], [legs[0]], [legs[0], legs[1]], [legs[1], legs[2]], [legs[2]], [legs[2], "arch.foot1"]][i]
        c = [F(u0, -0.7, z + h0), F(u1, -0.7, z + h1), F(u1, 0.7, z + h1), F(u0, 0.7, z + h0)]; steep = abs(h1 - h0) > abs(u1 - u0); p = tilted(f"arch.top{i}", c, 0.1, "woodFloor", 1, "roof", supports=",".join(near), need=0.4); m = into(p, False)
        m.face(c, PLY, (0, 0, 1)); m.face([(x, y, w - 0.04) for x, y, w in c], LUMBER, (0, 0, -1))
        for v in (-0.62, 0.62): m.beam(F(u0, v, z + h0 - 0.12), F(u1, v, z + h1 - 0.12), 0.05, 0.2, LUMBER)


def skip(name, x, y, turn, full=0.8, seed=1):
    """A blue open skip: four sides and a floor, high enough to hide in."""
    F = Frame(x, y, turn); z = max(level(*F(u, v)) for u in (-2.6, 0, 2.6) for v in (-1, 1)) + 0.02; w, d, h = 2.8, 1.15, 1.75; s = pad(x, y).name
    c = F(0, 0); p = KIT.panel(f"{name}.floor", "floor", "metalSheet", (*c, z + 0.12), turn, 0, (w * 2, d * 2, 0.16), 1, supports=s, need=0.1, health=900); m = p.mesh(); m.box((-w, -d, -0.08), (w, d, 0.08), BLUE, "z-")
    for i, (u, v, l, a) in enumerate(((0, d, w, 0), (0, -d, w, 0), (w, 0, d, math.pi / 2), (-w, 0, d, math.pi / 2))):
        q = KIT.panel(f"{name}.{i}", "parapet", "metalSheet", (*F(u, v), z + 0.2 + h / 2), turn + a, 0, (l * 2, h, 0.09), 1, supports=p.name, need=0.1, health=500); g = q.mesh(); g.box((-l, -0.03, -h / 2 - 0.1), (l, 0.03, h / 2), BLUE, "z-"); g.box((-l - 0.03, -0.07, h / 2 - 0.12), (l + 0.03, 0.07, h / 2), BLUE)
        k = 5 if l > 2 else 2; o = 1 if i in (0, 3) else -1
        for j in range(k + 1): t = -l + 2 * l * j / k; g.box((t - 0.05, 0.03 * o, -h / 2 - 0.05), (t + 0.05, 0.1 * o, h / 2 - 0.12), "paint#174a85@0.3", "y-" if o > 0 else "y+")
    if full:  # what comes down the chute: board, studs, sacks
        for j in range(16):
            u, v = (roll(seed, j, 1) - 0.5) * 3.7, (roll(seed, j, 2) - 0.5) * 1.5; t = roll(seed, j, 3) * math.pi; e = 0.35 + roll(seed, j, 4) * 0.5; lift = 0.1 + full * roll(seed, j, 5) * 0.8; mat = (BOARD, LUMBER, OSB, STUD, "canvas#a39c8c@0.3", PLY)[j % 6]
            dx, dy = math.cos(t) * e, math.sin(t) * e; k = 0.12 + 0.3 * (j % 3 == 0); m.beam((u - dx, v - dy * 0.6, lift), (u + dx, v + dy * 0.6, lift + 0.35 * (roll(seed, j, 6) - 0.3)), k, 0.05 if j % 4 else 0.3, mat)
    return z


def wheel(m, x, y, r, w, side):
    m.tube((x, y - w / 2, r), (x, y + w / 2, r), r, "paint#1b1b1c@0.3", 12); m.tube((x, y + side * w / 2, r), (x, y + side * (w / 2 + 0.02), r), r * 0.55, "steel#c4c6c4@0.3", 10)


def loader(x, y, turn):
    """A small orange skid loader with its bucket down."""
    p, m = solid("loader", (x, y), (2.5, 1.5, 1.95), turn=turn, health=900); O = "paint#e8591a@0.2"
    m.box((-1.25, -0.5, 0.32), (0.7, 0.5, 1.05), O); m.box((-1.3, -0.62, 0.75), (-0.75, 0.62, 1.45), O); m.box((-0.75, -0.46, 1.05), (0.45, 0.46, 1.95), DARK, "z-")
    for s in (1, -1):
        for u in (-0.75, 0.3): wheel(m, u, s * 0.62, 0.38, 0.24, s)
        m.beam((-1.0, s * 0.62, 1.5), (0.95, s * 0.62, 0.95), 0.1, 0.16, O); m.beam((0.95, s * 0.62, 0.98), (1.2, s * 0.62, 0.3), 0.1, 0.16, O); m.quad((-0.6, s * 0.462, 1.15), (0.3, s * 0.462, 1.15), (0.3, s * 0.462, 1.85), (-0.6, s * 0.462, 1.85), "paint#5b6a70@0.1", (0, s, 0))
    b, g = solid("loader.bucket", Frame(x, y, turn)(1.75, 0), (0.8, 1.7, 0.7), turn=turn, health=500); g.box((-0.4, -0.85, 0.02), (0.4, 0.85, 0.08), DARK, "z-"); g.box((-0.4, -0.85, 0.08), (-0.32, 0.85, 0.7), DARK, "z-"); g.box((-0.32, -0.85, 0.08), (0.3, -0.8, 0.55), DARK, "z- x-"); g.box((-0.32, 0.8, 0.08), (0.3, 0.85, 0.55), DARK, "z- x-"); g.box((-0.32, -0.8, 0.08), (0.2, 0.8, 0.34), GRAVEL, "z- x- y- y+")


def trailers():
    G = "paint#2d6a3a@0.2"
    p, m = solid("generator", (6.2, 31.6), (3.0, 1.4, 1.95), turn=0.62, health=700); m.box((-1.35, -0.65, 0.55), (1.25, 0.65, 1.9), G); m.box((-1.45, -0.7, 0.42), (1.35, 0.7, 0.56), DARK); m.beam((1.3, 0, 0.5), (2.3, 0, 0.45), 0.09, 0.09, DARK); m.tube((2.2, 0, 0.0), (2.2, 0, 0.5), 0.04, GALV, 6)
    for s in (1, -1):
        wheel(m, -0.2, s * 0.78, 0.33, 0.2, s); m.box((-0.62, s * 0.62, 0.66), (0.22, s * 0.96, 0.7), DARK)
        for i in range(7): m.quad((-1.2, s * 0.654, 1.0 + i * 0.1), (-0.5, s * 0.654, 1.0 + i * 0.1), (-0.5, s * 0.654, 1.05 + i * 0.1), (-1.2, s * 0.654, 1.05 + i * 0.1), DARK, (0, s, 0))
        m.quad((0.35, s * 0.654, 0.95), (1.05, s * 0.654, 0.95), (1.05, s * 0.654, 1.7), (0.35, s * 0.654, 1.7), "paint#e7e0c8@0.15", (0, s, 0))
    m.tube((-1.0, 0.3, 1.9), (-1.0, 0.3, 2.2), 0.05, RUST, 8)
    # Camera mast on a trailer with two solar panels.
    x, y = 35.4, 16.6; p, m = solid("camera", (x, y), (1.9, 1.3, 1.1), turn=0.4, health=400); W = "paint#d9dbd8@0.15"; m.box((-0.8, -0.5, 0.45), (0.8, 0.5, 1.05), W); m.beam((0.8, 0, 0.45), (1.8, 0, 0.42), 0.08, 0.08, DARK)
    for s in (1, -1): wheel(m, 0, s * 0.62, 0.3, 0.18, s); m.box((-1.1 if s < 0 else 1.0, -0.9, 0), (-1.0 if s < 0 else 1.1, 0.9, 0.06), GALV)
    m.tube((0, 0, 1.05), (0, 0, 6.6), 0.05, GALV, 8)
    for s in (1, -1): c = [(-1.0, s * 0.15, 1.95), (1.0, s * 0.15, 1.95), (1.0, s * 1.05, 1.3), (-1.0, s * 1.05, 1.3)]; m.face(c, "paint#1c2b4a@0.05", (0, s * 0.5, 0.8)); m.face([(a, b, c_ - 0.03) for a, b, c_ in c], W, (0, -s * 0.5, -0.8)); [m.beam((-1.0 + i * 0.5, s * 0.15, 1.955), (-1.0 + i * 0.5, s * 1.05, 1.305), 0.015, 0.006, W, caps=False) for i in range(5)]
    for t in (0, 2.1, 4.2): m.tube((0.05 * math.cos(t), 0.05 * math.sin(t), 6.35), (0.34 * math.cos(t), 0.34 * math.sin(t), 6.25), 0.05, W, 8)
    m.lathe([(0.0, 6.6), (0.09, 6.62), (0.09, 6.74), (0.0, 6.8)], (0, 0, 0), "paint#2a62ff@0!0.6", 8)


def stack(name, x, y, turn, kind, h=1.0, z=None, k=None, set_=None):
    """A pallet of something."""
    w, d = {"block": (1.2, 1.0), "board": (2.44, 1.22), "steel": (6.0, 0.7), "pipe": (3.0, 1.0), "sacks": (1.2, 1.0), "stone": (1.2, 1.0), "rebar": (6.0, 0.5)}[kind]
    p, m = solid(name, (x, y), (w, d, h), {"block": "block", "stone": "limestone", "board": "drywall", "sacks": "studBrick"}.get(kind, "metalSheet"), turn, z=z, k=k, set_=set_); lift = 0.14
    for s in (-0.42, 0, 0.42): m.box((-w / 2, d * s - 0.045, 0), (w / 2, d * s + 0.045, lift), LUMBER, "z- z+")
    if kind in ("block", "stone"):
        mat = "block#a9a49a@0.15" if kind == "block" else BAND; m.box((-w / 2 + 0.02, -d / 2 + 0.02, lift), (w / 2 - 0.02, d / 2 - 0.02, h - 0.2), mat); m.box((-w / 2 + 0.02, -d / 2 + 0.02, h - 0.2), (w / 2 - 0.42, d / 2 - 0.02, h), mat, "z-")
        for u in (-0.3, 0.3): m.box((u - 0.012, -d / 2 + 0.012, lift), (u + 0.012, d / 2 - 0.012, h - 0.19), DARK, "z- x- x+")
    elif kind == "board":
        n = max(2, round((h - lift) / 0.12))
        for i in range(n): e = 0.03 * roll(name, i); m.box((-w / 2 + e, -d / 2 + e, lift + (h - lift) * i / n), (w / 2 - 0.03 + e, d / 2 - 0.03 + e, lift + (h - lift) * (i + 1) / n - 0.012), (BOARD, "drywall#c9b9d6@0.1", OSB)[int(roll(name) * 3)], "z-")
    elif kind in ("steel", "pipe", "rebar"):
        r = {"steel": 0.075, "pipe": 0.13, "rebar": 0.04}[kind]; mat = {"steel": GALV, "pipe": "paint#d8d6cc@0.15", "rebar": RUST}[kind]; row = int(d / (2.1 * r)); k = 0
        for j in range(max(1, int((h - lift) / (1.8 * r)))):
            for i in range(row - j % 2): c = -d / 2 + r * 1.05 + (i + 0.5 * (j % 2)) * 2.1 * r; e = 0.12 * roll(name, j, i); m.tube((-w / 2 + e, c, lift + r + j * 1.8 * r), (w / 2 - 0.12 + e, c, lift + r + j * 1.8 * r), r, mat, {"steel": 5, "rebar": 4}.get(kind, 7))
        for u in (-w * 0.3, w * 0.3): m.box((u - 0.02, -d / 2 - 0.01, lift), (u + 0.02, d / 2 + 0.01, h + 0.005), DARK, "x- x+ z-")
    else:
        for j in range(max(1, round((h - lift) / 0.15))):
            for i in range(3): c = -w / 2 + w * (i + 0.5) / 3; m.box((c - w / 6 + 0.01, -d / 2 + 0.02 * (j % 2), lift + 0.15 * j), (c + w / 6 - 0.01, d / 2 - 0.03 * (j % 3), lift + 0.15 * j + 0.14), "canvas#c9c2ae@0.25" if (i + j) % 4 else "canvas#b8ab8c@0.25")
    return p


def chute():
    """Rubbish goes from the fifth floor into a skip: yellow tubs on chains."""
    x, y = -13.35, -16.9; tops = [Z[5] + 1.1, Z[4] + 0.6, Z[3] + 0.4]; walls = []
    for i, (hi, lo, k) in enumerate(((tops[0], tops[1], 5), (tops[1], tops[2], 4), (tops[2], 5.0 - 0.6, 3))):
        p = KIT.panel(f"chute{i}", "column", "metalSheet", (x, y, (hi + lo) / 2), 0, 0, (0.62, hi - lo, 0.62), k, supports=f"nw.{k}.2", need=0.4, health=90); m = p.mesh((x, y, 0)); n = max(1, round((hi - lo) / 1.05)); s = (hi - lo) / n
        for j in range(n): m.tube((0, 0, hi - s * (j + 1) - 0.05), (0, 0, hi - s * j), 0.24, "paint#e2ab1c@0.25" if j % 3 else "paint#2b2b2c@0.3", 9, 0.33, caps=False)
        for a in (0.34, -0.34): m.beam((a, 0, lo), (a, 0, hi), 0.02, 0.02, DARK, up=(0, 1, 0), caps=False)
    m = p.mesh((x, y, 0)); m.tube((0, 0, 4.5), (0, -1.0, 3.7), 0.3, "paint#e2ab1c@0.25", 9, 0.24, caps=False)
    p = KIT.panels[[q.name for q in KIT.panels].index("chute0")]; m = p.mesh((x, y, 0)); m.box((-0.5, -0.45, tops[0]), (0.5, -0.4, tops[0] + 0.75), "paint#e2ab1c@0.25"); m.box((-0.5, -0.4, tops[0]), (-0.45, 0.55, tops[0] + 0.75), "paint#e2ab1c@0.25"); m.box((0.45, -0.4, tops[0]), (0.5, 0.55, tops[0] + 0.75), "paint#e2ab1c@0.25")
    skip("skip", -13.6, -18.9, 0.04, 1.0, 3)


def hoist():
    """The goods lift on the west wall: a lattice mast and one platform, stopped at the fourth floor."""
    x, y = 13.4, -27.5; g = level(x, y); top = Z[8] + 3.0; n = 5; last = None; z = 0.3
    for i in range(n):
        lo, hi = (0.3 if i == 0 else g + (top - g) * i / n), g + (top - g) * (i + 1) / n
        p = KIT.panel(f"mast{i}", "column", "steelColumn", (x, y, (lo + hi) / 2), 0, 0, (0.7, hi - lo, 0.7), [0, 2, 4, 5, 7][i], supports=last, health=700); last = p.name; m = p.mesh((x, y, 0)); lo = max(lo, g)
        for a in (-0.3, 0.3):
            for b in (-0.3, 0.3): m.beam((a, b, lo), (a, b, hi), 0.06, 0.06, "paint#d9a514@0.2", up=(0, 1, 0), caps=False)
        k = 4; s = (hi - lo) / k
        for j in range(k):
            u = 1 if j % 2 else -1
            for a, b, c, d in ((-0.3 * u, -0.3, 0.3 * u, -0.3), (-0.3 * u, 0.3, 0.3 * u, 0.3), (0.3, -0.3 * u, 0.3, 0.3 * u)): m.beam((a, b, lo + s * j), (c, d, lo + s * (j + 1)), 0.03, 0.03, "paint#d9a514@0.2", up=(1, 1, 0), caps=False)
    z = Z[4]; p = KIT.slab("hoist.deck", 14.0, -28.5, 17.4, -26.66, z, 0.16, "steelDeck", 4, "steel#8e9396@0.25", DARK, edge="paint#d9a514@0.2", inside=False, supports="mast1,mast0", need=0.5); FLOOR = p.name
    for i, (a, b) in enumerate((((17.35, -26.7), (17.35, -28.45)), ((17.35, -28.45), (14.05, -28.45)), ((14.05, -28.45), (14.05, -26.7)))): rail(f"hoist.r{i}", a, b, z, 4, FLOOR)
    m = p.mesh((0, 0, 0)); m.box((14.2, -27.9, z), (15.3, -26.9, z + 0.14), LUMBER, "z-"); m.box((14.25, -27.85, z + 0.14), (15.25, -26.95, z + 0.62), "canvas#c9c2ae@0.25")


def heap(name, x, y, r, h, mat=GRAVEL, sides=12):
    """A spoil heap you can lie behind."""
    p, m = solid(name, (x, y), (r * 1.3, r * 1.3, h * 0.72), "concrete", 0.3, health=3000); z = 0; rows = []
    for j in range(5):
        t = j / 4; ring = []
        for i in range(sides + 1): a = 2 * math.pi * (i % sides) / sides; q = r * (1 - t) * (0.85 + 0.3 * roll(name, i % sides)); u, v = q * math.cos(a), q * math.sin(a); ring.append((u, v, level(x + u, y + v) - level(x, y) - 0.03 if j == 0 else h * (1 - (1 - t) ** 1.6) * (0.92 + 0.16 * roll(name, i % sides, j))))
        rows.append(ring)
    m = p.mesh((x, y, level(x, y)), tag="heap"); m.grid(rows, mat, (0, 0, 1))


def everything():
    pads(); gravel(); banks(); fence(); casting(); centring(); chute(); hoist(); skip("skip2", 20.6, 30.4, -0.06, 0.6, 8); loader(25.6, 26.6, 2.5); trailers()
    for i, (x, y, t, kind, h) in enumerate(((35.9, -9.6, 0.1, "block", 1.3), (35.8, -7.8, 1.62, "stone", 1.1), (36.2, 2.2, 1.57, "steel", 0.8), (12.4, 30.6, 0.1, "rebar", 0.5), (-7.6, -21.8, 0.02, "steel", 0.9), (30.4, 15.6, 0.5, "sacks", 1.0), (31.9, 17.0, 0.9, "stone", 1.0), (35.6, 7.8, 0.2, "board", 0.9), (10.0, -30.0 + 1.4, 0.05, "pipe", 1.0), (-32.0, -18.6, 0.2, "block", 1.2), (-34.6, 1.6, 1.4, "board", 1.0), (19.4, -28.9, 0.0, "stone", 1.2), (3.2, 24.6 + 4.2, 0.7, "sacks", 0.9))): stack(f"pallet{i}", x, y, t, kind, h)
    heap("heap0", 33.6, 21.2, 2.4, 1.5); heap("heap1", -34.6, -24.6, 3.0, 1.9)
