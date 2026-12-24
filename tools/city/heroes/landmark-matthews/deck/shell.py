"""Where a car park meets the hill and the street: ground put back beside its walls, aprons, plinths, outer walls along sloping decks, guards beside ramps."""
from core import *


def verge(G, name, a, b, wide, material="gravelRoof#8a7f6b@0.4", step=4.0, lift=0.05):
    """Ground put back beside a wall in the hill, at its surveyed height. a to b runs along the wall with the open side on the left."""
    l = math.dist(a, b); d = ((b[0] - a[0]) / l, (b[1] - a[1]) / l); n = (-d[1], d[0]); k = max(1, round(l / step)); out = []
    for i in range(k):
        t0, t1 = l * i / k, l * (i + 1) / k; q = [(a[0] + d[0] * t + n[0] * o, a[1] + d[1] * t + n[1] * o) for t, o in ((t0, 0), (t1, 0), (t1, wide), (t0, wide))]; h = [G.land(*p) + lift for p in q]; mid = sum(h) / 4; along, across = (h[1] + h[2] - h[0] - h[3]) / 4, (h[2] + h[3] - h[0] - h[1]) / 4
        c = [(*p, mid + along * e + across * f) for p, (e, f) in zip(q, ((-1, -1), (1, -1), (1, 1), (-1, 1)))]; m0 = (sum(p[0] for p in q) / 4, sum(p[1] for p in q) / 4)
        p = G.tilted(G.id(name), c, 0.3, "slab", 1, supports=",".join(G.under(0, *m0, most=1, reach=40) or G.under(-1, *m0, most=1, reach=40)), need=0.1, health=2500); m = Sloped(p, False); m.face(c, material, (0, 0, 1)); low = [(x, y, z - 0.45) for x, y, z in c]
        for j in range(4): e = (j + 1) % 4; m.face([c[j], c[e], low[e], low[j]], material, (c[j][0] + c[e][0] - 2 * m0[0], c[j][1] + c[e][1] - 2 * m0[1], 0))
        out.append((p, m, c))
    return out


def apron(G, k, rect, side, n=3, over="concrete#a29d90@0.35"):
    """Concrete between the street and deck k: level with the deck at the wall, with the ground at its far end. `side`: 'w', 'e', 'n', 's' of the building."""
    x0, y0, x1, y1 = rect; z = G.Z[k]
    for i in range(n):
        if side in "we":
            ya, yb = y0 + (y1 - y0) * i / n, y0 + (y1 - y0) * (i + 1) / n; ym = (ya + yb) / 2; far = x0 if side == "w" else x1; h = G.land(far, ym) + 0.03; a, b = (h, z) if side == "w" else (z, h); c = [(x0, ya, a), (x1, ya, b), (x1, yb, b), (x0, yb, a)]
        else:
            xa, xb = x0 + (x1 - x0) * i / n, x0 + (x1 - x0) * (i + 1) / n; xm = (xa + xb) / 2; far = y0 if side == "s" else y1; h = G.land(xm, far) + 0.03; a, b = (h, z) if side == "s" else (z, h); c = [(xa, y0, a), (xb, y0, a), (xb, y1, b), (xa, y1, b)]
        p = G.tilted(G.id("apron"), c, 0.3, "slab", k, supports=G.under(k - 1, (c[0][0] + c[1][0]) / 2, (c[0][1] + c[2][1]) / 2, most=1, reach=40)[0], need=0.1, health=3000); m = Sloped(p, False); m.face(c, over, (0, 0, 1)); low = [(x, y, z_ - 0.5) for x, y, z_ in c]
        for j in range(4): e = (j + 1) % 4; m.face([c[j], c[e], low[e], low[j]], EDGE, (c[j][0] + c[e][0] - c[0][0] - c[2][0], c[j][1] + c[e][1] - c[0][1] - c[2][1], 0))


def plinth(G, name, a, b, k, face, step=7.9, back="concreteWorn#8d897e@0.4"):
    """Wall from the ground up to the beams of deck k, where the ground lies lower than that. Outdoors on the left of a to b."""
    l = math.dist(a, b); at = lambda t: (a[0] + (b[0] - a[0]) * t / l, a[1] + (b[1] - a[1]) * t / l); top = G.Z[k] - SLAB - BEAM; n = max(1, round(l / step))
    for i in range(n):
        t0, t1 = l * i / n, l * (i + 1) / n; ground = min(G.land(*at(t)) for t in (t0, (t0 + t1) / 2, t1))
        if ground < top - 0.02: G.wall(name, at(t0), at(t1), ground - 0.5, top, 0, face, back, 0.3, held=lambda p: ",".join(G.under(k - 1, *p, most=2, reach=14)) or None, step=99)


