"""The Archivist: a library at night. He is blind and hears everything.

What was taken from what (nothing copied; forms and habits, no single piece):
- A monk's habit: a wide gown of undyed wool, a scapular over it, a knotted cord, felt on the feet for the night office. The hood lies
  down on his shoulders and his ears are free: a man who hears everything does not cover them.
- Girdle books of the 15th century: the leather of the binding runs on into a long tail with a knot that is pushed under the belt, so
  that the book hangs head down and is right when it is lifted. And books on chains, as libraries of the time kept them.
- Name of the Rose is the film for him, more than the two in the brief: poor cloth, and a face one remembers.
- His own: whatever could make a noise is wrapped. The links of the chain are bound with rag, every key has a sleeve of felt. Only one
  thing rings, at every step he takes: a small bell on the end of his cord. The one who hears it knows where he is, and he knows
  who has stopped walking.
"""
import cloth as C
import kit_wear as W
from kitlib import *
from king import near
from kit_wear import lap

PARTS = {}
WOOL = dict(mat="wool", slot="under", sharp=80)
FELT = dict(mat="wool", slot="rope", sharp=80)
RAG = dict(mat="linen", slot="white", sharp=80)
ROPE = dict(mat="rope", slot="rope")
HIDE = dict(mat="leather", slot="leather", sharp=40)
BRASS, IRON, LEATHER = W.BRASS, W.IRON, W.LEATHER


def part(fn):
    PARTS[fn.__name__] = fn
    return fn


@part
def helmet_archivist(p):
    """A band of old linen over the eyes, twice round, knotted behind. The ends hang down his nape."""
    SK = W.SKULL; a = np.linspace(0, 2 * np.pi, 72, endpoint=False); c, s = np.cos(a), np.sin(a); g = np.random.default_rng(4)
    def hoop(y, k, dy):  # over the eyes in front, over the ears at the side
        side = np.abs(s) ** 2; return np.stack([s * (0.0795 + k), y + dy * side + 0.004 * np.clip(-c, 0, 1), SK[2] - np.where(c > 0, c * (0.1185 + k), c * (0.104 + k))], 1)
    for n, (y, dy, k, wide) in enumerate(((1.647, 0.032, 0.0, 0.052), (1.654, 0.026, 0.0035, 0.044))):
        rows = [hoop(y + wide * t, k + 0.0022 * np.sin(np.pi * (t + 0.5)) + 0.0016 * np.sin(t * 19 + 1.3 * np.sin(a * 3 + n)), dy) for t in np.linspace(0.5, -0.5, 9)]; r = np.array(rows); brow = np.clip(c, 0, 1) ** 6; r[..., 2] += 0.007 * brow * np.linspace(0.2, 1, 9)[:, None] * (np.abs(s) * 3 < 1); p.add(C.hem(outward(grid(r, close=True, **RAG), SK), 0.003, 0.012, 0.0006, 0.004).bind("head"))
    o = np.array([0.012, 1.655, SK[2] + 0.118]); p.add(tube([o + [-0.022, 0.004, -0.004], o + [0, 0, 0.007], o + [0.022, -0.006, -0.003]], [0.011, 0.0165, 0.011], 8, **RAG).bind("head"))
    for x, l, seed in ((-0.022, 0.25, 1), (0.026, 0.19, 5)):
        t = np.linspace(0, 1, 13); u = np.linspace(-1, 1, 5); rows = [o + np.array([[x * (0.4 + tt) + w * 0.017 * (0.5 + 0.5 * min(1, tt * 4)), -0.006 - l * tt - 0.012 * abs(np.sin(w * 4 + seed)) * (tt > 0.95), 0.008 + 0.022 * np.sin(tt * 2.2) + 0.006 * np.sin(tt * 7 + w * 2 + seed)] for w in u]) for tt in t]; q = thick(grid(rows, **RAG), 0.002); k = smooth(1.62, 1.45, q.v[:, 1])[:, None]; q.w = rigid(len(q.v), "head") * (1 - k * 0.6) + rigid(len(q.v), "chest") * k * 0.6; p.add(q)


