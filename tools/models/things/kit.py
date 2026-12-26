"""Solids for small things. The game's axes: x right, y up, z towards the viewer, metres. Everything is made of corners that know their place, direction,
spot on the sheet, colour and finish. `level` 0 is close, 1 from about 6 m, 2 far away: the same calls then leave out what nobody can see."""
import math, random
import numpy as np
from sheet import SIZE, METRE, STRIPS, PRINTS

METAL = dict(steel=.9, zinc=.85, paint=0.)
# What a strip's roughness is on the average. Low has only that.
ROUGH = dict(paint=.48, steel=.4, zinc=.46, pine=.78, cloth=.87, vinyl=.52, card=.88, pages=.9, webbing=.86, rope=.9)


def rgb(h):
    c = [((h >> s) & 255) / 255 for s in (16, 8, 0)]
    return np.array([v / 12.92 if v <= .04045 else ((v + .055) / 1.055) ** 2.4 for v in c])


def turn(x=0., y=0., z=0.):
    """The same order as in the game: first z, then x, then y."""
    cx, sx, cy, sy, cz, sz = math.cos(x), math.sin(x), math.cos(y), math.sin(y), math.cos(z), math.sin(z)
    return np.array([[cy, 0, sy], [0, 1, 0], [-sy, 0, cy]]) @ np.array([[1, 0, 0], [0, cx, -sx], [0, sx, cx]]) @ np.array([[cz, -sz, 0], [sz, cz, 0], [0, 0, 1]])


def along(a, b):
    """A frame whose y goes from a to b."""
    y = np.subtract(b, a).astype(float)
    y /= np.linalg.norm(y)
    x = np.cross(y, (0, 0, 1) if abs(y[2]) < .9 else (1, 0, 0))
    x /= np.linalg.norm(x)
    return np.stack([x, y, np.cross(x, y)], 1)


