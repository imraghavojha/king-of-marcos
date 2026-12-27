"""Garment making on top of the army's cloth toolkit: simulated shells, clean cuts, seams, pockets, straps. Runs inside Blender."""
import os
import sys
from pathlib import Path

os.environ.setdefault("ARMY_CACHE", "/tmp/army/cache")
sys.path[:0] = [str(Path(__file__).resolve().parent), str(Path(__file__).resolve().parents[1] / "army")]
from kitlib import *  # noqa: E402,F401,F403
from kitlib import _bf  # noqa: E402
from mathutils import Vector  # noqa: E402
from mathutils.bvhtree import BVHTree  # noqa: E402
from mathutils.kdtree import KDTree  # noqa: E402
import base as B  # noqa: E402
from creases import crease  # noqa: E402

# Layer order of the detail texture. Mirrored in src/client/characters/players/material.ts.
LAYERS = ["denim", "canvas", "jersey", "nylon", "flannel", "leather", "rubber", "webbing", "metal", "plastic", "rib", "stitch", "fleece", "skin", "eye", "hair", "glass", "print", "indigo"]
ARM_W = [INDEX[b + S] for b in ("upperarm", "forearm", "hand", "fingA", "fingB", "thumb") for S in "LR"]
HAND_W = [INDEX[b + S] for b in ("hand", "fingA", "fingB", "thumb") for S in "LR"]
HEAD_W = [INDEX["neck"], INDEX["head"]]


_simulate = drape


def drape(v, faces, pin=None, extra=(), **k):
    """The army's cloth simulation, remembered by its inputs so a rebuild only simulates what changed."""
    import hashlib
    h = hashlib.sha1(np.round(np.asarray(v), 6).tobytes()); h.update(repr((sorted(k.items()), len(faces), [len(e[0]) for e in extra])).encode()); h.update(np.round(np.zeros(1) if pin is None else pin, 5).tobytes())
    for e in extra:
        h.update(np.round(np.asarray(e[0]), 6).tobytes())
    at = B.WORK / "cloth" / f"{h.hexdigest()[:20]}.npy"
    if at.exists():
        return np.load(at)
    out = _simulate(v, faces, pin=pin, extra=extra, **k); at.parent.mkdir(parents=True, exist_ok=True); np.save(at, out); return out


def along(v, S):
    """0 at the elbow, 1 at the wrist."""
    a, b = J["forearm" + S], J["hand" + S]
    return (v - a) @ (b - a) / ((b - a) @ (b - a))


def sleeve_t(v):
    return np.where(v[:, 0] < 0, along(v, "L"), along(v, "R"))


def cut(v, faces, w, keep):
    """Trims a mesh to keep(v) >= 0 with a clean edge."""
    d = keep(v); v, w = list(v), list(w); made = {}; out = []

    def edge(a, b):
        k = (min(a, b), max(a, b))
        if k not in made:
            t = d[a] / (d[a] - d[b]); made[k] = len(v); v.append(v[a] + (v[b] - v[a]) * t); w.append(w[a] + (w[b] - w[a]) * t)
        return made[k]
    for f in faces:
        s = [d[i] >= 0 for i in f]
        if all(s):
            out.append(list(f)); continue
        if not any(s):
            continue
        q = []
        for i, a in enumerate(f):
            b = f[(i + 1) % len(f)]
            if d[a] >= 0:
                q.append(a)
            if (d[a] >= 0) != (d[b] >= 0):
                q.append(edge(a, b))
        if len(q) >= 3:
            out.append(q)
    return compact(np.array(v), out, np.array(w))


def neckline(v, f, w, radius, drop=0.012):
    """Cuts a round opening for the neck, a little lower in front."""
    return cut(v, f, w, lambda p: np.where(p[:, 1] > 1.38, np.hypot(p[:, 0] / 1.02, p[:, 2] + 0.018 + drop) - radius, 1))


def neck_round(p):
    """Place round the neck (0 in front) and distance from its middle line."""
    return np.arctan2(p[..., 0], -(p[..., 2] + 0.026)), np.hypot(p[..., 0] / 1.03, p[..., 2] + 0.026)


def neck_height(a, front=0.036):
    """How high the seam between a garment and its collar runs: low in front, highest at the sides and the back."""
    return 1.491 - front * np.maximum(0, np.cos(a)) ** 1.5 + 0.004 * np.maximum(0, -np.cos(a))


def neck_hole(v, f, w, radius, front=0.036, low=0.0, draw=True):
    """Cuts the opening for the neck along a cone, so that it follows the shoulders up to the neck, and draws thick cloth in towards it. A
    jacket's cloth stands far off the body, but at its collar seam it lies close. draw=False only cuts."""
    if not draw:
        return cut(v, f, w, lambda p: np.where((p[:, 1] > 1.36) & (np.abs(p[:, 0]) < 0.17), neck_edge(p, radius, front, low), 1))
    a, r = neck_round(v); h = neck_height(a, front) - low; reach = radius + 0.004 + np.maximum(0, h - v[:, 1]) * 1.9; k = smooth(h - 0.075, h - 0.015, v[:, 1]) * (np.abs(v[:, 0]) < 0.17) * smooth(radius + 0.062, radius + 0.034, r); s = lerp(r, np.minimum(r, reach), k) / np.maximum(r, 1e-6); v = v.copy(); v[:, 0] *= s; v[:, 2] = (v[:, 2] + 0.026) * s - 0.026
    skin_ = BVHTree.FromPolygons([tuple(p) for p in B.REF], [[int(i) for i in q if i >= 0] for q in B.FACES[B.FGROUPS == "body"]])
    for i in np.where(k > 0)[0]:
        q, n, _, d = skin_.find_nearest(Vector(v[i])); out = (v[i] - np.array(q)) @ np.array(n)
        if out < 0.010:
            v[i] = v[i] + np.array(n) * (0.010 - out)
    v = lerp(v, relax(v, f, 3, 0.4), np.minimum(k, 1)[:, None])
    return cut(v, f, w, lambda p: np.where((p[:, 1] > 1.36) & (np.abs(p[:, 0]) < 0.17), neck_edge(p, radius, front, low), 1))


