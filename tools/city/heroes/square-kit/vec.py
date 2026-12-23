"""The few vector and matrix operations the square needs, so its models build in plain Python."""
import math


class Vector(tuple):
    def __new__(cls, v):
        return tuple.__new__(cls, v)
    x = property(lambda s: s[0]); y = property(lambda s: s[1]); z = property(lambda s: s[2])

    def __add__(self, o):
        return Vector(a + b for a, b in zip(self, o))

    def __sub__(self, o):
        return Vector(a - b for a, b in zip(self, o))

    def __mul__(self, k):
        return Vector(a * k for a in self)

    def __truediv__(self, k):
        return Vector(a / k for a in self)

    def __neg__(self):
        return Vector(-a for a in self)

    def dot(self, o):
        return sum(a * b for a, b in zip(self, o))

    def cross(self, o):
        return Vector((self[1] * o[2] - self[2] * o[1], self[2] * o[0] - self[0] * o[2], self[0] * o[1] - self[1] * o[0]))

    def lerp(self, o, t):
        return Vector(a + (b - a) * t for a, b in zip(self, o))

    @property
    def length(self):
        return math.sqrt(sum(a * a for a in self))

    def normalized(self):
        n = self.length
        return self / n if n > 1e-12 else self


class Matrix:
    """Rigid: three rows of rotation and a translation."""
    __slots__ = ("r", "t")

    def __init__(self, r=((1, 0, 0), (0, 1, 0), (0, 0, 1)), t=(0, 0, 0)):
        self.r, self.t = r, t

    @staticmethod
    def Translation(t):
        return Matrix(t=tuple(t))

    @staticmethod
    def Rotation(a, _size, axis):
        c, s = math.cos(a), math.sin(a)
        return Matrix({"X": ((1, 0, 0), (0, c, -s), (0, s, c)), "Y": ((c, 0, s), (0, 1, 0), (-s, 0, c)), "Z": ((c, -s, 0), (s, c, 0), (0, 0, 1))}[axis])

    @staticmethod
    def LocRot(loc, e):
        m = Matrix.Rotation(e[2], 4, "Z") @ Matrix.Rotation(e[1], 4, "Y") @ Matrix.Rotation(e[0], 4, "X")
        return Matrix(m.r, tuple(loc))

    def __matmul__(self, o):
        r, t = self.r, self.t
        if isinstance(o, Matrix):
            q = o.r
            return Matrix(tuple(tuple(r[i][0] * q[0][j] + r[i][1] * q[1][j] + r[i][2] * q[2][j] for j in range(3)) for i in range(3)), tuple(self @ o.t))
        x, y, z = o
        return Vector((r[0][0] * x + r[0][1] * y + r[0][2] * z + t[0], r[1][0] * x + r[1][1] * y + r[1][2] * z + t[1], r[2][0] * x + r[2][1] * y + r[2][2] * z + t[2]))

    def inverted(self):
        r, t = self.r, self.t
        q = tuple(zip(*r))
        return Matrix(q, tuple(-(q[i][0] * t[0] + q[i][1] * t[1] + q[i][2] * t[2]) for i in range(3)))

    def to_translation(self):
        return Vector(self.t)


def area2(p):
    return sum(a[0] * b[1] - b[0] * a[1] for a, b in zip(p, p[1:] + p[:1]))


def _inside(p, a, b, c):
    f = lambda u, v: (v[0] - u[0]) * (p[1] - u[1]) - (v[1] - u[1]) * (p[0] - u[0])
    return f(a, b) >= -1e-12 and f(b, c) >= -1e-12 and f(c, a) >= -1e-12


def triangulate(pts):
    """Ear clipping for one ring, counter-clockwise. Returns triples of indices."""
    ids, out = list(range(len(pts))), []
    guard = 0
    while len(ids) > 3 and guard < 4000:
        guard += 1
        n = len(ids); best = None
        for i in range(n):
            a, b, c = ids[i - 1], ids[i], ids[(i + 1) % n]
            A, B, C = pts[a], pts[b], pts[c]
            turn = (B[0] - A[0]) * (C[1] - A[1]) - (B[1] - A[1]) * (C[0] - A[0])
            if turn <= 1e-12:
                if abs(turn) <= 1e-12 and best is None:
                    best = (i, None)
                continue
            if any(_inside(pts[k], A, B, C) for k in ids if k not in (a, b, c) and pts[k] not in (A, B, C)):
                continue
            best = (i, (a, b, c)); break
        if best is None:
            break
        if best[1]:
            out.append(best[1])
        ids.pop(best[0])
    if len(ids) == 3:
        out.append(tuple(ids))
    return out


def bridge(outer, holes):
    """Cuts slits from the outer ring to its holes so that ear clipping sees one ring."""
    ring = list(outer)
    for h in sorted(holes, key=lambda h: -max(p[0] for p in h)):
        k = max(range(len(h)), key=lambda i: h[i][0]); p = h[k]
        cross = lambda a, b, c: (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])

        def clear(q):
            loops = [ring] + [x for x in holes]
            for loop in loops:
                for a, b in zip(loop, loop[1:] + loop[:1]):
                    if p in (a, b) or q in (a, b):
                        continue
                    if cross(p, q, a) * cross(p, q, b) < 0 and cross(a, b, p) * cross(a, b, q) < 0:
                        return False
            return True
        order = sorted(range(len(ring)), key=lambda i: (ring[i][0] - p[0]) ** 2 + (ring[i][1] - p[1]) ** 2)
        j = next((i for i in order if clear(ring[i])), order[0])
        ring = ring[:j + 1] + h[k:] + h[:k + 1] + ring[j:]
    return ring
