"""Campus halls: storeyed blocks from a real outline, with bays, windows, doors, flat or tiled roofs, floors and stairs."""

import math

from inside import Inside, Looks
from kit import Arch, Facade, Kit, add, area2
from street import Street

MEMBRANE, COPING, FRAME = "membrane#9d5048@0.45", "stucco#d9d2c4@0.35", "paint#25282b@0.1"
WHITEWALL, VCT, GRID, OAKDOOR = "paint#e6e1d4@0.12", "tileFloor#c9c2b2@0.25", "ceilingTile#e4e1da@0.1", "planks#8d6540@0.1"
GLASS = "glass#93a4ad"


def cells(ring, step, holes=()):
    """Cuts any outline into convex pieces no bigger than about `step`, leaving rectangles (x0, y0, x1, y1) open."""
    ys = sorted({round(p[1], 3) for p in ring} | {round(v, 3) for h in holes for v in (h[1], h[3])})
    lines = [ys[0]]
    for a, b in zip(ys, ys[1:]):
        n = max(1, math.ceil((b - a) / step - 0.05)); lines += [a + (b - a) * (i + 1) / n for i in range(n)]
    out = []
    for y0, y1 in zip(lines, lines[1:]):
        if y1 - y0 < 0.02: continue
        mid = (y0 + y1) / 2; cross = []
        for (ax, ay), (bx, by) in zip(ring, ring[1:] + ring[:1]):
            if (ay > mid) != (by > mid):
                at = lambda y: ax + (bx - ax) * (y - ay) / (by - ay)
                cross.append((at(mid), at(y0), at(y1)))
        cross.sort()
        for (_, a0, a1), (_, b0, b1) in zip(cross[::2], cross[1::2]):
            marks = {0.0, 1.0}; wide = (b0 + b1 - a0 - a1) / 2
            for h in holes:
                if h[1] < mid < h[3]:
                    for v in (h[0], h[2]):
                        if (a0 + a1) / 2 < v < (b0 + b1) / 2: marks.add((v - (a0 + a1) / 2) / wide)
            marks = sorted(marks)
            for t0, t1 in zip(marks, marks[1:]):
                n = max(1, math.ceil((t1 - t0) * wide / step - 0.05))
                for i in range(n):
                    u, v = t0 + (t1 - t0) * i / n, t0 + (t1 - t0) * (i + 1) / n
                    piece = [(a0 + (b0 - a0) * u, y0), (a0 + (b0 - a0) * v, y0), (a1 + (b1 - a1) * v, y1), (a1 + (b1 - a1) * u, y1)]
                    piece = [p for i_, p in enumerate(piece) if math.dist(p, piece[i_ - 1]) > 0.01]
                    c = (sum(p[0] for p in piece) / len(piece), mid)
                    if len(piece) < 3 or any(h[0] < c[0] < h[2] and h[1] < c[1] < h[3] for h in holes): continue
                    out.append(piece)
    return out


class Hall:
    def __init__(self, folder, looks=None):
        self.kit = Kit(folder); self.inside = Inside(self.kit, looks or Looks(WHITEWALL, None, None, "paint#b9b0a0@0.1", OAKDOOR, "paint#3a3634@0.2")); self.street = Street(self.kit); self.blocks = {}

    def block(self, name, ring, levels, roof, wall, base, **more):
        self.blocks[name] = b = Block(self, name, ring, levels, roof, wall, base, **more)
        return b

    def finish(self):
        self.kit.far.append(self.far); self.kit.write()

    def far(self, m):
        """Plain volumes with window bands and the tiled sheets, for anyone more than 300 m away."""
        for b in self.blocks.values():
            wall = b.wall if isinstance(b.wall, (list, tuple)) else [b.wall]; top = b.roof + b.parapet
            for e, f in enumerate(b.facades):
                free = b.skip.get(e, -99)
                if free == 99 or f.length < 1.5: continue
                at = lambda s, d, z: f.point(s, d, z); out = (-f.dir[1], f.dir[0], 0); lo = max(b.base, free)
                tiers = [(lo, top, wall[-1])] if len(set(wall)) == 1 else [(max(lo, b.base if k == 0 else z), (b.levels + [top])[k + 1] if k < len(b.levels) - 1 else top, wall[min(k, len(wall) - 1)]) for k, z in enumerate(b.levels)]
                for z0, z1, mat in tiers:
                    if z1 > z0: m.quad(at(0, 0, z0), at(f.length, 0, z0), at(f.length, 0, z1), at(0, 0, z1), mat, out)
                for k, z in enumerate(b.levels):
                    if f.length > 9 and z >= free and any(q.name.startswith(f"{f.name}.{k}.") and q.kind == "window" for q in self.kit.panels): m.quad(at(1.2, 0.04, z + 1.35), at(f.length - 1.2, 0.04, z + 1.35), at(f.length - 1.2, 0.04, z + 2.45), at(1.2, 0.04, z + 2.45), "paint#5a5c5e@0.2", out)
            if b.rooftop:
                for piece in cells(b.ring, 60): m.face([(x, y, b.roof + 0.05) for x, y in piece], b.rooftop, (0, 0, 1))
        for corners, over, n in self.kit.sheets: m.face(corners, over, n)


