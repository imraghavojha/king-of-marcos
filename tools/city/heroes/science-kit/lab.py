"""Science and engineering buildings, on top of quad-kit: turned frames, stairs in any direction, arcades, hip roofs, lab furniture.

Everything is in building axes (x right, y front, z up, metres). A Frame is a turned patch of floor with its own u and v.
"""
import math
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "quad-kit"))
import halls  # noqa: E402
from halls import Block, Hall, cells  # noqa: E402,F401
from kit import Arch, Facade, add, area2, mul  # noqa: E402,F401

STEEL, DARKSTEEL, FRAME = "paint#94979a@0", "paint#393b3e@0.1", "paint#1f2224@0.1"
GLASS, INGLASS = "glass#7f979c", "glass#b4c6c6"
R_ = math.sqrt(0.5)
TOPS, GREY, BLACKTOP = "paint#756a63@0.05", "paint#5d6166@0.1", "granite#2a2b2d@0.1"


def glaze(m, arch, sill, y, cols, rows, frame, pane, door=False, blind=0.0, solid=None):
    """Window or door in few triangles: a frame, bars, a transom at two thirds, one pane. `rows` 2 puts the bar high."""
    c, w, top = arch.c, arch.half, arch.top(); f = 0.055
    if arch.kind != "flat": return _old(m, arch, sill, y, cols, rows, frame, pane, door, blind, solid)
    for a, b in ((c - w, c - w + f), (c + w - f, c + w)): m.box((a, y - 0.09, sill), (b, y, top), frame, "z- z+" + (" x-" if a < c - w + 0.01 else " x+"))
    m.box((c - w + f, y - 0.09, top - f), (c + w - f, y, top), frame, "x- x+ z+"); m.box((c - w + f, y - 0.09, sill), (c + w - f, y, sill + f), frame, "x- x+ z-")
    inner = [(c - w + f, sill + f), (c + w - f, sill + f), (c + w - f, top - f), (c - w + f, top - f)]
    if pane == "clear" and not solid:  # nothing to see but the frame and a frosted band at eye height; the panel is still glass
        if top - sill > 2.2 and not door: [m.upright([(c - w + f, sill + 1.0), (c + w - f, sill + 1.0), (c + w - f, sill + 1.12), (c - w + f, sill + 1.12)], y - 0.045, "paint#c3d0cc@0.05", o) for o in (1, -1)]
    elif solid: m.upright(inner, y - 0.045, solid); m.upright(inner, y - 0.047, solid, -1)
    else: m.upright(inner, y - 0.045, pane)  # seen from the street only: from indoors you look out
    for i in range(1, cols):
        x = c - w + 2 * w * i / cols; b = 0.05 if door else 0.026
        m.box((x - b, y - 0.08, sill + f), (x + b, y - 0.01, top - f), frame, "z- z+")
    marks = [2 / 3] if rows == 2 else [i / rows for i in range(1, rows)]
    for t in marks if not door else []:
        z = sill + (top - sill) * t; m.box((c - w + f, y - 0.075, z - 0.024), (c + w - f, y - 0.015, z + 0.024), frame, "x- x+")
    if door:
        for i in range(cols):
            a, b = c - w + 2 * w * i / cols + 0.08, c - w + 2 * w * (i + 1) / cols - 0.08
            m.box((a, y - 0.07, sill + 0.05), (b, y - 0.02, sill + 0.28), frame, "z- x- x+")
            for o in (0.0, -0.13): m.box((a, y - 0.02 + o, sill + 1.0), (b, y + 0.04 + o, sill + 1.06), STEEL, "x- x+")
    if blind: m.upright([(c - w + f, top - (top - sill) * blind), (c + w - f, top - (top - sill) * blind), (c + w - f, top - f), (c - w + f, top - f)], y - 0.043, "paint#97a59f@0.05")


_old, halls.glaze = halls.glaze, glaze


class Frame:
    """u runs along `angle`, v to its left."""

    def __init__(self, x=0.0, y=0.0, angle=0.0): self.x, self.y, self.angle, self.c, self.s = x, y, angle, math.cos(angle), math.sin(angle)
    def __call__(self, u, v, z=None):
        p = (self.x + u * self.c - v * self.s, self.y + u * self.s + v * self.c)
        return p if z is None else (*p, z)
    def way(self, u, v, z=0.0): return (u * self.c - v * self.s, u * self.s + v * self.c, z)

    def box(self, m, low, high, material, skip=""):
        """A box in this frame, drawn in building axes. Sides are named as in Mesh.box."""
        (x0, y0, z0), (x1, y1, z1) = [min(a, b) for a, b in zip(low, high)], [max(a, b) for a, b in zip(low, high)]; q = lambda x, y, z: self(x, y, z); skip = skip.split()
        for name, pts, n in (("x-", (q(x0, y0, z0), q(x0, y1, z0), q(x0, y1, z1), q(x0, y0, z1)), (-1, 0, 0)), ("x+", (q(x1, y0, z0), q(x1, y1, z0), q(x1, y1, z1), q(x1, y0, z1)), (1, 0, 0)),
                             ("y-", (q(x0, y0, z0), q(x1, y0, z0), q(x1, y0, z1), q(x0, y0, z1)), (0, -1, 0)), ("y+", (q(x0, y1, z0), q(x1, y1, z0), q(x1, y1, z1), q(x0, y1, z1)), (0, 1, 0)),
                             ("z-", (q(x0, y0, z0), q(x1, y0, z0), q(x1, y1, z0), q(x0, y1, z0)), (0, 0, -1)), ("z+", (q(x0, y0, z1), q(x1, y0, z1), q(x1, y1, z1), q(x0, y1, z1)), (0, 0, 1))):
            if name not in skip: m.face(list(pts), material, self.way(*n))


