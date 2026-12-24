"""What the student halls share: wings measured along their own axes, one lean wall, stair and door for hundreds of them, and the furniture
of rooms that were stripped, packed in a hurry, lived in, or taken by soldiers. A wing's frame has u along the corridor and v from its court
side (0) outward; a room's frame has its window at v = 0, u along the window wall, and the door far off at the corridor."""
from fit import *  # noqa: F401,F403
import kit as _kit  # noqa: E402

_mesh, _put = _kit.Panel.mesh, _kit.Kit.write


def _level(self, origin=None, inside=False, tag=""):
    """With wings at four angles nothing stands square: a mesh asked for at the building's own origin is drawn in building axes, however its panel is turned."""
    m = _mesh(self, origin, inside, tag)
    if origin is not None and tuple(origin) == (0, 0, 0) and self.yaw and not self.tilt: m.square = self.yaw
    return m


def _turned(self):
    for p in self.panels:
        for m in p.meshes.values():
            if not getattr(m, "square", 0): continue
            c, s = math.cos(m.square), math.sin(m.square); m.square = 0
            for pos, nor, _ in m.parts.values():
                for line in (pos, nor): line[:] = [(x * c + y * s, y * c - x * s, z) for x, y, z in line]
    _put(self)


_kit.Panel.mesh, _kit.Kit.write = _level, _turned

WHITE, WARM, FRAMEW, SHADOW = "paint#e4dfd3@0.12", "paint#dcd2be@0.12", "paint#e7e4db@0.15", "paint#23211f@0.1"
MAPLE, BLACKW, NAVY, STEEL2 = "planks#b98d5c@0.1", "paint#1f2022@0.1", "canvas#26314a@0.2", "steel#8b8e90@0.15"
DOORW, CASING, KICK = "planks#8a5f3b@0.1", "paint#6a5a49@0.12", "steel#85888a@0.2"
TIMBER, TIMBER2 = "planks#a8602f@0.12", "planks#8a4b24@0.15"  # the orange-brown wooden blinds
RUGC, RUNNER, PLANK, WET = "carpet#6f655b@0.25", "carpet#5a2f2f@0.25", "planks#9b7d5b@0.15", "tileFloor#cfcabd@0.15"
ROOFW, TILE, HIP = "membrane#d9d4ca@0.35", "clayTile#a8573c@0.35", "slate#4b4541@0.3"
CLOTHS = ("canvas#7b2f35@0.15", "canvas#39566b@0.15", "canvas#5f6d4a@0.15", "canvas#c2a25a@0.15", "canvas#8c8a92@0.15", "canvas#4b3b5c@0.15", "canvas#b8674a@0.15")
SEG = {"0": "adRL", "1": "R", "2": "abged", "3": "agdR", "4": "fgR", "5": "afgcd", "6": "agdcL", "7": "aR", "8": "agdRL", "9": "agdfR"}
BARS = {"R": (1, 0, 1, 1), "L": (0, 0, 0, 1), "a": (0, 1, 1, 1), "b": (1, .5, 1, 1), "c": (1, 0, 1, .5), "d": (0, 0, 1, 0), "e": (0, 0, 0, .5), "f": (0, .5, 0, 1), "g": (0, .5, 1, .5)}


def number(m, F, u, v, z, digits, high=0.06, material="paint#efe9db@0.05"):
    """A room number in the fewest strokes, on a wall at v seen from -v."""
    w, t = high * 0.5, high * 0.075; step = w + high * 0.34; x = u - (step * len(digits) - high * 0.34) / 2; n = F.way(0, -1)
    for c in digits:
        for s in SEG[c]:
            a, b, e, f = BARS[s]; m.face([F(x + p, v, z + q) for p, q in ((a * w - t, b * high - t), (e * w + t, b * high - t), (e * w + t, f * high + t), (a * w - t, f * high + t))], material, n)
        x += step


def sheet(m, F, u0, z0, u1, z1, v, material, out=-1): m.face([F(u0, v, z0), F(u1, v, z0), F(u1, v, z1), F(u0, v, z1)], material, F.way(0, out))
def tile_(m, F, u0, v0, u1, v1, z, material, up=1): m.face([F(u0, v0, z), F(u1, v0, z), F(u1, v1, z), F(u0, v1, z)], material, (0, 0, up))


def lean_wall(h, name, F, u0, u1, z0, z1, k, doors=(), sides=(WHITE, WHITE), base="paint#5a4a3e@0.15", thick=0.12, step=3.4, trim=CASING, supports=None, ends=(False, False), kind="partition", build="drywall", dado=None):
    """A wall along the u axis of F, its -v face first in `sides` (None leaves a face away). `doors`: at, wide, high, leaf ('open', 'shut', None), hinge (-1, 1), swing (-1 to -v, 1), bare (no casing). `dado`: colour and height of a painted band on the -v face, in place of its skirting."""
    out, s, cells = [], u0, []; t = thick / 2
    for q in sorted(doors, key=lambda q: q["at"]):
        lo, hi = max(q["at"] - q["wide"] / 2 - 0.3, s), min(q["at"] + q["wide"] / 2 + 0.3, u1)
        if lo - s > 0.03: cells.append((s, lo, None))
        else: lo = s
        cells.append((lo, hi, q)); s = hi
    if u1 - s > 0.03: cells.append((s, u1, None))
    split = [(a + (b - a) * i / n, a + (b - a) * (i + 1) / n, q) for a, b, q in cells for n in [1 if q else max(1, math.ceil((b - a) / step - 0.08))] for i in range(n)]
    for i, (a, b, q) in enumerate(split):
        mid, zm = (a + b) / 2, (z0 + z1) / 2; d0, d1, top = (q["at"] - q["wide"] / 2, q["at"] + q["wide"] / 2, z0 + q.get("high", 2.1)) if q else (0, 0, 0)
        p = h.kit.panel(f"{name}.{i}", kind, build, (*F(mid, 0), zm), F.angle, 0, (b - a, z1 - z0, thick), k, opening=[round(d0 - mid, 3), round(z0 - zm, 3), round(d1 - mid, 3), round(top - zm, 3)] if q else None, supports=supports); m = p.mesh((0, 0, 0), True); out.append(p)
        for o, mat in ((-1, sides[0]), (1, sides[1])):
            if not mat: continue
            v = t * o
            for x0, x1 in ([(a, d0), (d1, b)] if q else [(a, b)]):
                if x1 - x0 < 0.004: continue
                sheet(m, F, x0, z0, x1, z1 if not q else top, v, mat, o); sheet(m, F, x0, z0, x1, z0 + dado[1], v + 0.006 * o, dado[0], o) if dado and o < 0 else sheet(m, F, x0, z0, x1, z0 + 0.11, v + 0.012 * o, base, o) if base and x1 - x0 > 0.4 else None
            if q: sheet(m, F, a, top, b, z1, v, mat, o)
            if q and not q.get("bare"):
                w = v + 0.025 * o
                for x0, x1 in ((d0 - 0.07, d0), (d1, d1 + 0.07)): sheet(m, F, x0, z0, x1, top, w, trim, o)
                sheet(m, F, d0 - 0.07, top, d1 + 0.07, top + 0.07, w, trim, o)
        if q:
            e = 0 if q.get("bare") else 0.025; lining = trim if not q.get("bare") else (sides[0] or sides[1])
            for x, n in ((d0, 1), (d1, -1)): m.face([F(x, -t - e, z0), F(x, t + e, z0), F(x, t + e, top), F(x, -t - e, top)], lining, F.way(n, 0))
            m.face([F(d0, -t - e, top), F(d1, -t - e, top), F(d1, t + e, top), F(d0, t + e, top)], lining, (0, 0, -1))
            if q.get("leaf"): hang_leaf(m, F, q, d0, d1, z0, top, t)
        for e, x, n in ((ends[0], u0, -1), (ends[1], u1, 1)):
            if e and abs(x - (a if n < 0 else b)) < 1e-6: m.face([F(x, -t, z0), F(x, t, z0), F(x, t, z1), F(x, -t, z1)], sides[0] or sides[1], F.way(n, 0))
    return out


def hang_leaf(m, F, q, d0, d1, z0, top, t, wood=DOORW):
    """A door leaf, or two, standing open against the wall or shut in the frame, with a kick plate, a handle and a window if it is a fire door."""
    wood, two, swing = q.get("wood", wood), q.get("two"), q.get("swing", 1); leaves = [(d0, 1), (d1, -1)] if two else [(d0, 1) if q.get("hinge", -1) < 0 else (d1, -1)]; wide = (d1 - d0) / (2 if two else 1) - 0.03
    for x, s in leaves:
        if q["leaf"] == "open": A = Frame(*F(x + s * 0.035, swing * t), F.angle + swing * math.pi / 2)
        else: A = Frame(*F(x + (0 if s > 0 else -wide), 0), F.angle)
        flip = s * swing if q["leaf"] == "open" else 1
        A_ = A; A_.__class__ = Frame; F_ = A
        F_.box(m, (0.0, -0.022, z0 + 0.01), (wide, 0.022, top - 0.012), wood, "z-" if q["leaf"] == "open" else "x- x+ z- z+")
        far = wide - 0.1 if (q["leaf"] == "open" or s > 0) else 0.1
        for o in (-1, 1):
            if q.get("pane") or o < 0: sheet(m, F_, 0.05, z0 + 0.03, wide - 0.05, z0 + 0.24, 0.0235 * o, KICK, o)
            sheet(m, F_, far - 0.06, z0 + 0.99, far + 0.04, z0 + 1.03, 0.04 * o, KICK, o)
            if q.get("pane"): sheet(m, F_, wide / 2 - 0.09, z0 + 1.15, wide / 2 + 0.09, z0 + 1.85, 0.0235 * o, "paint#7d8c91@0.05", o)