def neck_edge(p, radius, front, low):
    a, r = neck_round(p); return r - radius + neck_height(a, front) - low - p[:, 1]


def armholes(v, f, w, at=0.45):
    """Cuts sleeves off along a smooth line where the arm takes over from the body."""
    arm = w[:, ARM_W].sum(1); v2 = relax(np.repeat(arm[:, None], 3, 1), f, 6, 0.5)[:, 0]; return cut(v, f, w, lambda p: at - v2)


def compact(v, f, w):
    use = np.unique(np.concatenate([np.asarray(q) for q in f])); back = np.full(len(v), -1); back[use] = np.arange(len(use))
    return v[use], [[int(back[i]) for i in q] for q in f], w[use]


def hang_straight(v, b, top=1.17):
    """Cloth slides down and piles up in rolls on the hips. A hanging shirt has folds that run down it instead. So every point goes back to the
    height it was cut at (b), and stands off as far as its neighbours above and below do, not those beside it."""
    c = np.array([0, 0, -0.012]); m = np.where((b[:, 1] < top + 0.09) & (np.abs(b[:, 0]) < 0.24))[0]; q, o = v[m], b[m]; ang = lambda p: np.arctan2(p[:, 0], -(p[:, 2] - c[2])); a = ang(o); r = np.hypot(q[:, 0], q[:, 2] - c[2]); s = (ang(q) - a + np.pi) % (2 * np.pi) - np.pi; r2, s2 = np.zeros(len(m)), np.zeros(len(m))
    for i in range(0, len(m), 400):
        d = (a[i:i + 400, None] - a[None] + np.pi) % (2 * np.pi) - np.pi; w = np.exp(-(d / 0.045) ** 2 - ((o[i:i + 400, 1, None] - o[None, :, 1]) / 0.06) ** 2); w /= w.sum(1, keepdims=True); r2[i:i + 400] = w @ r; s2[i:i + 400] = w @ s
    t = smooth(top + 0.08, top - 0.06, o[:, 1]); r = lerp(r, r2, t); s = lerp(s, s2, t); v = v.copy(); v[m, 0] = np.sin(a + s) * r; v[m, 2] = c[2] - np.cos(a + s) * r; v[m, 1] = lerp(q[:, 1], o[:, 1], t); return v


def shell(lo, hi, low=0.95, neck=1.49, to=None, grow=0.07, sub=2, ease=4, stiff=6, bend=0.35, mass=0.3, frames=22, top=None, arms=0.62, extra=(), hold=True, free=False):
    """A garment cut from the body-hugging mesh and simulated with spare cloth. lo and hi bound its distance from the body and may be
    functions of (points, weights). to is how far down the forearm the sleeves run; None makes a vest.
    free: the hem hangs instead of being held in a waistband. Returns points, faces, weights."""
    if to is None:
        pick = lambda p, w: (p[:, 1] > low - 0.05) & (p[:, 1] < neck + 0.06) & (w[:, ARM_W].sum(1) < arms) & (w[:, HEAD_W].sum(1) < 0.8)
    else:
        pick = lambda p, w: (((p[:, 1] > low - 0.05) & (w[:, ARM_W].sum(1) < 0.3)) | (w[:, ARM_W].sum(1) >= 0.05)) & (w[:, HAND_W].sum(1) < 0.7) & (p[:, 1] < neck + 0.06) & (w[:, HEAD_W].sum(1) < 0.8)
    v, f, w = cut_tights(pick, sub); w = np.maximum(relax(w, f, 14, 0.5), 0); w /= w.sum(1, keepdims=True)
    b = relax(v, f, ease, 0.5); b = np.where((np.linalg.norm(b - v, axis=1) < 0.03)[:, None], b, v); n = normals(b, f)
    n = unit(relax(n, f, 6, 0.5))
    f_ = lambda q: np.broadcast_to(q(b, w) if callable(q) else q, len(b)).astype(float)
    L, H_ = f_(lo), f_(hi); start = b + n * ((L + H_) / 2)[:, None]
    pin = np.maximum(smooth(low + 0.05, low + 0.01, b[:, 1]) * (w[:, ARM_W].sum(1) < 0.3) * (not free), smooth(neck - 0.05, neck, b[:, 1]))
    if to is not None:
        pin = np.maximum(pin, smooth(to - 0.12, to - 0.03, sleeve_t(b)) * (w[:, ARM_W].sum(1) > 0.6))
    out = drape(start, f, pin=pin * 0.9, grow=grow, frames=frames, gap=0.005, stiff=stiff, bend=bend, mass=mass, extra=extra)
    out = clamp_normal(out, b, n, L, H_)
    if free:
        out = hang_straight(out, b)
    out = relax(out, f, 1, 0.25)
    if hold:
        remember(out, f, w, "HOLD", "arms", grow=grow * 0.8, stiff=stiff, bend=bend, mass=mass, cuff=to or 0.9, low=low)
    out, f, w = cut(out, f, w, lambda p: p[:, 1] - low)
    out, f, w = cut(out, f, w, lambda p: (neck if top is None else top(p)) - p[:, 1])
    if to is not None:
        out, f, w = cut(out, f, w, lambda p: np.where(np.abs(p[:, 0]) > 0.24, to - sleeve_t(p), 1))
    return out, f, w


