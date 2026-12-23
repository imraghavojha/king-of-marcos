"""Modelling helpers for the soldiers' kit. Runs inside Blender.

World frame is the game's: metres, y up, facing -z, soles at y 0. x is negative on the soldier's left.
A Part collects chunks of geometry with a material, a colour slot, texture coordinates in metres and skin weights.
"""
import os
from pathlib import Path

import bpy
import numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree

from skeleton import INDEX, NAMES

CACHE = Path(os.environ["ARMY_CACHE"])
OUT = CACHE / "parts"
OUT.mkdir(exist_ok=True)

# Order is the layer order of the detail texture. Mirrored in src/client/characters/army/materials.ts.
MATS = ["skin", "mail", "steel", "iron", "linen", "wool", "quilt", "leather", "wood", "hair", "rope", "paint", "sign", "brass", "fur", "straw", "eye", "teeth", "glass", "bone", "hide"]
# Which of the soldier's own colours tints the surface.
SLOTS = ["white", "field", "cloth", "under", "leather", "metal", "skin", "hair", "wood", "gold", "dark", "coat", "signRed", "signYellow", "signWhite", "rope", "green", "blood"]
# Vertices with a heraldry mode are painted with the house's arms, projected in the bind pose.
ARMS_MODES = ["none", "chest", "shield", "banner", "horse"]

H = np.load(CACHE / "human.npz")
REF, WEIGHTS = H["ref"], H["weights"]
J = {str(n): v for n, v in zip(H["joint_names"], H["joints"])}
FACES, FGROUPS = H["faces"], H["fgroups"]


def _natural_fingers():
    """The base mesh spreads its fingers like a claw, and all four share two bones, so closing them would only turn the claw.

    Lay every finger beside its neighbour first. Then give each its own bend, because in a real fist the index stays straighter
    and the little finger closes further. The joints in KNUCKLES move along.
    """
    v = REF.copy(); K = H["knuckles"].copy(); tips = []; n1 = lambda q: q / np.linalg.norm(q)
    def turn(p, joint, axis, angle):
        q = p - joint; c, s_ = np.cos(angle)[:, None], np.sin(angle)[:, None]; return joint + q * c + np.cross(axis, q) * s_ + axis * (q @ axis)[:, None] * (1 - c)
    for s, S in enumerate("LR"):
        across = n1(J["index" + S] - J["pinky" + S]); axis = across * (1 if S == "R" else -1); fwd = n1(J["fingA" + S] - J["hand" + S]); fwd = n1(fwd - across * (fwd @ across)); back = np.cross(fwd, across); side = (REF[:, 0] < 0) == (S == "L")
        for k, (a, b) in enumerate(((-7, -12), (0, -2), (4, 5), (9, 9)), 1):
            m = side & (H["finger"] == k); wa = np.clip(WEIGHTS[m][:, [INDEX["fingA" + S], INDEX["fingB" + S]]].sum(1), 0, 1); wb = WEIGHTS[m][:, INDEX["fingB" + S]]; p = v[m]; j1, j2 = K[s, k - 1]; d = n1(j2 - j1); flat = n1(d - back * (d @ back)); splay = np.arctan2(np.cross(flat, fwd) @ back, flat @ fwd) + np.radians((2.5 - k) * 1.6) * (1 if np.cross(fwd, across) @ back > 0 else -1)
            p = turn(p, j1, back, splay * wa); j2 = turn(j2[None], j1, back, np.array([splay]))[0]; K[s, k - 1, 1] = j2
            p = turn(p, j2, axis, np.radians(b) * wb); p = turn(p, j1, axis, np.radians(a) * wa); K[s, k - 1, 1] = turn(j2[None], j1, axis, np.array([np.radians(a)]))[0]; v[m] = p
        # The thumb is a single bone, so its bend is modelled in: a little at the first joint, more at the second.
        T = H["thumbs"][s].copy(); m = side & (WEIGHTS[:, INDEX["thumb" + S]] > 0.02); p = v[m]; w = np.clip(WEIGHTS[m][:, INDEX["thumb" + S]] * 1.5, 0, 1)
        for j, deg in ((2, 34), (1, 16)):
            d = n1(T[j + 1] - T[j]); f = n1(-back * 0.75 - across * 0.65); hinge = n1(np.cross(d, f)); past = np.clip(((p - T[j]) @ d) / 0.012 + 0.5, 0, 1); ang = np.radians(deg); p = turn(p, T[j], hinge, ang * past * w); T[j + 1:] = turn(T[j + 1:], T[j], hinge, np.full(len(T) - j - 1, ang))
        v[m] = p; tips.append(T[3])
    return v, K, np.array(tips)


REF, KNUCKLES, THUMB_TIPS = _natural_fingers()
rng = np.random.default_rng(7)

A3 = lambda *v: np.array(v, float)
unit = lambda v: v / np.maximum(np.linalg.norm(v, axis=-1, keepdims=True), 1e-9)
smooth = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((np.asarray(x, float) - a) / (b - a), 0, 1))
lerp = lambda a, b, t: a + (b - a) * t


def tris_of(faces):
    out = []
    for f in faces:
        f = [int(i) for i in f if i >= 0]
        out += [(f[0], f[i], f[i + 1]) for i in range(1, len(f) - 1)]
    return np.array(out, int).reshape(-1, 3)


