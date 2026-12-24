# Pieces that Joann Cole Mitte shares with its wing and the two small buildings: plain doors, floors over any outline, openings, parapets.
# Runs inside a model.py, which provides h, kit, b, s, L, LV, E, the colours and `ground`.
E = lab.Frame()


class Plain(Inside):
    """Doors of a plain building of the 1990s: a flat steel frame, drawn only where it is seen, and a flush leaf with a kick plate."""

    def _door(self, p, m, q, z0, t, L_, storey, name, i, centre):
        s0, s1, top_ = q["at"] - q["wide"] / 2, q["at"] + q["wide"] / 2, z0 + q["high"]; trim, w = L_.trim or L_.wall, q.get("casing", 0.07)
        for s_, n in ((s0, 1), (s1, -1)): m.quad((s_, -t, z0), (s_, t, z0), (s_, t, top_), (s_, -t, top_), trim, (n, 0, 0))
        m.quad((s0, -t, top_), (s1, -t, top_), (s1, t, top_), (s0, t, top_), trim, (0, 0, -1))
        for out in (1, -1):
            y, e = t * out, (t + 0.03) * out
            for a, c, n in ((s0 - w, s0, -1), (s1, s1 + w, 1)): m.upright([(a, z0), (c, z0), (c, top_ + w), (a, top_ + w)], e, trim, out); o = a if n < 0 else c; m.quad((o, y, z0), (o, e, z0), (o, e, top_ + w), (o, y, top_ + w), trim, (n, 0, 0))
            m.upright([(s0, top_), (s1, top_), (s1, top_ + w), (s0, top_ + w)], e, trim, out)
        if q.get("leaf") == "open":
            side = q.get("swing", 1); lo, hi = (t, t + q["wide"] - 0.06) if side > 0 else (-t - q["wide"] + 0.06, -t); s_ = s0 + 0.03 if q.get("hinge", 0) == 0 else s1 - 0.03
            m.box((s_ - 0.022, lo, z0 + 0.01), (s_ + 0.022, hi, top_ - 0.02), q.get("door", L_.door), "z-")
            for o in (1, -1): x = s_ + 0.026 * o; [m.quad((x, a, u), (x, c, u), (x, c, v), (x, a, v), mat, (o, 0, 0)) for a, c, u, v, mat in ((lo + 0.02, hi - 0.02, z0 + 0.03, z0 + 0.25, "steel#9da0a0@0.25"), (hi - 0.26, hi - 0.12, z0 + 1.15, z0 + 1.95, "paint#17181a@0.05"))]
        elif q.get("leaf"): super()._door(p, m, q, z0, t, L_, storey, name, i, centre)

# The kit turns profiles from the bottom to the top. Written the other way round they would show their inside, so turn them here.
import kit as _kit  # noqa: E402
if not hasattr(_kit.Mesh, "_turned"):
    _kit.Mesh._turned = _kit.Mesh.lathe
    def _lathe(self, profile, at, material, sides=12):
        area = sum((a[0] + e[0]) * (e[1] - a[1]) for a, e in zip(profile, profile[1:])); flat = abs(area) < 1e-9 and profile[-1][0] > profile[0][0]
        self._turned(profile[::-1] if area < -1e-9 or flat else profile, at, material, sides)
    _kit.Mesh.lathe = _lathe
def land(x, y):
    g, st, r = ground["rows"], ground["step"], ground.get("reach", -ground.get("x0", 0)); u, v = (x + r) / st, (y + r) / st; i, j = min(max(int(u), 0), len(g) - 2), min(max(int(v), 0), len(g) - 2); u, v = u - i, v - j
    return (g[j][i] * (1 - u) + g[j][i + 1] * u) * (1 - v) + (g[j + 1][i] * (1 - u) + g[j + 1][i + 1] * u) * v

def inv(F, p): dx, dy = p[0] - F.x, p[1] - F.y; return (dx * F.c + dy * F.s, -dx * F.s + dy * F.c)

