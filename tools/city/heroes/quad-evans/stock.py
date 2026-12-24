"""Furniture, wall colours and a way to fill rooms, for the three old buildings round the Quad (Evans, Flowers, Centennial).

Used at the end of a model, when every wall, door and stair is there: `begin` looks at what stands, `Room` gives a rectangle a
name and colours, `fill` stands things along its walls between doors and windows, and `paint` colours the walls, floors and
ceilings that exist already. Nothing that existed is moved: new panels are only added at the end.
A piece is drawn round a point on the floor, x along the wall behind it, y out into the room, z up."""
import json
import math
import random
import re
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
for folder in ("landmark-supple", "science-kit", "quad-kit"):
    if str(HERE.parent / folder) not in sys.path: sys.path.insert(0, str(HERE.parent / folder))
from kit import LETTERS, Mesh, dot, newell, unit  # noqa: E402
import halls  # noqa: E402
_glaze = halls.glaze
from lab import Frame  # noqa: E402
halls.glaze = _glaze  # lab.py swaps the way windows are drawn for its own; these buildings keep the windows they had

R9 = math.pi / 2
def _query():
    """The kit's letters have no question mark. This building needs one."""
    c, hook = (0.27, 0.73), [math.radians(a) for a in (190, 150, 110, 70, 30, -10, -50, -90)]; p = [(c[0] + r * math.cos(a), c[1] + r * math.sin(a)) for a in hook for r in (0.27, 0.13)]; f = []
    for i in range(len(hook) - 1): f += [(2 * i, 2 * i + 1, 2 * i + 3), (2 * i, 2 * i + 3, 2 * i + 2)]
    for x0, y0, x1, y1 in ((0.2, 0.24, 0.34, 0.6), (0.2, 0.0, 0.34, 0.14)): n = len(p); p += [(x0, y0), (x1, y0), (x1, y1), (x0, y1)]; f += [(n, n + 1, n + 2), (n, n + 2, n + 3)]
    area = lambda t: (p[t[1]][0] - p[t[0]][0]) * (p[t[2]][1] - p[t[0]][1]) - (p[t[1]][1] - p[t[0]][1]) * (p[t[2]][0] - p[t[0]][0])
    return {"w": 0.54, "p": p, "f": [t if area(t) > 0 else t[::-1] for t in f]}
for _font in LETTERS.values(): _font.setdefault("?", _query())
def _stencil():
    """Capitals of straight strokes, as a stencil cuts them: 4 to 14 triangles where the kit's round ones take up to 58. For all small signs indoors."""
    T, W = 0.15, 0.56; l, r, m = T / 2, W - T / 2, W / 2; lo, mi, hi = T / 2, 0.5, 1 - T / 2; top, mid, bot = ((0, hi), (W, hi)), ((T, mi), (W - T, mi)), ((0, lo), (W, lo)); LU, LD, RU, RD = ((l, mi), (l, 1 - T)), ((l, T), (l, mi)), ((r, mi), (r, 1 - T)), ((r, T), (r, mi)); LL, RR, left = ((l, T), (l, 1 - T)), ((r, T), (r, 1 - T)), ((l, 0), (l, 1))
    c = 0.13; rtop, rbot, rmid = ((0, hi), (W - c, hi)), ((0, lo), (W - c, lo)), ((T, mi), (W - c, mi)); looks = {
        "A": [((l, 0), (l, 1 - T)), ((r, 0), (r, 1 - T)), ((c, hi), (W - c, hi)), ((T, 0.42), (W - T, 0.42))], "B": [left, ((T, hi), (W - c, hi)), rmid, ((T, lo), (W - c, lo)), ((r, 0.56), (r, 0.9)), ((r, 0.1), (r, 0.46))], "C": [((c, hi), (W, hi)), ((l, 0.1), (l, 0.9)), ((c, lo), (W, lo))], "D": [left, ((T, hi), (W - c, hi)), ((T, lo), (W - c, lo)), ((r, 0.1), (r, 0.9))],
        "E": [left, ((T, hi), (W, hi)), mid, ((T, lo), (W, lo))], "F": [left, ((T, hi), (W, hi)), mid], "G": [((c, hi), (W, hi)), ((l, 0.1), (l, 0.9)), ((c, lo), (W, lo)), ((r, T), (r, 0.5)), ((0.28, 0.46), (W - T, 0.46))], "H": [left, ((r, 0), (r, 1)), mid], "I": [((l, 0), (l, 1))], "J": [((r, 0.1), (r, 1)), ((c, lo), (W - T, lo)), ((l, 0.1), (l, 0.35))], "K": [left, ((T, 0.45), (r, 1)), ((0.22, 0.52), (r, 0))], "L": [left, ((T, lo), (W, lo))],
        "M": [left, ((0.72, 0), (0.72, 1)), ((T, 0.95), (0.4, 0.45)), ((0.4, 0.45), (0.65, 0.95))], "N": [left, ((r, 0), (r, 1)), ((T, 0.92), (W - T, 0.08))], "O": [((c, hi), (W - c, hi)), ((c, lo), (W - c, lo)), ((l, 0.1), (l, 0.9)), ((r, 0.1), (r, 0.9))], "P": [left, ((T, hi), (W - c, hi)), ((T, 0.45), (W - c, 0.45)), ((r, 0.5), (r, 0.9))], "R": [left, ((T, hi), (W - c, hi)), ((T, 0.45), (W - c, 0.45)), ((r, 0.5), (r, 0.9)), ((0.28, 0.42), (r, 0))],
        "S": [((c, hi), (W, hi)), ((l, 0.55), (l, 0.9)), ((c, mi), (W - c, mi)), ((r, 0.1), (r, 0.45)), ((0, lo), (W - c, lo))], "T": [top, ((m, 0), (m, 1 - T))], "U": [((l, 0.1), (l, 1)), ((r, 0.1), (r, 1)), ((c, lo), (W - c, lo))], "V": [((l, 1), (m, 0)), ((r, 1), (m, 0))], "W": [((l, 1), (0.22, 0)), ((0.22, 0), (0.4, 0.75)), ((0.4, 0.75), (0.58, 0)), ((0.58, 0), (0.72, 1))], "X": [((l, 0), (r, 1)), ((l, 1), (r, 0))], "Y": [((l, 1), (m, 0.45)), ((r, 1), (m, 0.45)), ((m, 0), (m, 0.45))], "Z": [top, bot, ((0.1, T), (W - 0.1, 1 - T))],
        "1": [((0.22, 0), (0.22, 1)), ((0, 0.82), (0.15, 0.95))], "2": [((0, hi), (W - c, hi)), ((r, 0.5), (r, 0.9)), ((r, 0.52), (0.1, 0.12)), bot], "3": [((0, hi), (W - c, hi)), ((0.14, mi), (W - c, mi)), ((0, lo), (W - c, lo)), ((r, 0.55), (r, 0.9)), ((r, 0.1), (r, 0.45))], "4": [((l, 0.35), (l, 1)), ((T, 0.35), (W, 0.35)), ((0.4, 0), (0.4, 0.75))], "5": [((T, hi), (W, hi)), ((l, mi), (l, 1)), ((T, 0.55), (W - c, 0.55)), ((r, 0.1), (r, 0.5)), ((0, lo), (W - c, lo))],
        "6": [((c, hi), (W, hi)), ((l, 0.1), (l, 0.9)), ((T, 0.52), (W - c, 0.52)), ((r, 0.1), (r, 0.47)), ((c, lo), (W - c, lo))], "7": [top, ((r, 1 - T), (0.2, 0))], "8": [((c, hi), (W - c, hi)), ((c, mi), (W - c, mi)), ((c, lo), (W - c, lo)), ((l, 0.55), (l, 0.9)), ((l, 0.1), (l, 0.45)), ((r, 0.55), (r, 0.9)), ((r, 0.1), (r, 0.45))], "9": [((c, hi), (W - c, hi)), ((l, 0.53), (l, 0.9)), ((c, 0.48), (W - T, 0.48)), ((r, 0.1), (r, 0.9)), ((0, lo), (W - c, lo))],
        "?": [((0, hi), (W - c, hi)), ((r, 0.6), (r, 0.9)), ((r, 0.6), (m, 0.42)), ((m, 0.24), (m, 0.44)), ((m, 0), (m, 0.14))], "&": [((l, 0.1), (l, 0.45)), ((c, lo), (0.45, lo)), ((0.13, 0.95), (r, 0.0)), ((0.13, 0.5), (0.4, 0.75)), ((0.13, hi), (0.4, hi))], "'": [((l, 0.7), (l, 1))], ".": [((l, 0), (l, 0.15))], ",": [((l, 0.15), (0.03, -0.12))], "-": [((0, 0.45), (0.3, 0.45))], "/": [((0.05, -0.05), (0.42, 1.05))], " ": []}
    looks["0"] = looks["O"]; looks["Q"] = looks["O"] + [((0.33, 0.25), (r, -0.05))]; out = {}
    for c, strokes in looks.items():
        p, f = [], []
        for (x0, y0), (x1, y1) in strokes: d = math.hypot(x1 - x0, y1 - y0); nx, ny = -(y1 - y0) / d * T / 2, (x1 - x0) / d * T / 2; n = len(p); p += [(x0 - nx, y0 - ny), (x1 - nx, y1 - ny), (x1 + nx, y1 + ny), (x0 + nx, y0 + ny)]; f += [(n, n + 1, n + 2), (n, n + 2, n + 3)]
        out[c] = {"w": {"M": 0.8, "W": 0.8, "I": T, ".": T, "'": T, ",": T, "-": 0.3, "1": 0.3, " ": 0.3, "/": 0.45}.get(c, W), "p": p, "f": f}
    return out
LETTERS["stencil"] = _stencil()
OAK, WALNUT, PINE, IRON, CHROME = "planks#94683c@0.15", "planks#5f4129@0.15", "planks#b08c5c@0.15", "paint#3a3d3f@0.2", "steel#a9adaf@0.1"
WHITE, CREAM, PAPER, BONE, BRASS, BLACK = "paint#dcdcd4@0.1", "paint#e8e0c8@0.1", "paint#ece6d2@0.1", "paint#d9cba8@0.35", "paint#b48a3c@0.2", "paint#1d1f21@0.1"
CLAY, OCHRE, RED, NAVY, GREEN = "paint#a5623f@0.3", "paint#b98a3e@0.2", "paint#7f2a2b@0.15", "paint#26364f@0.15", "paint#3f5a45@0.15"
SPINES = ("canvas#6e2f30@0.2", "canvas#33506a@0.2", "canvas#4c6040@0.2", "canvas#b9a37c@0.2", "canvas#3b3a38@0.2", "canvas#8a5a2a@0.2", "canvas#7c7466@0.2", "canvas#c9bb98@0.2")
rnd = random.Random(1)
kit = b = s = L = TOP = None
HOLES, POSTS, TAKEN, WALLS, ROOMS = {}, {}, {}, {}, []


def begin(hall, levels, tops, storey, seed=7):
    """`levels` are the floors that have rooms, `tops` the ceilings over them, `storey` the number each gives its panels. A part of the
    building with a height of its own is a level of its own. Everything already in the model counts as standing in the way."""
    global kit, b, s, L, TOP, OF
    kit, b, s, L, TOP = hall.kit, hall.inside, hall.street, list(levels), list(tops); OF = list(storey)
    rnd.seed(seed); ROOMS.clear()
    for d in (HOLES, POSTS, TAKEN, WALLS, THIN_WALLS): d.clear(); d.update({k: [] for k in range(len(levels))})
    for p in kit.panels:
        size, o = p.props["size"], p.props.get("opening"); low, high = p.center[2] - size[1] / 2, p.center[2] + size[1] / 2; F = Frame(p.center[0], p.center[1], p.yaw)
        for k, z in enumerate(L):
            if p.kind in ("wall", "partition") and low < z + 1.2 and high > z + 2.0: WALLS[k].append(rect(F, -size[0] / 2, -0.42, size[0] / 2, 0.42)); THIN_WALLS[k].append(rect(F, -size[0] / 2, -size[2] / 2, size[0] / 2, size[2] / 2))
            if o and p.kind in ("wall", "partition") and z - 0.1 <= p.center[2] + o[1] < z + 3:
                c = (o[0] + o[2]) / 2; HOLES[k].append((*F(c, 0), (o[2] - o[0]) / 2, p.center[2] + o[1] - z < 0.12, p.yaw))
            if p.kind == "column" and low < z + 1 and high > z + 1: POSTS[k].append((*p.center[:2], max(size[0], size[2]) / 2))
            if p.kind in ("parapet", "rail") and z - 0.1 <= low < z + 1.5: TAKEN[k].append(rect(F, -size[0] / 2, -size[2] / 2, size[0] / 2, size[2] / 2))
    # Where the missions put people: every spot in before.json that was free keeps a square metre to itself.
    info, was = (json.loads((kit.folder / n).read_text()) for n in ("hero.json", "before.json")); (ox, oy, oz), c, q = info["origin"], math.cos(info["yaw"]), math.sin(info["yaw"])
    for x, y, z, floor, *free_ in was["stands"].values():
        if not free_ or not free_[0]: continue
        dx, dz = x - ox, z - oz
        for k, level in enumerate(L):
            if abs(floor - oy - level) < 0.15: TAKEN[k].append(rect(Frame(dx * c - dz * q, -dx * q - dz * c), -0.5, -0.5, 0.5, 0.5))


