"""Hipped roofs over any union of rectangles, all with one pitch: the higher of the single hips wins, which gives the valleys."""
import math

DARKER = "paint#43382c@0.3"


def _clip(poly, a, b, c):
    """What is left of a convex polygon where a*x + b*y <= c."""
    out = []
    for p, q in zip(poly, poly[1:] + poly[:1]):
        s, t = a * p[0] + b * p[1] - c, a * q[0] + b * q[1] - c
        if s <= 1e-9: out.append(p)
        if (s < -1e-9 and t > 1e-9) or (s > 1e-9 and t < -1e-9): k = s / (s - t); out.append((p[0] + (q[0] - p[0]) * k, p[1] + (q[1] - p[1]) * k))
    out = [p for i, p in enumerate(out) if math.dist(p, out[i - 1]) > 1e-4]
    return out if len(out) > 2 and abs(sum(p[0] * q[1] - q[0] * p[1] for p, q in zip(out, out[1:] + out[:1]))) > 0.02 else []


def _planes(r, eave, pitch):
    """For each side of a rectangle: height as (kx, ky, k0) and the half planes that bound its face."""
    x0, y0, x1, y1 = r; d = [(1, 0, -x0), (-1, 0, x1), (0, 1, -y0), (0, -1, y1)]  # distance from each side
    return [((pitch * a, pitch * b, eave + pitch * c), [(a - e, b - f, g - c) for e, f, g in d if (e, f, g) != (a, b, c)]) for a, b, c in d]


class Hips:
    def __init__(self, h, name, rects, eave, pitch, over, under, out=0.6, holes=(), storey=2, step=(4.2, 4.0), build="trussShingle", fascia="stucco#cbc0aa@0.4", cap=None, supports=None):
        self.h, self.panels, self.lines = h, [], []; grown = [(a - out, b - out, c + out, d + out) for a, b, c, d in rects]; low = eave - pitch * out; self.rects, self.low, self.pitch = grown, low, pitch; cap = cap or over; pieces = []
        for i, r in enumerate(grown):
            for plane, sides in _planes(r, low, pitch):
                face = [(r[0], r[1]), (r[2], r[1]), (r[2], r[3]), (r[0], r[3])]
                for s in sides: face = _clip(face, *s) if face else []
                todo = [face] if face else []
                for j, q in enumerate(grown):
                    if j == i: continue
                    keep = []
                    for p in todo:
                        rest = p
                        for a, b, c in ((1, 0, q[0]), (-1, 0, -q[2]), (0, 1, q[1]), (0, -1, -q[3])):
                            piece = _clip(rest, a, b, c)
                            if piece: keep.append(piece)
                            rest = _clip(rest, -a, -b, -c) if rest else []
                            if not rest: break
                        for (kx, ky, k0), marks in _planes(q, low, pitch) if rest else ():
                            piece = rest
                            for s in marks: piece = _clip(piece, *s) if piece else []
                            if not piece: continue
                            same = max(abs(kx - plane[0]), abs(ky - plane[1]), abs(k0 - plane[2])) < 1e-6
                            if same: piece = piece if i < j else []
                            else: piece = _clip(piece, kx - plane[0], ky - plane[1], plane[2] - k0)
                            if piece: keep.append(piece)
                    todo = keep
                for x0, y0, x1, y1 in holes:
                    keep = []
                    for p in todo:
                        for a, b, c in ((1, 0, x0), (-1, 0, -x1), (0, 1, y0), (0, -1, -y1)):
                            piece = _clip(p, a, b, c)
                            if piece: keep.append(piece)
                            p = _clip(p, -a, -b, -c) if p else []
                            if not p: break
                    todo = keep
                pieces += [(plane, p) for p in todo]
        for n, ((kx, ky, k0), p) in enumerate(pieces):
            made = h.kit.slope(f"{name}.{n}", [(x, y, kx * x + ky * y + k0) for x, y in p], build, storey, over, under, step=step, thickness=0.2); self.panels += [q for q in made or [] if q]
        if supports:
            for p in self.panels: p.props["supports"] = supports
        for i, ((ax, ay, a0), p) in enumerate(pieces):  # ridges and hips get a cap, open edges a board
            for u, v in zip(p, p[1:] + p[:1]):
                mid = ((u[0] + v[0]) / 2, (u[1] + v[1]) / 2); z = lambda q: ax * q[0] + ay * q[1] + a0
                if math.dist(u, v) < 0.3: continue
                if z(u) < low + 0.01 and z(v) < low + 0.01: self.draw((*u, z(u) - 0.08), (*v, z(v) - 0.08), 0.05, 0.2, fascia); continue
                for j in range(i):
                    (bx, by, b0), q = pieces[j]; on = lambda w: any(abs((d[0] - c[0]) * (w[1] - c[1]) - (d[1] - c[1]) * (w[0] - c[0])) < 0.02 * math.dist(c, d) and min(c[0], d[0]) - 0.02 <= w[0] <= max(c[0], d[0]) + 0.02 and min(c[1], d[1]) - 0.02 <= w[1] <= max(c[1], d[1]) + 0.02 for c, d in zip(q, q[1:] + q[:1]))
                    if not on(mid) or abs(ax - bx) + abs(ay - by) < 1e-6: continue
                    m = (sum(w[0] for w in p) / len(p), sum(w[1] for w in p) / len(p))
                    if ax * m[0] + ay * m[1] + a0 < bx * m[0] + by * m[1] + b0: self.draw((*u, z(u) + 0.03), (*v, z(v) + 0.03), 0.24, 0.06, cap)
                    break

    def draw(self, a, b, w, d, tone):
        """A bar from a to b, cut so that every piece belongs to the panel under it."""
        n = max(1, round(math.dist(a, b) / 2.6)); at = lambda t: tuple(a[k] + (b[k] - a[k]) * t for k in range(3))
        for i in range(n):
            u, v = at(i / n), at((i + 1) / n); mid = at((i + 0.5) / n); p = min(self.panels, key=lambda q: math.dist(q.center, mid)); p.mesh(None).beam(p.local(u), p.local(v), w, d, tone, up=self._up(p), caps=i in (0, n - 1))

    def _up(self, p): o, u = p.local((0, 0, 0)), p.local((0, 0, 1)); return tuple(u[k] - o[k] for k in range(3))

    def z(self, x, y):
        """Height of the roof's upper face over a point."""
        return max(self.low + self.pitch * min(x - r[0], r[2] - x, y - r[1], r[3] - y) for r in self.rects)
