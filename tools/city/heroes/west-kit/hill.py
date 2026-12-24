"""What the buildings on the hill between the student centre and the science buildings share, on top of quad-kit and science-kit:
their colours, floors over odd outlines, and the furniture of teaching rooms, offices, corridors and plant rooms."""
import json
import math
import random
import re
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "science-kit"))
import lab  # noqa: E402
from halls import Hall, tiled, well  # noqa: E402,F401
from halls import switchback as stair  # noqa: E402,F401
from heraldry import hang, sandbags, standard  # noqa: E402,F401
from inside import Looks  # noqa: E402,F401
from kit import NAMES, Arch, Facade, add, area2, mul  # noqa: E402,F401
import kit as _kit  # noqa: E402
from panes import office  # noqa: E402
from lab import Frame, glass_rail, monitor, slab4, strip, whiteboard  # noqa: E402,F401

BUFF, BUFFDARK, REDBROWN = "brickTan#cbb28c@0.4", "brickTan#b0936c@0.45", "brickRed#94604a@0.4"
PRECAST, PALE, STONE = "stucco#d8cdb6@0.4", "stucco#e0d7c4@0.35", "ashlar#cbbd9f@0.45"
BRONZE, IRON, STEELY, GALV = "paint#3d3127@0.15", "paint#2a2c2f@0.2", "steel#8b8e90@0.15", "seamMetal#a9adae@0.3"
PLASTER, TILEWALL, TERRAZZO, VINYL, CARPET = "paint#e2dccd@0.12", "tileFloor#d6cdb8@0.15", "granite#bcb2a0@0.15", "tileFloor#c8c0ae@0.25", "carpet#6b5a50@0.25"
OAK, DARKOAK, LAMINATE, MAROON, CREAM = "planks#a27c50@0.12", "planks#6d4c31@0.12", "paint#b9a88d@0.08", "paint#501214@0.12", "paint#e9e2d0@0.1"
CEIL, CONC, PAVE, BRICKPAVE, SOIL = "ceilingTile#e2dfd7@0.1", "concrete#bfb5a2@0.45", "concrete#c6bca9@0.4", "brickRed#93654f@0.45", "gravelRoof#54432f@0.7"
ARMYGREEN, CRATE, CANVAS = "paint#4a5138@0.35", "lumber#8b734b@0.4", "canvas#6d6a4c@0.45"
RAIL = {"top": "steel#6d6a64@0.15", "bars": "steel#55534e@0.15", "steel": True}
leaf = lambda at, w=1.9, h=2.45, **k: dict(at=at, w=w, h=h, door=True, open="leaf", cols=2, rows=1, frame=BRONZE, pane=lab.GLASS, **k)
shut = lambda at, w=1.0, h=2.25, **k: dict(at=at, w=w, h=h, door=True, cols=1, rows=1, frame=BRONZE, solid=k.pop("solid", "paint#5b5147@0.25"), **k)


_plain = _kit.Kit.write


def _write(self):
    """Every building on this kit: write the model, then tell the window shader what kind of windows these are (panes.py). Then cut the hill out of its rooms."""
    if (self.folder / "ground.json").exists(): save_info(self, cuts=earthworks(self, terrain(self.folder), json.loads((self.folder / "hero.json").read_text()).get("cuts") or []))
    _plain(self); office(self.folder / "model.glb")


_kit.Kit.write = _write


def door(at, state="open", wide=1.05, panels="slim", **k): return {"at": at, "wide": wide, "high": 2.2, "leaf": state, "panels": panels, **k}
def gap(at, wide=2.0, high=2.6): return {"at": at, "wide": wide, "high": high, "leaf": None}


def plate(h, name, parts, z, thick, build, storey, over, under, holes=(), kind="floor", shown=False, ceiling=None, step=4.7, supports=None):
    """A level floor in panels over rectangles (x0, y0, x1, y1) and convex polygons. `over` and `ceiling` may be functions of the middle;
    `ceiling` gives (height, material) of a lower ceiling hung under a panel, or None."""
    kit, b, made = h.kit, h.inside, []
    def one(ring, square):
        xs, ys = [p[0] for p in ring], [p[1] for p in ring]; x0, x1, y0, y1 = min(xs), max(xs), min(ys), max(ys); c = (sum(xs) / len(xs), sum(ys) / len(ys))
        low = ceiling(*c) if ceiling else None
        p = kit.slab(f"{name}.{len(made)}", x0, y0, x1, y1, z, thick, build, storey, over(*c) if callable(over) else over, None if low else under, kind=kind, outline=None if square else ring, inside=not shown, supports=supports)
        b.floors.append((x0, y0, x1, y1, z, p)); made.append(p)
        if low: p.mesh((0, 0, 0), True).face([(x, y, low[0]) for x, y in ring], low[1], (0, 0, -1))
        for hx0, hy0, hx1, hy1 in holes:
            for s, e in zip(ring, ring[1:] + ring[:1]):
                on = (abs(s[0] - e[0]) < 0.01 and min(abs(s[0] - hx0), abs(s[0] - hx1)) < 0.02 and hy0 - 0.02 <= min(s[1], e[1]) and max(s[1], e[1]) <= hy1 + 0.02) or (abs(s[1] - e[1]) < 0.01 and min(abs(s[1] - hy0), abs(s[1] - hy1)) < 0.02 and hx0 - 0.02 <= min(s[0], e[0]) and max(s[0], e[0]) <= hx1 + 0.02)
                if on: p.mesh((0, 0, 0), True).quad((*s, min(z - thick, low[0] if low else 1e9)), (*e, min(z - thick, low[0] if low else 1e9)), (*e, z), (*s, z), "paint#cfc8b9@0.2", ((s[0] + e[0]) / 2 - c[0], (s[1] + e[1]) / 2 - c[1], 0))
    for part in parts:
        if not isinstance(part[0], (int, float)): one(list(part), False); continue
        x0, y0, x1, y1 = part; xs, ys = {x0, x1}, {y0, y1}
        for q in holes:
            if q[0] < x1 and q[2] > x0 and q[1] < y1 and q[3] > y0: xs |= {v for v in (q[0], q[2]) if x0 < v < x1}; ys |= {v for v in (q[1], q[3]) if y0 < v < y1}
        def fine(marks):
            marks = sorted(marks); out = [marks[0]]
            for a, c in zip(marks, marks[1:]): n = max(1, math.ceil((c - a) / step - 0.05)); out += [a + (c - a) * (i + 1) / n for i in range(n)]
            return out
        fx, fy = fine(xs), fine(ys)
        for a, c in zip(fx, fx[1:]):
            for d, e in zip(fy, fy[1:]):
                if not any(q[0] < (a + c) / 2 < q[2] and q[1] < (d + e) / 2 < q[3] for q in holes): one([(a, d), (c, d), (c, e), (a, e)], True)
    return made


def column(h, name, x, y, z0, z1, storey, r=0.2, material=PALE, square=False, build="concrete", set_=None, supports=None, inside=True):
    p = h.kit.panel(name, "column", build, (x, y, (z0 + z1) / 2), 0, 0, (2 * r, z1 - z0, 2 * r), storey, set=set_, supports=supports); m = p.mesh((x, y, z0), inside)
    if square: m.box((-r, -r, 0), (r, r, z1 - z0), material, "z- z+")
    else: m.tube((0, 0, 0), (0, 0, z1 - z0), r, material, 14, caps=False); m.tube((0, 0, 0), (0, 0, 0.12), r + 0.03, STEELY, 14)
    return p


STROKES = {  # letters of a few straight strokes on a field 4 wide and 6 high, for small print: a tenth of the triangles of the real shapes
    "A": "0020 2026 2642 4240|1232", "B": "0006 0636 3645 4544 4433 3303 3342 4241 4130 3000", "C": "4636 3616 1605 0501 0110 1030 3041", "D": "0006 0626 2644 4442 4220 2000", "E": "4000 0006 0646 0333", "F": "0006 0646 0333",
    "G": "4516 1605 0501 0110 1030 3041 4143 4323", "H": "0006 4046 0343", "I": "2026", "J": "4641 4130 3010 1001", "K": "0006 0246 1340", "L": "0600 0040", "M": "0006 0623 2346 4640", "N": "0006 0640 4046", "O": "1001 0105 0516 1636 3645 4541 4130 3010",
    "P": "0006 0636 3645 4544 4433 3303", "Q": "1001 0105 0516 1636 3645 4541 4130 3010 2240", "R": "0006 0636 3645 4544 4433 3303 2340", "S": "4536 3616 1605 0504 0433 3342 4241 4130 3010 1001", "T": "2026 0646", "U": "0601 0110 1030 3041 4146", "V": "0620 2046", "W": "0610 1024 2430 3046",
    "X": "0046 0640", "Y": "0623 4623 2320", "Z": "0646 4600 0040", "0": "1001 0105 0516 1636 3645 4541 4130 3010", "1": "0526 2620", "2": "0516 1636 3645 4544 4400 0040", "3": "0646 4623 2333 3342 4241 4130 3001", "4": "3036 3602 0242", "5": "4606 0603 0333 3342 4241 4130 3000",
    "6": "3602 0201 0110 1030 3041 4142 4233 3303", "7": "0646 4610", "8": "1636 3645 4544 4433 3313 1304 0405 0516 3342 4241 4130 3010 1001 0102 0213", "9": "1044 4445 4536 3616 1605 0504 0413 1343", ".": "2021", ",": "2110", "-": "0343", "/": "0046", "'": "2625", "&": "4005 0516 1625 2502 0211 1120 2042"}
STROKES = {k: [((int(p[0]) / 4, int(p[1]) / 6), (int(p[2]) / 4, int(p[3]) / 6)) for p in v.replace("|", " ").replace("0020 2026 2642 4240", "0026 2640").split()] for k, v in STROKES.items()}


def small(m, words, at, high, material, right, up=(0, 0, 1), fit=9.0, centre=True, bold=0.15, lift=0.002):
    """Small print in strokes. It shrinks to fit, and refuses real names as Mesh.text does."""
    words = words.upper()
    for real, game in NAMES.items():
        if real != game and re.search(rf"\b{re.escape(real)}\b", words): raise ValueError(f"'{words}' shows the real name {real}")
    wide = lambda c: 0.3 if c in " .,'" else 0.12 if c in "I" else 0.56 if c not in "MW" else 0.72; gap_ = 0.2; total = sum(wide(c) + gap_ for c in words) - gap_; high = min(high, 0.92 * fit / total); x = -total / 2 if centre else 0.0
    n = (right[1] * up[2] - right[2] * up[1], right[2] * up[0] - right[0] * up[2], right[0] * up[1] - right[1] * up[0]); put = lambda u, v: add(add(add(at, mul(right, u * high)), mul(up, v * high)), mul(n, lift))
    for c in words:
        w = wide(c); k = (1.0 if c in "I.,'" else w) if c in "I.,'" else w; o = x + (w / 2 - 0.5 if c in "I.,'" else 0)
        for (a, b), (e, f) in STROKES.get(c, []):
            a, e = o + a * k, o + e * k; l = math.hypot(e - a, f - b); p, q = (e - a) / l * bold / 2, (f - b) / l * bold / 2; m.face([put(a - p + q, b - q - p), put(e + p + q, f + q - p), put(e + p - q, f + q + p), put(a - p - q, b - q + p)], material, n)
        x += w + gap_


