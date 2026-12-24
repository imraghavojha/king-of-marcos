"""What players put on. run.py builds them, pack.mjs makes the file the game loads.

Offsets count from the clothes the four already wear, see dressed.py. The face stays free: nothing of a garment comes above the
collar in front, and hoods lie on the back.
"""
import dressed as D  # first: it pads the body the helpers below cut from
import cloth as C
import kit_wear as W
from kitlib import *
from kitlib import _bf, _tights
from piece import Piece

PARTS = {}
HOOD = D.BONES.index("hood")


def part(fn):
    PARTS[fn.__name__] = fn
    return fn


def recolour(p, start, table):
    """The army's helpers name a colour slot. Here every cloth has its own colour."""
    for c in p.chunks[start:]:
        c.slot = table.get(c.slot, c.slot)


def copy_weights(c, base, k=4):
    """Straps, bands and buttons move exactly like the cloth they sit on."""
    kd = C.KDTree(len(base.v))
    for i, q in enumerate(base.v):
        kd.insert(q, i)
    kd.balance(); n = max(c.w.shape[1] if c.w is not None else 0, base.w.shape[1]); w = np.zeros((len(c.v), n))
    for i, q in enumerate(c.v):
        for _, j, d in kd.find_n(q, k):
            w[i, :base.w.shape[1]] += base.w[j] / (d + 0.003)
    c.w = w / w.sum(1, keepdims=True); return c


def one_weight(c, base):
    """A buckle does not bend."""
    at = c.v.mean(0); j = np.argmin(((base.v - at) ** 2).sum(1)); c.w = np.repeat(base.w[j][None], len(c.v), 0); return c


def split(ch, top=0.90, low=0.76):
    """Below the slits a coat is two halves and each goes with its own leg. Without this the front is a trampoline between the knees."""
    # Which half a point belongs to is told by its faces: cloth that has fallen over the middle line still hangs from its own side.
    turn = np.zeros(len(ch.v))
    for q in ch.f:
        u = ch.uv[q, 0].mean() / 0.17; turn[q] += 1 if np.sin(u) > 0 else -1
    x, y = ch.v[:, 0], ch.v[:, 1]; legs = [INDEX["thighL"], INDEX["thighR"]]; both_ = ch.w[:, legs].sum(1); left = lerp(smooth(0.075, -0.075, x), (turn < 0).astype(float), smooth(top, low, y)); ch.w[:, legs[0]], ch.w[:, legs[1]] = both_ * left, both_ * (1 - left)


def surface(chunks):
    return make_bvh(np.concatenate([c.v for c in chunks]), [[i + o for i in q] for c, o in zip(chunks, np.cumsum([0] + [len(c.v) for c in chunks])[:-1]) for q in c.f])


def onto(tree, y, angle, off=0.0, axis=-0.03, far=0.6):
    """The outermost point at this height, seen from the axis of the trunk. angle 0 is in front, positive to his right."""
    a = np.radians(angle); d = np.array([np.sin(a), 0, -np.cos(a)]); o = np.array([0, y, axis]); h = tree.ray_cast(Vector(o + d * far), Vector(-d), far); return o + d * ((far - h[3]) + off) if h[0] is not None else None


# ---------------------------------------------------------------- the Lantern Brothers' coat, mission 5

VIOLET, BRASS_ = 0x35294C, 0xB98A34


