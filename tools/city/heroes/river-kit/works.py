"""What the studios, laboratories, sheds and plants by the river share, on top of quad-kit, science-kit and west-kit:
outer walls in layers of cladding, doors that open to the ground, steel catwalks and stairs, pipes, tanks, racks and tools.

Everything is in building axes (x right, y front, z up, metres). Walls run clockwise seen from above, outdoors on the left."""
import math
import random
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "west-kit"))
from hill import *  # noqa: E402,F403
from hill import lab  # noqa: E402,F401
import halls  # noqa: E402
from kit import cross as cross3, unit  # noqa: E402

BLACK, CHAR, STEEL, ZINC = "paint#1c1d1f@0.15", "paint#2f3134@0.2", "steel#8f9294@0.2", "seamMetal#a9adae@0.3"
YELLOW, SAFETY, WHITE, RUST = "paint#d0a21f@0.25", "paint#c2521d@0.2", "paint#dedbd2@0.15", "rust#7a4a2e@0.5"
BLOCK, SLAB, WORN, TIMBER, PLY = "block#b9b3a5@0.3", "concrete#b4ada0@0.35", "concreteWorn#a39c8e@0.5", "lumber#a98557@0.3", "osb#b58d58@0.25"
PIPE = {"cold": "paint#3d7a4e@0.2", "hot": "paint#a33a2c@0.2", "raw": "paint#2f6a94@0.2", "air": "paint#4f86a8@0.2", "gas": "paint#c9a02c@0.2", "plain": "paint#c9ccca@0.2", "steam": "canvas#cfcabb@0.3"}
RAILS = {"top": YELLOW, "bars": "steel#6b6e70@0.2", "steel": True}


# ---- Openings. Heights are absolute; `at` is metres along the wall from its first corner.

def win(at, w, high, z, cols=2, rows=1, **k): return dict(kind="window", at=at, w=w, h=high, z=z, cols=cols, rows=rows, **k)
def way(at, z, w=1.9, high=2.4, **k): return dict(kind="open", at=at, w=w, h=high, z=z, cols=k.pop("cols", 2 if w > 1.4 else 1), **k)
def blank(at, z, w=1.0, high=2.2, **k): return dict(kind="shut", at=at, w=w, h=high, z=z, cols=2 if w > 1.4 else 1, solid=k.pop("solid", "paint#4b4e50@0.25"), **k)
def roll(at, z, w=3.0, high=3.2, **k): return dict(kind="roll", at=at, w=w, h=high, z=z, **k)
def rolled(at, z, w=3.0, high=3.2, **k): return dict(kind="rolled", at=at, w=w, h=high, z=z, **k)
def louvres(at, w, high, z, **k): return dict(kind="louvre", at=at, w=w, h=high, z=z, **k)
def hole(at, w, high, z, **k): return dict(kind="hole", at=at, w=w, h=high, z=z, **k)


def minus(s0, s1, z0, z1, q):
    """A rectangle of wall without the opening q (s0, z0, s1, z1)."""
    if not q or q[1] >= z1 - 1e-6 or q[3] <= z0 + 1e-6 or q[0] >= s1 or q[2] <= s0: return [(s0, s1, z0, z1)]
    a, b = max(z0, q[1]), min(z1, q[3])
    return [r for r in ((s0, q[0], z0, z1), (q[2], s1, z0, z1), (q[0], q[2], z0, a), (q[0], q[2], b, z1)) if r[1] - r[0] > 1e-4 and r[3] - r[2] > 1e-4]


def cuts(L, here, pitch, side=0.3):
    """Panels along a wall: one round every opening, the rest in even pieces."""
    marks = []; s = 0.0; here = sorted(here, key=lambda o: o["at"])
    for i, o in enumerate(here):
        lo = max(s, o["at"] - o["w"] / 2 - side); hi = min(L, o["at"] + o["w"] / 2 + side)
        if i + 1 < len(here): hi = min(hi, max(o["at"] + o["w"] / 2 + 0.05, (o["at"] + o["w"] / 2 + here[i + 1]["at"] - here[i + 1]["w"] / 2) / 2))
        if o["at"] - o["w"] / 2 < lo - 1e-6 or o["at"] + o["w"] / 2 > hi + 1e-6: raise ValueError(f"opening at {o['at']:.2f} does not fit between {lo:.2f} and {hi:.2f} of {L:.2f}")
        if lo - s < 0.35: lo = s
        if L - hi < 0.35: hi = L
        marks.append((s, lo, None)); marks.append((lo, hi, o)); s = hi
    marks.append((s, L, None)); out = []
    for lo, hi, o in marks:
        if hi - lo < 0.02: continue
        n = 1 if o else max(1, math.ceil((hi - lo) / pitch - 0.08)); out += [(lo + (hi - lo) * i / n, lo + (hi - lo) * (i + 1) / n, o) for i in range(n)]
    return out


def slats(m, s0, s1, z0, z1, y, material, pitch=0.16, back=True):
    """Fixed louvre blades in a frame, seen from outdoors."""
    n = max(2, round((z1 - z0) / pitch)); e = (z1 - z0) / n
    for i in range(n): m.face([(s0, y, z0 + e * i), (s1, y, z0 + e * i), (s1, y - 0.09, z0 + e * (i + 1.15)), (s0, y - 0.09, z0 + e * (i + 1.15))], material, (0, 1, 0.5))
    if back: m.upright([(s0, z0), (s1, z0), (s1, z1), (s0, z1)], y - 0.1, "paint#17181a@0.2", -1)


def curtain(m, s0, s1, z0, z1, y, material, both=True):
    """The ribbed curtain of a roller door."""
    n = max(1, round((z1 - z0) / 0.24)); e = (z1 - z0) / n
    for i in range(n):
        a = z0 + e * i
        for lo, hi, d in ((a, a + e * 0.8, 0.0), (a + e * 0.8, a + e, -0.018)): m.upright([(s0, lo), (s1, lo), (s1, hi), (s0, hi)], y + d, material)
    if both: m.upright([(s0, z0), (s1, z0), (s1, z1), (s0, z1)], y - 0.045, material, -1)