def rect(F, u0, v0, u1, v1): return [F(u0, v0), F(u1, v0), F(u1, v1), F(u0, v1)]
def within(ring, x, y):
    side = [(z[0] - a[0]) * (y - a[1]) - (z[1] - a[1]) * (x - a[0]) for a, z in zip(ring, ring[1:] + ring[:1])]
    return all(v >= -1e-9 for v in side) or all(v <= 1e-9 for v in side)
def far_from(ring, x, y):
    if within(ring, x, y): return 0.0
    best = 9e9
    for a, z in zip(ring, ring[1:] + ring[:1]):
        l = math.dist(a, z) ** 2 or 1; t = max(0, min(1, ((x - a[0]) * (z[0] - a[0]) + (y - a[1]) * (z[1] - a[1])) / l)); best = min(best, math.hypot(x - a[0] - t * (z[0] - a[0]), y - a[1] - t * (z[1] - a[1])))
    return best
def apart(p, q, gap):
    for ring in (p, q):
        for a, z in zip(ring, ring[1:] + ring[:1]):
            l = math.dist(a, z) or 1; n = ((z[1] - a[1]) / l, -(z[0] - a[0]) / l); P1, Q1 = [n[0] * v[0] + n[1] * v[1] for v in p], [n[0] * v[0] + n[1] * v[1] for v in q]
            if min(P1) > max(Q1) + gap or min(Q1) > max(P1) + gap: return True
    return False
def lane(x, y, w, yaw, deep=1.25):
    """The floor in front of and behind a doorway that has to stay clear."""
    return rect(Frame(x, y, yaw), -w - 0.12, -deep, w + 0.12, deep)
def free(ring, k, gap=0.03):
    return all(apart(ring, lane(*h[:3], h[4]), 0) for h in HOLES[k] if h[3]) and all(far_from(ring, x, y) > r + 0.05 for x, y, r in POSTS[k]) and all(apart(ring, q, gap) for q in TAKEN[k])
def take(ring, k): TAKEN[k].append(ring)
def pick(*of): return of[int(rnd.random() * len(of))]


class In(Mesh):
    """Lets a drawing made round a point on the floor land in a mesh with other axes."""
    def __init__(self, m, F, z): self.m, self.F, self.z = m, F, z
    def face(self, points, material, toward=None, normals=None): F, z = self.F, self.z; self.m.face([F(p[0], p[1], z + p[2]) for p in points], material, F.way(*toward) if toward else None, [F.way(*n) for n in normals] if normals else None)
    def text(self, words, at, height, material, depth=0.01, right=(1, 0, 0), up=(0, 0, 1), **more): more.setdefault("font", "stencil"); return self.m.text(words, self.F(at[0], at[1], self.z + at[2]), height, material, depth, right=self.F.way(*right), **more)


def turn(G, u=0.0, v=0.0, a=0.0): return Frame(*G(u, v), G.angle + a)
def solid(G, name, w, d, high, k, build="woodDoor", kind="parapet", z=0.0, **more):
    """A piece with a panel of its own: cover, and breakable."""
    zz = L[k] + z; p = kit.panel(s.name(name), kind, build, (G.x, G.y, zz + high / 2), G.angle, 0, (w, high, d), OF[k], **more); return p.mesh((G.x, G.y, zz), True)
def loose(G, k, reach=0.3): return In(b.on(*G(0, reach), L[k]), G, L[k])
def over(G, k): return In(b.above(G.x, G.y, L[k]), G, L[k])
def put(x, y, a=0.0): return Frame(x, y, a)
def stand(G, k, w, d, draw, *args, back=True, gap=0.03, must=True, **more):
    """Draws a piece if its floor is free, and takes the floor. `back`: it stands with its back at G, else round it."""
    ring = rect(G, -w / 2, 0.02 if back else -d / 2, w / 2, d if back else d / 2)
    if not free(ring, k, gap):
        if must: print(f"  no room for {draw.__name__} at {G.x:.1f}, {G.y:.1f} on {k}")
        return False
    take(ring, k); draw(G, k, *args, **more); return True


# ---- Rooms and their colours.
class Room:
    """A rectangle of a floor. Colours: `wall` and `dado` (up to `dado_top`) with a painted line `rail` between, `floor`, `ceil`, `skirt`."""
    def __init__(self, k, name, x0, y0, x1, y1, wall=None, dado=None, floor=None, ceil=None, skirt=None, rail=None, dado_top=1.1):
        self.k, self.name, self.box, self.wall, self.dado, self.floor, self.ceil, self.skirt, self.rail, self.dado_top = k, name, (x0, y0, x1, y1), wall, dado, floor, ceil, skirt, rail, dado_top; ROOMS.append(self)
    @property
    def mid(self): x0, y0, x1, y1 = self.box; return ((x0 + x1) / 2, (y0 + y1) / 2)
    def side(self, which):
        """Where a wall begins, looking at it from inside, and how long it is. v runs into the room."""
        x0, y0, x1, y1 = self.box; e = 0.08
        return {"s": (Frame(x0, y0 + e, 0), x1 - x0), "e": (Frame(x1 - e, y0, R9), y1 - y0), "n": (Frame(x1, y1 - e, 2 * R9), x1 - x0), "w": (Frame(x0 + e, y1, -R9), y1 - y0)}[which]
    def fill(self, names, sides="senw"):
        """`names`: a list for all sides, or a dict by side ('*' for the rest)."""
        if isinstance(names, str): names = names.split(", ")
        if isinstance(names, dict):
            for q in sides:
                if q in names: fill([self.side(q)], self.k, names[q])
            if "*" in names: fill([self.side(q) for q in sides if q not in names], self.k, names["*"])
        else: fill([self.side(q) for q in sides], self.k, names)
        return self
    def lamps(self, nx, ny, kind="panel", circuit=None, candela=1500, radius=9, lit=None, hang=0.0, color="#ffe2bd", w=0.6, d=1.2):
        x0, y0, x1, y1 = self.box
        for i in range(nx):
            for j in range(ny): lamp(x0 + (x1 - x0) * (i + 0.5) / nx, y0 + (y1 - y0) * (j + 0.5) / ny, self.k, kind, circuit, candela, radius, lit(i, j) if lit else (i + j) % 2 == 0, hang, color, w, d)
        return self


def lamp(x, y, k, kind="panel", circuit="room", candela=1500, radius=9, light=True, hang=0.0, color="#ffe2bd", w=0.6, d=1.2):
    """`panel` in the ceiling, `tube` a long one on wires, `globe` and `shade` on a rod."""
    top = TOP[k]; m = b.above(x, y, top - 1.8); G = "paint#fff4e0@0!0.45" if light else "paint#e6e2d6@0.05"
    if kind == "panel": m.face([(x + i * w / 2 + i * 0.05, y + j * d / 2 + j * 0.05, top - 0.012) for i, j in ((-1, -1), (1, -1), (1, 1), (-1, 1))], WHITE, (0, 0, -1)); m.face([(x + i * w / 2, y + j * d / 2, top - 0.02) for i, j in ((-1, -1), (1, -1), (1, 1), (-1, 1))], G, (0, 0, -1)); low = top - 0.3
    else:
        drop = hang or 0.8; low = top - drop
        if kind == "tube": [m.beam((x + o * w * 0.4, y + o * d * 0.4, low), (x + o * w * 0.4, y + o * d * 0.4, top), 0.012, 0.012, IRON, caps=False) for o in (-1, 1)]; m.box((x - w / 2, y - d / 2, low), (x + w / 2, y + d / 2, low + 0.07), IRON, "z-"); m.face([(x + i * w / 2, y + j * d / 2, low) for i, j in ((-1, -1), (1, -1), (1, 1), (-1, 1))], G, (0, 0, -1))
        elif kind == "globe": m.beam((x, y, low + 0.15), (x, y, top), 0.02, 0.02, BRASS, caps=False); m.lathe([(0, -0.17), (0.16, -0.05), (0.05, 0.16)], (x, y, low), G, 6)
        else: m.beam((x, y, low + 0.2), (x, y, top), 0.016, 0.016, BLACK, caps=False); m.lathe([(0.24, 0), (0.05, 0.22)], (x, y, low), GREEN if kind == "shade" else kind, 6); m.face([(x + 0.2 * math.cos(a), y + 0.2 * math.sin(a), low + 0.02) for a in [i * 1.047 for i in range(6)]], G, (0, 0, -1)); low -= 0.1
    if light: kit.light((x, y, low - 0.1), color, candela, radius, circuit)


def cut(poly, axis, at):
    """A convex polygon in space, cut where one coordinate reaches a value: (below, above)."""
    lo, hi = [], []
    for p, q in zip(poly, poly[1:] + poly[:1]):
        a, c = p[axis] - at, q[axis] - at
        if a <= 1e-6: lo.append(p)
        if a >= -1e-6: hi.append(p)
        if a * c < 0 and abs(a) > 1e-6 and abs(c) > 1e-6: t = a / (a - c); r = tuple(u + (v - u) * t for u, v in zip(p, q)); lo.append(r); hi.append(r)
    size = lambda g: len(g) > 2 and dot(newell(g), newell(g)) > 1e-7
    return lo if size(lo) else None, hi if size(hi) else None