class Thing:
    def __init__(self, level=0, seed=1):
        self.level, self.r, self.seed, self.count = level, random.Random(seed), seed, 0
        self.p, self.n, self.uv, self.c, self.f, self.t = [], [], [], [], [], []
        # For what moves by bones: a function from places to a list of (bone, share) each.
        self.hold, self.w = None, []
        # Glass and polish: below 1 the picture is stretched until its grain is gone.
        self.grain = 1.
        # The least light a corner gets, for a plate that lies open but has its corners under what is fixed on it.
        self.open, self.o_ = 0., []
        self.R, self.o = np.eye(3), np.zeros(3)

    # --- where -------------------------------------------------------------------------------------------------------------------------------
    def at(self, o=(0, 0, 0), R=None):
        """with-block: everything inside sits in this frame."""
        me = self

        class Hold:
            def __enter__(self):
                self.was = me.R, me.o
                me.o = me.o + me.R @ np.asarray(o, float)
                me.R = me.R @ (np.eye(3) if R is None else R)

            def __exit__(self, *_):
                me.R, me.o = self.was
        return Hold()

    def put(self, p, n, uv, tint, tris, metal=0., gloss=1., wear=0., strip=None):
        """`gloss` multiplies the roughness of the sheet: below 1 is shinier. `wear` lightens (edges) or darkens (negative)."""
        p, n = np.asarray(p, float) @ self.R.T + self.o, np.asarray(n, float) @ self.R.T
        uv = np.asarray(uv, float)
        uv = uv[0] + (uv - uv[0]) * self.grain
        k = len(self.p)
        if self.hold:
            self.w.extend(self.hold(q) for q in p)
        tint = np.broadcast_to(np.asarray(tint, float) * (1 + np.asarray(wear, float).reshape(-1, 1) if np.ndim(wear) else np.asarray(tint, float) * 0 + 1 + wear), (len(p), 3))
        self.o_.extend([self.open] * len(p)); self.p.extend(p); self.n.extend(n / np.linalg.norm(n, axis=1, keepdims=True)); self.uv.extend(uv); self.c.extend(tint)
        self.f.extend([(gloss, metal, min(1., gloss * ROUGH.get(strip, .76)))] * len(p)); self.t.extend((np.asarray(tris) + k).tolist())

    def spot(self, strip, wide):
        """A random place in a strip that has `wide` metres of it below."""
        top, tall = STRIPS[strip]
        room = tall / METRE - 12 / SIZE - wide
        return self.s.random() * 2, (top + 6) / METRE + max(0, room) * self.s.random(), min(1., (tall - 12) / METRE / max(wide, 1e-6))

    def next(self):
        """Every solid has chances of its own, or leaving one out far away would change the wood of all that follow."""
        self.count += 1
        self.s = random.Random(self.seed * 9973 + self.count)

    def tiny(self, size):
        """Too small to be seen from where this level is used."""
        return size < (0, .02, .065)[self.level]

    # --- solids ------------------------------------------------------------------------------------------------------------------------------
    def box(self, strip, at, size, tint=(1, 1, 1), R=None, bevel=.003, metal=None, gloss=1., wear=.16, grain=None, skip='', bend=None, cuts=0, scale=1.):
        """Six faces with broken edges. The strip runs along the longest side, or along `grain`. `skip` leaves out faces nobody sees, such as '-y'."""
        self.next()
        if self.tiny(max(size)):
            return
        with self.at(at, R):
            half = np.asarray(size, float) / 2
            metal = METAL.get(strip, 0.) if metal is None else metal
            b = 0. if self.level or bevel is None else min(bevel, half.min() * .7)
            g = 'xyz'.index(grain) if grain else int(np.argmax(half))
            faces = {}
            for a in range(3):
                for s in (-1, 1):
                    if ('-' if s < 0 else '+') + 'xyz'[a] in skip.split():
                        continue
                    u = g if g != a else (a + 1) % 3 if half[(a + 1) % 3] >= half[(a + 2) % 3] else (a + 2) % 3
                    v = 3 - a - u
                    U, V, k = self.spot(strip, 2 * half[v] * scale)
                    faces[a, s] = u, v, U, V, k * scale
                    m = cuts + 1 if u == g and not self.level == 2 else 1
                    P, N, T, tri = [], [], [], []
                    n = np.zeros(3); n[a] = s
                    for i in range(m + 1):
                        for q in (-1, 1):
                            p = np.zeros(3); p[a] = s * half[a]; p[u] = (2 * i / m - 1) * (half[u] - b); p[v] = q * (half[v] - b)
                            P.append(p); N.append(n); T.append((U + (p[u] + half[u]) * scale, V + (p[v] + half[v]) * k * scale))
                    flip = (np.cross(np.eye(3)[u], np.eye(3)[v])[a] * s) < 0
                    for i in range(m):
                        q = [2 * i, 2 * i + 2, 2 * i + 3, 2 * i + 1]
                        q = q[::-1] if flip else q
                        tri += [(q[0], q[1], q[2]), (q[0], q[2], q[3])]
                    self._bent(P, N, T, tint, tri, metal, gloss, 0., bend, strip)
            if not b:
                return
            # The broken edges take their picture from one of their two faces, a little lighter: that is where hands and floors wear a thing.
            for a in range(3):
                for c in range(a + 1, 3):
                    e = 3 - a - c
                    for s in (-1, 1):
                        for t in (-1, 1):
                            if (a, s) not in faces or (c, t) not in faces:
                                continue
                            base = (a, s) if (a, s) in faces else (c, t)
                            u, v, U, V, k = faces[base]
                            P, N, T = [], [], []
                            m = cuts + 1 if e == g else 1
                            for i in range(m + 1):
                                for w in (0, 1):
                                    p = np.zeros(3); p[e] = (2 * i / m - 1) * (half[e] - b); p[a] = s * (half[a] - (b if w else 0)); p[c] = t * (half[c] - (0 if w else b))
                                    n = np.zeros(3); n[a] = s * (.35 if w else 1); n[c] = t * (1 if w else .35)
                                    P.append(p); N.append(n)
                                    q = p.copy()
                                    T.append((U + (q[u] + half[u]) * scale, V + (q[v] + half[v]) * k))
                            tri = []
                            flip = np.dot(np.cross(P[2] - P[0], P[1] - P[0]), np.asarray(N[0]) + N[1]) < 0
                            for i in range(m):
                                q = [2 * i, 2 * i + 2, 2 * i + 3, 2 * i + 1]
                                q = q if flip else q[::-1]
                                tri += [(q[0], q[1], q[2]), (q[0], q[2], q[3])]
                            self._bent(P, N, T, tint, tri, metal, gloss, wear, bend, strip)

    def _bent(self, P, N, T, tint, tri, metal, gloss, wear, bend, strip):
        P = np.asarray(P, float)
        if bend:
            P = np.array([bend(p) for p in P])
            if not wear:
                # A face that was bent looks somewhere else now.
                was, N, tri = np.asarray(N, float), np.zeros((len(P), 3)), np.asarray(tri)
                f = np.cross(P[tri[:, 1]] - P[tri[:, 0]], P[tri[:, 2]] - P[tri[:, 0]])
                f *= np.sign((f * was[tri[:, 0]]).sum(1, keepdims=True))
                for j in range(3):
                    np.add.at(N, tri[:, j], f)
        self.put(P, N, T, tint, tri, metal, gloss, wear, strip)

    def turned(self, strip, profile, tint=(1, 1, 1), at=(0, 0, 0), R=None, n=20, metal=None, gloss=1., start=0., span=2 * math.pi, dent=None, print_=None, sharp=.6, flip=False, tints=None):
        """A profile of (radius, height) round the y axis, from the bottom outside up. With `print_` the round face carries that print once round."""
        self.next()
        q = np.asarray(profile, float)
        if self.tiny(max(2 * q[:, 0].max(), np.ptp(q[:, 1]))):
            return
        n = max(5, int(n * (1, .6, .34)[self.level]))
        metal = METAL.get(strip, 0.) if metal is None else metal
        with self.at(at, R):
            pr = np.asarray(profile, float)
            seg = pr[1:] - pr[:-1]
            long = np.linalg.norm(seg, axis=1)
            nor = np.stack([seg[:, 1], -seg[:, 0]], 1) / np.maximum(long, 1e-9)[:, None] * (-1 if flip else 1)
            # A long profile runs up and down in its strip, a shorter one has to fit in.
            tall = STRIPS[strip][1] / METRE - 12 / SIZE if strip else 1
            U, V, k = self.spot(strip, long.sum() if .09 < long.sum() <= tall else min(long.sum(), .09)) if strip else (0, 0, 1)
            wide = max(pr[:, 0])
            run = 0.
            for j in range(len(seg)):
                if long[j] < 1e-7:
                    continue
                # Soft where the profile turns gently, hard where it has an edge.
                ends = []
                for i, other in ((j, j - 1), (j + 1, j + 1)):
                    m = nor[j]
                    if 0 <= other < len(seg) and long[other] > 1e-7 and nor[j] @ nor[other] > sharp:
                        m = nor[j] + nor[other]
                    ends.append((pr[i], m, run if i == j else run + long[j], tints[i] if tints else 1.))
                run += long[j]
                P, N, T, tri, C = [], [], [], [], []
                tall = STRIPS[strip][1] / METRE - 12 / SIZE if strip else 1
                for i in range(n + 1):
                    a = start + span * i / n
                    for (r, y), m, d, tone in ends:
                        s, c = math.sin(a), math.cos(a)
                        q = 1 + (dent(a, y) if dent else 0)
                        P.append((r * q * s, y, r * q * c)); N.append((m[0] * s, m[1], m[0] * c)); C.append(tone - 1)
                        if print_:
                            x0, y0, w, h = PRINTS[print_]
                            f = (y - pr[j][1]) / max(1e-6, pr[j + 1][1] - pr[j][1])
                            T.append(((x0 + 1 + (w - 2) * i / n) / SIZE * 2, (y0 + h - 1 - (h - 2) * f) / SIZE * 2))
                        else:
                            zig = abs((d / tall) % 2 - 1) * tall if long.sum() > tall else d
                            lo = STRIPS[strip][0] / METRE + 6 / SIZE
                            T.append((U + a * wide, lo + zig if long.sum() > tall else V + d))
                for i in range(n):
                    q = [2 * i, 2 * i + 2, 2 * i + 3, 2 * i + 1]
                    q = q[::-1] if flip else q
                    if ends[0][0][0] > 1e-6:
                        tri.append((q[0], q[1], q[2]) if not flip else (q[3], q[2], q[1]))
                    if ends[1][0][0] > 1e-6:
                        tri.append((q[0], q[2], q[3]) if not flip else (q[3], q[1], q[0]))
                self.put(P, N, T, tint, tri, metal, gloss, np.array(C), strip)

    def rod(self, strip, a, b, d, tint=(1, 1, 1), n=8, metal=None, gloss=1., caps=True, d2=None):
        a, b = np.asarray(a, float), np.asarray(b, float)
        long, e = np.linalg.norm(b - a), d if d2 is None else d2
        pr = [(d / 2, 0), (e / 2, long)]
        if caps:
            pr = [(0, 0), *pr, (0, long)]
        self.turned(strip, pr, tint, a, along(a, b), n, metal, gloss)

    def tube(self, strip, way, d, tint=(1, 1, 1), n=7, metal=None, gloss=1., steps=3, flat=1., up=None, closed=False):
        """A bent rod through points. `flat` below 1 makes a strap of it: d wide, d * flat thick; `up` is where its broad side looks."""
        self.next()
        if d < (0, .0028, .006)[self.level]:
            return
        n = max(3, int(n * (1, .7, .5)[self.level])); steps = max(1, int(steps * (1, .67, .34)[self.level]))
        w = np.asarray(way, float); m = len(w); pts = []
        for i in range(m if closed else m - 1):
            q = [w[(i + k) % m] if closed else w[min(m - 1, max(0, i + k))] for k in (-1, 0, 1, 2)]
            for j in range(steps):
                t = j / steps
                pts.append(.5 * (2 * q[1] + (q[2] - q[0]) * t + (2 * q[0] - 5 * q[1] + 4 * q[2] - q[3]) * t * t + (3 * q[1] - q[0] - 3 * q[2] + q[3]) * t ** 3))
        pts.append(pts[0] if closed else w[-1])
        pts = np.array(pts)
        metal = METAL.get(strip, 0.) if metal is None else metal
        U, V, k = self.spot(strip, min(math.pi * d, (STRIPS[strip][1] - 12) / METRE))
        P, N, T, tri, run = [], [], [], [], 0.
        x = None
        for i, p in enumerate(pts):
            t = pts[min(i + 1, len(pts) - 1)] - pts[max(i - 1, 0)] if not (closed and i in (0, len(pts) - 1)) else pts[1] - pts[-2]
            t /= np.linalg.norm(t)
            ref = np.asarray(up, float) if up is not None else x if x is not None else np.array((0, 0, 1.) if abs(t[2]) < .8 else (1., 0, 0))
            if abs(ref @ t) > .995 * np.linalg.norm(ref):
                ref = np.array((0, 0, 1.) if abs(t[2]) < .8 else (1., 0, 0))
            z = ref - t * (ref @ t); z /= np.linalg.norm(z); x = z
            s = np.cross(t, z)
            if i:
                run += np.linalg.norm(p - pts[i - 1])
            for j in range(n + 1):
                a = 2 * math.pi * j / n
                P.append(p + (s * math.sin(a) + z * math.cos(a) * flat) * d / 2); N.append(s * math.sin(a) * flat + z * math.cos(a))
                T.append((U + run, V + min(math.pi * d, (STRIPS[strip][1] - 12) / METRE) * abs(2 * j / n - 1)))
        for i in range(len(pts) - 1):
            for j in range(n):
                a, b = i * (n + 1) + j, (i + 1) * (n + 1) + j
                tri += [(a, b, b + 1), (a, b + 1, a + 1)]
        self.put(P, N, T, tint, tri, metal, gloss, 0., strip)

    def taper(self, strip, way, tint=(1, 1, 1), n=8, metal=None, gloss=1., flat=(1., 1.)):
        """A bent rod that changes its thickness: (x, y, z, d) each. Claws, hooks, blades."""
        self.next()
        q = np.asarray(way, float)
        if self.tiny(np.ptp(q[:, :3], axis=0).max() + q[:, 3].max()):
            return
        n = max(4, int(n * (1, .7, .5)[self.level]))
        if self.level and len(q) > 4:
            q = np.vstack([q[:-1:self.level + 1], q[-1:]])
        metal = METAL.get(strip, 0.) if metal is None else metal
        U, V, k = self.spot(strip, min(math.pi * q[:, 3].max(), (STRIPS[strip][1] - 12) / METRE))
        P, N, T, tri, run, last = [], [], [], [], 0., None
        for i in range(len(q)):
            lo, hi = max(i - 1, 0), min(i + 1, len(q) - 1)
            d = q[hi, :3] - q[lo, :3]; long = np.linalg.norm(d); d /= long
            slope = max(-4, min(4, (q[hi, 3] - q[lo, 3]) / 2 / long))
            a = last if last is not None else np.array((1., 0, 0) if abs(d[0]) < .8 else (0, 1., 0))
            a = a - d * (a @ d); a /= np.linalg.norm(a); last = a; b = np.cross(d, a)
            run += np.linalg.norm(q[i, :3] - q[lo, :3]) if i else 0
            for j in range(n + 1):
                g = 2 * math.pi * j / n; c, s = math.cos(g), math.sin(g)
                P.append(q[i, :3] + (a * c * flat[0] + b * s * flat[1]) * max(q[i, 3], 1e-4) / 2); N.append(a * c / flat[0] + b * s / flat[1] - d * slope)
                T.append((U + run, V + min(math.pi * q[:, 3].max(), (STRIPS[strip][1] - 12) / METRE) * abs(2 * j / n - 1)))
        for i in range(len(q) - 1):
            for j in range(n):
                a, b = i * (n + 1) + j, (i + 1) * (n + 1) + j
                tri += [(a, b, b + 1), (a, b + 1, a + 1)]
        self.put(P, N, T, tint, tri, metal, gloss, 0., strip)

    def sheet(self, strip, rows, tint=(1, 1, 1), both=True, metal=None, gloss=1., slant=0., thick=.0006, plan=False):
        """A thin skin through rows of points, seen from both sides. `slant` lets the picture run askew: the barbs of a feather. `plan`: lying flat, the picture seen from above."""
        self.next()
        r = np.asarray(rows, float); m, n = r.shape[:2]
        metal = METAL.get(strip, 0.) if metal is None else metal
        U, V, k = self.spot(strip, np.ptp(r[..., 2]) if plan else np.linalg.norm(r[0, -1] - r[0, 0]) + 1e-4)
        nor = np.cross(np.gradient(r, axis=0), np.gradient(r, axis=1)); nor /= np.maximum(np.linalg.norm(nor, axis=2, keepdims=True), 1e-12)
        for s in ((1, -1) if both else (1,)):
            P, N, T, tri = [], [], [], []
            for i in range(m):
                for j in range(n):
                    u, v = np.linalg.norm(r[i, 0] - r[0, 0]), np.linalg.norm(r[i, j] - r[i, 0])
                    P.append(r[i, j] + nor[i, j] * s * thick / 2); N.append(nor[i, j] * s); T.append((U + r[i, j, 0] + 2, V + r[i, j, 2] - r[..., 2].min()) if plan else (U + u + slant * v, V + v * k + slant * u * .3))
            for i in range(m - 1):
                for j in range(n - 1):
                    a, b = i * n + j, (i + 1) * n + j
                    tri += [(a, b, b + 1), (a, b + 1, a + 1)]
            self.put(P, N, T, tint, tri, metal, gloss, 0., strip)

    def sack(self, strip, at, size, tint=(1, 1, 1), R=None, n=(10, 10, 7), square=5., shape=None, gloss=1., skip=None, metal=0.):
        """A soft body: a box with round corners, whose skin `shape(p)` may push about. `square` 2 is an egg, 8 nearly a box."""
        self.next()
        n = [max(2, int(round(k * (1, .6, .36)[self.level]))) for k in n]
        half = np.asarray(size, float) / 2
        with self.at(at, R):
            for a in range(3):
                for s in (-1, 1):
                    if skip == ('-' if s < 0 else '+') + 'xyz'[a]:
                        continue
                    u, v = [(2, 1), (0, 2), (0, 1)][a]
                    U, V, k = self.spot(strip, 2 * half[v])
                    def skin(i, j):
                        q = np.zeros(3); q[a] = s
                        # Rows close to the edges, where it curves.
                        q[u], q[v] = math.tanh(1.5 * i) / math.tanh(1.5), math.tanh(1.5 * j) / math.tanh(1.5)
                        r = (abs(q) ** square).sum() ** (-1 / square)
                        p = q * r * half
                        return shape(p, half) if shape else p
                    P, N, T, tri = [], [], [], []
                    for i in range(n[u] + 1):
                        for j in range(n[v] + 1):
                            x, y = 2 * i / n[u] - 1, 2 * j / n[v] - 1
                            p, e = skin(x, y), 2e-3
                            q = np.cross(skin(x + e, y) - skin(x - e, y), skin(x, y + e) - skin(x, y - e))
                            q = q * np.sign(np.cross(np.eye(3)[u], np.eye(3)[v])[a] * s)
                            P.append(p); N.append(q if np.linalg.norm(q) > 1e-12 else np.eye(3)[a] * s); T.append((U + x * half[u] + half[u], V + (y + 1) * half[v] * k))
                    flip = np.cross(np.eye(3)[u], np.eye(3)[v])[a] * s < 0
                    m = n[v] + 1
                    for i in range(n[u]):
                        for j in range(n[v]):
                            q = [i * m + j, (i + 1) * m + j, (i + 1) * m + j + 1, i * m + j + 1]
                            q = q[::-1] if flip else q
                            tri += [(q[0], q[1], q[2]), (q[0], q[2], q[3])]
                    P, N, tri = np.array(P), np.array(N), np.array(tri)
                    out = (np.cross(P[tri[:, 1]] - P[tri[:, 0]], P[tri[:, 2]] - P[tri[:, 0]]) * N[tri].sum(1)).sum(1)
                    assert (out < -1e-12).mean() < .01, f'the skin of a {strip} body is torn or folded: shape() must not jump'
                    self.put(P, N, T, tint, tri, metal, gloss, 0., strip)

    def print(self, name, at, size, R=None, tint=(1, 1, 1), n=(1, 1), bow=None, gloss=1., both=False):
        """A flat print, upright, looking to +z of its frame. `bow(x, y)` in metres lifts the paper off."""
        x0, y0, w, h = PRINTS[name]
        n = n if self.level == 0 else (max(1, n[0] // 2), max(1, n[1] // 2)) if self.level == 1 else (1, 1)
        with self.at(at, R):
            for s in ((1, -1) if both else (1,)):
                P, N, T, tri = [], [], [], []
                for i in range(n[0] + 1):
                    for j in range(n[1] + 1):
                        x, y = (i / n[0] - .5) * size[0], (j / n[1] - .5) * size[1]
                        f = bow or (lambda x, y: 0.)
                        e = 1e-3
                        P.append((x, y, f(x, y) - (.0005 if s < 0 else 0))); N.append((-s * (f(x + e, y) - f(x - e, y)) / 2 / e, -s * (f(x, y + e) - f(x, y - e)) / 2 / e, s)); T.append(((x0 + 1 + (w - 2) * i / n[0]) / SIZE * 2, (y0 + h - 1 - (h - 2) * j / n[1]) / SIZE * 2))
                m = n[1] + 1
                for i in range(n[0]):
                    for j in range(n[1]):
                        q = [i * m + j, (i + 1) * m + j, (i + 1) * m + j + 1, i * m + j + 1]
                        q = q if s > 0 else q[::-1]
                        tri += [(q[0], q[1], q[2]), (q[0], q[2], q[3])]
                self.put(P, N, T, tint, tri, 0., gloss)

    def blotch(self, since, much, size=.03, seed=0.):
        """Uneven colour on all corners since the `since`th: rust, dirt, damp. Only as fine as the corners are."""
        for i in range(since, len(self.p)):
            p = np.asarray(self.p[i]) / size + seed
            k = (math.sin(p[0] * 2.1 + 1.7 * math.sin(p[1] * 1.3)) + math.sin(p[1] * 2.7 + 1.3 * math.sin(p[2] * 1.9)) + math.sin(p[2] * 2.3 + 1.9 * math.sin(p[0] * 1.1))) / 2
            self.c[i] = np.asarray(self.c[i]) * (1 + np.asarray(much) * max(-1, min(1, k)))

    def nail(self, at, R=None, d=.009, tint=(.42, .36, .32)):
        if self.level:
            return
        self.turned('steel', [(d / 2, 0), (d / 2 * .8, .0016), (0, .002)], tint, at, R, 6, .7, 1.2)

    def done(self):
        p, n, t = np.array(self.p), np.array(self.n), np.array(self.t)
        # The corners know where outside is. A triangle that was wound the other way is turned round: the game draws only one side.
        inward = (np.cross(p[t[:, 1]] - p[t[:, 0]], p[t[:, 2]] - p[t[:, 0]]) * n[t].sum(1)).sum(1) < 0
        t[inward] = t[inward][:, ::-1]
        return dict(o=np.array(self.o_, float), p=p, n=n, uv=np.array(self.uv) / 2, w=self.w, c=np.array(self.c), f=np.array(self.f), t=t)


# --- What more than one thing is made of -------------------------------------------------------------------------------------------------
PI = math.pi
IRON, RUST, BLACK = np.array((.2, .19, .185)), np.array((.34, .2, .13)), np.array((.075, .073, .07))
BRASS = np.array((1.25, .92, .42))
OLD = np.array((.82, .78, .74))  # Wood that has stood outside.
GREY = np.array((.72, .88, 1.14))  # The same after a few winters, times OLD.


def board(t, at, size, R=None, tone=None, cuts=1, bow=.0025, old=(1, 1, 1), **more):
    """No two boards of a crate have the same colour or lie quite straight."""
    k = t.r.uniform(.8, 1.16) if tone is None else tone
    a, b = t.r.uniform(-bow, bow), t.r.uniform(-bow, bow)
    long = int(np.argmax(size)); thin = int(np.argmin(size)); half = size[long] / 2

    def bend(p):
        p = p.copy(); f = p[long] / half
        p[thin] += a * (1 - f * f) + b * f
        return p
    t.box('pine', at, size, OLD * k * np.asarray(old) * np.array((1, t.r.uniform(.94, 1.02), t.r.uniform(.86, 1.))), R, bevel=.0035, wear=.22, cuts=cuts, bend=bend, **more)


def rusty(t, at, size, R=None, grain='x', cuts=7, skip='', bevel=.0012):
    """Flat iron that is rust all over. The patch of rust on the sheet is laid along it to and fro."""
    k, g = len(t.p), 'xyz'.index(grain)
    t.box('steel', at, size, (.72, .68, .66), R, bevel=bevel, metal=0., gloss=1., wear=.35, grain=grain, cuts=cuts, skip=skip)
    x0, y0, w, h = PRINTS['rust']
    c = (1 if g == 0 else 0) if size[1 if g == 0 else 0] > size[2] or g == 2 else 2
    F, o = t.R @ (np.eye(3) if R is None else R), t.o + t.R @ np.asarray(at, float)
    off = t.r.uniform(0, 1)
    for i in range(k, len(t.p)):
        p = (np.asarray(t.p[i]) - o) @ F
        t.uv[i] = np.array((x0 + 1 + (w - 2) * abs((p[g] / size[g] * max(1, round(size[g] / .07)) + off) % 2 - 1), y0 + 1 + (h - 2) * min(1, max(0, p[c] / size[c] + .5)))) / METRE
        t.f[i] = (1., 0., .8)
    t.blotch(k, .16, .05, off * 9)


def strap(t, way, wide, thick, tint, strip='webbing', gloss=1., closed=True):
    """A flat belt that follows its way in the y-z plane, its breadth along x."""
    way = [np.asarray(p, float) for p in way]
    m = len(way)
    t.next()
    for i in range(m if closed else m - 1):
        a, b, before, after = way[i], way[(i + 1) % m], way[i - 1] if closed or i else way[i], way[(i + 2) % m] if closed or i + 2 < m else way[(i + 1) % m]
        n0, n1 = np.cross((1, 0, 0), b - before), np.cross((1, 0, 0), after - a)
        mid = np.mean(way, 0)
        n0, n1 = [n / np.linalg.norm(n) * (1 if n @ (p - mid) > 0 else -1) for n, p in ((n0, a), (n1, b))]
        U, V, _ = t.spot(strip, wide)
        U = sum(np.linalg.norm(way[k + 1] - way[k]) for k in range(i))
        L = np.linalg.norm(b - a); x = np.array((wide / 2, 0, 0))
        P = [a - x + n0 * thick, a + x + n0 * thick, b + x + n1 * thick, b - x + n1 * thick]; N = [n0, n0, n1, n1]; T = [(U, V), (U, V + wide), (U + L, V + wide), (U + L, V)]
        up = np.cross(P[1] - P[0], P[2] - P[0]) @ n0 > 0
        t.put(P, N, T, tint, [(0, 1, 2), (0, 2, 3)] if up else [(2, 1, 0), (3, 2, 0)], 0., gloss)
        if t.level == 0:
            for s in (-1, 1):
                q = [a + s * x + n0 * thick, a + s * x, b + s * x, b + s * x + n1 * thick]
                up = np.cross(q[1] - q[0], q[2] - q[0])[0] * s > 0
                t.put(q, [(s, 0, 0)] * 4, [(U, V), (U, V + .004), (U + L, V + .004), (U + L, V)], np.asarray(tint) * .8, [(0, 1, 2), (0, 2, 3)] if up else [(2, 1, 0), (3, 2, 0)], 0., gloss)


def brick(t, at, size, R=None, tone=1.):
    """A burnt clay brick, its edges knocked about, with mortar still on it."""
    r = np.random.default_rng(int(t.seed * 7 + t.count)); w = [r.uniform(-1, 1, 3) * 40 for _ in range(6)]
    long = max(size)

    def chip(p, half):
        k = sum(math.sin(p @ q * .7 / long * .21 + i) for i, q in enumerate(w)) / 6
        # Corners lose more than faces.
        far = np.sort(np.abs(p) / half)[1]
        return p * (1 - .035 * max(0, far - .6) / .4 * (1 + 2 * k))
    t.sack('card', at, size, np.array((.5, .315, .37)) * tone, R, n=(9, 5, 6), square=11., shape=chip, gloss=1.)
    with t.at(at, R):
        a = int(np.argmax(size))
        for k in (-1, 0, 1):
            o = np.zeros(3); o[a] = k * size[a] * .27; o[1] = size[1] / 2 - .0006
            t.turned('card', [(.015, 0), (.0147, .001), (0, .001)], (.06, .042, .045), o, None, 12)
        # Old mortar at one end and along a side.
        for k in range(3):
            o = np.zeros(3); o[a] = size[a] * (.33 - .3 * k); o[2 if a != 2 else 0] = -size[2 if a != 2 else 0] / 2
            e = np.full(3, .012); e[a] = size[a] * t.r.uniform(.12, .24); e[1] = size[1] * t.r.uniform(.4, .8); e[2 if a != 2 else 0] = .006
            t.sack('cloth', o, e, (.52, .49, .44), None, n=(4, 3, 3), square=3.)


def roping(t, at, r, turns, d, tint, tall=None):
    """Rope wound round something upright."""
    n = 10
    t.tube('cloth', [(at[0] + r * math.sin(2 * PI * k / n), at[1] + (tall or turns * d * .9) * k / (n * turns), at[2] + r * math.cos(2 * PI * k / n)) for k in range(n * turns + 1)], d, tint, 5, steps=1)


def laid(t, way, d, tint, n=9, steps=2, pitch=3.3):
    """Laid rope. The strip goes once round it, and one turn of its strands is `pitch` times as long as it is thick."""
    k = len(t.p)
    t.tube('rope', way, d, tint, n, steps=steps)
    m = max(3, int(n * (1, .7, .5)[t.level])) + 1
    if len(t.p) == k:
        return
    p = np.array(t.p[k:]).reshape(-1, m, 3); mid = p[:, :-1].mean(1); run = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(mid, axis=0), axis=1))])
    top, tall = STRIPS['rope']
    for i in range(len(p)):
        for j in range(m):
            t.uv[k + i * m + j] = np.array((run[i] / (d * pitch) * 96, top + 1 + (tall - 2) * j / (m - 1))) / METRE