class Wing:
    """A stretch of a hall along one corridor. `C0`, `C1` are the corridor's walls; `levels` the floors, the last one the roof."""
    C0, C1 = 6.35, 8.15

    def __init__(self, h, name, F, levels, look): self.h, self.kit, self.b, self.name, self.F, self.L, self.look, self.edges, self.n = h, h.kit, h.inside, name, F, levels, look, [], 0
    def tag(self, what): self.n += 1; return f"{self.name}.{what}{self.n}"
    def at(self, u, v, angle=0.0): return Frame(*self.F(u, v), self.F.angle + angle)
    def on(self, k, u, v): return self.b.on(*self.F(u, v), self.L[k])
    def over(self, k, u, v): return self.b.above(*self.F(u, v), self.L[k])
    def ceiling(self, k): return self.L[k + 1] - 0.28

    def deck(self, name, u0, v0, u1, v1, k, over=None, under=WHITE, thick=0.28, kind="floor", build="slab", edge=None, supports=None):
        """A floor panel. `over` is a material, or a list of (u0, v0, u1, v1, material)."""
        F, z = self.F, self.L[k]; c = F((u0 + u1) / 2, (v0 + v1) / 2); shown = kind == "roof"
        p = self.kit.panel(f"{self.name}.{name}", kind, build, (*c, z - thick / 2), F.angle, 0, (u1 - u0, v1 - v0, thick), k, supports=supports); m = p.mesh((0, 0, 0), not shown)
        for a, b, d, e, mat in ([(u0, v0, u1, v1, over)] if isinstance(over, str) else over or []): tile_(m, F, a, b, d, e, z, mat)
        if under and k: tile_(p.mesh((0, 0, 0), True), F, u0, v0, u1, v1, z - thick, under, -1)
        if edge: F.box(p.mesh((0, 0, 0), True), (u0, v0, z - thick), (u1, v1, z), edge, "z- z+")
        r = 0.5 * min(u1 - u0, v1 - v0) * (0.98 if abs(math.sin(2 * F.angle)) < 0.05 else 0.7); q = F((u0 + u1) / 2, (v0 + v1) / 2)
        if abs(math.sin(2 * F.angle)) < 0.05: a, b = F(u0, v0), F(u1, v1); box = (min(a[0], b[0]), min(a[1], b[1]), max(a[0], b[0]), max(a[1], b[1]))
        else: box = (q[0] - r, q[1] - r, q[0] + r, q[1] + r)
        self.b.floors.append((*box, z, p)); return p

    # ---- Outer walls.
    def edge(self, name, p, q, bays, ks, style, wall, thick=0.3, foot=None, top=None, inner=WHITE, build="brick"):
        """A straight outer wall from p to q (u, v), outdoors on the left, in `bays` (a number, or the marks between them). `style(k, i)` gives an opening or None, `wall(k)` the stone."""
        f = Facade(self.kit, f"{self.name}.{name}", self.F(*p), self.F(*q)); marks = [f.length * i / bays for i in range(bays + 1)] if isinstance(bays, int) else bays; self.edges.append((f, ks, wall, foot, top)); f.cells = {}; f.last = len(marks) - 2
        for k in ks:
            z0, z1 = self.L[k], self.L[k + 1] if k + 1 < len(self.L) else top
            if k == ks[-1] and top: z1 = top
            for i, (s0, s1) in enumerate(zip(marks, marks[1:])): f.cells[k, i] = self.bay(f, k, i, s0, s1, z0, z1, style(k, i) if style else None, wall(k), thick, foot if k == ks[0] and foot is not None else z0, inner, build)
        return f

    def joints(self, *others, thick=0.3, tone=WHITE):
        """Where two outer walls meet in a corner that points indoors, their inner faces stand apart; this closes the slit between them."""
        faces = [(f, ks) for X in (self, *others) for f, ks, *_ in X.edges]
        for f, ks in faces:
            for g, ls in faces:
                if f is g or math.dist(f.b, g.a) > 0.06 or f.dir[0] * g.dir[1] - f.dir[1] * g.dir[0] < 0.05: continue
                a, c = f.point(f.length, -thick)[:2], g.point(0, -thick)[:2]; d = (f.dir[0] + g.dir[0], f.dir[1] + g.dir[1]); way = (d[1], -d[0], 0)
                for k in ks:
                    if (k, f.last) not in f.cells: continue
                    z0, z1 = self.L[k], self.L[k + 1]; f.cells[k, f.last].mesh((0, 0, 0), True).face([(*a, z0), (*c, z0), (*c, z1), (*a, z1)], tone, way)

    def bay(self, f, k, i, s0, s1, z0, z1, o, mat, t, foot, inner, build):
        arch = sill = hole = None
        if o:
            c, w = o.get("at", (s0 + s1) / 2), o["w"] / 2; c = s0 + c if o.get("rel") else c; sill = z0 + o.get("sill", 0.0); arch = Arch(c, w, sill + o["h"] - (w if o.get("round") else 0), "round" if o.get("round") else "flat", n=o.get("n", 8)); hole = (c - w, sill, c + w, sill + o["h"])
        p = f.panel(f"{f.name}.{k}.{i}", s0, s1, foot, z1, build, t, k, opening=hole); m = f.mesh(p); m.pierced(s0, s1, z0, z1, 0, mat, arch, sill)
        if foot < z0 - 0.02: m.upright([(s0, foot), (s1, foot), (s1, z0), (s0, z0)], 0.03, o.get("plinth", self.look["plinth"]) if o else self.look["plinth"]); m.quad((s0, 0, z0), (s1, 0, z0), (s1, 0.03, z0), (s0, 0.03, z0), self.look["plinth"], (0, 0, 1))
        rz = self.L[-1]; up = z0 < rz - 0.05 < z1 - 0.1  # the top storey's wall goes on as the roof's parapet
        if inner and not (o and not o.get("seen", True)): f.mesh(p, True).pierced(s0, s1, z0, rz if up else z1, -t, inner, arch, sill, -1)
        if up:
            m.upright([(s0, rz), (s1, rz), (s1, z1), (s0, z1)], -t, mat, -1); m.box((s0, -t - 0.05, z1), (s1, 0.06, z1 + 0.09), self.look["stone"], ("" if s0 < 0.01 else "x- ") + ("" if s1 > f.length - 0.01 else "x+"))
        if not o: return p
        deep = o.get("deep", 0.12); m.reveal(arch, sill, -t, 0, o.get("reveal", mat), bottom=o.get("ledge", self.look["stone"]))
        if o.get("lintel"): m.box((c - w - 0.12, 0, sill + o["h"]), (c + w + 0.12, 0.05, sill + o["h"] + 0.24), o["lintel"], "y-")
        if o.get("shelf"): m.box((c - w - 0.1, 0, sill - 0.12), (c + w + 0.1, 0.08, sill), o["shelf"], "y-" if k == 0 else "y- x- x+")
        if o.get("open"): ajar_leaves(m, arch, sill, -deep, o); return p
        kind = "door" if o.get("door") else "window"; q = f.panel(f"{f.name}.{k}.{i}w", hole[0], hole[2], hole[1], hole[3], "metalDoor" if o.get("solid") else "glass", 0.08, k, kind=kind, out=-deep); g = f.mesh(q); fr = o.get("frame", FRAMEW); y = -deep; seen = o.get("seen", True)  # `seen`: from a room that can be entered
        self.hoop(g, arch, sill, y, fr, seen) if o.get("round") else self.surround(g, c, w, sill, sill + o["h"], y, fr, seen=seen)
        inn = arch.outline(sill + 0.06, 0.06); g.upright(inn, y - 0.045, o.get("solid") or o.get("pane", "glass#8f9ca0")); (g.upright(inn, y - 0.047, o.get("solid") or o.get("pane", "glass#8f9ca0"), -1) if seen else None)
        for j in range(1, o.get("cols", 2)): x = c - w + 2 * w * j / o.get("cols", 2); top = arch.spring + (math.sqrt(max(0, w * w - (x - c) ** 2)) if o.get("round") else 0) - 0.06; g.box((x - 0.028, y - 0.075, sill + 0.06), (x + 0.028, y - 0.01, top), fr, "z- z+" + ("" if seen else " y-"))
        for r in o.get("rails", ()): g.box((c - w + 0.06, y - 0.075, sill + r - 0.025), (c + w - 0.06, y - 0.01, sill + r + 0.025), fr, "x- x+" + ("" if seen else " y-"))
        if o.get("door"): g.box((c - 0.3, y - 0.01, sill + 1.0), (c + 0.3, y + 0.05, sill + 1.05), KICK, "y-"); g.upright([(c - w + 0.08, sill + 0.06), (c + w - 0.08, sill + 0.06), (c + w - 0.08, sill + 0.3), (c - w + 0.08, sill + 0.3)], y - 0.005, KICK)
        d = o.get("blind", 0)  # a wooden blind let down over a share of the window
        if d: zt = sill + o["h"] - 0.07; zb = zt - (o["h"] - 0.14) * d; g.upright([(c - w + 0.07, zb), (c + w - 0.07, zb), (c + w - 0.07, zt), (c - w + 0.07, zt)], y - 0.025, TIMBER); g.upright([(c - w + 0.07, zb), (c + w - 0.07, zb), (c + w - 0.07, zb + 0.05), (c - w + 0.07, zb + 0.05)], y - 0.02, TIMBER2)
        return p

    def surround(self, g, c, w, z0, z1, y, fr, b=0.06, seen=True):
        for x0, x1, a0, a1 in ((c - w, c - w + b, z0, z1), (c + w - b, c + w, z0, z1), (c - w + b, c + w - b, z1 - b, z1), (c - w + b, c + w - b, z0, z0 + b)):
            for o in ((1, -1) if seen else (1,)): g.upright([(x0, a0), (x1, a0), (x1, a1), (x0, a1)], y if o > 0 else y - 0.075, fr, o)

    def hoop(self, g, arch, sill, y, fr, seen):
        """The frame of an arched window: its face and the edge that shows, nothing behind the brick."""
        a, i = arch.outline(sill), arch.outline(sill + 0.06, 0.06)
        for p, q, u, v in zip(a, a[1:], i[1:], i):
            g.upright([p, q, u, v], y, fr); g.quad((v[0], y - 0.045, v[1]), (u[0], y - 0.045, u[1]), (u[0], y, u[1]), (v[0], y, v[1]), fr, (arch.c - (u[0] + v[0]) / 2, 0, sill + 1 - (u[1] + v[1]) / 2))
            if seen: g.upright([p, q, u, v], y - 0.07, fr, -1)
        g.upright([(a[0][0], sill), (a[-1][0], sill), (a[-1][0], sill + 0.06), (a[0][0], sill + 0.06)], y, fr)

    def course(self, f, z, high, out, material, ks_panel, i0=0, i1=None):
        """A band of stone along a facade, cut where its panels are cut."""
        for (k, i), p in f.cells.items():
            if k != ks_panel: continue
            c = p.props["size"][0] / 2; s = (p.center[0] - f.a[0]) * f.dir[0] + (p.center[1] - f.a[1]) * f.dir[1]; n = max(j for (q, j) in f.cells if q == k)
            f.mesh(p).box((s - c - (out if i == 0 else 0), 0, z), (s + c + (out if i == n else 0), out, z + high), material, "y-" + (" x-" if i else "") + (" x+" if i < n else ""))

    def far(self, m):
        for f, ks, wall, foot, top in self.edges:
            if f.length < 2: continue
            n = (-f.dir[1], f.dir[0], 0); run = []
            for k in ks:
                z0, z1 = (foot if k == ks[0] and foot is not None else self.L[k]), top if k == ks[-1] and top else self.L[k + 1]
                if run and run[-1][2] == wall(k): run[-1][1] = z1
                else: run.append([z0, z1, wall(k)])
            for z0, z1, mat in run: m.quad(f.point(0, 0, z0), f.point(f.length, 0, z0), f.point(f.length, 0, z1), f.point(0, 0, z1), mat, n)
            if f.length > 8:
                for k in ks: z = self.L[k] + 0.8; m.quad(f.point(0.8, 0.05, z), f.point(f.length - 0.8, 0.05, z), f.point(f.length - 0.8, 0.05, z + 1.5), f.point(0.8, 0.05, z + 1.5), "paint#7d766b@0.2", n)

    # ---- Stairs.
    def flight(self, name, S, w0, w1, z0, z1, u0, u1, k, open_=None, tread="granite#a59f93@0.25", riser="paint#77706a@0.2", supports=None):
        """One flight in frame S from (u0, z0) to (u1, z1), between v = w0 and w1. `open_` is the v side with a string and a rail."""
        a, b = (*S(u0, (w0 + w1) / 2), z0), (*S(u1, (w0 + w1) / 2), z1); rise, run = z1 - z0, math.dist(a[:2], b[:2]); wide = abs(w1 - w0); n = round(rise / 0.175); slope = math.degrees(math.atan2(rise, run))
        if slope > 38.05: raise ValueError(f"{name} climbs at {slope:.1f} degrees")
        d = ((b[0] - a[0]) / run, (b[1] - a[1]) / run); long = math.hypot(run, rise); yaw, tilt, t = math.atan2(-d[1], -d[0]) - math.pi / 2, math.atan2(rise, run), 0.2; mid = tuple((a[i] + b[i]) / 2 for i in range(3)); nrm = (-d[0] * rise / long, -d[1] * rise / long, run / long)
        p = self.kit.panel(name, "stair", "steelDeck", add(mid, mul(nrm, -t / 2)), yaw, tilt, (wide, long, t), k, supports=supports); m = p.mesh(None, True); s_ = (-d[1], d[0]); ax = self.b._axes(p)
        q = lambda s, o, z: p.local((a[0] + d[0] * s + s_[0] * o, a[1] + d[1] * s + s_[1] * o, z)); vec = lambda x, o, z: tuple(sum((d[0] * x + s_[0] * o, d[1] * x + s_[1] * o, z)[i] * e[i] for i in range(3)) for e in ax); w, hh, g = wide / 2, rise / n, run / (n - 1)
        for i in range(n):
            s, z = g * i, z0 + hh * i; m.face([q(s, -w, z), q(s, w, z), q(s, w, z + hh), q(s, -w, z + hh)], riser, vec(-1, 0, 0))
            if i < n - 1: m.face([q(s - 0.02, -w, z + hh), q(s - 0.02, w, z + hh), q(s + g, w, z + hh), q(s + g, -w, z + hh)], tread, vec(0, 0, 1))
        m.face([q(0.1, -w, z0), q(0.1, w, z0), q(run, w, z1 - 0.26), q(run, -w, z1 - 0.26)], riser, vec(rise, 0, -run))
        if open_ is not None:
            flip = 1 if (S.way(0, open_)[0] * s_[0] + S.way(0, open_)[1] * s_[1]) > 0 else -1; o = w * flip
            for i in range(n - 1): s, z = g * i, z0 + hh * (i + 1); m.face([q(s, o, max(z - hh - 0.2, z0)), q(s + g, o, z - 0.2), q(s + g, o, z), q(s, o, z)], riser, vec(0, flip, 0))
            up = vec(0, 0, 1); f0, f1 = q(0.05, o - 0.05 * flip, z0 + hh), q(run - 0.1, o - 0.05 * flip, z1); [m.beam(add(f0, mul(up, e)), add(f1, mul(up, e)), 0.05 if e > 0.8 else 0.025, 0.045 if e > 0.8 else 0.025, "steel#4a4c50@0.2", up=up, caps=False) for e in (0.92, 0.62, 0.34)]
            for x in (0, 0.5, 1): c = tuple(f0[i] + (f1[i] - f0[i]) * x for i in range(3)); m.tube(c, add(c, mul(up, 0.92)), 0.02, "steel#4a4c50@0.2", 4, caps=False)
        return p

    def switch(self, name, u, v, angle, k, far, wide=1.6, run=None, tread="granite#a59f93@0.25", z1=None):
        """Two flights round a half landing, from floor k to the next. (u, v) is the middle of the open edge; it runs off along `angle` as far as `far`."""
        # The posts of a landing stand on the landing below it.
        S, z0 = self.at(u, v, angle), self.L[k]; z1 = z1 or self.L[k + 1]; zm = (z0 + z1) / 2; run = run or (zm - z0) / math.tan(math.radians(34.5)); g = 0.06
        self.flight(f"{self.name}.{name}{k}a", S, -g - wide, -g, z0, zm, 0, run, k, 1, tread); c = S((run + far) / 2, 0); t = 0.2; w = wide + g
        p = self.kit.panel(f"{self.name}.{name}{k}l", "floor", "slab", (*c, zm - t / 2), S.angle, 0, (far - run, 2 * w, t), k + 1, supports=self.posts(f"{name}{k}", S, run, far, w, (self.L[k - 1] + z0) / 2 if f"{self.name}.{name}{k - 1}l" in self.kit.names else z0, zm - t, k)); m = p.mesh((0, 0, 0), True); tile_(m, S, run, -w, far, w, zm, tread); tile_(m, S, run, -w, far, w, zm - t, "paint#77706a@0.2", -1); m.face([S(run, -g, zm - t), S(run, w, zm - t), S(run, w, zm), S(run, -g, zm)], "paint#77706a@0.2", S.way(-1, 0))
        self.b.floors.append((c[0] - 0.7, c[1] - 0.7, c[0] + 0.7, c[1] + 0.7, zm, p)); self.flight(f"{self.name}.{name}{k}b", S, g, g + wide, zm, z1, run, 0, k + 1, -1, tread, supports=p.name)
        return S

    def posts(self, name, S, run, far, w, z0, z1, k):
        made = []
        near_ = max(run, 2.92) if far > 3.4 else run  # clear of the flight under it, which is longer where the lower storey is higher
        for i, (u, v) in enumerate(((near_ + 0.1, -w + 0.1), (near_ + 0.1, w - 0.1), (far - 0.1, -w + 0.1), (far - 0.1, w - 0.1))): p = self.kit.panel(f"{self.name}.{name}p{i}", "column", "steelColumn", (*S(u, v), (z0 + z1) / 2), S.angle, 0, (0.1, z1 - z0, 0.1), k); S.box(p.mesh((0, 0, 0), True), (u - 0.05, v - 0.05, z0), (u + 0.05, v + 0.05, z1), "steel#4a4c50@0.2", "z- z+"); made.append(p.name)
        return ",".join(made)

    def guard(self, k, S, v0, v1, z=None):
        """The rail that closes a stairwell on the top floor."""
        z = self.L[k] if z is None else z; c = S(0.03, (v0 + v1) / 2); p = self.kit.panel(self.tag("guard"), "rail", "railing", (*c, z + 0.52), S.angle + math.pi / 2, 0, (abs(v1 - v0), 1.04, 0.05), k); m = p.mesh((0, 0, 0), True)
        for e in (0.35, 0.68, 1.02): S.box(m, (0.01, v0, z + e - 0.02), (0.05, v1, z + e + 0.02), "steel#4a4c50@0.2")
        for v in (v0 + 0.02, (v0 + v1) / 2, v1 - 0.02): S.box(m, (0.01, v - 0.02, z), (0.05, v + 0.02, z + 1.0), "steel#4a4c50@0.2", "z- z+")

    # ---- The corridor.
    def corridor_bay(self, k, side, u0, u1, door=None, no=None, open_=False, opening=None, extra=()):
        """The corridor's wall over one bay on side -1 (court) or 1. `door` is the u of its door; a shut one is drawn on the wall and never opens."""
        F, z, c = self.F, self.L[k], self.ceiling(k); v = self.C0 if side < 0 else self.C1; X = self.at(0, v, 0 if side > 0 else math.pi); s = 1 if side > 0 else -1; a, b = sorted((s * u0, s * u1)); look = self.look["corridor"]; back = self.look.get("room", WHITE)
        doors = list(extra) + ([dict(at=s * door, wide=0.96, high=2.1, leaf="open", swing=1, hinge=opening or 1)] if open_ else [])
        made = lean_wall(self.h, self.tag("cw"), X, a, b, z, c, k, doors, (look, back if open_ or door is None else None), step=5.2, dado=self.look.get("dado"))
        if door is None: return made
        m = min(made, key=lambda p: math.dist(p.center[:2], X(s * door, 0))).mesh((0, 0, 0), True); x, w, q = s * door, 0.48, -0.06
        if not open_:
            sheet(m, X, x - w - 0.08, z, x + w + 0.08, z + 2.18, q - 0.014, CASING); sheet(m, X, x - w, z + 0.01, x + w, z + 2.1, q - 0.018, DOORW); sheet(m, X, x + w - 0.17, z + 1.0, x + w - 0.06, z + 1.03, q - 0.045, KICK)
        if no: e = x + (w + 0.24) * (1 if (a + b) / 2 > x else -1); (sheet(m, X, e - 0.1, z + 1.42, e + 0.1, z + 1.6, q - 0.012, MAROON) if no != "card" else None); (number(m, X, e, q - 0.014, z + 1.48, no, 0.07) if no != "card" else sheet(m, X, e - 0.08, z + 1.45, e + 0.08, z + 1.57, q - 0.012, "paint#8f7f6a@0.15"))
        return made

    def lamp_row(self, k, u, circuit, on=True, candela=420):
        z = self.ceiling(k); m = self.over(k, u, 7.25); F = self.F; F.box(m, (u - 0.3, 7.1, z - 0.07), (u + 0.3, 7.4, z), "paint#f1ead8@0.05!0.7" if on else "paint#cfcabd@0.15", "z+")
        if on: self.kit.light((*F(u, 7.25), z - 0.25), "#ffe2b8", candela, 7.5, circuit)

    def exit(self, k, u, v=7.25, along=True, sides=(1, -1)):
        """A red sign over the corridor, to be read from both ways."""
        z = self.ceiling(k); F = self.at(u, v, math.pi / 2 if along else 0); m = self.over(k, u, v); F.box(m, (-0.17, -0.02, z - 0.24), (0.17, 0.02, z - 0.03), "paint#e6e1d6@0.1"); F.box(m, (-0.01, -0.01, z - 0.03), (0.01, 0.01, z), IRON, "z- z+")
        for o in sides:
            G = F if o < 0 else Frame(F.x, F.y, F.angle + math.pi)
            for i, c in enumerate("EXIT"): letter(m, G, -0.115 + i * 0.076, -0.0215, z - 0.185, c)

    def fire_doors(self, k, u, shut_=False):
        """Two leaves on hold-open magnets across the corridor, in a bulkhead with a red sign."""
        X = self.at(u, 0, math.pi / 2); lean_wall(self.h, self.tag("fire"), X, self.C0 + 0.06, self.C1 - 0.06, self.L[k], self.ceiling(k), k, [dict(at=7.25, wide=1.5, high=2.12, leaf="shut" if shut_ else "open", two=True, swing=1, pane=True)], (self.look["corridor"],) * 2, step=9); self.exit(k, u - 0.25)