def slope_band(G, k, x, y0, y1, out, face, back=EDGE, foot=None, high=1.07):
    """The outer wall along a ramp that runs on the edge of the building: it follows the slope. `out`: -1 when outdoors lies at smaller x. `foot(y)`: how deep it reaches; as deep as the beams if None."""
    ys = [y0] + [y for y in G.ys if y0 + 0.5 < y < y1 - 0.5] + [y1]; made = []
    for c, d in zip(ys, ys[1:]):
        q = G.piece(k, x - out * 0.4, (c + d) / 2, True); a, b = ((x, c), (x, d)) if out < 0 else ((x, d), (x, c)); y = (lambda t, c=c: c + t) if out < 0 else (lambda t, d=d: d - t); z = lambda t, y=y, q=q: q.z(x, y(t))
        lo = (lambda t, y=y: foot(y(t))) if foot else (lambda t, z=z: z(t) - SLAB - BEAM); held = q.name if not foot else (lambda p: ",".join(G.under(k - 1, *p, most=2, reach=14)) or None)
        f, w = G.wall(f"b{k}", a, b, lo, lambda t, z=z: z(t) + high, 0 if foot else k, face, back, 0.2, held, 99); made += w; m = f.mesh(w[0])
        for h in (-0.12, high - 0.22): m.upright([(0.012, z(0) + h), (d - c - 0.012, z(d - c) + h), (d - c - 0.012, z(d - c) + h + 0.035), (0.012, z(0) + h + 0.035)], 0.002, "concrete#6d675c@0.4")
    return made


def ramp_guards(G, k, x, side, least=0.47, skip=()):
    """Guards between the ramp from deck k and the flat decks beside it. `side`: where the ramp lies seen from the line x. Each span gets a curb on the ramp when that lies more than a step above deck k,
    and cables on deck k+1 when that lies more than a step above the ramp. Where both are a step apart the way is open."""
    run = next(r for r in G.runs if r[0] == k and r[1] - 0.1 < x + side < r[2] + 0.1); y0, y1 = min(p[0] for p in run[3]), max(p[0] for p in run[3]); ys = [y for y in G.ys if y0 - 0.01 <= y <= y1 + 0.01]
    beside = lambda level, y: any(q.gap(x - side * 0.4, y) < 0.05 for q in G.decks[level])
    for a, b in zip(ys, ys[1:]):
        m = (a + b) / 2; z = [G.piece(k, x + side * 0.3, m, True).z(0, v) for v in (a, b)]
        if (max(z) - G.Z[k] > least and beside(k, m)) or not beside(k, m): G.curb(k, x, a, b, side, k)
        if G.Z[k + 1] - min(z) > least and beside(k + 1, m) and (k + 1, m) not in skip: G.cables(k + 1, (x - side * 0.18, a + 0.36), (x - side * 0.18, b - 0.36))


def skin(G, ring, ground, face, back="concreteWorn#8d897e@0.4", skip=(), first=0, step=6.5, floors=None, high=1.07):
    """The outer wall of a car park in a hill, all round (`ring`: anticlockwise corners of the outer face). At each level a band up to the guard's height; where the ground outside reaches higher, the wall goes up with it,
    and closes altogether where the next level lies below the ground. `skip`: (level, (x0, y0, x1, y1)) boxes left open. `floors(k, x, y)`: whether level k reaches this edge. Returns the bands by (level, edge)."""
    out = {}; n = len(ring); Z = G.Z
    for e in range(n):
        a, b = ring[e], ring[(e + 1) % n]; a, b = b, a  # outdoors on the left
        l = math.dist(a, b); d = ((b[0] - a[0]) / l, (b[1] - a[1]) / l); at = lambda t, o=0.0: (a[0] + d[0] * t - d[1] * o, a[1] + d[1] * t + d[0] * o)
        for k in range(first, len(Z)):
            marks = {0.0, l}; line = 0 if abs(d[0]) > 0.5 else 1
            for v in (G.xs, G.ys)[line]: t = (v - a[line]) / d[line]; marks |= {t} if 1.0 < t < l - 1.0 else set()
            gaps = []
            for kk, (x0, y0, x1, y1) in skip:
                if kk != k: continue
                t0, t1 = sorted(((x0 if line == 0 else y0) - a[line]) / d[line] for x0, y0 in ((x0, y0), (x1, y1))); across = 1 - line; c = a[across]
                if (y0, x0)[line] - 0.01 <= c <= (y1, x1)[line] + 0.01 and t1 > 0 and t0 < l: gaps.append((t0, t1)); marks = {m for m in marks if abs(m - t0) > 0.7 and abs(m - t1) > 0.7 or m in (0.0, l)} | {t0, t1}
            marks = sorted(marks); runs = []; f = Facade(G.kit, G.id("skin"), a, b)
            for p, q in zip(marks, marks[1:]): m = max(1, math.ceil((q - p) / step - 0.1)); runs += [(p + (q - p) * i / m, p + (q - p) * (i + 1) / m) for i in range(m)]
            for s0, s1 in runs:
                mid = (s0 + s1) / 2
                if s1 - s0 < 0.05 or any(u - 0.01 <= s0 and s1 <= v + 0.01 for u, v in gaps) or (floors and not floors(k, *at(mid, -0.4))): continue
                g = max(ground(*at(t, 0.5)) for t in (s0, mid, s1)); low = min(ground(*at(t, 0.5)) for t in (s0, mid, s1)); above_ = Z[k + 1] - SLAB - BEAM if k + 1 < len(Z) else 99; hi = max(Z[k] + high, g + 0.35); hi = above_ if hi > above_ - 0.5 else hi
                lo = min(low, Z[k]) - 0.6 if k == first else Z[k] - SLAB - BEAM
                if k == first: held = ",".join(G.under(k - 1, *at(mid, -0.3), most=2, reach=16))
                else: held = ",".join(dict.fromkeys(min(G.decks[k], key=lambda q: q.gap(*at(s, -0.35))).name for s in (s0 + 0.3, s1 - 0.3)))
                w = f.panel(G.id(f"s{k}"), s0, s1, lo, hi, "concrete", 0.2, max(k, 1) if k > first else 0, supports=held, need=0.5); m = f.mesh(w); buried = hi - 0.2 < g and k + 1 < len(Z) and hi == above_ and low > hi - 0.1; out.setdefault((k, e), (f, []))[1].append((w, m, s0, s1)); u, v = s0 + 0.012, s1 - 0.012
                if not buried: m.upright([(u, lo), (v, lo), (v, hi), (u, hi)], 0, face)
                m.upright([(s0, lo), (s1, lo), (s1, hi), (s0, hi)], -0.2, back if hi > Z[k] + high + 0.2 else EDGE, -1); m.quad((s0, 0, hi), (s1, 0, hi), (s1, -0.2, hi), (s0, -0.2, hi), face, (0, 0, 1))
                if k > first: m.quad((s0, 0, lo), (s1, 0, lo), (s1, -0.2, lo), (s0, -0.2, lo), EDGE, (0, 0, -1))
                for x, o in ((s0, -1), (s1, 1)): m.quad((x, 0, lo), (x, -0.2, lo), (x, -0.2, hi), (x, 0, hi), EDGE, (o, 0, 0))
                if not buried:
                    for h in (Z[k] - 0.12, hi - 0.22): m.upright([(u, h), (v, h), (v, h + 0.035), (u, h + 0.035)], 0.002, "concrete#6d675c@0.4")
    return out


