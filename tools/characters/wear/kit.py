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


# ---------------------------------------------------------------- the wardrobe, mission 8
# Four costumes, told apart from behind at 20 m by shape first and colour second: a red mantle with white at both ends and a crown,
# a red stripe across with gold on the shoulders, a bush, and a plain jacket with one light band.

# Crown, sash and tree hang on the rack first (stageCrown, stageSash, treeCostume in src/client/stage/things/theatre.ts). Their forms and
# colours are taken from there, so that one puts on what one has seen.
RED, ERMINE, GOLD, SCARLET, CAP = 0x8E1822, 0xE9E2D2, 0xB98C35, 0x7A1D26, 0x4A1016
PETROL, CREAM, TWIG = 0x2C5666, 0xD8CDB4, 0x54402C
BARK = (0x4A3524, 0x5F4732, 0x352618)
LEAVES = (0x46562A, 0x5D6B32, 0x38482A, 0x7A7436, 0x8A6A34)


def dye(ch, pick, slot, mat=None):
    """Part of a cloth in another colour, as a piece of its own: pick(middle of a face, its uv) says which faces."""
    q = np.array([ch.v[f].mean(0) for f in ch.f]); u = np.array([ch.uv[f].mean(0) for f in ch.f]); k = pick(q, u); out = []
    for keep, s, m in ((~k, ch.slot, ch.mat), (k, slot, mat or ch.mat)):
        f = [x for x, y in zip(ch.f, keep) if y]
        if not f:
            continue
        use = np.unique([i for x in f for i in x]); at = np.full(len(ch.v), -1); at[use] = np.arange(len(use)); out.append(Chunk(ch.v[use], [[int(at[i]) for i in x] for x in f], ch.uv[use], m, s, ch.arms, ch.w[use], ch.sharp, ch.wear[use]))
    return out


def trunk_cut():
    """The trunk with its clothes on, smooth: what a sash lies on."""
    v, f, w = cut_tights(lambda q, w: (w[:, W.ARM_W].sum(1) < 0.8) & (q[:, 1] > 0.90) & (q[:, 1] < 1.58) & (w[:, INDEX["head"]] < 0.5), 2); base = relax(v, f, 14, 0.5); base = np.where((np.linalg.norm(base - v, axis=1) < 0.03)[:, None], base, v)
    return Chunk(base, f, np.zeros((len(v), 2)), "silk", SCARLET, "none", w, 80)


def sash(under, o, up, width, off, pleats=3, seg=120, cols=13, **k):
    """A broad ribbon once round the body, in the plane through `o`, the front and `up`. It is pulled tight and lies in long folds."""
    tree = surface([under]); o = np.array(o, float); e1 = np.array([0, 0, -1.0]); e2 = unit(np.array(up, float)); across = np.cross(e1, e2); a = np.radians(np.linspace(-180, 180, seg, endpoint=False)); u = np.linspace(-0.5, 0.5, cols); R = np.zeros((cols, seg))
    for i in range(cols):
        for j in range(seg):
            d = np.cos(a[j]) * e1 + np.sin(a[j]) * e2; h = tree.ray_cast(Vector(o + across * u[i] * width + d * 0.6), Vector(-d), 0.6); R[i, j] = 0.6 - h[3] if h[0] is not None else np.nan
        bad = np.isnan(R[i]); R[i, bad] = np.interp(np.flatnonzero(bad), np.flatnonzero(~bad), R[i, ~bad], period=seg)
    for _ in range(50):
        R = np.maximum(R, (np.roll(R, 1, 1) + np.roll(R, -1, 1)) / 2 * (1 / np.cos(2 * np.pi / seg)) * 0.9995)
    R = R + off + 0.0045 * (np.abs(np.sin(np.pi * pleats * (u[:, None] + 0.5) + 0.7 * np.sin(a * 2))) - 0.3); P = o + (across * width)[None, None] * u[:, None, None] + R[..., None] * (np.cos(a)[:, None] * e1 + np.sin(a)[:, None] * e2)[None]
    c = outward(grid(P, close=True, sharp=80, **k), o); return copy_weights(c, under)