def letter(m, F, u, v, z, c, high=0.095, wide=0.052, material="paint#d8261c@0!1.1"):
    t = 0.011; bars = {"E": ((0, 0, 0, 1), (0, 0, 1, 0), (0, .5, .8, .5), (0, 1, 1, 1)), "I": ((.5, 0, .5, 1),), "T": ((.5, 0, .5, 1), (0, 1, 1, 1))}.get(c); n = F.way(0, -1)
    if c == "X":
        for a, b in ((0, 1), (1, 0)): m.face([F(u + (a - .5) * wide - t, v, z), F(u + (a - .5) * wide + t, v, z), F(u + (b - .5) * wide + t, v, z + high), F(u + (b - .5) * wide - t, v, z + high)], material, n)
        return
    for a, b, d, e in bars: m.face([F(u + (p - .5) * wide + x, v, z + q * high + y) for p, q, x, y in ((a, b, -t, -t), (d, b, t, -t), (d, e, t, t), (a, e, -t, t))], material, n)


def ajar_leaves(m, arch, sill, y, o):
    """Leaves standing open to the outside, with glass or blank."""
    c, w, top, cols, fr = arch.c, arch.half, arch.spring + (arch.half if arch.kind == "round" else 0), o.get("cols", 2), o.get("frame", BRONZE)
    if not cols: return
    wide = min(2 * w / cols - 0.05, 1.05)
    for s in ((-1, 1) if cols > 1 else (-1,)):
        x = c + s * (w - 0.03); z1 = sill + min(o["h"] - 0.05, 2.35); lo, hi = x - 0.022, x + 0.022
        if o.get("solid"): m.box((lo, y, sill + 0.015), (hi, y + wide, z1), o["solid"], "z-")
        else:
            m.box((lo, y, sill + 0.015), (hi, y + wide, sill + 0.28), fr); m.box((lo, y, z1 - 0.1), (hi, y + wide, z1), fr)
            for a in (y, y + wide - 0.08): m.box((lo, a, sill + 0.28), (hi, a + 0.08, z1 - 0.1), fr, "z- z+")
            for n in (1, -1): m.quad((x + 0.002 * n, y + 0.08, sill + 0.28), (x + 0.002 * n, y + wide - 0.08, sill + 0.28), (x + 0.002 * n, y + wide - 0.08, z1 - 0.1), (x + 0.002 * n, y + 0.08, z1 - 0.1), lab.GLASS if isinstance(lab.GLASS, str) and not lab.GLASS.startswith("glass") else "paint#8fa0a6@0.05", (n, 0, 0))
        for n in (1, -1): m.box((min(x + n * 0.022, x + n * 0.07), y + 0.15, sill + 1.0), (max(x + n * 0.022, x + n * 0.07), y + wide - 0.15, sill + 1.04), KICK)


class InPlace(_kit.Mesh):
    """Draws in building axes on a panel that is tilted: a stretch of a curved stair, or a roof."""
    def __init__(self, p, inside=True): self.p, self.m, self.kit, self.parts = p, p.mesh(None, inside), p.kit, {}
    def face(self, points, material, toward=None, normals=None):
        l = self.p.local; o = l((0, 0, 0)); w = lambda n: _kit.sub(l(n), o); self.m.face([l(q) for q in points], material, w(toward) if toward is not None else None, [w(n) for n in normals] if normals else None)


def lattice(m, F, u0, u1, v, z, high=1.05, posts=1.1, tone="paint#7a5a34@0.15"):
    """The bronze rail of the balcony: a hand rail, posts, and crossed bars between them."""
    n = max(1, round((u1 - u0) / posts)); w = (u1 - u0) / n; F.box(m, (u0, v - 0.035, z + high - 0.05), (u1, v + 0.035, z + high), tone, "x- x+"); F.box(m, (u0, v - 0.015, z + 0.1), (u1, v + 0.015, z + 0.13), tone, "x- x+ z-")
    for i in range(n + 1): u = u0 + w * i; F.box(m, (u - 0.02, v - 0.02, z), (u + 0.02, v + 0.02, z + high - 0.05), tone, "z- z+")
    for i in range(n):
        a, c = u0 + w * i + 0.02, u0 + w * (i + 1) - 0.02
        for e, f in ((0.13, high - 0.05), (high - 0.05, 0.13)):
            for o in (1, -1): m.face([F(a, v + 0.006 * o, z + e - 0.014), F(c, v + 0.006 * o, z + f - 0.014), F(c, v + 0.006 * o, z + f + 0.014), F(a, v + 0.006 * o, z + e + 0.014)], tone, F.way(0, o))


def round_stair(X, name, C, r, wide, a0, a1, z0, z1, k, parts=6, tread="granite#b9ae9b@0.15", side="paint#e4dfd3@0.12", tone="paint#7a5a34@0.15"):
    """A stair round the point C (u, v), from angle a0 at the foot to a1 at the head, in degrees; open on both sides, with crossed bars in its rails."""
    A = [math.radians(a0 + (a1 - a0) * i / parts) for i in range(parts + 1)]; F, made = X.F, []; at = lambda a, q, z=None: F(C[0] + q * math.cos(a), C[1] + q * math.sin(a), z); turn = 1 if a1 > a0 else -1
    n = round((z1 - z0) / 0.168); per = n / parts; h_ = (z1 - z0) / n; step = lambda i: math.radians(a0 + (a1 - a0) * i / n)
    for j in range(parts):
        p0, p1 = at(A[j], r), at(A[j + 1], r); za, zb = z0 + (z1 - z0) * j / parts, z0 + (z1 - z0) * (j + 1) / parts; run = math.dist(p0, p1); d = ((p1[0] - p0[0]) / run, (p1[1] - p0[1]) / run); long = math.hypot(run, zb - za); yaw, tilt = math.atan2(-d[1], -d[0]) - math.pi / 2, math.atan2(zb - za, run); t = 0.2
        nrm = (-d[0] * (zb - za) / long, -d[1] * (zb - za) / long, run / long); mid = ((p0[0] + p1[0]) / 2, (p0[1] + p1[1]) / 2, (za + zb) / 2)
        p = X.kit.panel(f"{X.name}.{name}{j}", "stair", "steelDeck", add(mid, mul(nrm, -t / 2)), yaw, tilt, (wide, long * (1.0 if j in (0, parts - 1) else 1.2), t), k, supports=made[-1].name if made else None); made.append(p); m = InPlace(p)
        for i in range(round(per * j), round(per * (j + 1))):
            s0, s1, z = step(i), step(i + 1), z0 + h_ * i; q0, q1 = r - wide / 2, r + wide / 2; back = (math.sin(s0) * turn, -math.cos(s0) * turn); w = F.way(*back)
            m.face([at(s0, q0, z), at(s0, q1, z), at(s0, q1, z + h_), at(s0, q0, z + h_)], side, w); m.face([at(s0, q0, z + h_), at(s0, q1, z + h_), at(s1, q1, z + h_), at(s1, q0, z + h_)], tread, (0, 0, 1)); low = lambda e: max(z0, z0 + h_ * e - 0.28)
            for q, o in ((q0, -1), (q1, 1)): m.face([at(s0, q, low(i)), at(s1, q, low(i + 1)), at(s1, q, z + h_), at(s0, q, z + h_)], side, F.way(o * math.cos(s0), o * math.sin(s0)))
            m.face([at(s0, q0, low(i)), at(s0, q1, low(i)), at(s1, q1, low(i + 1)), at(s1, q0, low(i + 1))], side, (0, 0, -1))
            if i % 2 == 0 and i + 2 <= n:
                s2 = step(i + 2)
                for q in (q0 + 0.05, q1 - 0.05):
                    f0, f1 = at(s0, q, z + h_), at(s2, q, z + 3 * h_); up = lambda f, e: (f[0], f[1], f[2] + e); m.beam(up(f0, 1.0), up(f1, 1.0), 0.06, 0.05, tone, caps=False); m.tube(up(f0, -h_ * 0), up(f0, 1.0), 0.018, tone, 4, caps=False)
                    for e, g in ((0.1, 0.97), (0.97, 0.1)): c = F.way(math.cos(s0), math.sin(s0)); [m.face([up(f0, e - 0.014), up(f1, g - 0.014), up(f1, g + 0.014), up(f0, e + 0.014)], tone, mul(c, o)) for o in (1, -1)]
    return made