class Shell(Block):
    """Straight outer walls with bays chosen one by one, over any run of storeys."""

    def __init__(self, hall, levels, top, wall, thick=0.4, build="studBrick", first=0):
        self.hall, self.kit, self.levels, self.top, self.wall, self.thick, self.build, self.first = hall, hall.kit, levels, top, wall, thick, build, first
        self.facades, self.floorplans, self.skip, self.runs = [], [], {}, []

    def run(self, name, a, b, ks, bays, mitre=(0, 0), wall=None, foot=None, rooms=True, build=None, only=None):
        """`bays(k)` gives [(s0, s1, opening or None), ...] for a storey. `foot` is how far the lowest storey goes down."""
        f = Facade(self.kit, name, a, b, *mitre); self.facades.append(f); keep = self.wall, self.build; self.wall, self.build = wall or keep[0], build or keep[1]
        self.runs.append((f, ks, self.wall, foot))
        for n, k in enumerate(ks):
            lo, hi = self.levels[k], (self.levels + [self.top])[k + 1]; row = bays(k, f.length)
            for i, (s0, s1, o) in enumerate(row):
                self.bay(f, k, i, s0, s1, lo, hi, o, False, hi, None, rooms, i == 0, i == len(row) - 1, foot if n == 0 and foot is not None else lo, None)
        self.wall, self.build = keep
        return f


def even(L, pitch, opening=None, ends=0.0, skip=()):
    """Equal bays, each with the same opening."""
    n = max(1, round((L - 2 * ends) / pitch)); w = (L - 2 * ends) / n; row = [(ends + w * i, ends + w * (i + 1), opening if i not in skip else None) for i in range(n)]
    if ends: row = [(0, ends, None), *row, (L - ends, L, None)]
    return row


def pieces(kit, inside, name, ring, z, thick, build, storey, over, under, kind="floor", edge=None, step=5.2, holes=(), shown=False, set_=None, supports=None):
    """A level sheet over any outline, cut into convex panels."""
    made = []
    for i, r in enumerate(cells(ring, step, holes)):
        xs, ys = [p[0] for p in r], [p[1] for p in r]; x0, x1, y0, y1 = min(xs), max(xs), min(ys), max(ys)
        if x1 - x0 < 0.03 or y1 - y0 < 0.03 or abs(area2(r)) < 0.002: continue
        square = len(r) == 4 and abs(abs(area2(r)) - (x1 - x0) * (y1 - y0)) < 1e-3
        p = kit.slab(f"{name}.{i}", x0, y0, x1, y1, z, thick, build, storey, over, under, kind=kind, outline=None if square else r, inside=not shown, edge=edge, set=set_, supports=supports)
        inside.floors.append((x0, y0, x1, y1, z, p)); made.append(p)
        for hx0, hy0, hx1, hy1 in holes:
            m = p.mesh((0, 0, 0), True)
            for a, b in zip(r, r[1:] + r[:1]):
                on = (abs(a[0] - b[0]) < 0.01 and min(abs(a[0] - hx0), abs(a[0] - hx1)) < 0.02 and hy0 - 0.02 <= min(a[1], b[1]) and max(a[1], b[1]) <= hy1 + 0.02) or (abs(a[1] - b[1]) < 0.01 and min(abs(a[1] - hy0), abs(a[1] - hy1)) < 0.02 and hx0 - 0.02 <= min(a[0], b[0]) and max(a[0], b[0]) <= hx1 + 0.02)
                if on and not edge:
                    c, mid = ((x0 + x1) / 2, (y0 + y1) / 2), ((a[0] + b[0]) / 2, (a[1] + b[1]) / 2); m.quad((*a, z - thick), (*b, z - thick), (*b, z), (*a, z), "paint#c9c6be@0.2", (mid[0] - c[0], mid[1] - c[1], 0))
    return made


def slab4(kit, room, name, corners, z, thick, build, storey, over, under, edge, **more):
    """One panel over four corners in any direction."""
    xs, ys = [p[0] for p in corners], [p[1] for p in corners]; box = (min(xs), min(ys), max(xs), max(ys))
    if area2(corners) < 0: corners = corners[::-1]
    p = kit.slab(name, *box, z, thick, build, storey, over, under, outline=corners, edge=edge, **more); room.floors.append((*box, z, p))
    return p


RAILS = {"top": "steel#a9adb0@0.1", "bars": "steel#4a4c50@0.2", "steel": True}


