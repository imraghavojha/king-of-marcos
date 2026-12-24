"""How a glasshouse is built here: posts on a block wall, trusses, glazing bars, small panes that break one at a time.

A pane is a panel of its own (build `glass`, one shot breaks it). What one sees of it is the bars, mist at its foot, algae in the corners
and what is left of the summer's chalk paint."""
from plan import *


def clings(put, w, h, seed, wash=None):
    """Mist, algae and old shading paint on a pane w wide and h high. put(points, material) draws both sides. On a roof, `wash` says how far up
    the pane (0..1) the winter rain has taken the paint; above that line it is still whole."""
    r = lambda *k: roll(seed, *k)
    if CLEAR: put([(0, 0), (w, 0), (w, h), (0, h)], CLEAR)
    if wash is not None:
        if wash < 0.97:
            xs = [w * t for t in (0, 0.17, 0.36, 0.5, 0.68, 0.85, 1)]; low = [max(0.0, h * (wash + 0.3 * (r("run", i) - 0.5))) if wash > 0.02 else 0.0 for i in range(7)]
            for (x0, y0), (x1, y1) in zip(zip(xs, low), zip(xs[1:], low[1:])) if wash > 0.02 else (((0, 0), (w, 0)),):
                if min(y0, y1) < h - 0.02: put([(x0, min(y0, h - 0.01)), (x1, min(y1, h - 0.01)), (x1, h), (x0, h)], CHALK)
        if r("lap") < 0.4 and wash > 0.2: put([(0.03, 0.03), (w - 0.03, 0.03), (w - 0.03, 0.05 + 0.08 * r("l0")), (w * 0.4, 0.05 + 0.05 * r("l1")), (0.03, 0.06 + 0.12 * r("l2"))], ALGAE)
        return
    a, b, c = 0.1 + 0.2 * r("m0"), 0.08 + 0.3 * r("m1") ** 2, 0.1 + 0.18 * r("m2")
    put([(0.03, 0.0), (w - 0.03, 0.0), (w - 0.03, a), (w * 0.65, b), (w * 0.3, c * 0.8), (0.03, c)], MIST)
    if r("al") < 0.45: put([(0.03, 0.001), (0.16 + 0.3 * r("a0"), 0.001), (0.03, 0.12 + 0.3 * r("a1"))], ALGAE)
    if r("ch") < 0.4:  # chalk that ran down from the gutter
        xs = [w * t for t in (0, 0.13, 0.3, 0.52, 0.71, 0.88, 1)]; low = [h - 0.04 - 0.45 * r("dr", i) ** 2 for i in range(7)]
        for x0, x1, y0, y1 in zip(xs, xs[1:], low, low[1:]): put([(x0, y0), (x1, y1), (x1, h), (x0, h)], CHALK)


def pane(f, name, s0, s1, z0, z1, tops=None, bars=1, bar=0.045, storey=1, supports=None, broken=False, rails=(), frame=ALU, chalky=False):
    """One upright sheet in a facade. `tops` is an outline (s, z) for the panes under a gable. A broken one is only its frame, and nothing stops there."""
    if tops:
        lo, hi = min(p[1] for p in tops), max(p[1] for p in tops); c, h = (s0 + s1) / 2, (lo + hi) / 2; p = f.panel(name, s0, s1, lo, hi, "glass", 0.05, storey, kind="window", out=0.025, supports=supports, outline=[round(v, 4) for q in tops for v in (q[0] - c, q[1] - h)])
    else: tops = [(s0, z0), (s1, z0), (s1, z1), (s0, z1)]; p = f.panel(name, s0, s1, z0, z1, "glass", 0.05, storey, kind="window", out=0.025, supports=supports)
    m = f.mesh(p)
    for (a, b), (c, d) in zip(tops, tops[1:] + tops[:1]): m.beam((a, 0, b), (c, 0, d), bar, 0.05, frame, up=(0, 1, 0), caps=False)
    under = lambda s: max([b + (d - b) * (s - a) / (c - a) for (a, b), (c, d) in zip(tops, tops[1:] + tops[:1]) if abs(c - a) > 1e-6 and min(a, c) <= s <= max(a, c)])
    foot = min(q[1] for q in tops)
    for k in range(1, bars + 1): s = s0 + (s1 - s0) * k / (bars + 1); m.beam((s, 0, foot), (s, 0, under(s)), 0.03, 0.045, frame, up=(0, 1, 0), caps=False)
    for z in rails: m.beam((s0, 0, z), (s1, 0, z), 0.045, 0.03, frame, caps=False)
    if len(tops) == 4 and tops[0][1] == tops[1][1]:
        def put(pts, mat):
            for y, o in ((0.006, 1), (-0.006, -1)): m.upright([(s0 + a, foot + b) for a, b in pts], y, mat, o)
        clings(put, s1 - s0, min(tops[2][1], tops[3][1]) - foot, name)
    return p