def paint(walls, floors, ceilings, skirts=()):
    """Colours what is there. The names are the materials that may change; each face takes the colours of the room it looks into and is
    cut where a room ends. Rooms given later win."""
    done = 0
    for p in list(kit.panels):
        c0, s0 = math.cos(p.yaw), math.sin(p.yaw)
        if p.tilt or p.kind not in ("wall", "partition", "floor", "roof"): continue
        for (origin, inside, _), mesh in p.meshes.items():
            to = lambda q: (origin[0] + q[0] * c0 - q[1] * s0, origin[1] + q[0] * s0 + q[1] * c0, origin[2] + q[2]); back = lambda q: ((q[0] - origin[0]) * c0 + (q[1] - origin[1]) * s0, (q[1] - origin[1]) * c0 - (q[0] - origin[0]) * s0, q[2] - origin[2])
            for mat in [q for q in mesh.parts if q in walls or q in floors or q in ceilings or q in skirts]:
                pos, _n, idx = mesh.parts[mat]; faces = {}
                for a, i, j in zip(*[iter(idx)] * 3): faces.setdefault(a, [a]).extend(v for v in (i, j) if v not in faces.get(a, [a]))
                kept = []
                for ids in faces.values():
                    poly = [to(pos[i]) for i in ids]; n = unit(newell(poly)); mid = [sum(q[i] for q in poly) / len(poly) for i in range(3)]
                    if mat in skirts and (abs(n[2]) > 0.5 or (n[1] * c0 - n[0] * s0) * sum(pos[i][1] for i in ids) < 0): continue  # its back, and the top of a skirting board, 3 cm deep: nobody misses it
                    if abs(n[2]) < 0.5 and mat not in walls and mat not in skirts or n[2] > 0.5 and mat not in floors or n[2] < -0.5 and mat not in ceilings: kept.append((poly, mat, n)); continue
                    probe = [v + 0.3 * w for v, w in zip(mid, n)]; todo = [poly]
                    for r in reversed(ROOMS):
                        z = L[r.k]; x0, y0, x1, y1 = r.box
                        if not z - 0.5 < probe[2] < TOP[r.k] + 0.5 or n[2] > 0.5 and abs(mid[2] - z) > 0.1 or n[2] < -0.5 and abs(mid[2] - TOP[r.k]) > 0.3: continue
                        rest = []
                        for g in todo:
                            for axis, lo, hi in ((0, x0, x1), (1, y0, y1)):
                                if abs(n[axis]) > 0.7 and abs(n[2]) < 0.5:  # a wall that runs across this axis: is the room before it?
                                    if not lo < probe[axis] < hi: rest.append(g); g = None
                                else:
                                    low, g = cut(g, axis, lo)
                                    if low: rest.append(low)
                                    if g:
                                        g, high = cut(g, axis, hi)
                                        if high: rest.append(high)
                                if not g: break
                            if not g: continue
                            if n[2] > 0.5: kept.append((g, r.floor or mat, n))
                            elif n[2] < -0.5: kept.append((g, r.ceil or mat, n))
                            elif mat in skirts: kept.append((g, r.skirt or mat, n))
                            elif not r.dado: kept.append((g, r.wall or mat, n))
                            else:
                                low, g = cut(g, 2, z + r.dado_top)
                                if low: kept.append((low, r.dado, n))
                                if g and r.rail and r.k in RAILS:
                                    line, g = cut(g, 2, z + r.dado_top + 0.07)
                                    if line: kept.append((line, r.rail, n))
                                if g: kept.append((g, r.wall or mat, n))
                        todo = rest
                        if not todo: break
                    kept += [(g, mat, n) for g in todo]
                mesh.parts.pop(mat); n3 = lambda n: (n[0] * c0 + n[1] * s0, n[1] * c0 - n[0] * s0, n[2]); done += len(kept)
                mesh_kept.setdefault(id(mesh), (mesh, []))[1].extend(([back(q) for q in g], m2, n3(n)) for g, m2, n in kept)
    for mesh, faces in mesh_kept.values():
        for g, m2, n in faces: mesh.face(g, m2, n)
    mesh_kept.clear(); return done
mesh_kept = {}


RAILS = {0, 2, 4}  # floors with a painted line over the dado; elsewhere the two colours meet
OPEN = set()  # levels where one can stand high and look down on things
def trim():
    """Drops faces nobody can see: undersides that hang lower than a crouching eye, and backs that lean on a wall. Returns how many triangles."""
    gone = 0; seen = {k: [q for q in WALLS[k]] for k in WALLS}
    for p in kit.panels:
        if p.tilt or p.kind in ("stair", "door", "window"): continue
        c0, s0 = math.cos(p.yaw), math.sin(p.yaw); solid_ = p.kind in ("wall", "partition")
        for (o, inside, _), mesh in p.meshes.items():
            if not inside: continue
            for mat in list(mesh.parts):
                pos, nor, idx = mesh.parts[mat]; keep = []
                for t in range(0, len(idx), 3):
                    tri = [pos[i] for i in idx[t:t + 3]]; u, v = [[tri[j][i] - tri[0][i] for i in range(3)] for j in (1, 2)]; n = (u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]); l = math.sqrt(dot(n, n)) or 1; n = [q / l for q in n]
                    x, y, z = [sum(q[i] for q in tri) / 3 for i in range(3)]; x, y, z = o[0] + x * c0 - y * s0, o[1] + x * s0 + y * c0, o[2] + z; below = max((q for q in L if q < z + 0.05), default=None); hide = False
                    if below is not None:
                        k = L.index(below); hide = n[2] < -0.9 and z - below < 0.95 or n[2] > 0.95 and z - below > 2.0 and k not in OPEN and not solid_ and p.kind != 'floor' or n[2] > 0.95 and solid_ and not 0.3 < z - below < 3.4 or n[2] > 0.95 and z > TOP[k] - 1.2 and z < TOP[k] - 0.03 and k not in OPEN and p.kind != 'floor'
                        if not hide and not solid_ and abs(n[2]) < 0.1: a, e = n[0] * c0 - n[1] * s0, n[0] * s0 + n[1] * c0; hide = z - below < 1.9 and any(q[0][0] - 9 < x < q[0][0] + 9 and within(q, x + a * 0.05, y + e * 0.05) and not within(q, x - a * 0.3, y - e * 0.3) for q in THIN_WALLS[k])
                    if hide: gone += 1
                    else: keep += idx[t:t + 3]
                if len(keep) == len(idx): continue
                used = sorted(set(keep)); new = {i: j for j, i in enumerate(used)}
                if used: mesh.parts[mat] = ([pos[i] for i in used], [nor[i] for i in used], [new[i] for i in keep])
                else: mesh.parts.pop(mat)
    return gone
THIN_WALLS = {}


# ---- Along the walls.
def spans(G, long_, k, z_door=0.3):
    """The free stretches of a wall that starts at G and runs along its u, and whether they have a window over them."""
    cuts = [(0.0, 0.1), (long_ - 0.1, long_)]; n = int(long_ / 0.2)
    cuts += [(i * 0.2 - 0.12, i * 0.2 + 0.12) for i in range(1, n) if not any(within(q, *G(i * 0.2, -0.08)) for q in WALLS[k])]  # no wall behind
    for x, y, w, door, _ in HOLES[k]:
        r = (x - G.x, y - G.y); u, v = r[0] * G.c + r[1] * G.s, -r[0] * G.s + r[1] * G.c
        if abs(v) < 0.6: cuts.append((u - w - (z_door if door else 0.08), u + w + (z_door if door else 0.08)))
        elif door and 0 < v < 1.0: cuts.append((u - w - 0.1, u + w + 0.1))
    out, s0 = [], 0.0
    for a, e in sorted(q for q in cuts if q[1] > 0 and q[0] < long_):
        if a - s0 > 0.4: out.append((s0, a))
        s0 = max(s0, e)
    return out
def windows(G, long_, k):
    """Windows along a wall: (middle, half width)."""
    out = []
    for x, y, w, door, _ in HOLES[k]:
        r = (x - G.x, y - G.y); u, v = r[0] * G.c + r[1] * G.s, -r[0] * G.s + r[1] * G.c
        if not door and abs(v) < 0.6 and 0 < u < long_: out.append((u, w))
    return sorted(out)
def fill(runs, k, names):
    """Every named thing once, where there is most room for it, evenly spaced; the rest of the wall stays quiet. 'low:' things go under windows."""
    under = [n[4:] for n in names if n.startswith("low:")]; names = [n for n in names if not n.startswith("low:")]
    slots = [[G, a, e, []] for G, long_ in runs for a, e in spans(G, long_, k)]; room = lambda q: q[2] - q[1] - sum(ITEMS[n][0] + 0.2 for n in q[3])
    for n in names:
        fit = [q for q in slots if room(q) > ITEMS[n][0] + 0.1]
        if fit: max(fit, key=lambda q: room(q) / (1 + 0.6 * len(q[3])))[3].append(n)
        else: MISSED.append((k, n))
    for G, a, e, row in slots:
        gap = (e - a - sum(ITEMS[n][0] for n in row)) / (len(row) + 1); u = a
        for n in row:
            w, d, draw = ITEMS[n]; u += gap
            for shift in (0, *(o * v * gap for v in (0.35, 0.7, 0.95) for o in (-1, 1))) if d else (0,):
                ring = rect(G, u + shift, 0.03, u + shift + w, max(d, 0.03))
                if d and not free(ring, k): continue
                draw(turn(G, u + shift + w / 2, 0.02 if d else 0.0), k)
                if d: take(ring, k)
                break
            else: MISSED.append((k, n))
            u += w
    spots = [(G, u, w) for G, long_ in runs for u, w in windows(G, long_, k)]
    if under:
        for i, (G, u, w) in enumerate(spots):
            n = under[i % len(under)]; iw, d, draw = ITEMS[n]
            if n == "none" or not free(ring := rect(G, u - iw / 2, 0.03, u + iw / 2, d), k): continue
            draw(turn(G, u, 0.02), k); take(ring, k)
MISSED = []
THIN = 2.8  # how wide a book is where books are not the point


# ---- Small things. What stands on a shelf against a wall is drawn from the front only (`front`): nobody gets behind it.
def arc_(m, profile, at, mat, n=3):
    for (r0, z0), (r1, z1) in zip(profile, profile[1:]):
        for i in range(n): a, e = math.pi * i / n, math.pi * (i + 1) / n; m.face([(at[0] + r * math.cos(t), at[1] + r * math.sin(t), at[2] + z) for r, z, t in ((r0, z0, a), (r0, z0, e), (r1, z1, e), (r1, z1, a)) if r > 0 or t == a], mat, (math.cos((a + e) / 2), math.sin((a + e) / 2), (r0 - r1) / max(0.02, z1 - z0)), None)
def flat(m, x0, x1, z0, z1, mat, y=0.012): m.upright([(x0, z0), (x1, z0), (x1, z1), (x0, z1)], y, mat)
def top_(m, x0, y0, x1, y1, z, mat): m.face([(x0, y0, z), (x1, y0, z), (x1, y1, z), (x0, y1, z)], mat, (0, 0, 1))
def sheet(m, x, y, z, w=0.21, d=0.3, a=None, mat=None):
    a = rnd.uniform(-0.4, 0.4) if a is None else a; c, e = math.cos(a), math.sin(a); m.face([(x + p * w / 2 * c - q * d / 2 * e, y + p * w / 2 * e + q * d / 2 * c, z + 0.004) for p, q in ((-1, -1), (1, -1), (1, 1), (-1, 1))], mat or pick(PAPER, "paint#e2dcc2@0.1", "paint#d6dcd8@0.05"), (0, 0, 1))
def pile(m, x, y, z, n=3):
    for i in range(n):
        w, d, h, o = rnd.uniform(0.09, 0.12), rnd.uniform(0.12, 0.16), rnd.uniform(0.025, 0.05), rnd.uniform(-0.02, 0.02); m.box((x - w + o, y - d, z), (x + w + o, y + d, z + h), pick(*SPINES), "z-" if i == n - 1 else "z- z+"); z += h
