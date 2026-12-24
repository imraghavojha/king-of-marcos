"""Sima Hall on paper: levels, outlines, the ground it stands in, and the few helpers every other file uses.

Axes are the model's: x runs south, y east toward North Street, z up from the plinth. World y is z + 2.
"""
import json
import math
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
sys.path[:0] = [str(HERE.parent / "science-kit"), str(HERE.parent / "quad-kit")]
import lab  # noqa: E402,F401
from halls import Hall, cells  # noqa: E402
from kit import Facade, area2, clip, dot, mul, newell, unit  # noqa: E402,F401

HALL = Hall(HERE); KIT, ROOM = HALL.kit, HALL.inside

# Floors: 0 is the plant room in the slope, 1 to 7 the storeys seen from the street, 8 the roof. The lower block stops short of it.
Z = [-7.6, -3.4, 1.0, 5.4, 9.8, 14.2, 18.6, 23.0, 27.4]
LOW = 25.8
SLAB = 0.28

CONC, RAW, WET = "concrete#a9a69e@0.22", "concreteWorn#a39f96@0.35", "concrete#8d8a83@0.3"
TAN, TAN2 = "brickTan#c3a684@0.12", "brickTan#b09270@0.14"
BAND = "stucco#b7a688@0.35"  # cast stone: dull and warm
SHEATH, TAPE, LIME = "drywall#83868a@0.25", "canvas#8b9aa1@0.2", "paint#a3c940@0.06"  # boards and tape on rough layers: `paint` mirrors the sky and turns them blue
YELLOW, BRONZE, STUD, GALV = "paint#e6b51e@0.12", "paint#4b3a2b@0.15", "steel#b9bdc0@0.12", "steel#a3a8ab@0.2"
BOARD, OSB, PLY, LUMBER = "drywall#d9d4c6@0.1", "osb#b99058@0.12", "planks#b78f5b@0.15", "lumber#c49c68@0.15"
GRAVEL, RUST, BLUE = "gravelRoof#b7a283@0.2", "rust#8a4a2a@0.3", "paint#1f5fa8@0.2"
ORANGE, DARK = "paint#ea6a1c@0.1", "paint#26282b@0.15"

# Outlines, counter-clockwise. The survey's corners are moved by less than a metre to fall on the column grid.
CURVE = [(33.0, 2.0), (32.6, 6.4), (31.9, 9.2), (30.3, 11.1), (28.0, 12.1), (23.84, 13.7), (18.9, 15.3), (13.8, 16.5), (8.6, 17.4)]
WING = [(1.57, 27.1), (-14.5, 16.1), (-16.7, 18.3), (-28.0, 10.3)]
WEST = [(-28.0, -16.05), (-3.6, -16.05), (-3.6, -14.85), (3.6, -14.85), (3.6, -26.5), (23.5, -26.5), (23.5, -13.3)]
STUB = [(-28.0, -0.8), (-33.3, -0.8), (-33.3, -12.8), (-28.0, -12.8)]
BASE = [*WEST, (33.4, -13.3), *CURVE, *WING, *STUB]
CELLAR = [*WEST, (33.4, -13.3), *CURVE, (1.57, 27.1), (-7.5, 20.9), (-7.5, 8.9), (-19.2, 8.9), (-19.2, 4.6), (-28.0, 4.6), *STUB]
UPPER = [*WEST, (33.4, -13.3), (33.0, 2.0), (27.1, 2.0), (27.1, 8.9), (11.6, 8.9), (11.6, 16.85), (8.6, 17.4), *WING, *STUB]
TOWER = [*WEST, (27.1, -13.3), (27.1, 8.9), (3.6, 8.9), (3.6, 4.6), (-3.6, 4.6), (-3.6, 8.9), (-28.0, 8.9), *STUB]
PLANT = [(-33.3, -12.8), (-28.0, -12.8), (-28.0, -7.6), (19.0, -7.6), (19.0, -26.5), (23.5, -26.5), (23.5, -7.6), (27.1, -7.6), (27.1, 6.5), (23.0, 6.5), (23.0, 8.9), (-11.4, 8.9), (-11.4, 0.4), (-28.0, 0.4), (-28.0, -0.8), (-33.3, -0.8)]
YARD = (33.6, -13.0, 38.0, 13.0)

