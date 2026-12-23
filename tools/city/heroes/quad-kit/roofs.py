"""Tiled roofs with eaves, gutters and downpipes, and the giant entrance arches of Centennial and Flowers."""

import math

from kit import Arch, add, mul
from halls import FRAME, GLASS, glaze, tiled

TILE, RAFTER = "clayTile#b0623f@0.35", "planks#6b4a30@0.3"


def ridge_roof(kit, name, x0, x1, y0, y1, ye0, ye1, z0, z1, yr, zr, storey, ends=(0.0, 0.0), over=0.55, **more):
    """A gable roof with its ridge along x at (yr, zr). The eaves are at (ye0, z0) and (ye1, z1); `ends` hip the ends in by metres."""
    e0, e1 = ends
    for tag, ye, ze, k in (("a", y0, z0, -1), ("b", y1, z1, 1)):
        slope = (zr - ze) / abs(yr - ye); out = (ye + k * over, ze - slope * over)
        sheet = [(x0, out[0], out[1]), (x1, out[0], out[1]), (x1 - e1, yr, zr), (x0 + e0, yr, zr)]
        made = tiled(kit, f"{name}.{tag}", sheet, storey, **more)
        for p in made:  # rafter tails and a dark gutter along the foot
            o, x, y, n = p.frame; v1 = max(q[1] for q in p.cell); foot = [q for q in p.cell if abs(q[1] - v1) < 0.02]
            edge = abs(o[1] + y[1] * v1 - out[0]) < 0.05
            if not edge or len(foot) < 2: continue
            a, b = min(q[0] for q in foot), max(q[0] for q in foot); m = p.mesh(o)
            m.box((a, v1 - 0.02, -0.16), (b, v1 + 0.10, 0.02), "paint#4a3a30@0.3")
            for i in range(max(1, round((b - a) / 0.7))): u = a + 0.35 + i * 0.7; m.box((u - 0.04, v1 - over - 0.1, -0.30), (u + 0.04, v1 - 0.05, -0.18), RAFTER, "z+")


def downpipes(f, places, z0, z1, kit, material="paint#d8cdb6@0.3"):
    """`places` are metres along a facade."""
    for s in places:
        p = min((q for q in kit.panels if q.name.startswith(f.name + ".") and "base" not in q.name and q.kind == "wall"), key=lambda q: abs((q.center[0] - f.a[0]) * f.dir[0] + (q.center[1] - f.a[1]) * f.dir[1] - s) + 0.05 * abs(q.center[2] - (z0 + z1) / 2))
        m = f.mesh(p); m.tube((s, 0.1, z0), (s, 0.1, z1), 0.055, material, 8, caps=False); m.box((s - 0.13, 0.0, z1 - 0.05), (s + 0.13, 0.22, z1 + 0.25), material)


def giant_arch(kit, f, name, c, z0, zspring, half, top, storey, wall, rings=3, s0=None, s1=None, apex=None, low=None, doors=True, stone="stucco#cbbd9f@0.35", glass=True):
    """The entrance bay: a stucco gable round one tall arch of dark glass in a black grid, with doors at its foot."""
    s0, s1 = (0.0, f.length) if s0 is None else (s0, s1); low = z0 if low is None else low; t = 0.7
    arch = Arch(c, half, zspring, "round", n=20); crown = zspring + half; made = []
    tiers = [(low, z0 + 2.75), (z0 + 2.75, zspring), (zspring, top)]
    for k, (a, b) in enumerate(tiers):  # side walls, then the head
        for tag, u, v in (("l", s0, c - half), ("r", c + half, s1)):
            p = f.panel(f"{name}.{tag}{k}", u, v, a, b, "brick", t, 0 if a < 0.6 else storey + (k > 0)); m = f.mesh(p); made.append(p)
            m.upright([(u, a), (v, a), (v, b), (u, b)], 0, wall); m.upright([(u, a), (v, a), (v, b), (u, b)], -t, "paint#e6e1d4@0.12", -1)
            s = v if tag == "l" else u; n = 1 if tag == "l" else -1
            if k < 2: m.quad((s, 0, max(a, z0)), (s, -t, max(a, z0)), (s, -t, b), (s, 0, b), wall, (n, 0, 0))
    head = f.panel(f"{name}.head", c - half, c + half, zspring, top, "brick", t, storey + 1, supports=f"{name}.l1,{name}.r1", outline=None, opening=(c - half * 0.72, zspring, c + half * 0.72, zspring + half * 0.69)); m = f.mesh(head); made.append(head)
    ring = arch.at()
    for y, o in ((0, 1), (-t, -1)):
        for p, q in zip(ring, ring[1:]): m.upright([p, q, (q[0], top), (p[0], top)], y, wall if o > 0 else "paint#e6e1d4@0.12", o)
    for p, q in zip(ring, ring[1:]): m.quad((p[0], 0, p[1]), (q[0], 0, q[1]), (q[0], -t, q[1]), (p[0], -t, p[1]), wall, (c - p[0], 0, zspring - p[1]))
    for i in range(rings):  # stepped mouldings
        a, b = Arch(c, half + 0.42 - i * 0.14, zspring, "round", n=20), Arch(c, half + 0.28 - i * 0.14, zspring, "round", n=20)
        m.band(a.at(), b.at(), 0, 0.10 - i * 0.03, stone)
    for k in (0, 1):
        for tag, sgn in (("l", -1), ("r", 1)):
            q = next(p for p in made if p.name == f"{name}.{tag}{k}"); mm = f.mesh(q)
            for i in range(rings): a, b = sorted((c + sgn * (half + 0.42 - i * 0.14), c + sgn * (half + 0.28 - i * 0.14))); mm.box((a, 0, max(tiers[k][0], z0)), (b, 0.10 - i * 0.03, tiers[k][1]), stone, "y-")
    if not glass: return made
    foot = z0 + (2.75 if doors else 0)
    g = f.panel(f"{name}.glass", c - half, c + half, foot, crown, "curtainWall", 0.14, storey + 1, kind="window", out=-0.35, supports=f"{name}.l1,{name}.r1")
    glaze(f.mesh(g), Arch(c, half, zspring, "round", n=20), foot, -0.35, 6, max(4, round((crown - foot) / 0.95)), FRAME, GLASS)
    if doors:
        w = half * 2 / 3
        for i in range(3):
            a, b = c - half + w * i, c - half + w * (i + 1)
            if i == 1:  # the middle pair stands open
                m = f.mesh(g)
                for e, n in ((a, 1), (b, -1)): m.box((e - 0.03, -1.2, z0), (e + 0.03, -0.35, z0 + 2.7), FRAME)
                continue
            d = f.panel(f"{name}.door{i}", a, b, z0, foot, "metalDoor", 0.1, storey, kind="door", out=-0.35, supports=f"{name}.{'l' if i == 0 else 'r'}0"); glaze(f.mesh(d), Arch((a + b) / 2, w / 2, foot, "flat"), z0, -0.35, 2, 1, FRAME, GLASS, True)
    if apex:
        from halls import gable_wall
        gable_wall(kit, f, f"{name}.gable", s0, s1, top, apex, storey + 2, wall, t)
    return made