def body_faces(group="body"):
    return FACES[FGROUPS == group]


def make_bvh(v, faces):
    return BVHTree.FromPolygons([tuple(p) for p in v], [[int(i) for i in f if i >= 0] for f in faces])


_dominant = WEIGHTS.argmax(1)
_bf = body_faces()
_tights = body_faces("helper-tights")
BODY_BVH = make_bvh(REF, _bf)


def region_bvh(bones, group="helper-tights", least=0.35):
    w = WEIGHTS[:, [INDEX[b] for b in bones]].sum(1)
    f = body_faces(group)
    return make_bvh(REF, f[(w[f] > least).all(1)])


TORSO = ["pelvis", "spine1", "spine2", "chest", "clavL", "clavR", "neck"]
_bvhs = {}


def bvh_for(bones, group="helper-tights"):
    key = (tuple(bones), group)
    if key not in _bvhs:
        _bvhs[key] = region_bvh(bones, group)
    return _bvhs[key]


# ---------------------------------------------------------------- skin weights

def rigid(n, bone):
    w = np.zeros((n, len(NAMES)))
    w[:, INDEX[bone]] = 1
    return w


def nearest_weights(v, faces=None, only=None, k=6):
    """Weights of the closest body surface, averaged over a few neighbours so cloth bends softly."""
    from mathutils.kdtree import KDTree
    use = np.unique(_tights[_tights >= 0]) if faces is None else np.unique(faces[faces >= 0])
    if only is not None:
        use = use[WEIGHTS[use][:, [INDEX[b] for b in only]].sum(1) > 0.6]
    tree = KDTree(len(use))
    for i, u in enumerate(use):
        tree.insert(REF[u], i)
    tree.balance()
    out = np.zeros((len(v), len(NAMES)))
    for i, p in enumerate(v):
        for _, j, d in tree.find_n(p, k):
            out[i] += WEIGHTS[use[j]] / (d + 0.004)
    if only is not None:
        keep = np.zeros(len(NAMES)); keep[[INDEX[b] for b in only]] = 1
        out *= keep
    return out / out.sum(1, keepdims=True)


def skirt_weights(v, top, hem, thigh=0.72):
    """Cloth below the belt: follows the pelvis at the top, then the thighs, with the rest on four free-swinging bones."""
    out = np.zeros((len(v), len(NAMES)))
    t = smooth(top, top - 0.28, v[:, 1])
    left = smooth(0.075, -0.075, v[:, 0])
    a = np.arctan2(v[:, 0], -(v[:, 2] - J["pelvis"][2]) * 1.35)
    swing = {"skirtF": np.clip(np.cos(a), 0, 1) ** 2, "skirtB": np.clip(-np.cos(a), 0, 1) ** 2, "skirtR": np.clip(np.sin(a), 0, 1) ** 2, "skirtL": np.clip(-np.sin(a), 0, 1) ** 2}
    out[:, INDEX["pelvis"]] = 1 - t
    out[:, INDEX["thighL"]] = t * thigh * left
    out[:, INDEX["thighR"]] = t * thigh * (1 - left)
    for b, s in swing.items():
        out[:, INDEX[b]] = t * (1 - thigh) * s
    return out / out.sum(1, keepdims=True)


# ---------------------------------------------------------------- geometry chunks

class Chunk:
    def __init__(self, v, f, uv, mat="steel", slot="metal", arms="none", w=None, sharp=35.0, wear=None, two_sided=False):
        self.v, self.f = np.asarray(v, float), [list(map(int, q)) for q in f]
        self.uv = np.asarray(uv, float)
        self.mat, self.slot, self.arms, self.w, self.sharp = mat, slot, arms, w, sharp
        self.wear = np.zeros(len(self.v)) if wear is None else np.asarray(wear, float)
        self.two_sided = two_sided
        self.morph = None
        self.normals = None

    def move(self, offset=(0, 0, 0), rot=None, scale=1.0):
        self.v = self.v * scale
        if rot is not None:
            self.v = self.v @ np.asarray(rot).T
        self.v = self.v + np.asarray(offset, float)
        return self

    def bind(self, bone):
        self.w = rigid(len(self.v), bone)
        return self

    def paint(self, **k):
        for a, b in k.items():
            setattr(self, a, b)
        return self


def rot(axis, degrees):
    a = np.radians(degrees); x, y, z = unit(np.asarray(axis, float)); c, s = np.cos(a), np.sin(a); C = 1 - c
    return np.array([[c + x * x * C, x * y * C - z * s, x * z * C + y * s], [y * x * C + z * s, c + y * y * C, y * z * C - x * s], [z * x * C - y * s, z * y * C + x * s, c + z * z * C]])


def frame(direction, up=(0, 1, 0)):
    """Rotation whose y axis is `direction`, for placing things modelled along +y."""
    y = unit(np.asarray(direction, float))
    u = np.asarray(up, float)
    if abs(y @ unit(u)) > 0.97:
        u = np.array([0, 0, -1.0])
    x = unit(np.cross(u, y)); z = np.cross(x, y)
    return np.stack([x, y, z], 1)