def pool_table(m, w, d, t):
    """Slate, green cloth, wooden rails, six pockets and what is left of a game."""
    top = t / 2; m.box((-w / 2, -d / 2, top - 0.22), (w / 2, d / 2, top - 0.05), "planks#5b3a22@0.1", "z+"); m.quad((-w / 2 + 0.1, -d / 2 + 0.1, top - 0.045), (w / 2 - 0.1, -d / 2 + 0.1, top - 0.045), (w / 2 - 0.1, d / 2 - 0.1, top - 0.045), (-w / 2 + 0.1, d / 2 - 0.1, top - 0.045), "canvas#2f6b4a@0.1", (0, 0, 1))
    for x0, y0, x1, y1 in ((-w / 2, -d / 2, w / 2, -d / 2 + 0.12), (-w / 2, d / 2 - 0.12, w / 2, d / 2), (-w / 2, -d / 2 + 0.12, -w / 2 + 0.12, d / 2 - 0.12), (w / 2 - 0.12, -d / 2 + 0.12, w / 2, d / 2 - 0.12)): m.box((x0, y0, top - 0.05), (x1, y1, top), "planks#6d4527@0.1", "z-")
    for x in (-w / 2 + 0.09, 0, w / 2 - 0.09):
        for y in (-d / 2 + 0.08, d / 2 - 0.08): m.face([(x + 0.06 * math.cos(i * math.pi / 4), y + 0.06 * math.sin(i * math.pi / 4), top + 0.002) for i in range(8)], "paint#0e0f10@0", (0, 0, 1))
    for x in (-w / 2 + 0.28, w / 2 - 0.28):
        for y in (-d / 2 + 0.2, d / 2 - 0.2): m.box((x - 0.07, y - 0.07, -t / 2), (x + 0.07, y + 0.07, top - 0.2), "planks#4a2f1c@0.1", "z- z+")
    r = random.Random(7)
    for i in range(6): x, y = r.uniform(-w / 2 + 0.25, w / 2 - 0.25), r.uniform(-d / 2 + 0.22, d / 2 - 0.22); m.lathe([(0.0, 0), (0.029, 0.029), (0, 0.057)], (x, y, top - 0.045), ("paint#e8e2d0@0", "paint#c8342a@0", "paint#d9a92f@0", "paint#23438a@0", "paint#1b1b1d@0", "paint#5a2a6b@0", "paint#1f6b43@0", "paint#c9662a@0")[i], 6)
    m.beam((-0.5, -0.3, top + 0.01), (0.85, 0.35, top + 0.03), 0.022, 0.022, "planks#c9a26a@0.1")


# ---- Rooms.
class Rooms:
    """Fits out student rooms. R is a room's frame, w its width, d its depth to the corridor; s = -1 or 1 is the side its door is on."""
    BAND = 4.4  # where the closet, the bath and the way in begin

    def __init__(self, h, tag): self.h, self.kit, self.b, self.tag, self.n = h, h.kit, h.inside, tag, 0
    def name(self, what): self.n += 1; return f"{self.tag}.{what}{self.n}"

    def shell(self, R, k, z, c, w, d, s, joined, tone=WHITE, shut_=False):
        """The wall between room and band with the way in, the closet and the bath, and the walls behind it."""
        A, t = R.angle, self.BAND; doors = [dict(at=s * (w / 2 - 0.66), wide=1.0, high=2.2, bare=True)] + ([] if shut_ else [dict(at=s * 0.42, wide=1.05, high=2.1, bare=True)]) + [ dict(at=-s * (w / 2 - 0.98), wide=0.92, high=2.1, bare=True)]
        made = lean_wall(self.h, self.name("band"), Frame(*R(0, t), A), -w / 2, w / 2, z, c, k, doors, (tone, WHITE), None, step=9)
        if shut_:  # two sliding doors drawn to
            q = min(made, key=lambda p: math.dist(p.center[:2], R(s * 0.42, t))).mesh((0, 0, 0), True); [sheet(q, R, s * 0.42 + a, z + 0.02, s * 0.42 + e, z + 2.1, t - 0.06 - o, "paint#d3cab6@0.12") for a, e, o in ((-0.6, 0.03, 0.03), (-0.03, 0.6, 0.012))]; sheet(q, R, s * 0.42 - 0.66, z, s * 0.42 + 0.66, z + 2.16, t - 0.065, CASING); return self.b.on(*R(0, d - 0.7), z), None, None, None
        for u in (s * (w / 2 - 1.27), -s * 0.32): lean_wall(self.h, self.name("rib"), Frame(*R(u, 0), A + math.pi / 2), t + 0.06, d, z, c, k, (), (WHITE, WHITE), None, step=9)
        m = self.b.on(*R(0, d - 0.7), z); u0, u1 = sorted((s * (w / 2 - 1.33), -s * 0.26)); v = d - 0.36
        R.box(m, (u0, v - 0.2, z + 1.78), (u1, d, z + 1.8), "planks#c4a578@0.1", "x- x+ y+"); m.beam(R(u0, v - 0.02, z + 1.68), R(u1, v - 0.02, z + 1.68), 0.03, 0.03, STEEL2, caps=False)
        return m, u0, u1, v

    def closet(self, R, m, u0, u1, v, z, seed, full):
        r = random.Random(seed); n = {"live": 6, "pack": 3, "army": 2}.get(full, 1); u = u0 + 0.12
        for i in range(n):
            u += r.uniform(0.09, 0.2)
            if u > u1 - 0.12: break
            c = CLOTHS[r.randrange(7)] if full != "army" else ARMYGREEN; long = r.uniform(0.62, 1.0); m.face([R(u, v - 0.22, z + 1.52), R(u, v + 0.2, z + 1.52), R(u, v + 0.2, z + 1.55 - long), R(u, v - 0.22, z + 1.55 - long)], c, R.way(1, 0)); m.face([R(u - 0.02, v - 0.22, z + 1.52), R(u - 0.02, v + 0.2, z + 1.52), R(u - 0.02, v + 0.2, z + 1.55 - long), R(u - 0.02, v - 0.22, z + 1.55 - long)], c, R.way(-1, 0))
        for i in range(3 if full == "strip" else 1): x = u1 - 0.15 - i * 0.11; m.face([R(x, v - 0.2, z + 1.52), R(x, v + 0.16, z + 1.52), R(x, v - 0.02, z + 1.64)], STEEL2, R.way(-1, 0))
        if full in ("live", "pack"): carton(m, R, (u0 + u1) / 2, v - 0.02, z, 0.42, 0.34, 0.3, 0.1)

    def bath(self, R, m, u0, u1, d, z, seed, two=True, used=False):
        """Along the corridor wall at v = d: a basin, the lavatory, a shower with its curtain, and a second basin when two rooms share it."""
        tile_(m, R, u0, self.BAND + 0.06, u1, d, z + 0.006, WET); white = "paint#e9e7e0@0.08"; long = u1 - u0; r = random.Random(seed); c = (u0 + u1) / 2
        def basin(u):
            R.box(m, (u - 0.25, d - 0.46, z + 0.74), (u + 0.25, d, z + 0.86), white, "y+"); tile_(m, R, u - 0.17, d - 0.38, u + 0.17, d - 0.12, z + 0.862, "paint#b9b8b0@0.1"); R.box(m, (u - 0.02, d - 0.12, z + 0.86), (u + 0.02, d - 0.06, z + 1.0), STEEL2, "z- y+"); sheet(m, R, u - 0.24, z + 1.1, u + 0.24, z + 1.85, d - 0.012, "steel#c7d0d1@0")
            if used: R.box(m, (u + 0.16, d - 0.1, z + 0.86), (u + 0.21, d - 0.05, z + 0.97), CLOTHS[seed % 7].replace("canvas", "paint"), "z-")
        basin(u0 + 0.28); x = u0 + 0.88; R.box(m, (x - 0.12, d - 0.5, z), (x + 0.12, d - 0.18, z + 0.36), white, "z- z+ y+"); rim = [(x + 0.18 * math.cos(i * math.pi / 4), d - 0.42 + 0.24 * math.sin(i * math.pi / 4)) for i in range(8)]; m.face([R(*q, z + 0.42) for q in rim], white, (0, 0, 1)); [m.face([R(*p, z + 0.32), R(*q, z + 0.32), R(*q, z + 0.42), R(*p, z + 0.42)], white, R.way((p[0] + q[0]) / 2 - x, (p[1] + q[1]) / 2 - d + 0.42)) for p, q in list(zip(rim, rim[1:] + rim[:1]))[3:]]; R.box(m, (x - 0.2, d - 0.18, z + 0.4), (x + 0.2, d - 0.01, z + 0.8), white, "y+ z-")
        if long > 3.5:
            a, e = x + 0.42, u1 - 0.62; R.box(m, (a, d - 0.72, z), (e, d - 0.66, z + 0.14), white, "z-"); tile_(m, R, a, d - 0.66, e, d, z + 0.03, "tileFloor#b9b7ac@0.2"); [m.face([R(q, d - 0.72, z), R(q, d, z), R(q, d, z + 2.1), R(q, d - 0.72, z + 2.1)], "paint#dfe3e2@0.1", R.way(o, 0)) for q0, o0 in ((a, 1), (e, -1)) for q, o in ((q0 - 0.02 * o0, -o0), (q0, o0))]; m.beam(R(a, d - 0.69, z + 2.0), R(e, d - 0.69, z + 2.0), 0.025, 0.025, STEEL2, caps=False)
            n = 3; k = a + (e - a) * r.choice((0.35, 0.6, 0.95)); pts = [(a + 0.03 + (k - a) * i / n, d - 0.69 + 0.03 * (-1) ** i) for i in range(n + 1)]; tone = ("canvas#d8d4c8@0.15", "canvas#8fa9ab@0.15", "canvas#c98f6a@0.15")[seed % 3]
            for p, q in zip(pts, pts[1:]): [m.face([R(*p, z + 0.12), R(*q, z + 0.12), R(*q, z + 1.98), R(*p, z + 1.98)], tone, R.way(0, o)) for o in (-1, 1)]
            basin(u1 - 0.28)
        if used: m.face([R(x + 0.3, d - 0.02, z + 0.7), R(x + 0.3 + 0.3, d - 0.02, z + 0.7), R(x + 0.6, d - 0.02, z + 1.4), R(x + 0.3, d - 0.02, z + 1.4)], CLOTHS[(seed + 1) % 7], R.way(0, -1)) if long < 3.5 else None

    def fill(self, R, k, z, w, s, kind, seed, circuit="rooms", wall_v=None):
        """Furnishes the room proper, window at v = 0, w wide and 4.4 deep. `kind`: strip, pack, live or army."""
        b, r = self.b, random.Random(seed * 31 + 7); m = b.on(*R(0, 2.0), z); e = w / 2 - 0.06; wood = BLACKW if seed % 3 == 0 else MAPLE; one = seed % 5 == 4 or w < 4.6 or (kind == "strip" and seed % 3 != 1); t = s if one else 0
        beds = [-1, 1] if not one else [-s]; face_ = lambda o: -o  # which way a wall's front looks along u
        for i, o in enumerate(beds):
            x = o * (e - 0.52); dress = {"strip": ("bare", "slats", "bare", "shifted", "bare")[(seed + i * 2) % 5], "pack": ("bare", "slept")[(seed + i) % 2], "live": "slept" if (seed + i) % 2 else "made", "army": "army"}[kind]
            if kind == "live" and i == 1 and seed % 2: dress = "bare"
            bed(m, R, x, 0.12, z, seed, dress, wood=wood)
            if dress == "slats": G = Frame(*R(o * (e - 0.02), 2.35 if i == 0 else 2.35), R.angle + o * math.pi / 2); R.box(m, (x - 0.45, 2.24, z), (x + 0.45, 2.42, z + 1.93), NAVY, "z-")
            hidden = dress == "slats"; study(m, R, o * (e - 0.02), 3.14 if hidden else 2.92, z, seed + i, {"strip": "bare", "pack": "books" if i else "bare", "live": "made" if dress != "bare" else "bare", "army": "books"}[kind], turn=o * math.pi / 2, wood=wood, chair_=not (kind == "strip" and (seed + i) % 4 == 1))
        if one: dresser(m, R, s * (e - 0.02), 1.4, z, seed, s * math.pi / 2, 1 if kind == "strip" and seed % 2 else None, wood)
        else: dresser(m, R, 0, 0.12, z, seed, 0, (None, 2, None, 0)[seed % 4] if kind != "live" else None, wood)
        blind(m, R, 0, z + 0.8, z + 2.42, min(1.86, w - 1.1), (0.12, 0.3, 0.12, 0.55, 0.12, 1.0, 0.18)[(seed * 3) % 7], seed)
        side = lambda o: Frame(*R(o * e, 0), R.angle + o * math.pi / 2)  # u along the wall toward o * (room's v), -v is out of the room
        put = lambda o, v, zz, sd, **q: art(m, Frame(*R(o * (e - 0.003), v), R.angle + o * math.pi / 2), 0, 0, zz, sd, face_=1, **q)
        c = self.h  # the shorter names below keep lines readable
        if kind == "strip":
            if seed % 2: put(1 if seed % 4 == 1 else -1, 1.3, z + 1.25, seed, askew=0.06 if seed % 3 else -0.12)
            if seed % 3 == 0: fairy_lights(m, Frame(*R(-s * (e - 0.004), 0), R.angle - s * math.pi / 2), -2.3 if -s < 0 else 0.4, -0.4 if -s < 0 else 2.3, 0, z + 2.3, seed, on=seed % 2 == 0)
            if seed % 4 == 2: bin_bag(m, R, 0.5 * s, 3.7, z)
        elif kind == "pack":
            carton(m, R, -0.25, 1.75, z, 0.5, 0.4, 0.38, 0.3, open_=True); carton(m, R, 0.45, 1.6, z, 0.45, 0.45, 0.4, -0.2); carton(m, R, 0.42, 1.62, z + 0.4, 0.4, 0.34, 0.3, 0.15); suitcase(m, R, -0.1, 2.75, z, 0.5, seed); heap(m, R, 0.3, 2.4, z, seed); put(-s, 1.25, z + 1.3, seed + 1, askew=0.2)
        elif kind == "live":
            rug(m, R, 0, 1.75, z, 1.7, 1.9, ("carpet#7a4a3a@0.2", "carpet#4a5b6b@0.2", "carpet#6b6a48@0.2")[seed % 3]); put(-1, 1.2, z + 1.2, seed); put(1, 1.1, z + 1.25, seed + 3, w=0.5, high=0.7); put(1, 1.75, z + 1.35, seed + 1, w=0.36, high=0.5); shoes(m, R, s * (e - 1.5), 3.95, z, seed); cube_fridge(m, R, s * 0.0 - 0.95 * s, 0.1, z) if one else None
            fairy_lights(m, Frame(*R(s * (e - 0.004), 0), R.angle + s * math.pi / 2), 0.3 if s > 0 else -4.0, 4.0 if s > 0 else -0.3, 0, z + 2.32, seed, True); sprig(m, R, 0.25, 0.3, z + 0.78, seed); self.kit.light((*R(0, 1.8), z + 1.9), "#ffcf96", 260, 5.5, circuit)
        elif kind == "army":
            heap(m, R, 0.2, 2.6, z, seed, 0.28); self.kit.light((*R(0, 2.0), z + 1.9), "#ffb765", 220, 5, "occupied")