class Walls:
    """The outer walls of one volume. `ring` is [(name, corner), ...] clockwise; `spec` maps a name to its openings or to a dict
    with `open` and any of tiers, skins, inner, cope, none. `tiers` are (low, high, storey); `skins` and `inner` are bands
    (low, high, material, how far it stands out)."""

    def __init__(self, h, name, ring, spec, tiers, skins, inner, thick=0.3, build="metalSheet", cope=None, pitch=3.6, reveal=None, frame=BRONZE, inside=True):
        self.h, self.name, self.faces = h, name, {}; n = len(ring); pts = [p for _, p in ring]
        if area2(pts) > 0: raise ValueError(f"{name}: outline must run clockwise")
        for i, (edge, a) in enumerate(ring):
            b, z, w = pts[(i + 1) % n], pts[i - 1], pts[(i + 2) % n]; s = spec.get(edge, []); s = s if isinstance(s, dict) else {"open": s}
            turn = lambda p, q, r: (q[0] - p[0]) * (r[1] - q[1]) - (q[1] - p[1]) * (r[0] - q[0]); e0, e1 = (0.0 if turn(z, a, b) < 0 else 1.0), (0.0 if turn(a, b, w) < 0 else 1.0)
            f = Facade(h.kit, f"{name}.{edge}", a, b); self.faces[edge] = f; f.ends = (e0, e1)
            if s.get("none"): continue
            self.run(f, s.get("open", []), s.get("tiers", tiers), s.get("skins", skins), s.get("inner", inner), s.get("thick", thick), s.get("build", build), s.get("cope", cope), s.get("pitch", pitch), s.get("reveal", reveal), frame, inside)

    def run(self, f, openings, tiers, skins, inner, thick, build, cope, pitch, reveal, frame, inside, indoor=False, supports=None, kind="wall"):
        h, L, (e0, e1), done = self.h, f.length, f.ends, 0; f.thick = thick; f.tiers = tiers
        for k, (lo, hi, storey) in enumerate(tiers):
            here = [o for o in openings if o["z"] >= lo - 1e-6 and o["z"] + o["h"] <= hi + 1e-6]; done += len(here); row = cuts(L, here, pitch)
            for i, (s0, s1, o) in enumerate(row):
                a, b = s0 - (thick * e0 if i == 0 else 0), s1 + (thick * e1 if i == len(row) - 1 else 0); q = (o["at"] - o["w"] / 2, o["z"], o["at"] + o["w"] / 2, o["z"] + o["h"]) if o else None
                p = f.panel(f"{f.name}.{k}.{i}", a, b, lo, hi, build, thick, storey, kind=kind, opening=q, supports=supports); m = f.mesh(p, indoor); m2 = f.mesh(p, True) if inside else m
                for z0, z1, mat, out, *_ in skins:
                    z0, z1 = max(z0, lo), min(z1, hi)
                    if z1 - z0 < 1e-3: continue
                    u, v = a - (out if i == 0 and not e0 else 0), b + (out if i == len(row) - 1 and not e1 else 0); mat = mat((s0 + s1) / 2, i) if callable(mat) else mat
                    for r in minus(u, v, z0, z1, q): m.upright([(r[0], r[2]), (r[1], r[2]), (r[1], r[3]), (r[0], r[3])], out, mat)
                    if out > 0.004 and z1 < hi - 1e-3: m.quad((u, 0, z1 + out * 0.4), (v, 0, z1 + out * 0.4), (v, out, z1), (u, out, z1), mat, (0, 0.3, 1))
                    if q:
                        g0, g1 = max(z0, q[1]), min(z1, q[3]); rm = o.get("reveal", reveal) or mat
                        if g1 - g0 > 1e-3: [m.quad((s, -thick, g0), (s, out, g0), (s, out, g1), (s, -thick, g1), rm, (n_, 0, 0)) for s, n_ in ((q[0], 1), (q[2], -1))]
                        if z0 <= q[3] <= z1 and q[3] > z0: m.quad((q[0], -thick, q[3]), (q[2], -thick, q[3]), (q[2], out, q[3]), (q[0], out, q[3]), rm, (0, 0, -1))
                        if z0 <= q[1] < z1: m.quad((q[0], -thick, q[1]), (q[2], -thick, q[1]), (q[2], out, q[1]), (q[0], out, q[1]), o.get("ledge", rm if o["kind"] in ("window", "louvre") else SLAB), (0, 0, 1))
                for z0, z1, mat in inner:
                    z0, z1 = max(z0, lo), min(z1, hi); mat = mat((s0 + s1) / 2, i) if callable(mat) else mat
                    if z1 - z0 > 1e-3: [m2.upright([(r[0], r[2]), (r[1], r[2]), (r[1], r[3]), (r[0], r[3])], -thick, mat, -1) for r in minus(a, b, z0, z1, q)]
                if cope and k == len(tiers) - 1:
                    u, v = a - (0.06 if i == 0 and not e0 else 0), b + (0.06 if i == len(row) - 1 and not e1 else 0); m.box((u, -thick - 0.05, hi), (v, 0.06, hi + 0.08), cope, ("" if i == 0 else "x- ") + ("" if i == len(row) - 1 else "x+")); m.upright([(u, hi - 0.1), (v, hi - 0.1), (v, hi), (u, hi)], 0.06, cope); m.quad((u, 0, hi - 0.1), (v, 0, hi - 0.1), (v, 0.06, hi - 0.1), (u, 0.06, hi - 0.1), cope, (0, 0, -1))
                if o: self.fill(f, p, m, m2, o, q, storey, thick, frame, f"{f.name}.{k}.{i}")
        if done != len(openings): raise ValueError(f"{f.name}: {len(openings) - done} openings cross a joint between tiers")
        if indoor: return
        for z0, z1, mat, out, *_ in skins: h.shell.append((f, max(z0, tiers[0][0]), min(z1, tiers[-1][1]), out, mat(0, 0) if callable(mat) else mat))
        for o in openings:
            if o["w"] * o["h"] > 3: h.shell.append((f, o["z"], o["z"] + o["h"], 0.08, "paint#4e5356@0.2" if o["kind"] in ("window", "open") else "paint#6d6f70@0.2", o["at"] - o["w"] / 2, o["at"] + o["w"] / 2))

    def fill(self, f, p, m, m2, o, q, storey, thick, frame, name):
        kind, deep, frame = o["kind"], o.get("deep", 0.12), o.get("frame", frame); c, w, top = o["at"], o["w"] / 2, q[3]; arch = Arch(c, w, top, "flat")
        if kind == "hole": return
        if kind == "open": halls.ajar(m, arch, q[1], -deep, o["cols"], frame, o.get("pane", lab.GLASS), o.get("solid")); return
        if kind == "roll":  # wound up: the coil under its hood, the tracks and the last of the curtain
            y = -thick - 0.02; m2.box((q[0] - 0.12, y - 0.42, top - 0.02), (q[2] + 0.12, y, top + 0.42), o.get("hood", ZINC)); m2.box((q[2] + 0.12, y - 0.32, top + 0.02), (q[2] + 0.36, y - 0.06, top + 0.34), CHAR)
            for s in (q[0] - 0.09, q[2] + 0.01): m2.box((s, y - 0.07, q[1]), (s + 0.08, y, top), STEEL, "z-")
            m.box((q[0], -thick + 0.02, top - 0.12), (q[2], -thick + 0.07, top), o.get("solid", ZINC), "z+ x- x+")
            for s in (q[0] - 0.03, q[2] + 0.03):  # guards against lorries
                if o.get("guards", True): m.tube((s + (0.12 if s > c else -0.12), 0.28, q[1] - 0.15), (s + (0.12 if s > c else -0.12), 0.28, q[1] + 1.05), 0.075, YELLOW, 8)
            return
        if kind == "louvre":
            g = f.panel(name + "l", q[0], q[2], q[1], q[3], "metalSheet", 0.1, storey, kind="window", out=-deep + 0.02); mm = f.mesh(g); slats(mm, q[0] + 0.05, q[2] - 0.05, q[1] + 0.05, q[3] - 0.05, -deep, o.get("solid", ZINC))
            for lo, hi in (((q[0], q[1]), (q[0] + 0.05, q[3])), ((q[2] - 0.05, q[1]), (q[2], q[3])), ((q[0] + 0.05, q[1]), (q[2] - 0.05, q[1] + 0.05)), ((q[0] + 0.05, q[3] - 0.05), (q[2] - 0.05, q[3]))): mm.box((lo[0], -deep - 0.1, lo[1]), (hi[0], -deep + 0.02, hi[1]), o.get("solid", ZINC), "y-")
            return
        if kind == "rolled":
            g = f.panel(name + "d", q[0], q[2], q[1], q[3], "rollDoor", 0.1, storey, kind="door", out=-deep); mm = f.mesh(g); curtain(mm, q[0], q[2], q[1], q[3], -deep, o.get("solid", ZINC)); mm.box((c - 0.12, -deep, q[1] + 0.75), (c + 0.12, -deep + 0.04, q[1] + 0.8), BLACK, "y-"); return
        door = kind == "shut"; g = f.panel(name + ("d" if door else "w"), q[0], q[2], q[1], q[3], o.get("build", "metalDoor" if door else "glass"), 0.1, storey, kind="door" if door else "window", out=-deep); lab.glaze(f.mesh(g), arch, q[1], -deep, o["cols"], o.get("rows", 1), frame, o.get("pane", lab.GLASS), door, o.get("blind", 0), o.get("solid"))
        if o.get("hood"): m.box((q[0] - 0.15, 0, top + 0.05), (q[2] + 0.15, 0.7, top + 0.13), o["hood"], "y-")

    def at(self, edge, s, z=2.0):
        """The wall panel at a place of an edge, to hang things on, and its facade."""
        f = self.faces[edge]; own = [p for p in self.h.kit.panels if p.name.startswith(f.name + ".") and p.kind == "wall"]
        return f, min(own, key=lambda p: max(0, abs(z - p.center[2]) - p.props["size"][1] / 2) * 100 + max(0, abs((p.center[0] - f.a[0]) * f.dir[0] + (p.center[1] - f.a[1]) * f.dir[1] - s) - p.props["size"][0] / 2))

    def mesh(self, edge, s, z=2.0): f, p = self.at(edge, s, z); return f.mesh(p)