def cut(ring, step, holes=()):
    """Any outline in convex pieces with square joints, leaving rectangles open. The kit's own cutter slants its joints along a slanted edge, which opens gaps beside a hole."""
    ys = sorted({round(p[1], 3) for p in ring} | {round(v, 3) for q in holes for v in (q[1], q[3])}); lines, out = [ys[0]], []
    for a, e in zip(ys, ys[1:]): n = max(1, math.ceil((e - a) / step - 0.05)); lines += [a + (e - a) * (i + 1) / n for i in range(n)]
    for y0, y1 in zip(lines, lines[1:]):
        if y1 - y0 < 0.005: continue
        mid = (y0 + y1) / 2; cross = sorted((ax + (bx - ax) * (mid - ay) / (by - ay), ax + (bx - ax) * (y0 - ay) / (by - ay), ax + (bx - ax) * (y1 - ay) / (by - ay)) for (ax, ay), (bx, by) in zip(ring, ring[1:] + ring[:1]) if (ay > mid) != (by > mid))
        for (_, a0, a1), (_, e0, e1) in zip(cross[::2], cross[1::2]):
            strip_ = [(a0, y0), (e0, y0), (e1, y1), (a1, y1)]; x0, x1 = min(a0, a1), max(e0, e1); marks = sorted({x0, x1} | {v for q in holes if q[1] < mid < q[3] for v in (q[0], q[2]) if x0 + 0.05 < v < x1 - 0.05})
            for u, v in zip(marks, marks[1:]):
                if any(q[0] - 0.01 < (u + v) / 2 < q[2] + 0.01 and q[1] < mid < q[3] for q in holes): continue
                n = max(1, math.ceil((v - u) / step - 0.05))
                for i in range(n):
                    a, e = u + (v - u) * i / n, u + (v - u) * (i + 1) / n; r = clip(clip(strip_, -1, 0, -a), 1, 0, e); r = [p for j, p in enumerate(r) if math.dist(p, r[j - 1]) > 0.004]
                    if len(r) > 2 and abs(area2(r)) > 0.02: out.append(r)
    return out


ROOFS = []  # (sheet, frame, outline in that frame, height, panel) of every piece of flat roof
def sheet(name, ring, z, t, build, st, over, under, F=E, holes=(), step=6.3, kind="floor", shown=False, edge=None, set_=None, supports=None):
    """A level floor or roof over any outline, cut along the axes of a frame."""
    made = []; local = [inv(F, p) for p in ring]
    for i, r in enumerate(cut(local, step, holes)):
        q = [F(*p) for p in r]; xs, ys = [p[0] for p in q], [p[1] for p in q]; x0, x1, y0, y1 = min(xs), max(xs), min(ys), max(ys)
        if min(max(p[0] for p in r) - min(p[0] for p in r), max(p[1] for p in r) - min(p[1] for p in r)) < 0.03: continue
        if area2(q) < 0: q = q[::-1]
        square = len(q) == 4 and abs(abs(area2(q)) - (x1 - x0) * (y1 - y0)) < 1e-3
        p = kit.slab(f"{name}.{i}", x0, y0, x1, y1, z, t, build, st, over, under, kind=kind, outline=None if square else q, inside=not shown, edge=edge, set=set_, supports=supports)
        b.floors.append((x0, y0, x1, y1, z, p)); made.append(p); m = p.mesh((0, 0, 0), True)
        if kind == "roof": ROOFS.append((name, F, r, z, p))
        for hx0, hy0, hx1, hy1 in holes:  # the finished edge of an opening
            for a, e in zip(r, r[1:] + r[:1]):
                on = (abs(a[0] - e[0]) < 0.01 and min(abs(a[0] - hx0), abs(a[0] - hx1)) < 0.02 and hy0 - 0.02 <= min(a[1], e[1]) and max(a[1], e[1]) <= hy1 + 0.02) or (abs(a[1] - e[1]) < 0.01 and min(abs(a[1] - hy0), abs(a[1] - hy1)) < 0.02 and hx0 - 0.02 <= min(a[0], e[0]) and max(a[0], e[0]) <= hx1 + 0.02)
                if on and not edge:
                    c, mid = (sum(p_[0] for p_ in r) / len(r), sum(p_[1] for p_ in r) / len(r)), ((a[0] + e[0]) / 2, (a[1] + e[1]) / 2); m.quad(F(*a, z - t), F(*e, z - t), F(*e, z), F(*a, z), "concrete#bab5a9@0.2", F.way(mid[0] - c[0], mid[1] - c[1]))
    return made

