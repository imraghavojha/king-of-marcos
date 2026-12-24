"""What Thornton House and the greenhouses below it share: the ground as the game draws it, wooden walls with sash windows and
doors, solid things, and small tools. On top of quad-kit, science-kit and west-kit, which stay as they are."""
import json
import math
import sys
from pathlib import Path

sys.path[:0] = [str(Path(__file__).resolve().parents[1] / k) for k in ("west-kit", "science-kit", "quad-kit")]
import hill  # noqa: E402,F401
import lab  # noqa: E402,F401
from halls import Hall, cells  # noqa: E402,F401
from kit import Arch, Facade, add, area2, clip, mul  # noqa: E402,F401
from lab import Frame  # noqa: E402,F401

PANE = "glass#93a4ad@0.6"  # 0.6 marks an office pane: STATUS.md asks the shader to hang no curtains there. Until then it changes nothing


def roll(*key):
    """The same number between 0 and 1 for the same key, on every machine."""
    n = 2166136261
    for b in "|".join(map(str, key)).encode(): n = (n ^ b) * 16777619 & 0xFFFFFFFF
    n ^= n >> 15; n = n * 2246822519 & 0xFFFFFFFF; n ^= n >> 13; n = n * 3266489917 & 0xFFFFFFFF; n ^= n >> 16
    return n / 4294967296


def pick(options, *key): return options[int(roll(*key) * len(options)) % len(options)]


def within(ring, x, y):
    odd = False
    for (ax, ay), (bx, by) in zip(ring, ring[1:] + ring[:1]):
        if (ay > y) != (by > y) and x < (bx - ax) * (y - ay) / (by - ay) + ax: odd = not odd
    return odd


def grow(ring, by):
    """A counter-clockwise outline moved outwards."""
    out, n = [], len(ring)
    for i in range(n):
        (px, py), (qx, qy), (rx, ry) = ring[i - 1], ring[i], ring[(i + 1) % n]
        a, b = math.atan2(qy - py, qx - px) - math.pi / 2, math.atan2(ry - qy, rx - qx) - math.pi / 2
        n0, n1 = (math.cos(a), math.sin(a)), (math.cos(b), math.sin(b)); k = 1 + n0[0] * n1[0] + n0[1] * n1[1]
        out.append((round(qx + (n0[0] + n1[0]) / k * by, 3), round(qy + (n0[1] + n1[1]) / k * by, 3)))
    return out


def box(x0, y0, x1, y1): return [(x0, y0), (x1, y0), (x1, y1), (x0, y1)]


class Ground:
    """The terrain mesh in the model's axes, before and after the cuts in hero.json. land.json comes from sima-hall/survey.ts."""

    def __init__(self, folder, info, cuts=()):
        d = json.loads((Path(folder) / "land.json").read_text()); (ox, oy, oz), yaw = info["origin"], info["yaw"]
        self.d, self.ox, self.oy, self.oz, self.c, self.s, self.n = d, ox, oy, oz, math.cos(yaw), math.sin(yaw), len(d["rows"])
        self.nodes = [[self._node(i, j) for i in range(self.n)] for j in range(self.n)]
        self.cuts = [(list(r), t) for r, t in cuts]; self.after = [[(p[0], p[1], self._low(p)) for p in row] for row in self.nodes]

    def _node(self, i, j):
        x, z = self.d["x"] + i * self.d["step"] - self.ox, self.d["z"] + j * self.d["step"] - self.oz
        return (x * self.c - z * self.s, -(x * self.s + z * self.c), self.d["rows"][j][i] / 100 - self.oy)

    def _low(self, p):
        z = p[2]
        for ring, top in self.cuts:
            if within(ring, p[0], p[1]): z = min(z, top)
        return z

    def __call__(self, x, y, cut=True):
        a, b = x * self.c - y * self.s + self.ox, -x * self.s - y * self.c + self.oz; q = self.after if cut else self.nodes
        u, v = (a - self.d["x"]) / self.d["step"], (b - self.d["z"]) / self.d["step"]; i, j = int(u), int(v); u -= i; v -= j
        e, f, g, h = q[j][i][2], q[j][i + 1][2], q[j + 1][i][2], q[j + 1][i + 1][2]
        return e + (f - e) * u + (g - e) * v if u + v < 1 else h + (g - h) * (1 - u) + (f - h) * (1 - v)

    def triangles(self):
        """The mesh itself after the cuts, split the way the game splits it."""
        q = self.after
        for j in range(self.n - 1):
            for i in range(self.n - 1):
                a, b, c, d = q[j][i], q[j][i + 1], q[j + 1][i], q[j + 1][i + 1]; yield (a, c, b); yield (b, c, d)

    def hero(self): return [{"outline": [[round(x, 2), round(y, 2)] for x, y in r], "top": round(self.oy + t, 2)} for r, t in self.cuts]