def poster(m, F, u, v, z, title, lines=(), w=0.62, high=0.9, field="paint#e6dfcc@0.12", ink=MAROON, low=1.15):
    """A framed notice on the wall at v, seen from -v, with words that can be read from two metres."""
    n, r = F.way(0, -1), F.way(1, 0); q = lambda a, e, o: F(u + a, v - o, z + low + e); F.box(m, (u - w / 2, v - 0.03, z + low), (u + w / 2, v, z + low + high), IRON, "y+"); band = 0.26 * high; e = 0.03
    for lo, hi, mat in ((e, high - e - band, field), (high - e - band, high - e, ink)): m.face([q(-w / 2 + e, lo, 0.032), q(w / 2 - e, lo, 0.032), q(w / 2 - e, hi, 0.032), q(-w / 2 + e, hi, 0.032)], mat, n)
    for i, t in enumerate(title): small(m, t, q(0, high - e - band * (i + 0.5) / len(title) - 0.032, 0.033), min(0.085, band / len(title) * 0.6), field, r, fit=w - 0.08)
    for i, t in enumerate(lines): small(m, t, q(0, high - band - 0.16 - i * 0.095, 0.033), 0.048, ink, r, fit=w - 0.1, bold=0.13)


def partitions(h):
    """quad-kit's `partition` without the faces nobody can see. Same walls, same doors, about half the triangles."""
    kit = h.kit
    def P(name, a, b, z0, z1, storey, doors=(), thick=0.16, dado=(True, True), build="drywall", kind="partition", step=3.4, looks=None, plain=False, supports=None):
        L = looks or h.inside.looks; length = math.dist(a, b); d = ((b[0] - a[0]) / length, (b[1] - a[1]) / length); yaw = math.atan2(d[1], d[0]); point = lambda s, o=0.0: (a[0] + d[0] * s - d[1] * o, a[1] + d[1] * s + d[0] * o); cells_, s, made, t = [], 0.0, [], thick / 2
        for q in sorted(doors, key=lambda q: q["at"]):
            lo, hi = max(q["at"] - q["wide"] / 2 - 0.35, s), min(q["at"] + q["wide"] / 2 + 0.35, length)
            if lo - s > 0.02: cells_.append((s, lo, None))
            cells_.append((lo, hi, q)); s = hi
        if length - s > 0.02: cells_.append((s, length, None))
        split = [(lo + (hi - lo) * i / n, lo + (hi - lo) * (i + 1) / n, q) for lo, hi, q in cells_ for n in [1 if q else max(1, math.ceil((hi - lo) / step - 0.05))] for i in range(n)]
        for i, (lo, hi, q) in enumerate(split):
            mid, hh = (lo + hi) / 2, (z0 + z1) / 2; w2 = q["wide"] / 2 if q else 0
            p = kit.panel(f"{name}.{i}", kind, build, (*point(mid), hh), yaw, 0.0, (hi - lo, z1 - z0, thick), storey, opening=[q["at"] - w2 - mid, z0 - hh, q["at"] + w2 - mid, z0 + q["high"] - hh] if q else None, supports=supports); m = p.mesh((a[0], a[1], 0.0), True); made.append(p)
            for k, out in ((0, 1), (1, -1)):
                y = t * out; runs = [(lo, hi)] if not q else [(lo, q["at"] - w2), (q["at"] + w2, hi)]
                if q: m.upright([(q["at"] - w2, z0 + q["high"]), (q["at"] + w2, z0 + q["high"]), (q["at"] + w2, z1), (q["at"] - w2, z1)], y, L.wall, out)
                for u, v in runs:
                    if v - u < 1e-3: continue
                    tiled_ = dado[k] and L.dado; foot = z0 + (L.dado_top if tiled_ else 0); m.upright([(u, foot), (v, foot), (v, z1), (u, z1)], y, L.wall, out); at = lambda s, o, z: (s, y + o * out, z)
                    if tiled_:
                        m.upright([(u, z0 + 0.12), (v, z0 + 0.12), (v, foot), (u, foot)], y + 0.02 * out, L.dado, out); m.upright([(u, foot), (v, foot), (v, foot + 0.05), (u, foot + 0.05)], y + 0.045 * out, L.rail, out); m.quad(at(u, 0, foot + 0.05), at(v, 0, foot + 0.05), at(v, 0.045, foot + 0.05), at(u, 0.045, foot + 0.05), L.rail, (0, 0, 1))
                    m.upright([(u, z0), (v, z0), (v, z0 + 0.12), (u, z0 + 0.12)], y + 0.03 * out, L.base, out); m.quad(at(u, 0, z0 + 0.12), at(v, 0, z0 + 0.12), at(v, 0.03, z0 + 0.12), at(u, 0.03, z0 + 0.12), L.base, (0, 0, 1))
            if q: leafed(kit, p, m, q, z0, t, L, storey, f"{name}.{i}d", point(q["at"]))
            for s_, n_ in ((lo, -1), (hi, 1)):
                if s_ in (0.0, length): m.quad((s_, -t, z0), (s_, t, z0), (s_, t, z1), (s_, -t, z1), L.wall, (n_, 0, 0))
            if plain: m.quad((lo, -t, z1), (hi, -t, z1), (hi, t, z1), (lo, t, z1), L.trim, (0, 0, 1))
        return made
    return P


def leafed(kit, p, m, q, z0, t, L, storey, name, centre):
    """The lining, the casing and the leaf of an inner door: open against its stop, or a door panel when shut."""
    s0, s1, top, w = q["at"] - q["wide"] / 2, q["at"] + q["wide"] / 2, z0 + q["high"], 0.09; trim = L.trim
    for s, n in ((s0, 1), (s1, -1)): m.quad((s, -t, z0), (s, t, z0), (s, t, top), (s, -t, top), trim, (n, 0, 0))
    m.quad((s0, -t, top), (s1, -t, top), (s1, t, top), (s0, t, top), trim, (0, 0, -1))
    for out in (1, -1):
        y = (t + 0.03) * out; m.upright([(s0 - w, z0), (s0, z0), (s0, top), (s0 - w, top)], y, trim, out); m.upright([(s1, z0), (s1 + w, z0), (s1 + w, top), (s1, top)], y, trim, out); m.upright([(s0 - w, top), (s1 + w, top), (s1 + w, top + w), (s0 - w, top + w)], y, trim, out)
        for s, n in ((s0 - w, -1), (s1 + w, 1)): m.quad((s, t * out, z0), (s, y, z0), (s, y, top + w), (s, t * out, top + w), trim, (n, 0, 0))
    state = q.get("leaf")
    if not state: return
    wood, style = q.get("door", L.door), q.get("panels", "slim"); wide, high = q["wide"] - 0.04, q["high"]
    def face(g, at, n, a0, a1):  # one side of the leaf: wood, a pane or six fields, a steel handle
        quad = lambda x0, v0, x1, v1, mat, o=0.0: g.face([at(x0, v0, o), at(x1, v0, o), at(x1, v1, o), at(x0, v1, o)], mat, n)
        quad(0, 0, wide, high - 0.02, wood)
        if style == "slim": quad(wide - 0.28, 0.95, wide - 0.13, 1.85, "paint#7d8c91@0.05", 0.002)
        elif style == "half": quad(0.14, 1.0, wide - 0.14, high - 0.2, "paint#7d8c91@0.05", 0.002)
        else: [quad(x0, v0, x1, v1, "planks#5c3f28@0.12", 0.002) for x0, x1 in ((0.13, wide / 2 - 0.05), (wide / 2 + 0.05, wide - 0.13)) for v0, v1 in ((0.2, 0.8), (1.12, high - 0.18))]
        quad(0.05, 0.02, wide - 0.05, 0.2, STEELY, 0.003); quad(wide - 0.13, 0.98, wide - 0.05, 1.12, STEELY, 0.004); quad(wide - 0.19, 1.04, wide - 0.07, 1.065, IRON, 0.04)
    if state == "open":
        side, s = q.get("swing", 1), s0 + 0.03; y0 = t * side
        for o in (1, -1): face(m, lambda a, v, e, o=o: (s + (0.022 + e) * o, y0 + a * side, z0 + 0.01 + v), (o, 0, 0), 0, 1)
        m.quad((s - 0.022, y0 + wide * side, z0 + 0.01), (s + 0.022, y0 + wide * side, z0 + 0.01), (s + 0.022, y0 + wide * side, top - 0.01), (s - 0.022, y0 + wide * side, top - 0.01), wood, (0, side, 0))
    else:
        g = kit.panel(name, "door", q.get("build", "woodDoor"), (*centre, z0 + high / 2), p.yaw, 0.0, (q["wide"], high, 0.05), storey).mesh(None, True)
        for o in (1, -1): face(g, lambda a, v, e, o=o: (-wide / 2 + a, (0.024 + e) * o, -high / 2 + 0.01 + v), (0, o, 0), 0, 1)


def table(m, F, u, v, z, w=1.5, d=0.55, high=0.74, top=LAMINATE):
    F.box(m, (u - w / 2, v - d / 2, z + high - 0.035), (u + w / 2, v + d / 2, z + high), top, "z-")
    for s in (-1, 1):
        x = u + s * (w / 2 - 0.14); [m.face([F(x + 0.035 * o, v - d / 2 + 0.03, z), F(x + 0.035 * o, v + d / 2 - 0.03, z), F(x, v + d / 2 - 0.03, z + 0.05), F(x, v - d / 2 + 0.03, z + 0.05)], lab.GREY, F.way(o, 0, 0.7)) for o in (1, -1)]
        for o in (1, -1): m.face([F(x + 0.012 * o, v - 0.05, z + 0.04), F(x + 0.012 * o, v + 0.05, z + 0.04), F(x + 0.012 * o, v + 0.05, z + high - 0.03), F(x + 0.012 * o, v - 0.05, z + high - 0.03)], lab.GREY, F.way(o, 0))


# Furniture on the floor of a room. `F` is a Frame whose -v is the way people look; `m` the mesh it goes into.

def solid(h, name, F, u, v, z, w, d, high, storey, build="woodDoor", set_=None, kind="parapet", draw=None, turn=0.0, supports=None):
    """A piece people and bullets stop at. `draw(mesh, w, d, h)` works round its middle, x along it, -y toward the user."""
    c = F(u, v); p = h.kit.panel(name, kind, build, (*c, z + high / 2), F.angle + turn, 0, (w, high, d), storey, set=set_, supports=supports)
    if draw: draw(p.mesh(None, True), w, d, high)
    return p


def lockers(h, name, F, u0, u1, v, z, storey, colour="paint#6b2a2c@0.2", high=1.85, open_=(), seed=1):
    """A bank of half-height lockers with vents, handles and numbers. It stands with its back at v and looks to -v."""
    w = u1 - u0; n = max(1, round(w / 0.38)); r = random.Random(seed)
    def draw(m, w, d, t):
        b = -t / 2; f = -d / 2; m.box((-w / 2, f + 0.02, b), (w / 2, d / 2, t / 2), colour, "z- y+"); m.box((-w / 2 - 0.01, f, b), (w / 2 + 0.01, f + 0.03, b + 0.1), IRON, "z- y+")
        for i in range(n):
            a, c = -w / 2 + w * i / n + 0.008, -w / 2 + w * (i + 1) / n - 0.008
            for k in range(2):
                lo, hi = b + 0.12 + k * (t - 0.14) / 2, b + 0.10 + (k + 1) * (t - 0.14) / 2; wide = (i, k) in open_
                if wide:
                    m.upright([(a, lo), (c, lo), (c, hi), (a, hi)], f + 0.012, "paint#1c1512@0.2", -1); m.box((a - 0.01, f - (c - a), lo), (a + 0.01, f + 0.01, hi), colour); continue
                m.upright([(a, lo), (c, lo), (c, hi), (a, hi)], f, colour, -1)
                m.upright([(a + 0.07, hi - 0.13), (c - 0.07, hi - 0.13), (c - 0.07, hi - 0.1), (a + 0.07, hi - 0.1)], f - 0.002, "paint#26110f@0.1", -1)
                m.box((c - 0.075, f - 0.018, (lo + hi) / 2 - 0.06), (c - 0.045, f, (lo + hi) / 2 + 0.06), STEELY, "y+ z- z+ x-")
                if r.random() < 0.18: m.tube((c - 0.06, f - 0.02, (lo + hi) / 2 - 0.09), (c - 0.06, f - 0.045, (lo + hi) / 2 - 0.09), 0.024, ("steel#2b2d30@0.1", "paint#234a7a@0.1", "steel#9a9c9e@0.1")[r.randrange(3)], 6)
        for i in range(n + 1): x = -w / 2 + w * i / n; m.upright([(x - 0.008, b + 0.1), (x + 0.008, b + 0.1), (x + 0.008, t / 2), (x - 0.008, t / 2)], f + 0.01, "paint#26110f@0.1", -1)
    return solid(h, name, F, (u0 + u1) / 2, v - 0.21, z, w, 0.42, high, storey, "metalSheet", draw=draw)