def mug(m, x, y, z): m.lathe([(0.04, 0), (0.042, 0.09)], (x, y, z), pick(RED, WHITE, NAVY, "paint#5a7a6a@0.1", OCHRE), 5); m.lathe([(0, 0.07), (0.04, 0.071)], (x, y, z), "paint#2c1c12@0", 5)
def screen(m, x, y, z, w=0.5, on=False): m.box((x - w / 2, y - 0.02, z + 0.12), (x + w / 2, y + 0.02, z + 0.12 + w * 0.6), BLACK); flat(m, x - w / 2 + 0.015, x + w / 2 - 0.015, z + 0.135, z + 0.105 + w * 0.6, "paint#7fa6b8@0!0.5" if on else "paint#0f1519@0", y + 0.022); m.box((x - 0.09, y - 0.08, z), (x + 0.09, y + 0.08, z + 0.015), BLACK, "z-"); m.box((x - 0.02, y - 0.03, z), (x + 0.02, y - 0.01, z + 0.14), BLACK, "z- z+ y+")
def keys(m, x, y, z): m.box((x - 0.2, y - 0.07, z), (x + 0.2, y + 0.07, z + 0.02), "paint#2a2d30@0.1", "z-")
def desklamp(m, x, y, z, on=False): m.lathe([(0.08, 0), (0.012, 0.03), (0.012, 0.3)], (x, y, z), BRASS, 4); m.beam((x - 0.13, y, z + 0.34), (x + 0.13, y, z + 0.34), 0.1, 0.07, "paint#2c5a40@0.05" + ("!0.3" if on else ""))
def phone(m, x, y, z, mat=BLACK): m.box((x - 0.1, y - 0.09, z), (x + 0.1, y + 0.09, z + 0.05), mat, "z-"); m.box((x - 0.12, y - 0.03, z + 0.06), (x + 0.12, y + 0.02, z + 0.1), mat, "z-")
def globe(m, x, y, z, r=0.16): m.lathe([(r * 0.6, 0), (r * 0.15, r * 0.2), (r * 0.12, r * 0.6)], (x, y, z), OAK, 6); m.lathe([(0, r * 0.6), (r * 0.72, r * 0.9), (r, r * 1.6), (r * 0.72, r * 2.3), (0, r * 2.6)], (x, y, z), "paint#4d7f96@0.1", 9); [m.face([(x + 1.02 * r * math.cos(a) * c, y + 1.02 * r * math.sin(a) * c, z + r * (1.6 + 1.02 * e)) for a, c, e in ((t, 0.98, -0.2), (t + 0.8, 0.98, 0.1), (t + 0.6, 0.72, 0.68), (t + 0.1, 0.8, 0.55))], "paint#a99a62@0.2", (math.cos(t + 0.4), math.sin(t + 0.4), 0.3)) for t in (0.3, 2.2, 4.4)]
def bowl(m, x, y, z, r=0.12, mat=CLAY): m.lathe([(r * 0.5, 0), (r, r * 0.8)], (x, y, z), mat, 6); m.lathe([(0, r * 0.55), (r * 0.95, r * 0.79)], (x, y, z), "paint#4a2c1e@0.3", 6)
def jug(m, x, y, z, r=0.13, mat=None, band=None, front=False):
    mat = mat or pick(CLAY, "paint#b98660@0.3", "paint#7e4a34@0.3", "paint#c7ab82@0.3", "paint#5a4a40@0.3"); h = rnd.uniform(1.7, 2.4) * r
    if front: arc_(m, [(r * 0.5, 0), (r, h * 0.45), (r * 0.45, h * 0.85), (r * 0.6, h)], (x, y, z), mat); band and arc_(m, [(r * 1.0, h * 0.4), (r * 0.97, h * 0.52)], (x, y + 0.004, z), band); return
    m.lathe([(r * 0.5, 0), (r, h * 0.45), (r * 0.45, h * 0.85), (r * 0.6, h)], (x, y, z), mat, 6); m.lathe([(0, h * 0.95), (r * 0.58, h * 0.99)], (x, y, z), "paint#2a1a14@0.2", 6)
    if band: m.lathe([(r * 0.96, h * 0.38), (r * 1.02, h * 0.45), (r * 0.9, h * 0.56)], (x, y, z), band, 7)
def basket(m, x, y, z, r=0.2, front=False):
    if front: arc_(m, [(r * 0.8, 0), (r, r * 0.5)], (x, y, z), "canvas#a98a55@0.35"); arc_(m, [(r, r * 0.5), (r, r * 0.7)], (x, y, z), "canvas#6d3a26@0.3"); arc_(m, [(r, r * 0.7), (r * 0.96, r)], (x, y, z), "canvas#a98a55@0.35"); return
    m.lathe([(r * 0.8, 0), (r, r), (r * 0.94, r * 1.05), (r * 0.7, r * 0.15), (0, r * 0.12)], (x, y, z), "canvas#a98a55@0.35", 8); m.lathe([(r * 0.93, r * 0.55), (r * 0.97, r * 0.75)], (x, y, z), "canvas#6d3a26@0.3", 8)
def carton(m, x, y, z, back="z-"): w, d, h = rnd.uniform(0.14, 0.2), rnd.uniform(0.1, 0.15), rnd.uniform(0.14, 0.26); m.box((x - w, y - d, z), (x + w, y + d, z + h), pick("canvas#9c7b50@0.2", "canvas#a98a5e@0.2", "canvas#8d8f86@0.2"), back); flat(m, x - 0.07, x + 0.07, z + h * 0.35, z + h * 0.7, PAPER, y + d + 0.003)
def skull(m, x, y, z, r=0.085, a=0.0, kind=0, mat=BONE, fine=True):
    """A human skull or a cast of an older one: the older `kind`, the lower the brow, the bigger the jaw and the smaller the vault."""
    if not fine:
        q = In(m, Frame(x, y, a), z); up = (1.0, 0.86, 0.72, 0.6)[kind]; f = r * (0.92 + (0.0, 0.18, 0.4, 0.62)[kind]); h = r * 1.15; g = r * 0.46; q.lathe([(r * 0.62, h * 0.45), (r * 0.95, h * (0.85 + 0.6 * up)), (0, h * (0.85 + 1.12 * up))], (0, -r * 0.12, 0), mat, 6)
        q.face([(-g, r * 0.7, h), (g, r * 0.7, h), (g * 0.75, f, 0), (-g * 0.75, f, 0)], mat, (0, 1, 0.2)); [q.face([(o * g, r * 0.7, h), (o * g * 0.75, f, 0), (o * r * 0.8, 0, h * 0.2), (o * r * 0.86, 0, h)], mat, (o, 0.4, 0)) for o in (-1, 1)]
        for o in (-1, 1): q.face([(o * r * 0.1, r * 0.9, h * 0.6), (o * r * 0.5, r * 0.87, h * 0.7), (o * r * 0.28, r * 0.82, h * 1.0)], "paint#2a2118@0.2", (0, 1, 0))
        return
    q = In(m, Frame(x, y, a), z); up = (1.0, 0.86, 0.72, 0.6)[kind]; snout = (0.0, 0.18, 0.4, 0.62)[kind]; h = r * 1.15
    vault = [(r * 0.55, h * 0.55), (r * 0.98, h * 0.85), (r * 0.94, h * (0.85 + 0.55 * up)), (r * 0.5, h * (0.85 + 1.0 * up)), (0, h * (0.85 + 1.1 * up))]; q.lathe(vault, (0, -r * 0.12, 0), mat, 7)
    f, g = r * (0.92 + snout), r * 0.5; q.face([(-g, r * 0.7, h), (g, r * 0.7, h), (g * 0.75, f, h * 0.1), (-g * 0.75, f, h * 0.1)], mat, (0, 1, 0.2)); q.box((-g, -r * 0.1, 0), (g, f * 0.96, h * 0.24), mat, "z- y-")
    for o in (-1, 1): q.face([(o * g, r * 0.7, h), (o * g * 0.75, f, h * 0.1), (o * r * 0.7, 0, h * 0.1), (o * r * 0.86, 0, h)], mat, (o, 0.4, 0)); q.face([(o * r * 0.12, r * 0.82 + r * 0.1 * snout, h * 0.62), (o * r * 0.46, r * 0.8, h * 0.64), (o * r * 0.5, r * 0.74 + 0.006, h * 0.95), (o * r * 0.14, r * 0.74 + 0.006, h * 0.95)], "paint#2a2118@0.2", (0, 1, 0))
    if kind: q.beam((-r * 0.62, r * 0.74, h * 1.02), (r * 0.62, r * 0.74, h * 1.02), 0.035 + 0.01 * kind, 0.022, mat)
def mask(m, x, z, h=0.42, kind=0, y=0.0):
    """A carved face on the wall, one of six."""
    A, C = (("planks#6b4026@0.2", "paint#e5dcc4@0.2"), ("paint#8c2f24@0.2", "paint#e9e2d0@0.2"), ("planks#8a5b32@0.2", BLACK), ("paint#2f6d68@0.2", OCHRE), ("paint#e4dcc6@0.2", RED), ("planks#3f2a1d@0.2", OCHRE))[kind % 6]; w = h * (0.3, 0.36, 0.26, 0.34, 0.4, 0.3)[kind % 6]
    ring = [(0, h * 0.5), (w * 0.75, h * 0.42), (w, h * 0.1), (w * 0.72, -h * 0.3), (0, -h * 0.5), (-w * 0.72, -h * 0.3), (-w, h * 0.1), (-w * 0.75, h * 0.42)]; tip = (x, y + 0.13, z)
    for (a, c), (d, e) in zip(ring, ring[1:] + ring[:1]): m.face([(x + a, y + 0.01, z + c), (x + d, y + 0.01, z + e), tip], A, ((a + d), 0.35 * h, (c + e)))
    for o in (-1, 1): m.face([(x + o * w * 0.24, y + 0.128, z + h * 0.1), (x + o * w * 0.62, y + 0.092, z + h * 0.08), (x + o * w * 0.45, y + 0.1, z + h * 0.19)], C, (0, 1, 0)); m.face([(x + o * w * 0.8, y + 0.05, z + h * 0.0), (x + o * w * 0.5, y + 0.09, z - h * 0.16), (x + o * w * 0.75, y + 0.05, z - h * 0.18)], C, (0, 1, 0)) if kind % 2 else None
    m.beam((x, y + 0.135, z + h * 0.14), (x, y + 0.17, z - h * 0.08), 0.035, 0.03, C if kind % 3 == 0 else A, up=(0, 1, 0)); m.box((x - w * 0.3, y + 0.05, z - h * 0.28), (x + w * 0.3, y + 0.11, z - h * 0.22), C, "y-")
    if kind % 3 == 1: [m.beam((x + a * w * 1.2, y + 0.02, z + h * 0.4 - abs(a) * h * 0.2), (x + a * w * 2.0, y + 0.03, z + h * 0.85 - abs(a) * h * 0.4), 0.03, 0.008, pick(C, OCHRE, CREAM), up=(0, 1, 0), caps=False) for a in (-1, -0.6, -0.2, 0.2, 0.6, 1)]
def books(m, x0, x1, z, y, high=0.34, full=0.93, lean=True, thin=1.0):
    """A shelf of spines, each with its own height, colour and title band."""
    x = x0; last = None
    while x < x1 - 0.03:
        if rnd.random() > full: x += rnd.uniform(0.05, 0.16) if rnd.random() < 0.8 else 0; last = None; continue
        run, look, h = rnd.choice((1, 1, 1, 2, 4)), pick(*SPINES), rnd.uniform(0.6, 0.93) * high
        for _ in range(run):
            w = rnd.uniform(0.022, 0.06) * thin
            if x + w > x1: return
            hh = h if run > 1 else rnd.uniform(0.58, 0.93) * high; o = rnd.uniform(0, 0.02); m.upright([(x, z), (x + w - 0.002, z), (x + w - 0.002, z + hh), (x, z + hh)], y - o, look)
            if w > 0.045 * thin and rnd.random() < 0.3: m.upright([(x, z + hh * 0.68), (x + w - 0.002, z + hh * 0.68), (x + w - 0.002, z + hh * 0.78), (x, z + hh * 0.78)], y - o + 0.002, BRASS)
            x += w


# ---- Furniture against a wall (G at the wall) ...
def bookcase(G, k, w=1.2, high=2.1, mat=OAK, d=0.34, full=0.93, rows=None, things=0.12, thin=None):
    m = solid(turn(G, 0, d / 2), "bookcase", w, d, high, k); m = In(m, Frame(0, -d / 2, 0), 0); H = w / 2; rows = rows or max(1, int((high - 0.1) / 0.36)); step = (high - 0.12) / rows
    m.box((-H, 0, 0), (H, d, high), mat, "z- y- y+"); flat(m, -H, H, 0, high, "paint#2b211a@0.2", d - 0.06)
    for x in (-H, H - 0.03): m.box((x, d - 0.06, 0), (x + 0.03, d, high), mat, "z- z+ y- " + ("x-" if x < 0 else "x+"))
    for r in range(rows + 1): z = 0.08 + r * step; m.box((-H + 0.03, d - 0.06, z - 0.03), (H - 0.03, d, z), mat, "y- x- x+ z-")
    for r in range(rows):
        z = 0.08 + r * step
        if rnd.random() < things: jug(m, rnd.uniform(-H + 0.2, H - 0.2), d - 0.1, z, 0.08, front=True) if rnd.random() < 0.5 else pile(m, rnd.uniform(-H + 0.2, H - 0.2), d - 0.12, z, 3)
        else: books(m, -H + 0.04, H - 0.04, z, d - 0.02, step - 0.03, full, thin=thin or THIN)