# Walls of an ordinary house. Coordinates are a facade's: metres along it, metres out, height.

def sash(at, w=1.0, h=1.9, sill=0.62, **k): return dict(at=at, w=w, h=h, sill=sill, kind="sash", **k)
def leaf(at, w=1.1, h=2.15, **k): return dict(at=at, w=w, h=h, sill=0.0, kind="door", **k)


def cut(length, ops, step=3.0, side=0.24, breaks=()):
    """Cells of a wall: (s0, s1, opening or None). Every opening lies in one cell. A blank cell is parted at `breaks`, where a room ends."""
    out, s = [], 0.0; ops = sorted(ops, key=lambda o: o["at"])
    for i, o in enumerate(ops):
        lo, hi = max(o["at"] - o["w"] / 2 - side, s), min(o["at"] + o["w"] / 2 + side, length)
        if i and ops[i - 1]["at"] + ops[i - 1]["w"] / 2 + side > lo: lo = s = (ops[i - 1]["at"] + ops[i - 1]["w"] / 2 + o["at"] - o["w"] / 2) / 2; out[-1] = (out[-1][0], s, out[-1][2])
        if lo - s > 0.6:
            n = max(1, math.ceil((lo - s) / step - 0.05)); out += [(s + (lo - s) * k / n, s + (lo - s) * (k + 1) / n, None) for k in range(n)]
        elif out and lo > s: out[-1] = (out[-1][0], lo, out[-1][2])
        else: lo = s
        out.append((lo, hi, o)); s = hi
    if length - s > 0.6 or not out:
        n = max(1, math.ceil((length - s) / step - 0.05)); out += [(s + (length - s) * k / n, s + (length - s) * (k + 1) / n, None) for k in range(n)]
    else: out[-1] = (out[-1][0], length, out[-1][2])
    for b in breaks:
        out = [c for s0, s1, o in out for c in ([(s0, b, None), (b, s1, None)] if not o and s0 + 0.2 < b < s1 - 0.2 else [(s0, s1, o)])]
    return out


