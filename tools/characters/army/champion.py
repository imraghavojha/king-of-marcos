"""The Champion: a stadium at night under torches. He has done this forty times.

What was taken from what (nothing copied; forms and habits, no single piece):
- Frog-mouthed jousting helms, 1400 to 1450: the lip that juts out under the eyes, the flat skull, the bolt on the breast.
  It is a black shape against any light, and it tells why he bows his head before he strikes.
- South German and Milanese harness of the 1440s: a plackart that climbs the breast in a point, flutes that fan out from the
  waist, a left shoulder far larger than the right because a lance arrives there, a ridge that stands up to guard the neck.
- Effigies of the period: big fluted shoulders over a narrow waist, a belt low on the hips.
- Kingdom of Heaven and The King: harness is a tool. Dents are beaten out badly, a tear is closed with a plate from something else.
- His own: antlers, one snapped off and capped, and verdigris, a green blue that no other man in the army wears.
"""
import cloth as C
import kit_wear as W
from kitlib import *

PARTS = {}
STEEL, IRON, LEATHER, BRASS = W.STEEL, W.IRON, W.LEATHER, W.BRASS
HIS = dict(mat="wool", slot="cloth", sharp=80)  # the colour nobody else wears: look.cloth of the Champion


def part(fn):
    PARTS[fn.__name__] = fn
    return fn


def dent(v, at, radius, depth, inward):
    """Pushes points near `at` along `inward`; the rim of a dent stands up a little."""
    d = np.linalg.norm(v - np.asarray(at, float), axis=-1) / radius; k = np.exp(-(d * 1.5) ** 2) - 0.18 * np.exp(-((d - 1.15) / 0.3) ** 2); return v + np.asarray(inward, float) * (k * depth)[..., None]


def plate(P, t=0.003, wear=None, **k):
    """A sheet of points as steel with a cut edge; wear is given per point, for ridges that are rubbed bright."""
    P = np.asarray(P); c = outward(grid(P, **{**STEEL, "sharp": 32, **k}), P.mean((0, 1)) * [0, 1, 0] + [0, 0, -0.03])
    if wear is not None:
        c.wear = np.maximum(c.wear, np.asarray(wear).reshape(-1))
    return thick(c, t) if t else c  # t 0: nobody sees the inside, and a rolled edge closes it


def edge(line, r=0.0045, closed=False, **k):
    return tube(line, r, 6, closed=closed, **{**STEEL, **k})


def spread(cols, k, gather=0.75):
    """Columns of a plate from -1 to 1 that draw together in the middle below (k 0) and stand evenly above (k 1), so that every
    flute runs along one column of the mesh and stays a clean line."""
    u = np.linspace(-1, 1, cols); return np.sign(u) * np.abs(u) ** (1 + gather * (1 - np.clip(k, 0, 1)))


