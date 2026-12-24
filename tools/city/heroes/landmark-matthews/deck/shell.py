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
    run = next(r for r in G.runs if r[0] == k); y0, y1 = min(p[0] for p in run[3]), max(p[0] for p in run[3]); ys = [y for y in G.ys if y0 - 0.01 <= y <= y1 + 0.01]
    beside = lambda level, y: any(q.gap(x - side * 0.4, y) < 0.05 for q in G.decks[level])
    for a, b in zip(ys, ys[1:]):
        m = (a + b) / 2; z = [G.piece(k, x + side * 0.3, m, True).z(0, v) for v in (a, b)]
        if (max(z) - G.Z[k] > least and beside(k, m)) or not beside(k, m): G.curb(k, x, a, b, side, k)
        if G.Z[k + 1] - min(z) > least and beside(k + 1, m) and (k + 1, m) not in skip: G.cables(k + 1, (x - side * 0.18, a + 0.36), (x - side * 0.18, b - 0.36))
