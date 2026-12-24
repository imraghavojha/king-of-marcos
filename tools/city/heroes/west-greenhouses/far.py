"""The five houses from more than 300 metres: pale roofs, low walls, posts, green inside, and the violet strips that one sees at night."""
from plan import *

GLASSY = "paint#c9d2d0@0.2"


def shape(m):
    def wall(F, ring, z0, z1, mat, both=False):
        for a, b in ring:
            p, q = F(*a), F(*b); n = (p[1] - q[1], q[0] - p[0], 0); r = [(*p, z0), (*q, z0), (*q, z1), (*p, z1)]; m.face(r, mat, n)
            if both: m.face(r[::-1], mat, tuple(-v for v in n))
    def loop(u0, v0, u1, v1): return [((u1, v0), (u0, v0)), ((u0, v0), (u0, v1)), ((u0, v1), (u1, v1)), ((u1, v1), (u1, v0))]
    def slab(F, u0, u1, v0, v1, z0, z1, mat, under=None):
        q = [(*F(u0, v0), z0), (*F(u1, v0), z0), (*F(u1, v1), z1), (*F(u0, v1), z1)]; m.face(q, mat, (0, 0, 1)); m.face([(x, y, z - 0.03) for x, y, z in q], under or mat, (0, 0, -1))
    for F, L, W, z, e, r, n, wash in ((H1, L1, W1, F1, E1, R1, 8, 0.72), (H2, L2, W2, F2, E2, R2, 8, 0.6)):
        wall(F, loop(0, 0, L, W), LOW, z + 0.8, BLOCK); wall(F, loop(0, 0, L, W), e - 0.08, e + 0.06, ALU, True); half = W / 2; k = e + (r - e) * (1 - wash)
        for v0, v1, s in ((half, half - half * wash, 1), (half, half + half * wash, -1)): slab(F, 0, L, v0, v1, r, k, CHALK)
        for i in range(n + 1):
            u = min(max(L * i / n, 0.05), L - 0.05)
            for v in (0.05, W - 0.05): p = F(u, v); m.beam((*p, z), (*p, e), 0.1, 0.1, GALV, up=(0, 1, 0), caps=False)
            for v in (0.0, W): m.beam((*F(u, v), e), (*F(u, half), r - 0.05), 0.08, 0.1, GALV, caps=False)
        for u in (0.0, L):
            for v in (half - 1.6, half + 1.6): p = F(u, v); m.beam((*p, z), (*p, e + (r - e) * (1 - 1.6 / half)), 0.06, 0.06, ALU, up=(0, 1, 0), caps=False)
    # Benches, tanks and vines as plain blocks.
    def block(F, u0, u1, v0, v1, z0, z1, mat): c = F((u0 + u1) / 2, (v0 + v1) / 2); Frame(*c, F.angle).box(m, (-(u1 - u0) / 2, -(v1 - v0) / 2, z0), ((u1 - u0) / 2, (v1 - v0) / 2, z1), mat, "z-")
    for i, c in enumerate(("canvas#577f3a@0.4", "canvas#4f7a3c@0.35", "canvas#94894c@0.4", "canvas#5b8a3a@0.3")):
        for v0, v1, u1 in ((5.65, 9.3, 6.5), (0.4, 3.9, 4.1)): block(H1, ROOM1 * i + 1.3, ROOM1 * i + u1, v0, v1, F1 + 0.55, F1 + (0.85, 1.4, 1.25, 1.7)[i], c)
    for u0, u1, v in ((1.3, 13.6, 2.9), (1.3, 4.6, 10.0), (6.5, 13.6, 10.0)): block(H2, u0, u1, v - 2.3, v + 2.3, F2 + 0.1, F2 + 0.7, "paint#4f7f86@0.3")
    for u0, u1, v in ((16.0, 28.6, 1.1), (16.0, 28.6, 2.95), (16.0, 28.6, 4.8), (16.0, 28.6, 8.25), (16.0, 28.6, 10.05), (16.0, 28.6, 11.85)): block(H2, u0, u1, v - 0.16, v + 0.16, F2 + 0.3, F2 + 2.2, "canvas#4d7a38@0.3")
    for F, u0, u1, v, z in ((H1, 8.5, 13.5, 6.4, 2.0), (H1, 8.5, 13.5, 8.6, 2.0), (H1, 8.0, 11.4, 3.2, 2.0), (H2, 16.0, 28.6, 2.0, 2.8), (H2, 16.0, 28.6, 9.15, 2.8), (H2, 16.0, 28.6, 10.95, 2.8)): block(F, u0, u1, v - 0.07, v + 0.07, z, z + 0.1, "paint#b867ff@0!0.95")
    # The head house and the lab.
    wall(HEAD, loop(0, 0, LH, WH), LOW, EH, METALWALL); half = WH / 2; o = 0.45; q = RH - (RH - EH) * (half + o) / half
    slab(HEAD, -o, LH + o, half, -o, RH, q, REDROOF, TRIM); slab(HEAD, -o, LH + o, half, WH + o, RH, q, REDROOF, TRIM)
    for u, n in ((0.0, -1), (LH, 1)): m.face([(*HEAD(u, 0), EH), (*HEAD(u, WH), EH), (*HEAD(u, half), RH)], METALWALL, HEAD.way(n, 0))
    v0, v1, u0, u1 = LAB; half = W2 / 2; s = (R2 - E2) / half; wall(H2, loop(u0, v0, u1, v1), LOW - 0.4, R2 - s * (v1 - half), METALWALL)
    slab(H2, u0, u1 + o, half, v0 - o, R2 + 0.1, R2 + 0.1 - s * (half - v0 + o), REDROOF, TRIM); slab(H2, u0, u1 + o, half, v1 + o, R2 + 0.1, R2 + 0.1 - s * (v1 + o - half), REDROOF, TRIM)
    for u, n in ((u0, -1), (u1, 1)): m.face([(*H2(u, v0), R2 - s * (half - v0)), (*H2(u, v1), R2 - s * (v1 - half)), (*H2(u, half), R2)], METALWALL, H2.way(n, 0)); m.face([(*H2(u, v0), 3.0), (*H2(u, v1), 3.0), (*H2(u, v1), 3.6), (*H2(u, v0), 3.6)], METALWALL, H2.way(n, 0))
    for p in KIT.panels:  # dark windows and doors of the two solid houses
        if p.kind == "window" and p.name[:2] in ("h.", "c.") and not p.name.startswith("c.wm"):
            w, h, _ = p.props["size"]; c, t = math.cos(p.yaw), math.sin(p.yaw); q = lambda a, b: (p.center[0] + a * c - 0.16 * t, p.center[1] + a * t + 0.16 * c, p.center[2] + b); m.quad(q(-w / 2, -h / 2), q(w / 2, -h / 2), q(w / 2, h / 2), q(-w / 2, h / 2), "paint#4a5358@0.1", (-t, c, 0))
    f = Facade(KIT, "far", HEAD(LH, 0), HEAD(0, 0)); m.quad(f.point(2.2, 0.04, FH), f.point(5.0, 0.04, FH), f.point(5.0, 0.04, FH + 2.7), f.point(2.2, 0.04, FH + 2.7), "paint#2b2a28@0.2", (0, -1, 0))
    # Shade house, hoops, cistern.
    wall(SHADE, loop(0, 0, SL, SW)[1:3], 1.2, 4.5, "canvas#2a2f2e@0.45", True); slab(SHADE, 0, SL, 0, SW, 4.5, 4.5, "canvas#2a2f2e@0.45")
    for i in range(0, 7, 2):
        u = 0.05 + (HL - 0.1) * i / 6; r = HW_ / 2; pts = [(0.06, 0.4), (0.06, 1.9), (0.9, 3.7), (r, HR), (HW_ - 0.9, 3.7), (HW_ - 0.06, 1.9), (HW_ - 0.06, 0.4)]
        for a, b in zip(pts, pts[1:]): m.beam((*HOOP(u, a[0]), a[1]), (*HOOP(u, b[0]), b[1]), 0.06, 0.06, GALV, up=(1, 0, 0), caps=False)
    m.lathe([(1.22, 0), (1.22, 2.3), (0, 2.6)], (12.9, -7.9, -0.1), GALV, 8)


def everything(): KIT.far.append(shape)