def fringe(line, out, length, base, slot=GOLD, waves=None):
    """Gold threads along a line, as one pleated strip with a cord on top."""
    line = np.asarray(line, float); n = len(line); t = np.arange(n) % 2 - 0.5; out = np.broadcast_to(out, line.shape); rows = [line + out * 0.003, line + out * (0.004 + 0.005 * t[:, None]) - [0, length * 0.5, 0], line + out * (0.005 + 0.009 * t[:, None]) - [0, length, 0]]
    c = grid(np.array(rows), mat="rope", slot=slot, sharp=30); cord = tube(line + out * 0.004, 0.0055, 6, mat="rope", slot=slot, sharp=80); return [copy_weights(c, base), copy_weights(cord, base)]


@part
def king(p):
    """A curtain, a fur collar and the crown from the rack: card, bronze powder, glass stones, and fur from the same coat."""
    chunks, corners, _ = W.cape(length=1.06, wide=(142, 84), throw=0.44, flare=0.40, folds=5.6, wave=0.10, mass=1.2, stiff=8, bend_=7, seed=4, lift=(0.060, 0.120), thickness=0.010, mat="velvet", slot=RED, collar_=0.20, roll=0.018); body, col = chunks[0], chunks[-1]
    # The army's cloaks give their hem to the coat below. Here there is none: it stays with the mantle, which knows where the ground is.
    for c in chunks:
        for b in ("skirtF", "skirtB", "skirtL", "skirtR"):
            c.w[:, INDEX["cloak3"]] += c.w[:, INDEX[b]]; c.w[:, INDEX[b]] = 0
    # And there is no coat below that holds it at the hip: from the ribs down more than half of what hung on the back goes to the swinging bones.
    for c in chunks:
        y = c.v[:, 1]; held = [INDEX[b] for b in ("pelvis", "spine1", "spine2", "chest")]; took = c.w[:, held] * (0.6 * smooth(1.30, 1.00, y))[:, None]; c.w[:, held] -= took; took = took.sum(1); low1, low2 = smooth(1.12, 0.90, y), smooth(0.85, 0.60, y)
        for b, k in (("cloak1", 1 - low1), ("cloak2", low1 * (1 - low2)), ("cloak3", low1 * low2)):
            c.w[:, INDEX[b]] += took * k
    # It clears the clothes of whoever wears it, and in front the collar lies low: he looks down his sights over it.
    solid = [(np.asarray(D.K.REF), np.array(tris_of(body_faces())))]
    for c in chunks:
        c.v = c.v - np.array([0, 1, 0]) * (0.022 * smooth(-0.04, -0.11, c.v[:, 2]) * smooth(1.42, 1.47, c.v[:, 1]))[:, None]; first, inv = welded(c); f = [[int(inv[i]) for i in q] for q in c.f]; high = c.v[first][:, 1] > 1.22; moved = C.clear(c.v[first], np.array(tris_of(f)), solid, 0.012 if c is body else 0.020); d = C.even((moved - c.v[first]) * high[:, None], f, 4, 0.5); c.v = c.v + d[inv]
        # Behind the upper arms it stands off a little more: at the wheel the arms come forward and the folds of a sleeve would look out.
        if c is body:
            x, y = np.abs(c.v[:, 0]), c.v[:, 1]; c.v = c.v + np.stack([np.sign(c.v[:, 0]) * 0.5, 0 * y, 0 * y + 0.85], 1) * (0.014 * smooth(0.13, 0.20, x) * smooth(1.02, 1.14, y) * smooth(1.42, 1.32, y) * smooth(-0.06, 0.0, c.v[:, 2]))[:, None]
    # A hand's breadth of white along the hem and a cord of gold above it.
    low = body.uv[:, 1].max(); p.add(dye(body, lambda q, u: u[:, 1] > low - 0.105, ERMINE, "fur")); col.mat, col.slot = "fur", ERMINE; nc = weld_normals(col); col.v = col.v + nc * (0.008 * smooth(-0.13, -0.05, col.v[:, 2]) + 0.004 * np.sin(col.v[:, 0] * 55 + col.v[:, 1] * 40) * np.sin(col.v[:, 2] * 60 - col.v[:, 1] * 35))[:, None]
    # Beside the jaw it lies flat: whoever takes aim lays his cheek there.
    y = col.v[:, 1]; k = smooth(0.05, -0.01, col.v[:, 2]); col.v[:, 1] = y - k * 0.65 * np.maximum(y - 1.54, 0); p.add(col)
    # Ermine tails: black tufts, painted cat to be honest.
    g = np.random.default_rng(2); n = weld_normals(body); white = np.flatnonzero((body.uv[:, 1] > low - 0.085) & (body.uv[:, 1] < low - 0.03) & ((n * unit(body.v - [0, 0, -0.03] - np.array([0, 1, 0]) * body.v[:, 1:2])).sum(1) > 0.3)); far = np.flatnonzero((nc * unit(col.v - [0, 1.36, -0.03])).sum(1) > 0.5); spots = []
    for c, nn, pool, gap in ((body, n, white, 0.085), (col, nc, far, 0.062)):
        for i in g.permutation(pool):
            q = c.v[i]
            if all(np.linalg.norm(q - s) > gap for s in spots):
                spots.append(q); t = tube([q + nn[i] * 0.002, q + nn[i] * 0.007 - [0, 0.012, 0], q + nn[i] * 0.004 - [0, 0.034, 0]], [0.0035, 0.0065, 0.0012], 5, mat="fur", slot=0x1B1918, sharp=80); t.w = np.repeat(c.w[i][None], len(t.v), 0); p.add(t)
    a, b = [np.array([np.sign(c[0]) * max(abs(c[0]), 0.075), c[1] - 0.025, c[2] - 0.034]) for c in corners]; d = unit(np.array([0, 0.4, -1]))
    for q in (a, b):
        p.add(revolve([(0.026, 0), (0.026, 0.004), (0.020, 0.0075), (0.012, 0.010), (0.0005, 0.013)], 16, mat="brass", slot=GOLD).move(rot=frame(d)).move(q).bind("chest"))
    mid = lerp(a, b, 0.5) - [0, 0.036, 0.020]
    for o in (0, 0.014):
        p.add(tube([a + d * 0.008, lerp(a, mid, 0.5) - [0, 0.008 + o, 0.006], mid - [0, o * 1.4, 0], lerp(mid, b, 0.5) - [0, 0.008 + o, 0.006], b + d * 0.008], 0.0055, 6, mat="rope", slot=GOLD).bind("chest"))
    # The crown: eight points with a ball on each, a stone below each, wadding in fur round the rim and a dark red cap inside.
    y0, rx, rz, z0 = 1.733, 0.101, 0.113, -0.046; seg = 64; t = np.linspace(0, 2 * np.pi, seg, endpoint=False); saw = np.abs(((t * 8 / (2 * np.pi)) % 1) - 0.5) * 2; ring = lambda k, y, grow=0.0: np.stack([np.sin(t) * (rx * k + grow), np.broadcast_to(y, t.shape), z0 - np.cos(t) * (rz * k + grow)], 1); head_ = lambda *c: [p.add(q.bind("head")) for q in c]
    top = y0 + 0.066 + 0.078 * saw ** 1.3; rows = [ring(1.0 + 0.19 * u ** 1.5 * (0.6 + 0.4 * saw), lerp(y0, top, u), 0.004) for u in np.linspace(0, 1, 5)]; head_(thick(outward(grid(np.array(rows), close=True, mat="brass", slot=GOLD, sharp=50), (0, 1.77, z0)), 0.004), tube(ring(1.05, y0 + 0.068, 0.006), 0.0034, 5, closed=True, mat="brass", slot=GOLD, sharp=80))
    fur = tube(ring(1.0, y0 + 0.004, 0.006), 0.0165 + 0.0025 * np.sin(np.arange(seg) * 2.3), 7, closed=True, mat="fur", slot=ERMINE, sharp=80); head_(fur, *[tube([q, q - [0, 0.012, 0] + n * 0.003, q - [0, 0.022, 0]], [0.004, 0.0065, 0.0012], 5, mat="fur", slot=0x1B1918, sharp=80) for a in (np.arange(9) + 0.5) / 9 * 2 * np.pi for n in [np.array([np.sin(a), 0, -np.cos(a)])] for q in [np.array([np.sin(a) * (rx + 0.0225), y0 + 0.013, z0 - np.cos(a) * (rz + 0.0225)])]])
    head_(outward(grid(np.array([ring(np.cos(u * 1.5) * 0.98, y0 + 0.020 + 0.066 * np.sin(u * 1.5)) for u in np.linspace(0, 1, 5)]), close=True, mat="velvet", slot=CAP, sharp=80), (0, 1.7, z0)))
    for k in range(8):
        a = k / 8 * 2 * np.pi; i = int(round(a / (2 * np.pi) * seg)) % seg; n = np.array([np.sin(a), 0, -np.cos(a)]); ball = lambda r, slot, mat: revolve([(0.0005, -r), (r * 0.7, -r * 0.7), (r, 0), (r * 0.7, r * 0.7), (0.0005, r)], 8, mat=mat, slot=slot)
        head_(ball(0.0085, GOLD, "brass").move(rows[-1][i] + [0, 0.004, 0]), ball(0.0125, (0x7A141C, 0x173F5C, 0x7A141C, 0x1C4A34)[k % 4], "plastic").move(rows[2][i] * [1, 0, 1] + n * 0.004 + [0, y0 + 0.042, 0]))
    p.head = {"y": y0, "rx": rx, "rz": rz, "z": z0}; p.sways = ["cloak"]; p.cover = (1.30, 1.60); p.margin = 0; p.hides.append("hood")


