"""The king holds Old Main: set `occupation` (banners, pennons, braziers, a barricade) hides in one call when it is freed."""

import math

from heraldry import EDGE, FIELD, GOLD, POLE, banner, device
from kit import add
from shell import F0, TX, TY
from street import Street

SET = "occupation"


def hang(kit, f, name, s, z, wide, tall, wall, out=0.16, seed=0):
    """A long banner on a wall, from a pole on two iron hooks."""
    p = f.panel(name, s - wide / 2, s + wide / 2, z - tall, z, "railing", 0.06, wall[1], kind="rail", out=out + 0.05, supports=wall[0], set=SET, surface="cloth", health=60); m = f.mesh(p)
    m.tube((s - wide / 2 - 0.2, out, z + 0.03), (s + wide / 2 + 0.2, out, z + 0.03), 0.035, POLE, 7)
    for k in (-1, 1): m.beam((s + k * wide * 0.42, 0, z + 0.03), (s + k * wide * 0.42, out + 0.05, z + 0.03), 0.03, 0.05, "steel#3a3b3e@0.4"); m.lathe([(0.0, 0.05), (0.06, 0.0), (0.0, -0.05)], (s + k * (wide / 2 + 0.24), out, z + 0.03), GOLD, 6)
    banner(m, (s, out, z), wide, tall, (1, 0, 0), (0, 1, 0), rows=16, seed=seed)


def occupation(kit, fronts):
    W, C, E = fronts["W"], fronts["C"], fronts["E"]; mid = W.length / 2
    for k, s in enumerate((mid - 3.72, mid + 3.72)): hang(kit, W, f"king.w{k}", s, 10.75, 2.3, 6.9, (f"W.1.{3 + 2 * k}", 1), seed=k)
    for k, s in enumerate((0.5, C.length - 0.5)): hang(kit, C, f"king.s{k}", s, 12.6, 1.05, 6.2, (f"C.pier{k}1", 1), out=0.52, seed=3 + k)
    hang(kit, E, "king.e", E.length / 2 + 3.72, 10.75, 2.3, 6.0, ("E.1.5", 1), seed=7)
    # Long pennons from the finials.
    for sx in (-1, 1):
        for sy in (-1, 1):
            name = f"tower{'W' if sx > 0 else 'E'}{'S' if sy > 0 else 'N'}.finial"; x, y, z = sx * TX, sy * TY, 28.0
            p = kit.panel(f"pennon{sx}{sy}", "rail", "railing", (x + 1.6, y, z), 0.0, 0, (3.0, 1.0, 0.06), 6, supports=name, set=SET, surface="cloth", health=40); m = p.mesh((x, y, z)); n = 10
            pt = lambda t, e: (0.06 + 3.1 * t, 0.22 * math.sin(t * 7 + sx + sy * 2) * t, e * 0.48 * (1 - t * 0.86) - 0.25 * t * t)
            for i in range(n):
                a, b = i / n, (i + 1) / n
                for side in (1, -1): m.quad(pt(a, -1), pt(b, -1), pt(b, 1), pt(a, 1), EDGE if i == 0 else FIELD, (0, side, 0))
            for side in (1, -1): device(m, lambda u, v, d: add(pt((0.75 - u * side - 0.06) / 3.1, 0), (0, (d + 0.012) * side, v + 0.02)), 0.62)
    # Iron braziers either side of the Quad steps and the south doors, and a barricade of desks behind the west door.
    s = Street(kit); s.count = 5000
    for x, y, z in ((26.9, 2.35, F0 - 0.02), (26.9, -2.35, F0 - 0.02), (4.6, 19.6, 0.12), (-4.6, 19.0, 0.12)):
        def draw(m, w, d, h):
            b = -h / 2
            for i in range(3): a = 2.1 * i; m.tube((0.30 * math.cos(a), 0.30 * math.sin(a), b), (0.16 * math.cos(a), 0.16 * math.sin(a), b + 0.72), 0.022, "steel#2a2b2e@0.6", 5)
            m.lathe([(0.10, b + 0.62), (0.27, b + 0.78), (0.33, b + 1.0), (0.30, b + 1.0), (0.22, b + 0.82)], (0, 0, 0), "steel#2a2b2e@0.6", 10); m.face([(0.28 * math.cos(math.pi * i / 5), 0.28 * math.sin(math.pi * i / 5), b + 0.93) for i in range(10)], "charred#ff7a2a@0.2!0.8", (0, 0, 1))
            for i in range(5): m.tube((0.2 * math.cos(i * 1.3), 0.2 * math.sin(i * 1.3), b + 0.9), (-0.14 * math.cos(i * 1.3), -0.14 * math.sin(i * 1.3), b + 1.06), 0.035, "charred#2c2622@0.9", 5)
        s.block(x - 0.25, y - 0.25, x + 0.25, y + 0.25, z, z + 1.0, "steel#2a2b2e@0.6", build="railing", set_=SET, draw=draw); kit.light((x, y, z + 1.35), "#ff9a4a", 1000, 12, "braziers", flicker=0.4)
    b = kit.place; b("Occupation: set `occupation`", "Banners on the Quad front", (29.5, 0, -0.36), "two, 6.9 long, either side of the door"); b("Occupation: set `occupation`", "Braziers", (26.9, 2.35, F0), "four, circuit `braziers`")