class Block:
    """`ring` runs clockwise seen from above. `levels` are floor heights and `roof` the roof's. `style(edge, storey, i, n, s0, s1)`
    gives the opening of a bay, or None. `skip` maps an edge to the height below which it has no wall, and
    `only` maps an edge to the storeys that have one."""

    def __init__(self, hall, name, ring, levels, roof, wall, base, style=lambda *a: None, pitch=3.6, thick=0.4, build="brick", parapet=0.45, skip=None, first=0,
                 plinth=None, only=None, floors=True, holes=None, rooftop=MEMBRANE, coping=COPING, rooms=True, over=VCT, under=GRID, band=None, soffit=None, wells=()):
        if area2(ring) > 0: raise ValueError(f"{name}: outline must run clockwise")
        self.hall, self.kit, self.name, self.ring, self.levels, self.roof, self.wall, self.thick, self.build = hall, hall.kit, name, ring, levels, roof, wall, thick, build
        skip = skip or {}; self.facades, self.first = [], first; self.skip, self.base, self.parapet, self.rooftop = skip, base, parapet, rooftop
        tops = levels[1:] + [roof + parapet]
        for e, (a, b) in enumerate(zip(ring, ring[1:] + ring[:1])):
            turn = lambda p, q, r: (q[0] - p[0]) * (r[1] - q[1]) - (q[1] - p[1]) * (r[0] - q[0])
            z = ring[e - 1]; w = ring[(e + 2) % len(ring)]
            half = lambda p, q, r: math.tan(math.atan2(-turn(p, q, r), (q[0] - p[0]) * (r[0] - q[0]) + (q[1] - p[1]) * (r[1] - q[1])) / 2)  # 1 at a square corner, -1 inside one
            f = Facade(self.kit, f"{name}.e{e}", a, b, half(z, a, b), half(a, b, w)); self.facades.append(f)
            free = skip.get(e, -99)
            if f.length < 0.25 or free == 99: continue
            n = max(1, round(f.length / pitch))
            for k, (lo, hi) in enumerate(zip(levels, tops)):
                if hi <= free + 0.3 or (only and e in only and k not in only[e]): continue
                low = max(lo, free) if free > lo else lo
                last = k == len(levels) - 1
                cuts, looks = joints(f.length, n, [style(e, k, i, n, f.length * i / n, f.length * (i + 1) / n) if low == lo else None for i in range(n)])
                for i in range(n):
                    self.bay(f, k, i, cuts[i], cuts[i + 1], low, hi, looks[i], last, roof, coping, rooms, i == 0, i == n - 1, base if k == 0 and free < lo else lo if low == lo else low, plinth)
                if band and k and low == lo:
                    for i in range(n):
                        p = next(q for q in reversed(self.kit.panels) if q.name == f"{f.name}.{k}.{i}")
                        f.mesh(p).sweep([(0, lo - band[1]), (band[0], lo - band[1]), (band[0], lo), (0, lo + 0.03)], cuts[i], cuts[i + 1], band[2], f.mitre0 if i == 0 else 0, f.mitre1 if i == n - 1 else 0)
        self.floorplans = []
        holes = holes or {}
        if floors:
            for k, z in enumerate(levels):
                self.slabs(f"{name}.f{k}", z, 0.4 if k == 0 else 0.3, "slab", first + k, over, None if k == 0 else under, [*wells, *holes.get(k, [])] if k else holes.get(0, []))
        if rooftop: self.slabs(f"{name}.roof", roof, 0.3, "steelDeck", first + len(levels), rooftop, under, holes.get("roof", []), "roof", False)

    def slabs(self, name, z, thick, build, storey, over, under, holes, kind="floor", inside=True):
        for i, ring in enumerate(cells(self.ring, 4.6, holes)):
            xs, ys = [p[0] for p in ring], [p[1] for p in ring]; x0, x1, y0, y1 = min(xs), max(xs), min(ys), max(ys)
            if (x1 - x0) < 0.12 or (y1 - y0) < 0.12: continue
            square = len(ring) == 4 and abs(abs(area2(ring)) - (x1 - x0) * (y1 - y0)) < 1e-3
            p = self.kit.slab(f"{name}.{i}", x0, y0, x1, y1, z, thick, build, storey, over, under, kind=kind, outline=None if square else ring, inside=inside)
            self.hall.inside.floors.append((x0, y0, x1, y1, z, p))  # roofs too, because lamps hang from them
            for hx0, hy0, hx1, hy1 in holes:  # finished edges round an opening
                m = p.mesh((0, 0, 0), True)
                for (a, b) in zip(ring, ring[1:] + ring[:1]):
                    if (abs(a[0] - b[0]) < 0.01 and min(abs(a[0] - hx0), abs(a[0] - hx1)) < 0.02 and hy0 - 0.02 <= min(a[1], b[1]) and max(a[1], b[1]) <= hy1 + 0.02) or (abs(a[1] - b[1]) < 0.01 and min(abs(a[1] - hy0), abs(a[1] - hy1)) < 0.02 and hx0 - 0.02 <= min(a[0], b[0]) and max(a[0], b[0]) <= hx1 + 0.02):
                        c = ((x0 + x1) / 2, (y0 + y1) / 2); mid = ((a[0] + b[0]) / 2, (a[1] + b[1]) / 2)
                        m.quad((*a, z - thick), (*b, z - thick), (*b, z), (*a, z), "paint#b9b0a0@0.2", (mid[0] - c[0], mid[1] - c[1], 0))

    def bay(self, f, k, i, s0, s1, lo, hi, o, last, roof, coping, rooms, is_first, is_last, foot, plinth):
        t, mid = self.thick, (s0 + s1) / 2; arch = sill = hole = None
        if o:
            c, w = o.get("at", mid), o["w"] / 2; sill = lo + o.get("sill", 0.0)
            arch = Arch(c, w, sill + o["h"] - (w if o.get("round") else 0), "round" if o.get("round") else "flat", n=o.get("n", 12)); hole = (c - w, sill, c + w, sill + o["h"])
            if c - w < s0 or c + w > s1: print(f"  hole of {f.name}.{k}.{i} runs past its wall: {c - w:.2f} to {c + w:.2f} in {s0:.2f} to {s1:.2f}")
        p = f.panel(f"{f.name}.{k}.{i}", s0, s1, foot, hi, self.build, t, 0 if foot < 0.6 else self.first + k, opening=hole)
        m = f.mesh(p); mat = (o or {}).get("wall") or (self.wall[min(k, len(self.wall) - 1)] if isinstance(self.wall, (list, tuple)) else self.wall)
        splay = (o or {}).get("splay")  # brick cut back at an angle round the window, wider and higher at the face
        outer = Arch(arch.c, arch.half + splay[0], arch.spring + splay[1], "flat") if splay else arch
        m.pierced(s0, s1, lo, hi, 0, mat, outer, sill)
        if lo - foot > 0.02:  # the foundation is part of the lowest wall, so breaking that storey brings the rest down
            under = plinth or mat; m.sweep([(0.04, foot), (0.04, lo), (0, lo)], s0, s1, under, f.mitre0 if is_first else 0, f.mitre1 if is_last else 0)
        e0, e1 = t * f.mitre0 if is_first else 0, t * f.mitre1 if is_last else 0  # an inside corner runs on to meet the next wall
        top_in = roof if last else hi
        back = f.mesh(p, not last)  # the room side; the top storey's also closes the parapet
        if rooms or last:
            m2 = f.mesh(p, True)
            if arch: m2.pierced(s0 + e0, s1 - e1, lo, top_in, -t, WHITEWALL, arch, sill, -1)
            else: m2.upright([(s0 + e0, lo), (s1 - e1, lo), (s1 - e1, top_in), (s0 + e0, top_in)], -t, WHITEWALL, -1)
        if last:
            m.upright([(s0 + e0, roof), (s1 - e1, roof), (s1 - e1, hi), (s0 + e0, hi)], -t, mat, -1)
            if coping: m.sweep([(-t - 0.04, hi), (-t - 0.04, hi + 0.09), (0.05, hi + 0.09), (0.05, hi - 0.06), (0, hi - 0.06)], s0, s1, coping, f.mitre0 if is_first else 0, f.mitre1 if is_last else 0); m.quad((s0, -t - 0.04, hi), (s1, -t - 0.04, hi), (s1, -t - 0.04, hi + 0.09), (s0, -t - 0.04, hi + 0.09), coping, (0, -1, 0))
        if not o: return p
        deep = o.get("deep", 0.14)
        if splay:
            a, b = outer.outline(sill), arch.outline(sill)
            for p0, p1, q1, q0 in zip(a, a[1:], b[1:], b):
                if math.dist(p0, p1) > 1e-4: m.quad((p0[0], 0, p0[1]), (p1[0], 0, p1[1]), (q1[0], -deep, q1[1]), (q0[0], -deep, q0[1]), mat, (arch.c - (p0[0] + p1[0]) / 2, 0.3, (sill + arch.spring) / 2 - (p0[1] + p1[1]) / 2))
            m.quad((a[0][0], 0, sill), (a[-1][0], 0, sill), (b[-1][0], -deep, sill), (b[0][0], -deep, sill), o.get("ledge", mat), (0, 0.2, 1))
        m.reveal(arch, sill, -t, -deep if splay else 0, o.get("reveal", mat), bottom=o.get("ledge", o.get("reveal", mat)))
        if o.get("trim"):  # a raised surround
            r, mt = o.get("ring", 0.22), o["trim"]; outer = Arch(arch.c, arch.half + r, arch.spring + (0 if arch.kind == "round" else r), arch.kind, n=arch.n)
            m.band(outer.outline(sill - (0.0 if o.get("door") else 0.02)), arch.outline(sill - (0.0 if o.get("door") else 0.02)), 0, o.get("proud", 0.05), mt)
        if o.get("shelf"): m.box((arch.c - arch.half - 0.12, 0, sill - 0.14), (arch.c + arch.half + 0.12, 0.10, sill), o["shelf"], "y-")
        if o.get("open") == "leaf": ajar(m, arch, sill, -deep, o.get("cols", 2), o.get("frame", FRAME), o.get("pane", GLASS), o.get("solid"))
        if o.get("open"): return p
        kind = "door" if o.get("door") else "window"; frame = o.get("frame", FRAME)
        q = f.panel(f"{f.name}.{k}.{i}{'d' if kind == 'door' else 'w'}", hole[0], hole[2], hole[1], hole[3], o.get("build", "metalDoor" if kind == "door" else "glass"), 0.1, self.first + k, kind=kind, out=-deep)
        glaze(f.mesh(q), arch, sill, -deep, o.get("cols", 2), o.get("rows", 2), frame, o.get("pane", GLASS), kind == "door", o.get("blind", 0), o.get("solid"))
        return p


