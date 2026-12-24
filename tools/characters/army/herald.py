"""The Herald: a theatre. He came with what a herald needs, and found a costume store.

What was taken from what (nothing copied; forms and habits, no single piece):
- Tabards of heralds around 1400 to 1450: a stiff painted front and back that hang free, without a belt, so that a man can be read
  from across a field. The arms on it are somebody else's, and invented: a plain white chair on green, nobody
  sitting on it.
- Bell sleeves of the years around 1400, open at the wrist and as long as the thigh, the edge cut into leaves. They are why he is
  a herald: whoever raises an arm in them has already said something.
- The chaperon of the same years: a padded roll, a comb of cloth that falls over it, and a long tail that hangs down the breast.
- From the store of the university theatre: a ruff two hundred years too young and sat on, a stage curtain worn as a cloak, still with
  its brass rings, its gold fringe and the tasselled cord that held it open; a glass jewel; a zip fastener; the label of the store.
"""
import cloth as C
import kit_wear as W
from kitlib import *

PARTS = {}
CAP = dict(mat="wool", slot="cloth", sharp=80)
LINEN = dict(mat="linen", slot="white", sharp=80)
GOLD = dict(mat="rope", slot="gold", sharp=80)
VELVET = dict(mat="wool", slot="blood", sharp=80)
BRASS, IRON, STEEL = W.BRASS, W.IRON, W.STEEL


def part(fn):
    PARTS[fn.__name__] = fn
    return fn


def sided(ch, field, inside, outside):
    """One sheet in two colours: cut along field == 0, so that the border is a clean line and there is only one layer of cloth."""
    out = []
    for f_, look in ((field, inside), (-field, outside)):
        f, v, uv, w, wear = C.trim(ch.f, f_, ch.v, ch.uv, ch.w, ch.wear); out.append(Chunk(v, f, uv, look["mat"], look["slot"], "none", w, ch.sharp, wear))
    return out


# ---------------------------------------------------------------- the tabard

def chair(x, y):
    """Distance to a plain chair seen from the side, 0.3 wide and 0.6 high, its seat at 0. Negative inside."""
    bar = lambda x0, x1, y0, y1: np.maximum(np.abs(x - (x0 + x1) / 2) - (x1 - x0) / 2, np.abs(y - (y0 + y1) / 2) - (y1 - y0) / 2)
    return np.minimum.reduce([bar(-0.15, -0.105, -0.29, 0.31), bar(-0.15, 0.15, -0.026, 0.026), bar(0.105, 0.15, -0.29, 0.0), bar(-0.12, 0.12, -0.185, -0.155)])