@part
def sergeant(p):
    """The silk from the rack, right shoulder to left hip, with a second one round the waist and gold on both shoulders. He looks as if he gives orders."""
    under = trunk_cut(); first = sash(under, (-0.012, 1.286, -0.03), (0.29, 0.47, 0), 0.125, 0.014, mat="silk", slot=SCARLET)
    # Below it ends in the other one. Further down it would lie on the skirts of his jacket, which swing.
    first.v[:, 1] = np.maximum(first.v[:, 1], 1.035 + 0.12 * (first.v[:, 1] - 1.035)); v = np.repeat(np.linspace(0, 1, 13), len(first.v) // 13); mid = [v[f].mean() for f in first.f]; mid = np.array(mid); hemmed = [C.hem(c, 0.004, 0.02, 0.001, 0.008) for c in dye(first, lambda q, u: (mid < 0.125) | (mid > 0.875), GOLD)]; p.add(hemmed)
    # A cord along both gold edges, so that they do not fray before the premiere.
    rows = first.v.reshape(13, -1, 3)
    for r in (rows[0], rows[-1]):
        p.add(copy_weights(tube(r[:-1], 0.0048, 5, closed=True, mat="rope", slot=GOLD, sharp=80), first))
    both_ = Chunk(np.concatenate([under.v, first.v]), under.f + [[i + len(under.v) for i in q] for q in first.f], np.zeros((len(under.v) + len(first.v), 2)), "silk", SCARLET, "none", np.concatenate([under.w, first.w]), 80); second = sash(both_, (0, 1.045, -0.03), (1, 0.05, 0), 0.125, 0.012, pleats=4, mat="silk", slot=SCARLET); p.add(C.hem(second, 0.004, 0.02, 0.001, 0.008))
    # Knotted on the left behind the hip: from the back the two ends are the first thing one sees.
    tree = surface([second]); knot = onto(tree, 1.035, -128, 0.012); away = unit((knot - [0, 1.035, -0.03]) * [1, 0, 1]); side = np.cross([0, 1, 0], away); w0 = np.zeros((1, len(NAMES))); w0[0, INDEX["pelvis"]] = 1
    p.add(tube([knot + side * 0.028, knot + away * 0.014, knot - side * 0.028], [0.020, 0.030, 0.020], 10, mat="silk", slot=SCARLET, sharp=80).bind("pelvis"))
    for s, length in ((1, 0.40), (-1, 0.33)):
        u = np.linspace(0, 1, 16); x = np.linspace(-0.5, 0.5, 9); wide = lerp(0.045, 0.105, smooth(0, 0.35, u)); G = np.array([[knot + side * (s * (0.012 + 0.052 * u[i]) + x[j] * wide[i]) + away * (0.012 + 0.012 * np.sin(u[i] * 4 + s) + 0.007 * np.sin(x[j] * 14 + u[i] * 3) + 0.045 * u[i]) - np.array([0, u[i] * length, 0]) for j in range(9)] for i in range(16)])
        c = outward(grid(G, mat="silk", slot=SCARLET, sharp=80), knot - away * 0.4 - [0, 0.2, 0]); k = np.repeat(smooth(0.0, 0.55, u), 9)[:, None]; w = np.zeros((len(c.v), len(NAMES))); w[:, INDEX["pelvis"]] = 1 - k[:, 0]; w[:, INDEX["skirtL"]] = 0.45 * k[:, 0]; w[:, INDEX["skirtB"]] = 0.55 * k[:, 0]; c.w = w; p.add(C.hem(c, 0.004, 0.02, 0.001, 0.008)); fine = np.stack([np.interp(np.linspace(0, 8, 31), np.arange(9), G[-1][:, i]) for i in range(3)], 1); p.add(fringe(fine, away, 0.055, c))
    # On the right breast a rosette, and a medal that is a tap washer.
    o = onto(surface([first]), 1.375, 27, 0.006); n = unit((o - [0, 1.375, -0.03]) * [1, 0, 1]); a = np.linspace(0, 2 * np.pi, 40, endpoint=False); R = frame(n); w1 = copy_weights(Chunk(np.array([o]), [], np.zeros((1, 2)), "silk", CREAM, "none", None, 80), first).w
    for c in (grid(np.array([np.stack([np.cos(a) * r, h + 0.004 * np.cos(a * 10) * r / 0.036, np.sin(a) * r], 1) for r, h in ((0.004, 0.006), (0.020, 0.008), (0.038, 0.006))]), close=True, mat="silk", slot=CREAM, sharp=80), revolve([(0.018, 0.006), (0.018, 0.012), (0.007, 0.0155), (0.0005, 0.0155)], 12, mat="brass", slot=GOLD)):
        c = c.move(rot=R).move(o); c.w = np.repeat(w1, len(c.v), 0); p.add(c)
    # Gold on the shoulders: a board to the neck, a crescent, and threads as long as a finger.
    v, f, w = cut_tights(lambda q, w: (q[:, 1] > 1.25) & (q[:, 1] < 1.58) & (np.abs(q[:, 0]) < 0.36) & (w[:, INDEX["head"]] < 0.5), 1); arms_ = Chunk(relax(v, f, 8, 0.5), f, np.zeros((len(v), 2)), "silk", GOLD, "none", w, 80); tree = surface([arms_])
    for s in (-1, 1):
        def drop(x, z):
            h = tree.ray_cast(Vector((x, 1.9, z)), Vector((0, -1, 0)), 1.0); return np.array(h[0]) if h[0] is not None else None
        a, c = np.radians(np.linspace(0, 360, 40, endpoint=False)), np.array([s * 0.182, 0, -0.028]); rim = [c + [np.cos(q) * 0.050, 0, np.sin(q) * 0.062] for q in a]; mid = drop(c[0], c[2]); ys = np.array([(drop(q[0], q[2]) if drop(q[0], q[2]) is not None else mid)[1] for q in rim]); flat_ = np.maximum(ys, mid[1] - 0.030) * 0.5 + (mid[1] - 0.010) * 0.5; rim = np.array([[q[0], y + 0.013, q[2]] for q, y in zip(rim, flat_)]); top = mid + [0, 0.020, 0]
        rows = [lerp(top, rim, k) + [0, 0.006 * (1 - k), 0] for k in (0.02, 0.35, 0.7, 1.0)] + [rim - [0, 0.012, 0]]; pad = outward(grid(np.array(rows), close=True, mat="rope", slot=GOLD, sharp=60), mid - [0, 0.05, 0]); p.add(one_weight(pad, arms_)); base = Chunk(np.array([mid]), [], np.zeros((1, 2)), "rope", GOLD, "none", pad.w[:1], 80)
        p.add(tube(rim, 0.0075, 7, closed=True, mat="rope", slot=GOLD, sharp=80)); p.chunks[-1].w = np.repeat(pad.w[:1], len(p.chunks[-1].v), 0)
        open_ = np.array([q for q in np.radians(np.linspace(-125, 125, 53))]); line = np.array([[c[0] + s * np.cos(q) * 0.052, np.interp(np.degrees(np.arctan2(np.sin(q), s * np.cos(q))) % 360, np.append(np.degrees(a), 360), np.append(rim[:, 1], rim[0, 1])) - 0.004, c[2] + np.sin(q) * 0.064] for q in open_]); outs = unit(line * [1, 0, 1] - c); p.add(fringe(line, outs, 0.058, pad))
        board = np.array([q + [0, 0.012, 0] for x in np.linspace(0.085, 0.150, 7) for q in [drop(s * x, -0.030)] if q is not None]); p.add(copy_weights(W.strap(board, 0.044, 0.006, lambda P: np.tile([0.0, 1, 0], (len(P), 1)), mat="rope", slot=GOLD), arms_))
    p.sways = ["skirt"]; p.cover = (0.95, 1.56); p.margin = 0; p.hides.append("hood")


@part
def coats(p):
    """Their own winter jackets, back from the cloakroom: quilted, to the hip, one light band across the back and the sleeves."""
    W.garment(p, 0.014, 0.020, (0.014, 0.012), (0.022, 0.030), "nylon", "cloth", 0.79, grow=0.03, stiff=14, pleats=6, folds=7, mass=0.4, frames=20, sleeve=0.012); skirt_ = p.chunks[-1]
    # In the middle, before and behind, the hem hangs from the hips. If it went with the legs, legs apart would tear it.
    legs = [INDEX["thighL"], INDEX["thighR"]]; k = 0.75 * smooth(0.13, 0.03, np.abs(skirt_.v[:, 0])) * smooth(1.0, 0.90, skirt_.v[:, 1]); give = skirt_.w[:, legs] * k[:, None]; skirt_.w[:, legs] -= give; front = skirt_.v[:, 2] < -0.02; skirt_.w[:, INDEX["skirtF"]] += give.sum(1) * front; skirt_.w[:, INDEX["skirtB"]] += give.sum(1) * ~front
    W.sleeves(p, 0.012, 0.020, "nylon", "cloth", to=0.965, grow=0.04, start=0.05); body = list(p.chunks)
    # Down between seams: round between, drawn in at each. On the sleeves the seams run round the arm.
    for c in body:
        n = weld_normals(c); s = c.v[:, 1].copy(); aw = c.w[:, W.ARM_W].sum(1)
        for S in "LR":
            a, b, h = J["upperarm" + S], J["forearm" + S], J["hand" + S]; mine = (c.v[:, 0] < 0) == (S == "L"); up_ = (c.v - a) @ unit(b - a); lo_ = np.linalg.norm(b - a) + (c.v - b) @ unit(h - b); k = smooth(0.35, 0.65, aw) * mine; along = np.where((c.v - b) @ unit(h - b) > 0, lo_, up_); s = lerp(s, 1.42 - along, k)
        c.v = c.v + n * (0.013 * np.abs(np.sin(np.pi * s / 0.072)) ** 0.55 - 0.004)[:, None]; c.s_ = s
    recoloured = []
    for c in body:
        c.slot = PETROL; s = c.s_; mid = np.array([s[f].mean() for f in c.f]); recoloured += dye(c, lambda q, u: (mid > 1.224) & (mid < 1.296), CREAM)
    p.chunks = [c for c in p.chunks if not any(c is b for b in body)]; p.add(recoloured); tree = surface(body[:1] + [skirt_]); trunk_ = body[0]
    # Collar, knitted cuffs and hem, a zip.
    p.add(W.collar(Holder([trunk_]), 0.010, 0.036, mat="nylon", slot=PETROL)); ys = np.linspace(0.90, 1.44, 22); z_ = np.array([(0, h[1], h[2]) for y in ys for h in [onto(tree, y, 0.4, 0.003)] if h is not None]); p.add(copy_weights(W.strap(z_, 0.014, 0.004, lambda P: np.tile([0.0, 0, -1], (len(P), 1)), mat="plastic", slot=0x1B1C1E), trunk_))
    for S in "LR":
        q = over_body(limb("forearm" + S, "hand" + S), [0.945, 0.965, 0.985], np.linspace(0, 360, 28, endpoint=False), ["forearm" + S, "hand" + S], 0.013, 1); c = outward(grid(np.array(q), close=True, mat="rib", slot=0x1F3A45, sharp=80), np.array(q).reshape(-1, 3).mean(0)); c.w = nearest_weights(c.v, only=["forearm" + S, "hand" + S]); p.add(c)
    p.sways = ["skirt"]; p.cover = (0.80, 1.49); p.sleeves = True; p.hides.append("hood")


class Holder:
    def __init__(self, chunks):
        self.chunks = chunks


def leaf(at, down, out, size, w, turn):
    """Cut from painted canvas, folded once along the middle."""
    side = unit(np.cross(down, out)); d = down * np.cos(turn) + side * np.sin(turn); side = unit(np.cross(d, out)); q = [at, at + d * size * 0.42 + out * size * 0.10, at + d * size + out * size * 0.02, at + d * size * 0.40 + side * size * 0.24 + out * size * 0.19, at + d * size * 0.40 - side * size * 0.24 + out * size * 0.19]
    return q, [[0, 1, 3], [1, 2, 3], [0, 4, 1], [1, 4, 2]], np.repeat(w[None], 5, 0)


@part
def tree(p):
    """A smock of canvas bark, leaves on the shoulders and a hat of twigs with a bird. He says he is a tree, and from the stalls he is one."""
    W.garment(p, 0.014, 0.024, (0.026, 0.022), (0.045, 0.070), "canvas", "cloth", 0.74, grow=0.05, arm=0.60, slits=(0, 180), pleats=5, folds=7, mass=0.6, stiff=16, frames=24, sleeve=0.014); skirt_ = p.chunks[-1]; W.lap(skirt_, low=(0.55, 0.72)); split(skirt_, 0.90, 0.78); body = list(p.chunks); p.chunks = []
    for c in body:  # painted bark: three browns in upright strokes that wander
        c.slot = BARK[0]; q = np.array([c.v[f].mean(0) for f in c.f]); a = np.arctan2(q[:, 0], -(q[:, 2] + 0.03)) * 0.17; k = np.abs(np.round(a * 38 + np.sin(q[:, 1] * 9) * 1.4)).astype(int) % 3
        for n in range(3):
            if (k == n).any():
                p.add(dye(c, lambda q_, u, n=n: k == n, BARK[n])[-1])
    tree_ = surface(body); hole = onto(tree_, 1.10, 24, 0.002); p.add(copy_weights(slab([(np.cos(a) * 0.040, np.sin(a) * 0.060) for a in np.linspace(0, 2 * np.pi, 18, endpoint=False)], 0.004, 0.001, mat="canvas", slot=0x17110C).move(rot=rot((0, 1, 0), -24)).move(hole), body[0]))
    g = np.random.default_rng(5); kinds = [([], [], []) for _ in LEAVES]
    def put(at, down, out, size, w, spread=0.38):
        v, f, ww = kinds[g.choice(len(LEAVES), p=(0.28, 0.27, 0.2, 0.15, 0.10))]; q, t, x = leaf(at, down, out, size, w, g.normal(0, spread)); f += [[i + len(v) for i in k] for k in t]; v += q; ww += list(x)
    # Leaves lie on the shoulders like shingles, thin out over the chest and the back, and a few have slipped lower.
    c = body[0]; n = weld_normals(c); t = tris_of(c.f); area = np.linalg.norm(np.cross(c.v[t[:, 1]] - c.v[t[:, 0]], c.v[t[:, 2]] - c.v[t[:, 0]]), axis=1); some = []
    for i in t[g.choice(len(t), 9000, p=area / area.sum()), 0]:
        q = c.v[i]
        if q[1] > 1.485 or g.uniform() > lerp(0.004, 1.0, smooth(1.20, 1.40, q[1])) or any(np.linalg.norm(q - s) < 0.036 for s in some):
            continue
        some.append(q); out = unit(n[i] + [0, 0.05, 0]); down = np.array([0, -1.0, 0]); down = down - out * (down @ out); down = unit(down) if np.linalg.norm(down) > 0.3 else unit(np.array([np.sign(q[0]), -0.4, 0])); put(q + out * 0.004, unit(down + out * g.uniform(0.12, 0.42)), out, g.uniform(0.09, 0.14), c.w[i])
    # The hat: a padded band, nine twigs, eight leaves on each. In front they stand up and leave the face alone.
    y0, rx, rz, z0 = 1.733, 0.101, 0.113, -0.046; wh = np.zeros(len(NAMES)); wh[INDEX["head"]] = 1; ring = lambda a, y, k=1.0: np.array([np.sin(a) * rx * k, y, z0 - np.cos(a) * rz * k]); p.add(tube([ring(a, y0 + 0.004, 1.06) for a in np.linspace(0, 2 * np.pi, 28, endpoint=False)], 0.013, 6, closed=True, mat="canvas", slot=0x6B5A3A, sharp=80).bind("head"))
    for i in range(9):
        a = (i + 0.5) / 9 * 2 * np.pi + g.normal(0, 0.05); front = np.cos(a) > 0.55; a0 = ring(a, y0 + 0.008, 1.08); far = g.uniform(0.16, 0.25) * (0.35 if front else 1.0); b = a0 + [np.sin(a) * far, g.uniform(0.13, 0.25) + (0.06 if front else 0), -np.cos(a) * far]; m = np.array([lerp(a0[0], b[0], 0.4), lerp(a0[1], b[1], 0.62), lerp(a0[2], b[2], 0.4)]); path = np.array([a0, lerp(a0, m, 0.5), m, lerp(m, b, 0.5), b]); p.add(tube(path, [0.009, 0.008, 0.007, 0.005, 0.003], 6, mat="bark", slot=TWIG, sharp=80).bind("head"))
        for k in np.linspace(0.30, 1.0, 9):
            q = np.array([np.interp(k * 4, range(5), path[:, j]) for j in range(3)]); d = unit(g.normal(0, 1, 3) * [1, 0.5, 1] + np.array([np.sin(a), 0.25 if front else -0.1, -np.cos(a)]) * 0.9); d[1] = max(d[1], 0.05) if front else d[1]; put(q, unit(d), unit(np.cross(d, g.normal(0, 1, 3))), g.uniform(0.08, 0.125), wh, 0.2)
    # The bird came with the hat.
    o = np.array([-0.105, y0 + 0.055, z0 - 0.080]); egg = lambda r, slot: revolve([(0.0005, -1), (0.7, -0.7), (1, 0), (0.7, 0.7), (0.0005, 1)], 9, mat="wool", slot=slot).move(rot=np.diag(r)); p.add([q.move(o).bind("head") for q in (egg((0.024, 0.026, 0.040), 0x5A5348), egg((0.018, 0.019, 0.028), 0x9A4A28).move((0, -0.006, -0.015)), egg((0.018, 0.018, 0.018), 0x5A5348).move((0, 0.036, -0.026)), tube([(0, 0.036, -0.042), (0, 0.033, -0.058)], [0.005, 0.001], 5, mat="plastic", slot=0xB08A3C))])
    for (v, f, w), slot in zip(kinds, LEAVES):
        p.add(Chunk(np.array(v), f, np.array([[q[0], q[1]] for q in v]), "leaf", slot, "none", np.array(w), 40))
    p.head = {"y": y0, "rx": rx, "rz": rz, "z": z0}; p.sways = ["skirt"]; p.cover = (0.76, 1.50); p.hides.append("hood")