@part
def body_archivist(p):
    W.garment(p, 0.016, 0.034, (0.026, 0.045), (0.040, 0.140), "wool", "under", 0.085, grow=0.12, pleats=5, folds=9, frames=40, sleeve=0.014, stiff=7, mass=0.45); W.off_ground(p.chunks[-1]); lap(p.chunks[-1]); p.add(W.collar(p, 0.010, mat="wool", slot="under"))
    # The hood lies on the shoulders: a thick double roll round the neck, open in front, and the bag of it hanging on the back.
    a = np.radians(np.linspace(-158, 158, 61)); tree = make_bvh(*C.padded(0.040, "rest", 1.0)); rows = []
    def lie(r, y0):  # height of what lies below at this distance from the neck
        return np.array([(lambda h: h.y if h is not None and h.y > 1.25 else y0)(tree.ray_cast(Vector((np.sin(x) * r[i] * 1.12, 1.7, -0.035 + np.cos(x) * r[i])), Vector((0, -1, 0)), 0.6)[0]) for i, x in enumerate(a)])
    back = np.clip(np.cos(a), 0, 1); g = np.random.default_rng(1)
    for t in np.linspace(0, 1, 15):
        r = 0.082 + 0.028 * np.sin(np.pi * min(1, t * 1.3)) * 0 + (0.075 + 0.035 * back) * smooth(0.12, 1, t); y = lie(r, 1.40) if t > 0.3 else lie(0.082 + (0.075 + 0.035 * back) * smooth(0.12, 1, 0.3), 1.40); up = 0.055 * np.sin(np.pi * smooth(0, 1, t) ** 0.8) + 0.014 * (1 - t) + 0.006 * np.sin(a * 7 + t * 5) * np.sin(np.pi * t); rows.append(np.stack([np.sin(a) * r * 1.12, y + up + 0.012 * back * (1 - t), -0.035 + np.cos(a) * r], 1))
    R = np.array(rows)
    for _ in range(3):
        R[:, 1:-1] = (R[:, :-2] + 2 * R[:, 1:-1] + R[:, 2:]) / 4; R[1:-1] = (R[:-2] + 2 * R[1:-1] + R[2:]) / 4
    c = outward(grid(R, **WOOL), (0, 1.38, -0.035)); c.w = nearest_weights(c.v, only=["chest", "clavL", "clavR", "spine2"]); p.add(C.hem(c, 0.008, 0.03, 0.003, 0.014))
    bag = []; u = np.linspace(-1, 1, 21); bk = make_bvh(*C.padded(0.052, "rest", 1.0))
    for t in np.linspace(0, 1, 16):
        w = 0.125 * (1 - t ** 1.6) + 0.012; y = 1.455 - 0.225 * t; z = np.array([(lambda h: h.z if h is not None else 0.09)(bk.ray_cast(Vector((x * w, min(y, 1.42), 0.6)), Vector((0, 0, -1)), 0.9)[0]) for x in u]); puff = 0.050 * np.sin(np.pi * min(1, 0.12 + t * 0.95)) ** 0.7 * (1 - np.abs(u) ** 2.4) + 0.010 * np.sin(u * 5 + t * 4) * np.sin(np.pi * t); bag.append(np.stack([u * w, np.full(21, y) + 0.02 * np.abs(u) ** 2 * t, z + puff], 1))
    B = np.array(bag)
    for _ in range(2):
        B[1:-1, 1:-1] = (B[1:-1, 1:-1] * 2 + B[:-2, 1:-1] + B[2:, 1:-1] + B[1:-1, :-2] + B[1:-1, 2:]) / 6
    c = outward(grid(B, **WOOL), (0, 1.35, 0.0)); c.w = nearest_weights(c.v, only=["chest", "spine2"]); p.add(C.hem(c, 0.006, 0.025, 0.002, 0.012))