def cabinet(G, k, w=0.9, high=1.35, kind="files", mat=None, d=0.5):
    """`files` with label cards, `doors`, or `flat` drawers for maps."""
    mat = mat or {"files": "paint#6f7a72@0.25", "doors": OAK, "flat": OAK}[kind]; m = solid(turn(G, 0, d / 2), "cabinet", w, d, high, k); m = In(m, Frame(0, -d / 2, 0), 0); H = w / 2; m.box((-H, 0, 0), (H, d, high), mat, "z- y-"); dark = "paint#2a2622@0.2"
    if kind == "doors": flat(m, -0.004, 0.004, 0.06, high - 0.05, dark, d + 0.002); [flat(m, o * 0.05 - 0.012, o * 0.05 + 0.012, high * 0.45, high * 0.45 + 0.12, BRASS, d + 0.012) for o in (-1, 1)]; [flat(m, o * H * 0.5 - H * 0.36, o * H * 0.5 + H * 0.36, 0.14, 0.15, dark, d + 0.002) for o in (-1, 1)]
    else:
        n, c = (max(2, round(high / 0.33)), max(1, round(w / 0.45))) if kind == "files" else (max(3, round(high / 0.09)), 1)
        for i in range(n): flat(m, -H + 0.01, H - 0.01, 0.05 + i * (high - 0.06) / n, 0.058 + i * (high - 0.06) / n, dark, d + 0.002)
        for j in range(c):
            x = -H + w * (j + 0.5) / c
            if j: flat(m, x - w / c / 2 - 0.004, x - w / c / 2 + 0.004, 0.05, high, dark, d + 0.002)
            for i in range(n): z = 0.05 + (i + 0.55) * (high - 0.06) / n; flat(m, x - 0.05, x + 0.05, z, z + min(0.05, 0.4 * high / n), PAPER, d + 0.004)
    r = rnd.random(); pile(m, rnd.uniform(-H + 0.2, H - 0.2), d / 2, high, 3) if r < 0.35 else carton(m, 0, d / 2, high) if r < 0.6 else None
def glasscase(G, k, w=1.8, high=2.1, show=None, d=0.5, lit=True, back="canvas#e0d6bc@0.1", mat=WALNUT, rows=2, label=None):
    """A lit cabinet; `show(m, x0, x1, z, row)` lays things on a shelf."""
    m = solid(turn(G, 0, d / 2), "case cabinet", w, d, high, k, "glass"); m = In(m, Frame(0, -d / 2, 0), 0); H = w / 2; z0 = 0.55; m.box((-H, 0, 0), (H, d, z0), mat, "z- y-"); m.box((-H, 0, high - 0.12), (H, d, high), mat, "y-"); flat(m, -H, H, z0, high - 0.12, back, 0.03)
    for x in (-H, H - 0.04): m.box((x, 0.03, z0), (x + 0.04, d, high - 0.12), mat, "y- z- z+")
    if lit: m.face([(-H + 0.1, 0.1, high - 0.125), (H - 0.1, 0.1, high - 0.125), (H - 0.1, 0.2, high - 0.125), (-H + 0.1, 0.2, high - 0.125)], "paint#fff0d0@0!0.6", (0, 0, -1))
    step = (high - 0.16 - z0) / rows
    for r in range(rows):
        z = z0 + r * step
        if r: m.box((-H + 0.04, 0.03, z - 0.02), (H - 0.04, d - 0.04, z), "paint#c9cfc8@0.05", "y- x- x+")
        if show: show(m, -H + 0.12, H - 0.12, z, r)
    if label: m.text(label, (0, d + 0.003, 0.32), 0.075, BRASS, 0.002, right=(-1, 0, 0), fit=w - 0.1)
def rack(G, k, w=1.8, d=0.5, high=2.1, load=None, mat="steel#7f8587@0.2", rows=3):
    """Open steel shelving; `load(m, x0, x1, z, row)`."""
    m = solid(turn(G, 0, d / 2), "shelf rack", w, d, high, k, "metalSheet"); m = In(m, Frame(0, -d / 2, 0), 0); H = w / 2
    for x in (-H, H - 0.04):
        for y in (0.0, d - 0.04): m.box((x, y, 0), (x + 0.04, y + 0.04, high), mat, "z- z+ y-" + ((" x-" if x < 0 else " x+") if y == 0 else ""))
    for r in range(rows): z = 0.12 + r * (high - 0.18) / (rows - 0.45); top_(m, -H, 0.01, H, d - 0.01, z, mat); m.upright([(-H, z - 0.04), (H, z - 0.04), (H, z), (-H, z)], d - 0.008, mat); (load or cartons)(m, -H + 0.08, H - 0.08, z, r)
def cartons(m, x0, x1, z, r):
    x = x0 + 0.2
    while x < x1 - 0.1:
        if rnd.random() < 0.8: carton(m, x, 0.25, z, "z- y-")
        x += rnd.uniform(0.36, 0.5)
def lockers(G, k, w=1.8, mat="paint#6a4a3e@0.3", high=1.85):
    m = solid(turn(G, 0, 0.21), "locker", w, 0.4, high, k, "metalSheet"); m = In(m, Frame(0, -0.2, 0), 0); H = w / 2; n = round(w / 0.3); m.box((-H, 0, 0), (H, 0.4, high), mat, "z- y-")
    for i in range(n): x = -H + w * i / n; flat(m, x - 0.004, x + 0.004, 0.08, high, BLACK, 0.402) if i else None; [flat(m, x + 0.07, x + 0.23, high - 0.2 - j * 0.05, high - 0.185 - j * 0.05, BLACK, 0.402) for j in range(3)]; flat(m, x + 0.24, x + 0.27, 0.95, 1.1, CHROME, 0.41)
    if rnd.random() < 0.6: carton(m, rnd.uniform(-H + 0.3, H - 0.3), 0.2, high)
def settle(G, k, w=1.8, mat=OAK): m = solid(turn(G, 0, 0.24), "bench", w, 0.46, 0.46, k, "woodPost"); m.box((-w / 2, -0.23, 0.4), (w / 2, 0.23, 0.46), mat); [m.box((x - 0.04, -0.2, 0), (x + 0.04, 0.2, 0.4), IRON, "z- z+") for x in (-w / 2 + 0.2, w / 2 - 0.2)]
def radiator(G, k, w=1.6, mat="paint#cfc8b6@0.25"):
    m = loose(G, k); m.box((-w / 2, 0.03, 0.14), (w / 2, 0.13, 0.72), mat, "y- z-"); n = int(w / 0.16); [flat(m, -w / 2 + w * i / n - 0.012, -w / 2 + w * i / n + 0.012, 0.18, 0.68, "paint#8d8878@0.3", 0.133) for i in range(1, n)]; m.beam((w / 2 + 0.06, 0.08, 0), (w / 2 + 0.06, 0.08, 0.6), 0.03, 0.03, mat, caps=False)
def fountain(G, k): m = solid(turn(G, 0, 0.18), "counter fountain", 0.45, 0.34, 0.95, k, "metalSheet"); m.box((-0.22, -0.17, 0.35), (0.22, 0.17, 0.92), CHROME, "y-"); m.box((-0.16, -0.12, 0.921), (0.16, 0.12, 0.925), "steel#5e6466@0.1", "z-"); m.beam((0, -0.1, 0.92), (0, -0.06, 1.02), 0.03, 0.03, CHROME)
def bins(G, k): m = loose(G, k); [(m.box((x - 0.2, 0.03, 0), (x + 0.2, 0.4, 0.78), c, "z- y-"), m.box((x - 0.08, 0.4, 0.62), (x + 0.08, 0.405, 0.7), BLACK, "y-")) for x, c in ((-0.23, NAVY), (0.23, "paint#4a4d4b@0.2"))]
def cooler(G, k, mat="paint#8c2a2e@0.15", words="COLD"):
    """A vending machine with rows of cans behind its lit window."""
    m = solid(turn(G, 0, 0.4), "vending", 0.95, 0.78, 1.85, k, "metalSheet"); m = In(m, Frame(0, -0.39, 0), 0); m.box((-0.47, 0, 0), (0.47, 0.78, 1.85), mat, "z- y-"); flat(m, -0.42, 0.2, 0.45, 1.55, "paint#d9ead8@0!0.35", 0.785); [flat(m, -0.4 + i * 0.12, -0.31 + i * 0.12, 0.5 + r * 0.21, 0.63 + r * 0.21, pick(RED, NAVY, OCHRE, GREEN, WHITE), 0.79) for r in range(5) for i in range(5)]; flat(m, 0.25, 0.42, 0.9, 1.4, BLACK, 0.785); flat(m, -0.3, 0.1, 0.18, 0.34, BLACK, 0.785); m.text(words, (0, 0.785, 1.63), 0.13, WHITE, 0.003, right=(-1, 0, 0), fit=0.9)
def couch(G, k, w=1.9, mat="canvas#5b4a3c@0.15"): m = solid(turn(G, 0, 0.45), "sofa", w, 0.85, 0.8, k, "woodPost"); H = w / 2; m.box((-H, -0.42, 0.1), (H, 0.38, 0.42), mat, "z- y-"); m.box((-H, -0.42, 0.42), (H, -0.2, 0.8), mat, "z- y-"); [m.box((min(x, x + 0.16 * o), -0.2, 0.42), (max(x, x + 0.16 * o), 0.38, 0.6), mat, "z- y-") for x, o in ((-H, 1), (H, -1))]; [m.box((-H + 0.19 + i * (w - 0.38) / 2, -0.19, 0.42), (-H + 0.17 + (i + 1) * (w - 0.38) / 2, 0.4, 0.5), mat.replace("@0.15", "@0.05"), "z- y-") for i in (0, 1)]
def palm(G, k, r=0.2, high=1.5):
    m = loose(turn(G, 0, 0.32), k); m.lathe([(r * 0.75, 0), (r, 0.34)], (0, 0, 0), CLAY, 7); m.lathe([(0, 0.31), (r, 0.32)], (0, 0, 0), "paint#3a2a1c@0.4", 7)
    for i in range(9): a = i * 2.4; h = high * rnd.uniform(0.7, 1.0); o = rnd.uniform(0.2, 0.42); c, e = math.cos(a), math.sin(a); g = pick("canvas#4d6b34@0.2", "canvas#5f7a3a@0.2", "canvas#39552d@0.2"); [m.face([(0, 0, 0.32), (c * o * 0.5 - e * 0.05, e * o * 0.5 + c * 0.05, h * 0.75), (c * o, e * o, h), (c * o * 0.5 + e * 0.05, e * o * 0.5 - c * 0.05, h * 0.75)], g, (-c * q, -e * q, 0.4 * q)) for q in (1, -1)]
def lowshelf(G, k, w=1.5): bookcase(G, k, w, 0.86, OAK, 0.32, 0.9, 2)


# ---- ... hung on it, flat ...
def cork(G, k, w=1.6, high=1.05, low=1.05):
    """A pin board: papers of all sizes, some askew, some with a picture."""
    m = loose(G, k); m.box((-w / 2, 0, low), (w / 2, 0.03, low + high), OAK, "y- z- z+"); flat(m, -w / 2 + 0.04, w / 2 - 0.04, low + 0.04, low + high - 0.04, "paint#a98557@0.3", 0.032); x = -w / 2 + 0.1
    while x < w / 2 - 0.24:
        z = low + high - 0.09
        while z > low + 0.28:
            a, h = rnd.choice((0.2, 0.22, 0.28)), rnd.choice((0.2, 0.28, 0.33)); e = rnd.uniform(-0.02, 0.02)
            if x + a > w / 2 - 0.06 or z - h < low + 0.05: break
            if rnd.random() < 0.82: m.face([(x, 0.036, z - h + e), (x + a, 0.036, z - h - e), (x + a, 0.036, z - e), (x, 0.036, z + e)], pick(PAPER, PAPER, "paint#dcd6c4@0.12", "paint#d8c07a@0.12", "paint#b9ccd0@0.1", "paint#d0a08e@0.12"), (0, 1, 0)); m.face([(x + 0.03, 0.038, z - h * 0.5), (x + a - 0.03, 0.038, z - h * 0.5), (x + a - 0.03, 0.038, z - 0.03), (x + 0.03, 0.038, z - 0.03)], pick("paint#6a665c@0.1", RED, NAVY, GREEN, "paint#a9a496@0.1"), (0, 1, 0)) if rnd.random() < 0.5 else None
            z -= h + 0.05
        x += 0.32