def trousers(lo, hi, low=0.035, high=1.03, grow=0.03, sub=2, flare=0.012, stiff=12, bend=1.6, frames=22):
    v, f, w = cut_tights(lambda q, w: (q[:, 1] < high + 0.05) & (q[:, 1] > low - 0.02) & (w[:, ARM_W].sum(1) < 0.05) & (w[:, [INDEX[b + S] for b in ('foot', 'toe') for S in 'LR']].sum(1) < 0.75), sub); w = np.maximum(relax(w, f, 8, 0.5), 0); w /= w.sum(1, keepdims=True)
    # A trouser leg hangs from the shin. It does not turn with the shoe.
    for S in "LR":
        for b in ("foot", "toe"):
            w[:, INDEX["calf" + S]] += w[:, INDEX[b + S]]; w[:, INDEX[b + S]] = 0
    b = relax(v, f, 5, 0.5); n = unit(relax(normals(b, f), f, 5, 0.5)); y = b[:, 1]
    # Straight legs: the cloth hangs from the calf muscle instead of following the ankle in. It stacks a little on the shoe.
    loose = flare * smooth(0.48, 0.12, y) + 0.012 * smooth(0.2, 0.07, y); L = np.full(len(b), lo) + loose; H_ = hi + loose + 0.01 * np.exp(-((y - 0.1) / 0.05) ** 2) + 0.006 * np.exp(-((y - 0.48) / 0.08) ** 2)
    pin = np.maximum(smooth(high - 0.12, high - 0.03, y), smooth(low + 0.03, low, y))
    out = drape(b + n * ((L + H_) / 2)[:, None], f, pin=pin, grow=grow, frames=frames, gap=0.004, stiff=stiff, bend=bend, mass=0.35)
    out = relax(clamp_normal(out, b, n, L, H_), f, 1, 0.25); out = relax(out, f, 3, 0.4); remember(out, f, w, "BENT", "legs", grow=0.07, stiff=8, bend=0.6, mass=0.35)
    out, f, w = cut(out, f, w, lambda p: high - p[:, 1])
    return cut(out, f, w, lambda p: p[:, 1] - low)


def cloth_chunk(v, f, w, layer, color, **k):
    c = with_seams(v, f, w, mat=layer, slot=color, sharp=180, **k); c.fold = 1.0; return c


def gather(v, w, y, reach=0.05, spread=0.006, arms=None):
    """Draws a garment in to an even ring at its hem, so a waistband sits flat on it. arms does the same at the cuffs, at that length."""
    v = v.copy(); trunk = np.abs(v[:, 0]) < 0.24; t = smooth(y + reach, y + 0.004, v[:, 1]) * trunk; c = np.array([0, 0, -0.012]); d = (v - c) * [1, 0, 1]; r = np.linalg.norm(d, axis=1); a = np.arctan2(d[:, 0], -d[:, 2]); near = trunk & (v[:, 1] < y + 0.07); grid_ = np.linspace(-np.pi, np.pi, 73); m = np.array([np.median(r[near & (np.abs((a - g + np.pi) % (2 * np.pi) - np.pi) < 0.22)] if (near & (np.abs((a - g + np.pi) % (2 * np.pi) - np.pi) < 0.22)).any() else [np.nan]) for g in grid_]); ok = ~np.isnan(m); m = np.interp(grid_, grid_[ok], m[ok])
    want = np.interp(a, grid_, m) + spread; k = lerp(r, want, t) / np.maximum(r, 1e-6); v[:, [0, 2]] = (c + d * k[:, None])[:, [0, 2]]
    if arms is not None:
        for S in "LR":
            q, e = J["forearm" + S], J["hand" + S]; ax = unit(e - q); m_ = (v[:, 0] < 0) == (S == "L"); u = along(v, S); s = smooth(arms - 0.17, arms - 0.03, u) * m_ * (np.abs(v[:, 0]) > 0.24); mid = q + ax * (u * np.linalg.norm(e - q))[:, None]; h = v - mid; rr = np.linalg.norm(h, axis=1); near = m_ & (u > arms - 0.16) & (np.abs(v[:, 0]) > 0.24)
            if near.any():
                centre = np.average(h[near], axis=0, weights=smooth(arms - 0.16, arms, u[near]) + 1e-3); h2 = h - centre * s[:, None]; r2 = np.linalg.norm(h2, axis=1); base = np.median(r2[near]); v = v + (h2 * (lerp(r2, base, s) / np.maximum(r2, 1e-6))[:, None] + centre * s[:, None] - h)
    return v


def covered(under, over, margin=0.045, keep=None, sure=None):
    """Drops the parts of an inner garment that an outer one hides. keep(points) protects what shows through an opening."""
    n = weld_normals(under); hid = np.zeros(len(under.v), bool)
    for i, (p, d) in enumerate(zip(under.v, n)):
        h = over.tree.ray_cast(Vector(p - d * 0.004), Vector(d), margin); hid[i] = h[0] is not None
    if keep is not None:
        hid &= ~keep(under.v)
    # Keep a wide border, because the two layers slide over each other when he moves.
    _, same = welded(under); ring = [set() for _ in range(same.max() + 1)]
    for q in under.f:
        for a, b in zip(q, q[1:] + q[:1]):
            ring[same[a]].add(same[b]); ring[same[b]].add(same[a])
    h = np.zeros(len(ring), bool); h[same] = hid
    for _ in range(3):
        h = np.array([h[i] and all(h[j] for j in r) for i, r in enumerate(ring)])
    hid = h[same]
    if sure is not None:
        hid |= sure(under.v)  # under a raised arm two layers part, and the lower one would look out
    under.f = [q for q in under.f if not all(hid[i] for i in q)]; return under  # corners stay so nothing shows at the edge


def lip(ch, depth=0.005):
    """Turns raw edges inwards so cloth has a visible thickness."""
    n = weld_normals(ch); edges = boundary(ch); k = len(ch.v); ids_ = {}; v, uv, w = [], [], []
    for a, b in edges:
        for i in (a, b):
            if i not in ids_:
                ids_[i] = k + len(v); v.append(ch.v[i] - n[i] * depth); uv.append(ch.uv[i] + [0, depth]); w.append(ch.w[i])
    ch.f += [[b, a, ids_[a], ids_[b]] for a, b in edges]
    ch.v = np.concatenate([ch.v, v]); ch.uv = np.concatenate([ch.uv, uv]); ch.w = np.concatenate([ch.w, w]); wear = np.zeros(len(ch.v)); wear[: k] = ch.wear
    for a, b in edges:
        wear[[a, b, ids_[a], ids_[b]]] = 1
    ch.wear = wear; ch.sharp = 60; return ch