class House:
    """The colours of one wooden building and the walls made of them."""

    def __init__(self, kit, skin, trim, room, sashes=None, door="paint#5a2a26@0.15", hood=True):
        self.kit, self.skin, self.trim, self.room, self.sashes, self.door, self.hood = kit, skin, trim, room, sashes or trim, door, hood

    def run(self, f, tag, z0, z1, storey, ops=(), build="studSiding", thick=0.18, skin=None, room=None, foot=None, step=3.0, low=None, base=True, supports=None, set_=None, breaks=()):
        """One storey of a facade. `room` may be a function of the place along it. `foot` lets the panels and their doors start lower, at the level
        of a porch or a step outside: a player cannot walk over a panel's lower edge. `low` moves the skin's lower edge."""
        skin, room, made = skin or self.skin, room or self.room, []; foot = z0 if foot is None else foot; low = z0 if low is None else low
        for i, (s0, s1, o) in enumerate(cut(f.length, ops, step, breaks=breaks)):
            arch = sill = hole = None
            if o: sill = z0 + o["sill"]; arch = Arch(o["at"], o["w"] / 2, sill + o["h"], "flat"); door = o["kind"] != "sash" and o["sill"] == 0; hole = (o["at"] - o["w"] / 2, foot if door else sill, o["at"] + o["w"] / 2, sill + o["h"])
            step_ = bool(o) and door and foot < z0 - 0.01
            p = f.panel(f"{tag}.{i}", s0, s1, foot, z1, build, thick, storey, opening=hole, supports=supports, set=set_); m, n = f.mesh(p), f.mesh(p, True); made.append(p)
            m.pierced(s0, s1, low, z1, 0, skin, arch, foot if step_ else sill); n.pierced(s0, s1, z0, z1, -thick, room((s0 + s1) / 2) if callable(room) else room, arch, sill, -1)
            if base and not (o and o["kind"] != "sash" and o["sill"] == 0): n.box((s0, -thick - 0.025, z0), (s1, -thick, z0 + 0.2), base if isinstance(base, str) else self.trim, "x- x+ y+ z-")
            if step_: m.box((o["at"] - o["w"] / 2, -thick, foot), (o["at"] + o["w"] / 2, 0.03, z0 - 0.009), "planks#6f5a41@0.45", "x- x+ y-")
            if o: self.fill(f, p, m, n, o, arch, sill, thick, storey, set_)
        return made

    def fill(self, f, p, m, n, o, arch, sill, t, storey, set_=None):
        T = self.trim; c, w, top = arch.c, arch.half, arch.spring; a, b = c - w, c + w; m.reveal(arch, sill - (0.004 if o["kind"] != "sash" and o["sill"] == 0 else 0), -t, 0, T); e = o.get("casing", 0.11)
        if e:
            for x0, x1 in ((a - e, a), (b, b + e)): m.box((x0, 0, sill - (0.02 if o["kind"] == "sash" else 0)), (x1, 0.03, top), T, "y- z- z+"); n.box((x0, -t - 0.025, sill), (x1, -t, top), T, "y+ z- z+")
            m.box((a - e, 0, top), (b + e, 0.03, top + e + 0.02), T, "y-"); n.box((a - e, -t - 0.025, top), (b + e, -t, top + e), T, "y+")
            if self.hood and o.get("hood", True): m.box((a - e - 0.05, 0, top + e + 0.02), (b + e + 0.05, 0.1, top + e + 0.07), T, "y-")
            if o["kind"] == "sash": m.box((a - e - 0.04, 0, sill - 0.07), (b + e + 0.04, 0.09, sill), T, "y-"); n.box((a - e - 0.03, -t - 0.07, sill - 0.04), (b + e + 0.03, -t, sill), T, "y+")
        if o["kind"] == "gap": return
        if o["kind"] == "sash":
            if o.get("bare"): return
            q = f.panel(f"{p.name}w", a, b, sill, top, "glass", 0.08, storey, kind="window", out=-t / 2 + 0.04, set=set_); g = f.mesh(q); S, y, k = self.sashes, -t / 2, 0.05; pairs = o.get("pairs", 1)
            for j in range(pairs):
                u0, u1 = a + (b - a) * j / pairs, a + (b - a) * (j + 1) / pairs; mid = (sill + top) / 2 if not o.get("single") else top
                for lo, hi, d in ((sill, mid + 0.02, 0.0), (mid - 0.02, top, 0.035)) if mid < top else ((sill, top, 0.0),):
                    g.box((u0, y - 0.02 + d, lo), (u0 + k, y + 0.015 + d, hi), S, "x- z- z+"); g.box((u1 - k, y - 0.02 + d, lo), (u1, y + 0.015 + d, hi), S, "x+ z- z+"); g.box((u0 + k, y - 0.02 + d, lo), (u1 - k, y + 0.015 + d, lo + k), S, "x- x+ z-"); g.box((u0 + k, y - 0.02 + d, hi - k), (u1 - k, y + 0.015 + d, hi), S, "x- x+ z+")
                    for v in range(1, o.get("lights", 1)): x = u0 + (u1 - u0) * v / o.get("lights", 1); g.box((x - 0.012, y - 0.012 + d, lo + k), (x + 0.012, y + 0.008 + d, hi - k), S, "z- z+")
                    if not o.get("broken"):
                        r = [(u0 + k, lo + k), (u1 - k, lo + k), (u1 - k, hi - k), (u0 + k, hi - k)]; g.upright(r, y + d, PANE); g.upright(r, y + d - 0.003, PANE, -1)
            cloth = o.get("cloth")
            if cloth:
                kind, mat, down = cloth
                if kind == "blind": n.upright([(a, top - (top - sill) * down), (b, top - (top - sill) * down), (b, top), (a, top)], -t + 0.02, mat, -1); m.upright([(a, top - (top - sill) * down), (b, top - (top - sill) * down), (b, top), (a, top)], -t + 0.022, mat)
                else:
                    for s, u in ((-1, a - 0.08), (1, b + 0.08)):  # curtains hang in folds, tied back a little
                        wide = (b - a) * down; rows = [[(u - s * wide * x * (1 - 0.35 * math.sin(math.pi * z)), -t - 0.07 - 0.03 * (j % 2), top + 0.12 - (top - sill + 0.32) * z) for j, x in enumerate((0, 0.17, 0.33, 0.5, 0.67, 0.83, 1.0))] for z in (0, 0.35, 0.65, 1.0)]
                        n.grid(rows, mat, (0, -1, 0), smooth=False); n.grid([[(x, y_ + 0.004, z) for x, y_, z in r] for r in rows], mat, (0, 1, 0), smooth=False)
                    n.tube((a - 0.2, -t - 0.08, top + 0.14), (b + 0.2, -t - 0.08, top + 0.14), 0.013, "steel#8a7242@0.2", 5)
            return
        colour, style = o.get("colour", self.door), o.get("style", "panels"); lamp = o.get("glazed", 0.0)
        def face(g, at, out, wide, high):
            q = lambda u0, v0, u1, v1, mat, l: g.face([at(u0, v0, l), at(u1, v0, l), at(u1, v1, l), at(u0, v1, l)], mat, out)
            if lamp: q(0, 0, wide, high * (1 - lamp), colour, 0); q(0, high * (1 - lamp), 0.12, high, colour, 0); q(wide - 0.12, high * (1 - lamp), wide, high, colour, 0); q(0.12, high - 0.13, wide - 0.12, high, colour, 0); q(0.12, high * (1 - lamp), wide - 0.12, high - 0.13, "paint#8fa2a6@0.05", -0.004)
            else: q(0, 0, wide, high, colour, 0)
            if style == "panels":
                for u0, u1 in ((0.12, wide / 2 - 0.05), (wide / 2 + 0.05, wide - 0.12)):
                    for v0, v1 in ((0.22, high * 0.38), (high * 0.46, high - 0.18))[: 1 if lamp else 2]: q(u0, v0, u1, v1, o.get("inset", "paint#472019@0.2"), 0.003)
            elif style == "boards":
                for k in range(1, max(2, round(wide / 0.17))): u = wide * k / max(2, round(wide / 0.17)); q(u - 0.006, 0.02, u + 0.006, high - 0.02, "paint#2c2a26@0.3", 0.003)
                for v in (0.25, high - 0.35): q(0.04, v, wide - 0.04, v + 0.12, o.get("inset", colour), 0.02)
            q(wide - 0.14, high * 0.47, wide - 0.06, high * 0.47 + 0.16, "steel#8a7242@0.2", 0.01)
        if o["kind"] == "door":  # stands open against the wall indoors, so that people can walk in
            n_ = o.get("leaves", 1); wide = (b - a) / n_ - 0.05; high = top - sill - 0.03; inward = o.get("inward", True)
            for s, u in ((1, a + 0.03), (-1, b - 0.03))[: 2 if n_ == 2 else 1] if not o.get("hinge") else ((-1, b - 0.03),):
                d = -1 if inward else 1; y0 = -t if inward else 0.0; g = n if inward else m
                for k in (1, -1): face(g, lambda x, v, l, k=k: (u + 0.022 * k + l * k, y0 + d * (0.02 + x), sill + 0.012 + v), (k, 0, 0), wide, high)
                g.quad((u - 0.022, y0 + d * (0.02 + wide), sill), (u + 0.022, y0 + d * (0.02 + wide), sill), (u + 0.022, y0 + d * (0.02 + wide), sill + high), (u - 0.022, y0 + d * (0.02 + wide), sill + high), colour, (0, d, 0))
        else:
            q = f.panel(f"{p.name}d", a, b, sill, top, o.get("build", "woodDoor"), 0.06, storey, kind="door", out=-t / 2 + 0.03, set=set_); g = f.mesh(q); n_ = o.get("leaves", 1); wide = (b - a) / n_
            for j in range(n_):
                for k in (1, -1): face(g, lambda x, v, l, k=k: (a + wide * j + (x if (j == 0) == (k > 0) else wide - x), -t / 2 + (0.024 + l) * k, sill + v), (0, k, 0), wide, top - sill)