@part
def over_tabardHerald(p):
    q = Part("panel"); W.panel(q, 0.235, 1.435, 0.60, 0.062, "linen", "white", grow=0.05, belted=False, rows=76, cols=45, spread=0.05)
    A, B = dict(mat="linen", slot="green"), dict(mat="linen", slot="white")  # painted linen, and the weave shows: it takes stains and dust like cloth, varnish would not
    for i, c in enumerate(q.chunks):
        # Only the painted side, with a turned edge: the inside is against his coat.
        sg = -1 if i == 0 else 1; keep = [g for g in c.f if max(g) < 76 * 45]; use = np.unique([k for g in keep for k in g]); at = np.full(len(c.v), -1); at[use] = np.arange(len(use)); c = Chunk(c.v[use], [[int(at[k]) for k in g] for g in keep], c.uv[use], c.mat, c.slot, "none", c.w[use], 80)
        # Where the folds stand out the paint has rubbed off, and the threads show.
        nn = weld_normals(c); ridge = ((c.v - C.even(c.v, c.f, 12, 0.6)) * nn).sum(1); ridge = C.even(ridge / max(np.percentile(np.abs(ridge), 95), 1e-6), c.f, 2, 0.5); c.wear = np.maximum(c.wear, smooth(0.15, 0.8, ridge))
        x, y = c.v[:, 0] * (-1 if i == 0 else 1), c.v[:, 1]; p.add(sided(c, chair(x, y - 1.03), B, A))
        # A gold cord sewn round the edge; it has come loose at one corner.
        first, inv = welded(c); v = c.v[first]; f = [[int(inv[j]) for j in g] for g in c.f]; m = np.abs(c.v[:, 0]) / (0.235 + 0.05 * np.maximum(1.435 - c.v[:, 1], 0)); ys = np.linspace(1.42, 0.61, 34); line = []
        for sx, yy in [(-1, a) for a in ys] + [(0, a) for a in np.linspace(-0.9, 0.9, 16)] + [(1, a) for a in ys[::-1]]:
            half = 0.235 + 0.05 * (1.435 - (yy if sx else 0.60)); target = np.array([sx * half, yy]) if sx else np.array([yy * half, 0.602]); near_ = np.flatnonzero(np.linalg.norm(v[:, :2] - target, axis=1) < 0.03); near_ = near_ if len(near_) else np.array([np.argmin(np.linalg.norm(v[:, :2] - target, axis=1))]); line.append(v[near_[np.argmax(v[near_, 2] * (-1 if i == 0 else 1) - 2 * np.linalg.norm(v[near_, :2] - target, axis=1))]])
        sg = -1 if i == 0 else 1; line = np.array(line); line[:, 2] += sg * 0.004; line[1:-1] = (line[:-2] + 2 * line[1:-1] + line[2:]) / 4; t = tube(line, 0.0058, 6, **GOLD); kd = C.KDTree(len(c.v)); [kd.insert(a, k) for k, a in enumerate(c.v)]; kd.balance(); t.w = np.array([c.w[kd.find(a)[1]] for a in t.v]); p.add(t)
    W.shoulder_straps(p, 0.19, 0.056, "linen", "green")
    # A zip down from the throat, half open: nobody in his world can say what it is for, and he is fond of it.
    c = q.chunks[0]; tree = make_bvh(c.v, c.f); z = [np.array(tree.ray_cast(Vector((0.0, yy, -0.7)), Vector((0, 0, 1)), 0.7)[0]) + [0, 0, -0.003] for yy in np.linspace(1.425, 1.24, 14)]
    for k, a in enumerate(z):
        gap = 0.011 * smooth(6, 0, k); p.add([tube([a + [s * gap, 0.003 * s, 0], a + [s * (gap + 0.008), 0.003 * s, 0]], 0.0032, 4, **STEEL).bind("chest") for s in (1, -1)])
    p.add(box((0.013, 0.018, 0.005), 0.0015, **BRASS).move(z[6] + [0, 0, -0.004]).bind("chest"), slab([(-0.005, 0), (0.005, 0), (0.0065, -0.034), (0, -0.041), (-0.0065, -0.034)], 0.0022, 0.0004, **BRASS).move(rot=rot((0, 0, 1), 7)).move(z[6] + [0, -0.008, -0.007]).bind("chest"))


# ---------------------------------------------------------------- the head