SOURCES = []


def remember(v, f, w, target, which, **k):
    """Simulates a garment in a pose as well. which is 'arms' or 'legs'."""
    import posed
    arm = w[:, ARM_W].sum(1)
    if which == "arms":
        low = k.pop("low", 0.95); pin = smooth(low + 0.10, low + 0.04, v[:, 1]) * (arm < 0.3); pin = np.maximum(pin, smooth(1.44, 1.49, v[:, 1]) * (arm < 0.3)); pin = np.maximum(pin, smooth(k.pop("cuff", 0.9) - 0.10, 0.93, sleeve_t(v)) * (arm > 0.6))
    else:
        pin = np.maximum(smooth(0.92, 0.99, v[:, 1]), smooth(0.10, 0.05, v[:, 1]))
    d, n = posed.folds(v, f, w, getattr(posed, target), pin * 0.95, **k); a = posed.folds(v, f, w, posed.AIM, pin * 0.95, **k) if which == "arms" else (d * 0, n * 0)
    if which == "arms":
        # In the armpit two sheets of cloth press on each other and the simulation throws neighbours apart. There the offset is evened out and calmed.
        near = smooth(0.13, 0.07, np.linalg.norm((np.abs(v) - [0.205, 1.31, 0]) * [1, 0.72, 0.8] + [0, 0, 0.012], axis=1)); near = relax(np.repeat(near[:, None], 3, 1), f, 8, 0.5)[:, :1]
        def calm(x):
            for _ in range(5):
                x = lerp(x, relax(x, f, 8, 0.5), near)
            return x * (1 - 0.6 * near)
        flat = normals(v, f); d = calm(d); n = lerp(n, normals(v + d, f) - flat, near); d4, n4 = a; d4 = calm(d4); a = (d4, lerp(n4, normals(v + d4, f) - flat, near))
    SOURCES.append((which, BVHTree.FromPolygons([tuple(p) for p in v], f), v, f, np.concatenate([d, a[0]], 1), np.concatenate([n, a[1]], 1)))


def fold_deltas(points, reach=0.05):
    """Offsets and change of normal for points sewn on, or part of, the simulated garments: arms, left leg, right leg, aiming."""
    D, N = np.zeros((4, len(points), 3)), np.zeros((4, len(points), 3))
    if not SOURCES:
        return D, N
    for i, p in enumerate(points):
        best = None
        for which, tree, v, f, d, n in SOURCES:
            q, _, face, dist = tree.find_nearest(Vector(p), reach)
            if q is not None and (best is None or dist < best[0]):
                best = (dist, which, np.array(q), v, f[face], d, n)
        if best is None:
            continue
        _, which, q, v, face, d, n = best; w = 1 / (np.linalg.norm(v[face] - q, axis=1) + 1e-4); w /= w.sum(); a, b = w @ d[face], w @ n[face]
        if which == "arms":
            D[0, i], N[0, i], D[3, i], N[3, i] = a[:3], b[:3], a[3:], b[3:]
        else:
            left = smooth(0.02, -0.02, p[0]); D[1, i], N[1, i], D[2, i], N[2, i] = a[:3] * left, b[:3] * left, a[:3] * (1 - left), b[:3] * (1 - left)
    return D, N


STRAPS = []


def pressed(points, norms):
    """How a loaded strap dents the cloth beneath it and pushes it up on either side."""
    D, N = np.zeros((len(points), 3)), np.zeros((len(points), 3))
    if not STRAPS:
        return D, N
    line, out = np.concatenate([q for q, _ in STRAPS]), np.concatenate([n for _, n in STRAPS])
    for i, p in enumerate(points):
        r = np.linalg.norm(line - p, axis=1); k = int(r.argmin()); d = r[k]
        if d > 0.09:
            continue
        n = out[k]; side = p - line[k]; side = side - n * (side @ n); across = np.linalg.norm(side); depth = -0.011 * np.exp(-(across / 0.030) ** 4) + 0.0045 * np.exp(-((across - 0.047) / 0.012) ** 2); D[i] = n * depth
        slope = -0.011 * np.exp(-(across / 0.030) ** 4) * (-4 * across ** 3 / 0.030 ** 4) + 0.0045 * np.exp(-((across - 0.047) / 0.012) ** 2) * (-2 * (across - 0.047) / 0.012 ** 2); N[i] = -(side / max(across, 1e-6)) * np.clip(slope, -0.9, 0.9)
    return D, N