def switchback(hall, name, F, u, v, z0, z1, storey, turn=1, wide=1.5, landing=1.6, slope=34.0, tread="concrete#a9a69d@0.3", side="paint#77797a@0.2", rail=RAILS):
    """Two flights round a half landing in a frame: it starts at (u, v) in the middle of the open edge and climbs toward +v.
    `turn` 1 goes up on the left side first. Returns the height and middle of the half landing."""
    b = hall.inside; rise = (z1 - z0) / 2; run = rise / math.tan(math.radians(slope)); off = wide / 2 + 0.06; zm = z0 + rise
    look = {"tread": tread, "riser": side, "build": "steelDeck", "rail": rail}
    b.stairs(f"{name}.a", F(u - off * turn, v, z0), F(u - off * turn, v + run, zm), wide, storey, under=side, open_sides=(-turn,), **look)
    posts, key = [], (round(F.angle, 3), round(u, 2), round(v, 2)); stack = hall.__dict__.setdefault("landings", {}); below = stack.get(key); foot = below[0] if below and below[0] < z0 else z0  # posts of an upper flight stand on the landing under it
    for i, (x, y) in enumerate(((u - off - wide / 2 + 0.1, v + run + 0.12), (u + off + wide / 2 - 0.1, v + run + 0.12), (u - off - wide / 2 + 0.1, v + run + landing - 0.12), (u + off + wide / 2 - 0.1, v + run + landing - 0.12))):
        p = F(x, y); q = hall.kit.panel(f"{name}.p{i}", "column", "steelColumn", (*p, (foot + zm - 0.2) / 2), F.angle, 0, (0.12, zm - 0.2 - foot, 0.12), storey, supports=below[1] if below and foot == below[0] else None); posts.append(q.name)
        q.mesh(None, True).box((-0.06, -0.06, -(zm - 0.2 - foot) / 2), (0.06, 0.06, (zm - 0.2 - foot) / 2), DARKSTEEL, "z- z+")
    a, c, e, g = F(u - off - wide / 2, v + run), F(u + off + wide / 2, v + run), F(u + off + wide / 2, v + run + landing), F(u - off - wide / 2, v + run + landing)
    p = slab4(hall.kit, b, f"{name}.land", [a, c, e, g], zm, 0.2, "slab", storey + 1, tread, side, side, supports=",".join(posts)); stack[key] = (zm, p.name)
    b.stairs(f"{name}.b", F(u + off * turn, v + run, zm), F(u + off * turn, v, z1), wide, storey + 1, under=side, open_sides=(-turn,), supports=p.name, **look)
    return zm, F(u, v + run + landing / 2, zm)


def well(u, v, z0, z1, wide=1.5, landing=1.6, slope=34.0):
    """The hole that switchback needs in the floor above, in frame axes (u0, v0, u1, v1)."""
    run = (z1 - z0) / 2 / math.tan(math.radians(slope)); return (u - wide - 0.08, v, u + wide + 0.08, v + run + landing + 0.02)


def flight(hall, name, foot, head, wide, storey, glass=(1, -1), landing=1.2, tread="granite#bdb9ae@0.1", supports=None, base=None):
    """A straight stair with a landing halfway, open risers, glass sides and an oak handrail: the one in Ingram's lobby."""
    b = hall.inside; d = (head[0] - foot[0], head[1] - foot[1]); l = math.hypot(*d); d = (d[0] / l, d[1] / l); zm = (foot[2] + head[2]) / 2; run = (l - landing) / 2; n = (-d[1], d[0])
    p1, p2 = (foot[0] + d[0] * run, foot[1] + d[1] * run, zm), (foot[0] + d[0] * (run + landing), foot[1] + d[1] * (run + landing), zm); w = wide / 2; posts = []
    for i, (p, o) in enumerate(((p1, 1), (p2, -1))):
        s = 0.6 if i < 1 else -0.6; x, y = p[0] + d[0] * s + n[0] * o * (w - 0.2), p[1] + d[1] * s + n[1] * o * (w - 0.2); z0 = foot[2] if base is None else base; h = zm - 0.25 - z0
        q = hall.kit.panel(f"{name}.p{i}", "column", "steelColumn", (x, y, z0 + h / 2), 0, 0, (0.14, h, 0.14), storey if base is None else 0, supports=supports); posts.append(q.name); q.mesh((x, y, z0), True).tube((0, 0, 0), (0, 0, h), 0.07, STEEL, 10, caps=False)
    c = [(p1[0] + n[0] * w, p1[1] + n[1] * w), (p1[0] - n[0] * w, p1[1] - n[1] * w), (p2[0] - n[0] * w, p2[1] - n[1] * w), (p2[0] + n[0] * w, p2[1] + n[1] * w)]
    land = slab4(hall.kit, b, f"{name}.land", c, zm, 0.25, "slab", storey + 1, tread, "paint#cfccc4@0.1", DARKSTEEL, supports=",".join(posts))
    for tag, a, e, st, sup in (("a", foot, p1, storey, supports), ("b", p2, head, storey + 1, land.name)):
        b.stairs(f"{name}.{tag}", a, e, wide, st, tread, riser="paint#9a9c9c@0.1", build="steelDeck", stringer=DARKSTEEL, supports=sup)
        for o in glass: glass_rail(hall, f"{name}.{tag}{o}", a, e, o * (w - 0.05), st, [q.name for q in hall.kit.panels if q.name == f"{name}.{tag}"][0])
    for o in glass: glass_rail(hall, f"{name}.l{o}", p1, p2, o * (w - 0.05), storey + 1, land.name)
    return land