def vending(h, name, F, u, v, z, storey, kind="snack", on=True, set_=None):
    """A machine against the wall behind v: `snack` with spirals behind glass, `drink` with a lit front."""
    def draw(m, w, d, t):
        b, f = -t / 2, -d / 2; body = "paint#23272c@0.15" if kind == "snack" else "paint#7c1f1d@0.15"; m.box((-w / 2, f + 0.02, b), (w / 2, d / 2, t / 2), body, "z-"); glow = "!0.45" if on else ""
        if kind == "snack":
            m.upright([(-w / 2 + 0.05, b + 0.55), (w / 2 - 0.27, b + 0.55), (w / 2 - 0.27, t / 2 - 0.1), (-w / 2 + 0.05, t / 2 - 0.1)], f + 0.018, "paint#0d1013@0.05", -1)
            for i in range(5):
                zz = b + 0.62 + i * 0.22; m.box((-w / 2 + 0.06, f + 0.008, zz - 0.02), (w / 2 - 0.28, f + 0.018, zz), STEELY)
                for j in range(6): c = ("paint#c2432b@0.1", "paint#d7a02e@0.1", "paint#3a6b46@0.1", "paint#2f5b8c@0.1", "paint#e4dcc8@0.1", "paint#7a4a2a@0.1")[(i * 5 + j * 7) % 6]; m.box((-w / 2 + 0.08 + j * 0.092, f + 0.004, zz), (-w / 2 + 0.15 + j * 0.092, f + 0.018, zz + 0.13 + (i + j) % 3 * 0.015), c, "z- y+") if (i * 3 + j) % 7 else None
        else:
            m.upright([(-w / 2 + 0.05, b + 0.5), (w / 2 - 0.25, b + 0.5), (w / 2 - 0.25, t / 2 - 0.08), (-w / 2 + 0.05, t / 2 - 0.08)], f + 0.015, f"paint#b8352a@0.05{glow}", -1); m.upright([(-w / 2 + 0.1, b + 1.05), (w / 2 - 0.3, b + 1.15), (w / 2 - 0.3, b + 1.3), (-w / 2 + 0.1, b + 1.2)], f + 0.012, f"paint#efe7d6@0.05{glow}", -1)
        m.box((w / 2 - 0.22, f, b + 0.75), (w / 2 - 0.04, f + 0.02, b + 1.55), "paint#15171a@0.1", "y+"); m.upright([(w / 2 - 0.2, b + 1.38), (w / 2 - 0.06, b + 1.38), (w / 2 - 0.06, b + 1.48), (w / 2 - 0.2, b + 1.48)], f - 0.002, f"paint#6fae9a@0.05{glow}", -1); m.box((w / 2 - 0.19, f - 0.012, b + 0.95), (w / 2 - 0.07, f, b + 1.02), STEELY)
        m.upright([(-w / 2 + 0.15, b + 0.16), (w / 2 - 0.3, b + 0.16), (w / 2 - 0.3, b + 0.4), (-w / 2 + 0.15, b + 0.4)], f + 0.012, "paint#0b0c0d@0.1", -1)
    return solid(h, name, F, u, v - 0.4, z, 0.95, 0.78, 1.85, storey, "metalSheet", draw=draw, set_=set_)


def lift(h, F, u, v, z, floor_no, going=True):
    """Lift doors in the wall at v, seen from -v, with their steel frame, indicator and call button."""
    m = h.inside.on(*F(u, v - 0.5), z); f = v - 0.085
    F.box(m, (u - 0.72, f - 0.05, z), (u - 0.56, f, z + 2.3), STEELY, "y+ z-"); F.box(m, (u + 0.56, f - 0.05, z), (u + 0.72, f, z + 2.3), STEELY, "y+ z-"); F.box(m, (u - 0.72, f - 0.05, z + 2.14), (u + 0.72, f, z + 2.3), STEELY, "y+")
    for a, c in ((-0.555, -0.006), (0.006, 0.555)): m.face([F(u + a, f - 0.012, z + 0.01), F(u + c, f - 0.012, z + 0.01), F(u + c, f - 0.012, z + 2.14), F(u + a, f - 0.012, z + 2.14)], "steel#a7a9aa@0.1", F.way(0, -1))
    F.box(m, (u - 0.17, f - 0.02, z + 2.4), (u + 0.17, f, z + 2.54), IRON, "y+"); r = F.way(1, 0); m.text(str(floor_no), F(u, f - 0.021, z + 2.43), 0.085, "paint#e08a2c@0!0.6" if going else "paint#3a2616@0", 0.002, right=r, fit=0.3)
    F.box(m, (u + 0.86, f - 0.015, z + 1.0), (u + 0.98, f, z + 1.24), STEELY, "y+")
    for k in (0, 1): F.box(m, (u + 0.895, f - 0.022, z + 1.05 + k * 0.08), (u + 0.945, f - 0.014, z + 1.1 + k * 0.08), "paint#e8dfc6@0!0.3" if going else "paint#8d8779@0.1", "y+")


def desk(h, name, F, u, v, z, storey, w=1.55, d=0.75, top=OAK, body="paint#8d8779@0.1", screen=True, on=False, papers=3, seed=1, set_=None, chair=True):
    """An office desk: drawers one side, a screen, a keyboard, papers, a mug, and the chair pushed back a little. The user sits at -v."""
    r = random.Random(seed); G = Frame(*F(u, v), F.angle)
    def draw(m, w, d, t):
        b = -t / 2; m.box((-w / 2, -d / 2, t / 2 - 0.04), (w / 2, d / 2, t / 2), top); m.box((w / 2 - 0.45, -d / 2 + 0.05, b + 0.03), (w / 2 - 0.04, d / 2 - 0.03, t / 2 - 0.04), body, "z+ z-"); m.box((-w / 2 + 0.03, -d / 2 + 0.05, b), (-w / 2 + 0.07, d / 2 - 0.03, t / 2 - 0.04), body, "z+ z-"); m.box((-w / 2 + 0.07, d / 2 - 0.07, b + 0.2), (w / 2 - 0.45, d / 2 - 0.05, t / 2 - 0.04), body, "x- x+ z+")
        for i in range(3): m.box((w / 2 - 0.32, -d / 2 + 0.035, b + 0.14 + i * 0.2), (w / 2 - 0.17, -d / 2 + 0.05, b + 0.165 + i * 0.2), STEELY, "y+ x- x+ z-")
        if screen:
            q = -0.12; m.box((q - 0.27, 0.12, t / 2 + 0.13), (q + 0.27, 0.15, t / 2 + 0.46), "paint#17181a@0.1"); m.box((q - 0.1, 0.06, t / 2), (q + 0.1, 0.24, t / 2 + 0.015), "paint#17181a@0.1", "z- y+"); m.box((q - 0.02, 0.15, t / 2), (q + 0.02, 0.18, t / 2 + 0.2), "paint#17181a@0.1", "z- z+ y-"); m.upright([(q - 0.255, t / 2 + 0.145), (q + 0.255, t / 2 + 0.145), (q + 0.255, t / 2 + 0.445), (q - 0.255, t / 2 + 0.445)], 0.118, "paint#5f86a8@0!0.4" if on else "paint#0b0d10@0.05", -1)
            m.box((q - 0.22, -0.2, t / 2), (q + 0.22, -0.06, t / 2 + 0.02), "paint#26282b@0.1", "z-"); m.box((q + 0.28, -0.17, t / 2), (q + 0.34, -0.07, t / 2 + 0.025), "paint#26282b@0.1", "z-")
        for i in range(papers): x, y, k = r.uniform(-w / 2 + 0.15, w / 2 - 0.2), r.uniform(-d / 2 + 0.15, d / 2 - 0.15), r.uniform(-0.4, 0.4); c, s = math.cos(k), math.sin(k); e = t / 2 + 0.003 + i * 0.002; m.face([(x + a * c - o * s, y + a * s + o * c, e) for a, o in ((-0.105, -0.14), (0.105, -0.14), (0.105, 0.14), (-0.105, 0.14))], ("paint#ece7da@0.08", "paint#e2dccb@0.1", "paint#d9c98c@0.1")[i % 3], (0, 0, 1))
        m.lathe([(0.035, 0.0), (0.04, 0.09), (0.0, 0.03)], (r.uniform(0.15, 0.4) * w / 1.55, 0.05, t / 2), ("paint#7c2d2a@0.1", "paint#e4dfd2@0.1", "paint#2e5266@0.1")[r.randrange(3)], 6)
    p = solid(h, name, G, 0, 0, z, w, d, 0.75, storey, draw=draw, set_=set_)
    if chair: swivel(h.inside.on(*G(0, -0.7), z), G, r.uniform(-0.2, 0.1), -0.62 - r.uniform(0, 0.25), z, math.pi + r.uniform(-0.5, 0.5))
    return p


def swivel(m, F, u, v, z, turn=0.0, cloth="canvas#33363b@0.2"):
    """An office chair on a star of five, facing -v before the turn."""
    G = Frame(*F(u, v), F.angle + turn); G.box(m, (-0.24, -0.24, z + 0.44), (0.24, 0.22, z + 0.51), cloth, "z-"); G.box(m, (-0.21, 0.2, z + 0.56), (0.21, 0.26, z + 1.0), cloth, "z-"); G.box(m, (-0.025, 0.235, z + 0.3), (0.025, 0.26, z + 0.6), IRON, "z- z+ y-"); m.tube(G(0, 0, z + 0.08), G(0, 0, z + 0.44), 0.025, STEELY, 3, caps=False)
    for i in range(5):
        t = i * 2 * math.pi / 5; c, e = math.cos(t), math.sin(t); m.face([G(0.02 * e, -0.02 * c, z + 0.1), G(0.28 * c, 0.28 * e, z + 0.06), G(-0.02 * e, 0.02 * c, z + 0.1)], IRON, (0, 0, 1))


def seats(m, F, u0, u1, v, z, shell=MAROON, up=0.7, seed=1, cloth="canvas#5a1f22@0.2"):
    """Fixed tip-up seats of a lecture hall between u0 and u1, looking to -v. Most are tipped up."""
    n = max(1, round(abs(u1 - u0) / 0.56)); r = random.Random(seed)
    for i in range(n):
        u = u0 + (u1 - u0) * (i + 0.5) / n; q = lambda a, o, e: F(u + a, v + o, z + e)
        m.face([q(-0.23, 0.16, 0.45), q(0.23, 0.16, 0.45), q(0.23, 0.26, 0.86), q(-0.23, 0.26, 0.86)], cloth, F.way(0, -1, 0.2)); m.face([q(-0.23, 0.18, 0.4), q(0.23, 0.18, 0.4), q(0.23, 0.262, 0.862), q(-0.23, 0.262, 0.862)], shell, F.way(0, 1, -0.2))
        if r.random() < up: F.box(m, (u - 0.21, v + 0.06, z + 0.45), (u + 0.21, v + 0.15, z + 0.83), cloth, "z- y+ x- x+")
        else: F.box(m, (u - 0.21, v - 0.24, z + 0.41), (u + 0.21, v + 0.16, z + 0.47), cloth, "z- y+")