# ---- Furniture. R is a room's frame, m a mesh in building axes.
def bed(m, R, u, v, z, seed=0, dress="bare", turn=0.0, wood=None):
    """A single bed, its head at v and its foot 2.05 m on. Slats, a mattress and whatever is left on it."""
    r = random.Random(seed); wood = wood or (BLACKW if seed % 3 == 0 else MAPLE); G = Frame(*R(u, v), R.angle + turn); B = G.box; high = (0.95, 0.72)
    for y, top in ((0.0, high[0]), (2.0, high[1])):
        for x in (-0.48, 0.43): B(m, (x, y, z), (x + 0.05, y + 0.05, z + top), wood, "z- " + ("y+ " if y else "y- ") + ("x+" if x < 0 else "x-"))
        B(m, (-0.43, y + 0.01, z + 0.34), (0.43, y + 0.04, z + top - 0.06), wood, "x- x+ z-")
    for x in (-0.47, 0.445): B(m, (x, 0.05, z + 0.34), (x + 0.025, 2.0, z + 0.5), wood, "y- y+ z- " + ("x+" if x < 0 else "x-"))
    if dress in ("slats", "shifted"): [tile_(m, G, -0.44, 0.16 + i * 0.27, 0.44, 0.27 + i * 0.27, z + 0.47, "lumber#c9a878@0.15") for i in range(7)]
    if dress == "slats": return
    s = 0.34 if dress == "shifted" else 0.0; low, top = z + 0.48, z + 0.66; B(m, (-0.45 + s, 0.06 + s * 0.4, low), (0.45 + s, 1.99 + s * 0.4, top), NAVY, "z-"); sheet(m, G, -0.45 + s, low + 0.15, 0.45 + s, low + 0.165, 1.991 + s * 0.4, "canvas#6a7690@0.2", 1)
    if dress == "bare": [tile_(m, G, x - 0.012, y - 0.012, x + 0.012, y + 0.012, top + 0.002, "canvas#6a7690@0.2") for x, y in ((-0.2, 0.6), (0.2, 1.3))]
    elif dress in ("made", "slept", "army"):
        quilt = "canvas#5b5f45@0.3" if dress == "army" else CLOTHS[seed % 7]; e = 1.35 if dress != "slept" else 1.05
        rows = [[(x, y, dz + r.uniform(0, 0.03 if dress == "slept" else 0.008)) for x, dz in ((-0.49, -0.2), (-0.46, 0.015), (0.0, 0.03), (0.46, 0.015), (0.49, -0.2))] for y in (2.0, 2.0 - e * 0.5, 2.0 - e)]; m.grid([[G(x, y, top + dz) for x, y, dz in row] for row in rows], quilt, (0, 0, 1), smooth=True)
        B(m, (-0.32, 0.12, top), (0.32, 0.46, top + 0.1), "canvas#e2ddd0@0.1" if dress != "army" else "canvas#7d7a5c@0.3", "z-"); (tile_(m, G, -0.45, 2.0 - e - 0.16, 0.45, 2.0 - e + 0.02, top + 0.036, "canvas#e2ddd0@0.1") if dress != "army" else None)


def study(m, R, u, v, z, seed=0, dress="bare", turn=0.0, chair_=True, wood=None):
    """A desk 1.07 by 0.61 with its back at v, used from +v, a drawer and a chair."""
    r = random.Random(seed); wood = wood or (BLACKW if seed % 3 == 0 else MAPLE); G = Frame(*R(u, v), R.angle + turn); B = G.box; top = z + 0.76
    B(m, (-0.535, 0.0, top - 0.035), (0.535, 0.61, top), "planks#b98d5c@0.1", "z- y-")
    for x in (-0.52, 0.49): B(m, (x, 0.02, z), (x + 0.03, 0.58, top - 0.035), wood, "z- z+ y-")
    sheet(m, G, -0.49, z + 0.4, 0.49, top - 0.035, 0.05, wood, 1); sheet(m, G, 0.1, top - 0.17, 0.48, top - 0.04, 0.56, wood, 1); sheet(m, G, 0.25, top - 0.115, 0.33, top - 0.1, 0.565, KICK, 1)
    if chair_: a = r.uniform(-0.6, 0.6); side_chair(m, G, r.uniform(-0.25, 0.1), 0.82 + r.uniform(0, 0.3), z, math.pi + a, wood)
    if dress == "bare": return
    if dress in ("made", "slept"):
        B(m, (-0.22, 0.2, top), (0.12, 0.43, top + 0.016), "paint#3a3d42@0.1", "z-"); m.face([G(-0.22, 0.19, top + 0.016), G(0.12, 0.19, top + 0.016), G(0.12, 0.12, top + 0.23), G(-0.22, 0.12, top + 0.23)], "paint#8fb0c8@0!0.5" if seed % 2 else "paint#17191c@0.05", G.way(0, 1)); m.face([G(-0.22, 0.187, top + 0.016), G(0.12, 0.187, top + 0.016), G(0.12, 0.115, top + 0.23), G(-0.22, 0.115, top + 0.23)], "paint#3a3d42@0.1", G.way(0, -1))
        m.tube(G(-0.42, 0.14, top), G(-0.42, 0.14, top + 0.36), 0.012, IRON, 4, caps=False); m.lathe([(0.09, 0.3), (0.05, 0.42), (0.0, 0.42)], G(-0.42, 0.14, top), "paint#f3d9a4@0.05!0.8", 6); m.lathe([(0.035, 0), (0.038, 0.095), (0, 0.08)], G(0.24, 0.24, top), CLOTHS[(seed + 2) % 7].replace("canvas", "paint"), 6)
    for i in range(r.randrange(2, 5)): x, y = r.uniform(0.2, 0.42), r.uniform(0.32, 0.46); B(m, (x - 0.1, y - 0.13, top + i * 0.03), (x + 0.09, y + 0.12, top + (i + 1) * 0.03), CLOTHS[(seed + i * 3) % 7].replace("canvas", "paint"), "z- y-")


def side_chair(m, R, u, v, z, turn=0.0, wood=MAPLE, pad="canvas#3c4149@0.2"):
    """The rocking two-position chair of every hall: two slab sides, a seat and a back. It faces -v."""
    G = Frame(*R(u, v), R.angle + turn); B = G.box; B(m, (-0.21, -0.2, z + 0.42), (0.21, 0.2, z + 0.47), pad, "z-")
    for x in (-0.22, 0.22):  # each side is one cut board: a runner, a front leg and a back that leans
        for o in (-1, 1): [m.face([G(x + 0.011 * o, a, z + e) for a, e in ring], wood, G.way(o, 0)) for ring in (((-0.2, 0), (0.24, 0), (0.2, 0.07), (-0.16, 0.07)), ((-0.17, 0.07), (-0.1, 0.07), (-0.12, 0.44), (-0.18, 0.44)), ((0.12, 0.07), (0.19, 0.07), (0.25, 0.86), (0.2, 0.86)))]
    for o in (-1, 1): m.face([G(-0.21, 0.19 + 0.012 * o, z + 0.55), G(0.21, 0.19 + 0.012 * o, z + 0.55), G(0.21, 0.225 + 0.012 * o, z + 0.84), G(-0.21, 0.225 + 0.012 * o, z + 0.84)], pad, G.way(0, o))


def dresser(m, R, u, v, z, seed=0, turn=0.0, open_=None, wood=None):
    """Three drawers, its back at v."""
    wood = wood or (BLACKW if seed % 3 == 0 else MAPLE); G = Frame(*R(u, v), R.angle + turn); B = G.box; B(m, (-0.4, 0.0, z), (0.4, 0.5, z + 0.78), wood, "z- y- y+"); sheet(m, G, -0.4, z, 0.4, z + 0.78, 0.5, SHADOW, 1)
    for i in range(3):
        e = 0.22 if i == open_ else 0.0; z0 = z + 0.07 + i * 0.235; B(m, (-0.37, 0.5, z0), (0.37, 0.515 + e, z0 + 0.215), "planks#b98d5c@0.1" if wood == MAPLE else "paint#2b2c2f@0.1", "y-" + ("" if e else " x- x+ z- z+")); sheet(m, G, -0.12, z0 + 0.1, 0.12, z0 + 0.125, 0.519 + e, KICK, 1)
        if e: tile_(m, G, -0.34, 0.52, 0.34, 0.5 + e, z0 + 0.216, CLOTHS[seed % 7])


def carton(m, R, u, v, z, w, d, t, turn=0.0, open_=False, tape=True):
    G = Frame(*R(u, v), R.angle + turn); tone = "canvas#a9875c@0.25"; G.box(m, (-w / 2, -d / 2, z), (w / 2, d / 2, z + t), tone, "z-" + (" z+" if open_ else ""))
    if open_: tile_(m, G, -w / 2, -d / 2, w / 2, d / 2, z + t - 0.08, CLOTHS[int(w * 100) % 7]); [m.face([G(x0, y0, z + t), G(x1, y1, z + t), G(x1 + ex, y1 + ey, z + t + 0.03), G(x0 + ex, y0 + ey, z + t + 0.03)][::f], tone, (0, 0, f)) for x0, y0, x1, y1, ex, ey in ((-w / 2, -d / 2, -w / 2, d / 2, -0.17, 0), (w / 2, -d / 2, w / 2, d / 2, 0.17, 0)) for f in (1, -1)]
    elif tape: tile_(m, G, -0.03, -d / 2, 0.03, d / 2, z + t + 0.002, "paint#c9b489@0.1")


def suitcase(m, R, u, v, z, turn=0.0, seed=0):
    G = Frame(*R(u, v), R.angle + turn); c = CLOTHS[seed % 7]; G.box(m, (-0.22, -0.13, z + 0.05), (0.22, 0.13, z + 0.7), c, "z-"); [sheet(m, G, x - 0.012, z + 0.08, x + 0.012, z + 0.68, -0.132, SHADOW) for x in (-0.12, 0.12)]; sheet(m, G, -0.19, z, 0.19, z + 0.05, -0.1, IRON); sheet(m, G, -0.19, z, 0.19, z + 0.05, 0.1, IRON, 1)
    for x in (-0.12, 0.12): [sheet(m, G, x - 0.01, z + 0.7, x + 0.01, z + 1.0, 0.08, KICK, o) for o in (-1, 1)]
    G.box(m, (-0.13, 0.065, z + 1.0), (0.13, 0.095, z + 1.03), IRON, "x- x+")