def glass_rail(hall, name, a, b, off=0.0, storey=1, supports=None, high=1.07, set_=None):
    """Frosted-edge glass between steel posts under an oak rail. Level or sloping: the panel is upright, the sheet is not."""
    l = math.dist(a[:2], b[:2]); d = ((b[0] - a[0]) / l, (b[1] - a[1]) / l); n = (-d[1], d[0]); lo, hi = min(a[2], b[2]), max(a[2], b[2]); c = ((a[0] + b[0]) / 2 + n[0] * off, (a[1] + b[1]) / 2 + n[1] * off)
    cuts = max(1, math.ceil(l / 3.2))
    for k in range(cuts):
        t0, t1 = k / cuts, (k + 1) / cuts; z = lambda t: a[2] + (b[2] - a[2]) * t; m0, m1 = z(t0), z(t1); x = (t0 + t1) / 2 - 0.5; mid = (c[0] + d[0] * l * x, c[1] + d[1] * l * x, (min(m0, m1) + max(m0, m1) + high) / 2); w = l / cuts; tall = abs(m1 - m0) + high
        p = hall.kit.panel(f"{name}.{k}", "rail", "glass", mid, math.atan2(d[1], d[0]), 0, (w, tall, 0.05), storey, supports=supports, set=set_, outline=None if abs(m1 - m0) < 0.01 else [-w / 2, m0 - mid[2], w / 2, m1 - mid[2], w / 2, m1 + high - mid[2], -w / 2, m0 + high - mid[2]])
        q = p.mesh(None, True); g = [(-w / 2 + 0.03, m0 - mid[2] + 0.1), (w / 2 - 0.03, m1 - mid[2] + 0.1), (w / 2 - 0.03, m1 - mid[2] + high - 0.1), (-w / 2 + 0.03, m0 - mid[2] + high - 0.1)]
        # Clear glass has no material here, so it shows as its clips, a frosted band and a bottom shoe.
        lo_ = lambda t: (g[0][1] + (g[1][1] - g[0][1]) * t)
        for o in (1, -1): q.upright([(-w / 2 + 0.03, lo_(0) + 0.38), (w / 2 - 0.03, lo_(1) + 0.38), (w / 2 - 0.03, lo_(1) + 0.52), (-w / 2 + 0.03, lo_(0) + 0.52)], 0.006 * o, "paint#b9cbc6@0.05", o)
        q.beam((-w / 2, 0, lo_(0) - 0.05), (w / 2, 0, lo_(1) - 0.05), 0.04, 0.07, DARKSTEEL, caps=False)
        q.beam((-w / 2, 0, m0 - mid[2] + high - 0.03), (w / 2, 0, m1 - mid[2] + high - 0.03), 0.05, 0.06, "paint#8a6a48@0.05")
        for s, zz in ((-w / 2 + 0.02, m0), (w / 2 - 0.02, m1)): q.box((s - 0.02, -0.03, zz - mid[2] - 0.05), (s + 0.02, 0.03, zz - mid[2] + high - 0.05), STEEL, "z- z+")


def hip(kit, name, points, insets, eave, out, slope, storey, over, soffit, ceiling, drop=(), step=(4.6, 4.2), hang=None):
    """Tiled skirts round an outline (clockwise), each leaning in over its own depth. Returns the inner line."""
    n = len(points); lines = []
    for i in range(n):
        a, b = points[i], points[(i + 1) % n]; l = math.dist(a, b); d = ((b[0] - a[0]) / l, (b[1] - a[1]) / l); lines.append((a, d, (d[1], -d[0])))  # inward normal of a clockwise ring
    def corner(i, offs):
        (p, d, m), (q, e, k) = lines[i - 1], lines[i]; g, h = offs[(i - 1) % n], offs[i]; p, q = (p[0] + m[0] * g, p[1] + m[1] * g), (q[0] + k[0] * h, q[1] + k[1] * h); det = d[0] * e[1] - d[1] * e[0]
        t = ((q[0] - p[0]) * e[1] - (q[1] - p[1]) * e[0]) / det; return (p[0] + d[0] * t, p[1] + d[1] * t)
    low = [corner(i, [-out if v > 0 else 0.0 for v in insets]) for i in range(n)]; top = [corner(i, insets) for i in range(n)]; rise = [(v + out) * slope for v in insets]
    for i in range(n):
        if insets[i] <= 0 or i in drop: continue
        j = (i + 1) % n; z = eave + rise[i]; o, d, m = lines[i]
        def under(p, cell):
            org, x, y, k = p.frame; at = lambda q: tuple(org[a] + x[a] * q[0] + y[a] * q[1] for a in range(3)); pts = [at(q) for q in cell]; g = p.mesh(None, False, "soffit"); o_, dn = p.local((0, 0, 0)), p.local((0, 0, -1)); dn = tuple(dn[a] - o_[a] for a in range(3))
            depth = lambda q: (q[0] - o[0]) * m[0] + (q[1] - o[1]) * m[1]
            from kit import clip
            flat = [(q[0], q[1]) for q in pts]
            for part, mat in ((clip(flat, m[0], m[1], m[0] * o[0] + m[1] * o[1]), soffit), (clip(flat, -m[0], -m[1], -(m[0] * o[0] + m[1] * o[1])), ceiling)):
                if len(part) > 2 and mat: g.face([p.local((q[0], q[1], eave - 0.02)) for q in part], mat, dn)
            if hang: hang(p, pts, i, lines[i], eave)
        kit.slope(f"{name}.{i}", [(*low[i], eave), (*low[j], eave), (*top[j], z), (*top[i], z)], "trussTile", storey, over, step=step, thickness=0.18, back="lumber#6b533b", each=under)
        prev = (i - 1) % n
        if insets[prev] > 0 and prev not in drop and abs(rise[prev] - rise[i]) > 0.05:  # two depths meet at this hip: close the gap
            near = next(p for p in reversed(kit.panels) if p.name.startswith(f"{name}.{i}.")); g = near.mesh(None); tri = [near.local(q) for q in ((*low[i], eave), (*top[i], eave + rise[i]), (*top[i], eave + rise[prev]))]
            for o_ in (1, -1): g.face(tri if o_ > 0 else tri[::-1], over)
    return low, top, rise