def solid(kit, name, at, z, size, build="woodDoor", turn=0.0, storey=0, set_=None, kind="parapet", inside=True, **more):
    """A thing people and bullets stop at. Returns the panel and a mesh whose origin is the middle of its foot."""
    p = kit.panel(name, kind, build, (*at, z + size[2] / 2), turn, 0.0, (size[0], size[2], size[1]), storey, set=set_, **more)
    return p, p.mesh((*at, z), inside)


def lay(ground, ring, material, mesh, lift=0.03, holes=()):
    """Covers a convex piece of ground with a skin that follows the terrain mesh exactly."""
    if area2(ring) < 0: ring = ring[::-1]
    x0, x1, y0, y1 = min(p[0] for p in ring), max(p[0] for p in ring), min(p[1] for p in ring), max(p[1] for p in ring); count = 0
    for t in ground.triangles():
        if max(p[0] for p in t) < x0 or min(p[0] for p in t) > x1 or max(p[1] for p in t) < y0 or min(p[1] for p in t) > y1: continue
        poly = [(p[0], p[1]) for p in t]
        if area2(poly) < 0: poly = poly[::-1]
        for (ax, ay), (bx, by) in zip(ring, ring[1:] + ring[:1]):
            nx, ny = by - ay, ax - bx; poly = clip(poly, nx, ny, nx * ax + ny * ay) if poly else poly
            if len(poly) < 3: break
        if len(poly) < 3 or abs(area2(poly)) < 1e-4: continue
        (ax, ay, az), (bx, by, bz), (cx, cy, cz) = t; e = (bx - ax) * (cy - ay) - (cx - ax) * (by - ay)
        def z(x, y): u = ((x - ax) * (cy - ay) - (cx - ax) * (y - ay)) / e; v = ((bx - ax) * (y - ay) - (x - ax) * (by - ay)) / e; return az + u * (bz - az) + v * (cz - az) + lift
        mesh.face([(x, y, z(x, y)) for x, y in poly], material, (0, 0, 1)); count += 1
    return count


def barrier(kit, ground, name, x, y, turn, low, set_=None):
    """A concrete road barrier, the kind the street crew left when school closed."""
    cast = "concrete#b4afa3@0.45"; z = min(ground(x + a * math.cos(turn), y + a * math.sin(turn)) for a in (-1.1, 1.1)) - 0.03; foot = min(z, low)
    p = kit.panel(name, "parapet", "concrete", (x, y, (z + 0.84 + foot) / 2), turn, 0.0, (2.4, z + 0.84 - foot, 0.5), 0, set=set_, health=2500); m = p.mesh((x, y, z))
    q = [(-0.29, 0), (-0.29, 0.1), (-0.13, 0.36), (-0.09, 0.84), (0.09, 0.84), (0.13, 0.36), (0.29, 0.1), (0.29, 0)]
    for a, b in zip(q, q[1:]): m.quad((-1.2, *a), (1.2, *a), (1.2, *b), (-1.2, *b), cast, (0, a[0] + b[0], 0.3))
    for s in (-1.2, 1.2): m.face([(s, *v) for v in q], cast, (s, 0, 0))