def blind(m, R, u, z0, z1, w, down=0.45, seed=0):
    """An orange-brown wooden blind inside a window, let down over a share of it: a head, slats, a bottom rail and two tapes."""
    n = max(2, round((z1 - z0) * down / 0.18)); zb = z1 - (z1 - z0) * down; R.box(m, (u - w / 2, 0.03, z1), (u + w / 2, 0.1, z1 + 0.09), TIMBER2); tilt = 0.05
    for i in range(n): z = zb + (z1 - zb) * (i + 0.5) / n; m.face([R(u - w / 2 + 0.02, 0.045, z + tilt), R(u + w / 2 - 0.02, 0.045, z + tilt), R(u + w / 2 - 0.02, 0.085, z - tilt), R(u - w / 2 + 0.02, 0.085, z - tilt)], TIMBER if (i + seed) % 4 else TIMBER2, R.way(0, 1, 0.6))
    R.box(m, (u - w / 2 + 0.02, 0.05, zb - 0.03), (u + w / 2 - 0.02, 0.085, zb), TIMBER2)


def fairy_lights(m, R, u0, u1, v, z, seed=0, on=True, face_=1):
    """A string of small warm lamps hung in swags along a wall."""
    n = max(6, round(abs(u1 - u0) / 0.4)); pts = [(u0 + (u1 - u0) * i / n, z - 0.16 * abs(math.sin(math.pi * i / 4)) - 0.02 * ((i * 7 + seed) % 3)) for i in range(n + 1)]; w = R.way(0, face_)
    for i, ((a, b), (c, d)) in enumerate(zip(pts, pts[1:])): m.face([R(a, v, b), R(c, v, d), R(c, v, d + 0.008), R(a, v, b + 0.008)], "paint#2c3a2c@0.1", w); m.face([R(a - 0.018, v + 0.01 * face_, b - 0.02), R(a, v + 0.01 * face_, b - 0.045), R(a + 0.018, v + 0.01 * face_, b - 0.02), R(a, v + 0.01 * face_, b + 0.008)], "paint#ffdf9e@0!1.5" if on else "paint#d8cba4@0", w)


ART = [("canyon", ("#d98a4a", "#8d3f2c", "#3c2a35")), ("lake", ("#d8d2b0", "#5d8a94", "#23404a")), ("moon", ("#1d2440", "#e8dfb8", "#0f1424")), ("sun", ("#e9b64c", "#c8502f", "#5a2130")), ("pines", ("#c9d6d0", "#4a6a54", "#1f3329")), ("stripes", ("#ece3cf", "#a23a35", "#2b3f5c"))]


def art(m, R, u, v, z, seed=0, w=0.6, high=0.84, face_=1, askew=0.0):
    """A poster with a small picture and no words: hills, a lake, a moon, a sun."""
    name, (a, b, c) = ART[seed % 6]; q = lambda x, y, o=0.0: R(u + x + askew * y, v + (0.004 + o) * face_, z + y - askew * x); n = R.way(0, face_); f = lambda pts, col, o: m.face([q(x * w, y * high, o) for x, y in pts], f"paint{col}@0.08", n)
    f(((-.5, 0), (.5, 0), (.5, 1), (-.5, 1)), a, 0)
    if name in ("canyon", "pines", "lake"): f(((-.5, 0), (.5, 0), (.5, .5), (.1, .36), (-.2, .56), (-.5, .42)), b, .001); f(((-.5, 0), (.5, 0), (.5, .22), (0, .3), (-.5, .14)), c, .002)
    if name in ("moon", "sun", "lake"): k = (0, .62) if name != "lake" else (.2, .76); s = .2 if name != "lake" else .09; m.face([q(k[0] * w + s * w * math.cos(i * math.pi / 5), k[1] * high + s * w * math.sin(i * math.pi / 5), .003) for i in range(10)], f"paint{b if name != 'lake' else '#f2ead0'}@0.08", n); f(((-.5, 0), (.5, 0), (.5, .2), (-.5, .26)), c, .002)
    if name == "stripes": [f(((-.5, y), (.5, y + .12), (.5, y + .22), (-.5, y + .1)), (b, c)[i % 2], .001) for i, y in enumerate((.08, .3, .52, .7))]


def rug(m, R, u, v, z, w=1.7, d=1.2, colour="carpet#7a4a3a@0.2", edge="carpet#c9b48c@0.2", turn=0.0): G = Frame(*R(u, v), R.angle + turn); tile_(m, G, -w / 2, -d / 2, w / 2, d / 2, z + 0.008, edge); tile_(m, G, -w / 2 + 0.09, -d / 2 + 0.09, w / 2 - 0.09, d / 2 - 0.09, z + 0.012, colour)
def cube_fridge(m, R, u, v, z, turn=0.0, open_=False): G = Frame(*R(u, v), R.angle + turn); G.box(m, (-0.24, 0.0, z), (0.24, 0.48, z + 0.82), "paint#2b2d30@0.12", "z- y-"); sheet(m, G, -0.225, z + 0.03, 0.225, z + 0.8, 0.485, "paint#3a3c40@0.1", 1); G.box(m, (0.15, 0.485, z + 0.45), (0.17, 0.51, z + 0.7), KICK, "y-")
def bin_bag(m, R, u, v, z, r=0.27, tone="paint#26282a@0.1"): m.lathe([(r * 0.9, 0), (r, 0.2), (0.05, 0.53)], (*R(u, v), z), tone, 6)
def floor_lamp(m, R, u, v, z, on=True): m.lathe([(0.13, 0), (0.12, 0.025), (0, 0.03)], (*R(u, v), z), IRON, 8); m.tube(R(u, v, z), R(u, v, z + 1.45), 0.012, IRON, 4, caps=False); m.lathe([(0.17, 1.4), (0.11, 1.62)], (*R(u, v), z), "paint#f1ddb0@0.05!0.9" if on else "paint#ddd3bd@0.1", 8)
def shoes(m, R, u, v, z, seed=0): r = random.Random(seed); [Frame(*R(u + i * 0.13, v + r.uniform(-0.05, 0.05)), R.angle + r.uniform(-0.5, 0.5)).box(m, (-0.045, -0.13, z), (0.045, 0.13, z + 0.075), CLOTHS[seed % 7], "z-") for i in range(2)]


def sprig(m, R, u, v, z, seed=0):
    x, y = R(u, v); m.lathe([(0.055, 0), (0.075, 0.11), (0, 0.1)], (x, y, z), "paint#b5603f@0.2", 6)
    for i in range(5): a = i * 1.26 + seed; c, e = math.cos(a), math.sin(a); [m.face([(x, y, z + 0.1), (x + 0.1 * c - 0.03 * e, y + 0.1 * e + 0.03 * c, z + 0.24), (x + 0.17 * c, y + 0.17 * e, z + 0.3), (x + 0.1 * c + 0.03 * e, y + 0.1 * e - 0.03 * c, z + 0.24)][::f], "paint#55703f@0.12") for f in (1, -1)]


def heap(m, R, u, v, z, seed=0, r=0.34):
    """Clothes dropped on the floor."""
    k = random.Random(seed)
    for j in range(3): a = k.uniform(0, 6.28); x, y = u + k.uniform(-0.15, 0.15), v + k.uniform(-0.15, 0.15); ring = [(x + r * k.uniform(0.6, 1.1) * math.cos(a + i * 1.05), y + r * k.uniform(0.6, 1.1) * math.sin(a + i * 1.05)) for i in range(6)]; [m.face([R(x, y, z + 0.1 + j * 0.035), R(*p, z + 0.006 + j * 0.012), R(*q, z + 0.006 + j * 0.012)], CLOTHS[(seed + j) % 7], (0, 0, 1)) for p, q in zip(ring, ring[1:] + ring[:1])]


def clutter(m, R, u, v, z, turn, kind, seed=0):
    """What stands on a dresser whose back is at v, 0.8 wide, its top at z: by who lives here (live, pack, army) or what was forgotten (strip)."""
    G = Frame(*R(u, v), R.angle + turn); B = G.box; r = random.Random(seed * 7 + 3); can = lambda x, y, rad, high, tone, n=6: m.lathe([(rad, 0), (rad, high), (0, high)], G(x, y, z), tone, n)
    if kind == "strip":
        if seed % 4 == 0: can(-0.2, 0.3, 0.04, 0.095, "paint#a8503a@0.1", 8); tile_(m, G, 0.0, 0.18, 0.21, 0.42, z + 0.004, "paint#efece2@0.1")
        elif seed % 4 == 1: B(m, (-0.3, 0.12, z), (0.02, 0.36, z + 0.09), "canvas#a9875c@0.25", "z-"); m.beam(G(0.12, 0.3, z + 0.012), G(0.33, 0.22, z + 0.012), 0.02, 0.02, "steel#8b8e90@0.2")
        elif seed % 4 == 2: tile_(m, G, -0.3, 0.1, 0.05, 0.4, z + 0.004, "planks#cfa873@0.02"); can(0.26, 0.2, 0.03, 0.2, "paint#4f7f9a@0.1")
        else: tile_(m, G, 0.02, 0.2, 0.23, 0.42, z + 0.004, "paint#e3d58a@0.1"); can(-0.25, 0.25, 0.075, 0.03, "paint#d8d4c8@0.2", 8)
    elif kind == "live":
        x = -0.36
        for i in range(4 + seed % 3): w = r.uniform(0.025, 0.05); B(m, (x, 0.06, z), (x + w, 0.24, z + r.uniform(0.19, 0.27)), CLOTHS[(seed + i * 2) % 7].replace("canvas", "paint"), "z- y-"); x += w + 0.002
        B(m, (0.02, 0.1, z), (0.22, 0.17, z + 0.11), "paint#1f2124@0.1", "z- y-"); sheet(m, G, 0.045, z + 0.025, 0.195, z + 0.085, 0.172, "paint#7fd6a0@0!0.8", 1)
        m.quad(G(0.25, 0.14, z + 0.002), G(0.37, 0.14, z + 0.002), G(0.37, 0.08, z + 0.17), G(0.25, 0.08, z + 0.17), "paint#c9a878@0.1", G.way(0, 1)); m.quad(G(0.268, 0.143, z + 0.02), G(0.352, 0.143, z + 0.02), G(0.352, 0.092, z + 0.15), G(0.268, 0.092, z + 0.15), ("paint#7d9bb0@0.1", "paint#c98f6a@0.1")[seed % 2], G.way(0, 1))
        can(-0.12, 0.38, 0.038, 0.09, "paint#d9d6cc@0.1", 8); can(0.31, 0.32, 0.028, 0.15, "paint#c46a4a@0.1")
    elif kind == "pack":
        for i in range(4): B(m, (-0.33, 0.08 + 0.01 * (i % 2), z + i * 0.045), (0.02, 0.38, z + (i + 1) * 0.045 - 0.004), CLOTHS[(seed + i * 3) % 7], "z-")
        m.lathe([(0.055, 0), (0.055, 0.05), (0.036, 0.05), (0.036, 0)], G(0.18, 0.2, z), "paint#b88a4a@0.1", 8); can(0.3, 0.36, 0.035, 0.09, "paint#5b7f8f@0.1", 8)
    else:
        for x in (-0.32, -0.12): B(m, (x, 0.08, z), (x + 0.15, 0.34, z + 0.18), ARMYGREEN, "z-"); m.beam(G(x + 0.075, 0.14, z + 0.2), G(x + 0.075, 0.28, z + 0.2), 0.02, 0.012, IRON)
        can(0.14, 0.22, 0.07, 0.06, "steel#8b8e90@0.3", 8); can(0.31, 0.16, 0.025, 0.16, "paint#efe6c9@0.1!0.25"); tile_(m, G, 0.08, 0.32, 0.36, 0.47, z + 0.004, "paint#d8cfae@0.2")


def hooks(m, W, u, z, kind, seed=0, n=4):
    """A rail of hooks on a wall (W runs along it, +v into the room) with what hangs there."""
    sheet(m, W, u - 0.36, z - 0.05, u + 0.36, z + 0.05, 0.018, "planks#b98d5c@0.1", 1); r = random.Random(seed)
    for i in range(n):
        x = u - 0.27 + i * 0.18; m.beam(W(x, 0.02, z), W(x, 0.07, z + 0.015), 0.018, 0.018, STEEL2)
        if (seed + i) % 3 == 0 or kind == "strip": continue
        cloth = ARMYGREEN if kind == "army" else CLOTHS[(seed + i * 2) % 7]; low, w = r.uniform(0.55, 0.85), r.uniform(0.1, 0.15)
        a, b, c, d = W(x - 0.03, 0.05, z), W(x + 0.03, 0.05, z), W(x + w, 0.13, z - low), W(x - w, 0.13, z - low); m.face([d, c, b, a], cloth, W.way(0, 1)); m.face([d, a, W(x - w, 0.01, z - low)], cloth, W.way(-1, 0)); m.face([c, b, W(x + w, 0.01, z - low)][::-1], cloth, W.way(1, 0))