def spread(a, b, wide):
    n = max(1, round((b - a) / wide)); return [(a + (b - a) * k / n, a + (b - a) * (k + 1) / n) for k in range(n)]


def door(f, host, at, wide, z, high, open_=1, frame=ALU, panel=False, name=""):
    """The metal frame of a doorway and its glazed leaf, folded back along the wall outside or sliding beside it."""
    m = f.mesh(host); a, b = at - wide / 2, at + wide / 2
    for s in (a - 0.03, b + 0.03): m.box((s - 0.04, -0.06, z), (s + 0.04, 0.06, z + high), frame, "z-")
    m.box((a - 0.07, -0.06, z + high), (b + 0.07, 0.06, z + high + 0.08), frame)
    if not open_: return
    w = wide - 0.06; s0 = b + 0.08 if open_ > 0 else a - 0.08 - w; y = 0.09  # a sliding leaf on a rail over the opening
    m.box((min(a, s0) - 0.05, 0.07, z + high + 0.02), (max(b, s0 + w) + 0.05, 0.12, z + high + 0.09), frame)
    for u0, u1, v0, v1 in ((0, 0.07, 0, high), (w - 0.07, w, 0, high), (0.07, w - 0.07, 0, 0.55), (0.07, w - 0.07, high - 0.08, high), (0.07, w - 0.07, 1.25, 1.31)): m.box((s0 + u0, y, z + 0.03 + v0), (s0 + u1, y + 0.035, z + 0.03 + v1), frame)
    m.box((s0 + (0.03 if open_ > 0 else w - 0.06), y + 0.035, z + 1.0), (s0 + (0.06 if open_ > 0 else w - 0.03), y + 0.08, z + 1.3), IRON)