def arches(shell, name, a, b, spots, half, spring, lo, hi, foot, thick, wall, stone, storey, ring=0.42, n=16, build="limestone", cope=None, mitre=(0, 0), back=True, base=None):
    """An arcade: one panel for each arch between the middles of its piers, stone rings, stone piers with a base and a cap."""
    kit = shell.kit; f = Facade(kit, name, a, b, *mitre); ends = [0.0] + [(p + q) / 2 for p, q in zip(spots, spots[1:])] + [f.length]; made = []
    for i, c in enumerate(spots):
        s0, s1 = ends[i], ends[i + 1]; h = half[i] if isinstance(half, (list, tuple)) else half; sp = spring[i] if isinstance(spring, (list, tuple)) else spring; arch = Arch(c, h, lo + sp, "round", n=n)
        p = f.panel(f"{name}.{i}", s0, s1, foot, hi, build, thick, storey, opening=(c - h, lo, c + h, lo + sp + h * 0.86)); m = f.mesh(p); made.append(p)
        m.pierced(s0, s1, lo, hi, 0, wall, arch, lo)
        if back: m.pierced(s0, s1, lo, hi, -thick, wall, arch, lo, -1)
        m.reveal(arch, lo, -thick, 0, stone); m.band(Arch(c, h + ring, lo + sp, "round", n=n).at(), arch.at(), 0, 0.07, stone);
        if ring > 0.3: m.band(Arch(c, h + ring + 0.1, lo + sp, "round", n=n).at(), Arch(c, h + ring, lo + sp, "round", n=n).at(), 0, 0.12, stone)
        for u, v in ((s0, c - h), (c + h, s1)):
            if v - u < 0.05: continue
            e = 0.07; m.box((u, -thick - (e if back else 0), foot), (v, e, lo + sp), stone, "x- x+ z- z+" + ("" if back else " y-"))
            for z0, z1, g in ((lo + sp - 0.02, lo + sp + 0.22, 0.13), (lo - 0.05, lo + 0.45, 0.12)): m.box((u, -thick - (g if back else 0), z0), (v + (0.05 if v == c - h else 0), g, z1), stone, "x-" if v == c - h else "x+")
        if lo - foot > 0.05: m.upright([(s0, foot), (s1, foot), (s1, lo), (s0, lo)], 0.0, base or stone)
        if cope: m.box((s0, -thick - 0.06, hi), (s1, 0.1, hi + 0.12), cope, ("" if i == 0 else "x- ") + ("" if i == len(spots) - 1 else "x+")); m.box((s0, 0, hi - 0.62), (s1, 0.05, hi), cope, "x- x+ z+ y-")
    return f, made


# Furniture. Everything takes a mesh in building axes and a frame, so a row of forty seats costs one node.

def tables(F, m, u, v, z, w=1.5, d=0.62, h=0.74, top=TOPS):
    F.box(m, (u - w / 2, v - d / 2, z + h - 0.035), (u + w / 2, v + d / 2, z + h), top)
    for s in (-1, 1): F.box(m, (u + s * (w / 2 - 0.16) - 0.012, v - 0.04, z + 0.04), (u + s * (w / 2 - 0.16) + 0.012, v + 0.04, z + h - 0.035), GREY, "z- z+ y- y+"); F.box(m, (u + s * (w / 2 - 0.16) - 0.03, v - d / 2 + 0.03, z), (u + s * (w / 2 - 0.16) + 0.03, v + d / 2 - 0.03, z + 0.045), GREY, "z- y- y+")


def chair(F, m, u, v, z, turn=0.0, shell="paint#50565c@0.1", pad="canvas#77694a@0.2"):
    """The perforated grey stacking chair of the classrooms. It faces -v."""
    G = Frame(*F(u, v), F.angle + turn)
    G.box(m, (-0.22, -0.2, z + 0.42), (0.22, 0.22, z + 0.46), pad, "z-"); m.face([G(-0.21, 0.2, z + 0.5), G(0.21, 0.2, z + 0.5), G(0.19, 0.29, z + 0.86), G(-0.19, 0.29, z + 0.86)], shell, G.way(0, -1, 0.2)); m.face([G(-0.21, 0.21, z + 0.5), G(0.21, 0.21, z + 0.5), G(0.19, 0.3, z + 0.86), G(-0.19, 0.3, z + 0.86)], shell, G.way(0, 1, -0.2))
    for s in (-0.2, 0.2):
        for a, b in ((-0.2, -0.24), (0.2, 0.27)):
            for o in (1, -1): m.face([G(s, a - 0.014, z + 0.42), G(s, a + 0.014, z + 0.42), G(s, b + 0.014, z), G(s, b - 0.014, z)], GREY, G.way(o, 0))


