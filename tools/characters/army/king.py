"""The king: the last man, in the attic of the university's castle. He is tired, and he asks whether you have eaten.

What was taken from what (nothing copied; forms and habits, no single piece):
- The long pleated gown with a high collar and fur edges that men of rank wore from about 1390 to 1430, in book paintings and on
  effigies: tubes of cloth from the chest to the feet, held by a narrow belt that sits low.
- Full sleeves gathered at the wrist, of the same years. Here they are worn through at the elbows and patched, and not by a tailor.
- Surviving small crowns made to be worn on a journey: a thin hoop of hinged plates with a few low leaves. Nothing that could
  not be put down on a table. One leaf is gone, one is bent, and a strip of linen is wound round the hoop where it chafed.
- Kingdom of Heaven and The King: a ruler is known by the room other men leave round him, and his clothes are for the cold.
- His own: the bread in a cloth at his belt.
"""
import cloth as C
import kit_wear as W
from kit_wear import lap
from kitlib import *

PARTS = {}
GOWN = dict(mat="wool", slot="cloth", sharp=80)  # look.cloth of the king: a madder red that has gone brown
FUR = dict(mat="fur", slot="dark", sharp=80)
BRASS, IRON, LEATHER = W.BRASS, W.IRON, W.LEATHER


def part(fn):
    PARTS[fn.__name__] = fn
    return fn


def near(ch, pts):
    """Weights of the nearest vertices of a chunk."""
    kd = C.KDTree(len(ch.v))
    for i, q in enumerate(ch.v):
        kd.insert(q, i)
    kd.balance(); return np.array([ch.w[kd.find(q)[1]] for q in pts])


def fur_edge(ch, line, r, seed=0, bald=0.16, own=None):
    """A strip of fur sewn on an edge, thick and thin as it has worn, with places where it is gone. own: weights of the points of
    the line, for an opening: there each side must go with its own side, however near the other one is."""
    g = np.random.default_rng(seed); s = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(line, axis=0), axis=1))]); n = max(6, int(s[-1] / 0.02)); t = np.linspace(0, s[-1], n); P = np.stack([np.interp(t, s, line[:, k]) for k in range(3)], 1); PW = None if own is None else np.stack([np.interp(t, s, own[:, k]) for k in range(own.shape[1])], 1); f = np.convolve(np.r_[g.normal(0, 1, n + 8)], np.ones(9) / 3, "valid"); gone = f < np.quantile(f, bald); R = r * (1 + 0.14 * g.normal(0, 1, n)); out = []; i = 0
    while i < n:
        j = i
        while j + 1 < n and gone[j + 1] == gone[i]:
            j += 1
        if not gone[i] and j - i >= 2:
            q = R[i:j + 1].copy(); q[0] *= 0.35; q[-1] *= 0.35; c = tube(P[i:j + 1], q, 7, squash=0.8, up=(0, 1, 0), **FUR)
            if PW is None:
                c.w = near(ch, c.v)
            else:
                c.w = PW[i + np.argmin(np.linalg.norm(c.v[:, None] - P[None, i:j + 1], axis=2), 1)]
            out.append(c)
        i = j + 1
    return out