def grid(p, close=False, uv=None, **k):
    """p is (rows, cols, 3). Faces wind so the normal is d/dcol x d/drow."""
    p = np.asarray(p, float)
    r, c = p.shape[:2]
    if close:
        p = np.concatenate([p, p[:, :1]], 1); c += 1
    if uv is None:
        du = np.concatenate([np.zeros((r, 1)), np.cumsum(np.linalg.norm(np.diff(p, axis=1), axis=2), 1)], 1)
        dv = np.concatenate([np.zeros((1, c)), np.cumsum(np.linalg.norm(np.diff(p, axis=0), axis=2), 0)], 0)
        uv = np.stack([du - du[:, -1:] / 2, np.broadcast_to(dv.mean(1, keepdims=True), dv.shape)], 2)
    f = [(i * c + j, i * c + j + 1, (i + 1) * c + j + 1, (i + 1) * c + j) for i in range(r - 1) for j in range(c - 1)]
    return Chunk(p.reshape(-1, 3), f, np.asarray(uv).reshape(-1, 2), **k)


def flip(ch):
    ch.f = [q[::-1] for q in ch.f]
    return ch


def outward(ch, centre=None):
    """Turns a chunk so its faces point away from its own middle (or from `centre`)."""
    n = normals(ch.v, ch.f)
    c = ch.v.mean(0) if centre is None else np.asarray(centre, float)
    return flip(ch) if ((ch.v - c) * n).sum() < 0 else ch


def normals(v, f):
    n = np.zeros_like(v)
    t = tris_of(f)
    fn = np.cross(v[t[:, 1]] - v[t[:, 0]], v[t[:, 2]] - v[t[:, 0]])
    for k in range(3):
        np.add.at(n, t[:, k], fn)
    return unit(n)


def welded(ch, eps=1e-5):
    _, first, inv = np.unique(np.round(ch.v / eps).astype(np.int64), axis=0, return_index=True, return_inverse=True)
    return first, inv.reshape(-1)


def weld_normals(ch):
    """Smooth normals that ignore texture seams."""
    first, inv = welded(ch)
    v = ch.v[first]
    return normals(v, [[inv[i] for i in q] for q in ch.f])[inv]


def boundary(ch):
    """Boundary edges (a, b) in face order, using welded vertices so seams do not count."""
    _, inv = welded(ch)
    seen = {}
    for q in ch.f:
        for a, b in zip(q, q[1:] + q[:1]):
            k = tuple(sorted((inv[a], inv[b])))
            seen.setdefault(k, []).append((a, b))
    return [e[0] for k, e in seen.items() if len(e) == 1 and k[0] != k[1]]


def thick(ch, t, lip=0.0):
    """Gives a sheet a back face and a rim, so edges of plate and leather have weight."""
    n = weld_normals(ch)
    k = len(ch.v)
    edges = boundary(ch)
    edge_wear = ch.wear.copy()
    for a, b in edges:
        edge_wear[[a, b]] = 1
    v = np.concatenate([ch.v, ch.v - n * t])
    f = ch.f + [[i + k for i in q[::-1]] for q in ch.f]
    uv = np.concatenate([ch.uv, ch.uv])
    wear = np.concatenate([edge_wear, ch.wear * 0])
    rv, rf, ruv = [], [], []
    for a, b in edges:
        i = 2 * k + len(rv)
        rv += [v[a], v[b], v[b + k], v[a + k]]; ruv += [ch.uv[a], ch.uv[b], ch.uv[b] + [0, t], ch.uv[a] + [0, t]]
        rf.append([i + 1, i, i + 3, i + 2])
    if rv:
        v = np.concatenate([v, rv]); uv = np.concatenate([uv, ruv]); wear = np.concatenate([wear, np.ones(len(rv))]); f += rf
    w = None
    if ch.w is not None:
        extra = [ch.w[i % k] for a, b in edges for i in (a, b, b, a)]
        w = np.concatenate([ch.w, ch.w] + ([np.array(extra)] if extra else []))
    return Chunk(v, f, uv, ch.mat, ch.slot, ch.arms, w, ch.sharp, wear)


def tube(path, radius, sides=8, caps=True, squash=1.0, up=None, closed=False, **k):
    """Sweeps a circle along a path. squash flattens it into a strap: thin along `up`, or thin sideways and tall if `up` is not given."""
    sx, sy = (squash, 1.0) if up is None else (1.0, squash)
    up = (0, 1, 0) if up is None else up
    p = np.asarray(path, float); n = len(p)
    r = np.broadcast_to(np.asarray(radius, float), (n,))
    d = unit(np.gradient(p, axis=0) if not closed else np.roll(p, -1, 0) - np.roll(p, 1, 0))
    u = np.asarray(up, float)
    x = np.cross(u, d[0]); x = x if np.linalg.norm(x) > 1e-3 else np.cross([1, 0, 0.01], d[0])
    x = unit(x); rings = []
    a = np.linspace(0, 2 * np.pi, sides, endpoint=False)
    for i in range(n):
        x = unit(x - d[i] * (x @ d[i])); y = np.cross(d[i], x)
        rings.append(p[i] + r[i] * (np.cos(a)[:, None] * x * sx + np.sin(a)[:, None] * y * sy))
    rings = np.array(rings)
    if closed:
        rings = np.concatenate([rings, rings[:1]])
    ch = grid(rings, close=True, **k)
    if caps and not closed:
        c = sides + 1
        for row, order in ((0, -1), (n - 1, 1)):
            i = len(ch.v)
            ring = rings[row][::order]
            ch.v = np.concatenate([ch.v, ring]); ch.uv = np.concatenate([ch.uv, (ring - ring.mean(0))[:, :2]]); ch.wear = np.concatenate([ch.wear, np.ones(sides) * 0.5])
            ch.f.append(list(range(i, i + sides)))
    return ch