def sofa(h, name, F, u, v, z, storey, w=1.8, cloth="canvas#6a3a33@0.25", set_=None):
    def draw(m, w, d, t):
        b = -t / 2; m.box((-w / 2, -d / 2, b + 0.12), (w / 2, d / 2, b + 0.3), cloth); [m.box((x - 0.03, y - 0.03, b), (x + 0.03, y + 0.03, b + 0.12), IRON, "z- z+") for x in (-w / 2 + 0.08, w / 2 - 0.08) for y in (-d / 2 + 0.08, d / 2 - 0.08)]; m.box((-w / 2, d / 2 - 0.2, b + 0.3), (w / 2, d / 2, t / 2), cloth, "z-")
        for s in (-1, 1): m.box((s * w / 2 - (0.16 if s > 0 else 0), -d / 2, b + 0.3), (s * w / 2 + (0.16 if s < 0 else 0), d / 2 - 0.2, b + 0.58), cloth, "z-")
        n = max(1, round((w - 0.32) / 0.7)); k = (w - 0.32) / n
        for i in range(n): m.box((-w / 2 + 0.17 + k * i, -d / 2 - 0.02, b + 0.3), (-w / 2 + 0.15 + k * (i + 1), d / 2 - 0.22, b + 0.44), cloth, "z-")
    return solid(h, name, F, u, v, z, w, 0.8, 0.8, storey, "woodPost", draw=draw, set_=set_)


def plant(m, x, y, z, high=1.3, r=0.2, seed=1, pot="paint#3e3a37@0.2"):
    k = random.Random(seed); m.lathe([(r * 0.7, 0), (r, 0.36), (r * 0.88, 0.36), (0, 0.3)], (x, y, z), pot, 8)
    for i in range(11):
        a, e = i * 2.4, 0.75 + k.random() * 0.75; l = (high - 0.3) * (0.7 + 0.3 * k.random()); o = (x, y, z + 0.3); t = add(o, (l * math.cos(a) * math.cos(e), l * math.sin(a) * math.cos(e), l * math.sin(e))); c = mul(add(o, t), 0.5); c = (c[0], c[1], c[2] + 0.1); w = (-math.sin(a) * 0.05, math.cos(a) * 0.05, 0)
        for f in (1, -1): m.face([o, add(c, w), t, add(c, mul(w, -1))][::f], "paint#4b6338@0.15")


def cabinet(h, name, F, u, v, z, storey, n=3, high=1.35, colour="paint#8b8a80@0.2", set_=None):
    """A row of filing cabinets with their backs at v."""
    def draw(m, w, d, t):
        m.box((-w / 2, -d / 2, -t / 2), (w / 2, d / 2, t / 2), colour, "z- y+"); rows = max(2, round(t / 0.33))
        for i in range(n):
            for j in range(rows):
                x0, z0 = -w / 2 + w * i / n, -t / 2 + 0.04 + (t - 0.05) * j / rows; m.box((x0 + 0.015, -d / 2 - 0.012, z0 + 0.01), (x0 + w / n - 0.015, -d / 2, z0 + (t - 0.05) / rows - 0.01), colour, "y+"); c = x0 + w / n / 2; m.box((c - 0.07, -d / 2 - 0.035, z0 + 0.2), (c + 0.07, -d / 2 - 0.012, z0 + 0.225), STEELY, "y+ x- x+ z-"); m.upright([(c - 0.045, z0 + 0.12), (c + 0.045, z0 + 0.12), (c + 0.045, z0 + 0.16), (c - 0.045, z0 + 0.16)], -d / 2 - 0.0135, "paint#e8e2d2@0.05", -1)
    return solid(h, name, F, u, v - 0.31, z, 0.47 * n, 0.6, high, storey, "metalSheet", draw=draw, set_=set_)


def copier(h, name, F, u, v, z, storey):
    def draw(m, w, d, t):
        b = -t / 2; m.box((-w / 2, -d / 2, b + 0.05), (w / 2, d / 2, b + 0.72), "paint#c9c7c0@0.15", "z-"); m.box((-w / 2, -d / 2 + 0.05, b + 0.72), (w / 2, d / 2, t / 2 - 0.12), "paint#dad8d1@0.1", "z-"); m.box((-w / 2, -d / 2 + 0.08, t / 2 - 0.12), (w / 2 - 0.12, d / 2, t / 2), "paint#3b3d40@0.15", "z-"); m.box((w / 2 - 0.3, -d / 2 - 0.1, b + 0.9), (w / 2, -d / 2 + 0.1, b + 0.95), "paint#3b3d40@0.15"); m.box((-w / 2 - 0.25, -0.2, b + 0.72), (-w / 2, 0.2, b + 0.75), "paint#dad8d1@0.1")
        for i in range(3): m.box((-w / 2 + 0.03, -d / 2 - 0.01, b + 0.08 + i * 0.21), (w / 2 - 0.03, -d / 2, b + 0.27 + i * 0.21), "paint#b9b7b0@0.1", "y+")
    return solid(h, name, F, u, v - 0.38, z, 0.95, 0.72, 1.15, storey, "metalSheet", draw=draw)


def stalls(h, name, F, u0, u1, v, z, storey, deep=1.5, colour="paint#6a6f6a@0.12", ajar_=1, ends=()):
    """Lavatory stalls along the wall at v, doors toward -v, one of them open, with bowls. `ends` (0, 1) gives the first and last a side of their own where no wall stands."""
    n = max(1, round((u1 - u0) / 0.95)); w = (u1 - u0) / n; f = v - deep
    for i in range(n + 1):
        u = u0 + w * i
        if 0 < i < n or (i == 0 and 0 in ends) or (i == n and 1 in ends): solid(h, f"{name}.d{i}", F, u, v - deep / 2, z + 0.15, deep, 0.03, 1.8, storey, "metalSheet", kind="partition", turn=math.pi / 2, draw=lambda m, a, d, t: m.box((-a / 2, -d / 2, -t / 2), (a / 2, d / 2, t / 2), colour), supports=h.inside.floors and nearest(h, *F(u, v - deep / 2), z).name)
    for i in range(n):
        a, c = u0 + w * i, u0 + w * (i + 1); m = h.inside.on(*F((a + c) / 2, v - 0.6), z)
        F.box(m, (a, f - 0.015, z + 0.15), (a + 0.13, f + 0.015, z + 1.95), colour, "z- z+"); F.box(m, (c - 0.13, f - 0.015, z + 0.15), (c, f + 0.015, z + 1.95), colour, "z- z+")
        if i == ajar_ % n: F.box(m, (a + 0.13, f, z + 0.18), (a + 0.155, f + w - 0.28, z + 1.9), colour)
        else: F.box(m, (a + 0.14, f - 0.012, z + 0.18), (c - 0.14, f + 0.012, z + 1.9), colour, "z- z+"); F.box(m, (c - 0.2, f - 0.03, z + 1.0), (c - 0.16, f - 0.012, z + 1.08), STEELY)
        x, y = F((a + c) / 2, v - 0.42); m.lathe([(0.11, 0), (0.2, 0.38), (0.2, 0.42), (0.13, 0.42), (0.1, 0.34)], (x, y, z), "paint#e9e7e0@0.08", 7); F.box(m, ((a + c) / 2 - 0.2, v - 0.18, z + 0.4), ((a + c) / 2 + 0.2, v - 0.01, z + 0.8), "paint#e9e7e0@0.08", "y+ z-"); F.box(m, (c - 0.12, v - 0.75, z + 0.65), (c - 0.02, v - 0.6, z + 0.78), STEELY, "x+")


def nearest(h, x, y, z):
    """The floor panel under a point."""
    level = min(abs(f[4] - z) for f in h.inside.floors); return min((f for f in h.inside.floors if abs(f[4] - z) < level + 0.05), key=lambda f: max(f[0] - x, 0, x - f[2]) + max(f[1] - y, 0, y - f[3]))[5]


def sinks(h, name, F, u0, u1, v, z, storey):
    """A counter with basins, taps and one long mirror on the wall at v."""
    n = max(1, round((u1 - u0) / 0.8))
    def draw(m, w, d, t):
        m.box((-w / 2, -d / 2, t / 2 - 0.05), (w / 2, d / 2, t / 2), "granite#565049@0.1"); m.box((-w / 2, -d / 2 + 0.03, t / 2 - 0.22), (w / 2, -d / 2 + 0.05, t / 2 - 0.05), "granite#565049@0.1", "z+"); m.box((-w / 2 + 0.02, d / 2 - 0.1, -t / 2), (w / 2 - 0.02, d / 2, t / 2 - 0.05), "paint#7a7670@0.1", "z- z+")
        for i in range(n): x = -w / 2 + w * (i + 0.5) / n; m.lathe([(0.0, 0.004), (0.18, 0.006), (0.215, 0.012), (0.215, 0.0)], (x, -0.04, t / 2), "paint#eceae4@0.05", 12); m.tube((x, 0.17, t / 2), (x, 0.17, t / 2 + 0.14), 0.014, STEELY, 5, caps=False); m.tube((x, 0.17, t / 2 + 0.13), (x, 0.03, t / 2 + 0.11), 0.012, STEELY, 5)
    solid(h, name, F, (u0 + u1) / 2, v - 0.28, z, u1 - u0, 0.54, 0.86, storey, "limestone", draw=draw); m = h.inside.on(*F((u0 + u1) / 2, v - 0.8), z)
    m.face([F(u0 + 0.05, v - 0.012, z + 1.05), F(u1 - 0.05, v - 0.012, z + 1.05), F(u1 - 0.05, v - 0.012, z + 1.95), F(u0 + 0.05, v - 0.012, z + 1.95)], "steel#c7d0d1@0", F.way(0, -1))


def tables(m, F, u, v, z, rows, cols, du, dv, w=1.4, seed=1, chairs=2, top=LAMINATE):
    """Classroom tables in rows with chairs behind them, not all pushed in. Rows run along u and look to -v."""
    r = random.Random(seed)
    for j in range(rows):
        for i in range(cols):
            a, c = u + i * du, v + j * dv; table(m(*F(a, c)), F, a, c, z, w, top=top)
            for k in range(chairs):
                if r.random() < 0.08: continue
                chair(m(*F(a, c)), F, a + (k + 0.5) * w / chairs - w / 2 + r.uniform(-0.05, 0.05), c + 0.5 + (r.random() < 0.3) * r.uniform(0.1, 0.35), z, r.uniform(-0.25, 0.25))


def screen(m, F, u, v, z, w=2.6, down=1.7, at=3.0):
    """A projection screen pulled down in front of the wall at v, looking to -v."""
    F.box(m, (u - w / 2 - 0.08, v - 0.12, z + at), (u + w / 2 + 0.08, v - 0.02, z + at + 0.1), "paint#d6d3ca@0.1"); m.face([F(u - w / 2, v - 0.07, z + at - down), F(u + w / 2, v - 0.07, z + at - down), F(u + w / 2, v - 0.07, z + at), F(u - w / 2, v - 0.07, z + at)], "paint#f0eee8@0.05", F.way(0, -1)); F.box(m, (u - w / 2, v - 0.08, z + at - down - 0.03), (u + w / 2, v - 0.06, z + at - down), IRON)