@part
def arms_archivist(p):
    """Wide straight sleeves, turned back once, long enough to put his hands in."""
    W.sleeves(p, 0.012, 0.036, "wool", "under", 0.80, 0.20, start=0.05, stiff=6, sub=1)
    for S in "LR":
        a, w = J["forearm" + S], J["hand" + S]; d = unit(w - a); ln = np.linalg.norm(w - a); up = unit(np.cross(d, [0, 0, 1.0])); sd = np.cross(d, up); down = -up if up[1] > 0 else up; ph = np.linspace(0, 2 * np.pi, 40, endpoint=False); rows = []
        # inside of the mouth, round the edge, and back up as a cuff
        for l, r in ((0.80, 0.058), (0.98, 0.070), (1.06, 0.075), (1.075, 0.079), (1.06, 0.083), (0.98, 0.083), (0.90, 0.081), (0.84, 0.078), (0.825, 0.074), (0.83, 0.066)):
            f = 1 + 0.05 * np.sin(ph * 5 + l * 3); dr = np.cos(ph)[:, None] * down + np.sin(ph)[:, None] * sd; rows.append(a + d * ln * l + dr * (r * f)[:, None] + down * 0.012 + (d * 0.05 * np.clip(np.cos(ph), 0, 1)[:, None] ** 2) * (l > 0.9))
        c = outward(grid(rows, close=True, **WOOL), a + d * ln * 0.95); c.w = rigid(len(c.v), "forearm" + S); p.add(c)


@part
def over_scapularArchivist(p):
    q = Part("panel"); W.panel(q, 0.150, 1.435, 0.235, 0.058, "wool", "field", grow=0.06, belted=False, rows=60, cols=21, spread=0.035); g = np.random.default_rng(6)
    for i, c in enumerate(q.chunks):
        keep = [x for x in c.f if max(x) < 60 * 21]; use = np.arange(60 * 21); y = c.v[use, 1]; u = c.v[use, 0]; v = c.v[use].copy(); v[:, 1] += smooth(0.34, 0.235, y) * (0.018 * np.sin(u * 41 + i) + 0.012 * np.sin(u * 97)); o = np.array([0, 0, -0.02]); v = v + unit((v - o) * [1, 0, 1]) * (0.032 * smooth(1.04, 0.96, y) + 0.080 * smooth(1.02, 0.25, y))[:, None]; s = Chunk(v, keep, c.uv[use], "wool", "field", "none", c.w[use], 80); lap(s); p.add(C.hem(s, 0.005, 0.03, 0.0015, 0.012))
    W.shoulder_straps(p, 0.150, 0.054, "wool", "field")


@part
def feet_felt(p):
    """Felt, two fingers thick, bound with strips. Nobody has ever heard him come."""
    W.shoe(p, 0.120, 0.0095, mat="wool", slot="rope"); g = np.random.default_rng(3)
    tree = make_bvh(p.chunks[0].v, p.chunks[0].f); mid = p.chunks[0].v.mean(0); s0 = 1 if mid[0] > 0 else -1; lines = []
    for y, tilt in ((0.070, 0.30), (0.090, -0.15)):  # strips that lie on the felt, wherever its surface is
        line = []
        for a in np.linspace(0, 2 * np.pi, 22, endpoint=False):
            d = np.array([np.sin(a), 0, -np.cos(a)]); o = np.array([s0 * 0.196, y + tilt * 0.05 * np.cos(a), 0.004]); h = tree.ray_cast(Vector(o + d * 0.2), Vector(-d), 0.2)[0]; line.append(np.array(h) + d * 0.002 if h is not None else o + d * 0.05)
        lines.append(np.array(line) * [s0, 1, 1])
    shoes = {S: next(c for c in p.chunks if c.v[:, 0].mean() * S > 0) for S in (1, -1)}
    for S in (1, -1):
        for line in lines:
            c = tube(line * [S, 1, 1], 0.0065, 6, closed=True, squash=0.45, up=(0, 1, 0), **RAG); c.w = near(shoes[S], c.v); p.add(c)


# ---------------------------------------------------------------- what he carries

def book(size, clasp=2, bosses=True, leather="leather"):
    """A bound book standing on its lower edge, its back towards -x, front board towards +z."""
    x, y, z = size; out = []; m = dict(mat="leather", slot=leather, sharp=40); out += [box((x, y, 0.009), 0.003, **m).move((0, 0, s * (z / 2 - 0.0045))) for s in (1, -1)]; a = np.radians(np.linspace(90, 270, 9)); out.append(thick(outward(grid([[(-x / 2 + 0.004 + np.cos(t) * z * 0.22, yy, np.sin(t) * (z / 2)) for t in a] for yy in (-y / 2, y / 2)], **m), (0, 0, 0)), 0.004)); out.append(box((x - 0.016, y - 0.014, z - 0.016), 0.002, mat="bone", slot="white"))
    out += [tube([(-x / 2 + 0.004 + np.cos(t) * z * 0.25, yy, np.sin(t) * z * 0.52) for t in a], 0.0045, 5, **m) for yy in np.linspace(-0.34, 0.34, 4) * y]
    if bosses:
        out += [revolve([(0.0125, 0), (0.0115, 0.004), (0.005, 0.0085), (0.0005, 0.0095)], 8, **BRASS).move(rot=frame((0, 0, s))).move((qx * x * 0.38, qy * y * 0.40, s * z / 2)) for s in (1, -1) for qx, qy in ((1, 1), (1, -1), (-1, 1), (-1, -1), (0, 0))]
    out += [box((0.012, 0.018, z + 0.006), 0.002, **BRASS).move((x / 2 - 0.002, yy, 0)) for yy in np.linspace(-0.27, 0.27, clasp) * y]; return out