HEMP = np.array((.95, .72, .42))


def pavise(t, bit):
    """A quarter of the shield: eight curved boards in two rows, and what is nailed on them. The game takes away the quarters that are shot off."""
    j, right = bit > 2, bit in (2, 8)
    flat_ = lambda x: -.48 * x * x
    for i in range(4 * right, 4 * right + 4):
        x = (i - 3.5) * .126; h = .882 - (.45 * x * x if j else 0); y = .05 + .88 * j + h / 2; z = flat_(x); R = turn(y=math.atan(.96 * x))
        red = np.array((.33, .062, .05)) * t.r.uniform(.8, 1.12)
        t.box('pine', (x, y, z + .02), (.1245, h, .036), red, R, bevel=.005, wear=.75, cuts=3, bend=lambda p, a=t.r.uniform(-.003, .003): p + np.array((0, 0, a * (1 - (p[1] / .44) ** 2))), gloss=.9)
        # A painted chevron that runs over all boards.
        rows = []
        for f in np.linspace(-.5, .5, 2):
            u = x + f * .1235; c = (1.37 if j else .66) - .55 * abs(u)
            rows.append([(u, c + s * .062, flat_(x) + .0425 - (u - x) * .96 * x) for s in (-1, 1)])
        t.sheet('paint', rows, (.52, .36, .12), both=False, gloss=1.1, thick=.0006)
        band = 1.53 if j else .25
        t.box('steel', (x, band, z + .0415), (.13, .062, .007), IRON * 1.15, R, bevel=.0015, gloss=1.2, wear=.5)
        t.turned('steel', [(.011, .0), (.009, .005), (0, .0075)], IRON * 1.9, (x, band, z + .045), R @ turn(x=PI / 2), 7)
        # Behind: a batten with clenched nails.
        t.box('pine', (x, band, z - .011), (.13, .07, .024), OLD * .7, R, bevel=.003)
        if i in (0, 7):
            t.box('steel', (x + (.056 if right else -.056), y, z + .018), (.02, h, .05), IRON * 1.1, R, bevel=.003, gloss=1.2, wear=.5)