class Surface:
    """A finished garment that details can be laid on."""

    def __init__(self, v, f, w):
        self.v, self.f, self.w = v, f, w; self.n = unit(relax(normals(v, f), f, 5, 0.5)); self.tree = BVHTree.FromPolygons([tuple(p) for p in v], f)
        self.kd = KDTree(len(v)); [self.kd.insert(p, i) for i, p in enumerate(v)]; self.kd.balance()

    def near(self, p):
        q, n, i, _ = self.tree.find_nearest(Vector(p)); n = np.array(n); k = self.kd.find(q)[1]
        q = np.array(q); m = unit(self.n[k] * 0.7 + n * 0.3 * np.sign(n @ self.n[k] or 1))
        # Loose cloth can fold over itself. On the trunk, out is always away from the spine.
        if abs(q[0]) < 0.19 and 0.9 < q[1] < 1.42 and m @ (q * [1, 0, 1] - [0, 0, -0.012]) < 0:
            m = -m
        return q, m

    def drop(self, x, y, front=True, z=0.6):
        """The point on the garment seen from straight ahead (or behind)."""
        d = 1 if front else -1; h = self.tree.ray_cast(Vector((x, y, -z * d)), Vector((0, 0, d)))
        return np.array(h[0]) if h[0] is not None else self.near((x, y, -0.15 * d))[0]

    def weights(self, v):
        out = np.zeros((len(v), self.w.shape[1]))
        for i, p in enumerate(v):
            for _, j, d in self.kd.find_n(Vector(p), 4):
                out[i] += self.w[j] / (d + 0.003)
        return out / out.sum(1, keepdims=True)

    def path(self, points, lift=0.0012, step=0.012):
        """A line across the cloth through the given points."""
        p = np.asarray(points, float); d = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(p, axis=0), axis=1))]); t = np.linspace(0, d[-1], max(2, int(d[-1] / step) + 1))
        q = np.stack([np.interp(t, d, p[:, k]) for k in range(3)], 1); r = [self.near(a) for a in q]
        return np.array([a + n * lift for a, n in r]), np.array([n for _, n in r])

    def taut(self, points, lift, step=0.012, rounds=10):
        """Like path, but pulled tight: a strap spans the hollows of whatever it crosses."""
        q, n = self.path(points, 0, step); r = q.copy()
        for _ in range(rounds):
            r[1:-1] = (r[:-2] + 2 * r[1:-1] + r[2:]) / 4; n[1:-1] = (n[:-2] + n[1:-1] + n[2:]); n = unit(n); out = ((q - r) * n).sum(1); r = r + n * np.maximum(out, 0)[:, None]
        for _ in range(3):
            r[1:-1] = (r[:-2] + 2 * r[1:-1] + r[2:]) / 4
        return r + n * lift, n

    def band(self, points, width, layer, color, lift=0.0015, thickness=0.0, step=0.012, dash=True, line=None):
        """A flat ribbon on the cloth: seams, straps, plackets, tape. u runs across, v along, both in metres."""
        q, n = line if line is not None else self.taut(points, lift + thickness, step) if thickness > 0.0015 and width > 0.018 and layer in ("webbing", "nylon", "leather") else self.path(points, lift + thickness, step); d = unit(np.gradient(q, axis=0)); s = unit(np.cross(n, d)); L = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(q, axis=0), axis=1))])
        cols = [-1, 1] if thickness == 0 else [-1.04, -1, -0.85, 0.85, 1, 1.04]; down = [0, 0] if thickness == 0 else [thickness + lift, thickness * 0.4, 0, 0, thickness * 0.4, thickness + lift]
        rows = np.array([[q[i] + s[i] * c * width / 2 - n[i] * h for c, h in zip(cols, down)] for i in range(len(q))])
        uv = np.array([[(c * width / 2, L[i]) for c in cols] for i in range(len(q))])
        c = grid(rows, uv=uv, mat=layer, slot=color, sharp=50); c.w = self.weights(c.v)
        fn = normals(c.v, c.f); mid = np.repeat(n[:, None], len(cols), 1).reshape(-1, 3)
        return c if (fn * mid).sum() > 0 else flip(c)

    def stitch(self, points, color, width=0.0022, lift=0.0012):
        return self.band(points, width, "stitch", color, lift, step=0.014)

    def pouch(self, centre, size, layer, color, flap=True, tilt=0.0, bulge=0.12, slack=None):
        """A soft box sewn to the garment: size is width, height, depth."""
        p, n = self.near(centre); up = unit(np.array([np.sin(tilt), 1, 0]) - n * (np.array([np.sin(tilt), 1, 0]) @ n)); r = unit(np.cross(up, n)); w, h, d = size; a = np.linspace(0, 2 * np.pi, 24, endpoint=False); sup = lambda t, e: np.sign(t) * np.abs(t) ** e; rows = []
        for t, k in ((-0.5, 0.0), (-0.5, 0.82), (-0.46, 0.97), (-0.25, 1.0 + bulge * 0.5), (0.05, 1.0 + bulge * 0.4), (0.35, 0.98), (0.47, 0.94), (0.5, 0.82), (0.5, 0.0)):
            rows.append([p + up * (t * h) + r * (sup(np.sin(q), 0.35) * w / 2 * min(k, 1.03)) + n * (d / 2 + sup(np.cos(q), 0.35) * d / 2 * k) for q in a])
        if slack is not None:
            # Cloth that is not filled to the brim: finer rows, and its outside lies in rolls. They are paler on their backs, darker between, with earth below.
            R_ = np.array(rows); at = np.linspace(0, len(R_) - 1, 34); b_ = np.linspace(0, 24, 60, endpoint=False); R_ = np.concatenate([R_, R_[:, :1]], 1); R_ = np.stack([np.stack([np.interp(b_, np.arange(25), r[:, x]) for x in range(3)], 1) for r in np.stack([np.stack([np.interp(at, np.arange(len(R_)), R_[:, j, x]) for x in range(3)], 1) for j in range(25)], 1)]); u_, v_, o_ = (R_ - p) @ r, (R_ - p) @ up, smooth(0.35, 0.85, ((R_ - p) @ n) / d) * smooth(0.5, 0.40, np.abs((R_ - p) @ up) / h) * smooth(0.5, 0.42, np.abs((R_ - p) @ r) / w); f_ = slack(u_, v_) * o_; rows = R_ + f_[..., None] * n
        c = outward(grid(rows, close=True, mat=layer, slot=color, sharp=48 if slack is None else 180), p + n * d / 2); c.w = np.repeat(self.weights([p]), len(c.v), 0); out = [c]
        if flap:
            f = [[p + up * (h * 0.5 + 0.003 - (0 if j < 2 else (j - 1) * h * 0.16)) + r * (x * w * 0.53) + n * (d * (0.1 if j == 0 else 1.0 + 0.03 * j) + 0.003) for x in np.linspace(-1, 1, 7)] for j in range(5)]
            g = outward(grid(f, mat=layer, slot=tuple(int(q * 0.92) for q in color), sharp=50), p - n * 0.1); g = thick(g, 0.002); g.w = np.repeat(self.weights([p]), len(g.v), 0); out.append(g)
        return out

    def patch(self, centre, half, layer, color, up=(0, 1, 0), thickness=0.003, puff=0.0, corner=0.18, n=(7, 7), lift=0.0, uv=None, point=0.0):
        """A sewn-on panel such as a pocket: a grid laid on the cloth, raised by `thickness` and optionally puffed. point lowers the middle of its bottom edge."""
        c0, nn = self.near(centre); up = np.asarray(up, float); up = unit(up - nn * (up @ nn)); right = unit(np.cross(up, nn)); xs, ys = np.linspace(-1, 1, n[0]), np.linspace(-1, 1, n[1]); rows, uvs = [], []
        for y in ys:
            r, q = [], []
            for x in xs:
                k = 1 - corner * max(0, abs(y) - (1 - corner)) / corner * (1 - np.sqrt(max(0, 1 - ((abs(y) - 1 + corner) / corner) ** 2))) if abs(y) > 1 - corner else 1
                dy = -point * (1 - abs(x)) if y < -0.99 else -point * (1 - abs(x)) * max(0, -y); a, m = self.near(c0 + right * x * k * half[0] + up * (y * half[1] + dy)); e = min(1 - abs(x), 1 - abs(y)); rise = lift + thickness * (1 if e > 1e-6 else 0.0) + puff * (1 - x * x) * (1 - y * y)
                r.append(a + m * rise); q.append((x * half[0], y * half[1]) if uv is None else (uv[0] + (uv[2] - uv[0]) * (x + 1) / 2, uv[1] + (uv[3] - uv[1]) * (y + 1) / 2))
            rows.append(r); uvs.append(q)
        rows = np.array(rows); c = grid(rows, uv=np.array(uvs), mat=layer, slot=color, sharp=50); c.w = self.weights(c.v)
        if (normals(c.v, c.f) * nn).sum() < 0:
            flip(c)
        return c

    def button(self, at, color, r=0.0085, layer="metal", h=0.003):
        p, n = self.near(at); c = revolve([(r * 0.3, h * 1.15), (r * 0.8, h * 1.1), (r, h * 0.7), (r, 0)][::-1], 12, mat=layer, slot=color, sharp=40); c = outward(c, (0, -0.01, 0)); c.v = c.v @ frame(n).T + p; c.w = np.repeat(self.weights([p]), len(c.v), 0); c.wear[:] = 0.6; return c