def wall(f, tag, z, eave, ridge=None, doors=(), knee=0.8, low=LOW, wide=1.83, thick=0.2, skin=BLOCK, storey=1, inner=False, bars=1):
    """A block wall with panes on it. With `ridge` it is a gable. `doors` are (place, width, height, which way the leaf slid)."""
    L = f.length; made, at, gaps = [], 0.0, sorted(doors)
    rise = lambda s: eave + (ridge - eave) * (1 - abs(2 * s / L - 1)) if ridge else eave
    spans = []
    for d in gaps: spans.append((at, d[0] - d[1] / 2, None)); spans.append((d[0] - d[1] / 2, d[0] + d[1] / 2, d)); at = d[0] + d[1] / 2
    spans.append((at, L, None)); k = 0
    for a, b, d in spans:
        if b - a < 0.05: continue
        if d:
            _, w, h, way = d; lo = z + h; cells = [(a, b)]
            sill = f.panel(f"{tag}.sill{k}", a, b, low, z, "concrete", thick, 0, out=thick / 2); f.mesh(sill).box((a, -thick / 2, low), (b, thick / 2, z - 0.003), SLAB, "z- x- x+"); k += 1  # no gap between the floor and the step outside
            if ridge and a < L / 2 < b: cells = [(a, L / 2), (L / 2, b)]
            for s0, s1 in cells:  # the light over the door hangs in its frame
                p = pane(f, f"{tag}.t{k}", s0, s1, lo + 0.02, eave if not ridge else 0, tops=[(s0, lo + 0.02), (s1, lo + 0.02), (s1, rise(s1) - 0.06), (s0, rise(s0) - 0.06)] if ridge else None, supports="@", bars=0, storey=storey); p.gate = (a, b); made.append(p); k += 1
            continue
        for s0, s1 in spread(a, b, wide * 2):  # the block wall in lengths of about four metres
            p = f.panel(f"{tag}.k{k}", s0, s1, low, z + knee, "block", thick, 0, kind="wall", out=thick / 2); k += 1; m, n = f.mesh(p), f.mesh(p, True); t = thick / 2
            m.quad((s0, t, low), (s1, t, low), (s1, t, z + knee), (s0, t, z + knee), skin, (0, 1, 0)); m.quad((s0, -t, z), (s1, -t, z), (s1, -t, z + knee), (s0, -t, z + knee), skin, (0, -1, 0)); m.box((s0, -t - 0.02, z + knee), (s1, t + 0.03, z + knee + 0.04), "concrete#c4beb0@0.35", "z-"); p.ends = (s0, s1); made.append(p)
            for s, o in ((s0, -1), (s1, 1)):
                if any(abs(s - e) < 0.01 for g in gaps for e in (g[0] - g[1] / 2, g[0] + g[1] / 2)) or s in (0.0, L): m.quad((s, -t, low), (s, t, low), (s, t, z + knee), (s, -t, z + knee), skin, (o, 0, 0))
        for s0, s1 in spread(a, b, wide):
            cells = [(s0, s1)] if not (ridge and s0 + 0.05 < L / 2 < s1 - 0.05) else [(s0, L / 2), (L / 2, s1)]; base = z + knee + 0.04; own = ",".join(p.name for p in made if getattr(p, "ends", None) and p.ends[0] < s1 - 0.02 and p.ends[1] > s0 + 0.02)
            for c0, c1 in cells:
                if ridge and rise(min(c0, c1)) - base > 3.4 or ridge and max(rise(c0), rise(c1)) - eave > 0.3:
                    q = pane(f, f"{tag}.p{k}", c0, c1, base, eave, supports=own, bars=bars, storey=storey, rails=(base + (eave - base) * 0.5,)); made.append(q); k += 1; hi = [(c0, eave), (c1, eave), (c1, rise(c1) - 0.06), (c0, rise(c0) - 0.06)]
                    if rise(c0) - 0.06 < eave + 0.02: hi = [(c0, eave), (c1, eave), (c1, rise(c1) - 0.06)]
                    elif rise(c1) - 0.06 < eave + 0.02: hi = [(c0, eave), (c1, eave), (c0, rise(c0) - 0.06)]
                    made.append(pane(f, f"{tag}.p{k}", c0, c1, eave, 0, tops=hi, supports=q.name, bars=bars, storey=storey)); k += 1
                else: made.append(pane(f, f"{tag}.p{k}", c0, c1, base, eave if not ridge else 0, tops=[(c0, base), (c1, base), (c1, rise(c1) - 0.06), (c0, rise(c0) - 0.06)] if ridge else None, supports=own, bars=bars, storey=storey, rails=(base + (eave - base) * 0.5,))); k += 1
    for d in gaps:  # posts beside each doorway carry the light above it
        near = [p for p in made if p.kind == "wall" and (abs(p.ends[1] - d[0] + d[1] / 2) < 0.02 or abs(p.ends[0] - d[0] - d[1] / 2) < 0.02)]; door(f, near[0], d[0], d[1], z, d[2], d[3])
        for p in made:
            if p.props.get("supports") == "@" and p.gate[0] < d[0] < p.gate[1]: p.props["supports"] = ",".join(q.name for q in near)
    return made


