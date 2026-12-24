"""Masonry fronts with openings that may run through several tiers, segmental arches, steel sash with small panes, and plain decks."""
import math

from halls import cells
from kit import Arch

SASH, PANE = "paint#39423c@0.35", "glass#8f9f9c"


def rnd(seed):
    """The same numbers every time."""
    n = seed * 7919 + 13
    while True: n = (n * 1103515245 + 12345) % 2147483648; yield (n >> 8) % 10007 / 10007


class Front:
    """A wall from a to b with outdoors on its left. `tiers` are heights from the foot up, `cuts` the joints along it. Holes are given for the whole
    front and divided among the tiers they cross."""

    def __init__(self, kit, name, a, b, tiers, storeys, cuts=None, pitch=3.7, thick=0.45, build="brick", out="brickOld#7d4f3d@0.5", into=None, dado=None, floors=(), holes=(), mitre=(0, 0), step=None, supports=None):
        self.kit, self.thick, self.out, self.stuff = kit, thick, out, build
        from kit import Facade
        f = self.f = Facade(kit, name, a, b, *mitre); n = max(1, round(f.length / pitch)); cuts = cuts or [f.length * i / n for i in range(n + 1)]; self.cuts, self.panels, self.name = cuts, {}, name
        into = into or out
        for k, (z0, z1) in enumerate(zip(tiers, tiers[1:])):
            for i, (s0, s1) in enumerate(zip(cuts, cuts[1:])):
                here = [h for h in holes if s0 <= h["at"] < s1 and h["sill"] < z1 - 0.01 and h["sill"] + h["h"] > z0 + 0.01]
                if len(here) > 1: raise ValueError(f"{name}.{k}.{i} has two holes")
                self.bay(k, i, s0, s1, z0, z1, storeys[k], here[0] if here else None, into, dado, floors, i == 0, i == len(cuts) - 2, supports, k == len(tiers) - 2)
        for h in holes:
            if not any(s0 <= h["at"] < s1 for s0, s1 in zip(cuts, cuts[1:])): raise ValueError(f"{name}: hole at {h['at']} is off the wall")

    def mesh(self, k, i, inside=False): return self.f.mesh(self.panels[k, i], inside)

    def at(self, s, k=0):
        """The mesh of the panel at s metres along, in tier k."""
        i = max(i for i, c in enumerate(self.cuts[:-1]) if c <= s + 1e-6); return self.mesh(k, i)

    def name_at(self, s, k=0): return self.panels[k, max(i for i, c in enumerate(self.cuts[:-1]) if c <= s + 1e-6)].name

    def bay(self, k, i, s0, s1, z0, z1, storey, h, into, dado, floors, first, last, supports, top):
        f, t = self.f, self.thick; arch = sill = box = None
        if h:
            c, w = h["at"], h["w"] / 2
            if c - w < s0 + 0.04 or c + w > s1 - 0.04: raise ValueError(f"{self.name}: hole at {c} runs past its wall {s0:.2f} to {s1:.2f}")
            sill, crown = max(z0, h["sill"]), min(z1, h["sill"] + h["h"]); rise = h.get("rise", 0); mine = h["sill"] + h["h"] <= z1 + 0.01
            arch = Arch(c, w, crown - rise, "seg", rise, 10) if rise and mine else Arch(c, w, crown, "flat"); box = (c - w, sill, c + w, crown)
        p = f.panel(f"{self.name}.{k}.{i}", s0, s1, z0, z1, self.stuff, t, storey, opening=box, supports=supports); self.panels[k, i] = p
        m, m2 = f.mesh(p), f.mesh(p, True); e0, e1 = t * f.mitre0 if first else 0, t * f.mitre1 if last else 0
        m.pierced(s0, s1, z0, z1, 0, self.out, arch, sill)
        levels = [z for z in floors if z0 - 0.01 <= z < z1] if dado else []
        m2.pierced(s0 + e0, s1 - e1, z0, z1, -t, into, arch, sill, -1)
        for z in levels:  # a painted dado at every floor
            for u, v in ([(s0 + e0, s1 - e1)] if not h or sill > z + 1.5 or crown <= z else [(s0 + e0, box[0]), (box[2], s1 - e1)]):
                if v - u > 0.05: m2.upright([(u, z), (v, z), (v, z + 1.45), (u, z + 1.45)], -t - 0.006, dado, -1); m2.box((u, -t - 0.02, z + 1.45), (v, -t, z + 1.51), "paint#3c3a35@0.4", "y+ x- x+")
        if top: m.quad((s0, 0, z1), (s1, 0, z1), (s1, -t, z1), (s0, -t, z1), self.out, (0, 0, 1))
        if not h: return
        reveal = h.get("reveal", self.out); pts = arch.at()
        for s, n in ((box[0], 1), (box[2], -1)): m.quad((s, 0, sill), (s, -t, sill), (s, -t, pts[0][1]), (s, 0, pts[0][1]), reveal, (n, 0, 0))
        lift = sill + (0.005 if h.get("door") or not h.get("ledge_out", True) else 0)  # clear of the floor beside it
        if sill == h["sill"]: m.quad((box[0], 0, lift), (box[2], 0, lift), (box[2], -t, lift), (box[0], -t, lift), h.get("ledge", "stucco#c9bb9d@0.5"), (0, 0, 1))
        if mine:
            for a, b in zip(pts, pts[1:]): m.quad((a[0], 0, a[1]), (b[0], 0, b[1]), (b[0], -t, b[1]), (a[0], -t, a[1]), reveal, (c - (a[0] + b[0]) / 2, 0, -1))
            if h.get("ring", True) and rise:  # a double course of headers
                big = Arch(c, w + 0.0, crown - rise, "seg", rise, 10).at(-0.27); m.band([(x, z) for x, z in big], pts, 0, 0.035, h.get("arch", "brickRed#6b3f31@0.45"), joints=0)
                x, z = pts[len(pts) // 2]; m.box((x - 0.11, 0, z), (x + 0.11, 0.07, z + 0.36), "stucco#cdbf9f@0.45", "y-")
            elif h.get("lintel"): m.box((box[0] - 0.22, 0, crown), (box[2] + 0.22, 0.03, crown + 0.26), h["lintel"], "y-")
        if sill == h["sill"] and h.get("ledge_out", True) and not h.get("door"): m.box((box[0] - 0.1, 0, sill - 0.13), (box[2] + 0.1, 0.09, sill), "stucco#c9bb9d@0.5", "y-")
        fill = h.get("fill", "sash")
        if fill == "sash":
            q = f.panel(f"{p.name}w", box[0], box[2], sill, crown, "glass", 0.08, storey, kind="window", out=-h.get("deep", 0.2)); sash(f.mesh(q), arch, sill, -h.get("deep", 0.2), seed=len(self.kit.panels), **h.get("sash", {}))
        elif callable(fill): fill(self, p, arch, box, storey)

    def pier(self, s, z0, z1, wide=0.62, deep=0.13, material=None, cap=None, inside=False):
        """A flat pier over a joint, drawn on the panels it crosses."""
        material = material or self.out
        for (k, i), p in self.panels.items():
            lo, hi = p.center[2] - p.props["size"][1] / 2, p.center[2] + p.props["size"][1] / 2; c = self.cuts
            if not (c[i] - 1e-6 <= s < c[i + 1] - 1e-6 or (i == len(c) - 2 and s >= c[i + 1] - 1e-6)) or hi <= z0 or lo >= z1: continue
            m = self.f.mesh(p, inside); a, b = max(lo, z0), min(hi, z1); y0, y1 = (0, deep) if not inside else (-self.thick - deep, -self.thick)
            m.box((s - wide / 2, y0, a), (s + wide / 2, y1, b), material, ("y-" if not inside else "y+") + ("" if a == z0 else " z-") + ("" if b == z1 else " z+"))
            if cap and b == z1: m.box((s - wide / 2 - 0.05, 0, z1 - 0.02), (s + wide / 2 + 0.05, deep + 0.05, z1 + 0.14), cap, "y-")

    def course(self, z, high, deep, material, tier=None, below=True):
        """A band of brick or stone along the whole front."""
        for (k, i), p in self.panels.items():
            lo, hi = p.center[2] - p.props["size"][1] / 2, p.center[2] + p.props["size"][1] / 2
            if not lo <= z < hi and not (z == hi and tier == k): continue
            f, n = self.f, len(self.cuts) - 2; f.mesh(p).sweep([(0, z), (deep, z), (deep, z + high), (0, z + high + 0.01)], self.cuts[i], self.cuts[i + 1], material, f.mitre0 if i == 0 else 0, f.mitre1 if i == n else 0)

    def corbels(self, z, material=None, step=0.42):
        """Brick teeth under the eaves."""
        for (k, i), p in self.panels.items():
            lo, hi = p.center[2] - p.props["size"][1] / 2, p.center[2] + p.props["size"][1] / 2
            if not lo < z <= hi: continue
            m = self.f.mesh(p); n = round((self.cuts[i + 1] - self.cuts[i]) / step); w = (self.cuts[i + 1] - self.cuts[i]) / n
            for j in range(n): m.box((self.cuts[i] + w * (j + 0.2), 0, z - 0.3), (self.cuts[i] + w * (j + 0.72), 0.09, z), material or self.out, "y- z+")


def sash(m, arch, sill, y, pane=(0.36, 0.46), frame=SASH, glass=PANE, seed=1, broken=0.05, board=0.02, vent=True):
    """A steel window of small panes. A few are missing, painted over or patched with board."""
    pts = arch.at(); x0, x1, spring = pts[0][0], pts[-1][0], pts[0][1]; crown = max(p[1] for p in pts); r = rnd(seed)
    nx, nz = max(2, round((x1 - x0) / pane[0])), max(1, round((crown - sill) / pane[1])); w, h = (x1 - x0) / nx, (crown - sill) / nz
    def top(x):
        if arch.kind == "flat": return spring
        big = (arch.half ** 2 + arch.rise ** 2) / (2 * arch.rise); return spring + arch.rise - big + math.sqrt(max(0, big * big - (x - arch.c) ** 2))
    for s, n in ((x0, 1), (x1, -1)): a, b = sorted((s, s + n * 0.045)); m.box((a, y - 0.06, sill), (b, y, spring), frame, "z- z+")
    m.box((x0, y - 0.06, sill), (x1, y, sill + 0.045), frame, "x- x+")
    for a, b in zip(pts, pts[1:]): m.beam((a[0], y - 0.03, a[1] - 0.022), (b[0], y - 0.03, b[1] - 0.022), 0.06, 0.045, frame, up=(0, 0, 1), caps=False)
    for i in range(1, nx): x = x0 + w * i; b = 0.011 if i % 2 else 0.017; m.box((x - b, y - 0.045, sill), (x + b, y - 0.012, top(x)), frame, "z- z+")
    for j in range(1, nz):
        z = sill + h * j; a, b = x0, x1
        if z > spring and arch.kind != "flat": big = (arch.half ** 2 + arch.rise ** 2) / (2 * arch.rise); q = math.sqrt(max(0, big * big - (z - spring - arch.rise + big) ** 2)); a, b = arch.c - q, arch.c + q
        m.box((a, y - 0.045, z - 0.011), (b, y - 0.012, z + 0.011), frame, "x- x+")
    if vent and nz > 4:  # the part that tilts, held open on a stay
        a, b, z0, z1 = x0 + w, x1 - w, sill + h * (nz - 3), sill + h * (nz - 1)
        if z1 < spring: [m.box((u, y - 0.05, z0), (v, y + 0.012, z1), frame, "z- z+") for u, v in ((a - 0.02, a + 0.02), (b - 0.02, b + 0.02))]; [m.box((a, y - 0.05, v - 0.02), (b, y + 0.012, v + 0.02), frame, "x- x+") for v in (z0, z1)]
    if broken + board == 0 and arch.kind != "flat": [m.upright([(x0, sill), (x1, sill), *pts[::-1]], y - 0.03, glass, o) for o in (1, -1)]; return  # one sheet up into the arch
    for j in range(nz):
        z0, z1 = sill + h * j, sill + h * (j + 1); run = x0
        for i in range(nx + 1):
            q = next(r) if i < nx else 0; odd = q < broken + board or i == nx or z1 > spring
            if not odd: continue
            u = x0 + w * i
            if u - run > 0.01: [m.upright([(run, z0), (u, z0), (u, z1), (run, z1)], y - 0.03, glass, o) for o in (1, -1)]
            if i < nx:
                v = u + w; a, b = min(z1, top(u + 0.001)), min(z1, top(v - 0.001)); ring = [(u, z0), (v, z0), (v, b), (u, a)] if min(a, b) > z0 + 0.01 else [(u, z0), (v, z0), (v, max(b, z0)), (u, max(a, z0))]
                if broken + board > q >= broken: [m.upright(ring, y - 0.03, "lumber#8d7a5c@0.5" if j % 2 else "paint#6d7568@0.5", o) for o in (1, -1)]
                elif q >= broken or z1 > spring and q >= broken: [m.upright(ring, y - 0.03, glass, o) for o in (1, -1)]
                run = v


def deck(b, name, ring, z, storey, over, under=None, thick=0.3, build="steelDeck", kind="roof", holes=(), step=4.6, inside=False, supports=None):
    """A flat roof or floor over any outline, known to the furniture as a ceiling."""
    made = []
    for i, r in enumerate(cells(ring, step, holes)):
        xs, ys = [p[0] for p in r], [p[1] for p in r]; x0, x1, y0, y1 = min(xs), max(xs), min(ys), max(ys)
        if x1 - x0 < 0.12 or y1 - y0 < 0.12: continue
        square = len(r) == 4 and all(min(abs(p[0] - x0), abs(p[0] - x1)) < 1e-3 and min(abs(p[1] - y0), abs(p[1] - y1)) < 1e-3 for p in r)
        p = b.kit.slab(f"{name}.{i}", x0, y0, x1, y1, z, thick, build, storey, over, None, kind=kind, outline=None if square else r, inside=inside, supports=supports)
        if under: p.mesh((0, 0, 0), True).face([(x, y, z - thick) for x, y in r], under, (0, 0, -1))
        b.floors.append((x0, y0, x1, y1, z, p)); made.append(p)
    return made