def ring(centre_fn, rows, seg=32):
    a = np.linspace(0, 2 * np.pi, seg, endpoint=False)
    return np.array([[centre_fn(t, q) for q in a] for t in rows])


THROAT = np.array([0, 1.37, -0.02])


def tree_of(*parts):
    """One search tree over garments (Surface) and sewn pieces (Chunk)."""
    P, F = [], []
    for c in parts:
        F += [[i + len(P) for i in q] for q in c.f]; P += [tuple(p) for p in c.v]
    return BVHTree.FromPolygons(P, F)


def over(P, tree, clear, rows=None, rounds=4, soft=0.35):
    """Lays a sheet of cloth, (rows, columns, 3), on whatever lies under it: every point goes outside the outermost layer, seen from inside the
    chest, and between the rounds the sheet is smoothed, so it spans hollows as cloth does. rows says how much each row takes part, 0 to 1."""
    P = np.array(P, float); k = np.ones(len(P)) if rows is None else np.asarray(rows, float)
    for r in range(rounds):
        for a in np.where(k > 0)[0]:
            for b in range(P.shape[1]):
                p = P[a, b]; o = unit(p - THROAT); h = tree.ray_cast(Vector(p + o * 0.10), Vector(-o), 0.16)
                if h[0] is not None:
                    need = (np.array(h[0]) - p) @ o + clear
                    if need > 0:
                        P[a, b] = p + o * need * k[a]
        if r < rounds - 1:
            m = P.copy(); m[1:-1] += (P[:-2] + P[2:] - 2 * P[1:-1]) * 0.25; m[:, 1:-1] += (P[:, :-2] + P[:, 2:] - 2 * P[:, 1:-1]) * 0.25; P = P + (m - P) * (soft * 2 * np.minimum(k, 1))[:, None, None]
    return P


LAY = over  # for functions that call a garment `over`


def neck_ring(surf, hole, count=97):
    """The edge that neck_hole() cut, as points at even angles from one side of the front opening round the back to the other."""
    e = np.array(sorted({i for q in boundary(Chunk(surf.v, surf.f, np.zeros((len(surf.v), 2)))) for i in q})); v = surf.v[e]; v = v[(v[:, 1] > 1.40) & (np.abs(v[:, 0]) < 0.17)]; v = v[np.abs(neck_edge(v, *hole)) < 0.003]; a = neck_round(v)[0] % (2 * np.pi); o = np.argsort(a); a, v = a[o], v[o]
    first = a[0] if a[0] > np.radians(6) else 0.0; last = a[-1] if a[-1] < np.radians(354) else 2 * np.pi; t = np.linspace(first, last, count); q = np.stack([np.interp(t, a, v[:, k], period=2 * np.pi) for k in range(3)], 1); closed = first == 0 and last == 2 * np.pi
    for _ in range(10):
        q[1:-1] = (q[:-2] + 2 * q[1:-1] + q[2:]) / 4
        if closed:
            q[0] = q[-1] = (q[1] + q[-2] + 2 * q[0]) / 4
    return t, q


def round_neck(c, surf, low):
    """Weights for a collar: like the neck and shoulders, and like the garment where low is 1."""
    low = np.asarray(low, float).reshape(-1, 1); c.w = nearest_weights(c.v, only=["neck", "chest", "clavL", "clavR"]) * (1 - low) + surf.weights(c.v) * low; return c