GX, GY = [-27.5, -19.2, -11.4, -3.6, 3.6, 11.3, 19.0, 26.6], [-15.6, -7.6, 0.4, 8.4]
BUMP = [(3.9, -26.0), (11.3, -26.0), (19.0, -26.0), (23.1, -26.0)]
HALLWAY = [(32.0, 3.2), (30.8, 9.2), (25.4, 11.9), (19.2, 13.9), (13.0, 15.4), (8.0, 16.3)]  # the thick round columns under the terrace
PROW = [(1.5, 15.2), (1.4, 22.6), (-4.6, 13.6), (-4.6, 19.6)]
NORTH = [(-11.2, 13.2), (-17.2, 13.0), (-22.6, 11.2)]


def inside(ring, x, y):
    odd = False
    for (ax, ay), (bx, by) in zip(ring, ring[1:] + ring[:1]):
        if (ay > y) != (by > y) and x < (bx - ax) * (y - ay) / (by - ay) + ax: odd = not odd
    return odd


def grow(ring, by):
    """The outline moved outwards."""
    out, n = [], len(ring)
    for i in range(n):
        (px, py), (qx, qy), (rx, ry) = ring[i - 1], ring[i], ring[(i + 1) % n]
        a, b = math.atan2(qy - py, qx - px) - math.pi / 2, math.atan2(ry - qy, rx - qx) - math.pi / 2
        n0, n1 = (math.cos(a), math.sin(a)), (math.cos(b), math.sin(b)); k = 1 + n0[0] * n1[0] + n0[1] * n1[1]
        out.append((round(qx + (n0[0] + n1[0]) / k * by, 2), round(qy + (n0[1] + n1[1]) / k * by, 2)))
    return out


# The ground. `land` is the terrain as surveyed; the cuts let the lowest storeys into it and the backfill closes them again.
CUTS = [(grow(CELLAR, 2.9), -3.6), (grow(PLANT, 2.4), -8.1), (grow([(-28, -16), (-12, -16), (-12, 8), (-22, 14), (-28, 10.3)], 2.4), 0.6), ([(24, -15), (38, -15), (38, 13), (31, 21), (24, 22)], -3.5)]
_L = json.loads((HERE / "land.json").read_text()); (_ox, _oy, _oz), _yaw = KIT.info["origin"], KIT.info["yaw"]; _c, _s = math.cos(_yaw), math.sin(_yaw)


def _node(i, j):
    X, W = _L["x"] + i * _L["step"] - _ox, _L["z"] + j * _L["step"] - _oz
    return (X * _c - W * _s, -(X * _s + W * _c), _L["rows"][j][i] / 100 - _oy)


SIDE = len(_L["rows"]); NODES = [[_node(i, j) for i in range(SIDE)] for j in range(SIDE)]


def lowered(p):
    z = p[2]
    for ring, top in CUTS:
        if inside(ring, p[0], p[1]): z = min(z, top)
    return z


AFTER = [[(*p[:2], lowered(p)) for p in row] for row in NODES]


def triangles(nodes):
    """The terrain mesh itself, split the way the game splits it."""
    for j in range(SIDE - 1):
        for i in range(SIDE - 1):
            a, b, c, d = nodes[j][i], nodes[j][i + 1], nodes[j + 1][i], nodes[j + 1][i + 1]
            yield (a, c, b); yield (b, c, d)


def land(x, y, nodes=NODES):
    X, W = x * _c - y * _s + _ox, -x * _s - y * _c + _oz
    u, v = (X - _L["x"]) / _L["step"], (W - _L["z"]) / _L["step"]; i, j = int(u), int(v); u -= i; v -= j
    a, b, c, d = nodes[j][i][2], nodes[j][i + 1][2], nodes[j + 1][i][2], nodes[j + 1][i + 1][2]
    return a + (b - a) * u + (c - a) * v if u + v < 1 else d + (c - d) * (1 - u) + (b - d) * (1 - v)


def roll(*key):
    """The same number between 0 and 1 for the same key, on every machine."""
    n = 2166136261
    for b in "|".join(map(str, key)).encode(): n = (n ^ b) * 16777619 & 0xFFFFFFFF
    n ^= n >> 15; n = n * 2246822519 & 0xFFFFFFFF; n ^= n >> 13; n = n * 3266489917 & 0xFFFFFFFF; n ^= n >> 16
    return n / 4294967296


FLOORS = {k: [] for k in range(9)}  # (ring, panel) of every slab, by level
COLUMNS = {k: [] for k in range(9)}  # (x, y, name) of what stands on it