def revolve(profile, seg=24, sx=1.0, sz=1.0, **k):
    """profile is [(radius, y), ...] from bottom to top, spun round y."""
    p = np.asarray(profile, float)
    a = -np.linspace(0, 2 * np.pi, seg, endpoint=False)
    ring = np.stack([np.sin(a) * sx, np.zeros(seg), -np.cos(a) * sz], 1)
    return grid(np.array([ring * r + [0, y, 0] for r, y in p]), close=True, **k)


def box(size, bevel=0.0, **k):
    x, y, z = np.asarray(size, float) / 2
    b = min(bevel, x * 0.9, y * 0.9, z * 0.9)
    if b <= 0:
        b = 1e-4
    v, f, uv = [], [], []
    axes = [(0, 1, 2), (1, 2, 0), (2, 0, 1)]
    h = np.array([x, y, z])
    for a, b1, b2 in axes:
        for s in (1, -1):
            c = []
            for s1, s2 in ((-1, -1), (1, -1), (1, 1), (-1, 1)):
                q = np.zeros(3); q[a] = s * h[a]; q[b1] = s1 * (h[b1] - b); q[b2] = s2 * (h[b2] - b); c.append(q)
            i = len(v); v += c; uv += [(q[b1], q[b2]) for q in c]; f.append([i, i + 1, i + 2, i + 3] if s > 0 else [i + 3, i + 2, i + 1, i])
    # Bevel strips and corners close the gaps between the six inset faces.
    ch = Chunk(v, f, uv, **k)
    import itertools
    faces_at = {}
    for idx, q in enumerate(np.array(v)):
        faces_at.setdefault(tuple(np.sign(q).astype(int)), []).append(idx)
    for s, idx in faces_at.items():
        tri = idx if np.dot(np.cross(np.array(v)[idx[1]] - np.array(v)[idx[0]], np.array(v)[idx[2]] - np.array(v)[idx[0]]), s) > 0 else idx[::-1]
        ch.f.append(tri)
    V = np.array(v)
    for a, b1, b2 in axes:
        for s1, s2 in itertools.product((1, -1), repeat=2):
            lo, hi = np.zeros(3, int), np.zeros(3, int)
            lo[[a, b1, b2]] = (-1, s1, s2); hi[[a, b1, b2]] = (1, s1, s2)
            fa = lambda s, ax: next(i for i in faces_at[tuple(s)] if abs(abs(V[i][ax]) - h[ax]) < 1e-9)
            q = [fa(lo, b1), fa(hi, b1), fa(hi, b2), fa(lo, b2)]
            nn = np.cross(V[q[1]] - V[q[0]], V[q[2]] - V[q[0]]); out = np.zeros(3); out[b1], out[b2] = s1, s2
            ch.f.append(q if nn @ out > 0 else q[::-1])
    ch.wear = np.full(len(v), 0.55)
    return ch


def slab(outline, depth, bevel=0.0, axis_uv=1.0, dome=None, **k):
    """Extrudes a flat outline [(x, y), ...] (counter-clockwise seen from +z) along z. `dome(x, y)` pushes the front face out."""
    o = np.asarray(outline, float); n = len(o); c = o.mean(0)
    inner = c + (o - c) * (1 - bevel / max(np.abs(o - c).max(), 1e-6))
    d = depth / 2
    dz = (lambda q: np.array([dome(*p) for p in q])) if dome else (lambda q: np.zeros(len(q)))
    rings = [(inner, d), (o, d - bevel * 0.8), (o, -d + bevel * 0.8), (inner, -d)]
    v = np.concatenate([np.column_stack([r, np.full(n, z) + dz(r)]) for r, z in rings])
    f = []
    for i in range(3):
        f += [[(i + 1) * n + j, (i + 1) * n + (j + 1) % n, i * n + (j + 1) % n, i * n + j] for j in range(n)]
    f += [list(range(n)), list(range(3 * n, 4 * n))[::-1]]
    ch = Chunk(v, f, v[:, :2] * axis_uv, **k)
    ch.wear = np.concatenate([np.full(n, 0.5), np.ones(2 * n), np.full(n, 0.5)])
    return ch


def blade(length, width, thickness, point=0.12, fuller=0.0, taper=0.55, stations=14, curve=0.0, single=False, **k):
    """A sword blade along +y with a diamond section, edge towards ±x."""
    ts = np.linspace(0, 1, stations); rows = []
    for t in ts:
        w = width / 2 * lerp(1, taper, t) * (1 if t < 1 - point else np.sqrt(max(0, (1 - t) / point)) * 0.98 + 0.02)
        h = thickness / 2 * lerp(1, 0.55, t)
        g = h * (1 - fuller) if t < 0.72 else h
        y = t * length; cx = curve * t * t
        e = 0.12
        rows.append([(cx - w, y, 0), (cx - w * 0.45, y, h * 0.8), (cx, y, g), (cx + w * 0.45, y, h * 0.8), (cx + w, y, h * 0.9 * single), (cx + w, y, -h * 0.9 * single), (cx + w * 0.45, y, -h * 0.8), (cx, y, -g), (cx - w * 0.45, y, -h * 0.8)])
    ch = outward(grid(np.array(rows), close=True, sharp=24, **k))
    ch.wear = (np.abs(ch.v[:, 2]) < thickness * 0.1).astype(float) * 0.9
    return ch