def laid_back_hood(tree, mat, slot, low=0.25, puff=0.040, ring=((0, 0.100), (45, 0.128), (90, 0.168), (135, 0.168), (180, 0.128)), crest=((0, 1.500), (60, 1.532), (110, 1.548), (180, 1.552)), seg=112, seed=0):
    """A hood nobody has over his head: open round the neck, full on the shoulder blades, with a blunt point that hangs down."""
    g = np.random.default_rng(seed); th = np.linspace(-180, 180, seg, endpoint=False); a = np.radians(th); s_, c_ = np.sin(a), np.cos(a); away = np.abs(th); back = smooth(70, 170, away); ph = g.uniform(0, 6.28, 5)
    r = np.interp(away, *np.array(ring).T); top = np.interp(away, *np.array(crest).T)
    for _ in range(6):
        r, top = ((np.roll(q, 1) + 2 * q + np.roll(q, -1)) / 4 for q in (r, top))
    P = lambda rad, y: np.stack([s_ * rad, np.broadcast_to(y, a.shape), -0.03 - c_ * rad], 1)
    rows = [P(r * 0.93, top - 0.055), P(r * 0.95, top - 0.028), P(r * 0.99, top - 0.006), P(r + 0.010, top + 0.002)]; length = lerp(0.055, 0.080, smooth(20, 90, away)) + low * np.exp(-((180 - away) / 40) ** 2) * 0.72 + low * 0.18 * back; o = np.array([0, 1.30, -0.03]); prof = []
    for j in range(seg):
        path = []
        for e in np.radians(np.linspace(72, -45, 110)):
            d = np.array([s_[j] * np.cos(e), np.sin(e), -c_[j] * np.cos(e)]); h = tree.ray_cast(Vector(o + d * 0.7), Vector(-d), 0.7)
            if h[0] is not None:
                path.append((np.array(h[0]), d))
        start = rows[-1][j]; far = np.linalg.norm((start - o) * [1, 0, 1]); path = [(q, d) for q, d in path if q[1] < start[1] and np.linalg.norm((q - o) * [1, 0, 1]) > far + 0.004]
        q = np.array([start] + [x[0] for x in path]); d = np.array([unit(np.array([s_[j], 1.0, -c_[j]]))] + [x[1] for x in path]); prof.append((np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(q, axis=0), axis=1))]), q, d))
    T = np.concatenate([np.linspace(0, 1, 26)[1:], [1.0]])
    for k, t in enumerate(T):
        row = []
        for j in range(seg):
            l, q, d = prof[j]; L = t * length[j]; at = lambda m: np.array([np.interp(L, l, m[:, i]) for i in range(3)]); b = back[j]
            # Two layers lie on each other and hold air: most a hand's breadth above the point. Folds run round like ripples.
            full = (0.010 + 0.004 * np.sin(a[j] * 5 + ph[0])) * (1 - b) + b * puff * (0.55 + 0.45 * np.sin(np.pi * min(1, t * 0.9) ** 1.4)); ripple = 0.0075 * (0.25 + 0.75 * b) * (np.abs(np.sin(np.pi * L / 0.058 + 0.5 * np.sin(a[j] * 2 + ph[1]) + ph[2])) ** 0.7 - 0.55) * smooth(0.0, 0.12, t) * smooth(1.0, 0.85, t)
            shut = np.sqrt(np.clip(1 - np.clip((t - 0.86) / 0.14, 0, 1) ** 2, 0, 1)); row.append(at(q) + unit(at(d)) * ((0.004 if k == len(T) - 1 else 0.007 + (full + ripple) * shut)))
        rows.append(np.array(row))
    R = np.array(rows)
    for _ in range(2):
        q = R.copy(); q[4:-2] = (R[3:-3] + 2 * R[4:-2] + R[5:-1]) / 4; R = (np.roll(q, 1, 1) + 2 * q + np.roll(q, -1, 1)) / 4
    ch = outward(grid(R, close=True, mat=mat, slot=slot, sharp=80), (0, 1.40, -0.03)); w = nearest_weights(ch.v, only=["neck", "chest", "clavL", "clavR", "spine2"]); w = np.concatenate([w, np.zeros((len(w), len(D.BONES) - w.shape[1]))], 1)
    first, inv = welded(ch); f = [[int(inv[i]) for i in q] for q in ch.f]; w = C.even(w[first], f, 14, 0.6)[inv]; row = np.repeat(np.arange(len(R)), seg + 1); b = np.concatenate([back, back[:1]])[np.tile(np.arange(seg + 1), len(R))]; k = (0.55 * b * smooth(6, len(R) - 4, row))[:, None]; w = w * (1 - k); w[:, HOOD] += k[:, 0]; ch.w = w
    # The hem of the face opening, thrown back with the rest: it lies across the shoulders and dips behind.
    i = np.interp(away, [0, 70, 180], [4.0, 6.0, 11.0]); lo = i.astype(int); fr = (i - lo)[:, None]; idx = np.arange(seg); line = lerp(R[lo, idx], R[lo + 1, idx], fr); c0 = np.array([0, 1.40, -0.03]); line = line + unit(line - c0) * 0.002; band = tube(line, 0.0062, 7, closed=True, squash=0.8, mat=mat, slot=slot, sharp=80); copy_weights(band, ch); return [ch, band]