def iwall(h, name, a, b, tiers, openings, left, right, thick=0.2, build="drywall", pitch=3.6, ends=(0.0, 0.0), base="paint#3a3634@0.2", frame=BRONZE, supports=None, kind="wall"):
    """A thick inner wall with any openings. `left` and `right` are the bands (low, high, material) seen from its left and its right."""
    w = Walls.__new__(Walls); w.h, w.name, w.faces = h, name, {}; l = math.dist(a, b); n = (-(b[1] - a[1]) / l * thick / 2, (b[0] - a[0]) / l * thick / 2); f = Facade(h.kit, name, (a[0] + n[0], a[1] + n[1]), (b[0] + n[0], b[1] + n[1])); f.ends = ends; w.faces["w"] = f; low = tiers[0][0]
    w.run(f, openings, tiers, [*[(z0, z1, m, 0.0) for z0, z1, m in left]], right, thick, build, None, pitch, None, frame, True, True, supports, kind)
    if base:
        for p in h.kit.panels:
            if p.name.startswith(name + ".0.") and p.kind == kind:
                s = (p.center[0] - f.a[0]) * f.dir[0] + (p.center[1] - f.a[1]) * f.dir[1]; u, v = s - p.props["size"][0] / 2, s + p.props["size"][0] / 2; o = p.props.get("opening"); m = f.mesh(p, True); runs = [(u, s + o[0]), (s + o[2], v)] if o and p.center[2] + o[1] < low + 0.05 else [(u, v)]
                for x, y in runs: m.upright([(x, low), (y, low), (y, low + 0.12), (x, low + 0.12)], 0.015, base); m.upright([(x, low), (y, low), (y, low + 0.12), (x, low + 0.12)], -thick - 0.015, base, -1)
    return w


def begin(folder, looks=None):
    """A Hall with the lists that this kit adds."""
    h = Hall(folder, looks); h.shell, h.lids = [], []; h.kit.far.append(lambda m: distant(h, m)); return h


def distant(h, m):
    """The outer skins and the roofs in one face each, for anyone far away."""
    for f, z0, z1, out, mat, *q in h.shell:
        s0, s1 = q or (0, f.length)
        if (z1 - z0) * (s1 - s0) > 2.0: m.quad(f.point(s0, out, z0), f.point(s1, out, z0), f.point(s1, out, z1), f.point(s0, out, z1), mat, (-f.dir[1], f.dir[0], 0))
    for ring, z, mat in h.lids: m.face([(x, y, z) for x, y in ring], mat(*ring[0]) if callable(mat) else mat, (0, 0, 1))


def flat_roof(h, name, rects, z, storey, over, under=None, holes=(), thick=0.25, step=4.4, build="steelDeck", supports=None):
    made = plate(h, name, rects, z, thick, build, storey, over, under, holes, kind="roof", shown=True, step=step, supports=supports)
    for r in rects: h.lids.append(([(r[0], r[1]), (r[2], r[1]), (r[2], r[3]), (r[0], r[3])] if isinstance(r[0], (int, float)) else list(r), z + 0.03, over))
    return made


def girder(m, a, b, deep=0.55, material=CHAR, pitch=1.1):
    """A steel lattice beam whose top chord runs from a to b."""
    n = max(2, round(math.dist(a, b) / pitch)); low = lambda p: (p[0], p[1], p[2] - deep); at = lambda t: tuple(a[i] + (b[i] - a[i]) * t for i in range(3)); side = unit(cross3((b[0] - a[0], b[1] - a[1], b[2] - a[2]), (0, 0, 1)))
    m.beam(a, b, 0.1, 0.07, material, caps=False); m.beam(low(a), low(b), 0.1, 0.07, material, caps=False)
    for i in range(n): p, q = at(i / n), at((i + 1) / n); m.beam(low(p) if i % 2 else p, q if i % 2 else low(q), 0.045, 0.045, material, up=side, caps=False)


# ---- Steel to walk on.