def rivet(at, normal, r=0.004, h=0.6, **k):
    ch = revolve([(r, 0), (r * 0.8, r * h * 0.7), (r * 0.05, r * h)], 6, **k)
    ch.move(rot=frame(normal)).move(offset=at)
    ch.wear[:] = 0.8
    return ch


def rivets(points, norms, r=0.004, **k):
    return [rivet(p, n, r, **k) for p, n in zip(points, norms)]


# ---------------------------------------------------------------- surfaces laid over the body

def ray(bvh, origin, direction, far=0.6):
    """Outermost hit from far away towards the axis. Returns the distance from the axis, or nan."""
    o = Vector(origin + direction * far)
    hit = bvh.ray_cast(o, Vector(-direction), far)
    return np.nan if hit[0] is None else far - hit[3]


def over_body(axis, rows, angles, bones, offset, ease=2, group="helper-tights", side=None, floor=0.03):
    """Lofts a surface round a limb or the trunk.

    axis(t) gives the centre and the direction, rows are the t values, angles in degrees with 0 facing forward and
    positive towards the soldier's right. offset is a number, or a function of (t, angle in degrees). `ease` rounds of
    smoothing turn muscle into armour. Returns points with shape (rows, angles, 3).
    """
    bvh = bvh_for(bones, group)
    rad = np.radians(np.asarray(angles, float))
    R = np.zeros((len(rows), len(rad))); frames = []
    for i, t in enumerate(rows):
        c, d = axis(t); d = unit(np.asarray(d, float))
        fwd = np.array([0, 0, -1.0]) if side is None else np.asarray(side, float)
        fwd = unit(fwd - d * (fwd @ d)); right = np.cross(fwd, d) * (1 if d[1] >= 0 else 1)
        if right[0] < 0 and side is None:
            right = -right
        frames.append((c, fwd, right))
        for j, a in enumerate(rad):
            R[i, j] = ray(bvh, c, fwd * np.cos(a) + right * np.sin(a))
    # Fill misses from neighbours, then smooth.
    for i in range(len(rows)):
        bad = np.isnan(R[i])
        if bad.all():
            R[i] = np.nan
        elif bad.any():
            R[i, bad] = np.interp(np.flatnonzero(bad), np.flatnonzero(~bad), R[i, ~bad])
    ok = ~np.isnan(R[:, 0])
    for j in range(R.shape[1]):
        R[~ok, j] = np.interp(np.flatnonzero(~ok), np.flatnonzero(ok), R[ok, j]) if ok.any() else floor
    full = abs((angles[-1] - angles[0]) % 360) < 1e-6 or (angles[-1] - angles[0] + angles[1] - angles[0]) >= 359
    base = R.copy()
    for _ in range(ease):
        P = np.pad(R, ((1, 1), (0, 0)), "edge")
        P = np.concatenate([P[:, -1:], P, P[:, :1]], 1) if full else np.pad(P, ((0, 0), (1, 1)), "edge")
        R = (P[1:-1, 1:-1] * 2 + P[:-2, 1:-1] + P[2:, 1:-1] + P[1:-1, :-2] + P[1:-1, 2:]) / 6
        R = np.maximum(R, base - 0.002)
    off = np.array([[offset(t, a) if callable(offset) else offset for a in angles] for t in rows])
    R = R + off
    return np.array([[c + (fwd * np.cos(a) + right * np.sin(a)) * R[i, j] for j, a in enumerate(rad)] for i, (c, fwd, right) in enumerate(frames)])


def trunk(y):
    """Centre line of the torso at height y."""
    return np.array([0, y, np.interp(y, [0.75, 0.95, 1.1, 1.3, 1.45, 1.56], [-0.015, -0.02, -0.035, -0.03, -0.01, -0.03])]), (0, 1, 0)


def limb(a, b, extend=(0, 0)):
    p, q = J[a], J[b]
    return lambda t: (p + (q - p) * t, q - p)


ARM = lambda S: ["upperarm" + S, "forearm" + S, "clav" + S, "hand" + S]
LEG = lambda S: ["thigh" + S, "calf" + S, "foot" + S, "pelvis"]


def mirror(ch):
    """The same chunk on the other side of the body."""
    v = ch.v * [-1, 1, 1]
    w = None
    if ch.w is not None:
        w = np.zeros_like(ch.w)
        for i, n in enumerate(NAMES):
            m = n[:-1] + {"L": "R", "R": "L"}[n[-1]] if n[-1] in "LR" else n
            w[:, INDEX[m]] = ch.w[:, i]
    return Chunk(v, [q[::-1] for q in ch.f], ch.uv * [-1, 1], ch.mat, ch.slot, ch.arms, w, ch.sharp, ch.wear.copy())


def both(chunks):
    return chunks + [mirror(c) for c in chunks]


# ---------------------------------------------------------------- cloth