@part
def brother(p):
    """Heavy wool to the knee, wide sleeves, a cord round it, the hood on his back. Seen from behind in the fog he is one of them."""
    n = len(p.chunks); W.garment(p, 0.006, 0.015, (0.010, 0.004), (0.019, 0.060), "wool", "under", 0.43, grow=0.08, arm=0.55, neck=1.49, slits=(0, 180), pleats=8, folds=13, mass=0.5, stiff=7, frames=36, sleeve=0.010); skirt_ = p.chunks[-1]; W.lap(skirt_, low=(0.30, 0.52)); split(skirt_); W.swing(skirt_)
    W.sleeves(p, 0.008, 0.026, "wool", "under", to=0.955, grow=0.10, cuff=((0.945, 0.020, 0.0085),), start=0.05); recolour(p, n, {"under": VIOLET}); body = list(p.chunks)
    for c in laid_back_hood(surface([body[0]]), "wool", VIOLET, low=0.27):
        p.add(c)
    # A cord twice round the waist, knotted in front, both ends hanging down on the skirt.
    tree = surface(body[:1] + [skirt_]); ang = np.linspace(-180, 180, 60, endpoint=False)
    for y, tilt in ((1.047, 0.006), (1.028, -0.004)):
        q = np.array([onto(tree, y + tilt * np.sin(np.radians(x)), x, 0.004) for x in ang]); p.add(tube(q, 0.0082, 7, closed=True, mat="rope", slot=BRASS_, sharp=80).bind("pelvis"))
    z = onto(tree, 1.035, 0, 0.012)[2]; p.add(tube([(-0.016, 1.045, z), (0.0, 1.034, z - 0.012), (0.016, 1.026, z)], [0.012, 0.016, 0.012], 8, mat="rope", slot=BRASS_, sharp=80).bind("pelvis"))
    for x0, end in ((0.012, 0.66), (-0.014, 0.72)):
        ys = np.linspace(1.03, end, 9); q = np.array([(x0 * (1 + 1.6 * t) + 0.004 * np.sin(t * 9), y, min(onto(tree, y, np.degrees(np.arctan2(x0 * 2.0, 0.2)), 0.012)[2], z + 0.02)) for t, y in zip(np.linspace(0, 1, 9), ys)]); c = tube(q, [0.0065] * 7 + [0.0105, 0.0085], 7, mat="rope", slot=BRASS_, sharp=80); copy_weights(c, skirt_); p.add(c)
    p.sways = ["skirt"]; p.cover = (0.80, 1.50); p.sleeves = True; p.hides.append("hood")


# ---------------------------------------------------------------- the life jacket, mission 7

ORANGE, TAPE, BLACK = 0xD9601F, 0xDADFE0, 0x17181A