def frames(F, tag, L, W, z, eave, ridge, bays, skip=(), web=True):
    """Posts on both long walls, each with its half of the truss. A lost post takes the panes on it."""
    out = []; rise = (ridge - eave) / (W / 2)
    for k in range(bays + 1):
        u = min(max(L * k / bays, 0.06), L - 0.06); pair = []
        for s, v in ((1, 0.0), (-1, W)):
            p = KIT.panel(f"{tag}.post{k}{'a' if s > 0 else 'b'}", "column", "steelColumn", F(u, v + s * 0.13, (LOW + eave) / 2), F.angle, 0.0, (0.1, eave - LOW, 0.1), 0); m = p.mesh(F(u, v, 0)); y = lambda t: s * t
            m.box((-0.045, min(y(0.08), y(0.18)), z), (0.045, max(y(0.08), y(0.18)), eave), GALV, "z- z+"); half = W / 2
            for a, b, w in (((0, y(0.0), eave - 0.03), (0, y(half), ridge - 0.07), 0.07), ((0, y(0.13), eave - 0.22), (0, y(half), eave - 0.05), 0.045)): m.beam(a, b, 0.05, w, GALV, caps=False)
            if web:
                pts = [(half * t, (eave - 0.22 + 0.17 * t) if i % 2 else (eave + rise * half * t - 0.07)) for i, t in enumerate((0.16, 0.34, 0.5, 0.67, 0.83, 1.0))]
                for a, b in zip(pts, pts[1:]): p.mesh(F(u, v, 0), True).beam((0, y(a[0]), a[1]), (0, y(b[0]), b[1]), 0.028, 0.028, GALV, caps=False)
            if k < bays:  # gutter and purlins to the next post
                d = L / bays; o = -0.06 if k == 0 else 0
                m.box((o, min(y(-0.1), y(0.04)), eave - 0.06), (d, max(y(-0.1), y(0.04)), eave + 0.05), ALU, "x- x+")
                for t in (1 / 3, 2 / 3): m.beam((0, y(half * t), eave + rise * half * t - 0.05), (d, y(half * t), eave + rise * half * t - 0.05), 0.04, 0.05, GALV, caps=False)
                if s > 0: m.beam((0, half, ridge - 0.02), (d, half, ridge - 0.02), 0.12, 0.06, ALU, caps=False)
            pair.append(p)
        out.append(pair)
    return out


def roof(F, tag, L, W, eave, ridge, bays, posts, rows=2, open_=(), storey=1, over=0.1, wash=0.72):
    """Panes on both slopes. `open_` names panes missing already, as (side, row, column). `wash` is how far
    down from the ridge the shading paint still holds, 0..1."""
    tilt = math.atan2(ridge - eave, W / 2); long = math.hypot(W / 2, ridge - eave); made = []
    for side in (0, 1):
        for j in range(rows):
            for i in range(bays * 2):
                if (side, j, i) in open_: continue
                u0, u1 = L * i / (bays * 2), L * (i + 1) / (bays * 2); d0, d1 = long * j / rows, long * (j + 1) / rows; mid = (d0 + d1) / 2  # d runs down from the ridge
                v = W / 2 + (1 if side else -1) * mid * math.cos(tilt); zz = ridge - mid * math.sin(tilt) + 0.02; b = min(i // 2, bays - 1); c = 1 if side else 0
                p = KIT.panel(f"{tag}.{side}{j}.{i}", "roof", "glass", F((u0 + u1) / 2, v, zz), F.angle + (0 if side else math.pi), tilt, (u1 - u0, d1 - d0, 0.05), storey, supports=f"{posts[b][c].name},{posts[b + 1][c].name}", need=0.5)
                m = p.mesh(); w, h = u1 - u0, d1 - d0; ext = over if j == rows - 1 else 0
                for x in (-w / 2, 0.0): m.beam((x, -h / 2, 0), (x, h / 2 + ext, 0), 0.035, 0.055, ALU, caps=False)
                m.beam((-w / 2, h / 2 + ext, 0), (w / 2, h / 2 + ext, 0), 0.035, 0.04, ALU, caps=False)
                def put(pts, mat):
                    q = [(a - w / 2, h / 2 - b, 0.012) for a, b in pts]; m.face(q, mat, (0, 0, 1)); m.face([(x, y, -0.012) for x, y, _ in q], mat, (0, 0, -1))
                for half in (0, 1):
                    n = 2 * i + half; line = wash + 0.16 * math.sin(n * 0.7 + side * 2) * math.sin(n * 0.23 + 1) + 0.22 * (roll(tag, side, n) - 0.5); t = min(1.0, max(0.0, (j + 1) - line * rows))
                    clings(lambda pts, mat: put([(a + half * w / 2, b) for a, b in pts], mat), w / 2, h, f"{p.name}{half}", t)
                made.append(p)
    return made