def cut_tights(keep, subdivide=1):
    """A piece of the body-hugging helper mesh as a chunk, with weights. keep(points, weights) picks vertices."""
    f = _tights
    mask = keep(REF, WEIGHTS)
    f = f[mask[f].all(1)]
    use = np.unique(f); back = np.full(len(REF), -1); back[use] = np.arange(len(use))
    me = bpy.data.meshes.new("cut")
    me.from_pydata([tuple(p) for p in REF[use]], [], [[int(back[i]) for i in q] for q in f])
    ob = bpy.data.objects.new("cut", me); bpy.context.scene.collection.objects.link(ob)
    for i, n in enumerate(NAMES):
        w = WEIGHTS[use, i]
        if w.max() > 0:
            g = ob.vertex_groups.new(name=n)
            for vi in np.flatnonzero(w > 1e-3):
                g.add([int(vi)], float(w[vi]), "REPLACE")
    if subdivide:
        m = ob.modifiers.new("s", "SUBSURF"); m.levels = m.render_levels = subdivide; m.boundary_smooth = "PRESERVE_CORNERS"
    ev = ob.evaluated_get(bpy.context.evaluated_depsgraph_get()); em = ev.to_mesh()
    v = np.array([p.co for p in em.vertices]); faces = [list(p.vertices) for p in em.polygons]
    w = np.zeros((len(v), len(NAMES))); names = [g.name for g in ob.vertex_groups]
    for i, p in enumerate(em.vertices):
        for g in p.groups:
            w[i, INDEX[names[g.group]]] = g.weight
    ev.to_mesh_clear(); bpy.data.objects.remove(ob)
    w /= np.maximum(w.sum(1, keepdims=True), 1e-6)
    n = normals(v, faces)
    if ((v - v.mean(0)) * n).sum() < 0:
        faces = [q[::-1] for q in faces]
    return v, faces, w


def relax(v, faces, rounds=3, amount=0.5, pin=None):
    nb = [set() for _ in v]
    for q in faces:
        for a, b in zip(q, q[1:] + q[:1]):
            nb[a].add(b); nb[b].add(a)
    width = max(map(len, nb)); idx = np.array([list(s) + [i] * (width - len(s)) for i, s in enumerate(nb)]); cnt = np.array([max(len(s), 1) for s in nb])
    v = v.copy()
    for _ in range(rounds):
        m = (v[idx].sum(1) - v * (width - np.array([len(s) for s in nb]))[:, None]) / cnt[:, None]
        step = (m - v) * amount
        if pin is not None:
            step *= (1 - pin)[:, None]
        v = v + step
    return v


def _object(name, v, f):
    me = bpy.data.meshes.new(name); me.from_pydata([tuple(p) for p in v], [], [[int(i) for i in q if i >= 0] for q in f]); me.validate()
    ob = bpy.data.objects.new(name, me); bpy.context.scene.collection.objects.link(ob)
    return ob


def drape(v, faces, pin=None, grow=0.0, frames=30, gap=0.004, stiff=8, bend=0.4, mass=0.25, body=True, extra=(), gravity=1.0, hold=None, quality=6, shape=None):
    """Runs a cloth simulation and returns the settled points. `grow` adds spare cloth, which is what makes folds."""
    s = bpy.context.scene
    s.gravity = (0, -9.81 * gravity, 0)
    colliders = []
    if body:
        ob = _object("body", REF, body_faces())
        colliders.append(ob)
    for ev, ef in extra:
        colliders.append(_object("solid", ev, ef))
    for ob in colliders:
        m = ob.modifiers.new("c", "COLLISION"); ob.collision.thickness_outer = 0.003; ob.collision.cloth_friction = 12
    ob = _object("cloth", v, faces)
    m = ob.modifiers.new("cloth", "CLOTH"); st = m.settings; cs = m.collision_settings
    st.quality = quality; st.mass = mass; st.tension_stiffness = st.compression_stiffness = stiff; st.shear_stiffness = stiff * 0.5; st.bending_stiffness = bend; st.air_damping = 2
    st.shrink_min = -grow
    if pin is not None:
        g = ob.vertex_groups.new(name="pin")
        for i in np.flatnonzero(pin > 0.001):
            g.add([int(i)], float(pin[i]), "REPLACE")
        st.vertex_group_mass = "pin"
        st.pin_stiffness = 1.0
    cs.distance_min = gap; cs.collision_quality = 3; cs.use_self_collision = False
    m.point_cache.frame_start, m.point_cache.frame_end = 1, frames
    for fr in range(1, frames + 1):
        s.frame_set(fr)
    ev = ob.evaluated_get(bpy.context.evaluated_depsgraph_get()); em = ev.to_mesh()
    out = np.array([p.co for p in em.vertices]); ev.to_mesh_clear()
    for o in colliders + [ob]:
        bpy.data.objects.remove(o)
    bad = ~np.isfinite(out).all(1) | (np.linalg.norm(out - v, axis=1) > 0.6)
    out[bad] = v[bad]
    return out