def joints(length, n, looks, side=0.22):
    """Where a storey's wall is cut into panels. A hole has to lie within one panel, or the next panel stays solid behind half of it,
    so a joint gives way to an opening that was put at a fixed spot, and a plain window beside it makes room."""
    cuts, looks = [length * i / n for i in range(n + 1)], [dict(o) if o else None for o in looks]
    for i, o in enumerate(looks):
        if not o or "at" not in o: continue
        o["w"] = min(o["w"], length - 0.3); w = o["w"] / 2; o["at"] = c = min(max(o["at"], w + side), length - w - side) if length > 2 * (w + side) else length / 2
        if i: cuts[i] = min(cuts[i], c - w - side)
        if i < n - 1: cuts[i + 1] = max(cuts[i + 1], c + w + side)
    for i in range(1, n):  # two fixed openings side by side share the pier between them
        a, b = looks[i - 1], looks[i]
        if a and b and "at" in a and "at" in b: cuts[i] = min(max(length * i / n, a["at"] + a["w"] / 2 + 0.05), b["at"] - b["w"] / 2 - 0.05)
    for i, o in enumerate(looks):
        if not o or "at" in o or (o["w"] <= cuts[i + 1] - cuts[i] and abs(cuts[i] - length * i / n) < 1e-6 and abs(cuts[i + 1] - length * (i + 1) / n) < 1e-6): continue
        room = cuts[i + 1] - cuts[i] - 2 * side
        if room < 0.5: looks[i] = None; continue
        o["w"] = min(o["w"], room); w = o["w"] / 2; o["at"] = min(max(length * (i + 0.5) / n, cuts[i] + side + w), cuts[i + 1] - side - w)
    return cuts, looks