@part
def helmet_herald(p):
    SK = W.SKULL; out = []; a = np.linspace(0, 2 * np.pi, 49)[:-1]
    # The cap below the roll, then the roll, wound with a band of gold.
    out.append(W.soft_head([(1.70, 0.096, 0.126, 0.122), (1.735, 0.097, 0.125, 0.123), (1.77, 0.085, 0.108, 0.112), (1.795, 0.055, 0.07, 0.08), (1.806, 0.002, 0.002, 0.002)], 0.001, **{k: CAP[k] for k in ("mat", "slot")}))
    ax = W.rim_loop(1.726, 0.113, 0.143, 0.139, 48); ax[:, 1] += 0.010 * np.sin(np.linspace(0, 2 * np.pi, 48, endpoint=False) + 0.6); r = 0.0335 * (1 + 0.05 * np.sin(np.arange(48) * 1.9)); out.append(tube(ax, r, 10, closed=True, **CAP)); n = unit((ax - [0, 0, SK[2]]) * [1, 0, 1]); m = np.arange(0, 48, 0.25); L = np.stack([np.interp(m, np.arange(49), np.r_[ax[:, k], ax[0, k]]) for k in range(3)], 1); N = unit(np.stack([np.interp(m, np.arange(49), np.r_[n[:, k], n[0, k]]) for k in range(3)], 1)); ph = m / 48 * 2 * np.pi * 9; out.append(tube(L + (N * np.cos(ph)[:, None] + np.array([0, 1, 0]) * np.sin(ph)[:, None]) * 0.0345, 0.0042, 5, closed=True, squash=0.6, **GOLD))
    # The comb: pleated cloth that rises out of the roll and falls over to his right, cut into leaves.
    for k, (ln, z0, lift) in enumerate(((0.17, -0.015, 0.075), (0.13, 0.02, 0.05))):
        rows = []; u = np.linspace(-1, 1, 25)
        for t in np.linspace(0, 1, 18):
            w = lerp(0.03, 0.10, smooth(0, 0.7, t)); x = -0.03 + 0.20 * smooth(0, 0.85, t); y = 1.79 + lift * np.sin(np.pi * min(1, t * 1.5) * 0.75) - ln * smooth(0.42, 1.0, t); leaf = 0.03 * np.abs(np.sin(u * 7)) ** 0.7 * smooth(0.8, 1, t); rows.append(np.stack([np.full(25, x + 0.012 * k) + 0.009 * np.sin(u * 5 + k) * smooth(0.1, 0.5, t), y - leaf + 0.008 * np.cos(u * 5 + k) * smooth(0.6, 0.1, t), SK[2] + 0.01 + z0 + u * w], 1))
        out.append(C.hem(outward(grid(rows, **CAP), (0.02, 1.70, SK[2])), 0.004, 0.02, 0.001, 0.008))
    # An ostrich feather from the store, broken once and pushed back up.
    q = np.array([(-0.128, 1.735, -0.09), (-0.155, 1.81, -0.065), (-0.165, 1.90, -0.03), (-0.16, 1.985, 0.02), (-0.155, 2.0, 0.085), (-0.165, 1.94, 0.15), (-0.18, 1.86, 0.185)]); t = np.linspace(0, 6, 40); P = np.stack([np.interp(t, np.arange(7), q[:, k]) for k in range(3)], 1)
    for _ in range(4):
        P[1:-1] = (P[:-2] + 2 * P[1:-1] + P[2:]) / 4
    wd = np.interp(t, [0, 0.6, 1.4, 3, 5, 6], [0.004, 0.012, 0.030, 0.036, 0.034, 0.012]); d = unit(np.gradient(P, axis=0)); side = unit(np.cross(d, [1, 0.1, 0])); u = np.linspace(-1, 1, 7); g = np.random.default_rng(3); rag = 1 + 0.22 * np.sin(np.arange(40) * 2.4)[:, None] * np.abs(u) ** 2; out.append(thick(grid(P[:, None] + side[:, None] * (u[None] * wd[:, None] * rag)[..., None] + np.array([-1, 0, 0]) * ((0.012 - 0.03 * u ** 2)[None] * (wd / 0.036)[:, None])[..., None] - np.array([0, 1, 0]) * (0.012 * u ** 2)[None, :, None], mat="fur", slot="white", sharp=80), 0.004)); out.append(tube(P[:34], np.linspace(0.0035, 0.0012, 34), 5, mat="bone", slot="white"))
    o = np.array([-0.132, 1.735, -0.10]); nn = unit(np.array([-1, 0.1, -0.55])); out += [c.move(rot=frame(nn)).move(o) for c in (revolve([(0.026, 0), (0.026, 0.005), (0.019, 0.008), (0.018, 0.005)], 14, **BRASS), revolve([(0.018, 0.004), (0.015, 0.011), (0.008, 0.015), (0.0005, 0.016)], 8, mat="glass", slot="blood"))]
    p.add([c.bind("head") for c in out])
    # The tail: out of the roll at his left, over the shoulder and down the breast.
    line = np.array([(-0.115, 1.735, 0.03), (-0.145, 1.69, 0.035), (-0.155, 1.60, 0.02), (-0.155, 1.52, -0.055), (-0.15, 1.44, -0.165), (-0.145, 1.34, -0.225), (-0.142, 1.20, -0.245), (-0.14, 1.04, -0.25), (-0.143, 0.90, -0.25)]); t = np.linspace(0, 8, 34); P = np.stack([np.interp(t, np.arange(9), line[:, k]) for k in range(3)], 1)
    for _ in range(5):
        P[1:-1] = (P[:-2] + 2 * P[1:-1] + P[2:]) / 4
    c = W.strap(P, 0.062, 0.008, lambda q: np.stack([np.full(len(q), -0.35), np.full(len(q), 0.5), -np.ones(len(q))], 1), **CAP); h = smooth(1.52, 1.66, c.v[:, 1])[:, None]; c.w = rigid(len(c.v), "head") * h + nearest_weights(c.v, only=["chest", "clavL", "spine2"]) * (1 - h); p.add(c)