def frame_(m, x, z, w, h, mat=WALNUT, field=PAPER): m.box((x - w / 2, 0, z), (x + w / 2, 0.025, z + h), mat, "y- z- z+"); flat(m, x - w / 2 + 0.035, x + w / 2 - 0.035, z + 0.035, z + h - 0.035, field, 0.028)
def picture(m, x, z, w, h, kind, mat=WALNUT):
    """Framed prints: hills, a river, a sun, a house, a figure, stripes. Flat shapes in a few colours."""
    frame_(m, x, z, w, h, mat, ("paint#c9d3cf@0.1", "paint#e2cfa6@0.1", "paint#d8c3a4@0.1", "paint#b9cad3@0.1", "paint#d9d2bf@0.1", "paint#e6e0cf@0.1")[kind % 6]); q = lambda pts, c, y=0.031: m.face([(x + a * (w / 2 - 0.05), y, z + h / 2 + e * (h / 2 - 0.05)) for a, e in pts], c, (0, 1, 0))
    if kind % 6 == 0: q(((-1, -1), (1, -1), (1, -0.1), (0.3, 0.3), (-0.4, -0.2), (-1, 0.1)), "paint#6f8258@0.2"); q(((-1, -1), (1, -1), (1, -0.5), (-0.2, -0.3), (-1, -0.7)), "paint#4f6240@0.2", 0.033)
    elif kind % 6 == 1: q([(0.55 * math.cos(i * 0.785), 0.2 + 0.55 * math.sin(i * 0.785)) for i in range(8)], "paint#c9702e@0.1"); q(((-1, -1), (1, -1), (1, -0.35), (-1, -0.2)), "paint#7a3f2a@0.2", 0.033)
    elif kind % 6 == 2: q(((-0.6, -0.8), (0.6, -0.8), (0.6, 0.1), (-0.6, 0.1)), "paint#8d4a36@0.2"); q(((-0.8, 0.1), (0.8, 0.1), (0, 0.8)), "paint#4b4038@0.2", 0.033); q(((-0.15, -0.8), (0.15, -0.8), (0.15, -0.2), (-0.15, -0.2)), CREAM, 0.034)
    elif kind % 6 == 3: q(((-1, -1), (-0.2, -1), (0.3, -0.2), (-0.1, 0.3), (0.1, 0.5), (-0.1, 0.5), (-0.5, 0.2), (0, -0.3)), "paint#4a7a95@0.1"); q(((0.4, -0.9), (0.9, -0.9), (0.65, 0.5)), "paint#5a7148@0.2", 0.033)
    elif kind % 6 == 4: q(((-0.5, -1), (0.5, -1), (0.4, -0.1), (0.15, 0.1), (-0.15, 0.1), (-0.4, -0.1)), "paint#4b3a34@0.2"); q([(0.26 * math.cos(i * 1.05), 0.36 + 0.3 * math.sin(i * 1.05)) for i in range(6)], "paint#b98d6c@0.1", 0.033)
    else: [q(((-0.9, e), (0.9, e), (0.9, e + 0.22), (-0.9, e + 0.22)), c) for e, c in ((-0.8, NAVY), (-0.4, OCHRE), (0.0, RED), (0.4, GREEN))]
def frames(G, k, n=3, w=0.5, h=0.62, low=1.35, gap=0.12, first=None):
    m = loose(G, k); f = rnd.randrange(6) if first is None else first
    for i in range(n): e = rnd.uniform(-0.06, 0.06); picture(m, (i - (n - 1) / 2) * (w + gap), low + e, w, h, f + i)
def map_(G, k, w=2.0, h=1.3, low=1.05, words="TEXAS", kind="state"):
    """A wall map on two rods: the state with its rivers, a world of blocks, or a county grid."""
    m = loose(G, k); flat(m, -w / 2, w / 2, low, low + h, "paint#d5dfd6@0.12", 0.015); [m.beam((-w / 2 - 0.05, 0.025, z), (w / 2 + 0.05, 0.025, z), 0.035, 0.035, WALNUT) for z in (low, low + h)]
    q = lambda pts, c, y=0.018: m.face([(-a * w / 2, y, low + e * h) for a, e in pts], c, (0, 1, 0))
    if kind == "state":
        body = [((-0.18, 0.93), (0.1, 0.93), (0.1, 0.68), (-0.18, 0.5)), ((0.1, 0.68), (0.62, 0.6), (0.68, 0.3), (0.35, 0.18), (0.1, 0.4)), ((-0.18, 0.5), (0.1, 0.68), (0.1, 0.4), (-0.15, 0.45)), ((-0.8, 0.5), (-0.18, 0.5), (-0.15, 0.45), (-0.2, 0.28), (-0.45, 0.2)), ((-0.15, 0.45), (0.1, 0.4), (0.35, 0.18), (0.18, 0.02), (-0.2, 0.28))]
        for p, c in zip(body, ("paint#d9b77a@0.15", "paint#a9bf86@0.15", "paint#e0c9a0@0.15", "paint#d59f78@0.15", "paint#c3cf9a@0.15")): q(p, c)
        [m.beam((-a[0] * w / 2, 0.02, low + a[1] * h), (-c[0] * w / 2, 0.02, low + c[1] * h), 0.008, 0.004, "paint#4a7a95@0.1", up=(0, 1, 0), caps=False) for a, c in (((-0.1, 0.55), (0.15, 0.42)), ((0.15, 0.42), (0.36, 0.2)), ((-0.05, 0.42), (0.2, 0.3)), ((0.2, 0.3), (0.3, 0.17)))]
    elif kind == "world":
        for p, c in ((((-0.9, 0.85), (-0.45, 0.9), (-0.35, 0.65), (-0.55, 0.48), (-0.75, 0.62)), "paint#c98a5a@0.15"), (((-0.52, 0.46), (-0.3, 0.38), (-0.4, 0.08), (-0.48, 0.1)), "paint#a9b86a@0.15"), (((-0.08, 0.62), (0.02, 0.86), (0.25, 0.86), (0.2, 0.62)), "paint#b96a5a@0.15"), (((-0.1, 0.56), (0.18, 0.58), (0.24, 0.42), (0.1, 0.14), (0.02, 0.36)), "paint#d9b25a@0.15"), (((0.22, 0.6), (0.25, 0.88), (0.85, 0.88), (0.75, 0.55), (0.5, 0.4), (0.4, 0.55)), "paint#8a9a6a@0.15"), (((0.62, 0.3), (0.85, 0.3), (0.85, 0.12), (0.66, 0.14)), "paint#c0785a@0.15")): q(p, c)
    else:
        for i in range(5):
            for j in range(4): a0, e0 = -0.85 + i * 0.34, 0.1 + j * 0.2; q(((a0, e0), (a0 + 0.31, e0), (a0 + 0.31, e0 + 0.18), (a0, e0 + 0.18)), pick("paint#9db0c4@0.15", "paint#c79a92@0.15", "paint#d8cdb2@0.15", "paint#b3bf9c@0.15"))
    if words: m.text(words, (w * 0.3 if kind == "state" else 0, 0.018, low + h * (0.08 if kind == "state" else 0.02)), 0.09, "paint#3a2a22@0.1", 0.002, right=(-1, 0, 0), fit=w * 0.4 if kind == "state" else w * 0.9)
def board(G, k, w=3.0, words=(), green=False, low=0.9, h=1.2):
    """A board with a tray and what was left on it."""
    m = loose(G, k); A, C = ("paint#2f4a3e@0.25", "paint#d8d8c8@0.1") if green else ("paint#eff0ec@0.05", "paint#2a3f73@0.05"); m.box((-w / 2 - 0.04, 0, low - 0.04), (w / 2 + 0.04, 0.03, low + h + 0.04), OAK if green else CHROME, "y-"); flat(m, -w / 2, w / 2, low, low + h, A, 0.033); m.box((-w / 2, 0.03, low - 0.05), (w / 2, 0.11, low - 0.03), OAK if green else CHROME, "y-")
    for i, t in enumerate(words): m.text(t, (0, 0.035, low + h - 0.24 - i * 0.24), 0.13, C, 0.002, right=(-1, 0, 0), fit=w * 0.92)
    for i in range(max(0, 4 - len(words))): x = rnd.uniform(-w / 2 + 0.2, w / 2 - 0.9); z = low + 0.12 + i * 0.13; flat(m, x, x + rnd.uniform(0.3, 0.7), z, z + 0.014, C, 0.035)
def rolldown(G, k, w=2.4, h=1.8): m = loose(G, k); m.box((-w / 2 - 0.08, 0.02, 2.75), (w / 2 + 0.08, 0.14, 2.88), WHITE); flat(m, -w / 2, w / 2, 2.75 - h, 2.75, "paint#1c1c1c@0.1", 0.075); flat(m, -w / 2 + 0.05, w / 2 - 0.05, 2.8 - h, 2.7, "paint#e9e9e4@0.03", 0.078); m.beam((-w / 2, 0.08, 2.75 - h), (w / 2, 0.08, 2.75 - h), 0.03, 0.03, BLACK)
def banner(G, k, words=(), w=0.7, h=1.7, top=3.0, mat=RED, ink=CREAM): m = loose(G, k); m.beam((-w / 2 - 0.05, 0.05, top), (w / 2 + 0.05, 0.05, top), 0.03, 0.03, BRASS); flat(m, -w / 2, w / 2, top - h, top, mat, 0.045); m.face([(-w / 2, 0.045, top - h), (w / 2, 0.045, top - h), (0, 0.045, top - h - w * 0.35)], mat, (0, 1, 0)); [m.text(t, (0, 0.047, top - 0.35 - i * 0.24), 0.17, ink, 0.002, right=(-1, 0, 0), fit=w) for i, t in enumerate(words)]
def flag_(G, k, a=NAVY, c=RED, d=WHITE, w=1.1, h=0.7, low=1.6): m = loose(G, k); flat(m, w * 0.17, w / 2, low, low + h, a, 0.02); flat(m, -w / 2, w * 0.17, low, low + h / 2, c, 0.02); flat(m, -w / 2, w * 0.17, low + h / 2, low + h, d, 0.02); m.face([(w * 0.335 + 0.11 * (1 if i % 2 == 0 else 0.42) * math.cos(math.pi * i / 5 + R9), 0.024, low + h / 2 + 0.11 * (1 if i % 2 == 0 else 0.42) * math.sin(math.pi * i / 5 + R9)) for i in (9, 0, 1)], d, (0, 1, 0)); [m.face([(w * 0.335, 0.024, low + h / 2), *[(w * 0.335 + r * math.cos(math.pi * i / 5 + R9), 0.024, low + h / 2 + r * math.sin(math.pi * i / 5 + R9)) for i, r in ((j - 1, 0.046), (j, 0.11), (j + 1, 0.046))]], d, (0, 1, 0)) for j in (2, 4, 6, 8)]
def clock(G, k, high=2.5, r=0.17):
    m = loose(G, k); ring = lambda q, y: [(q * math.cos(i * 0.6283), y, high + q * math.sin(i * 0.6283)) for i in range(10)]; m.face(ring(r, 0.045), BLACK, (0, 1, 0)); m.face(ring(r * 0.88, 0.048), PAPER, (0, 1, 0))
    for a, l in ((2.6, 0.5), (1.1, 0.75)): m.beam((0, 0.052, high), (l * r * math.cos(a), 0.052, high + l * r * math.sin(a)), 0.012, 0.004, BLACK, up=(0, 1, 0), caps=False)
def extinguisher(G, k): m = loose(G, k); m.box((-0.15, 0, 0.75), (0.15, 0.05, 1.5), "paint#a3292b@0.15", "y-"); m.lathe([(0.07, 0.82), (0.07, 1.25), (0.02, 1.33)], (0, 0.1, 0), "paint#b8292b@0.1", 6); flat(m, -0.06, 0.06, 1.0, 1.12, WHITE, 0.172)
def coats(G, k, w=1.3):
    m = loose(G, k); m.box((-w / 2, 0, 1.62), (w / 2, 0.04, 1.74), OAK, "y-"); n = int(w / 0.26)
    for i in range(n):
        x = -w / 2 + w * (i + 0.5) / n; flat(m, x - 0.012, x + 0.012, 1.64, 1.72, BRASS, 0.05)
        if rnd.random() < 0.6: c = pick("canvas#4a4640@0.2", "canvas#6b3a30@0.2", "canvas#3d4c5c@0.2", "canvas#7d7250@0.2"); h = rnd.uniform(0.75, 1.05); m.face([(x - 0.06, 0.12, 1.66), (x + 0.06, 0.12, 1.66), (x + 0.15, 0.09, 1.66 - h), (x - 0.15, 0.09, 1.66 - h)], c, (0, 1, 0)); [m.face([(x + o * 0.06, 0.12, 1.66), (x + o * 0.15, 0.09, 1.66 - h), (x + o * 0.12, 0.01, 1.66 - h), (x + o * 0.04, 0.01, 1.66)], c, (o, 0, 0)) for o in (-1, 1)]