def gap(ring, x, y):
    """How far a point is from a convex piece of floor."""
    if inside(ring, x, y): return 0.0
    best = 1e9
    for (ax, ay), (bx, by) in zip(ring, ring[1:] + ring[:1]):
        dx, dy = bx - ax, by - ay; t = max(0, min(1, ((x - ax) * dx + (y - ay) * dy) / max(dx * dx + dy * dy, 1e-9)))
        best = min(best, math.hypot(ax + dx * t - x, ay + dy * t - y))
    return best


def carriers(k, points, reach=0.45):
    """The names of the slabs of level k under some points, for `supports`."""
    names = []
    for x, y in points:
        near = [(gap(r, x, y), p.name) for r, p in FLOORS[k]]; near = [q for q in near if q[0] < reach]
        if near and min(near)[1] not in names: names.append(min(near)[1])
    return ",".join(names) or None


def on(k, x, y):
    """The slab of level k under a point."""
    return min(((gap(r, x, y), i) for i, (r, _) in enumerate(FLOORS[k])))[1]


def floor(k, x, y, shown=False):
    """Its mesh, in building axes: loose things hang there and go when it goes."""
    return FLOORS[k][on(k, x, y)][1].mesh((0, 0, 0), not shown)


def tilted(name, corners, thickness, build, storey, kind="floor", **props):
    """One panel through three or more points of a plane, any slope. Returns it with a mesh in building axes: see `into`."""
    n = unit(newell(list(corners)))
    if n[2] < 0: n = mul(n, -1)
    flat = math.hypot(n[0], n[1]); down = (n[0] / flat, n[1] / flat) if flat > 1e-6 else (0.0, 1.0)
    yaw, tilt = math.atan2(down[1], down[0]) - math.pi / 2, math.acos(max(-1, min(1, n[2])))
    x, y = (math.cos(yaw), math.sin(yaw), 0.0), (down[0] * math.cos(tilt), down[1] * math.cos(tilt), -math.sin(tilt)); o = corners[0]
    poly = [(dot([c[i] - o[i] for i in range(3)], x), dot([c[i] - o[i] for i in range(3)], y)) for c in corners]
    if area2(poly) < 0: poly = poly[::-1]
    u0, u1, v0, v1 = min(p[0] for p in poly), max(p[0] for p in poly), min(p[1] for p in poly), max(p[1] for p in poly); mu, mv = (u0 + u1) / 2, (v0 + v1) / 2
    centre = tuple(o[i] + x[i] * mu + y[i] * mv - n[i] * thickness / 2 for i in range(3))
    return KIT.panel(name, kind, build, centre, yaw, tilt, (u1 - u0, v1 - v0, thickness), storey, outline=[round(v, 4) for q in poly for v in (q[0] - mu, q[1] - mv)], **props)


def into(panel, inside_=True):
    """Lets a tilted panel take faces given in building axes. Works for `face`, `box` and `beam`."""
    m = panel.mesh(None, inside_)
    class Turned:
        def face(self, pts, material, toward=None):
            o = panel.local((0, 0, 0)); way = None
            if toward: q = panel.local(toward); way = tuple(q[i] - o[i] for i in range(3))
            m.face([panel.local(p) for p in pts], material, way)
        def quad(self, a, b, c, d, material, toward=None): self.face([a, b, c, d], material, toward)
        def beam(self, a, b, w, h, material, up=(0, 0, 1), caps=True):
            o = panel.local((0, 0, 0)); q = panel.local(up); m.beam(panel.local(a), panel.local(b), w, h, material, tuple(q[i] - o[i] for i in range(3)), caps)
        def tube(self, a, b, r, material, sides=8, caps=True): m.tube(panel.local(a), panel.local(b), r, material, sides, caps=caps)
    return Turned()


def without(poly, hole):
    """A convex polygon less a convex hole, in convex pieces."""
    out = []
    if area2(hole) < 0: hole = hole[::-1]
    for (ax, ay), (bx, by) in zip(hole, hole[1:] + hole[:1]):
        a, b = by - ay, ax - bx; c = a * ax + b * ay  # inside is a*x + b*y <= c
        part = clip(poly, -a, -b, -c)
        if len(part) > 2 and abs(area2(part)) > 1e-3: out.append(part)
        poly = clip(poly, a, b, c)
        if len(poly) < 3 or abs(area2(poly)) < 1e-3: break
    return out