def fields(G, name, rects, height, material, step=4.0, lift=0.04, k=None):
    """Ground put back over a cut, in cells, each a plane through the wanted heights at its corners (the mean of the four where they are no plane)."""
    k = min(q for q in G.carry if G.carry[q]) if k is None else k; out = []
    for x0, y0, x1, y1 in rects:
        n, m = max(1, round((x1 - x0) / step)), max(1, round((y1 - y0) / step))
        for i in range(n):
            for j in range(m):
                a, b, c, d = x0 + (x1 - x0) * i / n, x0 + (x1 - x0) * (i + 1) / n, y0 + (y1 - y0) * j / m, y0 + (y1 - y0) * (j + 1) / m; q = [(a, c), (b, c), (b, d), (a, d)]; h = [height(*p) + lift for p in q]; mid = sum(h) / 4; u, v = (h[1] + h[2] - h[0] - h[3]) / 4, (h[2] + h[3] - h[0] - h[1]) / 4
                z = [mid - u - v, mid + u - v, mid + u + v, mid - u + v]; pts = [(*p, w) for p, w in zip(q, z)]; g = G.under(k, (a + b) / 2, (c + d) / 2, most=1, reach=60)[0]; p = G.tilted(G.id(name), pts, 0.3, "slab", 1, supports=g, need=0.1, health=2500); mesh = Sloped(p, False); mesh.face(pts, material, (0, 0, 1)); out.append((p, mesh, pts))
                for e in range(4): r, s = pts[e], pts[(e + 1) % 4]; mesh.face([r, s, (s[0], s[1], s[2] - 0.6), (r[0], r[1], r[2] - 0.6)], material, ((r[0] + s[0]) / 2 - (a + b) / 2, (r[1] + s[1]) / 2 - (c + d) / 2, 0))
    return out


def drive_way(G, k, rect, side, over="concrete#a29d90@0.35", step=1.8):
    """A paved way from a street to deck k in small cells: level with the deck at the wall, with the ground at its far end, soft at both ends. Smoother than `apron` where the ground also falls across the way."""
    x0, y0, x1, y1 = rect; z = G.Z[k]
    def height(x, y):
        t = {"w": (x1 - x) / (x1 - x0), "e": (x - x0) / (x1 - x0), "n": (y - y0) / (y1 - y0), "s": (y1 - y) / (y1 - y0)}[side]; t = max(0.0, min(1.0, t)); e = 0.6 * t + 0.4 * t * t * (3 - 2 * t); far = G.land(*{"w": (x0, y), "e": (x1, y), "n": (x, y1), "s": (x, y0)}[side]); return z - 0.04 + (far - z + 0.03) * e
    return fields(G, "way", [rect], height, over, step)
