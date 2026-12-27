"""The Quad's three bronzes. Each stands in the hero next to it, so its detail loads only for someone who is close.
Shapes come from sculpt.py. Heights come from quad-grounds/levels.json, which that model writes."""

import json
import math
from pathlib import Path

from kit import NAMES

BRONZE, STALLION, STONE = "steel#5e4a38@0.35", "steel#4b4642@0.3", "concreteWorn#bfae95@0.55"
PAVERS = ("concreteWorn#86604f@0.4", "concreteWorn#7a5546@0.45", "concreteWorn#94695a@0.35", "concreteWorn#8c5443@0.4", "concreteWorn#6f4d41@0.5")


def local(kit, name):
    """A place from levels.json in this model's axes, and the turn between the two models."""
    levels = json.loads((Path(__file__).resolve().parents[1] / "quad-grounds/levels.json").read_text()); x, y, z = levels[name]; (ox, oy, oz), yaw = kit.info["origin"], kit.info["yaw"]; c, s = math.cos(yaw), math.sin(yaw); dx, dz = x - ox, z - oz
    return (dx * c - dz * s, -(dx * s + dz * c), y - oy), levels["yaw"] - yaw


def ring(m, at, r0, r1, z, wide=0.105, gap=0.008, seed=0):
    """A course of bricks on end round a circle."""
    n = max(8, round(2 * math.pi * r1 / (wide + gap))); g = gap / 2 / r1
    for i in range(n):
        a, b = 2 * math.pi * i / n + g, 2 * math.pi * (i + 1) / n - g; p = lambda r, t: (at[0] + r * math.cos(t), at[1] + r * math.sin(t), z)
        m.quad(p(r0, a), p(r1, a), p(r1, b), p(r0, b), PAVERS[(i * 7 + seed + i // 5) % 5], (0, 0, 1))


def disc(m, x, y, z, r, material, n=20, inner=0.0):
    pts = [(math.cos(2 * math.pi * i / n), math.sin(2 * math.pi * i / n)) for i in range(n)]
    if not inner: m.face([(x + r * c, y + r * q, z) for c, q in pts], material, (0, 0, 1)); return
    for (a, b), (c, d) in zip(pts, pts[1:] + pts[:1]): m.quad((x + r * a, y + r * b, z), (x + r * c, y + r * d, z), (x + inner * c, y + inner * d, z), (x + inner * a, y + inner * b, z), material, (0, 0, 1))


def octagon(kit, name, at, r, z0, z1, supports=None):
    """A round block for feet and bullets."""
    low = min(z0, 0.4); k = r * math.cos(math.pi / 8)
    pts = [round(v, 4) for i in range(8) for v in (max(-k, min(k, r * math.cos(math.pi / 4 * i + math.pi / 8))), max(-k, min(k, r * math.sin(math.pi / 4 * i + math.pi / 8))))]
    return kit.panel(name, "floor", "limestone", (at[0], at[1], (low + z1) / 2), 0.0, 0.0, (2 * k, 2 * k, z1 - low), 0, outline=pts, supports=supports)


def carved(m, words, r, z, high, facing, material, raised=0.022):
    """Raised letters round a drum, each square to its own place on it, the middle of the line at `facing`."""
    from kit import LETTERS
    glyphs, gap = LETTERS["serif"], 0.14; wide = [glyphs[c]["w"] * high + gap * high for c in words]; at = -sum(wide) / 2
    for c, w in zip(words, wide):
        a = facing + (at + w / 2) / r; at += w; q = (math.cos(a), math.sin(a))
        if c != " ": m.text(c, (q[0] * (r + 0.001), q[1] * (r + 0.001), z), high, material, raised, right=(-q[1], q[0], 0), fit=high * 3, font="serif", solid=raised)


def masonry(m, r, z0, z1, n, seed=0):
    """What makes a ring of stone out of blocks: joints of paler mortar, no two blocks quite as long."""
    for i in range(n):
        a = 2 * math.pi * (i + 0.24 * math.sin(i * 2.7 + seed)) / n; b, c = a - 0.0055 / r, a + 0.0055 / r; p = lambda t, z: ((r + 0.0025) * math.cos(t), (r + 0.0025) * math.sin(t), z)
        m.quad(p(b, z0), p(c, z0), p(c, z1), p(b, z1), "concreteWorn#8d8371@0.6", (math.cos(a), math.sin(a), 0))


def stallions(kit):
    """The Fighting Stallions on their two round seats, ridden horse to the south, as in the university's photographs."""
    (x, y, z), turn = local(kit, "stallions"); t = turn + math.pi / 2
    a = octagon(kit, "stallions.seat", (x, y), 4.06, z - 0.5, z + 0.48); m = a.mesh((x, y, z))
    m.lathe([(3.74, -0.2), (3.74, 0.12), (3.90, 0.12), (3.93, 0.16), (3.93, 0.44), (3.89, 0.48)], (0, 0, 0), STONE, 44); disc(m, 0, 0, 0.48, 3.89, STONE, 44, 2.8); m.lathe([(3.735, -0.2), (3.735, 0.125)], (0, 0, 0), "paint#5d3b2c@0.6", 44)
    # The one sign of the place: the university's name in raised letters round the lower seat, towards whoever comes down from the library, in stone and mortar.
    masonry(m, 3.93, 0.16, 0.44, 26); carved(m, NAMES["TEXAS STATE UNIVERSITY"], 3.932, 0.205, 0.19, math.pi, "steel#3a332c@0.3")
    disc(m, 0, 0, 0.010, 5.35, "brickRed#86604f@0.4", 44, 3.7); ring(m, (0, 0), 5.35, 5.56, 0.012); ring(m, (0, 0), 3.98, 4.19, 0.013, seed=3)
    b = octagon(kit, "stallions.slab", (x, y), 3.13, z + 0.40, z + 0.84, "stallions.seat"); m = b.mesh((x, y, z))
    m.lathe([(2.86, 0.48), (2.86, 0.54), (3.00, 0.54), (3.03, 0.58), (3.03, 0.80), (2.99, 0.84)], (0, 0, 0), STONE, 40); disc(m, 0, 0, 0.84, 2.99, STONE, 40)
    p = kit.panel("stallions", "column", "steelColumn", (x, y, z + 0.84 + 0.45), t, 0.0, (4.1, 0.95, 2.3), 0, supports="stallions.slab", health=60000)
    p.mesh((x, y, z + 0.83)).figure("stallions", (0, 0, 0), 0.0, STALLION, size=0.97)
    kit.panel("stallions.bodies", "column", "steelColumn", (x, y, z + 0.84 + 3.0), t, 0.0, (3.0, 3.6, 1.1), 0, supports="stallions", health=60000)
    kit.far.append(lambda m: (m.figure("stallions", (x, y, z + 0.83), t, STALLION, 1, 0.97), m.lathe([(3.93, 0), (3.93, 0.48), (3.03, 0.48), (3.03, 0.84), (0, 0.84)], (x, y, z), STONE, 14)))
    kit.light((x + 3.2, y + 3.2, z + 0.7), "#ffdcae", 1900, 13, "statues"); kit.place("Statues", "Fighting Stallions, east side", (x + 5.0, y, z), "the seats are 0.48 and 0.36 high; the ridden horse is the southern one")


def student(kit):
    """A young man in a suit on a red granite block. The face is invented."""
    (x, y, z), turn = local(kit, "student"); t = turn + math.pi; low = min(z, 0.4)
    p = kit.panel("student.block", "parapet", "limestone", (x, y, (low + z + 1.05) / 2), t, 0.0, (1.24, z + 1.05 - low, 1.10), 0); m = p.mesh((x, y, z)); c = 0.03; r, w = 0.62, 0.55
    m.box((-r - 0.05, -w - 0.05, -0.05), (r + 0.05, w + 0.05, 0.07), "granite#523b34@0.35", "z-"); m.box((-r, -w, 0.07), (r, w, 1.05 - c), "granite#64483f@0.3", "z- z+")
    for (ax, ay), (bx, by) in zip(((-r, -w), (r, -w), (r, w), (-r, w)), ((r, -w), (r, w), (-r, w), (-r, -w))): k = lambda u, v: (u * (r - c) / r, v * (w - c) / w, 1.05); m.quad((ax, ay, 1.05 - c), (bx, by, 1.05 - c), k(bx, by), k(ax, ay), "granite#64483f@0.3", (ax + bx, ay + by, 0.6))
    m.quad((-r + c, -w + c, 1.05), (r - c, -w + c, 1.05), (r - c, w - c, 1.05), (-r + c, w - c, 1.05), "granite#64483f@0.3", (0, 0, 1)); m.quad((r + 0.006, -0.32, 0.42), (r + 0.006, 0.32, 0.42), (r + 0.006, 0.32, 0.78), (r + 0.006, -0.32, 0.78), "steel#4a3a24@0.3", (1, 0, 0))
    q = kit.panel("student", "column", "steelColumn", (x, y, z + 2.0), t, 0.0, (0.5, 1.9, 0.5), 0, supports="student.block", health=9000); q.mesh((x, y, z + 1.07)).figure("student", (0, 0, 0), 0.0, BRONZE, size=1.06)
    kit.far.append(lambda m: (m.figure("student", (x, y, z + 1.07), t, BRONZE, 1, 1.06), m.box((x - 0.6, y - 0.55, z), (x + 0.6, y + 0.55, z + 1.05), "granite#64483f@0.3", "z-"))); kit.place("Statues", "Student statue, brick circle", (x + 2.6 * math.cos(t), y + 2.6 * math.sin(t), z))


def bobcat(kit):
    """The snarling bobcat on its white stone."""
    (x, y, z), turn = local(kit, "bobcat"); t = turn + math.pi / 2; low = min(z, 0.4)
    p = kit.panel("bobcat.stone", "parapet", "limestone", (x, y, (low + z + 1.15) / 2), t, 0.0, (3.3, z + 1.15 - low, 1.5), 0); m = p.mesh((x, y, z))
    foot, top = [(-1.95, -0.92), (1.75, -0.92), (1.95, 0.0), (1.75, 0.92), (-1.95, 0.92)], [(-1.62, -0.62), (1.42, -0.62), (1.56, 0.0), (1.42, 0.62), (-1.62, 0.62)]
    for i in range(5): j = (i + 1) % 5; m.quad((*foot[i], -0.15), (*foot[j], -0.15), (*top[j], 1.10), (*top[i], 1.10), "stucco#dcd6c8@0.4", (foot[i][0] + foot[j][0], foot[i][1] + foot[j][1], 0.5)); m.quad((*top[i], 1.10), (*top[j], 1.10), (top[j][0] * 0.97, top[j][1] * 0.94, 1.15), (top[i][0] * 0.97, top[i][1] * 0.94, 1.15), "stucco#dcd6c8@0.4", (top[i][0] + top[j][0], top[i][1] + top[j][1], 0.9))
    m.face([(u * 0.97, v * 0.94, 1.15) for u, v in top], "stucco#dcd6c8@0.4", (0, 0, 1)); q = kit.panel("bobcat", "column", "steelColumn", (x, y, z + 1.75), t, 0.0, (2.4, 1.2, 0.8), 0, supports="bobcat.stone", health=9000)
    q.mesh((x, y, z + 1.15)).figure("bobcat", (0, 0, 0), 0.0, BRONZE); kit.far.append(lambda m: (m.figure("bobcat", (x, y, z + 1.15), t, BRONZE, 1), m.box((x - 0.9, y - 0.9, z), (x + 0.9, y + 0.9, z + 1.15), "stucco#dcd6c8@0.4", "z-")))
    kit.place("Statues", "Bobcat, from the front", (x + 3.0 * math.cos(t), y + 3.0 * math.sin(t), z), "faces north, head turned east")