def fence(h, name, a, b, storey, high=1.05, material=YELLOW, toe=True, supports=None, set_=None, posts=1.5, kind="rail"):
    """A tube railing from a to b, which may slope: posts, two rails and a toe board."""
    l = math.dist(a[:2], b[:2]); yaw = math.atan2(b[1] - a[1], b[0] - a[0]); lo, hi = min(a[2], b[2]), max(a[2], b[2]); mid = ((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (lo + hi + high) / 2); tall = hi - lo + high; n = max(1, round(l / posts)); z = lambda s: a[2] + (b[2] - a[2]) * (s / l + 0.5) - mid[2]
    p = h.kit.panel(name, kind, "railing", mid, yaw, 0, (l, tall, 0.06), storey, supports=supports, set=set_, outline=None if hi - lo < 0.01 else [-l / 2, z(-l / 2), l / 2, z(l / 2), l / 2, z(l / 2) + high, -l / 2, z(-l / 2) + high]); m = p.mesh(None, True)
    for i in range(n + 1): s = min(max(-l / 2 + l * i / n, -l / 2 + 0.03), l / 2 - 0.03); m.tube((s, 0, z(s)), (s, 0, z(s) + high), 0.021, material, 5, caps=False)
    for e in (high, high * 0.52): m.tube((-l / 2, 0, z(-l / 2) + e), (l / 2, 0, z(l / 2) + e), 0.021, material, 5, caps=False)
    if toe:
        for o in (1, -1): m.face([(-l / 2, 0.004 * o, z(-l / 2)), (l / 2, 0.004 * o, z(l / 2)), (l / 2, 0.004 * o, z(l / 2) + 0.12), (-l / 2, 0.004 * o, z(-l / 2) + 0.12)], material, (0, o, 0))
    return p


def grate(h, name, x0, y0, x1, y1, z, storey, supports=None, over="steel#5c5f61@0.35", step=3.4, set_=None, edge="steel#46494b@0.25"):
    """A walkway of bar grating on channels: thin, so that one sees it is steel."""
    made = []; along = x1 - x0 >= y1 - y0; n = max(1, math.ceil((x1 - x0 if along else y1 - y0) / step - 0.05))
    for i in range(n):
        r = (x0 + (x1 - x0) * i / n, y0, x0 + (x1 - x0) * (i + 1) / n, y1) if along else (x0, y0 + (y1 - y0) * i / n, x1, y0 + (y1 - y0) * (i + 1) / n)
        p = h.kit.slab(f"{name}.{i}", *r, z, 0.1, "steelDeck", storey, over, over, supports=supports[i] if isinstance(supports, (list, tuple)) else supports, set=set_); m = p.box_mesh(True); h.inside.floors.append((*r, z, p)); made.append(p); a, b, c, d = r
        for u, v in (((a, b), (c, b)), ((c, d), (a, d)), ((c, b), (c, d)), ((a, d), (a, b))): m.quad((*u, z - 0.18), (*v, z - 0.18), (*v, z + 0.01), (*u, z + 0.01), edge, ((v[1] - u[1]), (u[0] - v[0]), 0))
        k = max(1, round((c - a if along else d - b) / 0.42))
        for j in range(k):  # bearing bars seen from above and below
            s = (a if along else b) + (j + 0.5) * ((c - a if along else d - b) / k); q = [(s - 0.09, b), (s + 0.09, b), (s + 0.09, d), (s - 0.09, d)] if along else [(a, s - 0.09), (c, s - 0.09), (c, s + 0.09), (a, s + 0.09)]
            for o in (1, -1): m.face([(*e, z + 0.003 if o > 0 else z - 0.103) for e in q], "steel#77797a@0.4", (0, 0, o))
    return made


def stair_to(h, name, foot, head, wide, storey, supports=None, rails=(1, -1), tread="steel#6b6e70@0.3", side=CHAR, set_=None):
    """An open steel flight with tube rails."""
    p = h.inside.stairs(name, foot, head, wide, storey, tread, side, under=side, build="steelDeck", stringer=side, supports=supports); d = math.dist(foot[:2], head[:2]); n = (-(head[1] - foot[1]) / d, (head[0] - foot[0]) / d)
    for o in rails: e = o * (wide / 2 - 0.03); fence(h, f"{name}.r{o}", (foot[0] + n[0] * e, foot[1] + n[1] * e, foot[2] + 0.1), (head[0] + n[0] * e, head[1] + n[1] * e, head[2] + 0.02), storey, 0.98, toe=False, supports=p.name)
    return p


def post(h, name, x, y, z0, z1, storey, r=0.07, material=CHAR, set_=None, supports=None): return column(h, name, x, y, z0, z1, storey, r, material, square=True, build="steelColumn", set_=set_, supports=supports)


# ---- Pipes, tanks and machines. `m` is any mesh in building axes unless a function makes its own panel.

def pipe(m, points, r, material, sides=8, joints=True, band=None):
    """A run of pipe through points with a collar at every bend."""
    for a, b in zip(points, points[1:]): m.tube(a, b, r, material, sides, caps=False)
    if joints:
        for i, p in enumerate(points): d = unit(tuple((points[i + 1] if i + 1 < len(points) else p)[k] - (p if i + 1 < len(points) else points[i - 1])[k] for k in range(3))); m.tube(add(p, mul(d, -r * 1.1)), add(p, mul(d, r * 1.1)), r * 1.22, material, sides)
    if band:  # a coloured ring that says what runs in it
        for a, b in zip(points, points[1:]):
            l = math.dist(a, b)
            if l > 1.2: d = unit(tuple(b[k] - a[k] for k in range(3))); c = tuple((a[k] + b[k]) / 2 for k in range(3)); m.tube(add(c, mul(d, -0.12)), add(c, mul(d, 0.12)), r * 1.05, band, sides, caps=False)


def wheel(m, c, d, r=0.16, material="paint#a8281e@0.2", stem=0.2):
    """A gate valve's hand wheel on its stem, looking along d."""
    d = unit(d); m.tube(c, add(c, mul(d, stem)), 0.02, STEEL, 5, caps=False); u = unit(cross3(d, (0, 0, 1) if abs(d[2]) < 0.9 else (1, 0, 0))); v = cross3(d, u); o = add(c, mul(d, stem)); ring = [add(o, add(mul(u, r * math.cos(i * math.pi / 4)), mul(v, r * math.sin(i * math.pi / 4)))) for i in range(8)]
    for a, b in zip(ring, ring[1:] + ring[:1]): m.tube(a, b, 0.014, material, 4, caps=False)
    for i in (0, 2): m.beam(ring[i], ring[i + 4], 0.02, 0.02, material, up=d, caps=False)


def gauge(m, c, out, r=0.07):
    """A round dial facing `out`."""
    out = unit(out); u = unit(cross3((0, 0, 1), out)); v = cross3(out, u); e = add(c, mul(out, 0.05)); m.tube(c, e, r, BLACK, 10); ring = [add(add(e, mul(out, 0.002)), add(mul(u, r * 0.86 * math.cos(i * math.pi / 5)), mul(v, r * 0.86 * math.sin(i * math.pi / 5)))) for i in range(10)]; m.face(ring, "paint#ece8dc@0.05", out); m.beam(add(e, mul(out, 0.004)), add(add(e, mul(out, 0.004)), add(mul(u, r * 0.5), mul(v, r * 0.4))), 0.01, 0.002, "paint#a8281e@0", up=out)


def pump(h, name, F, u, v, z, storey, colour="paint#2f6a94@0.25", set_=None):
    """A centrifugal pump and its motor on a plinth, 1.5 m long."""
    def draw(m, w, d, t):
        b = -t / 2; m.box((-w / 2, -d / 2, b), (w / 2, d / 2, b + 0.18), SLAB, "z-"); m.box((-w / 2 + 0.08, -d / 2 + 0.12, b + 0.18), (w / 2 - 0.08, d / 2 - 0.12, b + 0.25), CHAR, "z-"); y = b + 0.52
        m.tube((-0.05, 0, y), (0.62, 0, y), 0.19, colour, 12); [m.box((0.05 + i * 0.09, -0.2, y - 0.2), (0.07 + i * 0.09, 0.2, y + 0.2), colour) for i in range(5)]; m.box((0.12, -0.1, y + 0.18), (0.38, 0.1, y + 0.32), colour); m.tube((-0.32, 0, y), (-0.05, 0, y), 0.05, STEEL, 8); m.box((-0.26, -0.13, b + 0.25), (-0.1, 0.13, y + 0.14), YELLOW, "z-")
        m.tube((-0.52, 0, y), (-0.3, 0, y), 0.27, colour, 14); m.tube((-0.7, 0, y), (-0.52, 0, y), 0.11, colour, 10); m.tube((-0.41, 0.1, y + 0.1), (-0.41, 0.1, t / 2), 0.09, colour, 10); m.tube((-0.41, 0.1, t / 2 - 0.04), (-0.41, 0.1, t / 2), 0.15, colour, 10); gauge(m, (-0.41, -0.02, y + 0.3), (0, -1, 0))
    return solid(h, name, F, u, v, z, 1.5, 0.75, 1.05, storey, "metalSheet", draw=draw, set_=set_)


def vessel(h, name, x, y, z, r, high, storey, material=WHITE, legs=0.35, domed=True, words=None, set_=None, sides=16, level=False):
    """An upright round tank on legs, with a man-way, bands and a gauge glass."""
    p = h.kit.panel(name, "parapet", "metalSheet", (x, y, z + high / 2), 0, 0, (2 * r * 0.92, high, 2 * r * 0.92), storey, set=set_); m = p.mesh((x, y, z), True); top = high - (r * 0.35 if domed else 0)
    m.lathe([(r * 0.3, legs * 0.8), (r, legs + r * 0.15), (r, top), *([(r * 0.8, top + r * 0.22), (r * 0.3, high), (0.0, high)] if domed else [(0.0, top)])], (0, 0, 0), material, sides)
    for i in range(4): a = math.pi / 4 + i * math.pi / 2; m.beam((r * 0.8 * math.cos(a), r * 0.8 * math.sin(a), 0), (r * 0.8 * math.cos(a), r * 0.8 * math.sin(a), legs + r * 0.2), 0.08, 0.08, CHAR, up=(1, 0, 0), caps=False)
    for e in (legs + r * 0.3, (legs + top) / 2, top - 0.08): m.tube((0, 0, e), (0, 0, e + 0.05), r + 0.012, STEEL, sides, caps=False)
    if level: m.tube((0, -r - 0.05, legs + 0.3), (0, -r - 0.05, top - 0.2), 0.02, "paint#7fb0a8@0!0.1", 6); [m.tube((0, -r, e), (0, -r - 0.05, e), 0.03, STEEL, 6) for e in (legs + 0.3, top - 0.2)]
    if words: small(m, words, (0, -r - 0.02, (legs + top) / 2 + 0.35), 0.16, BLACK, (1, 0, 0), fit=r * 1.1)
    return p


def basin(h, name, x, y, z, r, high, storey, wall="paint#3f7f86@0.2", water="paint#33565a@0.05", level=0.85, set_=None, sides=20, inside=True):
    """A round open tank with a rolled rim: one panel, its water a little below the brim."""
    p = h.kit.panel(name, "parapet", "metalSheet", (x, y, z + high / 2), 0, 0, (2 * r * 0.9, high, 2 * r * 0.9), storey, set=set_); m = p.mesh((x, y, z), inside); m.lathe([(r, 0), (r, high - 0.06), (r + 0.05, high - 0.04), (r + 0.05, high), (r - 0.04, high), (r - 0.04, high * level)], (0, 0, 0), wall, sides); m.face([((r - 0.03) * math.cos(2 * math.pi * i / sides), (r - 0.03) * math.sin(2 * math.pi * i / sides), high * level) for i in range(sides)], water, (0, 0, 1))
    for i in range(6): a = i * math.pi / 3 + 0.2; c, s = math.cos(a), math.sin(a); m.beam(((r + 0.02) * c, (r + 0.02) * s, 0.02), ((r + 0.02) * c, (r + 0.02) * s, high - 0.05), 0.07, 0.04, wall, up=(c, s, 0), caps=False)
    return p


def rack(h, name, F, u, v, z, storey, w=2.4, d=0.6, high=2.1, fill="stores", seed=1, set_=None, shelves=4, colour="paint#3c5c7c@0.25", build="metalSheet"):
    """Open shelves with things on them, seen from both sides. `fill` picks what: stores, paint, glass, props, parts, books, food."""
    r = random.Random(seed)
    def draw(m, w, d, t):
        b = -t / 2
        for x in (-w / 2 + 0.025, w / 2 - 0.025):
            for y in (-d / 2 + 0.025, d / 2 - 0.025): m.box((x - 0.025, y - 0.025, b), (x + 0.025, y + 0.025, t / 2), colour, "z- z+")
        for i in range(shelves):
            e = b + 0.1 + i * (t - 0.12) / (shelves - (0 if i < shelves - 1 else 0)) ; m.box((-w / 2, -d / 2, e - 0.035), (w / 2, d / 2, e), PLY if fill in ("paint", "props") else STEEL); room = (t - 0.12) / shelves - 0.08; stock(m, r, -w / 2 + 0.06, w / 2 - 0.06, -d / 2 + 0.04, d / 2 - 0.04, e, room, fill)
    return solid(h, name, F, u, v, z, w, d, high, storey, build, draw=draw, set_=set_)


def stock(m, r, x0, x1, y0, y1, e, room, fill):
    """One shelf of goods."""
    x = x0; d = y1 - y0
    while x < x1 - 0.1:
        if r.random() < 0.13: x += r.uniform(0.1, 0.35); continue
        if fill == "paint": k = 0.17; [m.lathe([(0.08, 0), (0.08, 0.19), (0.0, 0.19)], (x + 0.09, y0 + 0.1 + j * 0.2, e), r.choice(("steel#a2a4a5@0.2", "paint#d7d3c8@0.2", "paint#8c2f27@0.2", "paint#2f5577@0.2")), 7) for j in range(int(d / 0.2)) if r.random() < 0.85]; x += k + 0.02; continue
        if fill == "glass":
            k = r.choice((0.1, 0.14, 0.18)); t = min(room, k * r.uniform(1.4, 2.4)); c = (x + k / 2, (y0 + y1) / 2 + r.uniform(-0.08, 0.08), e); liquid = r.choice(("paint#b99a55@0.05", "paint#8fa08a@0.05", "paint#c4b98a@0.05", "paint#7f8f92@0.05")); m.lathe([(k * 0.46, 0), (k * 0.46, t * 0.78), (k * 0.36, t * 0.86), (0.0, t * 0.86)], c, liquid, 8); m.lathe([(k * 0.38, t * 0.86), (k * 0.38, t), (0.0, t)], c, r.choice((BLACK, "steel#9a9c9e@0.2", "paint#8c2f27@0.1")), 8)
            if r.random() < 0.6: m.upright([(x + k * 0.22, e + t * 0.25), (x + k * 0.78, e + t * 0.25), (x + k * 0.78, e + t * 0.55), (x + k * 0.22, e + t * 0.55)], c[1] - k * 0.465, "paint#e9e4d4@0.1", -1)
            x += k + 0.015; continue
        if fill == "parts" : k = r.choice((0.2, 0.28)); t = min(room, 0.16); mat = r.choice(("paint#a8281e@0.2", "paint#2f5577@0.2", YELLOW, "paint#50565a@0.2")); [m.box((x, y, e), (x + k, y + d * 0.44, e + t), mat, "z-") for y in (y0, y1 - d * 0.44)]; x += k + 0.02; continue
        k = r.uniform(0.18, 0.5) if fill != "food" else r.uniform(0.1, 0.24); k = min(k, x1 - x); t = min(room, r.uniform(0.12, 0.42)); y = r.uniform(0, max(0, d * 0.2)); kind = r.random()
        if kind < 0.62: mat = r.choice(("canvas#8b6b43@0.25", "canvas#9c7c50@0.25", "paint#3f4a52@0.25", "paint#7b7d78@0.25", "paint#5d6a50@0.25")); m.box((x, y0 + y, e), (x + k, y1 - 0.02, e + t), mat, "z-"); m.upright([(x + k * 0.3, e + t * 0.4), (x + k * 0.7, e + t * 0.4), (x + k * 0.7, e + t * 0.7), (x + k * 0.3, e + t * 0.7)], y0 + y - 0.002, "paint#e6e1d2@0.1", -1)
        elif kind < 0.85: q = min(k / 2, d / 2, 0.15); m.lathe([(q, 0), (q, t * 0.9), (q * 0.7, t), (0.0, t)], (x + q, (y0 + y1) / 2, e), r.choice(("paint#8c2f27@0.25", "steel#8b8d8f@0.2", "paint#2d4d3a@0.25")), 9); k = 2 * q
        else: m.box((x, y0 + 0.05, e), (x + k, y1 - 0.05, e + t * 0.35), r.choice(("lumber#8b734b@0.4", "canvas#6d6a4c@0.4")), "z-")
        x += k + r.uniform(0.01, 0.06)


def drum(m, x, y, z, material="paint#2f5577@0.3", lying=None, r=0.29, high=0.88):
    if lying is not None: a = (x - math.cos(lying) * high / 2, y - math.sin(lying) * high / 2, z + r); m.tube(a, (x + math.cos(lying) * high / 2, y + math.sin(lying) * high / 2, z + r), r, material, 12); return
    m.lathe([(r, 0), (r, high * 0.33), (r + 0.015, high * 0.34), (r, high * 0.36), (r, high * 0.66), (r + 0.015, high * 0.67), (r, high * 0.69), (r, high), (r - 0.03, high), (r - 0.03, high - 0.03), (0.0, high - 0.03)], (x, y, z), material, 12)


def pallet(m, F, u, v, z, load=None, high=0.8, seed=1):
    """A pallet, empty or with sacks, boxes or cans."""
    r = random.Random(seed); [F.box(m, (u - 0.6, v - 0.5 + i * 0.22, z + 0.11), (u + 0.6, v - 0.38 + i * 0.22, z + 0.13), TIMBER) for i in range(5)]; [F.box(m, (u + x - 0.05, v - 0.5, z), (u + x + 0.05, v + 0.5, z + 0.11), "lumber#8f6f48@0.4", "z- z+") for x in (-0.55, 0, 0.55)]
    if load == "sacks":
        for k in range(max(1, round(high / 0.16))):
            for i in range(3): a = u - 0.58 + i * 0.39 + r.uniform(-0.02, 0.02); F.box(m, (a, v - 0.46 + r.uniform(-0.03, 0.03), z + 0.13 + k * 0.16), (a + 0.37, v + 0.46, z + 0.28 + k * 0.16), ("canvas#c7bfa8@0.3", "canvas#bdb49b@0.35")[(i + k) % 2], "z-")
    elif load: [F.box(m, (u - 0.56 + i * 0.57, v - 0.46 + j * 0.47, z + 0.13), (u - 0.02 + i * 0.57, v - 0.02 + j * 0.47, z + 0.13 + high * r.choice((0.55, 0.8, 1.0))), load, "z-") for i in range(2) for j in range(2)]


def extinguisher(m, F, u, v, z):
    """On its hook on the wall at v, seen from -v, under a red sign."""
    c = F(u, v - 0.1, z + 0.75); m.lathe([(0.0, 0), (0.075, 0.01), (0.08, 0.42), (0.04, 0.5), (0.02, 0.52)], c, "paint#a8201b@0.1", 8); F.box(m, (u - 0.06, v - 0.13, z + 1.27), (u + 0.05, v - 0.07, z + 1.31), BLACK); F.box(m, (u - 0.1, v - 0.012, z + 1.75), (u + 0.1, v, z + 2.0), "paint#a8201b@0.05", "y+"); small(m, "FIRE", F(u, v - 0.013, z + 1.84), 0.06, "paint#ece7da@0.05", F.way(1, 0), fit=0.18)


def board(m, F, u, v, z, w, high, words, field=WHITE, ink=BLACK, size=0.12, low=1.5):
    """A plain sign on the wall at v, seen from -v."""
    F.box(m, (u - w / 2, v - 0.02, z + low), (u + w / 2, v, z + low + high), field, "y+"); n = len(words)
    for i, t in enumerate(words): small(m, t, F(u, v - 0.021, z + low + high * (1 - (i + 0.5) / n) - min(size, high / n * 0.6) / 2), min(size, high / n * 0.6), ink, F.way(1, 0), fit=w - 0.06)


def tools(m, F, u, v, z, w=2.4, high=1.1, seed=1, low=1.1):
    """A board of hand tools with their painted shadows."""
    r = random.Random(seed); F.box(m, (u - w / 2, v - 0.025, z + low), (u + w / 2, v, z + low + high), "osb#a98a5c@0.25", "y+"); x = u - w / 2 + 0.12; q = lambda a, b, lo, hi, mat, d=0.045: F.box(m, (a, v - d, z + low + lo), (b, v - 0.027, z + low + hi), mat, "y+")
    while x < u + w / 2 - 0.2:
        k = r.randrange(6); top = high - 0.1 - r.uniform(0, 0.15)
        if k == 0: q(x, x + 0.03, top - 0.32, top, "lumber#a5743f@0.2"); q(x - 0.05, x + 0.09, top - 0.02, top + 0.03, STEEL); x += 0.2
        elif k == 1: q(x, x + 0.045, top - 0.28, top, "steel#a4a7a9@0.15"); q(x - 0.015, x + 0.06, top - 0.04, top + 0.03, "steel#a4a7a9@0.15"); x += 0.14
        elif k == 2: q(x, x + 0.1, top - 0.1, top, "lumber#8b5a2f@0.2"); q(x + 0.02, x + 0.5, top - 0.13, top - 0.02, "steel#b3b6b8@0.1", 0.032); x += 0.62
        elif k == 3: q(x, x + 0.035, top - 0.12, top, r.choice(("paint#a8281e@0.1", YELLOW))); q(x + 0.012, x + 0.022, top - 0.3, top - 0.12, STEEL); x += 0.1
        elif k == 4: q(x, x + 0.3, top - 0.06, top, "paint#c2521d@0.15"); q(x + 0.13, x + 0.17, top - 0.3, top - 0.06, STEEL); x += 0.4
        else: q(x, x + 0.16, top - 0.03, top, STEEL); q(x, x + 0.03, top - 0.2, top, STEEL); q(x + 0.13, x + 0.16, top - 0.12, top, STEEL); x += 0.26


def flat_duct(m, a, b, w=0.7, high=0.5, material=ZINC, hang=None):
    """A sheet-metal duct with flanged joints; `hang` is the height of the ceiling its rods go to."""
    m.beam(a, b, w, high, material); l = math.dist(a, b); n = max(1, round(l / 1.6)); d = unit(tuple(b[i] - a[i] for i in range(3)))
    for i in range(1, n):
        c = tuple(a[k] + (b[k] - a[k]) * i / n for k in range(3)); m.beam(add(c, mul(d, -0.02)), add(c, mul(d, 0.02)), w + 0.06, high + 0.06, material)
        if hang and i % 2: s = unit(cross3(d, (0, 0, 1))); [m.beam(add(c, mul(s, o * (w / 2 + 0.04))), (c[0] + s[0] * o * (w / 2 + 0.04), c[1] + s[1] * o * (w / 2 + 0.04), hang), 0.014, 0.014, STEEL, up=(1, 0, 0), caps=False) for o in (1, -1)]


def round_duct(m, points, r=0.22, material=ZINC):
    pipe(m, points, r, material, 12)
    for a, b in zip(points, points[1:]):
        l = math.dist(a, b); d = unit(tuple(b[i] - a[i] for i in range(3)))
        for i in range(1, max(1, round(l / 1.2))): c = tuple(a[k] + (b[k] - a[k]) * i / round(l / 1.2) for k in range(3)); m.tube(add(c, mul(d, -0.012)), add(c, mul(d, 0.012)), r + 0.012, material, 12, caps=False)


def highbay(h, x, y, z, circuit, candela=1500, radius=13, color="#ffe9c8", drop=0.5, on=True, light=True):
    """A bell lamp on a rod under the roof at z."""
    m = h.inside.above(x, y, z - 2.5); m.tube((x, y, z - drop), (x, y, z), 0.012, STEEL, 4, caps=False); m.lathe([(0.24, -0.26), (0.2, -0.12), (0.08, 0.0), (0.05, 0.08), (0.0, 0.08)], (x, y, z - drop), "steel#7d8284@0.15", 10); m.face([(x + 0.21 * math.cos(i * math.pi / 5), y + 0.21 * math.sin(i * math.pi / 5), z - drop - 0.24) for i in range(10)], "paint#fff3da@0!0.8" if on else "paint#8d8a80@0", (0, 0, -1))
    if light: h.kit.light((x, y, z - drop - 0.5), color, candela, radius, circuit)


def tube_lamp(h, x, y, z, circuit, along="x", long=1.3, candela=520, radius=8, color="#f3f0df", light=True, hang=0.0):
    """A pair of fluorescent tubes on a tray."""
    m = h.inside.above(x, y, z - 2.0); a, b = (long / 2, 0.09) if along == "x" else (0.09, long / 2); z -= hang; m.box((x - a, y - b, z - 0.05), (x + a, y + b, z), "paint#d4d1c8@0.15", "z+")
    if hang: [m.beam((x + o * a * 0.7 * (along == "x"), y + o * b * 0.7 * (along != "x"), z), (x + o * a * 0.7 * (along == "x"), y + o * b * 0.7 * (along != "x"), z + hang), 0.01, 0.01, STEEL, up=(1, 0, 0), caps=False) for o in (1, -1)]
    for o in (-0.045, 0.045): c = (x, y + o) if along == "x" else (x + o, y); m.box((c[0] - (a - 0.04 if along == "x" else 0.014), c[1] - (0.014 if along == "x" else b - 0.04), z - 0.082), (c[0] + (a - 0.04 if along == "x" else 0.014), c[1] + (0.014 if along == "x" else b - 0.04), z - 0.052), "paint#f7f4e6@0!0.8", "z+")
    if light: h.kit.light((x, y, z - 0.4), color, candela, radius, circuit)


def wall_lamp(h, m, F, u, v, z, circuit="yard", candela=900, radius=11, light=True):
    """A shaded lamp over a door, on the wall at v seen from -v."""
    F.box(m, (u - 0.14, v - 0.06, z - 0.08), (u + 0.14, v, z + 0.14), CHAR, "y+"); F.box(m, (u - 0.16, v - 0.3, z + 0.06), (u + 0.16, v - 0.06, z + 0.12), CHAR); m.face([F(u - 0.13, v - 0.28, z + 0.058), F(u + 0.13, v - 0.28, z + 0.058), F(u + 0.13, v - 0.08, z + 0.058), F(u - 0.13, v - 0.08, z + 0.058)], "paint#ffe9bd@0!0.7", (0, 0, -1))
    if light: h.kit.light(F(u, v - 0.6, z - 0.1), "#ffd9a0", candela, radius, circuit)


def sconce(h, walls, edge, s, z, circuit="yard", **k):
    """wall_lamp on the outside of a wall made by Walls."""
    f, p = walls.at(edge, s, z); wall_lamp(h, f.mesh(p, False, "lamp"), Frame(s, 0, math.pi), 0, 0, z, circuit, light=False)
    h.kit.light(f.point(s, 0.6, z - 0.1), "#ffd9a0", k.get("candela", 900), k.get("radius", 11), circuit)


def outer(walls, edge, s, z=2.0):
    """The mesh of an outer wall, and the frame in it of somebody who looks from outdoors: u to their right, -v toward them."""
    f, p = walls.at(edge, s, z); return f.mesh(p, False, "sign"), Frame(s, 0, math.pi)


def cable(m, points, r=0.012, material=BLACK):
    for a, b in zip(points, points[1:]): m.beam(a, b, r * 2, r * 2, material, caps=False)


def coil(m, x, y, z, r=0.22, material=BLACK, turns=3):
    """A coil of cable or hose on the floor."""
    for k in range(turns): m.lathe([(r - 0.02, k * 0.035), (r + 0.015, k * 0.035 + 0.018), (r - 0.02, k * 0.035 + 0.036)], (x + 0.01 * k, y, z), material, 12); m.lathe([(r - 0.05, k * 0.035 + 0.036), (r - 0.05, k * 0.035)], (x + 0.01 * k, y, z), material, 12)


def heap(h, name, ring, z, high, material, storey=0, seed=1, set_=None, steps=2):
    """A loose pile over a convex outline: low panels in steps to climb, under one rough surface."""
    r = random.Random(seed); cx, cy = sum(p[0] for p in ring) / len(ring), sum(p[1] for p in ring) / len(ring); xs, ys = [p[0] for p in ring], [p[1] for p in ring]; first = None
    for k in range(steps):
        t = 1 - (k + 0.45) / steps * 0.8; e = high * (k + 1) / steps * 0.92; w, d = (max(xs) - min(xs)) * t * 0.86, (max(ys) - min(ys)) * t * 0.86; p = h.kit.panel(f"{name}.{k}", "floor", "slab", (cx, cy, z + e / 2 - 0.1), 0, 0, (w, d, e + 0.2), storey, set=set_); first = first or p
    n = 16; at = lambda t: (lambda a: (cx + math.cos(a) * 1, cy + math.sin(a)))(t)
    def reach(a):  # from the middle to the outline
        best = 9e9; c, s = math.cos(a), math.sin(a)
        for (x0, y0), (x1, y1) in zip(ring, ring[1:] + ring[:1]):
            det = c * (y1 - y0) - s * (x1 - x0)
            if abs(det) < 1e-9: continue
            t = ((x0 - cx) * (y1 - y0) - (y0 - cy) * (x1 - x0)) / det; q = ((x0 - cx) * s - (y0 - cy) * c) / det
            if t > 0 and -1e-6 <= q <= 1 + 1e-6: best = min(best, t)
        return best
    rows = []
    for j in range(6):
        t = 1 - j / 5; e = high * (1 - t ** 1.6); rows.append([(cx + math.cos(2 * math.pi * i / n) * reach(2 * math.pi * i / n) * t, cy + math.sin(2 * math.pi * i / n) * reach(2 * math.pi * i / n) * t, z + e + (r.uniform(-0.09, 0.09) if 0 < j < 5 else -0.05 if j == 0 else 0)) for i in range(n)])
    rows = [q + q[:1] for q in rows]; first.mesh((0, 0, 0)).grid(rows, material, (0, 0, 1)); return first


# ---- Ground and yard.

def skirt(h, name, near, far, over=WORN, thick=0.3, storey=0, set_=None):
    """Paving that runs from one line of points to another, bent to the ground: two flat triangles for each step."""
    for i, (a, b, c, d) in enumerate(zip(near, near[1:], far[1:], far)):
        for t, tri in (("a", (a, b, c)), ("b", (a, c, d))):
            u = tuple(tri[1][k] - tri[0][k] for k in range(3)); v = tuple(tri[2][k] - tri[0][k] for k in range(3)); n = cross3(u, v)
            if math.sqrt(sum(q * q for q in n)) < 0.02: continue
            n = unit(n); n = n if n[2] > 0 else mul(n, -1)
            if n[0] ** 2 + n[1] ** 2 < 1e-7: tri = [tri[0], tri[1], add(tri[2], (0, 0, 0.004))]
            for p in h.kit.slope(f"{name}.{i}{t}", list(tri), "slab", storey, over, step=(99, 99), thickness=thick, kind="floor", back=None): h.kit.sheets.pop(); p.props.update({"set": set_} if set_ else {})


def rooftop(h, name, x, y, z, w=2.4, d=1.7, high=1.35, storey=2, turn=0.0, supports=None, set_=None, fans=1):
    """An air handler on its curb: louvres on the long sides, a fan on top."""
    def draw(m, w, d, t):
        b = -t / 2; m.box((-w / 2 + 0.1, -d / 2 + 0.1, b), (w / 2 - 0.1, d / 2 - 0.1, b + 0.25), "paint#8d8f8c@0.4", "z-"); m.box((-w / 2, -d / 2, b + 0.25), (w / 2, d / 2, t / 2 - 0.08), "paint#cfcdc4@0.35"); m.box((-w / 2 - 0.03, -d / 2 - 0.03, t / 2 - 0.08), (w / 2 + 0.03, d / 2 + 0.03, t / 2 - 0.04), ZINC)
        for o in (1, -1):
            for i in range(5): e = b + 0.42 + i * 0.13; m.upright([(-w / 2 + 0.15, e), (w * 0.05, e), (w * 0.05, e + 0.06), (-w / 2 + 0.15, e + 0.06)], (d / 2 + 0.004) * o, "paint#4c4f50@0.3", o)
            m.upright([(w * 0.12, b + 0.36), (w / 2 - 0.12, b + 0.36), (w / 2 - 0.12, t / 2 - 0.2), (w * 0.12, t / 2 - 0.2)], (d / 2 + 0.004) * o, "paint#c2c0b6@0.4", o); m.box((w * 0.16, (d / 2) * o - 0.03 * (o < 0), b + 0.75), (w * 0.2, (d / 2) * o + 0.03 * (o > 0), b + 0.9), BLACK)
        for i in range(fans): x0 = -w / 4 + (w / 2) * (i + 0.5 - fans / 2 + 0.5) / max(1, fans); r = min(0.55, d * 0.36); m.lathe([(r, 0), (r, 0.12), (r - 0.05, 0.12), (r - 0.05, 0.02)], (x0, 0, t / 2 - 0.04), ZINC, 14); m.face([(x0 + (r - 0.05) * math.cos(k * math.pi / 7), (r - 0.05) * math.sin(k * math.pi / 7), t / 2 + 0.0) for k in range(14)], "paint#2a2c2e@0.3", (0, 0, 1)); m.beam((x0 - r, 0, t / 2 + 0.07), (x0 + r, 0, t / 2 + 0.07), 0.03, 0.02, ZINC); m.beam((x0, -r, t / 2 + 0.07), (x0, r, t / 2 + 0.07), 0.03, 0.02, ZINC)
    p = h.kit.panel(name, "parapet", "metalSheet", (x, y, z + high / 2), turn, 0, (w, high, d), storey, supports=supports, set=set_); draw(p.mesh(None), w, d, high); h.kit.far.append(lambda m: m.box((x - w / 2, y - d / 2, z), (x + w / 2, y + d / 2, z + high), "paint#cfcdc4@0.35", "z-")) if abs(turn) < 0.01 and not set_ else None; return p


def outdoor(h, name, x, y, z, w, d, high, draw, turn=0.0, build="metalSheet", set_=None, kind="parapet"):
    """A thing in the yard: like `solid`, but drawn as part of the outside."""
    p = h.kit.panel(name, kind, build, (x, y, z + high / 2), turn, 0, (w, high, d), 0, set=set_); draw(p.mesh(None), w, d, high); return p


def wheel_(m, c, r=0.4, w=0.26, sides=12):
    """A tyre whose axle runs along x."""
    m.tube((c[0] - w / 2, c[1], c[2]), (c[0] + w / 2, c[1], c[2]), r, "paint#1a1a1b@0.4", sides); [m.tube((c[0] + o * w / 2, c[1], c[2]), (c[0] + o * (w / 2 + 0.01), c[1], c[2]), r * 0.55, "steel#8f9294@0.3", 8) for o in (1, -1)]


def lorry(h, name, x, y, z, turn=0.0, box="paint#dcd9d0@0.25", cab="paint#dcd9d0@0.2", words=None, open_=True, set_=None):
    """A box lorry, 7 m long, its nose toward -y before the turn: the cab, a floor to walk in on, and three sides. The tail ramp is down."""
    G = Frame(x, y, turn)
    def draw(m, w, d, t):
        b = -t / 2; m.box((-w / 2, -d / 2 + 0.75, b + 0.45), (w / 2, d / 2, t / 2), cab, "z-"); m.box((-w / 2 + 0.03, -d / 2, b + 0.45), (w / 2 - 0.03, -d / 2 + 0.75, b + 1.2), cab, "y+"); gl = "paint#23292c@0.03"
        m.face([(-w / 2 + 0.12, -d / 2 + 0.7, b + 1.22), (w / 2 - 0.12, -d / 2 + 0.7, b + 1.22), (w / 2 - 0.15, -d / 2 + 0.745, t / 2 - 0.12), (-w / 2 + 0.15, -d / 2 + 0.745, t / 2 - 0.12)], gl, (0, -1, 0.2)); m.box((-w / 2 + 0.2, -d / 2 - 0.02, b + 0.62), (w / 2 - 0.2, -d / 2, b + 1.0), BLACK, "y+"); m.box((-w / 2, -d / 2 - 0.08, b + 0.35), (w / 2, -d / 2 + 0.1, b + 0.55), CHAR)
        for s in (-1, 1): m.quad((s * (w / 2 + 0.004), -d / 2 + 0.9, b + 1.25), (s * (w / 2 + 0.004), d / 2 - 0.25, b + 1.25), (s * (w / 2 + 0.004), d / 2 - 0.25, t / 2 - 0.2), (s * (w / 2 + 0.004), -d / 2 + 1.05, t / 2 - 0.2), gl, (s, 0, 0)); m.tube((s * (w / 2 - 0.3), -d / 2 - 0.03, b + 0.82), (s * (w / 2 - 0.3), -d / 2 - 0.02, b + 0.82), 0.1, "paint#e8e6da@0.05", 8); wheel_(m, (s * (w / 2 - 0.15), 0, b + 0.42), 0.42)
    c = G(0, -2.6); outdoor(h, f"{name}.cab", *c, z, 2.1, 1.9, 2.25, draw, turn, set_=set_); W, L0, L1, F0, T = 1.15, -1.55, 3.5, 0.95, 3.15
    def flat(tag, u0, v0, u1, v1, e0, e1, kind, out):
        c = G((u0 + u1) / 2, (v0 + v1) / 2); p = h.kit.panel(f"{name}.{tag}", kind, "metalSheet" if kind != "floor" else "steelDeck", (*c, z + (e0 + e1) / 2), turn, 0, (u1 - u0, v1 - v0, e1 - e0) if kind in ("floor", "roof") else (u1 - u0, e1 - e0, v1 - v0), 0, set=set_, supports=None if tag == "bed" else f"{name}.bed"); m = p.mesh(None); m.box((-(u1 - u0) / 2, -(v1 - v0) / 2, -(e1 - e0) / 2), ((u1 - u0) / 2, (v1 - v0) / 2, (e1 - e0) / 2), out); return p, m
    p, m = flat("bed", -W, L0, W, L1, F0 - 0.14, F0, "floor", "planks#8a7250@0.4"); [m.box((s * 0.5 - 0.06, -(L1 - L0) / 2, -0.3), (s * 0.5 + 0.06, (L1 - L0) / 2, -0.07), CHAR) for s in (-1, 1)]; [wheel_(m, (s * (W - 0.18), (L1 - L0) / 2 - 1.35, -(F0 - 0.07) + 0.42), 0.42) for s in (-1, 1)]
    for s, tag in ((-1, "l"), (1, "r")):
        p, m = flat(tag, *(sorted((s * W, s * (W - 0.05)))[0], L0), *(sorted((s * W, s * (W - 0.05)))[1], L1), F0, T, "wall", box); q = (T - F0) / 2; m.box((-0.03, (L1 - L0) / 2 - 0.06, -q), (0.03, (L1 - L0) / 2, q), ZINC)
        if words:
            for i, t in enumerate(words): m.text(t, (s * 0.027, 0, 0.25 - i * 0.55), 0.42 if i == 0 else 0.22, "paint#501214@0.1", 0.004, right=(0, s, 0), fit=L1 - L0 - 0.6)
    flat("front", -W + 0.05, L0, W - 0.05, L0 + 0.05, F0, T, "wall", box); flat("top", -W, L0, W, L1, T, T + 0.05, "roof", box)
    if open_: a, e = G(0, L1 + 2.35), G(0, L1); h.street.ramp((*a, z + 0.02), (*e, z + F0), 1.3, "steel#7d8083@0.35", 0.08, set_=set_)
    else: flat("doors", -W + 0.05, L1 - 0.05, W - 0.05, L1, F0, T, "door", box)
    return G


def skip(h, name, x, y, z, turn=0.0, w=1.9, d=1.35, colour="paint#3a5a44@0.4", lid=True, set_=None):
    """A steel bin on castors with a split plastic lid."""
    def draw(m, w, d, t):
        b = -t / 2; f = [(-w / 2, -d / 2 + 0.12, b + 0.14), (w / 2, -d / 2 + 0.12, b + 0.14), (w / 2, d / 2, b + 0.14), (-w / 2, d / 2, b + 0.14)]; g = [(-w / 2, -d / 2, t / 2 - 0.25), (w / 2, -d / 2, t / 2 - 0.25), (w / 2, d / 2, t / 2), (-w / 2, d / 2, t / 2)]
        for i in range(4): j = (i + 1) % 4; m.face([f[i], f[j], g[j], g[i]], colour, ((0, -1, 0), (1, 0, 0), (0, 1, 0), (-1, 0, 0))[i])
        for i in range(1, 5): x_ = -w / 2 + w * i / 5; m.beam((x_, -d / 2 + 0.1, b + 0.14), (x_, -d / 2 - 0.02, t / 2 - 0.25), 0.05, 0.05, colour, up=(0, 1, 0), caps=False)
        [m.box((s * (w / 2 + 0.06) - 0.06, -0.3, b + 0.75), (s * (w / 2 + 0.06) + 0.06, 0.3, b + 0.88), colour) for s in (-1, 1)]; m.face(g, "paint#26282a@0.4", (0, -0.2, 1)) if lid else m.face([(p[0], p[1], p[2] - 0.35) for p in g], "canvas#6a6458@0.5", (0, 0, 1)); m.beam((0, -d / 2, t / 2 - 0.24), (0, d / 2, t / 2 + 0.01), 0.05, 0.03, BLACK)
        for x_ in (-w / 2 + 0.2, w / 2 - 0.2): m.tube((x_ - 0.03, -d / 2 + 0.3, b + 0.08), (x_ + 0.03, -d / 2 + 0.3, b + 0.08), 0.08, BLACK, 8); m.tube((x_ - 0.03, d / 2 - 0.2, b + 0.08), (x_ + 0.03, d / 2 - 0.2, b + 0.08), 0.08, BLACK, 8)
    return outdoor(h, name, x, y, z, w, d, 1.35, draw, turn, set_=set_)


def picnic(h, name, x, y, z, turn=0.0, top="paint#7a5a3c@0.35", set_=None):
    """A park table with its two benches."""
    def draw(m, w, d, t):
        e = t / 2
        for i in range(5): y_ = -0.37 + i * 0.152; m.box((-w / 2, y_, e - 0.04), (w / 2, y_ + 0.14, e), top)
        for s in (-1, 1):
            for i in range(2): y_ = s * (0.62 + i * 0.14) - 0.065; m.box((-w / 2, y_, -e + 0.41), (w / 2, y_ + 0.13, -e + 0.45), top)
        for x_ in (-w / 2 + 0.3, w / 2 - 0.3): m.beam((x_, -0.62, -e), (x_, -0.2, e - 0.04), 0.05, 0.09, CHAR, up=(1, 0, 0), caps=False); m.beam((x_, 0.62, -e), (x_, 0.2, e - 0.04), 0.05, 0.09, CHAR, up=(1, 0, 0), caps=False); m.beam((x_, -0.8, -e + 0.37), (x_, 0.8, -e + 0.37), 0.05, 0.07, CHAR)
    p = h.kit.panel(name, "parapet", "woodPost", (x, y, z + 0.38), turn, 0, (1.8, 0.76, 0.8), 0, set=set_); draw(p.mesh(None), 1.8, 0.8, 0.76); return p


def cone(m, x, y, z): m.box((x - 0.17, y - 0.17, z), (x + 0.17, y + 0.17, z + 0.03), BLACK, "z-"); m.lathe([(0.13, 0.03), (0.075, 0.3)], (x, y, z), SAFETY, 8); m.lathe([(0.075, 0.3), (0.055, 0.42)], (x, y, z), WHITE, 8); m.lathe([(0.055, 0.42), (0.025, 0.62), (0.0, 0.62)], (x, y, z), SAFETY, 8)


def stand_on(h, x, y, z=None):
    """The outside mesh of the paving under a point, for small things that lie about."""
    near = [p for p in h.kit.panels if p.kind == "floor" and p.props["storey"] == 0 and "set" not in p.props and not any(i for _, i, _ in p.meshes) and p.meshes]
    p = min(near, key=lambda p: (lambda q: max(0, abs(q[0]) - p.props["size"][0] / 2) + max(0, abs(q[1]) - p.props["size"][1] / 2))(p.local((x, y, p.center[2])))); return Turned(p)


class Turned:
    """Draws in building axes on a panel that is turned or tilted, by moving every point into its frame."""
    def __init__(self, p): self.p, self.m = p, p.mesh(None, False, "loose")
    def __getattr__(self, name):
        real = getattr(self.m, name); p, m = self.p, self.m
        def call(*a, **k):
            from kit import Mesh
            t = Mesh(p.kit); getattr(t, name)(*a, **k); o = p.local((0, 0, 0)); way_ = lambda n: sub3(p.local(n), o)
            for mat, (pos, nor, idx) in t.parts.items(): P_, N_, I_ = m._part(mat); base = len(P_); P_.extend(p.local(q) for q in pos); N_.extend(way_(n) for n in nor); I_.extend(base + i for i in idx)
        return call if callable(real) else real


def sub3(a, b): return (a[0] - b[0], a[1] - b[1], a[2] - b[2])


# ---- What carries what.

def pieces(h, prefix, x0=-1e9, y0=-1e9, x1=1e9, y1=1e9):
    """The panels whose name starts so and whose middle lies in this rectangle."""
    return [p for p in h.kit.panels if p.name.startswith(prefix) and x0 <= p.center[0] <= x1 and y0 <= p.center[1] <= y1]


def rest(panels, on, need=None):
    """Says what these panels rest on, where the compiler would guess the wall beside them. `on` is a list of panels or a function of the panel."""
    for p in panels:
        names = [q if isinstance(q, str) else q.name for q in (on(p) if callable(on) else on)]
        if not names: raise ValueError(f"{p.name} rests on nothing")
        p.props["supports"] = ",".join(names)
        if need is not None: p.props["need"] = need


def nearest(panels, p, n): return sorted(panels, key=lambda q: math.dist(q.center[:2], p.center[:2]))[:n]


def daylight(h, more=()):
    """Boxes over every window and way through the outer skin, for the leak test: what is left over is a real hole."""
    out = [list(q) for q in more]
    for p in h.kit.panels:
        q = p.props.get("opening")
        if not q or p.kind not in ("wall", "partition"): continue
        c, s = math.cos(p.yaw), math.sin(p.yaw); d = p.props["size"][2] / 2 + 0.12; pts = [(p.center[0] + x * c - y * s, p.center[1] + x * s + y * c) for x in (q[0] - 0.05, q[2] + 0.05) for y in (-d, d)]
        out.append([round(v, 2) for v in (min(a for a, _ in pts), min(b for _, b in pts), p.center[2] + q[1] - 0.05, max(a for a, _ in pts), max(b for _, b in pts), p.center[2] + q[3] + 0.05)])
    return out