def turn_down_collar(surf, hole, stand=0.03, fall=0.055, color=(60, 60, 60), layer="denim", point=0.02, under=(), clear=0.005):
    """A shirt or jacket collar. It grows out of the garment's own neckline, rises, folds and falls onto the shoulders, always as wide as it was
    cut, with points in front. `under`: other pieces it has to lie on."""
    t, q = neck_ring(surf, hole); tree = tree_of(surf, *under); out = np.stack([np.sin(t), np.zeros(len(t)), -np.cos(t)], 1); back = smooth(0.85, -0.2, np.cos(t))[:, None]; up = A3(0, 1, 0); rows = [q - up * 0.007 - out * 0.002]
    for u in (0.0, 0.35, 0.7, 0.92):
        rows.append(q + up * stand * u * lerp(0.62, 1, back) + out * (0.003 + 0.004 * u))
    p = q + up * stand * lerp(0.62, 1, back) + out * 0.009; d = unit(out + up * 0.25); rows.append(p); n = 14; tip = np.minimum(np.arange(len(t)), np.arange(len(t))[::-1]) / 9.0; long = (fall + point * smooth(1.0, 0.0, tip)) / n; lean = unit(np.gradient(q, axis=0)) * np.where(np.arange(len(t)) < len(t) / 2, -1, 1)[:, None]
    for s in range(n):
        d = unit(d + [0, -0.42, 0]); p = p + d * long[:, None]; r = p.copy()
        for k in range(len(p)):
            o = unit(p[k] - THROAT); h = tree.ray_cast(Vector(p[k] + o * 0.10), Vector(-o), 0.16)
            if h[0] is not None and (np.array(h[0]) - p[k]) @ o + clear > 0:
                r[k] = np.array(h[0]) + o * clear
        d = unit(r - rows[-1]); p = rows[-1] + d * long[:, None]; rows.append(p)
    P = np.array(rows); k = smooth(5, 8, np.arange(len(P))); P = over(P, tree, clear, k); c = grid(P, mat=layer, slot=color, sharp=80); m = P[-1].mean(0); c = c if (weld_normals(c)[-len(t):] * out).sum() > 0 else flip(c); c = round_neck(c, surf, np.repeat(k, len(t))); c.fold = 0.3
    return lip(c, 0.003)


def stand_collar(surf, hole, height=0.055, color=(60, 60, 60), layer="nylon", lining=None, flare=0.006, puff=0.0):
    """A collar that stands up from the garment's own neckline: outside, over the edge and down again inside."""
    t, q = neck_ring(surf, hole); out = np.stack([np.sin(t), np.zeros(len(t)), -np.cos(t)], 1); up = A3(0, 1, 0); h = (height * lerp(0.72, 1, smooth(0.95, -0.2, np.cos(t))))[:, None]; tree = tree_of(surf); P = [q - up * 0.012 + out * 0.010] + [q + up * h * u + out * (0.004 + flare * u + puff * np.sin(np.pi * u) ** 0.6) for u in (0.0, 0.2, 0.4, 0.6, 0.8, 0.94)] + [q + up * h * 1.0 + out * (0.002 + flare)] + [q + up * h * u + out * (flare * u - 0.001) for u in (0.94, 0.7, 0.4, 0.1)] + [q - up * 0.010 - out * 0.003]
    P = np.array(P); P[:1] = over(P[:1], tree, 0.0025, rounds=1); c = grid(P, mat=layer, slot=color, sharp=80); c = c if (weld_normals(c)[len(t):2 * len(t)] * out).sum() > 0 else flip(c); c = round_neck(c, surf, np.repeat(smooth(2, 0, np.arange(len(P))), len(t))); c.fold = 0.4
    if lining is not None:
        c.colors = np.repeat(np.array(color, float)[None], len(c.v), 0); c.colors[8 * len(t):] = lining
    return c


def even(points, closed, lift, axis=(0, 1, 0), rounds=4):
    """A ring of points smoothed into a clean loop, with normals straight out from its own middle."""
    p = np.asarray(points, float); axis = unit(np.asarray(axis, float))
    for _ in range(rounds):
        a, b = np.roll(p, 1, 0), np.roll(p, -1, 0)
        if not closed:
            a[0], b[-1] = p[0], p[-1]
        p = (a + 2 * p + b) / 4
    c = p.mean(0) if closed else np.array([0, p[:, 1].mean(), -0.012]); d = p - c; n = unit(d - axis * (d @ axis)[:, None])
    if closed:
        p, n = np.vstack([p, p[:1]]), np.vstack([n, n[:1]])
    return p + n * lift, n


def band_at(surf, points, width, layer, color, closed=True, thickness=0.004, lift=0.001, axis=(0, 1, 0)):
    return surf.band(points, width, layer, color, lift, thickness, line=even(points, closed, lift + thickness, axis))


def hoop(surf, y, seg=48, gap=None):
    """Points round the trunk of a garment at height y. gap leaves the front open, in metres each side of the middle."""
    out = []
    for a in np.linspace(-np.pi, np.pi, seg, endpoint=False) + np.pi:
        d = Vector((np.sin(a), 0, -np.cos(a))); c = Vector((0, y, -0.015)); h = surf.tree.ray_cast(c + d * 0.4, -d)
        if h[0] is not None:
            p = np.array(h[0])
            if gap is None or p[2] > -0.03 or abs(p[0]) > gap:
                out.append(p)
    if gap is not None:
        out.sort(key=lambda p: np.arctan2(p[0], -(p[2] + 0.015)) % (2 * np.pi))
    return np.array(out)


def cuff_ring(surf, S, t, seg=20):
    a, b = J["forearm" + S], J["hand" + S]; c = a + (b - a) * t; d = unit(b - a); x = unit(np.cross(d, [0, 1, 0])); y = np.cross(d, x); out = []
    for q in np.linspace(0, 2 * np.pi, seg, endpoint=False):
        e = x * np.cos(q) + y * np.sin(q); h = surf.tree.ray_cast(Vector(c + e * 0.16), Vector(-e), 0.16)
        out.append(np.array(h[0]) if h[0] is not None else c + e * 0.045)
    return np.array(out)


# ---------------------------------------------------------------- bones of ours