def ghosts(m, W, u, z, seed=0):
    """Where posters hung for a year the paint is paler; a corner of paper and bits of tape stayed."""
    r = random.Random(seed)
    for i in range(2 + seed % 2):
        w, high = r.choice(((0.42, 0.58), (0.3, 0.42), (0.55, 0.4))); x, y = u - 0.55 + i * 0.6, z + r.uniform(-0.08, 0.1); sheet(m, W, x - w / 2, y, x + w / 2, y + high, 0.003, "paint#f6f2e8@0.02", 1)
        for a, b in ((-1, 0), (1, 0), (-1, 1), (1, 1)):
            if r.random() < 0.6: e, f = x + a * (w / 2 - 0.02), y + b * high; sheet(m, W, e - 0.022, f - 0.012, e + 0.022, f + 0.012, 0.005, "paint#cdbf93@0.1", 1)


def leaving_list(m, R, u, v, z, words=("LEAVING", "BED BARE", "KEY TO DESK")):
    """The notice at the door of every room, read from the room (R's -v side)."""
    sheet(m, R, u - 0.15, z + 1.32, u + 0.15, z + 1.74, v - 0.004, "paint#efece2@0.05"); [small(m, w, R(u, v - 0.007, z + 1.65 - i * 0.075), 0.036 if i else 0.045, "paint#33312c@0.05" if i else "paint#8a2f28@0.05", R.way(1, 0), fit=0.25) for i, w in enumerate(words)]


def chart(m, W, u, z, w=1.5, high=1.0):
    """A soldiers' map pinned to a wall: the river, two roads, marks in red."""
    f = lambda a, b, q=0.006: W(u - w / 2 + a * w, q, z + b * high); sheet(m, W, u - w / 2, z, u + w / 2, z + high, 0.004, "paint#e3dcc0@0.15", 1)
    for pts, wide, tone in ((((0.04, 0.86), (0.3, 0.7), (0.48, 0.42), (0.74, 0.3), (0.96, 0.08)), 0.03, "paint#7fa3b8@0.05"), (((0.05, 0.2), (0.4, 0.3), (0.95, 0.62)), 0.012, "paint#b5764a@0.05"), (((0.55, 0.97), (0.5, 0.5), (0.62, 0.03)), 0.012, "paint#b5764a@0.05")):
        for i, (a, b) in enumerate(zip(pts, pts[1:])): m.beam(f(*a), f(*b), wide, 0.002, tone, caps=False, up=W.way(0, 1))
    for a, b in ((0.3, 0.5), (0.52, 0.66), (0.7, 0.45), (0.82, 0.78)): m.quad(f(a - 0.012, b - 0.018, 0.009), f(a + 0.012, b - 0.018, 0.009), f(a + 0.012, b + 0.018, 0.009), f(a - 0.012, b + 0.018, 0.009), "paint#b3261e@0.05", W.way(0, 1))


def washer(m, w, d, t, dryer=False, end=False):
    """A white front loader, looking to -y. In a row only the last one shows a side."""
    m.box((-w / 2, -d / 2, -t / 2), (w / 2, d / 2, t / 2), "paint#e6e5e0@0.1", "z- y+" + ("" if end else " x- x+")); n = 9; ring = lambda r, y: [(r * math.cos(i * math.tau / n), y, -0.06 + r * math.sin(i * math.tau / n)) for i in range(n)]; f = -d / 2
    for i in range(n): a, b, c, e = ring(0.21, f - 0.03), ring(0.155, f - 0.035), ring(0.23, f), None; j = (i + 1) % n; m.face([a[i], a[j], b[j], b[i]], "steel#a9acae@0.1", (0, -1, 0)); m.face([c[i], c[j], a[j], a[i]], "steel#8d9092@0.1", (0, -1, 0))
    m.face(ring(0.155, f - 0.02), "paint#1b1e22@0.05" if not dryer else "paint#33312e@0.05", (0, -1, 0)); m.upright([(-w / 2 + 0.03, t / 2 - 0.15), (w / 2 - 0.03, t / 2 - 0.15), (w / 2 - 0.03, t / 2 - 0.03), (-w / 2 + 0.03, t / 2 - 0.03)], f - 0.004, "paint#c4c6c6@0.1", -1); m.upright([(0.06, t / 2 - 0.125), (0.2, t / 2 - 0.125), (0.2, t / 2 - 0.055), (0.06, t / 2 - 0.055)], f - 0.006, "paint#20262a@0", -1); m.box((-0.2, f - 0.03, t / 2 - 0.115), (-0.14, f, t / 2 - 0.06), "steel#8d9092@0.1", "y+")


# ---- Rooms that belong to everyone on a floor. A wall frame has its wall at v = 0 and looks into the room along -v, as in fit.py.
def armchair(m, w, d, t, cloth="canvas#5f6d4a@0.15"):
    m.box((-w / 2, -d / 2, -t / 2 + 0.1), (w / 2, d / 2, -t / 2 + 0.42), cloth); m.box((-w / 2 + 0.14, d / 2 - 0.2, -t / 2 + 0.42), (w / 2 - 0.14, d / 2, t / 2), cloth, "z-"); [m.box((x, -d / 2, -t / 2 + 0.42), (x + 0.14, d / 2, -t / 2 + 0.6), cloth, "z-") for x in (-w / 2, w / 2 - 0.14)]


def low_table(m, w, d, t): m.box((-w / 2, -d / 2, t / 2 - 0.05), (w / 2, d / 2, t / 2), "planks#b98d5c@0.1"); [m.box((x - 0.03, -d / 2 + 0.05, -t / 2), (x + 0.03, d / 2 - 0.05, t / 2 - 0.05), BLACKW, "z- z+") for x in (-w / 2 + 0.12, w / 2 - 0.12)]


def tennis(m, w, d, t):
    m.box((-w / 2, -d / 2, t / 2 - 0.03), (w / 2, d / 2, t / 2), "paint#2d5a52@0.12"); e = t / 2 + 0.002
    for x0, y0, x1, y1 in ((-w / 2, -d / 2, w / 2, -d / 2 + 0.03), (-w / 2, d / 2 - 0.03, w / 2, d / 2), (-w / 2, -0.01, w / 2, 0.01), (-w / 2, -d / 2, -w / 2 + 0.03, d / 2), (w / 2 - 0.03, -d / 2, w / 2, d / 2)): m.face([(x0, y0, e), (x1, y0, e), (x1, y1, e), (x0, y1, e)], "paint#e8e4d8@0.05", (0, 0, 1))
    for o in (-1, 1): m.face([(0.005 * o, -d / 2 - 0.12, e), (0.005 * o, d / 2 + 0.12, e), (0.005 * o, d / 2 + 0.12, e + 0.15), (0.005 * o, -d / 2 - 0.12, e + 0.15)], "canvas#3a3f42@0.1", (o, 0, 0))
    for x in (-w / 2 + 0.4, w / 2 - 0.4): m.box((x - 0.03, -d / 2 + 0.2, -t / 2), (x + 0.03, d / 2 - 0.2, t / 2 - 0.03), "steel#4a4c50@0.2", "z- z+")
    for x, y, c in ((0.5, 0.35, "paint#a8322b@0.1"), (-0.8, -0.3, "paint#1f2022@0.1")): m.face([(x + 0.08 * math.cos(i * math.pi / 4), y + 0.08 * math.sin(i * math.pi / 4), e + 0.015) for i in range(8)], c, (0, 0, 1)); m.box((x + 0.07, y - 0.015, e), (x + 0.18, y + 0.015, e + 0.02), "planks#b98d5c@0.1", "z-")


def mattresses(n, seed=0):
    """Navy mattresses taken off their beds and piled up for the break."""
    def draw(m, w, d, t):
        r = random.Random(seed); g = t / n
        for i in range(n): a, e = r.uniform(-0.05, 0.05), r.uniform(-0.04, 0.04); m.box((-w / 2 + a, -d / 2 + e, -t / 2 + i * g + 0.008), (w / 2 + a, d / 2 + e, -t / 2 + (i + 1) * g), NAVY, "z-" + ("" if i == n - 1 or t < 1.7 else " z+"))
    return draw


def telly(m, F, u, z, w=1.25, on=False, low=1.15):
    """A flat screen on the wall."""
    F.box(m, (u - w / 2, -0.06, z + low), (u + w / 2, 0, z + low + w * 0.58), "paint#15161a@0.1", "y+"); sheet(m, F, u - w / 2 + 0.03, z + low + 0.04, u + w / 2 - 0.03, z + low + w * 0.58 - 0.03, -0.062, "paint#6d8ba6@0!0.45" if on else "paint#0c0e12@0.02")


def flyers(m, F, u, z, seed=0, w=1.15, high=0.8, low=1.15, field="paint#a98557@0.3"):
    """A notice board of the floor: the board and what is still pinned to it, in as few faces as it takes."""
    r = random.Random(seed); sheet(m, F, u - w / 2 - 0.03, z + low - 0.03, u + w / 2 + 0.03, z + low + high + 0.03, -0.012, "planks#7a5a3c@0.15"); sheet(m, F, u - w / 2, z + low, u + w / 2, z + low + high, -0.016, field); x = u - w / 2 + 0.05
    while x < u + w / 2 - 0.22:
        a, e = r.uniform(0.16, 0.24), r.uniform(0.2, 0.32); y = z + low + r.uniform(0.05, high - e - 0.05); k = r.uniform(-0.02, 0.02)
        m.face([F(x, -0.02, y + k), F(x + a, -0.02, y - k), F(x + a, -0.02, y + e - k), F(x, -0.02, y + e + k)], ("paint#ece6d6@0.1", "paint#d8b04a@0.12", "paint#a9c4cb@0.1", "paint#d08a70@0.12", "paint#ece6d6@0.1", "paint#9fb58a@0.1")[r.randrange(6)], F.way(0, -1)); sheet(m, F, x + 0.03, y + e - 0.07, x + a - 0.04, y + e - 0.04, -0.022, "paint#4a3a36@0.1"); x += a + r.uniform(0.03, 0.16)


def extinguisher(m, F, u, z): sheet(m, F, u - 0.14, z + 0.95, u + 0.14, z + 1.6, -0.012, "paint#c9c6bd@0.1"); F.box(m, (u - 0.055, -0.12, z + 1.0), (u + 0.055, -0.014, z + 1.42), "paint#a8261f@0.1", "y+"); F.box(m, (u - 0.02, -0.1, z + 1.42), (u + 0.02, -0.05, z + 1.5), IRON, "z-")