def hook(t, claws):
    """Forged in one heat: a square shank, claws drawn out to a point, an eye with a ring, and the end of the rope spliced to it."""
    dark = np.array((.36, .35, .34))
    t.taper('steel', [(0, -.075, 0, .036), (0, -.03, 0, .034), (0, .1, 0, .036), (0, .2, 0, .046), (0, .25, 0, .034), (0, .277, 0, .012)], dark, 8, gloss=1.1)
    t.turned('steel', [(.02, .165), (.028, .17), (.029, .19), (.02, .196)], dark * .9, n=12, sharp=.2)
    for j in range(claws):
        a = j * 2.0944; c, s = math.cos(a), math.sin(a)
        way = []
        for u in np.linspace(.0, 1.12, 10):
            r, y = .102 * (1 - math.cos(u * PI)) if u <= 1 else .204 - (u - 1) * .06, .18 + .116 * math.sin(u * PI)
            way.append((r * c, y, r * s, .036 - .018 * u if u < 1.05 else .003))
        t.taper('steel', way, dark * 1.12, 8, gloss=1.)
        # The barb.
        t.taper('steel', [(.196 * c, .2, .196 * s, .014), (.182 * c, .19, .182 * s, .009), (.168 * c, .197, .168 * s, .001)], dark * 1.3, 5)
    t.tube('steel', [(.034 * math.sin(k * PI / 4), -.09 + .034 * math.cos(k * PI / 4), 0) for k in range(8)], .013, dark * 1.1, 7, steps=2, closed=True)
    roping(t, (0, -.045, 0), .0205, 4, .0105, HEMP * .75)
    t.tube('cloth', [(.004, -.13, .004), (.014, -.115, .012), (.01, -.09, .016), (-.004, -.08, .02), (-.01, -.05, .021)], .015, HEMP * .8, 6, steps=2)