@part
def body_king(p):
    k = {x: GOWN[x] for x in ("mat", "slot")}
    W.garment(p, 0.012, 0.030, (0.032, 0.045), (0.046, 0.135), k["mat"], k["slot"], 0.15, grow=0.12, pleats=7, folds=11, slits=(0,), frames=40, sleeve=0.014, stiff=6)
    gown = p.chunks[-1]; W.off_ground(gown, 0.095); lap(gown); W.swing(gown, 0.7); trunk_ = next(c for c in p.chunks if hasattr(c, "neck"))
    line_ = trunk_.neck[0]; fur = W.collar(p, 0.0095, stand=0.042, mat="fur", slot="dark"); kd = C.KDTree(len(line_)); [kd.insert(a, i) for i, a in enumerate(line_ * [1, 0, 1])]; kd.balance()
    low = np.array([line_[kd.find(a)[1]][1] for a in fur[0].v * [1, 0, 1]]); fur[0].v[:, 1] = np.maximum(fur[0].v[:, 1], low + 0.001); p.add(fur)  # or its lower edge shows through the cloth
    # Fur along the hem and up both edges of the opening, moulted.
    first, inv = welded(gown); v = gown.v[first]; f = [[int(inv[i]) for i in q] for q in gown.f]; loops = [l for l in C.rims(v, f) if v[l][:, 1].min() < 0.3]
    for l in loops:
        q = v[l]; high = np.argmax(q[:, 1]); q = np.roll(q, -high, 0); own = np.roll(gown.w[first][l], -high, 0); m = q[:, 1] < 0.86; p.add(fur_edge(gown, q[m], 0.0165, 3, own=own[m]))
    # Down the breast, from the collar to the belt, the two edges meet: a line of fur and small worn buttons beside it.
    tree = make_bvh(trunk_.v, trunk_.f); line = []
    for y in np.linspace(1.480, 1.05, 25):
        h = tree.ray_cast(Vector((0.006 * np.sin(y * 9), y, -0.6)), Vector((0, 0, 1)), 0.6)[0]
        if h is not None:
            line.append(np.array(h) + [0, 0, -0.004])
    line = np.array(line); p.add(fur_edge(trunk_, line, 0.0125, 8, 0.0))
    for i, y in enumerate(np.linspace(1.40, 1.10, 9)):
        if i in (3, 7):
            continue  # two are lost
        h = tree.ray_cast(Vector((-0.03, y, -0.6)), Vector((0, 0, 1)), 0.6)[0]; c = revolve([(0.0008, 0.008), (0.006, 0.006), (0.0075, 0.001), (0.005, -0.001)], 8, **BRASS).move(rot=frame((-0.12, 0, -1))).move(np.array(h)); c.w = near(trunk_, c.v); p.add(c)
    # A narrow belt with a long end; he has lost weight, so the end hangs further down than it was cut for.
    a = np.linspace(0, 360, 48, endpoint=False); q = over_body(trunk, [1.035], a, TORSO, 0.052, 0)[0]; q[:, 1] -= 0.012 * np.cos(np.radians(a)); c = W.strap(np.concatenate([q, q[:1]]), 0.026, 0.005, lambda P: (P - [0, 0, -0.03]) * [1, 0, 1], **LEATHER); p.add(c.bind("pelvis")); b = q[0]
    p.add([x.bind("pelvis") for x in (tube([b + np.array([sx * 0.017, sy * 0.02, -0.006]) for sx, sy in ((-1, -1), (1, -1), (1, 1), (-1, 1))], 0.0032, 5, closed=True, **BRASS), tube([b + [-0.016, 0, -0.007], b + [0.019, 0.001, -0.009]], 0.0022, 5, **BRASS))])
    t = np.linspace(0, 1, 11); e = np.stack([b[0] + 0.02 + 0.018 * t + 0.006 * np.sin(t * 5), b[1] - 0.40 * t, b[2] - 0.012 - 0.035 * np.sin(t * 1.8)], 1); c = W.strap(e, 0.024, 0.004, lambda P: np.tile([0.1, 0, -1.0], (len(P), 1)), **LEATHER); c.w = skirt_weights(c.v, 1.03, 0.45, 0.35); p.add(c); c = box((0.026, 0.034, 0.007), 0.002, **BRASS).move(e[-1]); c.w = skirt_weights(c.v, 1.03, 0.45, 0.35); p.add(c)


@part
def arms_king(p):
    W.sleeves(p, 0.012, 0.050, GOWN["mat"], GOWN["slot"], 0.90, 0.24, start=0.05, stiff=5, sub=1); sl = p.chunks[-1]; tree = make_bvh(sl.v, sl.f)
    for S, s in (("R", 1), ("L", -1)):
        a, e, w = J["upperarm" + S], J["forearm" + S], J["hand" + S]; d = unit(w - e); back = unit(unit(e - a) - unit(w - e)); side = unit(np.cross(d, back)); ax = unit(w - a)
        # The cuff: a band of worn fur, and the shirt that shows below it.
        for tt, off, r, m in ((0.915, 0.013, 0.0145, FUR), (0.985, 0.005, 0.005, dict(mat="linen", slot="white", sharp=80))):
            q = over_body(W.limb("forearm" + S, "hand" + S), [tt], np.linspace(0, 360, 20, endpoint=False), ["forearm" + S, "hand" + S], off, 1)[0]; c = tube(q, r, 7, closed=True, squash=0.8, **m); c.w = nearest_weights(c.v, only=["forearm" + S, "hand" + S]); p.add(c)
        # Patches at the elbow: a piece of his own horse's blanket on the right, leather on the left, in long stitches.
        g = np.random.default_rng(5 + s); u = np.linspace(-1, 1, 9); n = 9; P = []; o = e + ax * 0.012
        for y in u:
            row = []
            for x in u:
                aim = np.radians(x * 52); dr = back * np.cos(aim) + side * np.sin(aim); at = o + ax * y * (0.062 + 0.006 * np.sin(x * 5)); h, hn, *_ = tree.ray_cast(Vector(at + dr * 0.2), Vector(-dr), 0.2); h = np.array(h) if h is not None else at + dr * 0.075; row.append(h + dr * (0.0045 if abs(x) < 1 and abs(y) < 1 else 0.0015))
            P.append(row)
        P = np.array(P); c = outward(grid(P, mat="leather" if s < 0 else "wool", slot="leather" if s < 0 else "under", sharp=80), o); c.w = near(sl, c.v); p.add(c); rim = np.concatenate([P[0], P[1:, -1], P[-1, -2::-1], P[-2:0:-1, 0]]); m = P.mean((0, 1))
        for i in range(0, len(rim), 3):
            q = rim[i] + unit(rim[i] - e) * 0.002; i_ = unit(m - rim[i]); c = tube([q - i_ * 0.007 + g.normal(0, 0.001, 3), q + unit(rim[i] - e) * 0.002, q + i_ * 0.007], 0.0016, 3, mat="rope", slot="white"); c.w = near(sl, c.v); p.add(c)