def limb_uv(v, w, scale=1.0):
    """Texture coordinates in metres, wrapped round whichever bone owns the vertex."""
    dom = w.argmax(1); uv = np.zeros((len(v), 2))
    seg = {"upperarmL": ("upperarmL", "forearmL", 0.05), "forearmL": ("forearmL", "handL", 0.042), "thighL": ("thighL", "calfL", 0.08), "calfL": ("calfL", "footL", 0.055), "footL": ("footL", "toeL", 0.045)}
    seg |= {k[:-1] + "R": (a[:-1] + "R", b[:-1] + "R", r) for k, (a, b, r) in list(seg.items())}
    for i, n in enumerate(NAMES):
        m = dom == i
        if not m.any():
            continue
        p = v[m]
        if n in seg:
            a, b, r = seg[n]; d = unit(J[b] - J[a]); rel = p - J[a]; t = rel @ d
            x = unit(np.cross(d, [0, 0, -1.0])); y = np.cross(d, x)
            uv[m] = np.stack([np.arctan2(rel @ x, rel @ y) * r, -t], 1)
        else:
            uv[m] = np.stack([np.arctan2(p[:, 0], -(p[:, 2] + 0.03)) * 0.17, p[:, 1]], 1)
    return uv * scale


def with_seams(v, faces, w, **k):
    """Chunk from a welded mesh with limb_uv, splitting vertices where the texture wraps."""
    uv = limb_uv(v, w); nv, nf, nu, nw, seen = [], [], [], [], {}
    for q in faces:
        base = uv[q[0]]; out = []
        dom = np.bincount([w[i].argmax() for i in q]).argmax()
        one = np.zeros(len(NAMES)); one[dom] = 1
        cuv = limb_uv(v[q], np.repeat(one[None], len(q), 0))
        span = {True: 0}
        for i, c in zip(q, cuv):
            for period in (0.05, 0.042, 0.08, 0.055, 0.045, 0.17):
                pass
            key = (i, dom, round(float(c[0]), 4))
            out.append((i, c))
        u = np.array([c[0] for _, c in out])
        r = next((x for n, x in (("upperarm", 0.05), ("forearm", 0.042), ("thigh", 0.08), ("calf", 0.055), ("foot", 0.045)) if NAMES[dom].startswith(n)), 0.17)
        wrap = u.max() - u.min() > np.pi * r
        face = []
        for i, c in out:
            uu = c[0] + (2 * np.pi * r if wrap and c[0] < 0 else 0)
            key = (i, dom, round(float(uu), 5))
            if key not in seen:
                seen[key] = len(nv); nv.append(v[i]); nu.append((uu, c[1])); nw.append(w[i])
            face.append(seen[key])
        nf.append(face)
    return Chunk(nv, nf, nu, w=np.array(nw), **k)


# ---------------------------------------------------------------- layers that never cross

HIP_Y, FLARE = 1.045, 0.045
_env = None


def envelope(y, angle):
    """Radius from (0, -0.02) of a smooth skirt just touching hips and legs, widening towards the ground. angle in degrees, 0 in front."""
    global _env
    if _env is None:
        ys, an = np.linspace(HIP_Y, 0.05, 36), np.linspace(-180, 180, 96, endpoint=False)
        P = over_body(trunk, np.maximum(ys, 0.36), an, ["pelvis", "thighL", "thighR", "calfL", "calfR", "spine1", "spine2"], 0, 10)
        r = np.linalg.norm(P * [1, 0, 1] - [0, 0, -0.02], axis=2)
        r = np.maximum.accumulate(r, 0) + (FLARE * (HIP_Y - ys))[:, None]
        for _ in range(4):
            r = (np.roll(r, 1, 1) + r * 2 + np.roll(r, -1, 1)) / 4
        # The rest pose stands with its legs apart. Real feet are closer, so the sides come in, or every hem would be a cone.
        r *= 1 - 0.15 * np.abs(np.sin(np.radians(an)))[None] ** 1.5 * np.clip((HIP_Y - ys) / 0.6, 0, 1.2)[:, None]
        _env = ys[::-1], r[::-1]
    ys, r = _env
    fy = np.clip((np.asarray(y) - ys[0]) / (ys[1] - ys[0]), 0, len(ys) - 1.001); fa = ((np.asarray(angle) + 180) % 360) / 360 * 96
    i, j = fy.astype(int), fa.astype(int) % 96; u, v = fy - i, fa - fa.astype(int); k = (j + 1) % 96
    return (r[i, j] * (1 - v) + r[i, k] * v) * (1 - u) + (r[i + 1, j] * (1 - v) + r[i + 1, k] * v) * u


def layer(y, bounds):
    """bounds are offsets at the belt and 60 cm below it."""
    return bounds[0] + (bounds[1] - bounds[0]) * np.clip((HIP_Y - np.asarray(y)) / 0.6, 0, 1.6)


def clamp_radial(v, lo, hi=None):
    """Pushes cloth into the shell between two layer offsets round the hips and legs."""
    c = np.array([0, 0, -0.02]); d = v * [1, 0, 1] - c; r = np.linalg.norm(d, axis=1); a = np.degrees(np.arctan2(d[:, 0], -d[:, 2]))
    e = envelope(v[:, 1], a); q = np.maximum(r, e + layer(v[:, 1], lo))
    if hi is not None:
        q = np.minimum(q, e + layer(v[:, 1], hi))
    out = c + d / np.maximum(r, 1e-6)[:, None] * q[:, None]; out[:, 1] = v[:, 1]
    return out


