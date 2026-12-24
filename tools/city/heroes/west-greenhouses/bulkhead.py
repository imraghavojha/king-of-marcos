"""Small lamps on outer walls."""
from glass import *


def lamp(prefix, F, u, v, z, way, circuit="walk", candela=360):
    """A round bulkhead lamp in a wire cage on the wall panel that holds the point, throwing its light out along `way`."""
    host = min((p for p in KIT.panels if p.name.startswith(prefix + ".") and p.kind == "wall"), key=lambda p: math.dist(p.center[:2], F(u, v))); c, s = math.cos(host.yaw - F.angle), math.sin(host.yaw - F.angle); m = host.mesh((*F(u, v), z)); out = lambda d, a, b: (a, d, b)
    m.box((-0.12, 0.0, -0.12), (0.12, 0.05, 0.12), IRON, "y-"); m.box((-0.09, 0.05, -0.09), (0.09, 0.14, 0.09), "paint#ffe9c4@0!0.6", "y-"); m.box((-0.13, 0.0, 0.12), (0.13, 0.2, 0.14), IRON)
    KIT.light((*F(u + way[0] * 0.5, v + way[1] * 0.5), z - 0.1), "#ffdcae", candela, 9, circuit)
