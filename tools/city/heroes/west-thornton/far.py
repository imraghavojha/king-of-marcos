"""The two buildings from more than 300 metres: plain walls, dark windows, the roofs. Under 1,500 triangles."""
from plan import *

HOLE = "paint#4a5358@0.1"


def shape(m):
    wall = lambda a, b, z0, z1, mat: m.quad((*a, z0), (*b, z0), (*b, z1), (*a, z1), mat, (a[1] - b[1], b[0] - a[0], 0))
    ring = [(X0, Y0), (X0, Y1), (XB, Y1), (XB, Y2), (X2, Y2), (X2, YB), (X1, YB), (X1, Y0)]
    for a, b in zip(ring, ring[1:] + ring[:1]): wall(a, b, -1.5, G - 0.2, STONE); wall(a, b, G - 0.2, ATTIC, SIDING)
    for x, y0, y1, n in ((X0, Y0, Y1, -1), (X2, YB, Y1, 1)): m.face([(x, y0, ATTIC), (x, y1, ATTIC), (x, y1, main(y1)), (x, YR, RIDGE), (x, y0, main(y0))], FISH, (n, 0, 0))
    m.face([(XP, YP, ATTIC), (XB, YP, ATTIC), (XB, YP, gable(XB)), (XC, YP, RC), (XP, YP, gable(XP))], FISH, (0, 1, 0)); m.box((XP, Y1, 4.5), (XB, YP, ATTIC), TRIM, "z+ y-"); m.box((XP, Y1, PORCH - 0.25), (XB, YP, PORCH), TRIM, "y-"); m.quad((XP, YP - 0.1, -1.2), (XB, YP - 0.1, -1.2), (XB, YP - 0.1, PORCH - 0.25), (XP, YP - 0.1, PORCH - 0.25), LATTICE, (0, 1, 0))
    for x in (XP + 0.14, -0.55, 0.95, 3.25, 5.65, XB - 0.14): m.box((x - 0.08, YP - 0.22, PORCH), (x + 0.08, YP - 0.06, 4.5), TRIM, "z- z+")
    m.box((XP, YP - 0.17, PORCH + 0.85), (0.95, YP - 0.1, PORCH + 0.95), TRIM); m.box((3.25, YP - 0.17, PORCH + 0.85), (XB, YP - 0.1, PORCH + 0.95), TRIM); m.quad((1.05, 14.4, -1.5), (3.15, 14.4, -1.5), (3.15, YP, PORCH), (1.05, YP, PORCH), "concrete#b5ac9b@0.5", (0, 1, 1))
    dx0, dy0, dx1, dy1, dz = -4.4, -6.4, -0.4, -3.07, 7.9; wall((dx1, dy0), (dx0, dy0), main(dy0) - 0.1, dz, SIDING)
    for x, n in ((dx0, -1), (dx1, 1)): m.face([(x, dy0, main(dy0)), (x, dy0, dz), (x, dy1, main(dy1))], SIDING, (n, 0, 0))
    for (x0, y0, x1, y1), z in (((-4.91, 4.23, -4.29, 5.18), 11.35), ((7.29, -1.78, 7.91, -0.83), 11.55)): m.box((x0, y0, 6.0), (x1, y1, z), BRICK, "z-")
    c = [GA(0, 0), GA(0, GL), GA(GW, GL), GA(GW, 0)]
    for a, b in zip(c, c[1:] + c[:1]): wall(a, b, -2.0, GF - 0.2, "concreteWorn#a9a294@0.55"); wall(a, b, GF - 0.2, GP + 0.1, SIDING2)
    f = Facade(KIT, "far", GA(0, 0), GA(0, GL)); m.quad(f.point(2.05, 0.04, GF), f.point(4.65, 0.04, GF), f.point(4.65, 0.04, GF + 2.35), f.point(2.05, 0.04, GF + 2.35), "paint#41574c@0.4", (-1, 0, 0)); m.quad(f.point(5.45, 0.04, GF), f.point(8.05, 0.04, GF), f.point(8.05, 0.04, GF + 2.35), f.point(5.45, 0.04, GF + 2.35), HOLE, (-1, 0, 0))
    for p in KIT.panels:
        if p.kind != "window": continue
        w, h, _ = p.props["size"]; c, s = math.cos(p.yaw), math.sin(p.yaw); q = lambda a, b: (p.center[0] + a * c - 0.16 * s, p.center[1] + a * s + 0.16 * c, p.center[2] + b); m.quad(q(-w / 2, -h / 2), q(w / 2, -h / 2), q(w / 2, h / 2), q(-w / 2, h / 2), HOLE, (-s, c, 0))
    for corners, over, n in KIT.sheets: m.face(corners, over, n); m.face([(x, y, z - 0.2) for x, y, z in corners], "planks#a89c84@0.4", tuple(-v for v in n))


def everything(): KIT.far.append(shape)