def bound_chain(path, link=0.02, wire=0.0042, wrap=3):
    """A chain whose links are bound with rag, so that iron never touches iron."""
    P = np.asarray(path, float); s = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=1))]); n = int(s[-1] / (link * 1.35)); at = lambda t: np.array([np.interp(t, s, P[:, k]) for k in range(3)]); out = []
    for i in range(n):
        t = (i + 0.5) * s[-1] / n; o = at(t); d = unit(at(min(t + 0.01, s[-1])) - at(max(t - 0.01, 0))); e = unit(np.cross(d, [0.3, 0.2, 1.0])); f = np.cross(d, e); e = e if i % 2 else f
        out.append(tube([o + d * np.cos(a) * link + e * np.sin(a) * link * 0.62 for a in np.linspace(0, 2 * np.pi, 8, endpoint=False)], wire, 4, closed=True, **IRON))
        if i % wrap != wrap - 1:
            j = o + d * s[-1] / n / 2; out.append(tube([j - d * 0.011, j, j + d * 0.011], [0.0065, 0.0098, 0.0065], 6, **RAG))
    return out


@part
def pack_archivist(p):
    # The great book on his back, higher than his shoulders and wider than his spine, on a bound chain.
    surf = make_bvh(*C.padded(lambda q: np.where(q[:, 2] < -0.03, 0.090, 0.066), "rest", 1.0)); hit = lambda x, y, sg: (lambda h: np.array(h) if h is not None else np.array([x, y, sg * 0.15]))(surf.ray_cast(Vector((x, y, sg * 0.7)), Vector((0, 0, -sg)), 0.9)[0]); z = max(hit(x, y, 1)[2] for x in (-0.12, 0, 0.12) for y in (1.0, 1.1, 1.2)); o = np.array([0.0, 1.075, z + 0.052]); R = rot((0, 0, 1), 7) @ rot((1, 0, 0), -4); W_ = rigid(1, "chest") * 0.45 + rigid(1, "spine1") * 0.55
    big = book((0.265, 0.345, 0.088), 2, True, "leather") + [slab([(-0.06, -0.075), (0.06, -0.075), (0.06, 0.055), (0, 0.095), (-0.06, 0.055)], 0.004, 0.001, **BRASS).move((0, 0, 0.0445))] + [tube([(0, 0.055, 0.05), (0, -0.03, 0.05)], 0.0055, 6, **IRON), tube([(np.cos(a) * 0.017, 0.068 + np.sin(a) * 0.017, 0.05) for a in np.linspace(0, 2 * np.pi, 12, endpoint=False)], 0.0045, 6, closed=True, **IRON), box((0.026, 0.024, 0.006), 0.001, **IRON).move((0.013, -0.026, 0.05))]
    for c in big:
        c.move(rot=R).move(o); c.w = np.repeat(W_, len(c.v), 0); p.add(c)
    for s in (1, -1):  # over the shoulder, down the breast, under the arm and back to the book
        pts = [o + R @ np.array([s * 0.10, 0.176, -0.02])]; top = [(s * 0.125, 1.36, 1), (s * 0.128, 1.42, 1)]; pts += [hit(*q) + [0, 0, 0.012] for q in top]; pts += [np.array([s * 0.128, 1.525, 0.0]), np.array([s * 0.126, 1.51, -0.06])]; pts += [hit(s * x, y, -1) - [0, 0, 0.012] for x, y in ((0.122, 1.42), (0.118, 1.34), (0.112, 1.24), (0.128, 1.15))]; pts += [np.array([s * 0.205, 1.10, -0.04]), np.array([s * 0.20, 1.06, 0.06]), o + R @ np.array([s * 0.135, -0.09, -0.02])]; P = np.array(pts); t = np.linspace(0, len(P) - 1, 80); Q = np.stack([np.interp(t, np.arange(len(P)), P[:, k]) for k in range(3)], 1)
        for _ in range(6):
            Q[1:-1] = (Q[:-2] + 2 * Q[1:-1] + Q[2:]) / 4
        for c in bound_chain(Q, 0.019, 0.0042, 3):
            m = c.v.mean(0); c.w = np.repeat(nearest_weights(m[None], only=["chest", "spine2", "spine1"]) if m[2] < 0.06 or m[1] > 1.3 else W_, len(c.v), 0); p.add(c)
    # The cord: twice round, three knots, and on its end the bell.
    gx, gy = np.meshgrid(np.linspace(-0.15, 0.15, 21), np.linspace(1.04, 0.25, 60)); lower = grid(np.stack([gx, gy, np.full(gx.shape, -0.17) - 0.08 * smooth(1.02, 0.25, gy)], 2), **WOOL); lower.w = skirt_weights(lower.v, 1.03, 0.235); lap(lower)
    q = over_body(trunk, [1.045], np.linspace(0, 360, 40, endpoint=False), TORSO, 0.068, 0)[0]
    for dy, dr in ((0.0, 0.0), (0.017, 0.002)):
        p.add(tube(q + [0, dy, 0] + unit((q - [0, 1.045, -0.03]) * [1, 0, 1]) * dr, 0.0092, 8, closed=True, **ROPE).bind("pelvis"))
    f = q[0] + [0.045, 0, -0.006]; t = np.linspace(0, 1, 22); L = np.stack([f[0] + 0.012 * np.sin(t * 5), f[1] - 0.52 * t, f[2] - 0.016 - 0.030 * smooth(0, 0.12, t) - 0.105 * t], 1)  # in front of the scapular, which stands off the gown
    hang = lambda v: near(lower, v)  # as the scapular below it
    r = 0.0085 + 0.009 * np.exp(-((t[:, None] - np.array([0.3, 0.52, 0.74])) / 0.022) ** 2).sum(1); c = tube(np.interp(np.linspace(0, 1, 64), t, L[:, 0])[:, None] * [1, 0, 0] + np.interp(np.linspace(0, 1, 64), t, L[:, 1])[:, None] * [0, 1, 0] + np.interp(np.linspace(0, 1, 64), t, L[:, 2])[:, None] * [0, 0, 1], 0.0085 + 0.0095 * np.exp(-((np.linspace(0, 1, 64)[:, None] - np.array([0.3, 0.52, 0.74])) / 0.016) ** 2).sum(1), 7, **ROPE); c.w = hang(L)[np.argmin(np.linalg.norm(c.v[:, None] - L[None], axis=2), 1)]; p.add(c); p.add(tube([f + [-0.02, 0.012, 0.004], f + [0, 0.006, -0.008], f + [0.02, 0.0, 0.004]], [0.011, 0.017, 0.011], 8, **ROPE).bind("pelvis"))
    e = L[-1]; bell = [revolve([(0.0005, 0.004), (0.010, 0.0), (0.0155, -0.012), (0.0185, -0.034), (0.026, -0.052), (0.0265, -0.056), (0.022, -0.054), (0.015, -0.034), (0.0005, -0.01)], 18, **BRASS).move(e), tube([e + [np.cos(a) * 0.008, 0.008 + np.sin(a) * 0.008, 0] for a in np.linspace(0, 2 * np.pi, 10, endpoint=False)], 0.0026, 5, closed=True, **BRASS), tube([e + [0.002, -0.012, 0], e + [0.004, -0.056, 0]], [0.0016, 0.0022], 5, **IRON), revolve([(0.0005, 0.0065), (0.0062, 0), (0.0005, -0.0065)], 8, **IRON).move(e + [0.004, -0.06, 0])]
    for c in bell:  # as large as a hand's hollow: one looks for it once one has heard it
        c.v = (c.v - e) * 1.65 + e
    wb = hang(e[None])
    for c in bell:
        c.w = np.repeat(wb, len(c.v), 0); p.add(c)
    # Two girdle books, head down, hanging from the knot of their own leather. One is wrapped in rag.
    for ang, l, size, slot, sk in ((-78, 0.115, (0.105, 0.145, 0.05), "dark", "skirtL"), (-128, 0.10, (0.085, 0.12, 0.042), "leather", "skirtL")):
        k = over_body(trunk, [1.03], [ang], TORSO + ["thighL"], 0.088, 0)[0][0]; n = unit(np.array([k[0], 0, k[2] + 0.02])); B = np.stack([np.cross([0, 1, 0], n), [0, 1, 0], n], 1); b0 = k + [0, -l - size[1] / 2, 0] + n * 0.034; w = lambda c, s_=sk: np.repeat(rigid(1, "pelvis") * 0.45 + rigid(1, s_) * 0.55, len(c.v), 0)
        tail = [[k + B @ np.array([u * lerp(size[0] * 0.5, 0.013, smooth(0, 0.85, t)) * (1 + 0.1 * np.sin(u * 6)), -l * (1 - t) + 0.004, 0.034 * (1 - t) + 0.01 * np.sin(np.pi * t) + 0.006 * np.cos(u * 5) * (1 - t) + 0.012]) for u in np.linspace(-1, 1, 9)] for t in np.linspace(0, 1, 9)]; items = [c.move(rot=B).move(b0) for c in book(size, 1, True, slot)] + [thick(outward(grid(tail, mat="leather", slot=slot, sharp=80), k - n * 0.1), 0.004), tube([k + n * 0.012 + [0, -0.012, 0], k + n * 0.018 + [0, 0.012, 0], k + n * 0.012 + [0, 0.034, 0]], [0.013, 0.021, 0.012], 8, mat="leather", slot=slot, sharp=80)]
        for c in items:
            c.w = w(c); p.add(c)
    # The keys, a hand long, each in its sleeve of felt; only the bows show, and one bit that has worn through.
    k = over_body(trunk, [1.02], [66], TORSO + ["thighR"], 0.088, 0)[0][0]; n = unit(np.array([k[0], 0, k[2] + 0.02])); B = np.stack([np.cross([0, 1, 0], n), [0, 1, 0], n], 1); wk = lambda c: np.repeat(rigid(1, "pelvis") * 0.45 + rigid(1, "skirtR") * 0.55, len(c.v), 0); items = [tube([k + B @ np.array([np.cos(a) * 0.045, -0.045 + np.sin(a) * 0.045, 0.012]) for a in np.linspace(0, 2 * np.pi, 24, endpoint=False)], 0.0046, 6, closed=True, **IRON)]
    for i, (tilt, ln) in enumerate(((-34, 0.115), (-19, 0.145), (-6, 0.165), (8, 0.13), (21, 0.15), (35, 0.11))):
        r0 = rot((0, 0, 1), tilt); at = np.array([np.sin(np.radians(tilt)) * 0.045, -0.045 - np.cos(np.radians(tilt)) * 0.045, 0.014 + 0.009 * (i % 2)]); M = lambda q: k + B @ (at + r0 @ np.asarray(q, float)); items.append(tube([M((np.cos(a) * 0.014, -0.012 + np.sin(a) * 0.016, 0)) for a in np.linspace(0, 2 * np.pi, 12, endpoint=False)], 0.0036, 5, closed=True, **(BRASS if i in (1, 4) else IRON))); items.append(tube([M((0, -0.028, 0)), M((0, -ln, 0))], 0.0042, 6, **IRON)); felt = i != 3
        if felt:
            items.append(tube([M((0, -0.045, 0)), M((0.002, -0.052, 0)), M((0, -ln * 0.75, 0)), M((0.004, -ln - 0.012, 0)), M((0.004, -ln - 0.018, 0))], [0.007, 0.0095, 0.013, 0.0165, 0.006], 8, squash=0.6, up=n, **FELT)); items.append(tube([M((np.cos(a) * 0.0088, -0.056, np.sin(a) * 0.0068)) for a in np.linspace(0, 2 * np.pi, 8, endpoint=False)], 0.0022, 4, closed=True, **RAG))
        else:
            items.append(box((0.024, 0.028, 0.005), 0.0008, **IRON).move((0.013, -ln + 0.018, 0)).move(rot=r0).move(at).move(rot=B).move(k))
    for c in items:
        c.w = wk(c); p.add(c)