def notice(G, k, title, lines=(), ink="paint#501214@0.1", w=0.62, h=0.9, low=1.15, field="paint#e6dfcc@0.12"): b.poster(G.x, G.y, L[k], G.way(0, 1)[:2], title, lines, w=w, h=h, ink=ink, low=low, field=field)
def masks(G, k, n=4): m = loose(G, k); f = rnd.randrange(6); [mask(m, (i - (n - 1) / 2) * 0.52, 1.75 + (0.12 if i % 2 else -0.05), rnd.uniform(0.38, 0.5), f + i) for i in range(n)]
def cloth(G, k, w=1.4, h=1.7, low=0.75, looks=(RED, OCHRE, NAVY, CREAM)):
    """A woven hanging on a pole: bands and stepped diamonds."""
    m = loose(G, k); m.beam((-w / 2 - 0.1, 0.05, low + h), (w / 2 + 0.1, 0.05, low + h), 0.04, 0.04, WALNUT); A, B, C, D = [q.replace("paint", "canvas") for q in looks]; z = low; i = 0
    while z < low + h - 0.01: e = min(z + (0.13, 0.08, 0.28, 0.08)[i % 4], low + h); flat(m, -w / 2, w / 2, z, e, (A, B, C, D)[i % 4], 0.03); [m.face([(x - 0.13, 0.033, (z + e) / 2), (x, 0.033, z + 0.02), (x + 0.13, 0.033, (z + e) / 2), (x, 0.033, e - 0.02)], (B, D)[i // 4 % 2], (0, 1, 0)) for x in [-w / 2 + 0.2 + j * 0.33 for j in range(int((w - 0.15) / 0.33))]] if i % 4 == 2 and e - z > 0.15 else None; z = e; i += 1
    [flat(m, x, x + 0.03, low - 0.1, low, D, 0.03) for x in [-w / 2 + 0.03 + j * 0.13 for j in range(int(w / 0.13))]]
def sign(G, k, words, w=0.5, z=1.62, field=NAVY, ink=CREAM, h=0.16, size=0.075): m = loose(G, k); flat(m, -w / 2, w / 2, z - h / 2, z + h / 2, field, 0.018); m.text(words, (0, 0.02, z - size / 2), size, ink, 0.002, right=(-1, 0, 0), fit=w)


# ---- ... and in the middle of a room (G in its middle, sitters on the +y side unless it says otherwise).
def chair(m, x, y, z=0.0, a=0.0, mat="canvas#6d3a30@0.15", legs=IRON, back=0.86, arms=False):
    """Sits facing -y at a = 0, like quad-kit's."""
    q = In(m, Frame(x, y, a), z); q.box((-0.21, -0.2, 0.42), (0.21, 0.21, 0.46), mat, "y+"); q.box((-0.2, 0.2, 0.44), (0.2, 0.235, back), mat, "z-")
    if arms: [q.box((o * 0.2 - 0.02, -0.15, 0.62), (o * 0.2 + 0.02, 0.2, 0.67), OAK if legs != WALNUT else WALNUT, "y+") for o in (-1, 1)]; [q.quad((o * 0.2, -0.12, 0.44), (o * 0.2, 0.1, 0.44), (o * 0.2, 0.1, 0.62), (o * 0.2, -0.12, 0.62), mat, (w * o, 0, 0)) for o in (-1, 1) for w in (1, -1)] if legs == WALNUT else None
    if legs in (IRON, CHROME): q.tube((0, 0, 0), (0, 0, 0.42), 0.035, legs, 3, caps=False); q.face([(0.22, 0, 0.02), (0, 0.22, 0.02), (-0.22, 0, 0.02), (0, -0.22, 0.02)], legs, (0, 0, 1)); return
    for o in (-0.18, 0.18): q.tube((o, 0.2, 0), (o, 0.2, 0.52), 0.016, legs, 3, caps=False); q.tube((o, -0.17, 0), (o, -0.17, 0.42), 0.016, legs, 3, caps=False)
def tablet(m, x, y, z=0.0, a=0.0, mat="canvas#6d3a30@0.15"): chair(m, x, y, z, a, mat); q = In(m, Frame(x, y, a), z); q.box((0.04, -0.42, 0.68), (0.34, -0.1, 0.7), OAK); q.beam((0.24, -0.14, 0.44), (0.24, -0.2, 0.68), 0.025, 0.025, IRON, caps=False)
def armchair(G, k, mat="canvas#6b3a2e@0.15"): m = solid(G, "couch", 0.82, 0.8, 0.86, k, "woodPost"); m.box((-0.4, -0.38, 0.1), (0.4, 0.38, 0.42), mat, "z-"); m.box((-0.4, 0.2, 0.42), (0.4, 0.4, 0.9), mat, "z-"); [m.box((x, -0.38, 0.42), (x + 0.14, 0.2, 0.6), mat, "z- y+") for x in (-0.4, 0.26)]
def table(G, k, w=1.6, d=0.8, high=0.75, top=OAK, legs=IRON, stuff=None, name="table"):
    m = solid(G, name, w, d, high, k); m.box((-w / 2, -d / 2, high - 0.045), (w / 2, d / 2, high), top); [m.tube((x, y, 0), (x, y, high - 0.045), 0.03, legs, 3, caps=False) for x in (-w / 2 + 0.07, w / 2 - 0.07) for y in (-d / 2 + 0.07, d / 2 - 0.07)]
    if stuff: stuff(m, w, d, high)
    return m
def desk(G, k, w=1.5, top=OAK, body=WALNUT, stuff="office", seat=True, name="desk"):
    """The person sits at -y and looks at +y."""
    m = solid(G, name, w, 0.75, 0.76, k); dress_desk(m, w, 0.75, 0.76, top, body, stuff)
    if seat: chair(loose(G, k, -0.6), 0.05, -0.72, 0, math.pi + rnd.uniform(-0.4, 0.4), pick("canvas#2f3438@0.15", "canvas#5a4030@0.15"), CHROME, 1.0, True)
    return m
def dress_desk(m, w, d, high, top=OAK, body=WALNUT, stuff="office", down=0.0):
    """Top, two pedestals, a modesty board, and what lies on it. `down` for a mesh whose origin is not the floor."""
    m = In(m, Frame(), -down); H, D = w / 2, d / 2; m.box((-H - 0.02, -D - 0.02, high - 0.035), (H + 0.02, D + 0.02, high), top); [m.box((x, -D + 0.03, 0), (x + 0.36, D - 0.06, high - 0.035), body, "z- z+") for x in (-H, H - 0.36)]; m.box((-H + 0.36, D - 0.1, 0.15), (H - 0.36, D - 0.07, high - 0.035), body, "z+ x- x+"); [m.upright([(x + 0.1, z), (x + 0.26, z), (x + 0.26, z + 0.02), (x + 0.1, z + 0.02)], -D + 0.027, BRASS, -1) for x in (-H, H - 0.36) for z in (0.3, 0.6)]
    if stuff in ("office", "pc"): screen(In(m, Frame(-H * 0.35, 0.12, math.pi), high), 0, 0, 0, 0.5, False); keys(m, -H * 0.35, -0.16, high)
    if stuff in ("office", "scholar"): desklamp(m, H - 0.22, 0.16, high); pile(m, -H + 0.16, 0.05, high, 3); [sheet(m, x, y, high) for x, y in ((H * 0.35, -0.12), (H * 0.5, 0.0), (H * 0.2, 0.1))]; mug(m, H * 0.1, 0.18, high)
    if stuff == "scholar": pile(m, -0.1, 0.15, high, 2); [sheet(m, rnd.uniform(-H * 0.6, H * 0.3), rnd.uniform(-0.25, 0.0), high) for _ in range(3)]
def rug(x0, y0, x1, y1, k, a="carpet#6b2f2a@0.2", c="carpet#c2a878@0.2"): m = b.on((x0 + x1) / 2, (y0 + y1) / 2, L[k]); z = L[k]; top_(m, x0, y0, x1, y1, z + 0.006, c); top_(m, x0 + 0.12, y0 + 0.12, x1 - 0.12, y1 - 0.12, z + 0.009, a); top_(m, x0 + 0.34, y0 + 0.34, x1 - 0.34, y1 - 0.34, z + 0.011, c); top_(m, x0 + 0.4, y0 + 0.4, x1 - 0.4, y1 - 0.4, z + 0.013, a)
def lectern(G, k, mat=WALNUT, words=None): m = solid(G, "lectern desk", 0.6, 0.45, 1.12, k); m.box((-0.28, -0.2, 0), (0.28, 0.2, 1.0), mat, "z-"); m.face([(-0.3, -0.24, 1.0), (0.3, -0.24, 1.0), (0.3, 0.22, 1.15), (-0.3, 0.22, 1.15)], mat, (0, -0.3, 1)); m.face([(-0.3, 0.22, 1.0), (0.3, 0.22, 1.0), (0.3, 0.22, 1.15), (-0.3, 0.22, 1.15)], mat, (0, 1, 0)); sheet(m, 0, -0.02, 1.075, a=0); m.beam((0.18, 0.18, 1.1), (0.12, 0.02, 1.38), 0.012, 0.012, BLACK); m.text(words, (0, 0.201, 0.7), 0.1, BRASS, 0.003, right=(-1, 0, 0), fit=0.55) if words else None
def wheelboard(G, k, w=3.0, words=()):
    """A board on wheels, for rooms whose front is all windows."""
    m = solid(turn(G, 0, 0.3), "board on wheels", w, 0.12, 2.1, k, "drywall"); m.box((-w / 2, -0.03, 0.85), (w / 2, 0.03, 2.1), OAK); [flat(m, -w / 2 + 0.05, w / 2 - 0.05, 0.9, 2.05, "paint#2f4a3e@0.25", 0.032)]
    for x in (-w / 2 + 0.2, w / 2 - 0.2): m.beam((x, 0, 0.1), (x, 0, 0.85), 0.05, 0.05, IRON); m.beam((x, -0.28, 0.07), (x, 0.28, 0.07), 0.05, 0.06, IRON)
    for i, t in enumerate(words): m.text(t, (0, 0.034, 1.72 - i * 0.3), 0.16, CREAM, 0.002, right=(-1, 0, 0), fit=w - 0.2)
def easel(G, k, draw=None): m = loose(G, k, 0); [m.beam((x, 0, 0), (x * 0.3, -0.1, 1.8), 0.035, 0.03, PINE) for x in (-0.35, 0.35)]; m.beam((0, -0.55, 0), (0, -0.12, 1.75), 0.035, 0.03, PINE); m.box((-0.42, -0.06, 0.8), (0.42, 0.04, 0.84), PINE); m.box((-0.4, -0.05, 0.84), (0.4, -0.02, 1.5), PAPER); draw(m) if draw else None
def globe_stand(G, k, r=0.45): m = solid(G, "globe table", 1.0, 1.0, 1.3, k, "woodPost"); [m.beam((0.36 * math.cos(a), 0.36 * math.sin(a), 0), (0.28 * math.cos(a), 0.28 * math.sin(a), 0.72), 0.05, 0.05, WALNUT) for a in (0.8, 2.37, 3.94, 5.5)]; m.lathe([(0.52, 0.72), (0.52, 0.78), (r, 0.78)], (0, 0, 0), WALNUT, 14); globe(m, 0, 0, 0.72 - r * 1.35, r)
def poles(G, k, looks, high=2.3):
    """Flags on staffs in one foot."""
    m = loose(G, k, 0); m.lathe([(0.24, 0), (0.2, 0.08), (0, 0.1)], (0, 0, 0), WALNUT, 8)
    for i, (a, c) in enumerate(looks):
        t = i * 2 * math.pi / len(looks) + 0.5; x, y = 0.1 * math.cos(t), 0.1 * math.sin(t); X, Y = x * 2.4, y * 2.4; m.beam((x, y, 0.08), (X, Y, high), 0.03, 0.03, OAK); m.lathe([(0.03, 0), (0, 0.12)], (X, Y, high), BRASS, 4)
        for o in (1, -1): m.face([(X, Y, high - 0.06), (X * 1.9, Y * 1.9, high - 0.35), (X * 1.7, Y * 1.7, high - 1.2), (X * 0.9, Y * 0.9, high - 0.95)], a, (-Y * o, X * o, 0)); m.face([(X * 1.02, Y * 1.02, high - 0.5), (X * 1.88, Y * 1.88, high - 0.72), (X * 1.76, Y * 1.76, high - 1.0), (X * 0.95, Y * 0.95, high - 0.75)], c, (-Y * o, X * o, 0)) if False else None
def ropes(pts, k, mat="canvas#6e2330@0.1"):
    """Brass posts with a red cord between them."""
    for (x, y) in pts: m = b.on(x, y, L[k]); m.lathe([(0.15, 0), (0.13, 0.03), (0.022, 0.05), (0.022, 0.92), (0.045, 0.95), (0, 1.0)], (x, y, L[k]), BRASS, 6)
    for (x, y), (u, v) in zip(pts, pts[1:]): m = b.on((x + u) / 2, (y + v) / 2, L[k]); w = [(x + (u - x) * t, y + (v - y) * t, L[k] + 0.9 - 0.5 * t * (1 - t)) for t in (0, 0.25, 0.5, 0.75, 1)]; [m.beam(p, q, 0.03, 0.03, mat, caps=False) for p, q in zip(w, w[1:])]


ITEMS = {
    "none": (0.1, 0.1, lambda G, k: None),
    "books": (1.2, 0.36, bookcase), "books2": (2.1, 0.36, lambda G, k: (bookcase(turn(G, -0.52), k, 1.03), bookcase(turn(G, 0.52), k, 1.03))), "lowbooks": (1.4, 0.36, lambda G, k: lowshelf(G, k, 1.4)), "tallbooks": (1.2, 0.36, lambda G, k: bookcase(G, k, 1.2, 2.5, WALNUT)),
    "files": (0.92, 0.52, cabinet), "files2": (1.4, 0.52, lambda G, k: cabinet(G, k, 1.38, 1.35)), "doors": (1.0, 0.52, lambda G, k: cabinet(G, k, 0.98, 2.0, "doors")), "sideboard": (1.6, 0.52, lambda G, k: cabinet(G, k, 1.58, 0.9, "doors", WALNUT)), "plans": (1.3, 0.92, lambda G, k: cabinet(G, k, 1.28, 0.95, "flat", d=0.9)),
    "lockers": (1.85, 0.42, lockers), "settle": (1.85, 0.5, settle), "couch": (1.95, 0.92, couch), "palm": (0.7, 0.7, palm), "bins": (0.95, 0.42, bins), "vending": (1.0, 0.8, cooler), "fountain": (0.5, 0.38, fountain), "radiator": (1.75, 0.16, radiator), "rack": (1.85, 0.52, rack),
    "cork": (1.6, 0, cork), "cork2": (2.4, 0, lambda G, k: cork(G, k, 2.4)), "frames": (1.8, 0, frames), "frames2": (1.2, 0, lambda G, k: frames(G, k, 2)), "bigpicture": (1.7, 0, lambda G, k: picture(loose(G, k), 0, 1.15, 1.5, 1.05, rnd.randrange(6), BRASS)),
    "map": (2.1, 0, map_), "world": (2.4, 0, lambda G, k: map_(G, k, 2.3, 1.3, words=None, kind="world")), "county": (1.7, 0, lambda G, k: map_(G, k, 1.6, 1.2, words=None, kind="grid")), "board": (3.0, 0, board), "board2": (2.0, 0, lambda G, k: board(G, k, 1.9)), "green": (3.0, 0, lambda G, k: board(G, k, 3.0, green=True)), "screen": (2.6, 0, rolldown),
    "clock": (0.4, 0, clock), "red": (0.35, 0, extinguisher), "coats": (1.35, 0.2, coats), "masks": (2.1, 0, masks), "cloth": (1.65, 0, cloth), "flag": (1.2, 0, flag_),
}
def item(name, w, d, draw): ITEMS[name] = (w, d, draw)


FRAMES = LEAVES = None  # another colour for door frames and door leaves


def only_desks(inside):
    """Classrooms keep their heavy desk, which stops bullets and has a number, and lose the rows of chairs, the board and the lamps:
    those are chosen room by room."""
    def classroom(name, x0, y0, x1, y1, z, storey, front="x-", **_):
        across = front[0] == "x"; sign = -1 if front[1] == "-" else 1; w, d = (y1 - y0, x1 - x0) if across else (x1 - x0, y1 - y0); half = min(w / 2 - 0.9, 2.6)
        u, v = half * 0.55, 1.7; dx, dy = ((x0 if sign < 0 else x1) - sign * v, (y0 + y1) / 2 + u) if across else ((x0 + x1) / 2 + u, (y0 if sign < 0 else y1) - sign * v)
        ex, ey = (0.45, 0.85) if across else (0.85, 0.45); a = {"y-": 0.0, "y+": math.pi, "x-": -R9, "x+": R9}[front]
        inside.solid(f"{name}.desk", dx - ex, dy - ey, dx + ex, dy + ey, z, z + 0.78, storey, WALNUT, fill=lambda m, *_: dress_desk(In(m, Frame(0, 0, a), 0), 1.66, 0.86, 0.76, OAK, WALNUT, "scholar", 0.39))
    turned = inside.banister
    def banister(m, feet, vec, rail):
        """Steel bars of 12 mm with three sides instead of six. Turned wood stays the kit's."""
        if not (rail or {}).get("steel"): return turned(m, feet, vec, rail)
        up, high = vec(0, 0, 1), rail.get("high", 0.92); at = lambda f, h: tuple(f[i] + up[i] * h for i in range(3)); [m.tube(f, at(f, high - 0.05), 0.013, rail["bars"], 3, caps=False) for i, f in enumerate(feet) if i % 2 == 0]
        if len(feet) > 1: m.beam(at(feet[0], high), at(feet[-1], high), 0.07, 0.06, rail["top"], up=up)
    inside.banister = banister; old = inside._door
    def door(p, m, q, z0, t, looks, storey, name, i, centre):
        """The same frame and leaf with only the faces that show; the panel of a shut one is made exactly as the kit makes it."""
        if q.get("round") or q.get("bullseye"): return old(p, m, q, z0, t, looks, storey, name, i, centre)
        s0, s1, top, w, trim = q["at"] - q["wide"] / 2, q["at"] + q["wide"] / 2, z0 + q["high"], q.get("casing", 0.13), FRAMES or looks.trim or looks.wall
        for x, n in ((s0, 1), (s1, -1)): m.quad((x, -t - 0.035, z0), (x, t + 0.035, z0), (x, t + 0.035, top), (x, -t - 0.035, top), trim, (n, 0, 0))
        m.quad((s0, -t - 0.035, top), (s1, -t - 0.035, top), (s1, t + 0.035, top), (s0, t + 0.035, top), trim, (0, 0, -1))
        for o in (1, -1):
            y = (t + 0.035) * o; [m.upright(g, y, trim, o) for g in ([(s0 - w, z0), (s0, z0), (s0, top + w), (s0 - w, top + w)], [(s1, z0), (s1 + w, z0), (s1 + w, top + w), (s1, top + w)], [(s0, top), (s1, top), (s1, top + w), (s0, top + w)])]
            for x, n in ((s0 - w, -1), (s1 + w, 1)): m.quad((x, t * o, z0), (x, y, z0), (x, y, top + w), (x, t * o, top + w), trim, (n, 0, 0))
        if q.get("leaf") and q["leaf"] != "open":
            d = kit.panel(f"{name}.{i}d", "door", q.get("build", "woodDoor"), (*centre, z0 + q["high"] / 2), p.yaw, 0.0, (q["wide"], q["high"], 0.05), storey); e = d.mesh(None, True); w2, h2 = q["wide"] / 2, q["high"] / 2
            e.box((-w2 + 0.01, -0.022, -h2 + 0.01), (w2 - 0.01, 0.022, h2 - 0.01), LEAVES or q.get("door", looks.door), "z-"); inside._panels(e, q, lambda u, v, o: (-w2 + 0.02 + u, 0.026 * o, -h2 + v), q["wide"] - 0.04, q["high"], (0, 1, 0), looks)
        if q.get("leaf") == "open":
            side, x = q.get("swing", 1), s0 + 0.03 if q.get("hinge", 0) == 0 else s1 - 0.03; lo, hi = (t, t + q["wide"] - 0.06) if side > 0 else (-t - q["wide"] + 0.06, -t); m.box((x - 0.022, lo, z0 + 0.01), (x + 0.022, hi, top - 0.02), LEAVES or q.get("door", looks.door), "z-")
            for n in (1, -1):
                far = hi if side > 0 else lo; a, c = sorted((far - side * 0.13, far - side * 0.28)); m.quad((x + 0.026 * n, a, z0 + 0.95), (x + 0.026 * n, c, z0 + 0.95), (x + 0.026 * n, c, z0 + 1.85), (x + 0.026 * n, a, z0 + 1.85), "paint#8fa0a6@0.05", (n, 0, 0)); a, c = sorted((far - side * 0.05, far - side * 0.1)); m.quad((x + 0.024 * n, a, z0 + 0.92), (x + 0.024 * n, c, z0 + 0.92), (x + 0.024 * n, c, z0 + 1.12), (x + 0.024 * n, a, z0 + 1.12), BRASS, (n, 0, 0))
    inside._door = door; inside.classroom = classroom; inside.lamp = lambda *a, **k: None


# ---- The end of a model.
def finish(hall, bare=lambda p: False, blinds="glass#93a4ad"):
    """Writes everything, then tells the glass what hangs behind it: off-white blinds by chance, never curtains, and nothing at doors and where `bare(panel)`."""
    from panes import state_panes
    plain = blinds[:-1] + ("0" if blinds[-1] != "0" else "1")
    for p in hall.kit.panels:
        if p.kind == "door" or bare(p):
            for mesh in p.meshes.values():
                if blinds in mesh.parts: mesh.parts[plain] = mesh.parts.pop(blinds)
    hall.finish(); folder = hall.kit.folder; info = json.loads((folder / "hero.json").read_text()); n = state_panes(folder / "model.glb", blinds); print("  windows with blinds by chance: %d, windows without: %d" % tuple(n))
    (ox, oy, oz), c, q = info["origin"], math.cos(info["yaw"]), math.sin(info["yaw"]); world = lambda x, y, z: [round(ox + x * c - y * q, 3), round(oy + z, 3), round(oz - x * q - y * c, 3)]  # for walk.sh and falls.ts
    Path(f"/tmp/{folder.name}-panels.json").write_text(json.dumps([p.name for p in hall.kit.panels]))
    lines = (folder / "PLACES.md").read_text().splitlines(); found = [["PLACES.md", a.strip(), [float(x), float(y), float(z)], ""] for a, x, y, z in (line.split("|")[1:5] for line in lines if re.match(r"\| [^|]+ \| -?\d", line))]
    for r in ROOMS:  # and one free spot in every room, so that the walk has to reach them all
        x0, y0, x1, y1 = r.box; spots = [(x0 + 0.6 + i * (x1 - x0 - 1.2) / 12, y0 + 0.6 + j * (y1 - y0 - 1.2) / 12) for i in range(13) for j in range(13)]; clear = [p for p in spots if all(apart(rect(Frame(*p), -0.4, -0.4, 0.4, 0.4), t, 0) for t in TAKEN[r.k])]
        if r.name and clear and "stair" not in r.name: found.append(["rooms", f"{r.k} {r.name}", world(*min(clear, key=lambda p: math.dist(p, r.mid)), L[r.k]), ""])
    Path(f"/tmp/{folder.name}-places.json").write_text(json.dumps(found))


__all__ = [n for n in dir() if not n.startswith("_") and n not in ("kit", "b", "s", "L", "TOP", "OF", "HERE", "Path", "sys", "folder", "R")]  # a model has its own