@part
def cloak_king(p):
    # Slot coat: a man without a horse has a dull brown there (0x5a4630). `under` comes from the household's wools, and his is the red of the gown.
    chunks, corners, _ = W.cape(length=1.27, wide=(142, 118), throw=0.3, flare=0.36, folds=5.6, wave=0.13, mass=1.4, stiff=8, bend_=7, seed=6, thickness=0.011, slot="coat", ragged=0.028, collar_=0.17, roll=0.034)
    body, col = chunks[0], chunks[-1]; col.mat, col.slot = "fur", "dark"
    # Slept in: it kept the creases of the floor on the side he lay on.
    n = weld_normals(body); q = body.v; k = smooth(1.3, 1.05, q[:, 1]) * smooth(0.10, 0.3, q[:, 1]) * smooth(-0.12, 0.12, q[:, 0]); cr = np.abs(np.sin(q[:, 0] * 21 + q[:, 1] * 13)) ** 0.5 * np.abs(np.sin(q[:, 1] * 17 - q[:, 0] * 9 + 1)) ** 0.5; body.v = q + n * ((cr - 0.5) * 0.013 * k)[:, None]
    nc = weld_normals(col); w = np.sin(col.v[:, 0] * 55 + col.v[:, 1] * 40) * np.sin(col.v[:, 2] * 60 - col.v[:, 1] * 35); g = np.random.default_rng(3); kd = C.KDTree(len(col.v)); [kd.insert(x, i) for i, x in enumerate(np.round(col.v, 4))]; kd.balance(); col.v = col.v + nc * (0.007 + w * 0.005)[:, None]; p.add(chunks)
    # The edge of the fur is a thick soft roll, not a cut.
    first, inv = welded(col); v = col.v[first]; f = [[int(inv[i]) for i in q] for q in col.f]; low = v[(v[:, 1] < 1.42)]; aa = np.arctan2(low[:, 0], low[:, 2] + 0.03); line = []
    for a in np.linspace(-2.2, 2.2, 60):
        m = low[np.abs(aa - a) < 0.09]
        if len(m):
            line.append(m[np.argmax(np.hypot(m[:, 0], m[:, 2] + 0.03) - 0.9 * m[:, 1])])
    line = np.array(line)
    for _ in range(3):
        line[1:-1] = (line[:-2] + 2 * line[1:-1] + line[2:]) / 4
    p.add(fur_edge(col, line, 0.017, 4, 0.0))
    # Straw in the wool. Nobody has dared to tell him.
    g = np.random.default_rng(9); back = np.flatnonzero((q[:, 2] > 0.08) & (q[:, 1] < 1.2) & (q[:, 1] > 0.3) & ((n * [0, 0, 1]).sum(1) > 0.4))
    for i in g.choice(back, 9, replace=False):
        d = unit(np.cross(n[i], g.normal(0, 1, 3))); l = g.uniform(0.018, 0.04); a = body.v[i] + n[i] * 0.004; c = tube([a - d * l, a + n[i] * 0.004, a + d * l + n[i] * g.uniform(0, 0.012)], 0.0016, 4, mat="straw", slot="rope"); c.w = np.repeat(body.w[i][None], len(c.v), 0); p.add(c)
    # One clasp is old gold. The other was lost, and a knot does its work.
    a, b = [np.array([np.sign(c[0]) * max(abs(c[0]), 0.075), c[1] - 0.03, c[2] - 0.034]) for c in corners]; a, b = (a, b) if a[0] < 0 else (b, a); d = unit(np.array([-0.3, 0.4, -1])); m = np.linspace(0, 2 * np.pi, 9)[:-1]; p.add([c.move(rot=frame(d)).move(a).bind("chest") for c in (revolve([(0.034, 0), (0.034, 0.004), (0.027, 0.0075), (0.024, 0.005), (0.016, 0.010), (0.0005, 0.013)], 20, **BRASS), *[revolve([(0.0045, 0), (0.0035, 0.004), (0.0004, 0.005)], 6, **BRASS).move((np.cos(t) * 0.0295, 0.0065, np.sin(t) * 0.0295)) for t in m])])
    rope = dict(mat="rope", slot="rope"); mid = lerp(a, b, 0.5) - [0, 0.034, 0.022]
    for o in (0, 0.012):
        p.add(tube([a + d * 0.008, lerp(a, mid, 0.5) - [0, 0.01 + o, 0.008], mid - [0, o * 1.4, 0], lerp(mid, b, 0.5) - [0, 0.01 + o, 0.008], b], 0.0056, 6, **rope).bind("chest"))
    p.add(tube([b + [0.004, 0.016, 0.004], b + [0, 0, -0.008], b + [-0.004, -0.016, 0.0]], [0.011, 0.0165, 0.011], 8, **rope).bind("chest"), *[tube([b + [0.0, -0.01, -0.006], b + [x, -l * 0.5, -0.02], b + [x * 1.4, -l, -0.018]], [0.0055, 0.005, 0.0085], 6, **rope).bind("chest") for x, l in ((0.018, 0.12), (-0.008, 0.09))])