def fold_rows(v, rows, seg, lo, hi, folds, seed=0, sim=0.5):
    """Fits simulated cloth into its layer without losing the folds. v is a (rows * seg) grid, top row first.

    The simulated depth of each row is stretched over the room the layer has, and blended with gathered folds that open up
    towards the hem, the way cloth hangs from a belt.
    """
    g = np.random.default_rng(seed); c = np.array([0, 0, -0.02]); q = v[: rows * seg].reshape(rows, seg, 3).copy(); d = q * [1, 0, 1] - c
    r = np.linalg.norm(d, axis=2); a = np.degrees(np.arctan2(d[:, :, 0], -d[:, :, 2])); e = envelope(q[:, :, 1], a); depth = r - e
    lo_, hi_ = np.percentile(depth, 8, 1)[:, None], np.percentile(depth, 92, 1)[:, None]; m = np.clip((depth - lo_) / np.maximum(hi_ - lo_, 0.006), 0, 1)
    knots = np.sort(g.uniform(-180, 180, folds)); knots = knots + g.normal(0, 3, folds); t = np.linspace(0, 1, rows)[:, None]; ang = np.linspace(-180, 180, seg, endpoint=False)[None]
    phase = np.interp((ang + 5 * np.sin(t * 2.5 + ang * 0.05) + 180) % 360 - 180, np.concatenate([[knots[-1] - 360], knots, [knots[0] + 360]]), np.arange(folds + 2)); f = np.abs(np.sin(np.pi * phase)) ** 0.85  # broad rounded ridges between tight valleys, which is how weight shows
    minor = 0.5 - 0.5 * np.cos(2 * np.pi * (phase * 2.0 + 0.3 * np.sin(phase * 4))); f = lerp(f, minor, 0.5 * (1 - t) ** 3)
    m = sim * m + (1 - sim) * f
    R = e + layer(q[:, :, 1], lo) + (layer(q[:, :, 1], hi) - layer(q[:, :, 1], lo)) * m
    out = c + d / np.maximum(r, 1e-6)[:, :, None] * R[:, :, None]; out[:, :, 1] = q[:, :, 1] - (0.014 * (1 - m) + 0.012 * np.sin(np.radians(a) * 2 + seed)) * t ** 2
    w = v.copy(); w[: rows * seg] = out.reshape(-1, 3); return w


def clamp_normal(v, base, n, lo, hi):
    """Keeps simulated cloth between two distances from the surface it started on, and lets it slide freely along it."""
    h = ((v - base) * n).sum(1); return v + n * (np.clip(h, lo, hi) - h)[:, None]


# ---------------------------------------------------------------- output

class Part:
    def __init__(self, name):
        self.name, self.chunks = name, []

    def add(self, *chunks):
        for c in chunks:
            if isinstance(c, (list, tuple)):
                self.add(*c)
            else:
                self.chunks.append(c)
        return self

    def save(self):
        P, N, UV, W, M, S, A, E, T, D = [], [], [], [], [], [], [], [], [], []
        base = 0
        for c in self.chunks:
            assert c.w is not None, f"{self.name}: chunk without weights"
            tri = tris_of(c.f)
            fn = np.cross(c.v[tri[:, 1]] - c.v[tri[:, 0]], c.v[tri[:, 2]] - c.v[tri[:, 0]])
            area = np.linalg.norm(fn, axis=1); tri, fn = tri[area > 1e-12], fn[area > 1e-12]
            u = unit(fn)
            # Split normals by angle, welding across texture seams first.
            _, inv = welded(c)
            corners = {}
            for t, q in enumerate(tri):
                for k in range(3):
                    corners.setdefault(inv[q[k]], []).append((t, k))
            limit = np.cos(np.radians(c.sharp)); cn = np.zeros((len(tri), 3, 3))
            for lst in corners.values():
                ts = np.array([t for t, _ in lst]); near = (u[ts] @ u[ts].T) > limit
                acc = unit(near @ fn[ts])
                for (t, k), nn in zip(lst, acc):
                    cn[t, k] = nn
            if c.normals is not None:
                cn = np.asarray(c.normals)[tri]
            seen, idx = {}, np.zeros_like(tri)
            for t, q in enumerate(tri):
                for k in range(3):
                    key = (q[k], *np.round(cn[t, k], 2))
                    if key not in seen:
                        seen[key] = len(seen); P.append(c.v[q[k]]); N.append(cn[t, k]); UV.append(c.uv[q[k]]); W.append(c.w[q[k]]); E.append(c.wear[q[k]]); D.append(np.zeros((6, 3)) if c.morph is None else c.morph[q[k]])
                    idx[t, k] = seen[key]
            n = len(seen)
            M += [MATS.index(c.mat)] * n; S += [SLOTS.index(c.slot)] * n; A += [ARMS_MODES.index(c.arms)] * n
            T.append(idx + base); base += n
        W = np.array(W); order = np.argsort(-W, 1)[:, :4]; w4 = np.take_along_axis(W, order, 1); w4 /= w4.sum(1, keepdims=True)
        tri = np.concatenate(T)
        np.savez(OUT / f"{self.name}.npz", p=np.array(P, np.float32), n=np.array(N, np.float32), uv=np.array(UV, np.float32), bi=order.astype(np.uint8), bw=w4.astype(np.float32), mat=np.array(M, np.uint8), slot=np.array(S, np.uint8), arms=np.array(A, np.uint8), wear=np.array(E, np.float32), tri=tri.astype(np.uint32), **({"morph": np.array(D, np.float32)} if any(c.morph is not None for c in self.chunks) else {}))
        print(f"PART {self.name} {len(P)} verts {len(tri)} tris")