def ajar(m, arch, sill, y, cols, frame, pane, solid=None):
    """A pair of leaves (or one) held open against their stops, so that people can walk in: a frame, and leaves at right angles to the wall."""
    c, w, top = arch.c, arch.half, arch.top(); m.band(arch.outline(sill), arch.outline(sill + 0.004, 0.05), y - 0.09, y, frame, back=True)
    wide = 2 * w / cols - 0.06
    for o in ((-1, 1) if cols > 1 else (-1,)):
        x = c + o * (w - 0.075); a, b, z0, z1 = x - 0.022, x + 0.022, sill + 0.015, top - 0.06; y1 = y + wide
        if solid: m.box((a, y, z0), (b, y1, z1), solid)
        else:
            m.box((a, y, z0), (b, y1, z0 + 0.26), frame); m.box((a, y, z1 - 0.1), (b, y1, z1), frame)
            for s in (y, y1 - 0.08): m.box((a, s, z0 + 0.26), (b, s + 0.08, z1 - 0.1), frame, "z- z+")
            for n in (1, -1): m.quad((x, y + 0.08, z0 + 0.26), (x, y1 - 0.08, z0 + 0.26), (x, y1 - 0.08, z1 - 0.1), (x, y + 0.08, z1 - 0.1), pane, (n, 0, 0))
        for n in (1, -1): m.box((min(x + n * 0.03, x + n * 0.075), y + 0.12, sill + 1.0), (max(x + n * 0.03, x + n * 0.075), y1 - 0.12, sill + 1.05), "steel#8b8d8f@0.1")