@part
def helmet_crown(p):
    """A hoop to travel with: thin, a little crooked on the head, four low leaves of which one is gone and one bent."""
    B, F, K = 0.0815, (W.SKULL[2] + 0.148), (0.051 - W.SKULL[2]);  # the size of his own hair, or it floats
    hoop = lambda y, k=1.0: W.rim_loop(y, B * k, F * k, K * k, 56); out = [thick(W.head_shell([(1.706, B, F, K), (1.713, B * 1.004, F * 1.004, K * 1.004), (1.7205, B, F, K)], 56, **BRASS), 0.0022)] + [tube(hoop(y, 1.012), 0.0018, 5, closed=True, **BRASS) for y in (1.7065, 1.720)]
    leaf = [(-0.012, 0), (0.012, 0), (0.007, 0.007), (0.011, 0.014), (0.0075, 0.021), (0.0025, 0.0195), (0, 0.027), (-0.0025, 0.0195), (-0.0075, 0.021), (-0.011, 0.014), (-0.007, 0.007)]
    for i in range(8):
        q = W.rim_loop(1.72, B, F, K, 2, i * 45, i * 45 + 1)[0]; n = unit(q * [1, 0, 1] - [0, 0, W.SKULL[2]]); r = np.stack([np.cross([0, 1, 0], n), [0, 1, 0], n], 1)
        if i % 2 == 0 and i != 6:  # the one at the side is gone; only its two rivets are left
            c = slab(leaf, 0.0026, 0.0008, **BRASS); c = c.move(rot=rot((1, 0, 0), 24 if i == 2 else 3)); out.append(c.move(rot=r).move(q))
        elif i == 6:
            out += [rivet(q + r @ np.array([x, -0.006, 0.003]), n, 0.002, **IRON) for x in (-0.006, 0.006)]
        else:  # hinges between the plates
            out.append(tube([q - [0, 0.015, 0] + n * 0.003, q + [0, 0.003, 0] + n * 0.003], 0.0032, 6, **BRASS))
        if i % 2 == 0 and i not in (4, 6):
            out.append(revolve([(0.0052, 0), (0.0044, 0.0025), (0.0002, 0.0042)], 9, mat="glass", slot="blood").move(rot=frame(n)).move(q + n * 0.003 - [0, 0.007, 0]))
    t = np.linspace(0, 1, 60); ring = W.rim_loop(1.713, B, F, K, 60, 196, 262); nr = unit((ring - [0, 0, W.SKULL[2]]) * [1, 0, 1]); ph = t * 2 * np.pi * 8; out.append(tube(ring + nr * (np.cos(ph) * 0.005)[:, None] + np.array([0, 1, 0]) * (np.sin(ph) * 0.0095)[:, None], 0.0042, 5, squash=0.6, mat="linen", slot="white", sharp=80))
    for c in out:  # crooked
        c.v = (c.v - W.SKULL) @ rot((0, 0, 1), 3.5).T @ rot((1, 0, 0), -4).T + W.SKULL + [0, 0.002, 0]
    p.add([c.bind("head") for c in out])


