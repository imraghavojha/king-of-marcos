"""Boats of the river people: a flat boat on its trailer and canoes on their rack."""
from yard import *  # noqa: F401,F403
from hill import add, mul  # noqa: F401

PINE = "lumber#8b734b@0.4"


class Lift:
    """Draws on another mesh a little way off."""
    def __init__(self, m, d): self.m, self.d = m, d
    def face(self, pts, mat, n=None): self.m.face([add(p, self.d) for p in pts], mat, n)
    def quad(self, a, c, e, g, mat, n=None): self.face([a, c, e, g], mat, n)


def boat(h, name, F, u, v, z, storey, long=4.2, colour="paint#6d7a5a@0.3", trailer=True, set_=None):
    """A flat river boat of aluminium, on its trailer. Bow toward -v."""
    def draw(m, w, d, t):
        b = -t / 2 + (0.55 if trailer else 0.03); hull = [(-w / 2 + 0.12, -d / 2 + 0.7), (0, 0)]; T0, T1 = b, b + 0.5; out = [(-w / 2, d / 2), (-w / 2, -d / 2 + 0.95), (-w * 0.3, -d / 2), (w * 0.3, -d / 2), (w / 2, -d / 2 + 0.95), (w / 2, d / 2)]; bot = [(x * 0.78, y * 0.95 + (0.25 if y < -d / 2 + 0.5 else 0)) for x, y in out]
        for i in range(6): j = (i + 1) % 6; a, c, e, g = out[i], out[j], bot[j], bot[i]; n = (c[1] - a[1], a[0] - c[0], 0); n = n if n[0] * (a[0] + c[0]) + n[1] * (a[1] + c[1]) > 0 else (-n[0], -n[1], 0); m.quad((*g, T0), (*e, T0), (*c, T1), (*a, T1), colour, n); m.quad((g[0] * 0.95, g[1] * 0.97, T0 + 0.05), (e[0] * 0.95, e[1] * 0.97, T0 + 0.05), (c[0] * 0.95, c[1] * 0.98, T1), (a[0] * 0.95, a[1] * 0.98, T1), "steel#8f958c@0.3", mul(n, -1)); m.quad((*a, T1), (*c, T1), (c[0] * 0.95, c[1] * 0.98, T1), (a[0] * 0.95, a[1] * 0.98, T1), STEEL, (0, 0, 1))
        m.face([(x * 0.95, y * 0.97, T0 + 0.05) for x, y in bot], "steel#7f857c@0.4", (0, 0, 1)); m.face([(x, y, T0) for x, y in bot], colour, (0, 0, -1)); [m.box((-w * 0.42, y - 0.14, T1 - 0.16), (w * 0.42, y + 0.14, T1 - 0.11), "planks#8a7250@0.3") for y in (-d * 0.2, d * 0.08, d * 0.34)]
        m.box((-0.13, d / 2 - 0.02, T1 - 0.05), (0.13, d / 2 + 0.24, T1 + 0.36), "paint#1f2a33@0.15"); m.box((-0.05, d / 2 + 0.05, T0 - 0.3), (0.05, d / 2 + 0.14, T1), CHAR); m.lathe([(0.0, 0.0), (0.03, 0.02), (0.0, 0.04)], (0, d / 2 + 0.2, T0 - 0.2), STEEL, 6)
        if trailer:
            for x in (-w * 0.3, w * 0.3): m.beam((x, d * 0.42, -t / 2 + 0.45), (0, -d / 2 - 0.35, -t / 2 + 0.42), 0.07, 0.09, ZINC)
            m.beam((-w / 2 - 0.05, d * 0.18, -t / 2 + 0.36), (w / 2 + 0.05, d * 0.18, -t / 2 + 0.36), 0.07, 0.07, ZINC); [wheel_(m, (x, d * 0.18, -t / 2 + 0.3), 0.3, 0.18) for x in (-w / 2 - 0.02, w / 2 + 0.02)]; m.tube((0, -d / 2 - 0.2, -t / 2), (0, -d / 2 - 0.2, -t / 2 + 0.45), 0.03, STEEL, 6)
    return solid(h, name, F, u, v, z, 1.5, long, 1.1 if trailer else 0.55, storey, "metalSheet", draw=draw, set_=set_)


def canoe(m, w, d, t): boat_ = [(-w / 2, 0), (-w * 0.32, -0.36), (0, -0.43), (w * 0.32, -0.36), (w / 2, 0), (w * 0.32, 0.36), (0, 0.43), (-w * 0.32, 0.36)]; k = [(x * 0.94, y * 0.55) for x, y in boat_]; [m.quad((*k[i], -0.17), (*k[(i + 1) % 8], -0.17), (*boat_[(i + 1) % 8], 0.17), (*boat_[i], 0.17), "paint#a8412e@0.25", (boat_[i][0] + boat_[(i + 1) % 8][0], (boat_[i][1] + boat_[(i + 1) % 8][1]) * 6, 0)) for i in range(8)]; m.face([(x, y, -0.17) for x, y in k], "paint#a8412e@0.25", (0, 0, -1)); [m.quad((*k[i], -0.15), (*k[(i + 1) % 8], -0.15), (*boat_[(i + 1) % 8], 0.17), (*boat_[i], 0.17), PINE, (-boat_[i][0] - boat_[(i + 1) % 8][0], (-boat_[i][1] - boat_[(i + 1) % 8][1]) * 6, 0)) for i in range(8)]; m.face([(x, y, -0.15) for x, y in k], PINE, (0, 0, 1))


def canoes(m, w, d, t): [m.box((x - 0.04, y - 0.04, -t / 2), (x + 0.04, y + 0.04, t / 2), TIMBER, "z-") for x in (-1.3, 1.3) for y in (-0.42, 0.42)]; [m.box((x - 0.04, -0.46, e - 0.06), (x + 0.04, 0.46, e), TIMBER) for x in (-1.3, 1.3) for e in (-t / 2 + 0.35, -t / 2 + 1.05)]; [(lambda T_: canoe(T_, 4.4, 0.8, 0.34))(Lift(m, (0, 0, -t / 2 + e + 0.17))) for e in (0.35, 1.05)]