def widen(w):
    """From the army's 40 bones to our 50, with the turn of the wrist spread along the forearm by the caller's points."""
    out = np.zeros((len(w), len(B.NAMES))); out[:, : w.shape[1]] = w; return out


def twist(v, w):
    for S in "LR":
        t = np.clip((along(v, S) - 0.25) / 0.6, 0, 1); f = w[:, B.INDEX["forearm" + S]].copy()
        w[:, B.INDEX["twist" + S]] += f * t; w[:, B.INDEX["forearm" + S]] = f * (1 - t); w = B.shoulder(v, w, S)
    return w


# Face morphs, in order: blink, effort, pain, shout, relief. Clothes use the same five slots for arms, left leg, right leg, aiming and straps.
MOODS = 5
# Faces have more: base.EXPR in its order. Cloth fills the first five and leaves the rest empty.
FACES = len(B.EXPR)


class Kit:
    """Everything one person wears, in named groups the game can switch on and off."""

    def __init__(self):
        self.items = []

    def add(self, group, *chunks):
        for c in chunks:
            if isinstance(c, (list, tuple)):
                self.add(group, *c)
            else:
                self.items.append((group, c))

    def save(self, path, colliders=True):
        groups = []; P, N, UV, W, C, L, E, T, G, F, X, XN = [], [], [], [], [], [], [], [], [], [], [], []; base = 0
        for g, c in self.items:
            if g not in groups:
                groups.append(g)
            tri = tris_of(c.f); fn = np.cross(c.v[tri[:, 1]] - c.v[tri[:, 0]], c.v[tri[:, 2]] - c.v[tri[:, 0]]); area = np.linalg.norm(fn, axis=1); tri, fn = tri[area > 1e-12], fn[area > 1e-12]
            if c.sharp >= 170 and c.normals is None:
                c.normals = weld_normals(c)
            if c.normals is not None:
                src = np.arange(len(c.v)); p, n, uv, w, wear, idx, color = c.v, np.asarray(c.normals), c.uv, c.w, c.wear, tri, getattr(c, "colors", None)
            else:
                u = unit(fn); _, inv = welded(c); at = {}
                for t, q in enumerate(tri):
                    for k in range(3):
                        at.setdefault(inv[q[k]], []).append((t, k))
                limit = np.cos(np.radians(c.sharp)); cn = np.zeros((len(tri), 3, 3))
                for lst in at.values():
                    ts = np.array([t for t, _ in lst]); acc = unit(((u[ts] @ u[ts].T) > limit) @ fn[ts])
                    for (t, k), nn in zip(lst, acc):
                        cn[t, k] = nn
                seen, idx, src, nn = {}, np.zeros_like(tri), [], []
                for t, q in enumerate(tri):
                    for k in range(3):
                        key = (q[k], *np.round(cn[t, k], 2))
                        if key not in seen:
                            seen[key] = len(src); src.append(q[k]); nn.append(cn[t, k])
                        idx[t, k] = seen[key]
                src = np.array(src); p, n, uv, w, wear, color = c.v[src], np.array(nn), c.uv[src], c.w[src], c.wear[src], getattr(c, "colors", None)
                color = None if color is None else color[src]
            w = w if w.shape[1] == len(B.NAMES) else twist(p, widen(w)); col = np.repeat(np.array(c.slot if not isinstance(c.slot, str) else (128, 128, 128), float)[None], len(p), 0) if color is None else color
            # Folds, for all cloth and what is sewn on it. Inner layers get the same, so none comes through the other.
            style = getattr(self, "folds", None); folded = style is not None and g == "body" and c.mat not in ("skin", "eye", "hair", "glass") and not getattr(c, "still", False)
            if folded:
                flat = p; p, n, bent, tilt, valley = crease(p, unit(n), style); col = col * (1 - 0.30 * valley)[:, None]
            P.append(p); N.append(n); UV.append(uv); W.append(w); C.append(col); L.append(np.full(len(p), LAYERS.index(c.mat))); E.append(wear); T.append(idx + base); G.append(np.full(len(idx), groups.index(g))); F.append(np.full(len(p), getattr(c, 'fold', 0.12))); base += len(p)
            if c.mat in ("skin", "eye", "hair", "glass") or getattr(c, "still", False):
                x, xn = (np.zeros((FACES, len(p), 3)), np.zeros((FACES, len(p), 3))) if c.morph is None else (c.morph[:, src], c.morph_normals[:, src])
            else:
                (x, xn), (y, yn) = fold_deltas(flat if folded else p), pressed(p, n) if g in ("body", "pack", "rig") else (np.zeros((len(p), 3)), np.zeros((len(p), 3))); none = np.zeros((FACES - MOODS, len(p), 3)); x, xn = np.concatenate([x, y[None], none]), np.concatenate([xn, yn[None], none])
            if folded:
                x = x.copy(); xn = xn.copy(); x[:4] += bent; xn[:4] += tilt
            X.append(x); XN.append(xn)
        X, XN = np.concatenate(X, 1), np.concatenate(XN, 1)
        P, N, UV, W, C, L, E, T, G, F = map(np.concatenate, (P, N, UV, W, C, L, E, T, G, F))
        order = np.argsort(-W, 1)[:, :4]; w4 = np.take_along_axis(W, order, 1); w4 /= w4.sum(1, keepdims=True)
        np.savez(path, p=P.astype("f4"), n=N.astype("f4"), uv=UV.astype("f4"), joints=order.astype("u1"), weights=w4.astype("f4"), color=C.astype("f4"), layer=L.astype("u1"), wear=E.astype("f4"), tri=T.astype("u4"), group=G.astype("u1"), fold=F.astype("f4"), morph=X.astype("f4"), morphn=XN.astype("f4"))
        (path.with_suffix(".json")).write_text(json_dumps(groups)); print("saved", path.name, len(P), "vertices", len(T), "triangles", groups)


def json_dumps(o):
    import json
    return json.dumps(o)