def band(w=4.3, h_=1.55, sill=1.15, **more): return dict(w=w, h=h_, sill=sill, cols=max(2, round(w / 1.45)), rows=1, frame=BRONZE, pane=GLASS, deep=0.2, **more)
def door(w=2.0, h_=2.35, **more): return dict(w=w, h=h_, door=True, cols=2 if w > 1.5 else 1, rows=1, frame=BRONZE, pane=GLASS, deep=0.25, **more)
def ajar(w=2.0, h_=2.35, **more): return door(w, h_, open="leaf", **more)  # stands open: nobody has to break it to get in
def roller(w=3.6, h_=3.2, **more): return dict(w=w, h=h_, door=True, build="rollDoor", solid="corrugated#8f8d86@0.35", cols=1, rows=1, frame=BRONZE, deep=0.2, **more)
def steel(w=1.2, h_=2.3, **more): return door(w, h_, solid="paint#6a6558@0.25", **more)
def row(n, pitch, o, skip=(), ends=0.0): return even(n, pitch, o, ends, skip)
def spots(n, marks, pitch=5.4):
    """Openings at chosen distances with plain wall between: [(middle, opening), ...]."""
    out, at = [], 0.0
    for c, o in sorted(marks, key=lambda q: q[0]):
        a, e = c - o["w"] / 2 - 0.35, c + o["w"] / 2 + 0.35
        if a - at > 0.05: k = max(1, math.ceil((a - at) / pitch - 0.1)); out += [(at + (a - at) * i / k, at + (a - at) * (i + 1) / k, None) for i in range(k)]
        else: a = at
        out.append((a, e, {**o, "at": c})); at = e
    if n - at > 0.05: k = max(1, math.ceil((n - at) / pitch - 0.1)); out += [(at + (n - at) * i / k, at + (n - at) * (i + 1) / k, None) for i in range(k)]
    return out

def shaft(F, u, v, z0, z1): x0, y0, x1, y1 = lab.well(u, v, z0, z1); p, q = F(x0, y0), F(x1, y1); return (min(p[0], q[0]), min(p[1], q[1]), max(p[0], q[0]), max(p[1], q[1]))

def parapet(name, pts, z, st, high=None, gaps=()):
    high = PAR if high is None else high
    for i, (a, e) in enumerate(zip(pts, pts[1:])):
        g = Facade(kit, f"{name}{i}", a, e); n = max(1, round(g.length / 5.6))
        for j in range(n):
            s0, s1 = g.length * j / n, g.length * (j + 1) / n; p = g.panel(f"{name}{i}.{j}", s0, s1, z - 0.02, z + high, "studBrick", 0.32, st, kind="parapet"); m = g.mesh(p)
            m.upright([(s0, z - 0.02), (s1, z - 0.02), (s1, z + high), (s0, z + high)], 0, TAN); m.upright([(s0, z - 0.02), (s1, z - 0.02), (s1, z + high), (s0, z + high)], -0.32, TAN, -1); m.box((s0, -0.36, z + high), (s1, 0.045, z + high + 0.09), COPE, ("" if j == 0 else "x- ") + ("" if j == n - 1 else "x+"))

def bike(at, turn, tint, z, storey=1, supports=None, lean=0.12):
    """A bicycle leaning on something."""
    p = kit.panel(s.name("bike"), "rail", "railing", (*at, z + 0.52), turn, 0, (1.7, 1.0, 0.18), storey, supports=supports, health=30); m = p.mesh((*at, z)); G_ = "paint#1c1c1e@0.2"; tilt = lambda u, h_: (u, -h_ * lean, h_)
    for c in (-0.52, 0.52):
        for i in range(10):
            a, e = math.pi * i / 5, math.pi * (i + 1) / 5; q = lambda t, r: tilt(c + r * math.cos(t), 0.34 + r * math.sin(t))
            for o in (1, -1): m.face([q(a, 0.34), q(e, 0.34), q(e, 0.305), q(a, 0.305)], G_, (0, o, 0))
        for i in range(4): t = math.pi * i / 4; m.beam(tilt(c - 0.31 * math.cos(t), 0.34 - 0.31 * math.sin(t)), tilt(c + 0.31 * math.cos(t), 0.34 + 0.31 * math.sin(t)), 0.006, 0.006, STEEL, up=(0, 1, 0), caps=False)
    J = {"bb": (-0.08, 0.3), "seat": (-0.2, 0.78), "head": (0.36, 0.76), "rear": (-0.52, 0.34), "front": (0.52, 0.34)}
    for a, e in (("bb", "seat"), ("bb", "head"), ("seat", "head"), ("bb", "rear"), ("seat", "rear"), ("head", "front")): m.beam(tilt(*J[a]), tilt(*J[e]), 0.032, 0.032, tint, up=(0, 1, 0), caps=False)
    a = tilt(-0.23, 0.9); m.box((a[0] - 0.13, a[1] - 0.05, a[2] - 0.03), (a[0] + 0.12, a[1] + 0.05, a[2] + 0.02), G_); a = tilt(0.34, 0.95); m.beam((a[0], a[1] - 0.26, a[2]), (a[0], a[1] + 0.26, a[2]), 0.026, 0.026, G_); m.beam(tilt(0.36, 0.76), a, 0.028, 0.028, STEEL, up=(0, 1, 0), caps=False)