def round_table(F, m, u, v, z, r=0.9, top="planks#8a817a@0.1", seats=6):
    c = F(u, v, z); m.lathe([(0.0, 0.74), (0.0, 0.74)], c, top, 4)
    ring = [(c[0] + r * math.cos(i * math.pi / 8), c[1] + r * math.sin(i * math.pi / 8)) for i in range(16)]
    m.face([(*p, z + 0.74) for p in ring], top, (0, 0, 1)); m.face([(*p, z + 0.70) for p in ring], top, (0, 0, -1))
    for p, q in zip(ring, ring[1:] + ring[:1]): m.quad((*p, z + 0.70), (*q, z + 0.70), (*q, z + 0.74), (*p, z + 0.74), GREY, (p[0] + q[0] - 2 * c[0], p[1] + q[1] - 2 * c[1], 0))
    m.tube((c[0], c[1], z), (c[0], c[1], z + 0.7), 0.05, GREY, 8, caps=False); m.tube((c[0], c[1], z), (c[0], c[1], z + 0.03), 0.32, GREY, 10)
    for i in range(seats): t = 2 * math.pi * i / seats + 0.3; chair(Frame(c[0], c[1], 0), m, (r + 0.25) * math.cos(t), (r + 0.25) * math.sin(t), z, t - math.pi / 2 + (i * 7 % 3 - 1) * 0.2)


def monitor(F, m, u, v, z, turn=0.0, w=0.52, on=False):
    G = Frame(*F(u, v), F.angle + turn); G.box(m, (-w / 2, 0.0, z + 0.14), (w / 2, 0.035, z + 0.46), "paint#17181a@0.1"); G.box(m, (-0.03, 0.03, z), (0.03, 0.06, z + 0.2), "paint#17181a@0.1", "z-"); G.box(m, (-0.12, -0.05, z), (0.12, 0.12, z + 0.015), "paint#17181a@0.1", "z-")
    m.face([G(-w / 2 + 0.015, -0.002, z + 0.155), G(w / 2 - 0.015, -0.002, z + 0.155), G(w / 2 - 0.015, -0.002, z + 0.445), G(-w / 2 + 0.015, -0.002, z + 0.445)], "paint#5f86a8@0!0.5" if on else "paint#0b0d10@0.05", G.way(0, -1))


def strip(kit, inside, F, u0, u1, v, z, circuit, candela=900, radius=9, hang=0.0, light=True, wide=0.09):
    """The long white line of light in every classroom and corridor of Ingram."""
    a, b = F((u0 + u1) / 2, v); m = inside.above(a, b, z - 2.0); F.box(m, (u0, v - wide / 2, z - hang - 0.05), (u1, v + wide / 2, z - hang), "paint#dcdcd8@0.05", "z- z+"); m.face([F(u0, v - wide / 2, z - hang - 0.05), F(u1, v - wide / 2, z - hang - 0.05), F(u1, v + wide / 2, z - hang - 0.05), F(u0, v + wide / 2, z - hang - 0.05)], "paint#fbf7ee@0!0.55", (0, 0, -1))
    if hang:
        for u in (u0 + 0.3, u1 - 0.3): m.beam(F(u, v, z - hang), F(u, v, z), 0.008, 0.008, STEEL, up=(1, 0, 0), caps=False)
    if light: kit.light((a, b, z - hang - 0.35), "#fff1dc", candela, radius, circuit)


def whiteboard(F, m, u0, u1, v, z, out, frame="steel#b5b8ba@0.1", ink=None):
    """A sliding whiteboard on the wall at v, seen from the side `out`."""
    q = lambda a, b, d, lo, hi, mat: m.face([F(a, v + d * out, lo), F(b, v + d * out, lo), F(b, v + d * out, hi), F(a, v + d * out, hi)], mat, F.way(0, out))
    q(u0, u1, 0.012, z + 0.86, z + 2.14, frame); n = max(1, round((u1 - u0) / 2.0)); w = (u1 - u0) / n
    for i in range(n): q(u0 + w * i + 0.03, u0 + w * (i + 1) - 0.03, 0.02, z + 0.9, z + 2.1, "paint#eef0ee@0.05")
    F.box(m, (u0, min(v, v + 0.07 * out), z + 0.84), (u1, max(v, v + 0.07 * out), z + 0.86), frame)


def workbench(hall, name, F, u0, v0, u1, v1, z, storey, top="planks#a5835c@0.2", h=0.92, body=GREY, stuff=None, set_=None, build="woodDoor"):
    """A bench you can hide behind: a panel of its own. `stuff(mesh, frame of the bench top)` adds what lies on it."""
    c = F((u0 + u1) / 2, (v0 + v1) / 2); w, d = abs(u1 - u0), abs(v1 - v0)
    p = hall.kit.panel(name, "parapet", build, (*c, z + h / 2), F.angle, 0, (w, h, d), storey, set=set_); m = p.mesh(None, True)
    m.box((-w / 2, -d / 2, h / 2 - 0.05), (w / 2, d / 2, h / 2), top); m.box((-w / 2 + 0.04, -d / 2 + 0.05, -h / 2 + 0.08), (w / 2 - 0.04, d / 2 - 0.05, h / 2 - 0.05), body, "z+ z-")
    n = max(1, round(w / 1.3))
    for o in (1, -1):
        for i in range(1, n): x = -w / 2 + w * i / n; m.upright([(x - 0.008, -h / 2 + 0.1), (x + 0.008, -h / 2 + 0.1), (x + 0.008, h / 2 - 0.07), (x - 0.008, h / 2 - 0.07)], (d / 2 - 0.046) * o, "paint#222326@0.1", o)
        for i in range(n): x = -w / 2 + w * (i + 0.5) / n; m.upright([(x - 0.12, h / 2 - 0.17), (x + 0.12, h / 2 - 0.17), (x + 0.12, h / 2 - 0.14), (x - 0.12, h / 2 - 0.14)], (d / 2 - 0.04) * o, STEEL, o)
    if stuff: stuff(m, w, d, h / 2)
    return p