def projector(m, F, u, v, ceiling):
    m.tube(F(u, v, ceiling - 0.35), F(u, v, ceiling), 0.02, STEELY, 6, caps=False); F.box(m, (u - 0.18, v - 0.15, ceiling - 0.47), (u + 0.18, v + 0.15, ceiling - 0.35), "paint#dedbd2@0.1"); m.tube(F(u - 0.07, v - 0.15, ceiling - 0.41), F(u - 0.07, v - 0.17, ceiling - 0.41), 0.035, "paint#121416@0", 8)


def lectern(h, name, F, u, v, z, storey):
    def draw(m, w, d, t):
        m.box((-w / 2, -d / 2, -t / 2), (w / 2, d / 2, t / 2 - 0.12), DARKOAK, "z-"); m.face([(-w / 2 - 0.02, -d / 2 - 0.02, t / 2 - 0.12), (w / 2 + 0.02, -d / 2 - 0.02, t / 2 - 0.12), (w / 2 + 0.02, d / 2 + 0.02, t / 2), (-w / 2 - 0.02, d / 2 + 0.02, t / 2)], OAK, (0, -0.2, 1)); m.box((-w / 2, d / 2 - 0.02, t / 2 - 0.12), (w / 2, d / 2, t / 2), DARKOAK, "z-"); m.beam((0.15, 0.1, t / 2 - 0.05), (0.1, -0.05, t / 2 + 0.25), 0.012, 0.012, IRON); m.upright([(-0.2, -0.1), (0.2, -0.1), (0.2, 0.25), (-0.2, 0.25)], d / 2 + 0.004, MAROON)
    return solid(h, name, F, u, v, z, 0.75, 0.55, 1.15, storey, draw=draw)


def room_sign(m, F, u, v, z, number, words=None):
    """The small maroon plate beside a door, with the room's number and what it is, on the wall at v seen from -v."""
    F.box(m, (u - 0.11, v - 0.012, z + 1.42), (u + 0.11, v, z + 1.62), MAROON, "y+"); r = F.way(1, 0)
    small(m, str(number), F(u, v - 0.012, z + (1.52 if words else 1.49)), 0.065, CREAM, r, fit=0.2)
    if words: small(m, words, F(u, v - 0.012, z + 1.45), 0.03, CREAM, r, fit=0.2, bold=0.12)


def chair(m, F, u, v, z, turn=0.0, shell="paint#50565c@0.1", pad="canvas#77694a@0.2"):
    """A stacking chair on tapered legs, facing -v before the turn."""
    G = Frame(*F(u, v), F.angle + turn); G.box(m, (-0.22, -0.2, z + 0.42), (0.22, 0.22, z + 0.46), pad, "z- y+")
    for o, e in ((0.2, -1), (0.215, 1)): m.face([G(-0.21, o, z + 0.5), G(0.21, o, z + 0.5), G(0.19, o + 0.09, z + 0.86), G(-0.19, o + 0.09, z + 0.86)], shell, G.way(0, e, -0.2 * e))
    for s in (-0.2, 0.2):
        for a, e in ((-0.19, -0.24), (0.2, 0.27)):
            for o in (1, -1): m.face([G(s, a - 0.02, z + 0.44), G(s, a + 0.02, z + 0.44), G(s, e, z)], lab.GREY, G.way(o, 0))


def round_table(F, m, u, v, z, r=0.9, top=OAK, seats_=4, pad="canvas#77694a@0.2"):
    c = F(u, v); ring = [(c[0] + r * math.cos(i * math.pi / 6), c[1] + r * math.sin(i * math.pi / 6)) for i in range(12)]; m.face([(*p, z + 0.74) for p in ring], top, (0, 0, 1)); m.lathe([(r * 0.96, 0.69), (r, 0.74)], (*c, z), lab.GREY, 12); m.tube((*c, z), (*c, z + 0.72), 0.045, lab.GREY, 6, caps=False); m.lathe([(0.3, 0), (0.28, 0.03), (0.045, 0.05)], (*c, z), lab.GREY, 8)
    for i in range(seats_): t = 2 * math.pi * i / seats_ + 0.3; chair(m, Frame(*c, 0), (r + 0.25) * math.cos(t), (r + 0.25) * math.sin(t), z, t - math.pi / 2 + (i * 7 % 3 - 1) * 0.2, pad=pad)


def clock(m, F, u, v, z, high=2.7, r=0.17):
    """A round clock on the wall at v, seen from -v. It stopped with the power, at twenty past nine."""
    ring = lambda q, o: [F(u + q * math.cos(i * math.pi / 6), v - o, z + high + q * math.sin(i * math.pi / 6)) for i in range(12)]; a, e = ring(r, 0.0), ring(r, 0.05); n = F.way(0, -1); c = F(u, v, z + high)
    for i in range(12): j = (i + 1) % 12; m.quad(a[i], a[j], e[j], e[i], IRON, tuple(a[i][k] - c[k] for k in range(3)))
    m.face(e, IRON, n); m.face(ring(r - 0.018, 0.052), "paint#eeebe2@0.05", n)
    for i in range(12): p, q, w = math.cos(math.pi * i / 6), math.sin(math.pi * i / 6), 0.005; m.face([F(u + p * d - q * o, v - 0.054, z + high + q * d + p * o) for d, o in ((r - 0.05, -w), (r - 0.026, -w), (r - 0.026, w), (r - 0.05, w))], IRON, n)
    for t, long, w in ((-0.35, r * 0.5, 0.007), (0.52, r * 0.78, 0.0045)): p, q = -math.cos(t), math.sin(t); m.face([F(u + p * d - q * o, v - 0.056, z + high + q * d + p * o) for d, o in ((-0.01, -w), (long, -w), (long, w), (-0.01, w))], IRON, n)


def basket(m, x, y, z, colour="paint#3b4046@0.2"):
    m.lathe([(0.13, 0.0), (0.17, 0.38)], (x, y, z), colour, 8); m.lathe([(0.155, 0.38), (0.12, 0.06)], (x, y, z), "paint#1c1d1f@0.2", 8); m.face([(x + 0.12 * math.cos(i * math.pi / 4), y + 0.12 * math.sin(i * math.pi / 4), z + 0.06) for i in range(8)], "paint#d8d2c4@0.2", (0, 0, 1))


def pins(m, F, u, v, z, w=1.8, high=1.1, seed=1, low=1.05):
    """A cork board on the wall at v, seen from -v, with papers hanging a little askew."""
    F.box(m, (u - w / 2, v - 0.03, z + low), (u + w / 2, v, z + low + high), "planks#7a5a3c@0.15", "y+"); q = lambda a, e, o: F(u + a, v - o, z + low + e); n = F.way(0, -1); r = random.Random(seed); m.face([q(-w / 2 + 0.035, 0.035, 0.032), q(w / 2 - 0.035, 0.035, 0.032), q(w / 2 - 0.035, high - 0.035, 0.032), q(-w / 2 + 0.035, high - 0.035, 0.032)], "paint#a98557@0.3", n); a = -w / 2 + 0.08
    while a < w / 2 - 0.24:
        e = high - 0.08
        while e > 0.26:
            p, t = 0.17 + r.randrange(3) * 0.04, 0.2 + r.randrange(3) * 0.05
            if e - t < 0.05 or a + p > w / 2 - 0.05: break
            if r.random() < 0.8:
                k = r.uniform(-0.015, 0.015); m.face([q(a, e - t + k, 0.036), q(a + p, e - t - k, 0.036), q(a + p, e - k, 0.036), q(a, e + k, 0.036)], ("paint#ece6d6@0.1", "paint#dcd6c4@0.12", "paint#d8c07a@0.12", "paint#b9ccd0@0.1", "paint#d0a08e@0.12")[r.randrange(5)], n); m.face([q(a + 0.02, e - 0.055, 0.038), q(a + p - 0.03, e - 0.055, 0.038), q(a + p - 0.03, e - 0.03, 0.038), q(a + 0.02, e - 0.03, 0.038)], ("paint#4a4642@0.1", MAROON)[r.randrange(2)], n)
                if r.random() < 0.6: m.face([q(a + 0.02, e - t + 0.04, 0.038), q(a + p * 0.75, e - t + 0.04, 0.038), q(a + p * 0.75, e - 0.09, 0.038), q(a + 0.02, e - 0.09, 0.038)], "paint#a39d90@0.2", n)
            e -= t + 0.045
        a += 0.31


def books(h, name, F, u, v, z, w, high, storey, d=0.36, seed=1, wood=OAK, full=0.85, set_=None):
    """A bookcase with its back at v. Books stand in runs of one height with a gap here and there; every spine is its own face."""
    r = random.Random(seed); from_ = ("canvas#4a2b28@0.35", "canvas#2e3a47@0.35", "canvas#5e5440@0.35", "canvas#39443a@0.35", "canvas#8f8671@0.35", "canvas#2b2826@0.35", "canvas#6e4a36@0.35", "canvas#a39c8c@0.35")
    def draw(m, a, e, t):
        f = -e / 2; rows = max(2, round(high / 0.36)); m.box((-a / 2, f, -t / 2), (a / 2, e / 2, t / 2), wood, "z- y- y+"); m.upright([(-a / 2, -t / 2), (a / 2, -t / 2), (a / 2, t / 2), (-a / 2, t / 2)], -0.02, "paint#241d18@0.2", -1)
        for i in range(rows + 1): zz = -t / 2 + 0.06 + i * (t - 0.09) / rows; m.box((-a / 2 + 0.02, f, zz - 0.03), (a / 2 - 0.02, -0.02, zz), wood, "x- x+ y+" + (" z-" if zz + t / 2 < 1.4 else "") + ("" if zz < 0.2 else " z+"))
        for x in (-a / 2, a / 2 - 0.03): m.box((x, f, -t / 2), (x + 0.03, -0.02, t / 2), wood, "z- z+ y+")
        for i in range(rows):
            zz, x = -t / 2 + 0.06 + i * (t - 0.09) / rows, -a / 2 + 0.04; end = None  # the last run's open side, drawn only where a gap follows
            side = lambda e: e and m.quad((e[0], e[1], zz), (e[0], -0.02, zz), (e[0], -0.02, zz + e[2]), (e[0], e[1], zz + e[2]), "canvas#b5ab95@0.3", (1, 0, 0))
            while x < a / 2 - 0.12:
                if r.random() > full: side(end); end = None; x += r.uniform(0.12, 0.4); continue
                run = r.randrange(3, 7); tall, back = r.uniform(0.19, 0.28), f + r.uniform(0.02, 0.07); x1 = x
                for _ in range(run):
                    k = r.uniform(0.05, 0.115)
                    if x1 + k > a / 2 - 0.04: break
                    m.upright([(x1 + 0.002, zz), (x1 + k - 0.002, zz), (x1 + k - 0.002, zz + tall - r.uniform(0, 0.02)), (x1 + 0.002, zz + tall)], back, from_[r.randrange(8)], -1); x1 += k
                if x1 > x: m.quad((x, back, zz + tall), (x1, back, zz + tall), (x1, -0.02, zz + tall), (x, -0.02, zz + tall), "canvas#b5ab95@0.3", (0, 0, 1)) if zz + tall + t / 2 < 1.75 else None; end = (x1, back, tall); x = x1
                g = r.choice((0.0, 0.0, 0.1)); x += g
                if g: side(end); end = None
            side(end)
    return solid(h, name, F, u, v - d / 2, z, w, d, high, storey, draw=draw, set_=set_)


def exit_sign(m, x, y, z, turn=0.0):
    """Green letters over a way out, readable from both sides."""
    F = Frame(x, y, turn); F.box(m, (-0.17, -0.025, z - 0.2), (0.17, 0.025, z), "paint#e3e0d8@0.1")
    for o in (1, -1): m.text("EXIT", F(0, 0.026 * o, z - 0.155), 0.11, "paint#2f9a4a@0!0.7", 0.002, right=F.way(-o, 0), fit=0.32)