def glaze(m, arch, sill, y, cols, rows, frame, pane, door=False, blind=0.0, solid=None):
    """Frame, bars and glass. A door gets a kick plate and push bars; `solid` is a material for blank leaves."""
    c, w, top = arch.c, arch.half, arch.top(); outline = arch.outline(sill); inner = arch.outline(sill + 0.06, 0.06)
    m.band(outline, inner, y - 0.09, y, frame, back=True); m.box((c - w, y - 0.09, sill), (c + w, y, sill + 0.06), frame)
    if solid: m.upright(inner, y - 0.04, solid); m.upright(inner, y - 0.05, solid, -1)
    else: m.upright(inner, y - 0.045, pane); m.upright(inner, y - 0.047, pane, -1)
    crown = arch.at(0.06)
    height = lambda x: arch.spring - 0.06 if arch.kind == "flat" else arch.spring + math.sqrt(max(0.0, (w - 0.06) ** 2 - (x - c) ** 2))
    for i in range(1, cols):
        x = c - w + 2 * w * i / cols; b = 0.03 if not door else 0.05
        m.box((x - b, y - 0.08, sill + 0.06), (x + b, y - 0.01, height(x)), frame, "z- z+")
    for j in range(1, rows):
        z = sill + (top - sill) * j / rows; half = w - 0.06 if z <= arch.spring else math.sqrt(max(0.0, (w - 0.06) ** 2 - (z - arch.spring) ** 2))
        m.box((c - half, y - 0.075, z - 0.025), (c + half, y - 0.015, z + 0.025), frame, "x- x+")
    if door:
        for i in range(cols):
            a, b = c - w + 2 * w * i / cols + 0.08, c - w + 2 * w * (i + 1) / cols - 0.08
            m.box((a, y - 0.07, sill + 0.05), (b, y - 0.02, sill + 0.28), frame, "z-"); m.box((a, y - 0.02, sill + 1.0), (b, y + 0.04, sill + 1.06), "steel#8b8d8f@0.1")
    if blind: m.upright([(c - w + 0.06, top - (top - sill) * blind), (c + w - 0.06, top - (top - sill) * blind), (c + w - 0.06, arch.spring - 0.06), (c - w + 0.06, arch.spring - 0.06)], y - 0.12, "lumber#d3cdb9@0.1")