LIME = np.array((.62, .5, .33))


def hewn(t, at, size, seed, n=(9, 8, 9), R=None, tint=LIME, faces=11, marks=6, split=None, mud=.8):
    """Limestone struck into something round with a pick: flat faces, chisel marks in rows on them, dirt that stayed. `split`: (direction, depth) of the face
    where it broke, clean and paler."""
    r = np.random.default_rng(seed); cuts = r.normal(size=(faces, 3)); cuts /= np.linalg.norm(cuts, axis=1, keepdims=True); depth = r.uniform(.68, .93, faces)
    if split:
        d = np.asarray(split[0], float); d /= np.linalg.norm(d); cuts, depth = np.vstack([cuts, d]), np.append(depth, split[1])
    waves = [(r.normal(size=3) * k, r.uniform(0, 6)) for k in (3, 5, 9, 14)]; half = np.asarray(size, float) / 2

    hard = 14 if split else 34

    def skin(p, half):
        d = p / np.linalg.norm(p); q = d @ cuts.T
        far = -math.log(sum(math.exp(-hard * dep / c) for c, dep in zip(q, depth) if c > .1) + math.exp(-hard * 1.02)) / hard
        return d * far * half * (1 + sum(math.sin(w @ d * 1.6 + o) / (2 + i) for i, (w, o) in enumerate(waves)) * .024)
    k = len(t.p); t.sack('zinc', at, size, tint, R, n=n, square=2., shape=skin, gloss=1.9)
    Q = np.eye(3) if R is None else R; o = np.asarray(at, float); side = r.normal(size=3); side /= np.linalg.norm(side)
    for i in range(k, len(t.p)):
        d = Q.T @ (t.R.T @ (np.asarray(t.p[i]) - t.o) - o) / half; d = d / (np.linalg.norm(d) or 1)
        fresh = split is not None and int(np.argmax((d @ cuts.T) / depth)) == faces
        wet = max(0, min(1, (d @ side + .25 + .3 * math.sin(d[0] * 7 + d[2] * 5)) * 1.3)) * mud
        c = tint * (1.5 if fresh else .86 + .16 * math.sin(d[0] * 5 + 2 * math.sin(d[1] * 6 + seed)))
        t.c[i] = c if fresh else c * (1 - wet) + np.array((.2, .14, .085)) * wet
    if t.level:
        return
    # The pick went down in rows, a finger apart.
    for f in np.argsort(depth[:faces])[:marks]:
        z = cuts[f]; x = np.cross(z, (0, 1, 0) if abs(z[1]) < .8 else (1, 0, 0)); x /= np.linalg.norm(x); y = np.cross(z, x); a = r.uniform(0, 3); x, y = x * math.cos(a) + y * math.sin(a), y * math.cos(a) - x * math.sin(a)
        for j in range(5):
            for row in (-1, 1):
                d = z + x * ((j - 2) * .105 + r.uniform(-.03, .03)) + y * (row * .17 + r.uniform(-.04, .04)); long, w = y * r.uniform(.07, .13), x * r.uniform(.011, .02)
                if split and d @ cuts[-1] / np.linalg.norm(d) > split[1] - .1:
                    continue
                P = [Q @ (skin(e, half) * 1.006) + o for e in (d - long, d + w, d + long, d - w)]
                t.put(P, [Q @ z] * 4, [(.3, .5), (.31, .51), (.3, .52), (.29, .51)], tint * (.3 if (j + row) % 3 else .42), [(0, 1, 2), (0, 2, 3)], 0., 1.9, 0., 'zinc')