def machine(hall, name, F, u, v, z, storey, kind, turn=0.0, set_=None):
    """Machine-shop pieces, each a solid panel: mill, lathe, laser, router, printer, saw, drill, welder, rack, cart, compressor."""
    sizes = {"cnc": (2.6, 1.9, 2.3), "small-cnc": (1.6, 1.0, 1.75), "lathe": (2.2, 0.9, 1.35), "laser": (1.5, 0.95, 1.1), "router": (3.0, 1.7, 1.15), "mill": (1.0, 1.1, 2.1), "saw": (1.9, 1.3, 0.95), "drill": (0.55, 0.75, 1.9), "rack": (2.4, 0.6, 2.2), "printer": (0.75, 0.7, 1.6), "cart": (0.9, 0.55, 0.95), "tank": (0.7, 0.7, 1.7)}
    w, d, h = sizes[kind]; c = F(u, v); p = hall.kit.panel(name, "parapet", "metalSheet", (*c, z + h / 2), F.angle + turn, 0, (w, h, d), storey, set=set_); m = p.mesh(None, True); b = -h / 2; W, D = w / 2, d / 2
    WHITE, CHAR, BLUE, PANE = "paint#d9dad6@0.25", "paint#33373b@0.2", "paint#274f86@0.2", "paint#2c3a40@0.05"
    if kind in ("cnc", "small-cnc"):
        m.box((-W, -D, b + 0.1), (W, D, b + 0.85), CHAR, "z-"); m.box((-W, -D + 0.1, b + 0.85), (W, D, h / 2 - 0.25), WHITE, "z-"); m.box((-W * 0.4, -D * 0.2, h / 2 - 0.25), (W * 0.35, D, h / 2), CHAR, "z-")
        for a, e in ((-W * 0.88, -W * 0.12), (-W * 0.08, W * 0.5)): m.upright([(a, b + 0.95), (e, b + 0.95), (e, h / 2 - 0.45), (a, h / 2 - 0.45)], -D + 0.085, PANE, -1); m.box((e - 0.09, -D + 0.02, b + 1.05), (e - 0.05, -D + 0.09, b + 1.4), STEEL)
        m.box((W * 0.6, -D - 0.12, b + 1.1), (W * 0.95, -D + 0.1, b + 1.75), CHAR); m.upright([(W * 0.64, b + 1.42), (W * 0.91, b + 1.42), (W * 0.91, b + 1.7), (W * 0.64, b + 1.7)], -D - 0.125, "paint#5d8a6e@0!0.25", -1); m.box((-W * 0.7, -D - 0.25, b + 0.62), (-W * 0.2, -D, b + 0.7), WHITE)
    elif kind == "lathe":
        m.box((-W, -D * 0.7, b), (-W * 0.55, D * 0.7, b + 0.75), CHAR, "z-"); m.box((W * 0.5, -D * 0.7, b), (W, D * 0.7, b + 0.75), CHAR, "z-"); m.box((-W, -D, b + 0.72), (W, D, b + 0.86), "paint#5c6f68@0.25"); m.box((-W, -D * 0.6, b + 0.86), (-W * 0.5, D * 0.7, h / 2), "paint#5c6f68@0.25", "z-"); m.tube((-W * 0.5, 0, b + 1.12), (-W * 0.38, 0, b + 1.12), 0.14, STEEL, 12); m.box((W * 0.55, -0.16, b + 0.86), (W * 0.8, 0.16, b + 1.24), "paint#5c6f68@0.25", "z-"); m.tube((-W * 0.38, 0, b + 1.12), (W * 0.2, 0, b + 1.12), 0.03, STEEL, 8); m.box((-W * 0.1, -D * 0.7, b + 0.86), (W * 0.12, D * 0.4, b + 1.02), STEEL, "z-")
    elif kind == "laser":
        m.box((-W, -D, b + 0.45), (W, D, h / 2 - 0.12), "paint#494d52@0.15"); m.face([(-W + 0.08, -D + 0.08, h / 2 - 0.05), (W - 0.35, -D + 0.08, h / 2 - 0.05), (W - 0.35, D - 0.1, h / 2), (-W + 0.08, D - 0.1, h / 2)], PANE, (0, 0, 1)); m.box((W - 0.33, -D + 0.05, h / 2 - 0.12), (W - 0.04, D - 0.05, h / 2 - 0.04), "paint#b9bcbd@0.1", "z-"); [m.box((x - 0.04, y - 0.04, b), (x + 0.04, y + 0.04, b + 0.45), "paint#b9bcbd@0.1", "z- z+") for x in (-W + 0.1, W - 0.1) for y in (-D + 0.1, D - 0.1)]; m.box((-W + 0.1, -D + 0.1, b + 0.12), (W - 0.1, D - 0.1, b + 0.16), CHAR)
    elif kind == "router":
        m.box((-W, -D, b), (W, D, b + 0.62), WHITE, "z-"); m.box((-W, -D, b + 0.62), (W, D, b + 0.74), BLUE, "z-"); m.box((-0.25, -D - 0.08, b + 0.55), (0.1, D + 0.08, h / 2), CHAR); m.box((-0.45, -0.2, b + 0.8), (-0.2, 0.2, h / 2 + 0.25), STEEL)
    elif kind == "mill":
        m.box((-0.3, -D * 0.2, b), (0.3, D, h / 2 - 0.3), "paint#5d7a6c@0.3", "z-"); m.box((-W, -D, b + 0.92), (W, -D * 0.1, b + 1.02), STEEL); m.box((-0.2, -D * 0.8, b), (0.2, -D * 0.1, b + 0.92), "paint#5d7a6c@0.3", "z-"); m.box((-0.18, -D * 0.95, h / 2 - 0.65), (0.18, D * 0.5, h / 2 - 0.1), "paint#5d7a6c@0.3"); m.tube((0, -D * 0.6, b + 1.12), (0, -D * 0.6, h / 2 - 0.6), 0.05, STEEL, 8)
    elif kind == "saw":
        m.box((-W, -D, h / 2 - 0.06), (W, D, h / 2), "steel#a5a8aa@0.15"); m.box((-0.45, -D + 0.1, b), (0.45, D - 0.1, h / 2 - 0.06), CHAR, "z- z+"); m.box((-0.02, -0.18, h / 2), (0.02, 0.18, h / 2 + 0.1), STEEL); m.box((0.35, -D, h / 2), (0.41, D, h / 2 + 0.07), "paint#a3292b@0.1")
    elif kind == "drill":
        m.box((-W, -D, b), (W, D, b + 0.08), CHAR, "z-"); m.tube((0, D * 0.5, b), (0, D * 0.5, h / 2 - 0.1), 0.06, STEEL, 8, caps=False); m.box((-0.17, -D * 0.6, h / 2 - 0.42), (0.17, D, h / 2), "paint#5d7a6c@0.3"); m.box((-0.24, -D * 0.8, b + 0.95), (0.24, D * 0.3, b + 1.0), STEEL); m.tube((0, -D * 0.3, b + 1.2), (0, -D * 0.3, h / 2 - 0.42), 0.025, STEEL, 6)
    elif kind == "rack":
        for x in (-W + 0.03, W - 0.03): m.box((x - 0.03, -D, b), (x + 0.03, D, h / 2), "paint#c2622a@0.25", "z-")
        for i in range(4):
            zz = b + 0.12 + i * 0.6; m.box((-W, -D, zz), (W, D, zz + 0.05), DARKSTEEL)
            for j in range(5): m.box((-W + 0.12 + j * 0.45, -D + 0.05, zz + 0.05), (-W + 0.45 + j * 0.45, D - 0.08, zz + 0.22 + (i * 3 + j * 5) % 4 * 0.06), ("canvas#8b6b43@0.2", "paint#3d5a7a@0.2", "paint#8a8d8e@0.2", "paint#b08a2e@0.2")[(i + j * 2) % 4], "z-") if (i * 5 + j) % 6 else None
    elif kind == "printer":
        m.box((-W, -D, b), (W, D, b + 0.75), CHAR, "z-"); [m.box((x - 0.025, y - 0.025, b + 0.75), (x + 0.025, y + 0.025, h / 2), CHAR, "z-") for x in (-W + 0.05, W - 0.05) for y in (-D + 0.05, D - 0.05)]; m.box((-W, -D, h / 2 - 0.05), (W, D, h / 2), CHAR); m.box((-W * 0.7, -D * 0.7, b + 0.95), (W * 0.7, D * 0.7, b + 0.98), "paint#c9a13d@0.1"); m.box((-0.12, -0.12, b + 0.98), (0.1, 0.1, b + 1.12), "paint#d65a2a@0.1", "z-"); m.box((-0.05, -0.08, b + 1.2), (0.05, 0.05, b + 1.34), STEEL); m.box((-W, -0.03, b + 1.3), (W, 0.03, b + 1.34), STEEL)
    elif kind == "cart":
        m.box((-W, -D, b + 0.1), (W, D, h / 2 - 0.04), "paint#1f2022@0.2"); m.box((-W, -D, h / 2 - 0.04), (W, D, h / 2), "steel#75787a@0.2"); [m.box((-W + 0.05, -D - 0.015, b + 0.16 + i * 0.17), (W - 0.05, -D, b + 0.3 + i * 0.17), "paint#9d2b28@0.15") for i in range(4)]
    elif kind == "tank":
        for i, (x, y, mat) in enumerate(((-0.17, 0, "paint#7b1f22@0.3"), (0.17, 0.05, "paint#3f5a45@0.3"))): m.lathe([(0.14, 0.05), (0.15, 0.1), (0.15, 1.2), (0.1, 1.32), (0.04, 1.36), (0.04, 1.5)], (x, y, b), mat, 12)
        m.box((-W, -0.2, b + 0.02), (W, 0.25, b + 0.07), DARKSTEEL)
    return p