class Commons:
    """One floor's shared rooms. `box` is a frame with the window wall at v = 0 and v into the room, w wide and d deep."""
    def __init__(self, h, name, floors, ceilings): self.f = Fit(h, name, floors, ceilings); self.h, self.name = h, name; tag = self.f.tag; self.f.tag = lambda what: f"{name}." + tag(what)  # one Fit for each wing, so its names begin with the wing's
    def side(self, F, w, o): return Frame(*F(o * w / 2, 0), F.angle - o * math.pi / 2)  # on the wall at o * w / 2; u runs o * -v
    def lamp(self, F, u, v, k, candela=420, on=True, circuit=None):
        z = self.f.ceilings[k]; m = self.h.inside.above(*F(u, v), self.f.floors[k]); F.box(m, (u - 0.3, v - 0.3, z - 0.06), (u + 0.3, v + 0.3, z), "paint#f3e6c8@0.05!0.7" if on else "paint#cfcabd@0.15", "z+"); (self.h.kit.light((*F(u, v), z - 0.3), "#ffd9a2", candela, 7.5, circuit or f"{self.name}{k}") if on else None)

    def room(self, F, w, d, k, what, seed=0, lamp=True):
        f = self.f; z = f.floors[k]; on = lambda u, v: f.on(k, *F(u, v)); A, B = self.side(F, w, -1), self.side(F, w, 1); r = random.Random(seed); cloth = CLOTHS[seed % 7]
        if lamp: self.lamp(F, 0, d * 0.5, k, on=lamp != "off")
        # On A a point v into the room has u = v; on B it has u = -v.
        if what == "tv":
            rug(on(0, d * 0.5), F, -0.3, d * 0.5, z, min(2.4, w - 1.6), 1.9, "carpet#4a5b6b@0.2"); telly(on(-w / 2 + 0.3, d / 2), A, d * 0.5, z, on=seed % 5 == 0); f.sofa(B, -d * 0.5, -0.45, k, 1.9, cloth); f.thing("table", F, -0.25, d * 0.5, k, 0.55, 1.0, 0.42, low_table)
            f.thing("arm", F, min(w / 2 - 1.5, 0.4), 0.6, k, 0.8, 0.78, 0.8, lambda m, a, b, t: armchair(m, a, b, t, cloth), turn=math.pi + 0.3) if d > 4.6 else None
        elif what == "study":
            f.thing("table", F, 0, d * 0.48, k, 2.0, 0.95, 0.75, plain_table("planks#b98d5c@0.1", BLACKW))
            for u, v, t in ((-0.5, d * 0.48 - 0.8, math.pi), (0.55, d * 0.48 - 0.85, math.pi + 0.3), (-0.45, d * 0.48 + 0.82, 0.0), (0.7, d * 0.48 + 1.0, 0.5)): side_chair(on(u, v), F, u, v, z, t)
            m = on(-w / 2 + 0.3, d / 2); sheet(m, A, d * 0.5 - 1.0, z + 0.95, d * 0.5 + 1.0, z + 2.05, -0.012, "paint#8c8d8c@0.1"); sheet(m, A, d * 0.5 - 0.96, z + 0.99, d * 0.5 + 0.96, z + 2.01, -0.016, "paint#e9ebe8@0.02"); [m.face([A(d * 0.5 + x, -0.019, z + y), A(d * 0.5 + x + a, -0.019, z + y + 0.03), A(d * 0.5 + x + a, -0.019, z + y + 0.055), A(d * 0.5 + x, -0.019, z + y + 0.025)], c, A.way(0, -1)) for x, y, a, c in ((-0.8, 1.8, 0.7, "paint#2b4a7a@0"), (-0.8, 1.65, 0.45, "paint#2b4a7a@0"), (0.1, 1.5, 0.6, "paint#9a2f2a@0"), (-0.6, 1.3, 0.5, "paint#1f2022@0"))]
        elif what == "cook":
            f.thing("units", A, d * 0.5, -0.33, k, min(2.6, d - 1.2), 0.62, 0.92, pantry(sink=0.3, things=("coffee", "microwave"))); f.thing("fridge", A, d * 0.5 + min(2.6, d - 1.2) / 2 + 0.42, -0.36, k, 0.72, 0.68, 1.75, fridge, build="metalSheet") if d > 4.8 else None
            f.round(*F(w / 2 - 1.35, d * 0.5), k, 0.55, 3); flyers(on(w / 2 - 0.3, d / 2), B, -d * 0.5, z, seed)
        elif what == "mattress":
            n = 5 + seed % 3; f.thing("pile", F, -w / 2 + 0.75, d * 0.5, k, 0.94, 2.0, 0.17 * n, mattresses(n, seed), build="woodFloor"); f.thing("pile", F, w / 2 - 0.75, d * 0.5 - 0.1, k, 0.94, 2.0, 0.17 * 4, mattresses(4, seed + 1)); m = on(0, d * 0.4); [m.beam(F(-0.25 + i * 0.12, 0.12, z), F(-0.25 + i * 0.12, 0.05, z + 1.95), 0.09, 0.025, "lumber#c9a878@0.15") for i in range(4)]; carton(m, F, 0.0, d * 0.62, z, 0.5, 0.4, 0.35, 0.3)
        elif what == "read":
            f.books(A, d * 0.5, k, w=1.5, high=1.95, seed=seed); f.thing("arm", F, w / 2 - 0.65, d * 0.5 - 0.65, k, 0.8, 0.78, 0.8, lambda m, a, b, t: armchair(m, a, b, t, cloth), turn=-math.pi / 2 - 0.25); f.thing("arm", F, w / 2 - 0.7, d * 0.5 + 0.7, k, 0.8, 0.78, 0.8, lambda m, a, b, t: armchair(m, a, b, t, CLOTHS[(seed + 3) % 7]), turn=-math.pi / 2 + 0.2); floor_lamp(on(w / 2 - 0.4, d * 0.5), F, w / 2 - 0.35, d * 0.5, z, seed % 2 == 0); rug(on(0, d / 2), F, 0.2, d * 0.5, z, 1.8, 2.2, "carpet#6b6a48@0.2")
        elif what == "tennis":
            f.thing("tennis", F, 0, d * 0.5, k, 2.74, 1.52, 0.76, tennis); f.bench(F, -w / 2 + 1.1, 0.4, k); telly(on(w / 2 - 0.3, d / 2), B, -d * 0.5, z, 1.4); [side_chair(on(u, v), F, u, v, z, t) for u, v, t in ((w / 2 - 0.6, 0.6, math.pi - 0.4), (w / 2 - 1.3, 0.55, math.pi + 0.2))]
        elif what == "army":  # where soldiers eat and mend their things
            for i, o in enumerate((-1, 1)): cot(self.h, f.tag("cot"), Frame(*F(o * (w / 2 - 0.55), d * 0.5), F.angle + math.pi / 2), 0, 0, z, k, set_=None, seed=seed + i)
            f.thing("crate", F, 0, 0.5, k, 1.2, 0.5, 0.4, lambda m, a, b, t: [m.box((x, -b / 2, -t / 2), (x + 0.57, b / 2, t / 2), c, "z-") for x, c in ((-0.6, CRATE), (0.03, ARMYGREEN))]); f.thing("table", F, 0, d * 0.55, k, 1.2, 0.7, 0.74, plain_table("planks#7a5b38@0.25", CRATE)); m = on(0.2, d * 0.5); [m.lathe([(0.045, 0), (0.045, 0.11), (0, 0.11)], F(-0.3 + i * 0.22, d * 0.55 + 0.1 * (i % 2), z + 0.74), "steel#8b8e90@0.3", 6) for i in range(3)]; heap(m, F, 0.8, d * 0.5 + 0.9, z, seed, 0.28)


# ---- Out of doors.
def post_lamp(s, x, y, z, candela=1500, circuit="walk", tone="paint#2a2b2d@0.2"):
    """A slim dark post with a flat round head, in few faces: there are many of them."""
    p = s.kit.panel(s.name("post"), "column", "steelColumn", (x, y, z + 1.9), 0, 0, (0.16, 4.2, 0.16), 0); m = p.mesh((x, y, z)); m.lathe([(0.2, -0.25), (0.2, 0.12), (0.075, 0.2), (0.05, 3.7)], (0, 0, 0), tone, 8); m.lathe([(0.34, 3.78), (0.36, 3.86), (0, 3.96)], (0, 0, 0), tone, 10); m.lathe([(0.0, 3.74), (0.3, 3.76)][::-1], (0, 0, 0), "paint#fff0cf@0!1.0", 10); m.lathe([(0.05, 3.7), (0.34, 3.78)], (0, 0, 0), tone, 10); s.kit.light((x, y, z + 3.6), "#ffd7a1", candela, 14, circuit)


def red_table(h, name, x, y, z, turn=0.0, seats_=4, tone="paint#a32f26@0.12"):
    """A round table of red metal with its seats on arms, one piece, bolted down."""
    def draw(m, w, d, t):
        b = -t / 2; ring = lambda r, zz, cx=0.0, cy=0.0, n=12: [(cx + r * math.cos(i * math.tau / n), cy + r * math.sin(i * math.tau / n), zz) for i in range(n)]; m.face(ring(0.55, t / 2), tone, (0, 0, 1)); m.lathe([(0.55, t / 2 - 0.05), (0.55, t / 2)], (0, 0, 0), tone, 12); m.face(ring(0.55, t / 2 - 0.05), tone, (0, 0, -1)); m.tube((0, 0, b), (0, 0, t / 2 - 0.05), 0.05, tone, 6, caps=False)
        for i in range(seats_): a = i * math.tau / seats_ + 0.4; c, e = 0.88 * math.cos(a), 0.88 * math.sin(a); m.face(ring(0.18, b + 0.46, c, e, 8), tone, (0, 0, 1)); m.lathe([(0.18, b + 0.42), (0.18, b + 0.46)], (c, e, 0), tone, 8); m.beam((0, 0, b + 0.12), (c, e, b + 0.12), 0.05, 0.05, tone, caps=False); m.beam((c, e, b + 0.1), (c, e, b + 0.43), 0.05, 0.05, tone, caps=False)
    return solid(h, name, Frame(x, y, turn), 0, 0, z, 1.0, 1.0, 0.74, 0, build="metalSheet", draw=draw)


def metal_loop(h, name, x, y, z, tall=3.4, tone="steel#c3c7c9@0.03"):
    """A closed loop of polished tube that crosses itself once, on a round stone."""
    n, r = 30, tall / 2 - 0.12; P_ = [(r * 0.95 * math.cos(i * math.tau / n), 0.62 * math.sin(2 * i * math.tau / n), 0.42 + r + r * math.sin(i * math.tau / n + 0.35 * math.sin(i * math.tau / n))) for i in range(n)]
    p = h.kit.panel(name, "parapet", "metalSheet", (x, y, z + (tall + 0.4) / 2), 0.5, 0, (tall * 0.9, tall + 0.4, 0.5), 0); m = p.mesh(None); o = -(tall + 0.4) / 2; m.lathe([(0.95, o - 0.4), (0.95, o + 0.38), (0.88, o + 0.42), (0, o + 0.42)], (0, 0, 0), "ledgestone#cfc3a8@0.35", 14)
    for i in range(n): a, c = P_[i], P_[(i + 1) % n]; m.tube((a[0], a[1], a[2] + o), (c[0], c[1], c[2] + o), 0.115, tone, 7, caps=False)


def tier(h, name, C, ra, rb, a0, a1, wide, z, n, land, over, face="ledgestone#c9bb9c@0.35", cap="granite#d8ccb0@0.3"):
    """One step of an oval of seats: from the ellipse ra, rb outward by `wide`, its top at z. Returns the rings to cut the ground with."""
    out = []; at = lambda t, o: (C[0] + (ra + o) * math.cos(t), C[1] + (rb + o) * math.sin(t))
    for i in range(n):
        t0, t1 = math.radians(a0 + (a1 - a0) * i / n), math.radians(a0 + (a1 - a0) * (i + 1) / n); q = [at(t0, 0), at(t0, wide), at(t1, wide), at(t1, 0)]; xs, ys = [p[0] for p in q], [p[1] for p in q]; deep = 0.62
        p = h.kit.slab(f"{name}.{i}", min(xs), min(ys), max(xs), max(ys), z, deep, "slab", 0, None, None, outline=q, inside=False); m = p.mesh((0, 0, 0)); e = 0.34; m.face([(*at(t0, e), z), (*at(t0, wide), z), (*at(t1, wide), z), (*at(t1, e), z)], over[i % len(over)], (0, 0, 1)); m.face([(*at(t0, 0), z), (*at(t0, e), z), (*at(t1, e), z), (*at(t1, 0), z)], cap, (0, 0, 1))
        sides = [(q[3], q[0], (C[0] - (q[0][0] + q[3][0]) / 2, C[1] - (q[0][1] + q[3][1]) / 2)), (q[1], q[2], ((q[1][0] + q[2][0]) / 2 - C[0], (q[1][1] + q[2][1]) / 2 - C[1]))] + ([(q[0], q[1], (math.sin(t0), -math.cos(t0)))] if i == 0 else []) + ([(q[2], q[3], (-math.sin(t1), math.cos(t1)))] if i == n - 1 else [])
        for a, c, w in sides: g = [min(land(*v), z - 0.1) - 0.4 for v in (a, c)]; m.quad((*a, g[0]), (*c, g[1]), (*c, z), (*a, z), face, (*w, 0))
        out.append((q, z - 0.35))
    return out


class Grounds:
    """The land round a hall: what is cut out of the hill, level slabs before doors, paved walks that lie on the slope."""
    def __init__(self, h, land, over=("concrete#c6bca9@0.4", "concrete#bcb19c@0.45")): self.h, self.s, self.land, self.over, self.cuts, self.n = h, h.street, land, over, [], 0
    def cut(self, ring, z): self.cuts.append(cut_ring(self.h.kit, ring, z))

    def door(self, tag, F, u, v, wide, deep, z, half=None, always=None):
        """A level slab before a door in the wall at v of a frame, looking out along -v, and the way from its edge to the ground. Returns where that ends."""
        q = [F(u - wide / 2, v - 0.02), F(u + wide / 2, v - 0.02), F(u + wide / 2, v - deep), F(u - wide / 2, v - deep)]; level_slab(self.h, f"pad.{tag}", q, z, self.over[0], self.land); self.cut(q, z - 0.3); a, out, w = F(u, v - deep), F.way(0, -1)[:2], half or wide
        _, l, g = way_down(self.s, self.land, a, out, w, z, always=always); e = (a[0] + out[0] * l, a[1] + out[1] * l); f = Frame(*e, F.angle); self.cut([f(-w / 2, 0), f(w / 2, 0), f(w / 2, l), f(-w / 2, l)], min(g, z) - 0.25); return e

    def path(self, points, wide=2.4, over=None, ends=None):
        """A paved walk that lies on the hill, its joints mitred. `ends` fixes the height of single points."""
        ends = {tuple(k): v for k, v in (ends or {}).items()}; pts = []; land = self.land
        for a, c in zip(points, points[1:]): n = max(1, round(math.dist(a, c) / 3.4)); pts += [(a[0] + (c[0] - a[0]) * i / n, a[1] + (c[1] - a[1]) * i / n) for i in range(n)]
        pts.append(tuple(points[-1])); pts = [tuple(q) for q in pts]; line = []
        for i, q in enumerate(pts):
            a, c = pts[max(0, i - 1)], pts[min(len(pts) - 1, i + 1)]; l = math.dist(a, c); o = (-(c[1] - a[1]) / l * wide / 2, (c[0] - a[0]) / l * wide / 2); line.append((*q, ends.get(q, max(land(*q), land(q[0] + o[0], q[1] + o[1]), land(q[0] - o[0], q[1] - o[1])) + 0.04)))
        self.n += 1; [self.cut(q, z) for q, z in way(self.h, f"path{self.n}", land, line, wide, over or self.over, step=9)]

    def strip(self, a, c, w):
        """The ground of a walk as a ring, for the list of places where no tree may stand."""
        l = math.dist(a, c); o = (-(c[1] - a[1]) / l * w / 2, (c[0] - a[0]) / l * w / 2); return [[a[0] + o[0], a[1] + o[1]], [c[0] + o[0], c[1] + o[1]], [c[0] - o[0], c[1] - o[1]], [a[0] - o[0], a[1] - o[1]]]