# ---------------------------------------------------------------- sleeves, ruff, label

def bell(S, reach=0.46):
    """A sleeve that opens from the elbow into a bell. It hangs half backward, half towards the hand: right for an arm that hangs and
    for one that is raised in front of him."""
    s = 1 if S == "R" else -1; a, e, w = J["upperarm" + S], J["forearm" + S], J["hand" + S]; d1, d2 = unit(e - a), unit(w - e); back = unit(d1 - d2); back = unit(back - d2 * (back @ d2)); side = unit(np.cross(d2, back)); hang = unit(back * 0.78 + d2 * 0.62); L1, L2 = np.linalg.norm(e - a), np.linalg.norm(w - e); n = 60; ph = np.linspace(0, 2 * np.pi, n, endpoint=False); rows, ws = [], []
    for t in np.linspace(0, 1, 30):
        l = lerp(0.10, L1 + L2 * 0.86, t); o = a + d1 * l if l < L1 else e + d2 * (l - L1); k = smooth(L1 - 0.07, L1 + 0.07, l); dd = unit(lerp(d1, d2, k)); b = unit(back - dd * (back @ dd)); sd = unit(np.cross(dd, b)); far = reach * smooth(L1 * 0.55, L1 + L2 * 0.86, l) ** 1.35; r = 0.066 + 0.012 * smooth(0, 0.5, t); c = np.cos(ph); wing = np.clip(c, 0, 1) ** 2.2; fold = np.sin(wing * 9 + t * 3) * 0.016 * wing + 0.006 * np.sin(ph * 5 + t * 5)
        leaf = 0.055 * np.abs(np.sin(ph * 6.0)) ** 0.75 * smooth(0.93, 1.0, t); q = o + b * (c * r)[:, None] + sd * (np.sin(ph) * (r + 0.010 * wing) * (1 - 0.55 * wing) + fold)[:, None] + hang * (far * wing)[:, None] + d2 * leaf[:, None]; rows.append(q); ws.append(rigid(1, "upperarm" + S) * (1 - k) + rigid(1, "forearm" + S) * k)
    c = grid(rows, close=True, **LINEN); per = len(c.v) // 30; wt = np.repeat(np.array([x[0] for x in ws]), per, 0); c.w = wt; c = outward(c, lerp(a, e, 0.5)); lining = Chunk(c.v - weld_normals(c) * 0.004, [q[::-1] for q in c.f], c.uv, "wool", "green", "none", wt.copy(), 80); keep = [q for q in lining.f if min(q) >= per * 12]; use = np.unique([i for q in keep for i in q]); at = np.full(len(lining.v), -1); at[use] = np.arange(len(use)); lining = Chunk(lining.v[use], [[int(at[i]) for i in q] for q in keep], lining.uv[use], "wool", "green", "none", wt[use], 80)
    edge_ = tube(rows[-1], 0.0055, 6, closed=True, **GOLD).bind("forearm" + S); top = tube(rows[0], 0.006, 6, closed=True, **LINEN).bind("upperarm" + S); return [c, lining, edge_, top]