@part
def vest(p):
    """Three blocks of foam on each side in front, one large piece behind, two bands that shine, three straps with buckles."""
    v, f, w = cut_tights(lambda q, w: (w[:, W.ARM_W].sum(1) < 0.75) & (q[:, 1] > 0.96) & (q[:, 1] < 1.58) & (w[:, INDEX["head"]] < 0.5), 3); base = relax(v, f, 26, 0.5); base = np.where((np.linalg.norm(base - v, axis=1) < 0.04)[:, None], base, v); n = normals(base, f)
    n = unit(C.even(n, f, 10, 0.6)); x, y, z = base.T; X = np.abs(x); front = z < -0.025; wide = np.where(front, np.interp(y, [1.0, 1.2, 1.30, 1.40, 1.47], [0.150, 0.150, 0.138, 0.132, 0.135]), np.interp(y, [1.0, 1.2, 1.3, 1.4, 1.47], [0.142, 0.146, 0.140, 0.134, 0.135]))
    neck = np.where(front, np.interp(y, [1.30, 1.36, 1.44, 1.50], [-0.01, 0.030, 0.074, 0.082]), np.interp(y, [1.42, 1.455, 1.50], [-0.01, 0.055, 0.082]))
    inside = np.minimum.reduce([y - (1.005 + 0.012 * np.cos(x * 9)), wide - X, X - neck]); f, base, n, w, inside = C.trim(f, -inside, base, n, w, inside); x, y, z = base.T; X = np.abs(x); front = z < -0.025
    # Foam is cut in blocks so that one can bend in it. The one down the middle is the zip. Edges are round, the cloth over it is tight.
    cut = np.where(front, np.minimum.reduce([np.abs(y - 1.135), np.abs(y - 1.262), X - 0.004]), np.minimum(np.abs(X - 0.062) + 0.004 * smooth(1.05, 1.0, y), np.where(X < 0.062, np.abs(y - 1.19), 1))); u = np.clip(np.minimum((inside + 0.002) / 0.011, (np.maximum(cut, 0) + 0.0035) / 0.019), 0, 1); T = np.where(front, 0.052, 0.046) * (1 - 0.55 * smooth(1.40, 1.46, y)); lift = np.where(front, 0.007, 0.005) + T * np.sqrt(1 - (1 - u) ** 2) + 0.0012 * np.sin(x * 90 + y * 40) * np.sin(y * 110) * u; lift = C.even(lift, f, 2, 0.4)
    out = base + n * lift[:, None]; out = np.where((lift > 0.012)[:, None], C.even(out, f, 2, 0.4), out); foam = with_seams(out, f, w, mat="foam", slot=ORANGE, sharp=70); foam.wear = np.full(len(foam.v), 0.12); p.add(foam); tree = surface([foam])
    def ribbon(path, width, mat, slot, off=0.002):
        q = np.array([k for k in path if k is not None]); c0 = lambda P: P - np.stack([np.zeros(len(P)), P[:, 1] - 0.0, np.full(len(P), -0.03)], 1); c = W.strap(q + unit(c0(q)) * off, width, 0.003, c0, mat=mat, slot=slot); return copy_weights(c, foam)
    for lo, hi, yy in ((9, 46, 1.325), (-46, -9, 1.325), (141, 219, 1.335)):
        p.add(ribbon([onto(tree, yy, t) for t in np.linspace(lo, hi, 18)], 0.046, "plastic", TAPE))
    z_ = np.array([(0, y_, h[2]) for y_ in np.linspace(1.02, 1.315, 16) for h in [onto(tree, y_, 0.4)] if h is not None]); p.add(copy_weights(W.strap(z_, 0.011, 0.003, lambda P: np.tile([0.0, 0, -1], (len(P), 1)), mat="plastic", slot=BLACK), foam))
    for yy in (1.20, 1.075):
        q = np.array([onto(tree, yy, t, 0.0015) if onto(tree, yy, t) is not None else [np.nan] * 3 for t in np.linspace(-180, 180, 73)[:-1]]); bad = np.isnan(q[:, 0]); j = np.arange(72)
        for k in range(3):
            q[bad, k] = np.interp(j[bad], j[~bad], q[~bad, k])
        # A tight strap goes straight from block to block. It never dips into the gaps.
        r = np.hypot(q[:, 0], q[:, 2] + 0.03); a = np.radians(np.linspace(-180, 180, 73)[:-1])
        for _ in range(60):
            r = np.maximum(r, (np.roll(r, 1) + np.roll(r, -1)) / 2 * 1.0019)
        q = np.stack([np.sin(a) * r, np.full(72, yy), -0.03 - np.cos(a) * r], 1); q = np.concatenate([q, q[:1]]); c = W.strap(q, 0.028, 0.0035, lambda P: P - np.stack([np.zeros(len(P)), P[:, 1], np.full(len(P), -0.03)], 1), mat="webbing", slot=BLACK); copy_weights(c, foam); p.add(c); zf = q[36][2]
        for s, size in ((-1, (0.030, 0.036, 0.013)), (1, (0.026, 0.030, 0.011))):
            b = box(size, 0.004, mat="plastic", slot=BLACK, sharp=40).move(offset=(s * 0.0145, yy, zf - 0.008)); p.add(one_weight(b, c))
        t = W.strap(np.array([(0.028, yy, zf - 0.007), (0.045, yy - 0.012, zf - 0.010), (0.052, yy - 0.05, zf - 0.006), (0.050, yy - 0.095, zf - 0.005)]), 0.024, 0.003, lambda P: np.tile([0.0, 0, -1], (len(P), 1)), mat="webbing", slot=BLACK); p.add(one_weight(t, c))
    # A loop to pull somebody out of the river by.
    q = [onto(tree, 1.415, t, o) for t, o in ((168, 0.002), (172, 0.014), (180, 0.019), (188, 0.014), (192, 0.002))]; p.add(ribbon(q, 0.022, "webbing", BLACK, 0.001)); p.cover = (1.03, 1.44)