def flutes(cols, every, strength, reach=0.8):
    """Height of the flutes over the columns: a sharp crest every `every` columns, a round hollow between."""
    i = np.abs(np.arange(cols) - cols // 2); m = i % every; m = np.minimum(m, every - m) / (every / 2); return strength * ((1 - m) ** 1.5 - 0.3) * smooth(reach, reach - 0.12, i / (cols // 2))


# ---------------------------------------------------------------- the helm

@part
def helmet_champion(p):
    seg = 56; a = np.radians(np.linspace(-180, 180, seg, endpoint=False)); c, s = np.cos(a), np.sin(a); ch = []
    def ring(y, w, f, b, prow=0.0, dip=0.0):
        r = 1 / (np.abs(c) ** 2.25 + np.abs(s) ** 2.25) ** (1 / 2.25); k = np.clip(c, 0, 1) ** 6; return np.stack([s * r * w * (1 - 0.1 * k * (prow > 0)), np.full(seg, y) + dip * np.clip(c, 0, 1) ** 2, SKULL_Z - c * r * np.where(c > 0, f, b) - prow * k], 1)
    SKULL_Z = W.SKULL[2]
    # The front plate is one piece from the breast to the lip; it runs out into a prow. The lip stands proud of the skull: he sees over it.
    front = np.abs(np.degrees(a)) < 104; rows = [ring(1.492, 0.128, 0.142, 0.13, 0.01, -0.03), ring(1.52, 0.114, 0.142, 0.126, 0.018, -0.012), ring(1.56, 0.109, 0.148, 0.124, 0.03), ring(1.60, 0.109, 0.153, 0.124, 0.042), ring(1.64, 0.110, 0.157, 0.125, 0.052), ring(1.672, 0.112, 0.16, 0.126, 0.058, 0.004), ring(1.694, 0.1135, 0.162, 0.127, 0.058, 0.010)]
    F = np.array(rows)[:, front]; F = dent(F, (0.075, 1.60, -0.18), 0.045, 0.010, (-0.5, 0, 0.85)); F = dent(F, (-0.09, 1.56, -0.12), 0.03, 0.007, (0.8, 0, 0.5)); ch += [plate(F), edge(F[-1], 0.0055), edge(F[0], 0.005)]
    ch += [edge(np.array([q[len(q) // 2] + [0, 0, -0.001] for q in F]), 0.006)]  # the keel of the prow
    # Skull and nape are the second plate, flat on top, with one low ridge; its front edge ends behind and above the lip.
    back = [ring(1.492, 0.126, 0.13, 0.135, 0, 0), ring(1.55, 0.112, 0.128, 0.126), ring(1.63, 0.1125, 0.128, 0.129), ring(1.70, 0.1115, 0.129, 0.131)]; B = np.array(back)[:, np.abs(np.degrees(a)) > 92]; ids = np.flatnonzero(np.abs(np.degrees(a)) > 92); half = len(ids) // 2; B = np.array(back)[:, np.concatenate([ids[half:], ids[:half]])]; ch.append(plate(B)); ch.append(edge(B[0], 0.005))
    top = [ring(1.700, 0.1125, 0.1335, 0.131, 0, 0.012), ring(1.722, 0.111, 0.134, 0.131, 0, 0.004), ring(1.748, 0.106, 0.129, 0.128), ring(1.772, 0.094, 0.114, 0.116), ring(1.788, 0.072, 0.088, 0.09), ring(1.796, 0.04, 0.05, 0.05), ring(1.798, 0.002, 0.002, 0.002)]; T = np.array(top); T[..., 1] += 0.007 * np.exp(-(T[..., 0] / 0.009) ** 2) * smooth(1.73, 1.77, T[..., 1]); T = dent(T, (0.07, 1.775, -0.02), 0.05, 0.012, (-0.5, -0.8, 0)); ch.append(thick(outward(grid(T, close=True, sharp=40, **STEEL), (0, 1.7, SKULL_Z)), 0.003)); brow = T[0][np.abs(np.degrees(a)) < 96]; ch.append(edge(brow, 0.0045))
    # What one sees through the slit is black.
    D = np.array([ring(1.655, 0.1, 0.128, 0.12), ring(1.715, 0.1, 0.122, 0.12)])[:, np.abs(np.degrees(a)) < 100]; ch.append(outward(grid(D, mat="iron", slot="dark", sharp=80), (0, 1.68, SKULL_Z)))
    for g in (F[1:6, 2], F[1:6, -3]):  # the plates are riveted at the side, one rivet lost
        ch += [rivet(q, unit((q - [0, q[1], SKULL_Z])), 0.0048, **BRASS) for k, q in enumerate(g) if not (k == 2 and q[0] < 0)]
    n = lambda q: unit((q - [0, q[1], SKULL_Z]) * [1, 0, 1])
    for i in range(3):  # breaths on the right only: the left is where lances arrive
        for j in range(4):
            q = F[2 + i][len(F[0]) // 2 + 4 + j * 2]; ch.append(slab([(-0.0022, -0.008), (0.0022, -0.008), (0.0022, 0.008), (-0.0022, 0.008)], 0.0012, mat="iron", slot="dark").move(rot=np.stack([np.cross([0, 1, 0], n(q)), [0, 1, 0], n(q)], 1)).move(q + n(q) * 0.0022))
    ch.append(box((0.034, 0.05, 0.012), 0.003, **IRON).move((0, 1.482, -0.172))); ch.append(revolve([(0.011, 0), (0.011, 0.008), (0.004, 0.011), (0.0005, 0.011)], 6, **BRASS).move(rot=frame((0, 0, -1))).move((0, 1.475, -0.178)))
    # Antlers. The right one is whole; the left broke at the second point and was capped with a ring of brass and wire.
    ch += antlers()
    # A twisted roll of his colour round the skull holds the rags of a mantling.
    t = np.linspace(0, 2 * np.pi, 72, endpoint=False); r = 1 / (np.abs(np.cos(t)) ** 2.25 + np.abs(np.sin(t)) ** 2.25) ** (1 / 2.25); ax = np.stack([np.sin(t) * r * 0.111, 1.7465 + 0.006 * np.cos(t), SKULL_Z - np.cos(t) * r * np.where(np.cos(t) > 0, 0.134, 0.133)], 1)
    for k in range(2):
        o = n(ax) if False else unit((ax - [0, 0, SKULL_Z]) * [1, 0, 1]); w_ = t * 9 + k * np.pi; ch.append(tube(ax + o * (np.cos(w_) * 0.0085)[:, None] + np.array([0, 1, 0]) * (np.sin(w_) * 0.0085)[:, None], 0.0105, 6, closed=True, **(HIS if k == 0 else dict(mat="linen", slot="white", sharp=80))))
    p.add([x.bind("head") for x in ch], mantling())


def antlers(scale=1.0):
    out = []
    for s in (1, -1):
        base = np.array([s * 0.074, 1.772, SKULL_Z_ + 0.004]); A = lambda *v: base + np.array([s * v[0], v[1], v[2]]) * scale; beam = [A(0, 0, 0), A(0.05, 0.055, 0.035), A(0.125, 0.135, 0.06), A(0.175, 0.25, 0.04), A(0.165, 0.37, -0.02), A(0.125, 0.45, -0.055)]; rad = np.array([0.0205, 0.018, 0.0165, 0.014, 0.010, 0.002]); bone = dict(mat="bone", slot="white", sharp=60)
        if s < 0:  # snapped off, with a splintered end
            beam = beam[:3] + [A(0.148, 0.18, 0.056)]; rad = np.array([0.0205, 0.018, 0.0168, 0.0155])
        # A beam is not a pipe: it bends a little between its points.
        t = np.linspace(0, len(beam) - 1, 4 * len(beam)); B = np.stack([np.interp(t, np.arange(len(beam)), np.array(beam)[:, k]) for k in range(3)], 1)
        for _ in range(3):
            B[1:-1] = (B[:-2] + 2 * B[1:-1] + B[2:]) / 4
        out.append(tube(B, np.interp(t, np.arange(len(rad)), rad) * scale * (1 + 0.05 * np.sin(t * 9)), 9, **bone))
        tines = [((0.03, 0.03, 0.02), (0.045, 0.06, -0.06), (0.052, 0.13, -0.115), 0.0125), ((0.115, 0.125, 0.057), (0.15, 0.15, -0.035), (0.165, 0.225, -0.085), 0.0115), ((0.168, 0.225, 0.045), (0.245, 0.275, 0.045), (0.29, 0.36, 0.02), 0.0105), ((0.173, 0.31, 0.015), (0.225, 0.39, 0.02), (0.245, 0.46, 0.0), 0.0085)]
        for x, y, z, r in tines[: 4 if s > 0 else 1]:
            q = np.array([A(*x), lerp(np.array(A(*x)), np.array(A(*y)), 0.55), A(*y), lerp(np.array(A(*y)), np.array(A(*z)), 0.6), A(*z)]); out.append(tube(q, np.array([r, r * 0.95, r * 0.8, r * 0.5, 0.0012]) * scale, 7, **bone))
        out.append(revolve([(0.034, -0.012), (0.034, 0), (0.029, 0.012), (0.023, 0.02), (0.0215, 0.026)], 14, **BRASS).move(rot=frame((s * 0.62, 0.72, 0.25))).move(base - np.array([s * 0.004, 0.006, 0])))
        if s < 0:
            e, d = B[-1], unit(B[-1] - B[-4]); out += [tube([e - d * 0.03, e - d * 0.004], 0.0185, 9, **BRASS)] + [tube([e, e + d * l + np.array(o) * 0.012], [0.006, 0.0008], 5, **bone) for l, o in ((0.03, (1, 0, 0)), (0.02, (-0.6, 0, 0.8)), (0.024, (-0.5, 0, -0.7)))]
            x = unit(np.cross(d, [0, 0, 1.0])); y = np.cross(d, x); m = np.linspace(0, 5 * 2 * np.pi, 40); out.append(tube(e - d * (0.075 - 0.03 * m / m[-1])[:, None] + (np.cos(m)[:, None] * x + np.sin(m)[:, None] * y) * 0.0178, 0.0018, 4, **IRON))
    return out


SKULL_Z_ = W.SKULL[2]


def mantling():
    """Two rags that hang from the roll down the nape, slit and torn, so that a head that turns leaves something behind."""
    g = np.random.default_rng(12); out = []
    for x0, w0, w1, l, z in ((-0.03, 0.055, 0.085, 0.40, 0.0), (0.045, 0.045, 0.06, 0.31, 0.012)):
        rows = []; u = np.linspace(-1, 1, 11)
        for t in np.linspace(0, 1, 18):
            w = lerp(w0, w1, t); y = 1.745 - l * t - 0.05 * t * np.abs(np.sin(u * 4.3 + x0 * 90)) * smooth(0.6, 1, t); rows.append(np.stack([x0 + u * w + 0.02 * np.sin(t * 5 + x0 * 40) * t, y, SKULL_Z_ + 0.143 + z + 0.05 * smooth(0.45, 1, t) + 0.012 * np.sin(u * 5 + t * 3 + x0 * 50) - 0.05 * (u * w / 0.11) ** 2], 1))
        c = outward(grid(rows, **HIS), (0, 1.55, -0.1)); t = smooth(1.62, 1.44, c.v[:, 1])[:, None]; c.w = rigid(len(c.v), "head") * (1 - t) + rigid(len(c.v), "loose") * t; out.append(C.hem(c, 0.0035, 0.02, 0.001, 0.008))
    return out


@part
def helmet_championCap(p):
    """When the helm is off: a padded arming cap, laced at the front, dark with sweat."""
    a = np.radians(np.linspace(0, 360, 60, endpoint=False)); c, s = np.cos(a), np.sin(a); rows = []
    for t in np.linspace(0, 1, 16):
        if t < 0.6:
            q = np.pi / 2 * t / 0.6; y, k = 1.703 + 0.098 * np.cos(q), np.sin(q)
        else:
            y, k = 1.703 - 0.13 * (t - 0.6) / 0.4, 1 - 0.13 * ((t - 0.6) / 0.4) ** 1.5
        quilt = 0.0075 * np.abs(np.cos(a * 7)) ** 0.6 * smooth(0.05, 0.3, t); rows.append(np.stack([s * (0.0875 * k + quilt), np.full(60, y), SKULL_Z_ - c * (np.where(c > 0, 0.116, 0.113) * k + quilt)], 1))
    v, f, _ = C.closed(rows); f = [q[::-1] for q in f] if ((v[f[200]].mean(0) - W.SKULL) @ normals(v, f)[f[200][0]]) < 0 else f; ang = np.arctan2(v[:, 0], -(v[:, 2] - SKULL_Z_)); hole = 1 - (ang / 1.12) ** 2 - ((v[:, 1] - 1.615) / 0.092) ** 2
    f, v = C.trim(f, np.where(np.abs(ang) < 2, hole, -1) * 0.05, v); uv = np.stack([np.arctan2(v[:, 0], v[:, 2] - SKULL_Z_ + 1e-6) * 0.1, v[:, 1]], 1); g = Chunk(v, f, uv, "quilt", "under", "none", rigid(len(v), "head"), 80); p.add(C.hem(g, 0.005, 0.025, 0.0015, 0.01))
    for l in C.rims(v, f)[:1]:
        p.add(tube(v[l][::2], 0.0036, 6, closed=True, mat="linen", slot="cloth", sharp=80).bind("head"))
    for s in (1, -1):  # untied strings
        p.add(tube([(s * 0.079, 1.592, -0.08), (s * 0.084, 1.55, -0.092), (s * 0.08, 1.50, -0.112), (s * 0.072, 1.44, -0.165)], 0.0028, 5, mat="rope", slot="white").bind("neck"))


# ---------------------------------------------------------------- breast and back

@part
def body_plateChampion(p):
    m = W.skirt(W.HIP_Y, 0.66, (0.022, 0.024), (0.028, 0.045), grow=0.03, stiff=9, mass=0.9, mat="mail", slot="metal"); k = smooth(0.86, 0.93, m.v[:, 1])[:, None]; m.w = m.w * (1 - k) + rigid(len(m.v), "pelvis") * k; m.v[:, [0, 2]] = m.v[:, [0, 2]] * (1 - 0.09 * k) + np.array([0, -0.02]) * 0.09 * k; p.add(m)
    v, f, w, *_ = W.torso_piece(0.018, 0.5, 1.455, 1.01, 1); p.add(with_seams(v, f, w, mat="mail", slot="metal", sharp=80))
    lo, hi = 1.055, 1.43; K = lambda t: (t - lo) / (hi - lo); wrap = lambda y, table: np.interp(y, [lo, 1.27, 1.34, hi], table)
    def belly(t, a):  # deep chest, narrow waist
        c = np.cos(np.radians(np.clip(a, -90, 90))); return 0.030 + 0.024 * c ** 2 * np.exp(-((t - 1.235) / 0.12) ** 2) + 0.007 * np.exp(-(a / 6) ** 2) - 0.006 * smooth(1.12, 1.05, t)
    def shell(ys, table, off, cols, turn=0.0):
        P = np.array([over_body(trunk, [y], turn + wrap(y, table) * spread(cols, K(y)), TORSO, off, 0)[0] for y in ys])
        for _ in range(2):
            P[1:-1, 1:-1] = (P[1:-1, 1:-1] * 2 + P[:-2, 1:-1] + P[2:, 1:-1] + P[1:-1, :-2] + P[1:-1, 2:]) / 6
        return P
    def fluted(P, along, every, strength, reach=0.8):
        """along: how strong the flutes are on each row. A crest rubs bright."""
        h = np.asarray(along)[:, None] * flutes(P.shape[1], every, strength, reach); return P + unit((P - np.array([0, 0, -0.03])) * [1, 0, 1]) * h[..., None], np.clip(h / strength, 0, 1) ** 2 * 0.8
    ys = np.linspace(hi, lo, 30); table = (94, 90, 62, 44); P = shell(ys, table, belly, 81); P[0, :, 1] -= 0.012 * np.cos(np.linspace(-np.pi / 2, np.pi / 2, 81)); P, wear = fluted(P, smooth(0.35, 0.5, K(ys)) * smooth(0.98, 0.84, K(ys)), 8, 0.008, 0.62)
    P = dent(P, (-0.085, 1.34, -0.2), 0.05, 0.013, (0.3, 0, 1)); P = dent(P, (-0.03, 1.38, -0.2), 0.026, 0.006, (0, 0, 1)); front = plate(P, 0, wear); front.w = W.plate_weights(front.v); p.add(front)
    for e in (P[0], P[:, 0], P[:, -1]):
        c = edge(e, 0.0055); c.w = W.plate_weights(c.v); p.add(c)
    # The plackart: a second plate over the belly that climbs to a point, its edge cut in cusps.
    cols = 65; ts = np.linspace(0, 1, 15); top = lambda a: 1.165 + 0.105 * np.exp(-np.abs(a / 17) ** 1.3)
    def plackart(turn, top, off):
        G = np.array([[over_body(trunk, [lerp(top(a), lo + 0.006, t)], [turn + a], TORSO, lambda y, b: off(y, b) + 0.0105, 0)[0][0] for a in 88 * spread(cols, 0.9 * (1 - t))] for t in ts]); G[1:-1, 1:-1] = (G[1:-1, 1:-1] * 2 + G[:-2, 1:-1] + G[2:, 1:-1] + G[1:-1, :-2] + G[1:-1, 2:]) / 6; return fluted(G, smooth(0.0, 0.12, ts) * smooth(1.0, 0.86, ts), 8, 0.008, 0.95)
    G, h = plackart(0, top, belly); G = dent(G, (0.07, 1.13, -0.2), 0.04, 0.008, (-0.3, 0, 1)); c = plate(G, 0, h); c.w = W.plate_weights(c.v); p.add(c); c = edge(G[0], 0.0042, **BRASS); c.w = W.plate_weights(c.v); p.add(c); j = cols // 2; p.add(revolve([(0.0125, 0), (0.0125, 0.004), (0.006, 0.008), (0.0005, 0.009)], 10, **BRASS).move(rot=frame((0, 0.1, -1))).move(G[1, j] + [0, -0.016, -0.004]).bind("spine2"))
    # A lance went in on the left, under the collar bone. The tear is still there; a piece of somebody's kettle hat closes most of it.
    tree = make_bvh(P.reshape(-1, 3), grid(P).f); on = lambda x, y, o=0.0: (lambda h: np.array(h[0]) + np.array(h[1]) * (1 if h[1].z < 0 else -1) * o)(tree.ray_cast(Vector((x, y, -1)), Vector((0, 0, 1)), 2)); tear = [on(-x, y, 0.0022) for x, y in ((0.04, 1.392), (0.052, 1.377), (0.058, 1.366), (0.073, 1.352), (0.079, 1.335), (0.094, 1.322), (0.104, 1.30))]; p.add(tube(tear, [0.0008, 0.0035, 0.005, 0.0062, 0.0055, 0.004, 0.0008], 6, squash=0.4, up=(0, 0, 1), mat="iron", slot="dark").bind("chest"))
    p.add([tube([q + [0.004 * s, 0.004 * s, -0.001] for q in tear[1:-1]], 0.0022, 5, **STEEL).bind("chest") for s in (1, -1)]); out_ = [(-0.058, 1.352), (-0.063, 1.300), (-0.092, 1.274), (-0.116, 1.292), (-0.121, 1.338), (-0.098, 1.366)]; mid = np.mean(out_, 0); rings = [[on(*lerp(mid, np.array(q), r), 0.0052 if r < 0.95 else 0.0035) for q in np.array([lerp(np.array(out_[i]), np.array(out_[(i + 1) % 6]), u) for i in range(6) for u in (0, 0.33, 0.66)])] for r in (0.02, 0.5, 0.9, 1.0)]; c = thick(outward(grid(rings, close=True, mat="iron", slot="metal", sharp=30), (-0.09, 1.32, 0.2)), 0.003); p.add(c.bind("chest")); p.add([rivet(on(*lerp(mid, np.array(q), 0.84), 0.005), (-0.25, 0.1, -1), r_, mat="iron", slot="metal").bind("chest") for q, r_ in zip(out_ + [(-0.112, 1.315), (-0.077, 1.36)], (0.0052, 0.0046, 0.0055, 0.005, 0.0046, 0.0054, 0.0048, 0.005))])
    # Backplate: two plates that meet in a long point, flutes like the ribs of a leaf. This is what a crowd behind him sees.
    ys = np.linspace(hi + 0.022, lo, 28); table = (92, 88, 68, 50); back = lambda y, a: 0.029 - 0.016 * smooth(1.42, 1.465, y) + 0.007 * np.exp(-((y - 1.33) / 0.09) ** 2); Q = shell(ys, table, back, 77, 180.0); Q, wear = fluted(Q, smooth(0.3, 0.45, K(ys)) * smooth(0.98, 0.84, K(ys)), 8, 0.008, 0.66); Q = dent(Q, (0.07, 1.29, 0.12), 0.045, 0.010, (-0.3, 0, -1)); c = plate(Q, 0, wear); c.w = W.plate_weights(c.v); p.add(c)
    for e in (Q[0], Q[:, 0], Q[:, -1]):
        c = edge(e, 0.005); c.w = W.plate_weights(c.v); p.add(c)
    G, h = plackart(180, lambda a: 1.15 + 0.125 * np.exp(-np.abs(a / 15) ** 1.25), back); c = plate(G, 0, h); c.w = W.plate_weights(c.v); p.add(c); c = edge(G[0], 0.004, **BRASS); c.w = W.plate_weights(c.v); p.add(c)
    for s in (1, -1):
        st = tube([(s * 0.095, 1.43, -0.108), (s * 0.105, 1.466, -0.06), (s * 0.105, 1.471, 0.0), (s * 0.1, 1.435, 0.082)], 0.016, 6, squash=0.2, up=(1, 0, 0), **LEATHER); st.w = W.plate_weights(st.v); p.add(st, box((0.022, 0.026, 0.004), 0.001, **BRASS).move(rot=rot((1, 0, 0), 25)).move((s * 0.098, 1.436, -0.118)).bind("chest"))
    # Fauld: five narrow hoops, each cut in a shallow point front and back. Tassets like leaves, the left one from another harness.
    for i in range(5):
        ang = np.linspace(-180, 180, 57); y0 = 1.072 - i * 0.032; pts = np.array([over_body(trunk, [y0 - t * 0.041], ang, TORSO + ["thighL", "thighR"], 0.043 + 0.0035 * i + 0.011 * t, 0)[0] for t in np.linspace(0, 1, 4)]); r_ = np.radians(ang); pts = np.apply_along_axis(lambda x: np.convolve(np.concatenate([x[-3:-1], x, x[1:3]]), [0.1, 0.2, 0.4, 0.2, 0.1], "valid"), 1, pts); pts[..., 1] -= 0.014 * (np.linspace(0, 1, 4)[:, None] ** 2) * (np.clip(np.cos(r_), 0, 1) ** 8 + np.clip(-np.cos(r_), 0, 1) ** 8); c = outward(grid(pts, sharp=40, **STEEL), (0, 1, -0.02)); p.add(c.bind("pelvis"), edge(pts[-1][:-1], 0.0034, True).bind("pelvis"))
    for s in (1, -1):
        cs = np.linspace(6, 66, 15) * s; T = over_body(trunk, np.linspace(0.925, 0.725, 11), cs, ["pelvis", "thighL", "thighR"], lambda t, a: 0.075 + (0.925 - t) * 0.12, 6); u = np.linspace(-1, 1, 15); t = np.linspace(0, 1, 11)[:, None]; T[..., 1] += 0.085 * np.abs(u) ** 1.8 * t ** 2; mid = T[:, 7:8]; T = mid + (T - mid) * (1 - 0.35 * t[..., None] ** 2); h = (np.abs(np.cos(u * np.pi * 2.0 * (1.2 - 0.2 * t))) ** 5 - 0.25) * 0.005 * smooth(0.02, 0.15, t) * smooth(1.0, 0.8, t) if s > 0 else np.exp(-(u / 0.1) ** 2) * 0.007 * np.ones_like(t); T = T + unit((T - [0, 0, 0]) * [1, 0, 1]) * h[..., None]; S = "R" if s > 0 else "L"; c = plate(T, wear=np.clip(h / 0.005, 0, 1) * 0.5); wt = lambda q: rigid(len(q), "pelvis") * 0.3 + rigid(len(q), "thigh" + S) * 0.7; c.w = wt(c.v); p.add(c); e = edge(np.concatenate([T[:, 0], T[-1], T[::-1, -1]]), 0.004); e.w = wt(e.v); p.add(e); st = box((0.018, 0.05, 0.004), 0.001, **LEATHER).move(rot=rot((1, 0, 0), 8)).move(T[0][5] + [0, 0.012, -0.004]); p.add(st.bind("pelvis"))
    p.add(W.gorget())


# ---------------------------------------------------------------- shoulders

def pauldron(size=1.0, guard=0.0, lames=4, dents=()):
    """The right shoulder: one great plate that reaches over breast and back, fluted like a shell, and lames down the arm."""
    S = "R"; sh, el = J["upperarmR"], J["forearmR"]; d = unit(el - sh); x = unit(np.cross(d, [0, 0, -1.0])); x = x if x[0] > 0 else -x; y = np.cross(d, x); y = y if y[2] < 0 else -y; out = []; two = lambda n, k: rigid(n, "clavR") * (0.6 * (1 - k)) + rigid(n, "upperarmR") * (1 - 0.6 * (1 - k)); aa = np.radians(np.linspace(-142, 142, 57)); cols = len(aa)
    def laced(v):  # the wings over breast and back are laced to the harness: they stay with the trunk while the arm turns below them
        q = v - sh; t = np.arctan2(np.abs(q @ y), q @ x); k = (smooth(0.7, 1.7, t) * smooth(0.03, 0.075, np.abs(q @ y)))[:, None]; return two(len(v), 0.0) * (1 - 0.75 * k) + rigid(len(v), "chest") * 0.75 * k
    rows, hs = [], []
    for t in np.linspace(0, 1, 14):
        th = np.radians(lerp(16, 96, t)); wing = 1 + (0.34 * size - 0.1) * np.abs(np.sin(aa)) ** 1.5 * smooth(0.1, 0.8, t); r = 0.094 * size * np.sin(th); h = (np.abs(np.cos(aa * 4.5)) ** 4 - 0.25) * 0.0045 * smooth(0.22, 0.5, t) * smooth(1.0, 0.9, t); c = sh - d * (np.cos(th) * 0.074 * size) + d * 0.012 + x * 0.006; rows.append(c + (np.cos(aa)[:, None] * x * 1.02 + np.sin(aa)[:, None] * y) * ((r + h) * wing)[:, None] + d * (0.018 * np.cos(aa) ** 2 * t)[:, None]); hs.append(h)
    P = np.array(rows)
    for at, r, dp in dents:
        P = dent(P, sh + d * at[0] + x * at[1] + y * at[2], r, dp, -unit(x * at[1] + y * at[2]))
    c = thick(outward(grid(P, sharp=34, **STEEL), sh - d * 0.02 - x * 0.02), 0.003); c.wear = np.maximum(c.wear, 0); c.w = laced(c.v); out.append(c); rim = edge(P[-1][1:-1], 0.0052, **BRASS); rim.w = laced(rim.v); out.append(rim)
    for e in (P[:, 0], P[:, -1], P[0]):
        q = edge(e, 0.0042); q.w = laced(q.v); out.append(q)
    if guard:  # the ridge that keeps a point from sliding to the neck
        i = 4; line = P[i][8:-8]; n = unit(line - (sh - d * 0.02)); up = np.array([-0.18, 1.0, 0]); hgt = guard * np.sin(np.linspace(0.12, np.pi - 0.12, len(line))) ** 0.6; G = np.array([line - n * 0.002 + (unit(n * 0.35 + up) * (hgt * t)[:, None]) + n * (0.012 * t ** 2) for t in (0, 0.35, 0.7, 1.0)]); q = thick(outward(grid(G, sharp=40, **STEEL), sh - d * 0.1), 0.003); q.w = laced(q.v); e = edge(G[-1], 0.0048, **BRASS); e.w = laced(e.v); out += [q, e]
    for i in range(lames):
        ab = np.radians(np.linspace(-120, 120, 27)); R = np.array([sh + d * (0.018 + i * 0.024 + t * 0.036) + (np.cos(ab)[:, None] * x + np.sin(ab)[:, None] * y) * (0.0865 * (0.92 + 0.08 * size) - i * 0.006 + t * 0.0035) for t in np.linspace(0, 1, 4)]); c = thick(outward(grid(R, sharp=40, **STEEL), sh + d * 0.05 - x * 0.04), 0.0028); k = 0.35 + 0.65 * i / lames; c.w = two(len(c.v), k); out.append(c)
        for j in (4, 22):
            q = rivet(R[-1][j], unit(R[-1][j] - sh - d * 0.05), 0.0036, **BRASS); q.w = two(len(q.v), k); out.append(q)
    return out


def arms(p, left=True):
    """The plain plate arms of the army without their shoulders, and his own shoulders on them."""
    q = Part("arms"); W.PARTS["arms_plate"](q)
    for c in q.chunks:
        m = (c.v.min(0) + c.v.max(0)) / 2; near = min(np.linalg.norm(m - J["upperarm" + S]) for S in "LR")
        if c.mat == "mail" or near > 0.125:
            p.add(c)
    p.add(pauldron(1.06, 0.0, 4, (((0.02, 0.08, -0.05), 0.04, 0.010),)))
    if left:
        p.add([mirror(c) for c in pauldron(1.26, 0.062, 4, (((0.0, 0.10, 0.07), 0.055, 0.016), ((0.03, 0.11, -0.03), 0.03, 0.009)))])


@part
def arms_plateChampion(p):
    arms(p)


@part
def arms_plateChampionBare(p):
    """The left shoulder is gone. Below it: the padded sleeve he sweats in, torn, laces that held the steel, and one strap."""
    arms(p, left=False); sh, el = J["upperarmL"], J["forearmL"]; d = unit(el - sh); x = unit(np.cross(d, [0, 0, -1.0])); x = x if x[0] < 0 else -x; y = np.cross(d, x); y = y if y[2] < 0 else -y; g = np.random.default_rng(3); aa = np.radians(np.linspace(-150, 150, 45)); rows = []
    for t in np.linspace(0, 1, 13):
        th = np.radians(lerp(18, 90, min(1, t * 2.2))); r = 0.071 * np.sin(th) + 0.0045 * np.abs(np.cos(aa * 7)) ** 0.6 * smooth(0, 0.3, t) - 0.008 * t; end = 0.0 if t < 0.99 else 1.0; rows.append(sh - d * np.cos(th) * 0.05 + d * (0.005 + 0.105 * smooth(0.35, 1, t) ** 1.0) + (np.cos(aa)[:, None] * x + np.sin(aa)[:, None] * y) * r[:, None] + d * (end * 0.014 * np.sin(aa * 11 + 1) + end * 0.008 * g.normal(0, 1, 45))[:, None])
    c = outward(grid(rows, mat="quilt", slot="white", sharp=80), sh); k = smooth(-0.03, 0.05, (c.v - sh) @ d)[:, None]; c.w = rigid(len(c.v), "clavL") * (0.5 * (1 - k)) + rigid(len(c.v), "upperarmL") * (0.5 + 0.5 * k); p.add(C.hem(c, 0.006, 0.03, 0.0015, 0.012))
    top = sh + x * 0.08 - d * 0.01
    for o, l in ((0.0, 0.2), (0.022, 0.13)):  # points, cut through
        a = top + y * (o - 0.01); q = np.array([a, a + x * 0.012 + d * 0.02, a + x * 0.014 + d * l * 0.5 + y * 0.01, a + x * 0.006 + d * l + y * 0.004]); p.add(tube(q, 0.0032, 5, mat="rope", slot="white").bind("upperarmL"))
    P = np.array([[-0.105, 1.471, -0.02], [-0.135, 1.468, -0.07], [-0.152, 1.42, -0.135], [-0.155, 1.35, -0.175], [-0.16, 1.27, -0.19]]); c = W.strap(P, 0.022, 0.004, lambda q: np.tile([-0.4, 0.5, -1.0], (len(q), 1)), **LEATHER); c.w = nearest_weights(c.v, only=["chest", "clavL"]); p.add(c, box((0.026, 0.02, 0.005), 0.001, **BRASS).move(P[-1] + [0, 0.002, -0.004]).bind("chest"))


# ---------------------------------------------------------------- what only he wears

def sash(p, knot=True):
    """A broad sash in his colour from the right shoulder to the left hip, the only cloth on him, and the longest rag in the ring."""
    path = []; q, t_ = C.padded(0.072, "rest", 0.8); surf = [make_bvh(q, t_[(WEIGHTS[t_][:, :, W.ARM_W].sum(2) < 0.35).all(1)])]
    for a in np.linspace(0, 1, 60, endpoint=False):
        t = 2 * np.pi * a; y = 1.245 + 0.215 * np.cos(t - 0.0); X = 0.115 * np.cos(t); side = -np.sin(t); o = np.array([X * 0.6, y, -0.03]); dr = unit(np.array([X * 1.6 / 0.18, 0, side * 1.0])); h = surf[0].ray_cast(Vector(o + dr * 0.7), Vector(-dr), 0.7)[0]; path.append(np.array(h) if h is not None else o + dr * 0.16)
    P = np.array(path)
    for _ in range(4):
        P = (np.roll(P, 1, 0) + 2 * P + np.roll(P, -1, 0)) / 4
    n = unit((P - np.array([0, 1.245, -0.03])) * [1, 0.35, 1]); d = unit(np.roll(P, -1, 0) - np.roll(P, 1, 0)); b = np.cross(d, n); rows = []; u = np.linspace(-1, 1, 9); s_ = np.arange(60)
    for w in u:
        rows.append(P + b * (w * (0.052 + 0.008 * np.sin(s_ * 0.7)))[:, None] + n * (0.006 + 0.007 * np.sin(w * 7 + 0.6 * np.sin(s_ * 0.35)))[:, None])
    c = outward(grid(np.array(rows), close=True, **HIS), (0, 1.245, -0.03)); c.w = nearest_weights(c.v, only=TORSO); p.add(C.hem(c, 0.004, 0.02, 0.001, 0.008))
    k = P[np.argmin(P[:, 1])] + np.array([-0.035, 0.0, -0.01]); g = np.random.default_rng(5)
    if knot:
        p.add(tube([k + [-0.012, 0.03, 0.02], k + [-0.02, 0.004, 0.0], k + [-0.012, -0.026, -0.018]], [0.022, 0.034, 0.02], 9, **HIS).bind("pelvis"))
        for z, l, w0 in ((-0.03, 0.52, 0.05), (0.03, 0.40, 0.042)):
            rows = []; u = np.linspace(-1, 1, 9)
            for t in np.linspace(0, 1, 18):
                w = lerp(0.016, w0, smooth(0, 0.35, t)); rows.append(np.stack([np.full(9, k[0] - 0.022 - 0.035 * smooth(0, 0.5, t)) - 0.016 * np.sin(u * 4 + t * 4), k[1] - 0.02 - l * t - 0.05 * smooth(0.8, 1, t) * np.abs(np.sin(u * 3.7 + z * 60)), k[2] + z * (0.3 + t) + u * w + 0.012 * np.sin(t * 6)], 1))
            c = outward(grid(rows, **HIS), (k[0] + 0.2, k[1] - 0.2, k[2])); c.w = skirt_weights(c.v, k[1], k[1] - 0.5, 0.25); p.add(C.hem(c, 0.0035, 0.018, 0.001, 0.008))


def tally(p):
    """Forty rings on a cord at his right hip, one for each time. Nobody has asked him about it."""
    q = over_body(trunk, [1.0], np.linspace(62, 118, 9), TORSO + ["thighR"], 0.082, 0)[0]; q[:, 1] -= 0.075 * np.sin(np.linspace(0, np.pi, 9)); p.add(tube(q, 0.0032, 5, **LEATHER).bind("pelvis")); s = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(q, axis=0), axis=1))])
    for i, t in enumerate(np.linspace(0.08, 0.92, 20)):
        c = np.array([np.interp(t * s[-1], s, q[:, k]) for k in range(3)]); d = np.array([np.interp(min(t + 0.03, 1) * s[-1], s, q[:, k]) for k in range(3)]) - c; r = 0.0125 + 0.003 * ((i * 7) % 5) / 5; R = frame(unit(d) + 0.25 * np.sin([i * 2.1, i * 1.3, i * 3.7])); p.add(tube([c + [0, -r * 0.7, 0] + R @ np.array([np.cos(a) * r, 0, np.sin(a) * r]) for a in np.linspace(0, 2 * np.pi, 8, endpoint=False)], 0.0026, 4, closed=True, **(BRASS if i % 3 else IRON)).bind("pelvis"))


@part
def pack_champion(p):
    sash(p); tally(p); p.add(box((0.03, 0.022, 0.1), 0.004, **STEEL).move((0.152, 1.262, -0.205)).bind("chest"), tube([(0.152, 1.262, -0.255), (0.177, 1.277, -0.26)], 0.007, 6, **STEEL).bind("chest"))


@part
def pack_championFoot(p):
    """Unhorsed: the same sash and tally, and the piece of the antler that broke, kept in the belt."""
    sash(p); tally(p); q = [c.move(-np.array([0.074, 1.772, SKULL_Z_ + 0.004])).move(rot=rot((0, 0, 1), -118)).move(scale=0.55).move((0.12, 1.02, 0.12)) for c in antlers()[:5]]; p.add([c.bind("pelvis") for c in q])