def ruff(p):
    n = 15; a = np.linspace(0, 2 * np.pi, n * 10, endpoint=False); rows = []; sat = np.exp(-((np.angle(np.exp(1j * (a - 2.1)))) / 0.75) ** 2)  # where somebody sat on it
    for t in np.linspace(0, 1, 6):
        r = lerp(0.074, 0.158 - 0.03 * sat, t); wave = np.sin(a * n) * lerp(0.008, 0.026, t) * (1 - 0.55 * sat); rows.append(np.stack([np.sin(a) * r * 1.02, 1.512 - 0.018 * t + wave - 0.05 * sat * t * t - 0.012 * np.cos(a) * t, -0.045 - np.cos(a) * r + 0.004 * np.cos(a * n) * t], 1))
    c = thick(grid(rows, close=True, **LINEN), 0.0022); k = smooth(0.09, 0.15, np.hypot(c.v[:, 0], c.v[:, 2] + 0.045))[:, None]; c.w = rigid(len(c.v), "neck") * (1 - 0.6 * k) + rigid(len(c.v), "chest") * 0.6 * k; b = tube([(np.sin(x) * 0.075, 1.512, -0.045 - np.cos(x) * 0.075) for x in np.linspace(0, 2 * np.pi, 30, endpoint=False)], 0.011, 6, closed=True, **LINEN).bind("neck"); p.add(c, b)


@part
def pack_herald(p):
    for S in "LR":
        p.add(bell(S))
    ruff(p)


# ---------------------------------------------------------------- the curtain