# Army gear, always in a set.

def crates(h, name, F, u, v, z, storey, n=3, set_="occupied", seed=1):
    """A stack of ammunition boxes with rope handles and stencilled ends."""
    r = random.Random(seed)
    def draw(m, w, d, t):
        k = 0; b = -t / 2; hh = t / max(1, math.ceil(n / 2))
        for i in range(n):
            x = -w / 4 if i % 2 == 0 else w / 4; j = i // 2; a = r.uniform(-0.03, 0.03); m.box((x - w / 4 + 0.02 + a, -d / 2 + 0.02, b + j * hh), (x + w / 4 - 0.02 + a, d / 2 - 0.02, b + (j + 1) * hh - 0.015), (CRATE, ARMYGREEN)[(i + seed) % 2])
            for o in (-1, 1): m.box((x - w / 4 + 0.02 + a, o * d / 2 - 0.03 * (o > 0), b + j * hh + 0.06), (x + w / 4 - 0.02 + a, o * d / 2 + 0.03 * (o < 0), b + j * hh + 0.11), "lumber#6f5a38@0.4"); small(m, ("7.62", "GRAIN", "12 GA", "OIL")[(i + seed) % 4], (x + a, o * (d / 2 - 0.02), b + j * hh + 0.16), 0.08, "paint#e0d4ae@0.3", (-o, 0, 0), fit=0.4)
    return solid(h, name, F, u, v, z, 1.3, 0.55, 0.36 * max(1, math.ceil(n / 2)), storey, "woodDoor", set_=set_, draw=draw)


def cot(h, name, F, u, v, z, storey, set_="occupied", seed=1, supports=None):
    r = random.Random(seed)
    def draw(m, w, d, t):
        b = -t / 2; m.box((-w / 2, -d / 2, t / 2 - 0.05), (w / 2, d / 2, t / 2), CANVAS)
        for x in (-w / 2 + 0.15, 0, w / 2 - 0.15): m.beam((x, -d / 2, b), (x, d / 2, t / 2 - 0.05), 0.03, 0.03, "lumber#7b6340@0.3", up=(1, 0, 0), caps=False); m.beam((x, d / 2, b), (x, -d / 2, t / 2 - 0.05), 0.03, 0.03, "lumber#7b6340@0.3", up=(1, 0, 0), caps=False)
        m.box((-w / 2 + 0.05, -d / 2 + 0.05, t / 2), (-w / 2 + 0.35, d / 2 - 0.05, t / 2 + 0.09), "canvas#a49b80@0.3", "z-")
        if r.random() < 0.7: m.box((w / 2 - 1.2, -d / 2 - 0.02, t / 2), (w / 2, d / 2 + 0.02, t / 2 + 0.035), "canvas#5a2a2a@0.35", "z-")
        else: m.tube((w / 2 - 0.2, -d / 2 + 0.05, t / 2 + 0.1), (w / 2 - 0.2, d / 2 - 0.05, t / 2 + 0.1), 0.1, "canvas#4f5538@0.4", 9)
    return solid(h, name, F, u, v, z, 1.9, 0.7, 0.42, storey, "woodPost", set_=set_, draw=draw, supports=supports)


def map_table(h, name, F, u, v, z, storey, set_="occupied", w=2.4, d=1.2):
    """A door laid on trestles with a hand-drawn plan of the campus, stones on its corners and a lantern."""
    def draw(m, w, d, t):
        b, e = -t / 2, t / 2; m.box((-w / 2, -d / 2, e - 0.05), (w / 2, d / 2, e), "planks#7a5b38@0.25")
        for x in (-w / 2 + 0.3, w / 2 - 0.3):
            for o in (-1, 1): m.beam((x, o * d * 0.42, b), (x, o * 0.06, e - 0.05), 0.05, 0.05, CRATE, up=(1, 0, 0))
        m.face([(-0.85, -0.45, e + 0.004), (0.8, -0.48, e + 0.004), (0.84, 0.44, e + 0.004), (-0.82, 0.47, e + 0.004)], "paint#d9cba4@0.35", (0, 0, 1))
        for x0, y0, x1, y1 in ((-0.6, -0.3, -0.2, -0.05), (-0.1, -0.32, 0.12, -0.1), (0.3, 0.05, 0.62, 0.3), (-0.45, 0.12, -0.25, 0.32), (0.0, 0.1, 0.14, 0.24)): m.box((x0, y0, e + 0.004), (x1, y1, e + 0.0065), "paint#7d3a30@0.2", "z-")
        for p, q in (((-0.8, 0.02), (0.8, -0.02)), ((-0.15, -0.44), (-0.18, 0.43)), ((0.2, -0.45), (0.24, 0.0))): m.beam((*p, e + 0.006), (*q, e + 0.006), 0.02, 0.002, "paint#3a5f86@0.1")
        for i, (x, y) in enumerate(((-0.78, -0.38), (0.72, -0.4), (0.75, 0.36), (-0.74, 0.38))): m.lathe([(0.05, 0), (0.06, 0.03), (0.0, 0.05)], (x, y, e + 0.005), "ledgestone#9b9384@0.5", 6)
        for i, (x, y) in enumerate(((-0.4, -0.18), (0.0, -0.2), (0.45, 0.18), (0.2, -0.3), (-0.1, 0.2))): m.lathe([(0.018, 0.0), (0.02, 0.05), (0.0, 0.08)], (x, y, e + 0.006), "paint#a3282a@0.05" if i % 2 else "paint#c99a33@0.1", 6)
    return solid(h, name, F, u, v, z, w, d, 0.8, storey, set_=set_, draw=draw)


def radio(h, name, F, u, v, z, storey, set_="occupied"):
    """A field radio on a crate, with its aerial."""
    def draw(m, w, d, t):
        b = -t / 2; m.box((-w / 2, -d / 2, b), (w / 2, d / 2, b + 0.5), CRATE, "z-"); m.box((-0.26, -0.14, b + 0.5), (0.26, 0.16, b + 0.86), ARMYGREEN, "z-"); m.box((-0.22, -0.15, b + 0.56), (0.02, -0.14, b + 0.8), "paint#1b1e18@0.1", "y+"); m.upright([(0.06, b + 0.72), (0.2, b + 0.72), (0.2, b + 0.8), (0.06, b + 0.8)], -0.142, "paint#d99a3a@0!0.6", -1); [m.tube((0.08 + i * 0.07, -0.14, b + 0.62), (0.08 + i * 0.07, -0.17, b + 0.62), 0.02, "paint#101210@0.1", 8) for i in range(2)]; m.tube((0.22, 0.1, b + 0.86), (0.26, 0.1, b + 2.1), 0.006, IRON, 4)
    return solid(h, name, F, u, v, z, 0.75, 0.5, 0.86, storey, set_=set_, draw=draw)


def cut_box(kit, x0, y0, x1, y1, z): return {"outline": [[x0, y0], [x1, y0], [x1, y1], [x0, y1]], "top": round(kit.info["origin"][1] + z, 2)}
def cut_ring(kit, ring, z): return {"outline": [[round(x, 2), round(y, 2)] for x, y in ring], "top": round(kit.info["origin"][1] + z, 2)}


def save_info(kit, **more):
    """Writes cuts, cleared ground and open boxes back into hero.json."""
    path = kit.folder / "hero.json"; info = json.loads(path.read_text()); info.update(more); path.write_text(json.dumps(info, indent=1) + "\n")


def terrain(folder):
    """The surveyed ground round a building as a function of building coordinates, from ground.json (science-kit/ground.ts)."""
    g = json.loads((Path(folder) / "ground.json").read_text()); rows, reach, step = g["rows"], g["reach"], g["step"]
    def land(x, y):
        a, c = (x + reach) / step, (y + reach) / step; i, j = max(0, min(len(rows[0]) - 2, int(a))), max(0, min(len(rows) - 2, int(c))); f, e = a - i, c - j; r = lambda p, q: rows[q][p]
        return (r(i, j) * (1 - f) + r(i + 1, j) * f) * (1 - e) + (r(i, j + 1) * (1 - f) + r(i + 1, j + 1) * f) * e
    return land


def earthworks(kit, land, cuts=(), gap=0.1, step=0.4, tell=0.15):
    """Cuts the hill where it would come up through a floor. The game's ground is a grid of 2 m along the world's axes, a cut lowers its corners only, and
    every square is split from (x, z + 2) to (x + 2, z); so earth can slope far into a room whose cut ends at the wall. The corners of a triangle that
    rises above a floor or a stair of this building go down, no further than they must. `cuts` are the ones made by hand. Returns all of them, and says where ground
    outside sinks by more than `tell` with nothing of ours over it."""
    (ox, oy, oz), yaw = kit.info["origin"], kit.info["yaw"]; c, s = math.cos(yaw), math.sin(yaw); out = lambda x, y: (ox + x * c - y * s, oz - x * s - y * c)
    back = lambda X, Z: ((X - ox) * c - (Z - oz) * s, -(X - ox) * s - (Z - oz) * c); known, need, covered = {}, [], set()
    def inside(ring, x, y):
        odd = False
        for a, b in zip(ring, [*ring[1:], ring[0]]): odd ^= (a[1] > y) != (b[1] > y) and x < (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1]) + a[0]
        return odd
    def tri(X, Z):
        i, j = math.floor(X / 2), math.floor(Z / 2); u, v = X / 2 - i, Z / 2 - j
        return ((i, j, 0), ((i, j), (i + 1, j), (i, j + 1)), (1 - u - v, u, v)) if u + v <= 1 else ((i, j, 1), ((i + 1, j), (i, j + 1), (i + 1, j + 1)), (1 - v, 1 - u, u + v - 1))
    def high(q):
        if q not in known: x, y = back(q[0] * 2, q[1] * 2); known[q] = min([land(x, y)] + [k["top"] - oy for k in cuts if inside(k["outline"], x, y)])
        return known[q]
    for p in kit.panels:
        if p.kind not in ("floor", "stair") or p.props.get("set") or "foot" in p.name: continue  # a footing belongs under the earth
        w, l, t = p.props["size"]; ring = p.props.get("outline"); ring = list(zip(ring[::2], ring[1::2])) if ring else None; cy, sy, ct, st = math.cos(p.yaw), math.sin(p.yaw), math.cos(p.tilt), math.sin(p.tilt)
        nu, nv = max(2, math.ceil(w / step) + 1), max(2, math.ceil(l / step) + 1)
        for i in range(nu):
            for j in range(nv):
                u, v = -w / 2 + w * i / (nu - 1), -l / 2 + l * j / (nv - 1)
                if ring and not inside(ring, u, v): continue
                d = v * ct + t / 2 * st; x, y, z = p.center[0] + u * cy - d * sy, p.center[1] + u * sy + d * cy, p.center[2] - v * st + t / 2 * ct; X, Z = out(x, y); key, corners, share = tri(X, Z)
                g = sum(high(q) * e for q, e in zip(corners, share)); covered.add((round(X), round(Z)))
                if g > z - 0.06: need.append((corners, share, sum(e * e for e in share), z - gap))
    low, rows, bare = {}, {}, {}; made = list(cuts)
    for turn in range(400):
        worst = 0
        for corners, share, square, top in need:
            over = sum(low.get(q, high(q)) * e for q, e in zip(corners, share)) - top
            if over <= 0: continue
            worst = max(worst, over)
            for q, e in zip(corners, share):
                if e > 1e-6: low[q] = low.get(q, high(q)) - over * e / square
        if worst < 0.01: break
    for (i, j), z in low.items(): low[i, j] = z = math.floor(z * 20) / 20; rows.setdefault((j, z), []).append(i)
    for (j, z), line in sorted(rows.items()):
        line.sort(); start = last = line[0]
        for i in line[1:] + [None]:
            if i is not None and i == last + 1: last = i; continue
            made.append(cut_ring(kit, [back(start * 2 - 0.3, j * 2 - 0.3), back(last * 2 + 0.3, j * 2 - 0.3), back(last * 2 + 0.3, j * 2 + 0.3), back(start * 2 - 0.3, j * 2 + 0.3)], z)); start = last = i
    for i, j in low:
        for a in range(-2, 2):
            for b in range(-2, 2):
                X, Z = i * 2 + a + 0.5, j * 2 + b + 0.5; _, corners, share = tri(X, Z); d = sum((high(q) - low.get(q, high(q))) * e for q, e in zip(corners, share))
                if d > tell and not any((math.floor(X) + m, math.floor(Z) + n) in covered for m in (0, 1) for n in (0, 1)): bare[X, Z] = d
    for (X, Z), d in sorted(bare.items(), key=lambda q: -q[1])[:4]: x, y = back(X, Z); print(f"   the ground sinks {d:.2f} m at {x:.1f}, {y:.1f} with nothing over it")
    print(f"earthworks: {len(made)} cuts, {len(made) - len(cuts)} of them for {len(low)} corners of the ground, {len(bare)} m2 sunk and bare"); return made