@part
def pack_king(p):
    # A thin chain with his ring on it, too big for his finger now.
    c = lambda t: np.array([0.088 * np.sin((t - 0.5) * np.pi), 1.485 - 0.215 * np.sin(np.pi * t) ** 0.75, 0]); tree = make_bvh(*C.padded(0.040, "rest", 0.9)); line = []
    for t in np.linspace(0, 1, 27):
        q = c(t); h = tree.ray_cast(Vector((q[0], q[1], -0.6)), Vector((0, 0, 1)), 0.7)[0]; line.append(np.array(h) + [0, 0, -0.005])
    line = np.array(line); x = tube(line, 0.0021, 5, **BRASS); x.w = nearest_weights(x.v, only=["chest", "spine2"]); p.add(x); m = line[13] + [0, -0.015, -0.004]; r = tube([m + [np.cos(a) * 0.0135, np.sin(a) * 0.0135, 0] for a in np.linspace(0, 2 * np.pi, 14, endpoint=False)], 0.0036, 6, closed=True, **BRASS); s = box((0.015, 0.012, 0.007), 0.002, **BRASS).move(m + [0, -0.016, -0.001]); p.add(r.bind("spine2"), s.bind("spine2"))
    # Bread in a cloth, knotted to the belt at the left hip: three quarters of a round loaf.
    k = over_body(trunk, [0.99], [-46], TORSO + ["thighL"], 0.085, 0)[0][0]; o = k + [-0.012, -0.115, -0.035]; g = np.random.default_rng(2); a = np.linspace(0, 2 * np.pi, 26, endpoint=False); rows = []
    for t in np.linspace(0, 1, 13):
        y = np.interp(t, [0, 0.2, 0.55, 0.85, 1], [-0.075, -0.06, 0.005, 0.07, 0.105]); r = np.interp(t, [0, 0.12, 0.35, 0.6, 0.85, 1], [0.004, 0.062, 0.088, 0.082, 0.034, 0.012]); f = 1 + 0.10 * np.sin(a * 6 + t * 2) * smooth(0.35, 0.85, t) + 0.05 * np.sin(a * 11 + 2) * smooth(0.5, 0.9, t); rows.append(np.stack([np.cos(a) * r * f * 0.84, np.full(26, y), np.sin(a) * r * f * 0.66], 1) + o)
    c = outward(grid(rows, close=True, mat="linen", slot="white", sharp=80), o); c.w = rigid(len(c.v), "pelvis") * 0.6 + rigid(len(c.v), "skirtL") * 0.4; p.add(c); top = o + [0, 0.105, 0]
    for x, z, l in ((-0.03, 0.055, 0.06), (-0.035, -0.05, 0.05), (0.0, 0.035, 0.075)):
        rows = [top + np.array([x, 0.03, z]) * t * (1 if t < 0.7 else 1.1) + np.array([0, -l * t * t, 0]) + np.array([[u * 0.028 * t * (1.2 - t * 0.5) * np.sign(z), 0.006 * np.sin(u * 3), u * 0.012 * t] for u in np.linspace(-1, 1, 5)]) for t in np.linspace(0.05, 1, 7)]; q = thick(grid(rows, mat="linen", slot="white", sharp=80), 0.003); q.w = rigid(len(q.v), "pelvis") * 0.6 + rigid(len(q.v), "skirtL") * 0.4; p.add(q)
    q = tube([top + [0, -0.012, 0], top + [0.004, 0.004, 0], top + [0.03, 0.05, 0]], [0.014, 0.019, 0.008], 8, mat="linen", slot="white", sharp=80); q.w = rigid(len(q.v), "pelvis") * 0.6 + rigid(len(q.v), "skirtL") * 0.4; p.add(q)
    # A small purse at the right, flat and empty.
    k = over_body(trunk, [1.0], [58], TORSO + ["thighR"], 0.075, 0)[0][0]; n = unit(np.array([k[0], 0, k[2]])); r = np.stack([np.cross([0, 1, 0], n), [0, 1, 0], n], 1); c = slab([(-0.04, 0), (0.04, 0), (0.052, -0.06), (0.04, -0.115), (0, -0.13), (-0.04, -0.115), (-0.052, -0.06)], 0.016, 0.006, **LEATHER).move(rot=r).move(k); c.w = rigid(len(c.v), "pelvis") * 0.5 + rigid(len(c.v), "skirtR") * 0.5; p.add(c); c = tube([k + r @ np.array([x, 0.004, 0.004]) for x in (-0.043, 0, 0.043)], 0.0055, 6, **BRASS); p.add(c.bind("pelvis"))