def switchback(hall, name, x, y, z0, z1, storey, along, wide=1.5, landing=1.6, slope=34.0, tread="granite#9c978c@0.2", side="paint#6e6a62@0.2"):
    """Two flights round a half landing. (x, y) is the middle of the open edge, and the stair runs off toward `along`.
    Returns the hole the floor above needs, as x0, y0, x1, y1."""
    b = hall.inside; rise = (z1 - z0) / 2; run = rise / math.tan(math.radians(slope)); d, s = along, (-along[1], along[0]); off = wide / 2 + 0.06
    at = lambda u, v: (x + d[0] * u + s[0] * v, y + d[1] * u + s[1] * v); zm = z0 + rise
    look = {"tread": tread, "riser": side, "build": "steelDeck", "rail": {"top": "steel#4a4c50@0.2", "bars": "steel#4a4c50@0.2", "steel": True}}
    b.stairs(f"{name}.a", (*at(0, -off), z0), (*at(run, -off), zm), wide, storey, under=side, open_sides=(1,), **look)
    a0, a1 = at(run, -off - wide / 2), at(run + landing, off + wide / 2); r = (min(a0[0], a1[0]), min(a0[1], a1[1]), max(a0[0], a1[0]), max(a0[1], a1[1]))
    posts = []
    for u, v in ((run + 0.12, -off - wide / 2 + 0.1), (run + 0.12, off + wide / 2 - 0.1), (run + landing - 0.12, -off - wide / 2 + 0.1), (run + landing - 0.12, off + wide / 2 - 0.1)):
        p = at(u, v); q = hall.kit.panel(f"{name}.p{len(posts)}", "column", "steelColumn", (*p, (z0 + zm - 0.2) / 2), 0, 0, (0.12, zm - 0.2 - z0, 0.12), storey); posts.append(q.name)
        q.mesh((0, 0, 0), True).box((p[0] - 0.06, p[1] - 0.06, z0), (p[0] + 0.06, p[1] + 0.06, zm - 0.2), "steel#4a4c50@0.2", "z- z+")
    p = hall.kit.slab(f"{name}.land", *r, zm, 0.2, "slab", storey + 1, tread, side, edge=side, supports=",".join(posts)); b.floors.append((*r, zm, p))
    b.stairs(f"{name}.b", (*at(run, off), zm), (*at(0, off), z1), wide, storey + 1, under=side, open_sides=(1,), supports=p.name, **look)
    h0, h1 = at(0, -off - wide / 2 - 0.02), at(run + landing, off + wide / 2 + 0.02)
    return (min(h0[0], h1[0]), min(h0[1], h1[1]), max(h0[0], h1[0]), max(h0[1], h1[1]))


def well(x, y, z0, z1, along, wide=1.5, landing=1.6, slope=34.0):
    """The hole a switchback will need, before it is built."""
    run = (z1 - z0) / 2 / math.tan(math.radians(slope)); w = wide + 0.08; d, s = along, (-along[1], along[0])
    a, b = (x - s[0] * w, y - s[1] * w), (x + d[0] * (run + landing) + s[0] * w, y + d[1] * (run + landing) + s[1] * w)
    return (min(a[0], b[0]), min(a[1], b[1]), max(a[0], b[0]), max(a[1], b[1]))


def tiled(kit, name, corners, storey, over="clayTile#b0623f@0.35", step=(3.8, 3.4), **more):
    """A sheet of clay tile between points in space."""
    return kit.slope(name, corners, "trussTile", storey, over, step=step, thickness=0.18, **more)


def gable_wall(kit, f, name, s0, s1, z0, apex, storey, material, thick=0.4, build="brick", coping=COPING, at=None):
    """A triangle of wall over an edge, in three panels."""
    c = (s0 + s1) / 2 if at is None else at; roof = lambda s: z0 + (apex - z0) * (1 - abs(s - c) / ((c - s0) if s < c else (s1 - c)))
    q0, q1 = c - (c - s0) * 0.45, c + (s1 - c) * 0.45; made = []
    for tag, pts in (("l", [(s0, z0), (q0, z0), (q0, roof(q0))]), ("r", [(q1, z0), (s1, z0), (q1, roof(q1))]), ("m", [(q0, z0), (q1, z0), (q1, roof(q1)), (c, apex), (q0, roof(q0))])):
        x0, x1 = min(p[0] for p in pts), max(p[0] for p in pts); hi = max(p[1] for p in pts)
        p = f.panel(f"{name}.{tag}", x0, x1, z0, hi, build, thick, storey, outline=[round(v, 4) for q in pts for v in (q[0] - (x0 + x1) / 2, q[1] - (z0 + hi) / 2)])
        m = f.mesh(p); m.upright(pts, 0, material); m.upright(pts, -thick, material, -1); made.append(p)
        if coping:
            for u, v in zip(pts, pts[1:] + pts[:1]):
                if abs(roof(u[0]) - u[1]) < 1e-6 and abs(roof(v[0]) - v[1]) < 1e-6 and abs(u[0] - v[0]) > 0.05: m.beam((u[0], -thick / 2, u[1] + 0.05), (v[0], -thick / 2, v[1] + 0.05), thick + 0.14, 0.12, coping, up=(0, 0, 1))
    return made