@part
def cloak_herald(p):
    chunks, corners, _ = W.cape(length=1.24, wide=(138, 98), throw=0.34, flare=0.42, folds=10.5, wave=0.085, mass=1.2, stiff=8, bend_=5, seed=4, thickness=0.008, mat="wool", slot="blood", ragged=0.006, collar_=0, lift=(0.096, 0.140), arm=0.080)
    c = chunks[0]; y = c.uv[:, 1]; low = y.max(); parts = sided(c, (low - 0.075) - y, dict(mat="rope", slot="gold"), dict(mat="wool", slot="blood"))
    fringe = parts[0]; k = fringe.uv[:, 0]; cut = smooth(low - 0.045, low, fringe.uv[:, 1]); fringe.v[:, 1] -= 0.012 * cut * np.abs(np.sin(k * 130)); p.add(parts)
    # The heading of the curtain at his neck: brass rings, some with nothing left to hold, and the cord that runs through them.
    first, inv = welded(c); v = c.v[first]; top = c.uv[first][:, 1] < 0.02; q = v[top]; ang = np.arctan2(q[:, 0], q[:, 2] + 0.045); o = np.argsort(ang); q = q[o][:: max(1, len(q) // 40)]; line = q + unit((q - [0, 0, -0.045]) * [1, 0, 1]) * 0.006 + [0, 0.012, 0]
    for _ in range(3):
        line[1:-1] = (line[:-2] + 2 * line[1:-1] + line[2:]) / 4
    cord = tube(line, 0.0062, 6, **GOLD); cord.w = nearest_weights(cord.v, only=["chest"]); p.add(cord)
    for i in np.linspace(1, len(line) - 2, 11).astype(int):
        d = unit(line[min(i + 1, len(line) - 1)] - line[i - 1]); e = unit(np.cross(d, [0, 1, 0])); p.add(tube([line[i] + [0, -0.012, 0] + (np.cos(t) * np.array([0, 1, 0]) + np.sin(t) * e) * 0.0205 for t in np.linspace(0, 2 * np.pi, 14, endpoint=False)], 0.0032, 5, closed=True, **BRASS).bind("chest"))
    # The cord that held the curtain open now holds it on his breast, with two tassels.
    a, b = [np.array([np.sign(x[0]) * max(abs(x[0]), 0.08), x[1] - 0.012, x[2] - 0.03]) for x in corners]; a, b = (a, b) if a[0] < 0 else (b, a); mid = lerp(a, b, 0.5) + [0, -0.075, -0.055]
    for s in (0, 1):
        t = np.linspace(0, 1, 40); L = lerp(lerp(a, mid, 0)[None], b[None], t[:, None]) + np.array([0, -0.085, -0.075]) * np.sin(np.pi * t)[:, None]; w = t * 40 + s * np.pi; p.add(tube(L + np.stack([0 * w, np.cos(w), np.sin(w)], 1) * 0.0052, 0.0062, 6, **(GOLD if s else VELVET)).bind("chest"))
    for s, l in ((-1, 0.0), (1, 0.05)):
        o = lerp(a, b, 0.5 + s * 0.07) + [0, -0.09, -0.085]; e = o + [s * 0.012, -0.12 - l, -0.004]; p.add(tube([o, lerp(o, e, 0.5) + [0.004, 0, -0.003], e], 0.005, 6, **GOLD).bind("chest"), *[c.move(e).bind("chest") for c in (revolve([(0.004, 0.018), (0.014, 0.014), (0.017, 0.004), (0.011, -0.006)], 12, **GOLD), revolve([(0.011, -0.004), (0.0165, -0.02), (0.021, -0.075), (0.022, -0.09), (0.001, -0.088)], 14, **GOLD))])
    # The label of the store on its string at the nape: three lines of writing and a hole.
    tree = make_bvh(v, [[int(inv[i]) for i in q] for q in c.f]); hit, nn, *_ = tree.ray_cast(Vector((0.035, 1.31, 0.8)), Vector((0, 0, -1)), 0.8); hit, nn = np.array(hit), np.array(nn); nn = nn if nn[2] > 0 else -nn; right = unit(np.cross([0, 1, 0], nn)); R = np.stack([right, np.cross(nn, right), nn], 1) @ rot((0, 0, 1), 8); o = hit + nn * 0.009
    tag = [slab([(-0.028, -0.05), (0.028, -0.05), (0.028, 0.038), (0.016, 0.052), (-0.016, 0.052), (-0.028, 0.038)], 0.0016, 0.0003, mat="paint", slot="signWhite")] + [box((w, 0.0045, 0.001), 0.0002, mat="paint", slot=k).move((x, y, 0.0014)) for x, y, w, k in ((0, 0.018, 0.04, "dark"), (-0.005, 0.002, 0.03, "dark"), (0.0, -0.022, 0.034, "dark"), (0, -0.038, 0.044, "signRed"))]
    tag = [x.move(rot=R).move(o) for x in tag]; up = []
    for y in np.linspace(o[1] + 0.045, 1.455, 7):
        h, m, *_ = tree.ray_cast(Vector((0.03, y, 0.8)), Vector((0, 0, -1)), 0.8); up.append(np.array(h) + [0, 0, 0.006] if h is not None else up[-1] + [0, 0.015, -0.01])
    up = np.array(up); tag += [tube(up + np.linspace(0, 1, 7)[:, None] * np.array([s * 0.009, 0, 0]), 0.0014, 4, mat="rope", slot="white") for s in (1, -1)]; kd = C.KDTree(len(c.v)); [kd.insert(a, k) for k, a in enumerate(c.v)]; kd.balance(); rigid_ = c.w[kd.find(o)[1]]
    for x in tag:
        x.w = np.repeat(rigid_[None], len(x.v), 0) if len(x.v) > 60 or x.mat == "paint" else np.array([c.w[kd.find(a)[1]] for a in x.v]); p.add(x)