def way_down(s, land, a, out, wide, top, set_=None, slope=9.0, always=None, over="concrete#bdb4a3@0.45", cheeks=None):
    """From the edge of a paved level at `a` straight out to the ground: a short ramp where the drop is small, steps where it is not."""
    for i in range(1, 60):
        l = i * 0.25; g = land(a[0] + out[0] * l, a[1] + out[1] * l)
        if always != "steps" and (top - g) * slope <= l: s.ramp((a[0] + out[0] * l, a[1] + out[1] * l, g + 0.01), (*a, top), wide, over, set_=set_); return "ramp", l, g
        n = max(1, round((top - g) / 0.155))
        if always != "ramp" and top - g > 0.42 and l >= 0.33 * (n - 1): s.steps((a[0] + out[0] * l, a[1] + out[1] * l, g), (*a, top), wide, n, over, cheeks=cheeks, set_=set_); return "steps", l, g
    raise ValueError("the ground runs away")


def ramp(s, a, b, wide, over=CONC, deep=0.45, set_=None):
    """The street's ramp, with a footing under it where the hill stands high above the origin."""
    before = len(s.kit.panels); s.ramp(a, b, wide, over, deep, set_=set_)
    for p in s.kit.panels[before:]:
        l = p.props["size"][1]; low = p.center[2] - abs(math.sin(p.tilt)) * l / 2 - 0.32
        if low - 0.3 > 0.1: p.props["supports"] = s.kit.panel(s.name("footing"), "floor", "concrete", (p.center[0], p.center[1], (low + 0.3) / 2), p.yaw, 0.0, (wide, l * math.cos(p.tilt), low - 0.3), 0, set=set_).name


def footpath(s, land, points, wide, over=("concrete#c6bca9@0.4",), lift=0.05, step=3.4, cuts=None, ends=None):
    """A paved walk laid on the hill along `points`, in slabs that follow the slope. Appends the ground cuts it needs to `cuts`."""
    n = 0; heights = ends or {}
    for a, c in zip(points, points[1:]):
        l = math.dist(a, c); k = max(1, round(l / step)); q = [(a[0] + (c[0] - a[0]) * i / k, a[1] + (c[1] - a[1]) * i / k) for i in range(k + 1)]; side = (-(c[1] - a[1]) / l * wide / 2, (c[0] - a[0]) / l * wide / 2)
        top = lambda p: heights.get(tuple(p), max(land(*p), (land(p[0] + side[0], p[1] + side[1]) + land(p[0] - side[0], p[1] - side[1])) / 2) + lift)
        for p, e in zip(q, q[1:]):
            z0, z1 = top(p), top(e); ramp(s, (*p, z0), (*e, z1), wide, over[n % len(over)]); n += 1
            if cuts is not None: cuts.append(cut_ring(s.kit, [(p[0] + side[0], p[1] + side[1]), (e[0] + side[0], e[1] + side[1]), (e[0] - side[0], e[1] - side[1]), (p[0] - side[0], p[1] - side[1])], min(z0, z1) - 0.2))


def bed_ring(s, x0, y0, x1, y1, land, over=0.42, wall=None, seed=1): g = min(land(x, y) for x in (x0, x1) for y in (y0, y1)); hi = max(land(x, y) for x in (x0, x1) for y in (y0, y1)); return s.planter(x0, y0, x1, y1, g - 0.1, hi - g + over, wall or STONE, "stucco#d6ccb6@0.35", seed=seed, thick=0.28)


def vent_unit(m, w, d, t):
    """An air-conditioning unit on legs, a fan on top."""
    m.box((-w / 2, -d / 2, 0.0), (w / 2, d / 2, 0.15), IRON, "z-"); m.box((-w / 2, -d / 2, 0.15), (w / 2, d / 2, t), "paint#c9c7bd@0.4", "z-"); n = max(1, round(w / 0.9))
    for i in range(n): x = -w / 2 + 0.06 + i * w / n; [m.box((x, -d / 2 - 0.02, 0.3 + j * 0.16), (x + w / n - 0.12, -d / 2, 0.36 + j * 0.16), "paint#7d7f7d@0.4", "y+") for j in range(int((t - 0.45) / 0.16))]
    for i in range(n): x = -w / 2 + (i + 0.5) * w / n; r = min(w / n, d) * 0.42; m.lathe([(r, t), (r, t + 0.1), (r * 0.9, t + 0.1), (r * 0.85, t + 0.02), (0, t + 0.03)], (x, 0, 0), IRON, 10); m.beam((x - r * 0.8, 0, t + 0.08), (x + r * 0.8, 0, t + 0.08), 0.07, 0.02, "paint#8f9294@0.3")


def rack(s, land, x, y, turn=0.0):
    c = (x, y); g = land(*c); p = s.kit.panel(s.name("rack"), "rail", "railing", (*c, g + 0.42), turn, 0, (0.8, 0.84, 0.06), 0); m = p.mesh((*c, g)); pts = [(-0.35, 0, -0.1), (-0.35, 0, 0.6), (-0.22, 0, 0.8), (0.22, 0, 0.8), (0.35, 0, 0.6), (0.35, 0, -0.1)]; [m.tube(a, e, 0.026, GALV, 6, caps=False) for a, e in zip(pts, pts[1:])]


def bicycle(s, land, x, y, turn, colour, lean=0.12):
    g = land(x, y); p = s.kit.panel(s.name("bicycle"), "rail", "railing", (x, y, g + 0.5), turn, 0, (1.7, 1.0, 0.1), 0); m = p.mesh((x, y, g)); T_ = lambda u, z: (u, z * lean, z)
    for u in (-0.52, 0.52): ring = [T_(u + 0.33 * math.cos(i * math.pi / 6), 0.34 + 0.33 * math.sin(i * math.pi / 6)) for i in range(12)]; [m.tube(ring[i], ring[(i + 1) % 12], 0.02, "paint#17181a@0.3", 4, caps=False) for i in range(12)]; [m.tube(T_(u, 0.34), ring[i], 0.004, STEELY, 3, caps=False) for i in range(0, 12, 2)]
    for a, e in (((-0.52, 0.34), (-0.12, 0.3)), ((-0.12, 0.3), (0.38, 0.78)), ((-0.24, 0.78), (0.38, 0.8)), ((-0.12, 0.3), (-0.26, 0.86)), ((-0.24, 0.78), (-0.52, 0.34)), ((0.36, 0.92), (0.52, 0.34))): m.tube(T_(*a), T_(*e), 0.017, colour, 5, caps=False)
    m.box((-0.38, 0.05, 0.86), (-0.14, 0.17, 0.91), IRON); m.beam((0.38, -0.15, 0.95), (0.38, 0.37, 0.95), 0.025, 0.025, IRON)


def wheelie(m, w, d, t, colour="paint#3b5a46@0.3"):
    """A big waste bin on four wheels."""
    b = -t / 2; a, e = w / 2, d / 2; lo = [(-a + 0.08, -e + 0.05), (a - 0.08, -e + 0.05), (a - 0.08, e - 0.05), (-a + 0.08, e - 0.05)]; hi = [(-a, -e), (a, -e), (a, e), (-a, e)]
    for i in range(4): j = (i + 1) % 4; m.quad((*lo[i], b + 0.18), (*lo[j], b + 0.18), (*hi[j], t / 2 - 0.12), (*hi[i], t / 2 - 0.12), colour, (hi[i][0] + hi[j][0], hi[i][1] + hi[j][1], 0))
    m.box((-a - 0.03, -e - 0.03, t / 2 - 0.12), (a + 0.03, e + 0.03, t / 2), "paint#26282b@0.3"); [m.tube((x, y - 0.05, b + 0.09), (x, y + 0.05, b + 0.09), 0.09, IRON, 8) for x in (-a + 0.2, a - 0.2) for y in (-e + 0.15, e - 0.15)]


def set_down(h, p, x, y, z, storey):
    """Moves a street piece of the occupation, made for the ground, on to a floor upstairs."""
    k = h.kit; tall = p.props["size"][1]; p.center = (x, y, z + tall / 2); p.props["storey"] = storey; p.props["supports"] = nearest(h, x, y, z).name; p.meshes = {(tuple(p.center), False, ""): list(p.meshes.values())[0]}; return p


def bags(h, x, y, z, storey, turn=0.0, long=2.4, rows=4):
    p = sandbags(h.street, x, y, z, turn, long, rows)
    if storey: p.props["size"][1] = round(0.27 * rows, 4); set_down(h, p, x, y, z, storey)
    return p


class Raised:
    """A mesh seen from a higher floor, and turned a quarter if asked."""
    def __init__(self, m, z, turned=False): self.m, self.z, self.t = m, z, turned
    def p(self, q): x, y, z = q; return (-y, x, z + self.z) if self.t else (x, y, z + self.z)
    def box(self, a, c, material, skip=""):
        if not self.t: return self.m.box(self.p(a), self.p(c), material, skip)
        turn_ = {"x-": "y-", "x+": "y+", "y-": "x+", "y+": "x-"}; self.m.box((-c[1], a[0], a[2] + self.z), (-a[1], c[0], c[2] + self.z), material, " ".join(turn_.get(k, k) for k in skip.split()))
    def lathe(self, profile, at, *more): self.m.lathe(profile, self.p(at), *more)
    def beam(self, a, c, *more, **k): self.m.beam(self.p(a), self.p(c), *more, **k)


def flat(m, F, pts, v, material):
    """A flat shape on a wall: corners (u, z) in any order, dents allowed, at distance v from the frame's line."""
    area = sum(a[0] * c[1] - c[0] * a[1] for a, c in zip(pts, pts[1:] + pts[:1])); q = list(pts) if area > 0 else list(pts)[::-1]; out = F.way(0, -1)
    cross = lambda a, b_, c: (b_[0] - a[0]) * (c[1] - a[1]) - (b_[1] - a[1]) * (c[0] - a[0])
    while len(q) >= 3:
        for i in range(len(q)):
            a, b_, c = q[i - 1], q[i], q[(i + 1) % len(q)]
            if len(q) == 3 or (cross(a, b_, c) > 0 and not any(cross(a, b_, p) > 0 and cross(b_, c, p) > 0 and cross(c, a, p) > 0 for p in q if p not in (a, b_, c))): break
        else: i = 0; a, b_, c = q[-1], q[0], q[1]
        m.face([F(p[0], v, p[1]) for p in (a, b_, c)], material, out); q.pop(i)


def patch(m, F, u0, z0, u1, z1, v, material): m.quad(F(u0, v, z0), F(u1, v, z0), F(u1, v, z1), F(u0, v, z1), material, F.way(0, -1))


def level_slab(h, name, ring, z, over, land, deep=0.35, border=None, build="slab"):
    """A level paved polygon with skirts that reach the ground on every side."""
    xs, ys = [p[0] for p in ring], [p[1] for p in ring]; p = h.kit.slab(name, min(xs), min(ys), max(xs), max(ys), z, deep, build, 0, over, None, outline=ring, inside=False); m = p.mesh((0, 0, 0)); cx, cy = sum(xs) / len(xs), sum(ys) / len(ys)
    for a, c in zip(ring, ring[1:] + ring[:1]):
        n = (c[1] - a[1], a[0] - c[0]); n = n if n[0] * ((a[0] + c[0]) / 2 - cx) + n[1] * ((a[1] + c[1]) / 2 - cy) > 0 else (-n[0], -n[1]); g = [min(land(*q), z - 0.1) - 0.35 for q in (a, c)]; m.quad((*a, g[0]), (*c, g[1]), (*c, z), (*a, z), border or CONC, (*n, 0))
    return p


def way(h, name, land, line, wide, over, edge=None, band=None, step=3.6):
    """A paved way along `line` = [(x, y, z) ...] with mitred joints, a border and cross bands. Returns the corner rings, one per slab."""
    out = []; pts = []
    for a, c in zip(line, line[1:]): n = max(1, round(math.dist(a[:2], c[:2]) / step)); pts += [tuple(a[k] + (c[k] - a[k]) * i / n for k in range(3)) for i in range(n)]
    pts.append(tuple(line[-1])); w = wide / 2
    def side_(i):
        d = [((pts[j + 1][0] - pts[j][0]), (pts[j + 1][1] - pts[j][1])) for j in (i - 1, i) if 0 <= j < len(pts) - 1]; u = [(q[0] / math.hypot(*q), q[1] / math.hypot(*q)) for q in d]; s_ = (sum(q[0] for q in u), sum(q[1] for q in u)); l = math.hypot(*s_); t = (s_[0] / l, s_[1] / l); k = 1 / max(0.5, t[0] * u[0][0] + t[1] * u[0][1]); return (t[1] * k, -t[0] * k)
    for i, (a, c) in enumerate(zip(pts, pts[1:])):
        low, high = (a, c) if a[2] <= c[2] else (c, a); rise, r = high[2] - low[2], math.dist(a[:2], c[:2]); e = ((high[0] - low[0]) / r, (high[1] - low[1]) / r); long = math.hypot(r, rise); yaw, tilt = math.atan2(-e[1], -e[0]) - math.pi / 2, math.atan2(rise, r); mid = tuple((a[k] + c[k]) / 2 for k in range(3)); nrm = (-e[0] * rise / long, -e[1] * rise / long, r / long)
        g = min(land(*q[:2]) for q in (a, c)); foot = None
        if min(a[2], c[2]) - 0.35 > 0.4: top = min(a[2], c[2]) - 0.32; foot = h.kit.panel(f"{name}.foot{i}", "floor", "concrete", (mid[0], mid[1], top / 2), yaw, 0.0, (wide, r, top), 0).name
        p = h.kit.panel(f"{name}.{i}", "floor", "slab", tuple(mid[k] - nrm[k] * 0.15 for k in range(3)), yaw, tilt, (wide, long + 0.2, 0.3), 0, supports=foot); m = p.mesh(); sa, sc = side_(i), side_(i + 1); at = lambda t, o, lift=0.0: p.local((a[0] + (c[0] - a[0]) * t + (sa[0] + (sc[0] - sa[0]) * t) * o, a[1] + (c[1] - a[1]) * t + (sa[1] + (sc[1] - sa[1]) * t) * o, a[2] + (c[2] - a[2]) * t + lift)); up = (0, 0, 1); b = 0.45 if edge else 0.0; t1 = 1 - 0.4 / r if band else 1.0
        rect = lambda t0, t1_, o0, o1, mat: m.quad(at(t0, o0), at(t1_, o0), at(t1_, o1), at(t0, o1), mat, up); rect(0, t1, -w + b, w - b, over[i % len(over)])
        if band: rect(t1, 1, -w + b, w - b, band)
        for o in (-1, 1):
            if edge: rect(0, 1, *sorted((o * w, o * (w - b))), edge)
            qa, qc = [(q[0] + n_[0] * o * w, q[1] + n_[1] * o * w) for q, n_ in ((a, sa), (c, sc))]; ga, gc = min(land(*qa), a[2] - 0.1) - 0.3, min(land(*qc), c[2] - 0.1) - 0.3; m.quad(p.local((*qa, ga)), p.local((*qc, gc)), at(1, o * w), at(0, o * w), CONC, p.local(tuple(p.center[k] + (sa[0] * o, sa[1] * o, 0)[k] for k in range(3))))
        out.append(([(a[0] + sa[0] * w, a[1] + sa[1] * w), (c[0] + sc[0] * w, c[1] + sc[1] * w), (c[0] - sc[0] * w, c[1] - sc[1] * w), (a[0] - sa[0] * w, a[1] - sa[1] * w)], min(a[2], c[2]) - 0.25))
    return out


def angular_bed(h, name, ring, land, high=0.45, wall=None, cap=None, seed=1, thick=0.3, top=None):
    """A planter with any corners: walls to sit on, soil, tufts of winter grass, sotol and low shrubs."""
    wall, cap = wall or STONE, cap or "stucco#d6ccb6@0.35"; area = sum(a[0] * c[1] - c[0] * a[1] for a, c in zip(ring, ring[1:] + ring[:1])); ring = ring if area > 0 else ring[::-1]; g = [land(*q) for q in ring]; T = top if top is not None else max(g) + high; n = len(ring); cx, cy = sum(q[0] for q in ring) / n, sum(q[1] for q in ring) / n; low = min(g) - 0.35; r = random.Random(seed); first = None
    def inner(i, t):
        a, b_, c = ring[i - 1], ring[i], ring[(i + 1) % n]; u, v = [((q[0] - p[0]) / math.dist(p, q), (q[1] - p[1]) / math.dist(p, q)) for p, q in ((a, b_), (b_, c))]; nu, nv = (-u[1], u[0]), (-v[1], v[0]); k = t / (1 + nu[0] * nv[0] + nu[1] * nv[1]); return (b_[0] + (nu[0] + nv[0]) * k, b_[1] + (nu[1] + nv[1]) * k)
    core = [inner(i, thick) for i in range(n)]; lip = [inner(i, -0.04) for i in range(n)]
    for i in range(n):
        a, c = ring[i], ring[(i + 1) % n]; l = math.dist(a, c); yaw = math.atan2(c[1] - a[1], c[0] - a[0]); o = (-(c[1] - a[1]) / l * thick / 2, (c[0] - a[0]) / l * thick / 2); z0 = min(land(*a), land(*c)) - 0.35; base = min(z0, 0.2) if z0 > 0.2 else z0
        p = h.kit.panel(f"{name}.{i}", "parapet", "limestone", ((a[0] + c[0]) / 2 + o[0], (a[1] + c[1]) / 2 + o[1], (base + T) / 2), yaw, 0, (l, T - base, thick), 0); m = p.mesh(); L = lambda q, z: p.local((*q, z)); j = (i + 1) % n; out = (0, -1, 0); m.quad(L(a, z0), L(c, z0), L(c, T - 0.09), L(a, T - 0.09), wall, out); m.quad(L(lip[i], T - 0.09), L(lip[j], T - 0.09), L(lip[j], T), L(lip[i], T), cap, out); m.quad(L(a, T - 0.09), L(c, T - 0.09), L(lip[j], T - 0.09), L(lip[i], T - 0.09), cap, (0, 0, -1)); m.quad(L(lip[i], T), L(lip[j], T), L(core[j], T), L(core[i], T), cap, (0, 0, 1)); m.quad(L(core[i], T - 0.14), L(core[j], T - 0.14), L(core[j], T), L(core[i], T), cap, (0, 1, 0))
        first = first or (p, m, L)
    p, m, L = first; soil = T - 0.1; m.face([L(q, soil) for q in core], "gravelRoof#4b3a2b@0.6", (0, 0, 1)); box = [min(q[0] for q in core), min(q[1] for q in core), max(q[0] for q in core), max(q[1] for q in core)]
    def room(x, y): return min((c[0] - a[0]) / math.dist(a, c) * (y - a[1]) - (c[1] - a[1]) / math.dist(a, c) * (x - a[0]) for a, c in zip(core, core[1:] + core[:1]))
    want = max(4, min(26, round(abs(area) / 2 * 0.7))); tries = 0
    while want and tries < 900:
        tries += 1; x, y = r.uniform(box[0], box[2]), r.uniform(box[1], box[3])
        if room(x, y) < 0.3: continue
        want -= 1; kind = r.random(); tone = r.choice(("paint#5d7049@0.2", "paint#6f7a48@0.2", "paint#8a7f55@0.25", "paint#a08d5c@0.25")); tall = r.uniform(0.3, 0.6) if kind < 0.75 else r.uniform(0.6, 0.85); blades = 7 if kind < 0.75 else 10
        for k in range(blades):
            t, e = k * 2.4 + r.random(), r.uniform(0.7, 1.35); q = (x + tall * math.cos(t) * math.cos(e), y + tall * math.sin(t) * math.cos(e)); s_ = (-math.sin(t) * 0.035, math.cos(t) * 0.035); tri = [L((x + s_[0], y + s_[1]), soil - 0.02), L((x - s_[0], y - s_[1]), soil - 0.02), L(q, soil + tall * math.sin(e))]; [m.face(tri, tone, (f_ * 0.3, 0, 1)) for f_ in (1,)]; m.face(tri[::-1], tone, (0, 0, -1))
    return T


def clip(ring, x0, y0, x1, y1):
    """The part of a convex outline inside a rectangle."""
    for axis, lim, keep in ((0, x0, 1), (0, x1, -1), (1, y0, 1), (1, y1, -1)):
        out = []
        for a, c in zip(ring, ring[1:] + ring[:1]):
            ia, ic = (a[axis] - lim) * keep >= -1e-9, (c[axis] - lim) * keep >= -1e-9
            if ia: out.append(a)
            if ia != ic: t = (lim - a[axis]) / (c[axis] - a[axis]); out.append((a[0] + (c[0] - a[0]) * t, a[1] + (c[1] - a[1]) * t))
        ring = [p for i, p in enumerate(out) if math.dist(p, out[i - 1]) > 1e-4]
        if len(ring) < 3: return []
    return ring


def beanbag(m, x, y, z, r, cloth): m.lathe([(r * 0.8, 0), (r, 0.12), (r * 0.95, 0.3), (r * 0.6, 0.52), (0.08, 0.66), (0, 0.67)], (x, y, z), cloth, 10)


def pendant(kit, b, x, y, top, z, r=0.32, colour="paint#5d6b52@0.15", circuit="hall", candela=700):
    """A deep dome lamp on a cord from the ceiling or roof above."""
    m = b.above(x, y, z); m.tube((x, y, z + 0.3), (x, y, top), 0.008, IRON, 4, caps=False); m.lathe([(r, z), (r * 0.9, z + 0.14), (r * 0.45, z + 0.27), (0.05, z + 0.32), (0.05, z + 0.4), (0, z + 0.4)], (x, y, 0), colour, 14); m.face([(x + r * 0.96 * math.cos(-i * math.pi / 6), y + r * 0.96 * math.sin(-i * math.pi / 6), z + 0.03) for i in range(12)], "paint#ffe9c4@0!0.7", (0, 0, -1)); kit.light((x, y, z - 0.15), "#ffdcaa", candela, 9, circuit)
